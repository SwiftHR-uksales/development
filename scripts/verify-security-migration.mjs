import {PGlite} from '@electric-sql/pglite';
import {readFile,readdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const db=new PGlite();
try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key,email text);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
 grant usage on schema auth to anon,authenticated,service_role;grant execute on all functions in schema auth to anon,authenticated,service_role;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);alter table storage.objects enable row level security;
 create function storage.foldername(text) returns text[] language sql immutable as $$ select string_to_array($1,'/') $$;
 grant usage on schema storage to authenticated,service_role;grant all on all tables in schema storage to authenticated,service_role;grant execute on all functions in schema storage to authenticated,service_role;`);
 const migrations=(await readdir('supabase/migrations')).filter(f=>f.endsWith('.sql')).sort();
 for(const file of migrations){try{await db.exec(await readFile('supabase/migrations/'+file,'utf8'));console.log('Applied',file);}catch(e){console.error('Migration failed:',file,e.message);throw new Error(e.message);}}
 console.log('All migrations compile in PostgreSQL.');
 const org='10000000-0000-4000-8000-000000000001',otherOrg='10000000-0000-4000-8000-000000000002',admin='20000000-0000-4000-8000-000000000001',employee='20000000-0000-4000-8000-000000000002',other='20000000-0000-4000-8000-000000000003',doc='30000000-0000-4000-8000-000000000001',invoice='40000000-0000-4000-8000-000000000001';
 await db.exec(`insert into auth.users values('${admin}','admin@example.invalid'),('${employee}','employee@example.invalid'),('${other}','other@example.invalid');insert into public.organisations(id,name) values('${org}','Fictional security test'),('${otherOrg}','Fictional other test');insert into public.profiles(id,organisation_id,role,full_name) values('${admin}','${org}','org_admin','Fictional Admin'),('${employee}','${org}','employee','Fictional Employee'),('${other}','${otherOrg}','org_admin','Other Admin');insert into public.documents(id,organisation_id,title,kind,path,required_read,page_count) values('${doc}','${org}','Fictional handbook','company','${org}/handbook',true,3);insert into public.supplier_contracts(id,organisation_id,title,source_path) values('${invoice}','${org}','Fictional invoice','${org}/invoice');`);
 async function actor(id,aal='aal2'){await db.exec('reset role;');await db.query(`select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)`,[id,JSON.stringify({sub:id,role:'authenticated',aal})]);await db.exec('set role authenticated;');}
 async function denied(sql,params=[]){let failed=false;try{await db.query(sql,params);}catch{failed=true;}assert.equal(failed,true,'Expected permission failure: '+sql);}
 await actor(admin,'aal1');assert.equal((await db.query('select * from public.documents')).rows.length,0);await denied('select public.manage_uploaded_file($1,$2,true)',['supplier_contracts',invoice]);await denied('select * from public.platform_organisations()');console.log('AAL1 access blocked at tables and definer RPCs.');
 await actor(employee);await denied('select public.record_document_page($1,3)',[doc]);for(const page of [1,2,3]){const r=await db.query('select (public.record_document_page($1,$2)).*',[doc,page]);assert.equal(r.rows[0].last_page,page);assert.equal(Boolean(r.rows[0].completed_at),page===3);}await denied('update public.document_reads set last_page=3');console.log('Sequential reading and completion validated; direct receipt forgery blocked.');
 await actor(other);await denied('select public.record_document_page($1,1)',[doc]);await denied('select public.manage_uploaded_file($1,$2,true)',['supplier_contracts',invoice]);console.log('Other organisations cannot read, delete or restore these records.');
 await actor(admin);await db.query('select public.manage_uploaded_file($1,$2,true)',['supplier_contracts',invoice]);assert.equal((await db.query('select id from public.supplier_contracts where id=$1',[invoice])).rows.length,0);assert.equal((await db.query('select * from public.deleted_uploads($1)',['supplier_contracts'])).rows.length,1);await db.query('select public.manage_uploaded_file($1,$2,false)',['supplier_contracts',invoice]);assert.equal((await db.query('select id from public.supplier_contracts where id=$1',[invoice])).rows.length,1);await denied('delete from public.documents where id=$1',[doc]);console.log('Recoverable deletion, restoration and hard-delete protection validated.');
 await db.exec('reset role;');await db.query(`select set_config('request.jwt.claims','{"role":"service_role"}',false)`);await db.exec('set role service_role;');
 for(let i=0;i<3;i++)await db.query('select public.submit_contact_enquiry($1,$2,$3,$4,$5,$6)',['Fictional Tester','test@example.invalid','Fictional Shop','demo','This is a fictional contact form test.','a'.repeat(64)]);
 await denied('select public.submit_contact_enquiry($1,$2,$3,$4,$5,$6)',['Fictional Tester','test@example.invalid','Fictional Shop','demo','This is a fictional contact form test.','a'.repeat(64)]);console.log('Persistent contact-form rate limiting validated.');
 console.log('Security migration verification passed.');
}catch(e){console.error(e.message);process.exitCode=1;}finally{await db.close();}
