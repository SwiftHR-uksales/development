begin;
alter table public.holidays add column requested_hours numeric(7,2) check(requested_hours>0),add column requested_hours_by_date jsonb;
alter table public.absences add column requested_hours numeric(7,2) check(requested_hours>0),add column requested_hours_by_date jsonb;
-- Preserve existing values while supporting fractional-day deductions from entered hours.
alter table public.holidays alter column days type numeric(12,4);
alter table public.leave_charges alter column quantity type numeric(12,4);
create function public.validate_requested_absence_hours() returns trigger language plpgsql security definer set search_path='' as $$
declare kind text;actor text:=retailflow_private.current_role();d date;capacity bigint;remaining_capacity bigint;remaining_hours bigint;portion bigint;allocation jsonb:='{}'::jsonb;begin
 kind:=case when tg_table_name='holidays' then 'holiday' else to_jsonb(new)->>'category' end;
 if actor is not null then
  if new.organisation_id<>retailflow_private.current_org() or (actor='employee' and new.employee_id<>retailflow_private.own_employee()) then raise exception 'Permission denied';end if;
 end if;
 if tg_op='UPDATE' then
  if new.requested_hours is distinct from old.requested_hours or (old.requested_hours is not null and (to_jsonb(new)->>'category') is distinct from (to_jsonb(old)->>'category')) then raise exception 'Cancel and resubmit to change requested hours or absence type';end if;
  if (new.start_date,new.end_date) is not distinct from (old.start_date,old.end_date) then new.requested_hours_by_date:=old.requested_hours_by_date;return new;end if;
 end if;
 if new.requested_hours is null then
  -- Existing records and privileged historical imports retain their original calculations.
  if tg_op='INSERT' and actor is not null and kind in('holiday','absence') then raise exception 'Total hours is required for holiday and other absence requests';end if;
  new.requested_hours_by_date:=null;return new;
 end if;
 if kind='sick' then raise exception 'Sickness requests use the existing hours-review workflow';end if;
 if new.end_date<new.start_date or new.end_date-new.start_date>365 or new.requested_hours<=0 or new.requested_hours>(new.end_date-new.start_date+1)*24 then raise exception 'Enter valid positive Total hours within the selected dates';end if;
 perform 1 from public.employees where id=new.employee_id and organisation_id=new.organisation_id for update;if not found then raise exception 'Employee unavailable';end if;
 if kind='holiday' and not exists(select 1 from public.leave_policies where employee_id=new.employee_id and leave_year=extract(year from new.start_date)) then raise exception 'A reviewed work-pattern leave policy is required for this employee and year';end if;
 select sum(case when p.id is null then 2400 else round((p.work_pattern->>(extract(isodow from x)::integer-1))::numeric*100)::bigint end) into remaining_capacity from generate_series(new.start_date::timestamp,new.end_date::timestamp,interval '1 day') x left join public.leave_policies p on p.employee_id=new.employee_id and p.leave_year=extract(year from x);
 remaining_hours:=round(new.requested_hours*100)::bigint;
 if remaining_capacity is null or remaining_hours>remaining_capacity then raise exception 'Total hours exceeds configured working hours for the selected dates';end if;
 for d in select x::date from generate_series(new.start_date::timestamp,new.end_date::timestamp,interval '1 day') x order by x loop
  select case when p.id is null then 2400 else round((p.work_pattern->>(extract(isodow from d)::integer-1))::numeric*100)::bigint end into capacity from (select 1) seed left join public.leave_policies p on p.employee_id=new.employee_id and p.leave_year=extract(year from d);
  portion:=case when capacity=0 or remaining_capacity=0 then 0 else least(capacity,round(remaining_hours::numeric*capacity/remaining_capacity)::bigint) end;
  allocation:=allocation||jsonb_build_object(d::text,portion::numeric/100);remaining_hours:=remaining_hours-portion;remaining_capacity:=remaining_capacity-capacity;
 end loop;
 if remaining_hours<>0 then raise exception 'Unable to allocate requested hours';end if;new.requested_hours_by_date:=allocation;return new;
end $$;
create trigger b_requested_hours before insert or update on public.holidays for each row execute function public.validate_requested_absence_hours();
create trigger b_requested_hours before insert or update on public.absences for each row execute function public.validate_requested_absence_hours();

create or replace function public.validate_holiday() returns trigger language plpgsql security definer set search_path='' as $$ declare p public.leave_policies;used numeric;quantity numeric;begin perform 1 from public.employees where id=new.employee_id and organisation_id=new.organisation_id for update;if not found then raise exception 'Employee not found';end if;
 if TG_OP='UPDATE' and old.charge_unit='legacy_calendar_days' then if (new.start_date,new.end_date) is distinct from (old.start_date,old.end_date) then raise exception 'Historical dates are retained. Cancel and resubmit a reviewed work-pattern request';end if;new.days:=old.days;new.charge_unit:=old.charge_unit;if new.status='approved' and old.status<>'approved' then raise exception 'This legacy request needs review. Cancel it and submit a work-pattern request; historical records are retained';end if;return new;end if;
 if new.status not in('pending','approved') then if TG_OP='UPDATE' then new.days:=old.days;new.charge_unit:=old.charge_unit;end if;return new;end if;
 select * into p from public.leave_policies where employee_id=new.employee_id and leave_year=extract(year from new.start_date) for update;if p.id is null then raise exception 'A reviewed work-pattern leave policy is required for this employee and year';end if;
 if new.requested_hours is not null then
  select coalesce(sum(case when p.unit='hours' then (new.requested_hours_by_date->>(d::date)::text)::numeric else (new.requested_hours_by_date->>(d::date)::text)::numeric/nullif((p.work_pattern->>(extract(isodow from d)::integer-1))::numeric,0) end),0) into quantity from generate_series(new.start_date::timestamp,new.end_date::timestamp,interval '1 day') d;
  if quantity<=0 then raise exception 'The selected dates contain no requested working hours';end if;new.days:=round(quantity,4);new.charge_unit:=p.unit;
 else
 select coalesce(sum(case when p.unit='hours' then (p.work_pattern->>(extract(isodow from d)::integer-1))::numeric when (p.work_pattern->>(extract(isodow from d)::integer-1))::numeric>0 then 1 else 0 end),0) into quantity from generate_series(new.start_date::timestamp,new.end_date::timestamp,interval '1 day') d;if quantity<=0 then raise exception 'The selected dates contain no configured working days or hours';end if;new.days:=round(quantity,2);new.charge_unit:=p.unit;
 end if;
 if exists(select 1 from public.holidays h where h.employee_id=new.employee_id and h.id<>new.id and h.status in('pending','approved') and h.start_date<=new.end_date and h.end_date>=new.start_date) then raise exception 'Holiday dates overlap an existing request';end if;
 if new.status='approved' and exists(select 1 from public.holidays h where h.employee_id=new.employee_id and h.id<>new.id and h.status='approved' and h.charge_unit='legacy_calendar_days' and extract(year from h.start_date)=p.leave_year and not exists(select 1 from public.leave_charges c where c.holiday_id=h.id)) then raise exception 'Review historical calendar-day charges before approving new leave';end if;
 select coalesce(sum(c.quantity),0) into used from public.leave_charges c join public.holidays h on h.id=c.holiday_id where c.policy_id=p.id and h.status='approved' and h.id<>new.id;if used+quantity>p.allowance then raise exception 'Holiday allowance exceeded';end if;return new;end $$;

create or replace function public.review_time_away_pay(p_entries jsonb) returns integer language plpgsql security definer set search_path='' as $$ declare org uuid:=retailflow_private.current_org();v jsonb;e public.employees;day date;kind text;source uuid;qty numeric;mode text;pay numeric;rate numeric;n integer:=0;matches integer;expected_hours numeric;begin
 if not retailflow_private.admin_of(org) or jsonb_typeof(p_entries)<>'array' or jsonb_array_length(p_entries) not between 1 and 7 then raise exception 'Only Org Admin can review up to seven time-away dates';end if;
 perform 1 from public.organisations where id=org for update;
 for v in select * from jsonb_array_elements(p_entries) loop
  select * into e from public.employees where id=(v->>'employee_id')::uuid and organisation_id=org for update;if not found then raise exception 'Employee unavailable';end if;
  day:=(v->>'work_date')::date;kind:=v->>'source_kind';source:=(v->>'source_id')::uuid;qty:=(v->>'hours')::numeric;mode:=v->>'pay_mode';
  if day is null or qty is null or qty<0 or qty>24 or kind not in('holiday','sick','absence') or mode not in('unpaid','hourly','fixed') then raise exception 'Invalid time-away payroll details';end if;
  select count(*) into matches from (select id,'holiday' as category from public.holidays where organisation_id=org and employee_id=e.id and status='approved' and day between start_date and end_date union all select id,category from public.absences where organisation_id=org and employee_id=e.id and status='approved' and day between start_date and end_date) r;
  if matches<>1 or not exists(select 1 from (select id,'holiday' as category from public.holidays where organisation_id=org and employee_id=e.id and status='approved' and day between start_date and end_date union all select id,category from public.absences where organisation_id=org and employee_id=e.id and status='approved' and day between start_date and end_date) r where id=source and category=kind) then raise exception 'Resolve overlapping or unapproved absence requests before payroll review';end if;
  select (r.by_date->>day::text)::numeric into expected_hours from (select id,requested_hours_by_date as by_date from public.holidays where organisation_id=org and employee_id=e.id union all select id,requested_hours_by_date from public.absences where organisation_id=org and employee_id=e.id) r where r.id=source;
  if expected_hours is not null and qty<>expected_hours then raise exception 'Payroll hours must match the approved absence request';end if;
  if mode='hourly' then if kind<>'holiday' or e.hourly_pay is null then raise exception 'Paid holiday requires an employee hourly wage';end if;rate:=e.hourly_pay;pay:=round(qty*rate,2);
  elsif mode='fixed' then if kind='holiday' or not(v ? 'amount') or v->>'amount' is null then raise exception 'Enter the approved sick or other absence amount explicitly';end if;rate:=null;pay:=(v->>'amount')::numeric;if pay<0 then raise exception 'Pay must not be negative';end if;
  else rate:=null;pay:=0;end if;
  insert into public.payroll_time_away_days(organisation_id,employee_id,work_date,source_kind,source_id,hours,pay_mode,hourly_pay,amount,approved_by) values(org,e.id,day,kind,source,qty,mode,rate,pay,auth.uid()) on conflict(employee_id,work_date) do update set source_kind=excluded.source_kind,source_id=excluded.source_id,hours=excluded.hours,pay_mode=excluded.pay_mode,hourly_pay=excluded.hourly_pay,amount=excluded.amount,approved_by=auth.uid(),approved_at=clock_timestamp();n:=n+1;
 end loop;return n;
end $$;

create or replace function public.invalidate_time_away_pay() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if tg_op='DELETE' then delete from public.payroll_time_away_days where source_id=old.id;return old;end if;
 if (new.employee_id,new.start_date,new.end_date,new.status,new.requested_hours,to_jsonb(new)->>'category') is distinct from (old.employee_id,old.start_date,old.end_date,old.status,old.requested_hours,to_jsonb(old)->>'category') then delete from public.payroll_time_away_days where source_id=old.id;end if;return new;
end $$;

-- Aggregate reports use the same daily hours without exposing request reasons.
create or replace function public.absence_rate_metrics(p_from date,p_to date,p_employee uuid default null,p_location text default null) returns table(available_hours numeric,sickness_hours numeric,other_hours numeric,covered_employees bigint,unconfigured_employees bigint) language plpgsql stable security definer set search_path='' as $$ begin
 if retailflow_private.current_role() not in('org_admin','store_manager') or retailflow_private.current_org() is null then raise exception 'Permission denied';end if;if p_from is null or p_to is null or p_to<p_from or p_to-p_from>365 then raise exception 'Choose a range of at most 366 days';end if;
 return query with staff as(select e.* from public.employees e where e.organisation_id=retailflow_private.current_org() and (p_employee is null or e.id=p_employee) and (p_location is null or e.location=p_location) and e.start_date<=p_to and (e.end_date is null or e.end_date>=p_from)),planned as(select e.id,d::date as day,p.id as policy_id,case when p.id is not null then (p.work_pattern->>(extract(isodow from d)::integer-1))::numeric else null end as hours from staff e cross join lateral generate_series(greatest(p_from,e.start_date)::timestamp,least(p_to,coalesce(e.end_date,p_to))::timestamp,interval '1 day') d left join public.leave_policies p on p.employee_id=e.id and p.leave_year=extract(year from d)),flags as(select x.*,least(x.hours,coalesce((select sum(coalesce((h.requested_hours_by_date->>x.day::text)::numeric,x.hours)) from public.holidays h where h.employee_id=x.id and h.status='approved' and x.day between h.start_date and h.end_date),0)) as holiday,least(x.hours,coalesce((select sum(coalesce((a.requested_hours_by_date->>x.day::text)::numeric,x.hours)) from public.absences a where a.employee_id=x.id and a.status='approved' and a.category='sick' and x.day between a.start_date and a.end_date),0)) as sick,least(x.hours,coalesce((select sum(coalesce((a.requested_hours_by_date->>x.day::text)::numeric,x.hours)) from public.absences a where a.employee_id=x.id and a.status='approved' and a.category='absence' and x.day between a.start_date and a.end_date),0)) as other from planned x)
 select coalesce(sum(greatest(f.hours-f.holiday,0)),0),coalesce(sum(least(f.sick,greatest(f.hours-f.holiday,0))),0),coalesce(sum(least(f.other,greatest(f.hours-f.holiday-f.sick,0))),0),(select count(distinct id) from planned where policy_id is not null),(select count(distinct id) from planned where policy_id is null) from flags f;end $$;

revoke all on function public.validate_requested_absence_hours() from public,anon,authenticated;
commit;
