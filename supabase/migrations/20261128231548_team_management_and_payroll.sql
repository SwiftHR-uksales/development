-- Enum changes must commit before policies/functions use the new role.
begin;
alter type public.user_role add value if not exists 'store_manager';
commit;
begin;
create function retailflow_private.manager_of(org uuid) returns boolean language sql stable security invoker set search_path='' as $$ select retailflow_private.current_role()='store_manager' and org=retailflow_private.current_org() $$;
revoke all on function retailflow_private.manager_of(uuid) from public,anon;
grant execute on function retailflow_private.manager_of(uuid) to authenticated,service_role;
create or replace function public.provision_account(p_actor uuid,p_id uuid,p_org uuid,p_role public.user_role,p_name text,p_email text,p_job_title text default null,p_department text default '',p_start_date date default null) returns void language plpgsql security definer set search_path='' as $$
declare actor public.profiles;
begin
 select * into actor from public.profiles where id=p_actor and active for share;
 perform 1 from public.organisations where id=p_org and active for share;
 if not found then raise exception 'Organisation unavailable'; end if;
 if actor.id is null or not ((actor.role='super_admin' and p_role='org_admin') or (actor.role='org_admin' and actor.organisation_id=p_org and p_role in ('employee','store_manager'))) then raise exception 'Permission denied'; end if;
 perform set_config('retailflow.audit_actor',p_actor::text,true);
 insert into public.profiles(id,organisation_id,role,full_name) values(p_id,p_org,p_role,p_name);
 if p_role='org_admin' then insert into public.audit_logs(organisation_id,actor_id,action,entity,entity_id) values(null,p_actor,'ORG_ADMIN_CREATED','profiles',p_id::text); end if;
 if p_role in ('employee','store_manager') then insert into public.employees(organisation_id,user_id,full_name,email,job_title,department,start_date) values(p_org,p_id,p_name,p_email,p_job_title,p_department,p_start_date); end if;
end $$;
-- Managers can operate schedules/compliance, but cannot change employment or account permissions.
create policy manager_shifts on public.shifts for all to authenticated using(retailflow_private.manager_of(organisation_id)) with check(retailflow_private.manager_of(organisation_id));
create policy manager_compliance on public.compliance for all to authenticated using(retailflow_private.manager_of(organisation_id)) with check(retailflow_private.manager_of(organisation_id));
create policy manager_holiday_read on public.holidays for select to authenticated using(retailflow_private.manager_of(organisation_id));
create policy manager_holiday_insert on public.holidays for insert to authenticated with check(retailflow_private.manager_of(organisation_id) and (employee_id<>retailflow_private.own_employee() or status='pending'));
create policy manager_holiday_update on public.holidays for update to authenticated using(retailflow_private.manager_of(organisation_id) and employee_id<>retailflow_private.own_employee()) with check(retailflow_private.manager_of(organisation_id) and employee_id<>retailflow_private.own_employee());
create policy manager_holiday_cancel on public.holidays for update to authenticated using(retailflow_private.manager_of(organisation_id) and employee_id=retailflow_private.own_employee() and status='pending') with check(retailflow_private.manager_of(organisation_id) and employee_id=retailflow_private.own_employee() and status='cancelled');
create or replace function public.guard_holiday_update() returns trigger language plpgsql set search_path='' as $$
begin
 if (retailflow_private.current_role()='employee' or (retailflow_private.current_role()='store_manager' and old.employee_id=retailflow_private.own_employee())) and (old.status<>'pending' or new.status<>'cancelled' or (to_jsonb(new)-'status') is distinct from (to_jsonb(old)-'status')) then raise exception 'Only pending own requests may be cancelled; managers cannot approve their own leave'; end if;
 if new.employee_id<>old.employee_id or new.organisation_id<>old.organisation_id then raise exception 'Request ownership cannot change'; end if;
 return new;
end $$;
create policy manager_document_read on public.documents for select to authenticated using(retailflow_private.manager_of(organisation_id) and kind<>'payslip');
create policy manager_document_insert on public.documents for insert to authenticated with check(retailflow_private.manager_of(organisation_id) and kind<>'payslip');
create policy manager_document_update on public.documents for update to authenticated using(retailflow_private.manager_of(organisation_id) and kind<>'payslip') with check(retailflow_private.manager_of(organisation_id) and kind<>'payslip');
create policy manager_document_delete on public.documents for delete to authenticated using(retailflow_private.manager_of(organisation_id) and kind<>'payslip');
-- Inspect document kind without document RLS hiding another employee's payslip.
create function retailflow_private.manager_file_delete(file_path text) returns boolean language sql stable security definer set search_path='' as $$ select retailflow_private.manager_of(retailflow_private.current_org()) and split_part(file_path,'/',1)=retailflow_private.current_org()::text and not exists(select 1 from public.documents where path=file_path and kind='payslip') $$;
revoke all on function retailflow_private.manager_file_delete(text) from public,anon;
grant execute on function retailflow_private.manager_file_delete(text) to authenticated,service_role;
create policy manager_file_upload on storage.objects for insert to authenticated with check(bucket_id='employee-files' and retailflow_private.manager_of(retailflow_private.current_org()) and (storage.foldername(name))[1]=retailflow_private.current_org()::text);
create policy manager_file_delete on storage.objects for delete to authenticated using(bucket_id='employee-files' and retailflow_private.manager_file_delete(name));
create table public.absences(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,employee_id uuid not null,category text not null check(category in ('sick','absence')),start_date date not null,end_date date not null,reason text not null default '' check(length(reason)<=3000),status text not null default 'pending' check(status in ('pending','approved','rejected','cancelled')),created_at timestamptz not null default now(),foreign key(employee_id,organisation_id) references public.employees(id,organisation_id),check(end_date>=start_date and end_date-start_date<366));
alter table public.absences enable row level security;
create policy absence_read on public.absences for select to authenticated using(retailflow_private.admin_of(organisation_id) or retailflow_private.manager_of(organisation_id) or (organisation_id=retailflow_private.current_org() and employee_id=retailflow_private.own_employee()));
create policy absence_request on public.absences for insert to authenticated with check(organisation_id=retailflow_private.current_org() and employee_id=retailflow_private.own_employee() and status='pending');
create policy absence_admin on public.absences for all to authenticated using(retailflow_private.admin_of(organisation_id)) with check(retailflow_private.admin_of(organisation_id));
create policy absence_manager_insert on public.absences for insert to authenticated with check(retailflow_private.manager_of(organisation_id) and (employee_id<>retailflow_private.own_employee() or status='pending'));
create policy absence_manager_update on public.absences for update to authenticated using(retailflow_private.manager_of(organisation_id) and employee_id<>retailflow_private.own_employee()) with check(retailflow_private.manager_of(organisation_id) and employee_id<>retailflow_private.own_employee());
create policy absence_cancel on public.absences for update to authenticated using(organisation_id=retailflow_private.current_org() and employee_id=retailflow_private.own_employee() and status='pending') with check(organisation_id=retailflow_private.current_org() and employee_id=retailflow_private.own_employee() and status='cancelled');
create trigger a_absence_update_guard before update on public.absences for each row execute function public.guard_holiday_update();
create trigger audit_change after insert or update or delete on public.absences for each row execute function public.log_change();
create index absence_org_dates on public.absences(organisation_id,start_date,end_date);
create table public.announcements(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,title text not null check(length(title) between 1 and 200),body text not null check(length(body) between 1 and 5000),created_at timestamptz not null default now());
alter table public.announcements enable row level security;
create policy announcement_read on public.announcements for select to authenticated using(organisation_id=retailflow_private.current_org());
create policy announcement_manage on public.announcements for all to authenticated using(retailflow_private.admin_of(organisation_id) or retailflow_private.manager_of(organisation_id)) with check(retailflow_private.admin_of(organisation_id) or retailflow_private.manager_of(organisation_id));
create trigger audit_change after insert or update or delete on public.announcements for each row execute function public.log_change();
create index announcement_org_created on public.announcements(organisation_id,created_at desc);
-- Deliberately narrow shared projection: never exposes contact details, allowances, reasons or documents.
create function public.team_directory() returns table(id uuid,full_name text,job_title text,department text) language sql stable security definer set search_path='' as $$ select e.id,e.full_name,e.job_title,e.department from public.employees e join public.profiles p on p.id=e.user_id where e.organisation_id=retailflow_private.current_org() and retailflow_private.current_role() in ('org_admin','store_manager','employee') and p.active order by e.full_name $$;
create function public.team_calendar(p_start date,p_end date) returns table(id uuid,employee_id uuid,full_name text,event_date date,event_type text,starts time,ends time,location text) language plpgsql stable security definer set search_path='' as $$
begin
 if retailflow_private.current_role() not in ('org_admin','store_manager','employee') or retailflow_private.current_org() is null then raise exception 'Permission denied'; end if;
 if p_start is null or p_end is null or p_end<p_start or p_end-p_start>62 then raise exception 'Choose a calendar range up to 63 days'; end if;
 return query
 select s.id,s.employee_id,e.full_name,s.shift_date,'shift'::text,s.starts,s.ends,s.location from public.shifts s join public.employees e on e.id=s.employee_id where s.organisation_id=retailflow_private.current_org() and s.shift_date between p_start and p_end
 union all
 select h.id,h.employee_id,e.full_name,d::date,'holiday'::text,null::time,null::time,''::text from public.holidays h join public.employees e on e.id=h.employee_id cross join lateral generate_series(greatest(h.start_date,p_start)::timestamp,least(h.end_date,p_end)::timestamp,interval '1 day') d where h.organisation_id=retailflow_private.current_org() and h.status='approved' and h.start_date<=p_end and h.end_date>=p_start
 union all
 select a.id,a.employee_id,e.full_name,d::date,a.category,null::time,null::time,''::text from public.absences a join public.employees e on e.id=a.employee_id cross join lateral generate_series(greatest(a.start_date,p_start)::timestamp,least(a.end_date,p_end)::timestamp,interval '1 day') d where a.organisation_id=retailflow_private.current_org() and a.status='approved' and a.start_date<=p_end and a.end_date>=p_start;
end $$;
revoke all on function public.team_directory(),public.team_calendar(date,date) from public,anon;
grant execute on function public.team_directory(),public.team_calendar(date,date) to authenticated,service_role;
-- The combined source PDF is never placed in the employee document bucket.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('payroll-imports','payroll-imports',false,4194304,array['application/pdf']);
create policy payroll_source_read on storage.objects for select to authenticated using(bucket_id='payroll-imports' and (storage.foldername(name))[1]=retailflow_private.current_org()::text and retailflow_private.admin_of(retailflow_private.current_org()));
create policy payroll_source_insert on storage.objects for insert to authenticated with check(bucket_id='payroll-imports' and (storage.foldername(name))[1]=retailflow_private.current_org()::text and retailflow_private.admin_of(retailflow_private.current_org()));
create policy payroll_source_delete on storage.objects for delete to authenticated using(bucket_id='payroll-imports' and (storage.foldername(name))[1]=retailflow_private.current_org()::text and retailflow_private.admin_of(retailflow_private.current_org()));
create table public.payroll_batches(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,title text not null check(length(title) between 1 and 150),period date not null,source_path text not null unique,page_count integer not null check(page_count between 1 and 200),status text not null default 'draft' check(status in ('draft','publishing','published')),created_at timestamptz not null default now(),claimed_at timestamptz,unique(id,organisation_id),check(split_part(source_path,'/',1)=organisation_id::text));
create table public.payroll_batch_pages(id uuid primary key default gen_random_uuid(),organisation_id uuid not null,batch_id uuid not null,page_number integer not null check(page_number>0),employee_id uuid,excluded boolean not null default false,excerpt text not null default '' check(length(excerpt)<=500),match_note text not null default '',foreign key(batch_id,organisation_id) references public.payroll_batches(id,organisation_id),foreign key(employee_id,organisation_id) references public.employees(id,organisation_id),unique(batch_id,page_number),check(not excluded or employee_id is null));
alter table public.payroll_batches enable row level security;
alter table public.payroll_batch_pages enable row level security;
create policy payroll_batch_admin on public.payroll_batches for all to authenticated using(retailflow_private.admin_of(organisation_id)) with check(retailflow_private.admin_of(organisation_id));
create policy payroll_page_admin on public.payroll_batch_pages for all to authenticated using(retailflow_private.admin_of(organisation_id)) with check(retailflow_private.admin_of(organisation_id));
create function public.guard_payroll_page() returns trigger language plpgsql set search_path='' as $$
declare b public.payroll_batches;
begin
 select * into b from public.payroll_batches where id=coalesce(new.batch_id,old.batch_id) for update;
 if b.status<>'draft' then raise exception 'Only draft assignments may change'; end if;
 if TG_OP='UPDATE' and (new.batch_id<>old.batch_id or new.organisation_id<>old.organisation_id or new.page_number<>old.page_number) then raise exception 'Page identity cannot change'; end if;
 if TG_OP<>'DELETE' and new.page_number>b.page_count then raise exception 'Invalid page number'; end if;
 if TG_OP='DELETE' then return old; end if;return new;
end $$;
create trigger payroll_page_guard before insert or update or delete on public.payroll_batch_pages for each row execute function public.guard_payroll_page();
alter table public.documents add column payroll_batch_id uuid;
alter table public.documents add constraint payroll_document_batch foreign key(payroll_batch_id,organisation_id) references public.payroll_batches(id,organisation_id);
create unique index payroll_document_employee on public.documents(payroll_batch_id,employee_id) where payroll_batch_id is not null;
create trigger audit_change after insert or update or delete on public.payroll_batches for each row execute function public.log_change();
create trigger audit_change after insert or update or delete on public.payroll_batch_pages for each row execute function public.log_change();
create function public.finalize_payroll_batch(p_batch uuid,p_documents jsonb) returns void language plpgsql security invoker set search_path='' as $$
declare b public.payroll_batches; expected integer;
begin
 select * into b from public.payroll_batches where id=p_batch and organisation_id=retailflow_private.current_org() for update;
 if b.id is null or not retailflow_private.admin_of(b.organisation_id) or b.status<>'publishing' then raise exception 'Batch unavailable'; end if;
 if (select count(*) from public.payroll_batch_pages where batch_id=b.id)<>b.page_count or exists(select 1 from public.payroll_batch_pages where batch_id=b.id and employee_id is null and not excluded) then raise exception 'Review every page before publishing'; end if;
 select count(distinct employee_id) into expected from public.payroll_batch_pages where batch_id=b.id and not excluded;
 if expected=0 or jsonb_typeof(p_documents)<>'array' or jsonb_array_length(p_documents)<>expected then raise exception 'Invalid payslip output'; end if;
 if exists(select 1 from jsonb_to_recordset(p_documents) as x(employee_id uuid,path text) where x.employee_id is null or x.path is null or split_part(x.path,'/',1)<>b.organisation_id::text or not exists(select 1 from public.payroll_batch_pages p where p.batch_id=b.id and p.employee_id=x.employee_id and not p.excluded)) then raise exception 'Invalid employee assignment'; end if;
 insert into public.documents(organisation_id,employee_id,title,kind,path,period,payroll_batch_id) select b.organisation_id,x.employee_id,b.title,'payslip',x.path,b.period,b.id from jsonb_to_recordset(p_documents) as x(employee_id uuid,path text);
 update public.payroll_batches set status='published' where id=b.id;
end $$;
revoke all on function public.finalize_payroll_batch(uuid,jsonb) from public,anon;
grant execute on function public.finalize_payroll_batch(uuid,jsonb) to authenticated,service_role;
revoke all on function public.guard_payroll_page() from public,anon,authenticated;
revoke all on public.absences,public.announcements,public.payroll_batches,public.payroll_batch_pages from anon,authenticated;
grant select,insert,update,delete on public.absences,public.announcements,public.payroll_batches,public.payroll_batch_pages to authenticated,service_role;
notify pgrst,'reload schema';
commit;
