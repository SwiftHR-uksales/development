begin;
-- Require a verified second factor for every authenticated data path, including
-- SECURITY DEFINER RPCs which use current_role. Auth enrollment uses Auth APIs.
create or replace function retailflow_private.current_role() returns public.user_role language sql stable security definer set search_path='' as $$
 select p.role from public.profiles p left join public.organisations o on p.organisation_id=o.id
 where p.id=auth.uid() and p.active and (p.role='super_admin' or o.active) and auth.jwt()->>'aal'='aal2'
$$;

alter table public.documents add column deleted_at timestamptz,add column deleted_by uuid references public.profiles,add column required_read boolean not null default false,add column page_count integer check(page_count between 1 and 200);
alter table public.supplier_contracts add column deleted_at timestamptz,add column deleted_by uuid references public.profiles,add column extraction_details jsonb not null default '{}'::jsonb;
alter table public.taking_reports add column deleted_at timestamptz,add column deleted_by uuid references public.profiles;
alter table public.payroll_batches add column deleted_at timestamptz,add column deleted_by uuid references public.profiles;
update public.documents set required_read=true where kind<>'payslip' and category in('policy','training','right_to_work');
-- Retain files and financial history; deletion is reversible through the app.
do $$ declare t text;begin foreach t in array array['documents','supplier_contracts','taking_reports','payroll_batches'] loop
 execute format('create policy uploaded_file_visible on public.%I as restrictive for select to authenticated using(deleted_at is null)',t);
end loop;end $$;
drop index public.invoice_source_once;
create unique index invoice_source_once on public.supplier_contracts(organisation_id,source_sha256) where source_sha256 is not null and deleted_at is null;
drop index public.invoice_identity_once;
create unique index invoice_identity_once on public.supplier_contracts(organisation_id,lower(trim(supplier_name)),lower(trim(invoice_number)),invoice_date,document_type) where document_type in('invoice','credit_note') and status='confirmed' and deleted_at is null;

create table public.document_reads(
 document_id uuid not null references public.documents on delete cascade,user_id uuid not null references public.profiles on delete cascade,organisation_id uuid not null references public.organisations,
 last_page integer not null default 0 check(last_page>=0),completed_at timestamptz,updated_at timestamptz not null default now(),primary key(document_id,user_id)
);
alter table public.document_reads enable row level security;
create policy reading_status_read on public.document_reads for select to authenticated using(organisation_id=retailflow_private.current_org() and (user_id=auth.uid() or retailflow_private.admin_of(organisation_id) or retailflow_private.manager_of(organisation_id)));
revoke all on public.document_reads from public,anon,authenticated;
grant select on public.document_reads to authenticated;grant all on public.document_reads to service_role;
create function public.record_document_page(p_document uuid,p_page integer) returns public.document_reads language plpgsql security definer set search_path='' as $$
 declare d public.documents;r public.document_reads;begin
 if auth.jwt()->>'aal' is distinct from 'aal2' or retailflow_private.current_role() is null then raise exception 'Two-factor verification required';end if;
 select * into d from public.documents where id=p_document and deleted_at is null for share;
 if not found or d.organisation_id is distinct from retailflow_private.current_org() or not d.required_read or d.page_count is null or d.kind='payslip' or (d.kind<>'company' and d.employee_id is distinct from retailflow_private.own_employee()) then raise exception 'Document unavailable or not assigned to you';end if;
 if p_page is null or p_page<1 or p_page>d.page_count then raise exception 'Invalid document page';end if;
 insert into public.document_reads(document_id,user_id,organisation_id) values(d.id,auth.uid(),d.organisation_id) on conflict do nothing;
 select * into r from public.document_reads where document_id=d.id and user_id=auth.uid() for update;
 if p_page>r.last_page+1 then raise exception 'Open each page in order before completing this document';end if;
 update public.document_reads set last_page=greatest(last_page,p_page),completed_at=case when greatest(last_page,p_page)=d.page_count then coalesce(completed_at,clock_timestamp()) else null end,updated_at=clock_timestamp() where document_id=d.id and user_id=auth.uid() returning * into r;return r;
 end $$;
create function public.document_reading_register() returns table(document_id uuid,title text,user_id uuid,full_name text,last_page integer,page_count integer,completed_at timestamptz) language plpgsql stable security definer set search_path='' as $$ begin
 if retailflow_private.current_role() not in('org_admin','store_manager') then raise exception 'Permission denied';end if;
 return query select d.id,d.title,p.id,p.full_name,coalesce(r.last_page,0),d.page_count,r.completed_at from public.documents d join public.profiles p on p.organisation_id=d.organisation_id and p.active and (d.kind='company' or exists(select 1 from public.employees e where e.user_id=p.id and e.id=d.employee_id)) left join public.document_reads r on r.document_id=d.id and r.user_id=p.id where d.organisation_id=retailflow_private.current_org() and d.required_read and d.deleted_at is null and d.kind<>'payslip' order by d.title,p.full_name;
 end $$;

create function public.manage_uploaded_file(p_table text,p_id uuid,p_delete boolean) returns void language plpgsql security definer set search_path='' as $$
 declare org uuid;kind text;n integer;begin
 org:=retailflow_private.current_org();if org is null or retailflow_private.current_role() not in('org_admin','store_manager') or p_table not in('documents','supplier_contracts','taking_reports','payroll_batches') or p_delete is null then raise exception 'Permission denied';end if;
 if p_table in('taking_reports','payroll_batches') and retailflow_private.current_role()<>'org_admin' then raise exception 'Only Org Admin can manage this file';end if;
 if p_table='documents' then select d.kind into kind from public.documents d where d.id=p_id and d.organisation_id=org for update;if not found then raise exception 'File not found';end if;if kind='payslip' and retailflow_private.current_role()<>'org_admin' then raise exception 'Only Org Admin can manage payslips';end if;end if;
 if p_table='payroll_batches' and exists(select 1 from public.payroll_batches where id=p_id and organisation_id=org and status='publishing') then raise exception 'Wait for this payslip import to finish publishing';end if;
 execute format('update public.%I set deleted_at=case when $1 then clock_timestamp() else null end,deleted_by=case when $1 then auth.uid() else null end where id=$2 and organisation_id=$3',p_table) using p_delete,p_id,org;
 get diagnostics n=row_count;if n=0 then raise exception 'File not found';end if;
 -- Removing a purchase invalidates its recoverable VAT review. A restored invoice
 -- requires review again. Saved VAT snapshots remain historical records.
 if p_table='supplier_contracts' and p_delete then delete from public.invoice_vat_reviews where contract_id=p_id and organisation_id=org;end if;
 end $$;
create function public.deleted_uploads(p_table text) returns table(id uuid,title text,deleted_at timestamptz) language plpgsql stable security definer set search_path='' as $$ begin
 if retailflow_private.current_role() not in('org_admin','store_manager') or p_table not in('documents','supplier_contracts','taking_reports','payroll_batches') then raise exception 'Permission denied';end if;
 if p_table in('taking_reports','payroll_batches') and retailflow_private.current_role()<>'org_admin' then raise exception 'Permission denied';end if;
 if p_table='documents' then return query select d.id,d.title,d.deleted_at from public.documents d where d.organisation_id=retailflow_private.current_org() and d.deleted_at is not null and (retailflow_private.current_role()='org_admin' or d.kind<>'payslip') order by d.deleted_at desc limit 200;
 elsif p_table='payroll_batches' then return query select p.id,p.title,p.deleted_at from public.payroll_batches p where p.organisation_id=retailflow_private.current_org() and p.deleted_at is not null order by p.deleted_at desc limit 200;
 else return query execute format('select id,title,deleted_at from public.%I where organisation_id=$1 and deleted_at is not null order by deleted_at desc limit 200',p_table) using retailflow_private.current_org();end if;
 end $$;
-- Security-definer VAT calculations must explicitly exclude removed sources.
-- Existing functions are amended without changing their financial rules.
do $$ declare fn regprocedure;definition text;begin
 foreach fn in array array['public.save_vat_estimate(date,date,text)'::regprocedure,'public.validate_taking_period()'::regprocedure] loop
 definition:=pg_get_functiondef(fn);
 definition:=replace(definition,'from public.taking_reports where organisation_id=org and status=', 'from public.taking_reports where deleted_at is null and organisation_id=org and status=');
 definition:=replace(definition,'where c.organisation_id=org and c.status=', 'where c.deleted_at is null and c.organisation_id=org and c.status=');
 definition:=replace(definition,'where r.organisation_id=new.organisation_id and r.id<>new.id', 'where r.deleted_at is null and r.organisation_id=new.organisation_id and r.id<>new.id');
 if fn='public.validate_taking_period()'::regprocedure then definition:=replace(definition,'if new.status=''confirmed''', 'if new.deleted_at is null and new.status=''confirmed''');end if;
 execute definition;
 end loop;end $$;

create table public.contact_enquiries(id uuid primary key default gen_random_uuid(),name text not null,email text not null,organisation text not null default '',topic text not null,message text not null,rate_key text not null,created_at timestamptz not null default now(),email_sent_at timestamptz);
alter table public.contact_enquiries enable row level security;
create index contact_rate_limit on public.contact_enquiries(rate_key,created_at);
revoke all on public.contact_enquiries from public,anon,authenticated;grant select on public.contact_enquiries to authenticated;create policy contact_enquiry_owner on public.contact_enquiries for select to authenticated using(retailflow_private.current_role()='super_admin');grant all on public.contact_enquiries to service_role;
create function public.submit_contact_enquiry(p_name text,p_email text,p_organisation text,p_topic text,p_message text,p_rate_key text) returns uuid language plpgsql security definer set search_path='' as $$ declare v_id uuid;begin
 if length(p_name) not between 1 and 100 or length(p_email) not between 3 and 254 or length(p_message) not between 10 and 4000 or length(p_organisation)>150 or p_topic not in('demo','pricing','general') or length(p_rate_key)<>64 then raise exception 'Invalid enquiry';end if;
 perform pg_advisory_xact_lock(hashtextextended(p_rate_key,0));
 if (select count(*) from public.contact_enquiries where rate_key=p_rate_key and created_at>now()-interval '15 minutes')>=3 then raise exception 'Please wait before sending another enquiry';end if;
 insert into public.contact_enquiries(name,email,organisation,topic,message,rate_key) values(p_name,p_email,p_organisation,p_topic,p_message,p_rate_key) returning id into v_id;return v_id;
 end $$;
revoke all on function public.submit_contact_enquiry(text,text,text,text,text,text) from public,anon,authenticated;grant execute on function public.submit_contact_enquiry(text,text,text,text,text,text) to service_role;
revoke all on function public.record_document_page(uuid,integer),public.document_reading_register(),public.manage_uploaded_file(text,uuid,boolean),public.deleted_uploads(text) from public,anon,authenticated;
grant execute on function public.record_document_page(uuid,integer),public.document_reading_register(),public.manage_uploaded_file(text,uuid,boolean),public.deleted_uploads(text) to authenticated,service_role;
-- All authenticated calls to existing security-definer mutations must also
-- require AAL2; SQL NULL comparisons in older RPCs must not bypass MFA.
do $$ declare f record;definition text;begin for f in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_language l on l.oid=p.prolang where n.nspname='public' and p.prosecdef and l.lanname='plpgsql' loop
 definition:=pg_get_functiondef(f.oid);
 definition:=regexp_replace(definition,'\mbegin\M',E'begin\n if auth.role()=''authenticated'' and auth.jwt()->>''aal'' is distinct from ''aal2'' then raise exception ''Two-factor verification required'';end if;', 'i');
 execute definition;
 end loop;end $$;
revoke delete on public.documents,public.supplier_contracts,public.taking_reports,public.payroll_batches from authenticated;
-- Restrictive MFA policy is ANDed with existing organisation/role policies.
do $$ declare t record;begin for t in select tablename from pg_tables where schemaname='public' and rowsecurity loop
 execute format('create policy require_two_factors on public.%I as restrictive for all to authenticated using((select auth.jwt()->>''aal'')=''aal2'') with check((select auth.jwt()->>''aal'')=''aal2'')',t.tablename);
 end loop;end $$;
create policy require_two_factors on storage.objects as restrictive for all to authenticated using((select auth.jwt()->>'aal')='aal2') with check((select auth.jwt()->>'aal')='aal2');
notify pgrst,'reload schema';
commit;
