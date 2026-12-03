begin;
create schema if not exists retailflow_private;
revoke all on schema retailflow_private from public,anon;
grant usage on schema retailflow_private to authenticated,service_role;
alter function public.current_role() set schema retailflow_private;
alter function public.current_org() set schema retailflow_private;
alter function public.own_employee() set schema retailflow_private;
alter function public.admin_of(uuid) set schema retailflow_private;
create or replace function retailflow_private.current_role() returns public.user_role language sql stable security definer set search_path=public as $$ select p.role from public.profiles p left join public.organisations o on p.organisation_id=o.id where p.id=auth.uid() and p.active and (p.role='super_admin' or o.active) $$;
create or replace function retailflow_private.current_org() returns uuid language sql stable security definer set search_path=public as $$ select organisation_id from public.profiles where id=auth.uid() and retailflow_private.current_role() is not null $$;
create or replace function retailflow_private.own_employee() returns uuid language sql stable security definer set search_path=public as $$ select id from public.employees where user_id=auth.uid() and organisation_id=retailflow_private.current_org() $$;
create or replace function retailflow_private.admin_of(org uuid) returns boolean language sql stable security invoker set search_path=public as $$ select retailflow_private.current_role()='org_admin' and org=retailflow_private.current_org() $$;
create or replace function public.guard_holiday_update() returns trigger language plpgsql set search_path=public as $$
begin
 if retailflow_private.current_role()='employee' and (old.status<>'pending' or new.status<>'cancelled' or (to_jsonb(new)-'status') is distinct from (to_jsonb(old)-'status')) then raise exception 'Only pending requests may be cancelled; other fields cannot change'; end if;
 if new.employee_id<>old.employee_id or new.organisation_id<>old.organisation_id then raise exception 'Request ownership cannot change'; end if;
 return new;
end $$;
revoke all on all functions in schema retailflow_private from public,anon;
grant execute on all functions in schema retailflow_private to authenticated,service_role;
notify pgrst,'reload schema';
commit;
