begin;
-- Keep the worked total (normal + overtime) intact; reclassify it against a captured weekly contract.
-- Paid leave consumes regular capacity but retains its explicit reviewed payment.
create function retailflow_private.allocate_weekly_overtime(p_org uuid,p_week date,p_employee uuid default null) returns void
language plpgsql security definer set search_path='' as $$
declare person record;day record;capacity numeric;worked numeric;regular numeric;paid numeric;
begin
 for person in select employee_id,case when count(contract_hours)=count(*) and count(distinct contract_hours)=1 then min(contract_hours) end as contract
  from public.payroll_schedule_days where organisation_id=p_org and publication_week=p_week and (p_employee is null or employee_id=p_employee) group by employee_id loop
  select coalesce(sum(hours),0) into paid from public.payroll_time_away_days where organisation_id=p_org and employee_id=person.employee_id and work_date between p_week and p_week+6 and pay_mode<>'unpaid';
  capacity:=case when person.contract is null then null else greatest(0,round(person.contract*60)-round(paid*60)) end;
  for day in select * from public.payroll_schedule_days where organisation_id=p_org and employee_id=person.employee_id and publication_week=p_week order by work_date,id for update loop
   worked:=round((day.approved_hours+day.overtime_hours)*60);
   regular:=case when not day.approved or capacity is null then worked else least(capacity,worked) end;
   if day.approved and capacity is not null then capacity:=capacity-regular;end if;
   update public.payroll_schedule_days set approved_hours=regular/60,overtime_hours=(worked-regular)/60 where id=day.id and (approved_hours,overtime_hours) is distinct from (regular/60,(worked-regular)/60);
  end loop;
 end loop;
end $$;
revoke all on function retailflow_private.allocate_weekly_overtime(uuid,date,uuid) from public,anon,authenticated,service_role;
create or replace function retailflow_private.publish_rota_snapshot(p_week date,p_acknowledge_absences boolean) returns integer language plpgsql security definer set search_path='' as $$ declare n integer;begin
 if exists(select 1 from public.shifts where organisation_id=retailflow_private.current_org() and shift_date between p_week and p_week+6 and not overtime_included and overtime_hours>0) then raise exception 'Legacy extra overtime must be included in the shift start/end times before publishing';end if;
 n:=retailflow_private.publish_rota_base(p_week,p_acknowledge_absences);
 update public.payroll_schedule_days d set overtime_hourly_pay=e.overtime_hourly_pay from public.employees e where e.id=d.employee_id and d.organisation_id=retailflow_private.current_org() and d.work_date between p_week and p_week+6;
 perform retailflow_private.allocate_weekly_overtime(retailflow_private.current_org(),p_week,null);return n;
end $$;
-- New rule and changes to contract/rates require a deliberate republish, not a silent rewrite of approved payroll.
create or replace function retailflow_private.rota_hash(p_org uuid,p_week date) returns text language sql stable set search_path='' as $$
 select md5('automatic-contract-paid-leave-v1:'||coalesce(jsonb_agg(jsonb_build_array(s.id,s.employee_id,s.shift_date,s.starts,s.ends,s.break_minutes,s.location,s.overtime_hours,s.overtime_included,e.contracted_weekly_hours,e.hourly_pay,e.overtime_hourly_pay) order by s.id)::text,'[]')) from public.shifts s join public.employees e on e.id=s.employee_id where s.organisation_id=p_org and s.shift_date between p_week and p_week+6;
$$;
create or replace function retailflow_private.capture_overtime_rate() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.approved and new.overtime_hourly_pay is null then select e.overtime_hourly_pay into new.overtime_hourly_pay from public.employees e where e.id=new.employee_id and e.organisation_id=new.organisation_id;end if;return new;
end $$;
alter function public.review_payroll_schedule(date,uuid,boolean) rename to review_payroll_schedule_base;
alter function public.review_payroll_schedule_base(date,uuid,boolean) set schema retailflow_private;
revoke all on function retailflow_private.review_payroll_schedule_base(date,uuid,boolean) from public,anon,authenticated,service_role;
create function public.review_payroll_schedule(p_week date,p_employee uuid default null,p_approved boolean default true) returns integer language plpgsql security definer set search_path='' as $$ declare n integer;week record;begin
 if auth.jwt()->>'aal' is distinct from 'aal2' or not retailflow_private.admin_of(retailflow_private.current_org()) then raise exception 'Only verified Org Admin can approve payroll';end if;
 n:=retailflow_private.review_payroll_schedule_base(p_week,p_employee,p_approved);
 for week in select distinct publication_week from public.payroll_schedule_days where organisation_id=retailflow_private.current_org() and work_date between p_week and p_week+6 loop perform retailflow_private.allocate_weekly_overtime(retailflow_private.current_org(),week.publication_week,p_employee);end loop;return n;
end $$;
revoke all on function public.review_payroll_schedule(date,uuid,boolean) from public,anon,authenticated;
grant execute on function public.review_payroll_schedule(date,uuid,boolean) to authenticated,service_role;
-- Recompute when reviewed leave is added, changed, withdrawn or invalidated by an absence change.
create function retailflow_private.leave_overtime_changed() returns trigger language plpgsql security definer set search_path='' as $$ declare rowdata record;week record;begin
 if tg_op='DELETE' then rowdata:=old;else rowdata:=new;end if;
 for week in select distinct publication_week from public.payroll_schedule_days where organisation_id=rowdata.organisation_id and employee_id=rowdata.employee_id and rowdata.work_date between publication_week and publication_week+6 loop
  perform retailflow_private.allocate_weekly_overtime(rowdata.organisation_id,week.publication_week,rowdata.employee_id);
 end loop;return null;
end $$;
revoke all on function retailflow_private.leave_overtime_changed() from public,anon,authenticated,service_role;
create trigger leave_overtime_changed after insert or update or delete on public.payroll_time_away_days for each row execute function retailflow_private.leave_overtime_changed();
create or replace function public.copy_previous_rota_week(p_week date) returns integer language plpgsql security definer set search_path='' as $$ declare org uuid:=retailflow_private.current_org();n integer;begin if auth.jwt()->>'aal' is distinct from 'aal2' then raise exception 'Two-factor authentication required';end if;if retailflow_private.current_role() not in('org_admin','store_manager') or org is null or p_week is null then raise exception 'Permission denied';end if;perform 1 from public.employees where organisation_id=org for update;insert into public.shifts(organisation_id,employee_id,shift_date,starts,ends,break_minutes,location,publication_status) select org,s.employee_id,s.shift_date+7,s.starts,s.ends,s.break_minutes,s.location,'draft' from public.shifts s where s.organisation_id=org and s.shift_date between p_week-7 and p_week-1 and s.publication_status='published';get diagnostics n=row_count;return n;end $$;
commit;
