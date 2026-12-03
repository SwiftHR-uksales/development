begin;
alter table public.announcements add column expires_on date;
drop policy announcement_read on public.announcements;
create policy announcement_read on public.announcements for select to authenticated using(organisation_id=retailflow_private.current_org() and (expires_on is null or expires_on >= (current_timestamp at time zone 'Europe/London')::date));
-- Existing manager/admin policy keeps their own expired notices available for archiving.
alter table public.supplier_contracts add column next_renewal_on date;
alter table public.supplier_contracts add column last_renewed_on date;
alter table public.supplier_contracts drop column renewal_due_on;
alter table public.supplier_contracts add column renewal_due_on date generated always as(coalesce(next_renewal_on,end_date)-renewal_notice_days) stored;
create index register_org_renewal on public.supplier_contracts(organisation_id,renewal_due_on);
create table public.contract_renewals(id uuid primary key default gen_random_uuid(),organisation_id uuid not null references public.organisations,contract_id uuid not null references public.supplier_contracts on delete cascade,renewed_on date not null,previous_renewal_on date,next_renewal_on date not null,notes text not null default '' check(length(notes)<=3000),actor_id uuid not null,created_at timestamptz not null default now(),check(next_renewal_on>renewed_on));
alter table public.contract_renewals enable row level security;
create policy renewal_read on public.contract_renewals for select to authenticated using(retailflow_private.admin_of(organisation_id) or retailflow_private.manager_of(organisation_id));
revoke all on public.contract_renewals from anon,authenticated;
grant select on public.contract_renewals to authenticated;
grant all on public.contract_renewals to service_role;
create trigger audit_change after insert or update or delete on public.contract_renewals for each row execute function public.log_change();
create function public.record_contract_renewal(p_contract uuid,p_renewed date,p_next date,p_notes text default '') returns void language plpgsql security definer set search_path='' as $$
declare c public.supplier_contracts%rowtype;
begin
 select * into c from public.supplier_contracts where id=p_contract for update;
 if not found or not (retailflow_private.admin_of(c.organisation_id) or retailflow_private.manager_of(c.organisation_id)) then raise exception 'Permission denied';end if;
 if c.status<>'confirmed' or p_renewed is null or p_next is null or p_next<=p_renewed or p_renewed>(current_timestamp at time zone 'Europe/London')::date or length(coalesce(p_notes,''))>3000 then raise exception 'Check renewal dates and notes';end if;
 insert into public.contract_renewals(organisation_id,contract_id,renewed_on,previous_renewal_on,next_renewal_on,notes,actor_id) values(c.organisation_id,c.id,p_renewed,coalesce(c.next_renewal_on,c.end_date),p_next,coalesce(p_notes,''),auth.uid());
 update public.supplier_contracts set last_renewed_on=p_renewed,next_renewal_on=p_next where id=c.id;
end $$;
revoke all on function public.record_contract_renewal(uuid,date,date,text) from public,anon;
grant execute on function public.record_contract_renewal(uuid,date,date,text) to authenticated;
commit;
