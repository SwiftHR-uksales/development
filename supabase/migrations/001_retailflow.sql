begin;
create type public.user_role as enum ('super_admin','org_admin','employee');
create table public.organisations(id uuid primary key default gen_random_uuid(),name text not null check(length(name)>0),active boolean not null default true,created_at timestamptz not null default now());
create table public.profiles(id uuid primary key references auth.users on delete cascade,organisation_id uuid references public.organisations,role public.user_role not null,full_name text not null,active boolean not null default true,created_at timestamptz not null default now(),check((role='super_admin' and organisation_id is null) or (role<>'super_admin' and organisation_id is not null)),unique(id,organisation_id));
create table public.employees(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,user_id uuid not null unique,full_name text not null,email text not null,job_title text not null,department text not null default '',phone text not null default '',start_date date not null,end_date date,employment_type text not null default 'Full time',holiday_allowance numeric(6,2) not null default 28 check(holiday_allowance>=0),created_at timestamptz not null default now(),unique(id,organisation_id),foreign key(user_id,organisation_id) references public.profiles(id,organisation_id),check(end_date is null or end_date>=start_date));
create table public.documents(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,employee_id uuid,title text not null,kind text not null check(kind in ('document','payslip','company')),path text not null unique,period date,created_at timestamptz not null default now(),foreign key(employee_id,organisation_id) references public.employees(id,organisation_id),check((kind='company' and employee_id is null) or (kind<>'company' and employee_id is not null)));
create table public.holidays(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,employee_id uuid not null,start_date date not null,end_date date not null,days numeric(6,2) not null check(days>0),reason text not null default '',status text not null default 'pending' check(status in ('pending','approved','rejected','cancelled')),created_at timestamptz not null default now(),foreign key(employee_id,organisation_id) references public.employees(id,organisation_id),check(end_date>=start_date),check(extract(year from start_date)=extract(year from end_date)));
create table public.shifts(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,employee_id uuid not null,shift_date date not null,starts time not null,ends time not null,location text not null default '',created_at timestamptz not null default now(),foreign key(employee_id,organisation_id) references public.employees(id,organisation_id),check(ends>starts),unique(employee_id,shift_date,starts));
create table public.compliance(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,employee_id uuid not null,category text not null check(category in ('Right to work','Training')),title text not null,expires_on date not null,notes text not null default '',created_at timestamptz not null default now(),foreign key(employee_id,organisation_id) references public.employees(id,organisation_id));
create table public.audit_logs(id bigint generated always as identity primary key,organisation_id uuid references public.organisations,actor_id uuid,action text not null,entity text not null,entity_id text not null,created_at timestamptz not null default now());
create function public.current_role() returns public.user_role language sql stable security definer set search_path=public as $$ select p.role from profiles p left join organisations o on p.organisation_id=o.id where p.id=auth.uid() and p.active and (p.role='super_admin' or o.active) $$;
create function public.current_org() returns uuid language sql stable security definer set search_path=public as $$ select organisation_id from profiles where id=auth.uid() and public.current_role() is not null $$;
create function public.own_employee() returns uuid language sql stable security definer set search_path=public as $$ select id from employees where user_id=auth.uid() and organisation_id=public.current_org() $$;
create function public.admin_of(org uuid) returns boolean language sql stable security definer set search_path=public as $$ select public.current_role()='org_admin' and org=public.current_org() $$;
alter table organisations enable row level security;
alter table profiles enable row level security;
alter table employees enable row level security;
alter table documents enable row level security;
alter table holidays enable row level security;
alter table shifts enable row level security;
alter table compliance enable row level security;
alter table audit_logs enable row level security;
create policy org_read on organisations for select to authenticated using(public.current_role()='super_admin' or id=public.current_org());
create policy org_manage on organisations for all to authenticated using(public.current_role()='super_admin') with check(public.current_role()='super_admin');
create policy profile_read on profiles for select to authenticated using((id=auth.uid() and public.current_role() is not null) or public.admin_of(organisation_id) or public.current_role()='super_admin');
create policy employee_read on employees for select to authenticated using(public.admin_of(organisation_id) or (user_id=auth.uid() and organisation_id=public.current_org()));
create policy employee_manage on employees for all to authenticated using(public.admin_of(organisation_id)) with check(public.admin_of(organisation_id));
create policy document_read on documents for select to authenticated using(public.admin_of(organisation_id) or (organisation_id=public.current_org() and (kind='company' or employee_id=public.own_employee())));
create policy document_manage on documents for all to authenticated using(public.admin_of(organisation_id)) with check(public.admin_of(organisation_id));
create policy holiday_read on holidays for select to authenticated using(public.admin_of(organisation_id) or (organisation_id=public.current_org() and employee_id=public.own_employee()));
create policy holiday_request on holidays for insert to authenticated with check(organisation_id=public.current_org() and employee_id=public.own_employee() and status='pending');
create policy holiday_manage on holidays for all to authenticated using(public.admin_of(organisation_id)) with check(public.admin_of(organisation_id));
create policy shift_read on shifts for select to authenticated using(public.admin_of(organisation_id) or (organisation_id=public.current_org() and employee_id=public.own_employee()));
create policy shift_manage on shifts for all to authenticated using(public.admin_of(organisation_id)) with check(public.admin_of(organisation_id));
create policy compliance_manage on compliance for all to authenticated using(public.admin_of(organisation_id)) with check(public.admin_of(organisation_id));
create policy audit_read on audit_logs for select to authenticated using(public.admin_of(organisation_id) or (public.current_role()='super_admin' and organisation_id is null));
create function public.log_change() returns trigger language plpgsql security definer set search_path=public as $$
declare row_data jsonb; org uuid;
begin row_data=case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end; org=case when TG_TABLE_NAME='organisations' then null else (row_data->>'organisation_id')::uuid end; insert into audit_logs(organisation_id,actor_id,action,entity,entity_id) values(org,auth.uid(),TG_OP,TG_TABLE_NAME,row_data->>'id'); return coalesce(new,old); end $$;
do $$ declare t text; begin foreach t in array array['organisations','profiles','employees','documents','holidays','shifts','compliance'] loop execute format('create trigger audit_change after insert or update or delete on public.%I for each row execute function public.log_change()',t); end loop; end $$;
-- Serialize holiday decisions against the employee allowance; clients cannot forge day counts.
create function public.validate_holiday() returns trigger language plpgsql security definer set search_path=public as $$
declare allowance numeric; used numeric;
begin
 select holiday_allowance into allowance from employees where id=new.employee_id and organisation_id=new.organisation_id for update;
 if allowance is null then raise exception 'Employee not found'; end if;
 new.days=(new.end_date-new.start_date)+1;
 if new.status in ('pending','approved') then
 if exists(select 1 from holidays where employee_id=new.employee_id and id<>new.id and status in ('pending','approved') and start_date<=new.end_date and end_date>=new.start_date) then raise exception 'Holiday dates overlap an existing request'; end if;
 select coalesce(sum(days),0) into used from holidays where employee_id=new.employee_id and id<>new.id and status='approved' and extract(year from start_date)=extract(year from new.start_date);
 if used+new.days>allowance then raise exception 'Holiday allowance exceeded'; end if;
 end if; return new; end $$;
create trigger holiday_validation before insert or update on holidays for each row execute function public.validate_holiday();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('employee-files','employee-files',false,10485760,array['application/pdf','image/jpeg','image/png']);
create policy file_upload on storage.objects for insert to authenticated with check(bucket_id='employee-files' and public.admin_of((storage.foldername(name))[1]::uuid));
create policy file_read on storage.objects for select to authenticated using(bucket_id='employee-files' and exists(select 1 from public.documents d where d.path=name));
create policy file_delete on storage.objects for delete to authenticated using(bucket_id='employee-files' and public.admin_of((storage.foldername(name))[1]::uuid));
-- No client can write profiles or audit logs. Privileged account provisioning is server-only.
revoke all on function public.log_change() from public;
revoke all on function public.validate_holiday() from public;
create index employees_org_idx on employees(organisation_id);
create index documents_org_idx on documents(organisation_id);
create index holidays_org_idx on holidays(organisation_id);
create index shifts_org_date_idx on shifts(organisation_id,shift_date);
create index compliance_org_idx on compliance(organisation_id);
-- Only one initial platform owner; additional platform accounts are intentionally unsupported.
create unique index single_super_admin on public.profiles((role)) where role='super_admin';
create function public.validate_shift() returns trigger language plpgsql security definer set search_path=public as $$
begin
 perform 1 from employees where id=new.employee_id and organisation_id=new.organisation_id for update;
 if exists(select 1 from shifts where employee_id=new.employee_id and shift_date=new.shift_date and id<>new.id and starts<new.ends and ends>new.starts) then raise exception 'Shift overlaps an existing shift'; end if;
 return new; end $$;
create trigger shift_validation before insert or update on public.shifts for each row execute function public.validate_shift();
revoke all on function public.validate_shift() from public;

commit;
