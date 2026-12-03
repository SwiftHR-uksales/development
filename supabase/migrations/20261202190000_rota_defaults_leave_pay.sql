begin;
alter table public.organisations add column rota_start_day integer not null default 0 check(rota_start_day between 0 and 6);
alter table public.rota_publications add column content_hash text;
create function public.set_rota_start_day(p_day integer) returns void language plpgsql security definer set search_path='' as $$ begin
 if retailflow_private.current_role() not in('org_admin','store_manager') or p_day is null or p_day not between 0 and 6 then raise exception 'Permission denied or invalid weekday';end if;
 update public.organisations set rota_start_day=p_day where id=retailflow_private.current_org() and active;if not found then raise exception 'Organisation unavailable';end if;
end $$;
create function retailflow_private.rota_hash(p_org uuid,p_week date) returns text language sql stable set search_path='' as $$
 select md5(coalesce(jsonb_agg(jsonb_build_array(s.id,s.employee_id,s.shift_date,s.starts,s.ends,s.break_minutes,s.location) order by s.id)::text,'[]')) from public.shifts s where s.organisation_id=p_org and s.shift_date between p_week and p_week+6;
$$;
create function public.rota_week_changed(p_week date) returns boolean language plpgsql stable security definer set search_path='' as $$ declare org uuid:=retailflow_private.current_org();begin
 if retailflow_private.current_role() not in('org_admin','store_manager') or org is null or p_week is null then raise exception 'Permission denied';end if;
 return exists(select 1 from public.shifts where organisation_id=org and shift_date between p_week and p_week+6 and publication_status='draft') or not exists(select 1 from public.rota_publications r where r.organisation_id=org and r.week_start=p_week and r.content_hash=retailflow_private.rota_hash(org,p_week));
end $$;
alter function public.publish_rota_week(date,boolean) rename to publish_rota_snapshot;
alter function public.publish_rota_snapshot(date,boolean) set schema retailflow_private;
revoke all on function retailflow_private.publish_rota_snapshot(date,boolean) from public,anon,authenticated,service_role;
create function public.publish_rota_week(p_week date,p_acknowledge_absences boolean default false) returns integer language plpgsql security definer set search_path='' as $$ declare org uuid:=retailflow_private.current_org();n integer;fingerprint text;begin
 if retailflow_private.current_role() not in('org_admin','store_manager') or org is null or p_week is null then raise exception 'Permission denied';end if;
 perform 1 from public.organisations where id=org and active for update;if not found then raise exception 'Organisation unavailable';end if;
 -- Employee locks are shared with shift validation, serialising changes with publication.
 perform 1 from public.employees where organisation_id=org order by id for update;
 fingerprint:=retailflow_private.rota_hash(org,p_week);
 if not exists(select 1 from public.shifts where organisation_id=org and shift_date between p_week and p_week+6 and publication_status='draft') and exists(select 1 from public.rota_publications where organisation_id=org and week_start=p_week and content_hash=fingerprint) then return 0;end if;
 n:=retailflow_private.publish_rota_snapshot(p_week,p_acknowledge_absences);
 update public.rota_publications set content_hash=fingerprint where organisation_id=org and week_start=p_week;return n;
end $$;
create table public.payroll_time_away_days(
 id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,employee_id uuid not null,
 work_date date not null,source_kind text not null check(source_kind in('holiday','sick','absence')),source_id uuid not null,
 hours numeric(7,2) not null check(hours between 0 and 24),pay_mode text not null check(pay_mode in('unpaid','hourly','fixed')),
 hourly_pay numeric(10,2),amount numeric(12,2) not null check(amount>=0),approved_by uuid references public.profiles,approved_at timestamptz not null default now(),
 foreign key(employee_id,organisation_id) references public.employees(id,organisation_id),unique(employee_id,work_date),
 check((pay_mode='unpaid' and amount=0 and hourly_pay is null) or (pay_mode='hourly' and source_kind='holiday' and hourly_pay>=0) or (pay_mode='fixed' and source_kind<>'holiday' and hourly_pay is null))
);
alter table public.payroll_time_away_days enable row level security;
create policy away_pay_admin on public.payroll_time_away_days for select to authenticated using(retailflow_private.admin_of(organisation_id));
revoke all on public.payroll_time_away_days from public,anon,authenticated;
grant select on public.payroll_time_away_days to authenticated;grant all on public.payroll_time_away_days to service_role;
create function public.review_time_away_pay(p_entries jsonb) returns integer language plpgsql security definer set search_path='' as $$ declare org uuid:=retailflow_private.current_org();v jsonb;e public.employees;day date;kind text;source uuid;qty numeric;mode text;pay numeric;rate numeric;n integer:=0;matches integer;begin
 if not retailflow_private.admin_of(org) or jsonb_typeof(p_entries)<>'array' or jsonb_array_length(p_entries) not between 1 and 7 then raise exception 'Only Org Admin can review up to seven time-away dates';end if;
 perform 1 from public.organisations where id=org for update;
 for v in select * from jsonb_array_elements(p_entries) loop
  select * into e from public.employees where id=(v->>'employee_id')::uuid and organisation_id=org for update;if not found then raise exception 'Employee unavailable';end if;
  day:=(v->>'work_date')::date;kind:=v->>'source_kind';source:=(v->>'source_id')::uuid;qty:=(v->>'hours')::numeric;mode:=v->>'pay_mode';
  if day is null or qty is null or qty<0 or qty>24 or kind not in('holiday','sick','absence') or mode not in('unpaid','hourly','fixed') then raise exception 'Invalid time-away payroll details';end if;
  select count(*) into matches from (select id,'holiday' as category from public.holidays where organisation_id=org and employee_id=e.id and status='approved' and day between start_date and end_date union all select id,category from public.absences where organisation_id=org and employee_id=e.id and status='approved' and day between start_date and end_date) r;
  if matches<>1 or not exists(select 1 from (select id,'holiday' as category from public.holidays where organisation_id=org and employee_id=e.id and status='approved' and day between start_date and end_date union all select id,category from public.absences where organisation_id=org and employee_id=e.id and status='approved' and day between start_date and end_date) r where id=source and category=kind) then raise exception 'Resolve overlapping or unapproved absence requests before payroll review';end if;
  if mode='hourly' then if kind<>'holiday' or e.hourly_pay is null then raise exception 'Paid holiday requires an employee hourly wage';end if;rate:=e.hourly_pay;pay:=round(round(qty*60)*rate/60,2);
  elsif mode='fixed' then if kind='holiday' or not(v ? 'amount') or v->>'amount' is null then raise exception 'Enter the approved sick or other absence amount explicitly';end if;rate:=null;pay:=(v->>'amount')::numeric;if pay<0 then raise exception 'Pay must not be negative';end if;
  else rate:=null;pay:=0;end if;
  insert into public.payroll_time_away_days(organisation_id,employee_id,work_date,source_kind,source_id,hours,pay_mode,hourly_pay,amount,approved_by) values(org,e.id,day,kind,source,qty,mode,rate,pay,auth.uid()) on conflict(employee_id,work_date) do update set source_kind=excluded.source_kind,source_id=excluded.source_id,hours=excluded.hours,pay_mode=excluded.pay_mode,hourly_pay=excluded.hourly_pay,amount=excluded.amount,approved_by=auth.uid(),approved_at=clock_timestamp();n:=n+1;
 end loop;return n;
end $$;
create function public.invalidate_time_away_pay() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if tg_op='DELETE' then delete from public.payroll_time_away_days where source_id=old.id;return old;end if;
 if (new.employee_id,new.start_date,new.end_date,new.status) is distinct from (old.employee_id,old.start_date,old.end_date,old.status) then delete from public.payroll_time_away_days where source_id=old.id;end if;return new;
end $$;
create trigger holiday_pay_invalidate after update or delete on public.holidays for each row execute function public.invalidate_time_away_pay();
create trigger absence_pay_invalidate after update or delete on public.absences for each row execute function public.invalidate_time_away_pay();
create trigger audit_change after insert or update or delete on public.payroll_time_away_days for each row execute function public.log_change();
-- Complete, labelled amounts feed finance automatically. Ambiguous/missing fields never become zero.
create function public.sync_payslip_amount(p_review uuid) returns uuid language plpgsql security definer set search_path='' as $$ declare org uuid:=retailflow_private.current_org();r public.payslip_amount_reviews;d public.documents;existing uuid;n integer;result uuid;begin
 if not retailflow_private.admin_of(org) then raise exception 'Only Org Admin can import payroll amounts';end if;
 perform 1 from public.organisations where id=org for update;
 select * into r from public.payslip_amount_reviews where id=p_review and organisation_id=org for update;if not found then raise exception 'Payslip unavailable';end if;
 select * into d from public.documents where id=r.document_id and organisation_id=org and kind='payslip' and employee_id=r.employee_id;if not found then raise exception 'Source unavailable';end if;
 select id into result from public.payroll_records where document_id=d.id;if result is not null then return result;end if;
 if r.status<>'draft' or r.paid_on is null or r.gross_pay is null or r.net_pay is null or r.employer_ni is null or r.employer_pension is null or r.net_pay>r.gross_pay then return null;end if;
 select count(*) into n from public.payroll_records where organisation_id=org and employee_id=r.employee_id and paid_on=r.paid_on and currency=r.currency;
 if n>0 then
  select id into existing from public.payroll_records where organisation_id=org and employee_id=r.employee_id and paid_on=r.paid_on and currency=r.currency and document_id is null and gross_pay=r.gross_pay and net_pay=r.net_pay and employer_ni=r.employer_ni and employer_pension=r.employer_pension;
  if n<>1 or existing is null then update public.payslip_amount_reviews set extraction_note='A payment already exists for this employee and payment date. Check the source and link the correct record in Documents.' where id=r.id;return null;end if;
 end if;
 result:=public.confirm_payslip_amounts(r.id,r.paid_on,coalesce(nullif(d.period::text,''),r.paid_on::text),r.gross_pay,r.net_pay,r.employer_ni,r.employer_pension,r.currency,existing);return result;
end $$;
revoke all on function public.set_rota_start_day(integer),public.rota_week_changed(date),public.publish_rota_week(date,boolean),public.review_time_away_pay(jsonb),public.sync_payslip_amount(uuid),public.invalidate_time_away_pay(),retailflow_private.rota_hash(uuid,date) from public,anon,authenticated;
grant execute on function public.set_rota_start_day(integer),public.rota_week_changed(date),public.publish_rota_week(date,boolean),public.review_time_away_pay(jsonb),public.sync_payslip_amount(uuid) to authenticated,service_role;
commit;
