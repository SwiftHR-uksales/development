begin;
alter table public.contract_renewals add constraint renewal_unique unique(contract_id,renewed_on,next_renewal_on);
create or replace function public.record_contract_renewal(p_contract uuid,p_renewed date,p_next date,p_notes text default '') returns void language plpgsql security definer set search_path='' as $$
declare c public.supplier_contracts%rowtype;
begin
 select * into c from public.supplier_contracts where id=p_contract for update;
 if not found or not (retailflow_private.admin_of(c.organisation_id) or retailflow_private.manager_of(c.organisation_id)) then raise exception 'Permission denied';end if;
 if c.status<>'confirmed' or p_renewed is null or p_next is null or p_next<=p_renewed or p_renewed>(current_timestamp at time zone 'Europe/London')::date or length(coalesce(p_notes,''))>3000 or (c.last_renewed_on is not null and p_renewed<c.last_renewed_on) then raise exception 'Check renewal dates and notes';end if;
 if c.last_renewed_on=p_renewed and c.next_renewal_on=p_next then return;end if;
 insert into public.contract_renewals(organisation_id,contract_id,renewed_on,previous_renewal_on,next_renewal_on,notes,actor_id) values(c.organisation_id,c.id,p_renewed,coalesce(c.next_renewal_on,c.end_date),p_next,coalesce(p_notes,''),auth.uid());
 update public.supplier_contracts set last_renewed_on=p_renewed,next_renewal_on=p_next where id=c.id;
end $$;
revoke all on function public.record_contract_renewal(uuid,date,date,text) from public,anon;
grant execute on function public.record_contract_renewal(uuid,date,date,text) to authenticated;
commit;
