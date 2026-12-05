begin;
alter table public.employees add column overtime_hourly_pay numeric(10,2) check(overtime_hourly_pay between 0 and 1000000);
alter table public.shifts add column overtime_hours numeric(6,2) not null default 0 check(overtime_hours between 0 and 24);
alter table public.shifts add constraint shift_total_hours_limit check(extract(epoch from(ends-starts))/3600+case when ends<starts then 24 else 0 end-break_minutes/60.0+overtime_hours<=24);
alter table public.payroll_schedule_days add column overtime_hours numeric(7,2) not null default 0 check(overtime_hours between 0 and 48),add column overtime_hourly_pay numeric(10,2) check(overtime_hourly_pay between 0 and 1000000);
create or replace function retailflow_private.rota_hash(p_org uuid,p_week date) returns text language sql stable set search_path='' as $$
 select md5(coalesce(jsonb_agg(jsonb_build_array(s.id,s.employee_id,s.shift_date,s.starts,s.ends,s.break_minutes,s.location,s.overtime_hours) order by s.id)::text,'[]')) from public.shifts s where s.organisation_id=p_org and s.shift_date between p_week and p_week+6;
$$;
alter function retailflow_private.publish_rota_snapshot(date,boolean) rename to publish_rota_base;
create function retailflow_private.publish_rota_snapshot(p_week date,p_acknowledge_absences boolean) returns integer language plpgsql security definer set search_path='' as $$ declare n integer;begin
 n:=retailflow_private.publish_rota_base(p_week,p_acknowledge_absences);
 update public.payroll_schedule_days d set overtime_hours=(select coalesce(sum(s.overtime_hours),0) from public.shifts s where s.employee_id=d.employee_id and s.shift_date=d.work_date and s.publication_status='published'),overtime_hourly_pay=e.overtime_hourly_pay from public.employees e where e.id=d.employee_id and d.organisation_id=retailflow_private.current_org() and d.work_date between p_week and p_week+6;
 return n;
end $$;
revoke all on function retailflow_private.publish_rota_snapshot(date,boolean),retailflow_private.publish_rota_base(date,boolean) from public,anon,authenticated,service_role;
-- Fill a missing overtime rate only on an explicit payroll approval. Never replace a captured rate.
create function retailflow_private.capture_overtime_rate() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.approved and new.overtime_hours>0 and new.overtime_hourly_pay is null then select e.overtime_hourly_pay into new.overtime_hourly_pay from public.employees e where e.id=new.employee_id and e.organisation_id=new.organisation_id;end if;return new;
end $$;
revoke all on function retailflow_private.capture_overtime_rate() from public,anon,authenticated;
create trigger capture_overtime_rate before update of approved on public.payroll_schedule_days for each row execute function retailflow_private.capture_overtime_rate();
alter table public.contact_enquiries add column acknowledgement_sent_at timestamptz;
create table public.notifications (
 id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,
 organisation_id uuid references public.organisations(id) on delete cascade,label text not null,href text not null check(href like '/portal/%'),
 event_key text not null,created_at timestamptz not null default now(),read_at timestamptz,unique(user_id,event_key)
);
create index notifications_user_time on public.notifications(user_id,created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon,authenticated;
grant select on public.notifications to authenticated;grant all on public.notifications to service_role;
create policy own_notifications on public.notifications for select to authenticated using(user_id=auth.uid() and auth.jwt()->>'aal'='aal2' and retailflow_private.current_role() is not null);
create function public.read_notifications(p_id uuid default null) returns void language plpgsql security definer set search_path='' as $$ begin
 if auth.jwt()->>'aal' is distinct from 'aal2' or retailflow_private.current_role() is null then raise exception 'Permission denied';end if;
 update public.notifications set read_at=coalesce(read_at,now()) where user_id=auth.uid() and (p_id is null or id=p_id);
end $$;
revoke all on function public.read_notifications(uuid) from public,anon;
grant execute on function public.read_notifications(uuid) to authenticated,service_role;
create function retailflow_private.notify_event() returns trigger language plpgsql security definer set search_path='' as $$
declare r jsonb:=case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end; previous jsonb:=case when TG_OP='UPDATE' then to_jsonb(old) else '{}'::jsonb end; org uuid:=(r->>'organisation_id')::uuid; employee uuid:=(r->>'employee_id')::uuid; caption text;destination text;managers boolean:=false;event_id text:=TG_TABLE_NAME||':'||(r->>'id')||':'||txid_current()::text;
begin
 if TG_OP='UPDATE' and r=previous then return new;end if;
 case TG_TABLE_NAME
 when 'documents' then
  if TG_OP='DELETE' or r->>'deleted_at' is not null then return new;end if;
  if TG_OP='UPDATE' and r->>'employee_id' is not distinct from previous->>'employee_id' and r->>'required_read' is not distinct from previous->>'required_read' and r->>'path' is not distinct from previous->>'path' and previous->>'deleted_at' is null then return new;end if;
  caption:=case when r->>'kind'='payslip' then 'A payslip is available' when (r->>'required_read')::boolean then 'A document needs your reading' else 'A document has been assigned' end;destination:=case when r->>'required_read'='true' then '/portal/compliance' else '/portal/documents' end;
 when 'holidays','absences' then
  if TG_OP='UPDATE' and r->>'status' is not distinct from previous->>'status' then return new;end if;
  caption:=case when TG_TABLE_NAME='holidays' then 'Holiday request' else 'Absence request' end||' · '||(r->>'status');destination:='/portal/absences';managers:=r->>'status'='pending';
 when 'compliance' then caption:='A compliance task has been assigned or updated';destination:='/portal/compliance';
 when 'announcements' then caption:='An announcement is available';destination:='/portal/announcements';
 when 'platform_announcements' then caption:='A platform announcement is available';destination:='/portal/announcements';
 when 'rota_publications' then caption:='Your weekly rota has been published or changed';destination:='/portal/weekly-rota?week='||(r->>'week_start');event_id:='rota:'||org::text||':'||(r->>'week_start')||':'||txid_current()::text;
 when 'shifts' then
  if TG_OP<>'DELETE' or r->>'publication_status'<>'published' then return old;end if;
  caption:='A published shift has been removed';destination:='/portal/weekly-rota?week='||(r->>'shift_date');
 else return new;
 end case;
 insert into public.notifications(user_id,organisation_id,label,href,event_key)
 select p.id,p.organisation_id,caption,destination,event_id from public.profiles p
 where p.active and (p.organisation_id=org or TG_TABLE_NAME='platform_announcements' and org is null)
 and (TG_TABLE_NAME<>'platform_announcements' or r->>'audience'='all' or p.role::text=r->>'audience' or r->>'audience'='management' and p.role in('org_admin','store_manager'))
 and (employee is null or exists(select 1 from public.employees e where e.id=employee and e.user_id=p.id) or managers and p.role in('org_admin','store_manager'))
 on conflict(user_id,event_key) do nothing;
 return case when TG_OP='DELETE' then old else new end;
end $$;
revoke all on function retailflow_private.notify_event() from public,anon,authenticated;
create trigger notify_documents after insert or update on public.documents for each row execute function retailflow_private.notify_event();
create trigger notify_holidays after insert or update on public.holidays for each row execute function retailflow_private.notify_event();
create trigger notify_absences after insert or update on public.absences for each row execute function retailflow_private.notify_event();
create trigger notify_compliance after insert or update on public.compliance for each row execute function retailflow_private.notify_event();
create trigger notify_announcements after insert or update on public.announcements for each row execute function retailflow_private.notify_event();
create trigger notify_platform_announcements after insert or update on public.platform_announcements for each row execute function retailflow_private.notify_event();
create trigger notify_rota after insert or update on public.rota_publications for each row execute function retailflow_private.notify_event();
create trigger notify_shift_removal after delete on public.shifts for each row execute function retailflow_private.notify_event();
create or replace function public.copy_previous_rota_week(p_week date) returns integer language plpgsql security definer set search_path='' as $$ declare org uuid:=retailflow_private.current_org();n integer;begin if auth.jwt()->>'aal' is distinct from 'aal2' then raise exception 'Two-factor authentication required';end if;if retailflow_private.current_role() not in('org_admin','store_manager') or org is null or p_week is null then raise exception 'Permission denied';end if;perform 1 from public.employees where organisation_id=org for update;insert into public.shifts(organisation_id,employee_id,shift_date,starts,ends,break_minutes,location,publication_status,overtime_hours) select org,s.employee_id,s.shift_date+7,s.starts,s.ends,s.break_minutes,s.location,'draft',s.overtime_hours from public.shifts s where s.organisation_id=org and s.shift_date between p_week-7 and p_week-1 and s.publication_status='published';get diagnostics n=row_count;return n;end $$;
drop function public.team_calendar(date,date);
create function public.team_calendar(p_start date,p_end date) returns table(id uuid,employee_id uuid,full_name text,event_date date,event_type text,starts time,ends time,location text,break_minutes integer,publication_status text,overtime_hours numeric) language plpgsql stable security definer set search_path='' as $$ begin if auth.jwt()->>'aal' is distinct from 'aal2' then raise exception 'Two-factor authentication required';end if;if retailflow_private.current_role() not in('org_admin','store_manager','employee') or retailflow_private.current_org() is null then raise exception 'Permission denied';end if;if p_start is null or p_end is null or p_end<p_start or p_end-p_start>62 then raise exception 'Choose a calendar range up to 63 days';end if;
 return query select s.id,s.employee_id,e.full_name,s.shift_date,'shift'::text,s.starts,s.ends,s.location,s.break_minutes,s.publication_status,s.overtime_hours from public.shifts s join public.employees e on e.id=s.employee_id where s.organisation_id=retailflow_private.current_org() and s.shift_date between p_start and p_end and (s.publication_status='published' or retailflow_private.current_role() in('org_admin','store_manager'))
 union all select h.id,h.employee_id,e.full_name,d::date,'holiday'::text,null::time,null::time,''::text,0,null::text,0::numeric from public.holidays h join public.employees e on e.id=h.employee_id cross join lateral generate_series(greatest(h.start_date,p_start)::timestamp,least(h.end_date,p_end)::timestamp,interval '1 day') d where h.organisation_id=retailflow_private.current_org() and h.status='approved' and h.start_date<=p_end and h.end_date>=p_start
 union all select a.id,a.employee_id,e.full_name,d::date,a.category,null::time,null::time,''::text,0,null::text,0::numeric from public.absences a join public.employees e on e.id=a.employee_id cross join lateral generate_series(greatest(a.start_date,p_start)::timestamp,least(a.end_date,p_end)::timestamp,interval '1 day') d where a.organisation_id=retailflow_private.current_org() and a.status='approved' and a.start_date<=p_end and a.end_date>=p_start;end $$;
revoke all on function public.report_directory(),public.team_directory(),public.team_calendar(date,date) from public,anon;
grant execute on function public.report_directory(),public.team_directory(),public.team_calendar(date,date) to authenticated,service_role;
create table retailflow_private.ai_review_usage(user_id uuid not null references public.profiles(id) on delete cascade,created_at timestamptz not null default now());
create index ai_review_usage_user_time on retailflow_private.ai_review_usage(user_id,created_at);
revoke all on retailflow_private.ai_review_usage from public,anon,authenticated;
create function public.claim_ai_review() returns void language plpgsql security definer set search_path='' as $$ begin
 if auth.jwt()->>'aal' is distinct from 'aal2' or retailflow_private.current_role() is distinct from 'org_admin' then raise exception 'Permission denied';end if;
 perform 1 from public.profiles where id=auth.uid() for update;
 if (select count(*) from retailflow_private.ai_review_usage where user_id=auth.uid() and created_at>now()-interval '1 hour')>=3 then raise exception 'Please wait before another AI review';end if;
 insert into retailflow_private.ai_review_usage(user_id) values(auth.uid());
end $$;
revoke all on function public.claim_ai_review() from public,anon;grant execute on function public.claim_ai_review() to authenticated,service_role;
commit;
