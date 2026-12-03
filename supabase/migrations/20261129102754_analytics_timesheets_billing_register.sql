begin;
drop policy org_manage on public.organisations;
create policy org_update on public.organisations for update to authenticated using(retailflow_private.current_role()='super_admin') with check(retailflow_private.current_role()='super_admin');
-- Lifecycle metadata is organisation-level; subscription amounts have a separate restricted table.
alter table public.organisations add column activated_on date not null default current_date,add column terminated_on date;
update public.organisations set activated_on=created_at::date;
create function public.organisation_lifecycle() returns trigger language plpgsql set search_path='' as $$ begin if old.active and not new.active and new.terminated_on is null then new.terminated_on=current_date; elsif not old.active and new.active then if not exists(select 1 from public.profiles where organisation_id=new.id and role='org_admin' and active) then raise exception 'Activate an Org Admin before reactivating this organisation';end if;new.terminated_on=null;end if;return new;end $$;
create trigger organisation_lifecycle before update on public.organisations for each row execute function public.organisation_lifecycle();
revoke all on function public.organisation_lifecycle() from public,anon,authenticated;
create table public.organisation_billing(organisation_id uuid primary key references public.organisations on delete cascade,payment_status text not null default 'not_configured' check(payment_status in ('not_configured','trial','paid','unpaid','overdue','cancelled')),monthly_fee numeric(12,2) check(monthly_fee>=0),currency text not null default 'GBP' check(currency in ('GBP','USD','EUR')),next_due_on date,last_paid_on date,notes text not null default '' check(length(notes)<=2000));
alter table public.organisation_billing enable row level security;
create policy billing_super on public.organisation_billing for all to authenticated using(retailflow_private.current_role()='super_admin') with check(retailflow_private.current_role()='super_admin');
create policy billing_admin_read on public.organisation_billing for select to authenticated using(retailflow_private.admin_of(organisation_id));
insert into public.organisation_billing(organisation_id) select id from public.organisations;
create table public.billing_reminders(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations on delete cascade,due_on date not null,message text not null,created_at timestamptz not null default now(),sent_on date not null default current_date,unique(organisation_id,due_on,sent_on));
alter table public.billing_reminders enable row level security;
create policy reminder_super on public.billing_reminders for select to authenticated using(retailflow_private.current_role()='super_admin');
create policy reminder_admin on public.billing_reminders for select to authenticated using(retailflow_private.admin_of(organisation_id));
create table public.platform_announcements(id uuid primary key default gen_random_uuid(),organisation_id uuid references public.organisations on delete cascade,title text not null check(length(title) between 1 and 200),body text not null check(length(body) between 1 and 5000),audience text not null check(audience in ('all','org_admin','store_manager','management')),created_at timestamptz not null default now());
alter table public.platform_announcements enable row level security;
create policy platform_notice_super on public.platform_announcements for all to authenticated using(retailflow_private.current_role()='super_admin') with check(retailflow_private.current_role()='super_admin');
create policy platform_notice_read on public.platform_announcements for select to authenticated using(retailflow_private.current_org() is not null and (organisation_id is null or organisation_id=retailflow_private.current_org()) and (audience='all' or audience=retailflow_private.current_role()::text or (audience='management' and retailflow_private.current_role() in ('org_admin','store_manager'))));
create function public.create_organisation_with_admin(p_actor uuid,p_org uuid,p_name text,p_user uuid,p_admin_name text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=p_actor and active and role='super_admin') then raise exception 'Permission denied';end if;
 perform set_config('retailflow.audit_actor',p_actor::text,true);
 insert into public.organisations(id,name) values(p_org,p_name);
 insert into public.organisation_billing(organisation_id) values(p_org);
 insert into public.profiles(id,organisation_id,role,full_name) values(p_user,p_org,'org_admin',p_admin_name);
 insert into public.audit_logs(organisation_id,actor_id,action,entity,entity_id) values(null,p_actor,'ORG_ADMIN_CREATED','profiles',p_user::text);
end $$;
revoke all on function public.create_organisation_with_admin(uuid,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.create_organisation_with_admin(uuid,uuid,text,uuid,text) to service_role;
-- Only organisation/admin metadata and scalar headcount leave this projection, never employee rows.
create function public.platform_organisations() returns table(id uuid,name text,active boolean,activated_on date,terminated_on date,employee_count bigint,administrators jsonb,payment_status text,monthly_fee numeric,currency text,next_due_on date,last_paid_on date) language plpgsql stable security definer set search_path='' as $$
begin
 if retailflow_private.current_role() is distinct from 'super_admin' then raise exception 'Permission denied';end if;
 return query select o.id,o.name,o.active,o.activated_on,o.terminated_on,(select count(*) from public.employees e where e.organisation_id=o.id),coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'full_name',p.full_name,'email',u.email,'active',p.active) order by p.full_name) from public.profiles p join auth.users u on u.id=p.id where p.organisation_id=o.id and p.role='org_admin'),'[]'::jsonb),coalesce(b.payment_status,'not_configured'),b.monthly_fee,coalesce(b.currency,'GBP'),b.next_due_on,b.last_paid_on from public.organisations o left join public.organisation_billing b on b.organisation_id=o.id order by o.name;
end $$;
revoke all on function public.platform_organisations() from public,anon;
grant execute on function public.platform_organisations() to authenticated,service_role;
create function public.send_billing_reminder(p_org uuid) returns void language plpgsql security definer set search_path='' as $$
declare b public.organisation_billing;
begin
 if retailflow_private.current_role() is distinct from 'super_admin' then raise exception 'Permission denied';end if;
 select * into b from public.organisation_billing where organisation_id=p_org for update;
 if b.organisation_id is null or b.next_due_on is null or b.next_due_on>=current_date or b.payment_status not in ('unpaid','overdue','paid') or (b.last_paid_on is not null and b.last_paid_on>=b.next_due_on) then raise exception 'No overdue payment is eligible for a reminder';end if;
 insert into public.billing_reminders(organisation_id,due_on,message) values(p_org,b.next_due_on,'RetailFlow subscription payment was due on '||b.next_due_on::text||'. Please contact platform administration to confirm payment.') on conflict(organisation_id,due_on,sent_on) do nothing;
end $$;
revoke all on function public.send_billing_reminder(uuid) from public,anon;
grant execute on function public.send_billing_reminder(uuid) to authenticated,service_role;
alter table public.shifts add column break_minutes integer not null default 0 check(break_minutes>=0 and break_minutes<extract(epoch from (ends-starts))/60);
create table public.time_entries(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,employee_id uuid not null,work_date date not null,starts time not null,ends time not null,break_minutes integer not null default 0,approved boolean not null default false,notes text not null default '' check(length(notes)<=1000),created_at timestamptz not null default now(),foreign key(employee_id,organisation_id) references public.employees(id,organisation_id),check(ends>starts),check(break_minutes>=0 and break_minutes<extract(epoch from(ends-starts))/60),unique(employee_id,work_date,starts));
alter table public.time_entries enable row level security;
create policy actual_hours_manage on public.time_entries for all to authenticated using(retailflow_private.admin_of(organisation_id) or retailflow_private.manager_of(organisation_id)) with check(retailflow_private.admin_of(organisation_id) or retailflow_private.manager_of(organisation_id));
create policy actual_hours_own on public.time_entries for select to authenticated using(organisation_id=retailflow_private.current_org() and employee_id=retailflow_private.own_employee());
create index actual_hours_org_date on public.time_entries(organisation_id,work_date);
create table public.payroll_records(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,employee_id uuid not null,paid_on date not null,period text not null check(length(period) between 1 and 100),gross_pay numeric(12,2) not null check(gross_pay>=0),net_pay numeric(12,2) not null check(net_pay>=0),employer_ni numeric(12,2) not null default 0 check(employer_ni>=0),employer_pension numeric(12,2) not null default 0 check(employer_pension>=0),currency text not null default 'GBP' check(currency in ('GBP','EUR','USD')),notes text not null default '' check(length(notes)<=1000),created_at timestamptz not null default now(),foreign key(employee_id,organisation_id) references public.employees(id,organisation_id));
alter table public.payroll_records enable row level security;
create policy finance_admin on public.payroll_records for all to authenticated using(retailflow_private.admin_of(organisation_id)) with check(retailflow_private.admin_of(organisation_id));
create unique index payroll_records_employee_run on public.payroll_records(organisation_id,employee_id,paid_on,period,currency);
create index payroll_org_paid on public.payroll_records(organisation_id,paid_on);
create table public.supplier_contracts(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,title text not null check(length(title) between 1 and 200),supplier_name text not null default '',supplier_email text not null default '',start_date date,end_date date,renewal_notice_days integer not null default 30 check(renewal_notice_days between 0 and 730),renewal_due_on date generated always as(end_date-renewal_notice_days) stored,cost_amount numeric(12,2) check(cost_amount>=0),currency text not null default 'GBP' check(currency in ('GBP','USD','EUR')),cost_frequency text not null default 'monthly' check(cost_frequency in ('monthly','quarterly','yearly','one_off')),source_path text not null unique,excerpt text not null default '' check(length(excerpt)<=10000),notes text not null default '' check(length(notes)<=3000),status text not null default 'draft' check(status in ('draft','confirmed')),created_at timestamptz not null default now(),check(start_date is null or end_date is null or end_date>=start_date),check(split_part(source_path,'/',1)=organisation_id::text),check(status='draft' or length(supplier_name)>0));
alter table public.supplier_contracts enable row level security;
create policy register_manage on public.supplier_contracts for all to authenticated using(retailflow_private.admin_of(organisation_id) or retailflow_private.manager_of(organisation_id)) with check(retailflow_private.admin_of(organisation_id) or retailflow_private.manager_of(organisation_id));
create index register_org_renewal on public.supplier_contracts(organisation_id,renewal_due_on);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('register-files','register-files',false,4194304,array['application/pdf','image/jpeg','image/png']);
create policy register_storage_read on storage.objects for select to authenticated using(bucket_id='register-files' and (storage.foldername(name))[1]=retailflow_private.current_org()::text and (retailflow_private.admin_of(retailflow_private.current_org()) or retailflow_private.manager_of(retailflow_private.current_org())));
create policy register_storage_insert on storage.objects for insert to authenticated with check(bucket_id='register-files' and (storage.foldername(name))[1]=retailflow_private.current_org()::text and (retailflow_private.admin_of(retailflow_private.current_org()) or retailflow_private.manager_of(retailflow_private.current_org())));
create policy register_storage_delete on storage.objects for delete to authenticated using(bucket_id='register-files' and (storage.foldername(name))[1]=retailflow_private.current_org()::text and (retailflow_private.admin_of(retailflow_private.current_org()) or retailflow_private.manager_of(retailflow_private.current_org())));
create function public.report_directory() returns table(id uuid,full_name text) language plpgsql stable security definer set search_path='' as $$ begin if retailflow_private.current_role() not in ('org_admin','store_manager') or retailflow_private.current_org() is null then raise exception 'Permission denied';end if;return query select e.id,e.full_name from public.employees e where e.organisation_id=retailflow_private.current_org() order by e.full_name;end $$;
revoke all on function public.report_directory() from public,anon;
grant execute on function public.report_directory() to authenticated,service_role;
-- Replace the narrow calendar projection to include unpaid breaks, without widening employee-table access.
drop function public.team_calendar(date,date);
create function public.team_calendar(p_start date,p_end date) returns table(id uuid,employee_id uuid,full_name text,event_date date,event_type text,starts time,ends time,location text,break_minutes integer) language plpgsql stable security definer set search_path='' as $$
begin
 if retailflow_private.current_role() not in ('org_admin','store_manager','employee') or retailflow_private.current_org() is null then raise exception 'Permission denied';end if;
 if p_start is null or p_end is null or p_end<p_start or p_end-p_start>62 then raise exception 'Choose a calendar range up to 63 days';end if;
 return query select s.id,s.employee_id,e.full_name,s.shift_date,'shift'::text,s.starts,s.ends,s.location,s.break_minutes from public.shifts s join public.employees e on e.id=s.employee_id where s.organisation_id=retailflow_private.current_org() and s.shift_date between p_start and p_end
 union all select h.id,h.employee_id,e.full_name,d::date,'holiday'::text,null::time,null::time,''::text,0 from public.holidays h join public.employees e on e.id=h.employee_id cross join lateral generate_series(greatest(h.start_date,p_start)::timestamp,least(h.end_date,p_end)::timestamp,interval '1 day') d where h.organisation_id=retailflow_private.current_org() and h.status='approved' and h.start_date<=p_end and h.end_date>=p_start
 union all select a.id,a.employee_id,e.full_name,d::date,a.category,null::time,null::time,''::text,0 from public.absences a join public.employees e on e.id=a.employee_id cross join lateral generate_series(greatest(a.start_date,p_start)::timestamp,least(a.end_date,p_end)::timestamp,interval '1 day') d where a.organisation_id=retailflow_private.current_org() and a.status='approved' and a.start_date<=p_end and a.end_date>=p_start;
end $$;
revoke all on function public.team_calendar(date,date) from public,anon;
grant execute on function public.team_calendar(date,date) to authenticated,service_role;
create function public.log_platform_billing() returns trigger language plpgsql security definer set search_path='' as $$ declare r jsonb;begin r=case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end;insert into public.audit_logs(organisation_id,actor_id,action,entity,entity_id) values(null,coalesce(auth.uid(),nullif(current_setting('retailflow.audit_actor',true),'')::uuid),TG_OP,TG_TABLE_NAME,coalesce(r->>'id',r->>'organisation_id'));if TG_OP='DELETE' then return old;end if;return new;end $$;
revoke all on function public.log_platform_billing() from public,anon,authenticated;
create trigger audit_change after insert or update or delete on public.organisation_billing for each row execute function public.log_platform_billing();
create trigger audit_change after insert or update or delete on public.billing_reminders for each row execute function public.log_platform_billing();
create trigger audit_change after insert or update or delete on public.platform_announcements for each row execute function public.log_platform_billing();
create function public.validate_actual_hours() returns trigger language plpgsql security definer set search_path='' as $$ begin perform 1 from public.employees where id=new.employee_id and organisation_id=new.organisation_id for update;if not found then raise exception 'Employee unavailable';end if;if exists(select 1 from public.time_entries where employee_id=new.employee_id and work_date=new.work_date and id<>new.id and starts<new.ends and ends>new.starts) then raise exception 'Actual hours overlap an existing entry';end if;return new;end $$;
revoke all on function public.validate_actual_hours() from public,anon,authenticated;
create trigger actual_hours_validation before insert or update on public.time_entries for each row execute function public.validate_actual_hours();
do $$ declare t text;begin foreach t in array array['time_entries','payroll_records','supplier_contracts'] loop execute format('create trigger audit_change after insert or update or delete on public.%I for each row execute function public.log_change()',t);end loop;end $$;
revoke all on public.organisation_billing,public.billing_reminders,public.platform_announcements,public.time_entries,public.payroll_records,public.supplier_contracts from anon,authenticated;
grant select,insert,update,delete on public.organisation_billing,public.platform_announcements,public.time_entries,public.payroll_records,public.supplier_contracts to authenticated,service_role;
grant select on public.billing_reminders to authenticated;
grant select,insert,update,delete on public.billing_reminders to service_role;
notify pgrst,'reload schema';
commit;
