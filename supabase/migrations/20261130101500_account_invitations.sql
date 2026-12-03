begin;
alter table public.profiles add column onboarding_pending boolean not null default false;
alter table public.profiles add constraint profiles_activation_gate check(not onboarding_pending or not active);
create table public.account_invitations(user_id uuid primary key references public.profiles(id) on delete cascade,organisation_id uuid not null references public.organisations,token_hash text not null unique check(token_hash~'^[a-f0-9]{64}$'),issued_by uuid not null,issued_at timestamptz not null default now(),expires_at timestamptz not null,accepted_at timestamptz,revoked_at timestamptz,claim_id uuid,claimed_at timestamptz,claimed_until timestamptz,email_status text not null default 'pending' check(email_status in('pending','sent','failed','cancelled')),sent_at timestamptz,check(expires_at=issued_at+interval '24 hours'));
alter table public.account_invitations enable row level security;
revoke all on public.account_invitations from public,anon,authenticated;
grant all on public.account_invitations to service_role;
create or replace function public.provision_account(p_actor uuid,p_id uuid,p_org uuid,p_role public.user_role,p_name text,p_email text,p_job_title text default null,p_department text default '',p_start_date date default null) returns void language plpgsql security definer set search_path='' as $$
declare actor public.profiles;
begin
 select * into actor from public.profiles where id=p_actor and active for share;
 perform 1 from public.organisations where id=p_org and active for share;
 if not found then raise exception 'Organisation unavailable';end if;
 if actor.id is null or not ((actor.role='super_admin' and p_role='org_admin') or (actor.role='org_admin' and actor.organisation_id=p_org and p_role in ('employee','store_manager'))) then raise exception 'Permission denied';end if;
 perform set_config('retailflow.audit_actor',p_actor::text,true);
 insert into public.profiles(id,organisation_id,role,full_name,active,onboarding_pending) values(p_id,p_org,p_role,p_name,false,true);
 if p_role='org_admin' then insert into public.audit_logs(organisation_id,actor_id,action,entity,entity_id) values(null,p_actor,'ORG_ADMIN_INVITED','profiles',p_id::text);end if;
 if p_role in ('employee','store_manager') then insert into public.employees(organisation_id,user_id,full_name,email,job_title,department,start_date) values(p_org,p_id,p_name,p_email,p_job_title,p_department,p_start_date);end if;
end $$;
create or replace function public.create_organisation_with_admin(p_actor uuid,p_org uuid,p_name text,p_user uuid,p_admin_name text) returns void language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=p_actor and active and role='super_admin') then raise exception 'Permission denied';end if;
 perform set_config('retailflow.audit_actor',p_actor::text,true);
 insert into public.organisations(id,name) values(p_org,p_name);
 insert into public.organisation_billing(organisation_id) values(p_org);
 insert into public.profiles(id,organisation_id,role,full_name,active,onboarding_pending) values(p_user,p_org,'org_admin',p_admin_name,false,true);
 insert into public.audit_logs(organisation_id,actor_id,action,entity,entity_id) values(null,p_actor,'ORG_ADMIN_INVITED','profiles',p_user::text);
end $$;
create or replace function public.organisation_lifecycle() returns trigger language plpgsql set search_path='' as $$ begin if old.active and not new.active and new.terminated_on is null then new.terminated_on=current_date;elsif not old.active and new.active then if not exists(select 1 from public.profiles where organisation_id=new.id and role='org_admin' and (active or onboarding_pending)) then raise exception 'An active or invited Org Admin is required';end if;new.terminated_on=null;end if;return new;end $$;
create function public.queue_account_invitation(p_actor uuid,p_user uuid,p_hash text) returns timestamptz language plpgsql security definer set search_path='' as $$
declare actor public.profiles;t public.profiles;deadline timestamptz;issued timestamptz:=clock_timestamp();
begin
 select * into actor from public.profiles where id=p_actor and active for share;
 select * into t from public.profiles where id=p_user for update;
 if actor.id is null or t.id is null or t.role='super_admin' or not t.onboarding_pending or t.active or not ((actor.role='super_admin' and t.role='org_admin') or (actor.role='org_admin' and actor.organisation_id=t.organisation_id and t.role in ('employee','store_manager') and exists(select 1 from public.organisations where id=t.organisation_id and active))) then raise exception 'Permission denied';end if;
 if p_hash!~'^[a-f0-9]{64}$' then raise exception 'Invalid invitation';end if;
 deadline:=issued+interval '24 hours';
 insert into public.account_invitations(user_id,organisation_id,token_hash,issued_by,issued_at,expires_at) values(t.id,t.organisation_id,p_hash,p_actor,issued,deadline) on conflict(user_id) do update set token_hash=excluded.token_hash,issued_by=excluded.issued_by,issued_at=excluded.issued_at,expires_at=excluded.expires_at,accepted_at=null,revoked_at=null,claim_id=null,claimed_at=null,claimed_until=null,email_status='pending',sent_at=null;
 insert into public.audit_logs(organisation_id,actor_id,action,entity,entity_id) values(case when actor.role='super_admin' then null else t.organisation_id end,p_actor,'INVITATION_ISSUED','profiles',t.id::text);
 return deadline;
end $$;
create function public.cancel_account_invitation(p_actor uuid,p_user uuid) returns void language plpgsql security definer set search_path='' as $$
declare actor public.profiles;t public.profiles;
begin
 select * into actor from public.profiles where id=p_actor and active for share;
 select * into t from public.profiles where id=p_user and onboarding_pending and not active for update;
 if actor.id is null or t.id is null or not ((actor.role='super_admin' and t.role='org_admin') or (actor.role='org_admin' and actor.organisation_id=t.organisation_id and t.role in ('employee','store_manager') and exists(select 1 from public.organisations where id=t.organisation_id and active))) then raise exception 'Permission denied';end if;
 update public.account_invitations set revoked_at=clock_timestamp(),email_status='cancelled',claim_id=null,claimed_until=null where user_id=t.id and accepted_at is null;
 insert into public.audit_logs(organisation_id,actor_id,action,entity,entity_id) values(case when actor.role='super_admin' then null else t.organisation_id end,p_actor,'INVITATION_CANCELLED','profiles',t.id::text);
end $$;
revoke all on function public.cancel_account_invitation(uuid,uuid) from public,anon,authenticated;
grant execute on function public.cancel_account_invitation(uuid,uuid) to service_role;
create function public.claim_account_invitation(p_hash text,p_claim uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare i public.account_invitations;
begin
 if p_claim is null then raise exception 'Invalid invitation';end if;
 select * into i from public.account_invitations where token_hash=p_hash for update;
 if not found or i.expires_at<=clock_timestamp() or i.accepted_at is not null or i.revoked_at is not null or i.claimed_until>clock_timestamp() or not exists(select 1 from public.profiles p join public.organisations o on o.id=p.organisation_id where p.id=i.user_id and p.onboarding_pending and not p.active and o.active) then raise exception 'Invalid or expired invitation';end if;
 update public.account_invitations set claim_id=p_claim,claimed_at=clock_timestamp(),claimed_until=clock_timestamp()+interval '2 minutes' where user_id=i.user_id;
 return i.user_id;
end $$;
create function public.finish_account_invitation(p_hash text,p_claim uuid) returns void language plpgsql security definer set search_path='' as $$
declare i public.account_invitations;
begin
 if p_claim is null then raise exception 'Invalid invitation';end if;
 select * into i from public.account_invitations where token_hash=p_hash for update;
 if not found or i.claim_id is distinct from p_claim or i.claimed_until<=clock_timestamp() or i.expires_at<=clock_timestamp() or i.accepted_at is not null or i.revoked_at is not null then raise exception 'Invalid or expired invitation';end if;
 perform 1 from public.organisations where id=i.organisation_id and active for share;if not found then raise exception 'Organisation unavailable';end if;
 if not exists(select 1 from auth.users where id=i.user_id and email_confirmed_at is not null and updated_at>=i.claimed_at and encrypted_password is not null and length(encrypted_password)>20) then raise exception 'Complete password setup first';end if;
 update public.profiles set active=true,onboarding_pending=false where id=i.user_id and onboarding_pending and not active;if not found then raise exception 'Account unavailable';end if;
 update public.account_invitations set accepted_at=clock_timestamp(),claim_id=null,claimed_until=null where user_id=i.user_id;
 insert into public.audit_logs(organisation_id,actor_id,action,entity,entity_id) values(i.organisation_id,i.user_id,'INVITATION_ACCEPTED','profiles',i.user_id::text);
end $$;
create function public.release_account_invitation(p_hash text,p_claim uuid) returns void language sql security definer set search_path='' as $$ update public.account_invitations set claim_id=null,claimed_at=null,claimed_until=null where token_hash=p_hash and claim_id=p_claim and accepted_at is null $$;
revoke all on function public.queue_account_invitation(uuid,uuid,text),public.claim_account_invitation(text,uuid),public.finish_account_invitation(text,uuid),public.release_account_invitation(text,uuid) from public,anon,authenticated;
grant execute on function public.queue_account_invitation(uuid,uuid,text),public.claim_account_invitation(text,uuid),public.finish_account_invitation(text,uuid),public.release_account_invitation(text,uuid) to service_role;
create function public.invitation_status() returns table(user_id uuid,expires_at timestamptz,email_status text) language plpgsql stable security definer set search_path='' as $$
begin
 if retailflow_private.current_role() not in ('super_admin','org_admin') then raise exception 'Permission denied';end if;
 return query select i.user_id,i.expires_at,i.email_status from public.account_invitations i join public.profiles p on p.id=i.user_id where (retailflow_private.current_role()='super_admin' and p.role='org_admin') or (retailflow_private.current_role()='org_admin' and p.organisation_id=retailflow_private.current_org() and p.role in ('employee','store_manager'));
end $$;
revoke all on function public.invitation_status() from public,anon;
grant execute on function public.invitation_status() to authenticated;
-- Preserve the original service-only provisioning grants after replacing function bodies.
revoke all on function public.provision_account(uuid,uuid,uuid,public.user_role,text,text,text,text,date),public.create_organisation_with_admin(uuid,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.provision_account(uuid,uuid,uuid,public.user_role,text,text,text,text,date),public.create_organisation_with_admin(uuid,uuid,text,uuid,text) to service_role;
create or replace function public.platform_organisations() returns table(id uuid,name text,active boolean,activated_on date,terminated_on date,employee_count bigint,administrators jsonb,payment_status text,monthly_fee numeric,currency text,next_due_on date,last_paid_on date) language plpgsql stable security definer set search_path='' as $$
begin
 if retailflow_private.current_role() is distinct from 'super_admin' then raise exception 'Permission denied';end if;
 return query select o.id,o.name,o.active,o.activated_on,o.terminated_on,(select count(*) from public.employees e where e.organisation_id=o.id),coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'full_name',p.full_name,'email',u.email,'active',p.active,'onboarding_pending',p.onboarding_pending) order by p.full_name) from public.profiles p join auth.users u on u.id=p.id where p.organisation_id=o.id and p.role='org_admin'),'[]'::jsonb),coalesce(b.payment_status,'not_configured'),b.monthly_fee,coalesce(b.currency,'GBP'),b.next_due_on,b.last_paid_on from public.organisations o left join public.organisation_billing b on b.organisation_id=o.id order by o.name;
end $$;
revoke all on function public.platform_organisations() from public,anon;
grant execute on function public.platform_organisations() to authenticated,service_role;
commit;
