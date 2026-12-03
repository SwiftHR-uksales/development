begin;
drop policy profile_read on public.profiles;
create policy profile_read on public.profiles for select to authenticated using((id=auth.uid() and public.current_role() is not null) or public.admin_of(organisation_id) or (public.current_role()='super_admin' and role='org_admin'));
update storage.buckets set file_size_limit=4194304 where id='employee-files';
alter table public.employees add column address text not null default '',add column emergency_contact_name text not null default '',add column emergency_contact_phone text not null default '';
-- A document record cannot grant access to a blob from another tenant.
alter table public.documents add constraint document_tenant_path check(split_part(path,'/',1)=organisation_id::text);
drop policy file_read on storage.objects;
create policy file_read on storage.objects for select to authenticated using(bucket_id='employee-files' and (storage.foldername(name))[1]=public.current_org()::text and exists(select 1 from public.documents d where d.path=storage.objects.name and d.organisation_id=public.current_org()));
create policy holiday_cancel on public.holidays for update to authenticated using(public.current_role()='employee' and organisation_id=public.current_org() and employee_id=public.own_employee() and status='pending') with check(public.current_role()='employee' and organisation_id=public.current_org() and employee_id=public.own_employee() and status='cancelled');
create function public.guard_holiday_update() returns trigger language plpgsql set search_path=public as $$
begin
 if public.current_role()='employee' and (old.status<>'pending' or new.status<>'cancelled' or (to_jsonb(new)-'status') is distinct from (to_jsonb(old)-'status')) then raise exception 'Only pending requests may be cancelled; other fields cannot change'; end if;
 if new.employee_id<>old.employee_id or new.organisation_id<>old.organisation_id then raise exception 'Request ownership cannot change'; end if;
 return new;
end $$;
create trigger a_holiday_update_guard before update on public.holidays for each row execute function public.guard_holiday_update();
create table public.employment_history(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,employee_id uuid not null,full_name text not null,job_title text not null,department text not null,employment_type text not null,start_date date not null,end_date date,holiday_allowance numeric not null,changed_at timestamptz not null default now(),changed_by uuid,foreign key(employee_id,organisation_id) references public.employees(id,organisation_id));
alter table public.employment_history enable row level security;
create policy employment_history_read on public.employment_history for select to authenticated using(public.admin_of(organisation_id) or (organisation_id=public.current_org() and employee_id=public.own_employee()));
create function public.record_employment() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if TG_OP='UPDATE' then
 if exists(select 1 from holidays where employee_id=new.id and status='approved' group by extract(year from start_date) having sum(days)>new.holiday_allowance) then raise exception 'Allowance cannot be below approved holiday usage'; end if;
 if new.user_id<>old.user_id or new.organisation_id<>old.organisation_id then raise exception 'Employee account ownership cannot change'; end if;
 if (new.full_name,new.job_title,new.department,new.employment_type,new.start_date,new.end_date,new.holiday_allowance) is not distinct from (old.full_name,old.job_title,old.department,old.employment_type,old.start_date,old.end_date,old.holiday_allowance) then return new; end if;
 end if;
 insert into employment_history(organisation_id,employee_id,full_name,job_title,department,employment_type,start_date,end_date,holiday_allowance,changed_by) values(new.organisation_id,new.id,new.full_name,new.job_title,new.department,new.employment_type,new.start_date,new.end_date,new.holiday_allowance,auth.uid());
 update profiles set full_name=new.full_name where id=new.user_id and organisation_id=new.organisation_id and full_name is distinct from new.full_name;
 return new;
end $$;
create trigger employment_snapshot after insert or update on public.employees for each row execute function public.record_employment();
-- Capture the initial state of any records created before this migration.
insert into public.employment_history(organisation_id,employee_id,full_name,job_title,department,employment_type,start_date,end_date,holiday_allowance) select organisation_id,id,full_name,job_title,department,employment_type,start_date,end_date,holiday_allowance from public.employees;
create index employment_history_employee_idx on public.employment_history(employee_id,changed_at desc);
-- This RPC is callable only with the service key, and independently verifies the initiating actor.
create function public.provision_account(p_actor uuid,p_id uuid,p_org uuid,p_role public.user_role,p_name text,p_email text,p_job_title text default null,p_department text default '',p_start_date date default null) returns void language plpgsql security definer set search_path=public as $$
declare actor public.profiles;
begin
 select * into actor from profiles where id=p_actor and active for share;
 perform 1 from organisations where id=p_org and active for share;
 if not found then raise exception 'Organisation unavailable'; end if;
 if not ((actor.role='super_admin' and p_role='org_admin') or (actor.role='org_admin' and actor.organisation_id=p_org and p_role='employee')) or actor.id is null then raise exception 'Permission denied'; end if;
 perform set_config('retailflow.audit_actor',p_actor::text,true);
 insert into profiles(id,organisation_id,role,full_name) values(p_id,p_org,p_role,p_name);
 if p_role='org_admin' then insert into audit_logs(organisation_id,actor_id,action,entity,entity_id) values(null,p_actor,'ORG_ADMIN_CREATED','profiles',p_id::text); end if;
 if p_role='employee' then insert into employees(organisation_id,user_id,full_name,email,job_title,department,start_date) values(p_org,p_id,p_name,p_email,p_job_title,p_department,p_start_date); end if;
end $$;
revoke all on function public.provision_account(uuid,uuid,uuid,public.user_role,text,text,text,text,date) from public,anon,authenticated;
grant execute on function public.provision_account(uuid,uuid,uuid,public.user_role,text,text,text,text,date) to service_role;
create or replace function public.log_change() returns trigger language plpgsql security definer set search_path=public as $$
declare row_data jsonb; org uuid; actor uuid;
begin
 row_data=case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end;
 org=case when TG_TABLE_NAME='organisations' then null else (row_data->>'organisation_id')::uuid end;
 actor=coalesce(auth.uid(),nullif(current_setting('retailflow.audit_actor',true),'')::uuid);
 insert into audit_logs(organisation_id,actor_id,action,entity,entity_id) values(org,actor,TG_OP,TG_TABLE_NAME,row_data->>'id');
 if TG_OP='DELETE' then return old; end if; return new;
end $$;
revoke all on function public.record_employment() from public;
revoke all on function public.guard_holiday_update() from public;
revoke all on public.employment_history from anon,authenticated;
grant select on public.employment_history to authenticated;
commit;
