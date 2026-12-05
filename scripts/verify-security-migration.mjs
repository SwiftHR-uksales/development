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
 await db.exec('reset role;');
 await db.query(`insert into public.employees(id,user_id,organisation_id,full_name,email,job_title,start_date,hourly_pay,overtime_hourly_pay,contracted_weekly_hours) values($1,$2,$3,'Fictional Employee','employee@example.invalid','Tester','2026-01-01',12,18,12)`,['50000000-0000-4000-8000-000000000001',employee,org]);
 await actor(admin);await db.query(`insert into public.shifts(organisation_id,employee_id,shift_date,starts,ends,break_minutes,overtime_hours) values($1,$2,'2026-12-07','09:00','17:30',30,2)`,[org,'50000000-0000-4000-8000-000000000001']);
 await db.query("select public.publish_rota_week('2026-12-07',false)");let scheduled=(await db.query("select * from public.payroll_schedule_days where work_date='2026-12-07'")).rows[0];assert.equal(Number(scheduled.approved_hours),8);assert.equal(Number(scheduled.overtime_hours),0);assert.equal(Number(scheduled.overtime_hourly_pay),18);
 await db.query(`insert into public.shifts(organisation_id,employee_id,shift_date,starts,ends,break_minutes,overtime_hours,overtime_included) values($1,$2,'2026-12-08','09:00','17:30',30,0,true),($1,$2,'2026-12-09','18:00','20:00',0,2,true)`,[org,'50000000-0000-4000-8000-000000000001']);
 await db.query("select public.publish_rota_week('2026-12-07',false)");const overtimeDays=(await db.query("select * from public.payroll_schedule_days where work_date in('2026-12-08','2026-12-09') order by work_date")).rows;assert.equal(Number(overtimeDays[0].approved_hours),4);assert.equal(Number(overtimeDays[0].overtime_hours),4);assert.equal(Number(overtimeDays[1].approved_hours),0);assert.equal(Number(overtimeDays[1].overtime_hours),2);
 assert.equal((await db.query("select public.publish_rota_week('2026-12-07',false) as n")).rows[0].n,0);
 await db.query("select public.copy_previous_rota_week('2026-12-14')");assert.equal(Number((await db.query("select overtime_hours from public.shifts where shift_date='2026-12-14'")).rows[0].overtime_hours),0);
 // An approved sickness payment counts towards the threshold but its fixed amount is never repriced.
 await db.exec('reset role;');
 const leave='60000000-0000-4000-8000-000000000001',emp='50000000-0000-4000-8000-000000000001';
 await db.query("insert into public.absences(id,organisation_id,employee_id,start_date,end_date,category,status) values($1,$2,$3,'2026-12-10','2026-12-10','sick','approved')",[leave,org,emp]);
 await actor(admin);
 const leaveEntry={employee_id:emp,work_date:'2026-12-10',source_kind:'sick',source_id:leave,hours:4,pay_mode:'fixed',amount:25};
 await db.query('select public.review_time_away_pay($1)',[JSON.stringify([leaveEntry])]);
 const overtimeTotal=async()=>Number((await db.query("select sum(overtime_hours) as hours from public.payroll_schedule_days where publication_week='2026-12-07'")).rows[0].hours);
 assert.equal(await overtimeTotal(),10);assert.equal(Number((await db.query('select amount from public.payroll_time_away_days')).rows[0].amount),25);
 await db.query('select public.review_time_away_pay($1)',[JSON.stringify([{...leaveEntry,pay_mode:'unpaid'}])]);assert.equal(await overtimeTotal(),6);
 await db.query('select public.review_time_away_pay($1)',[JSON.stringify([leaveEntry])]);assert.equal(await overtimeTotal(),10);
 await db.query("select public.review_payroll_schedule('2026-12-07',null,false)");assert.equal(await overtimeTotal(),0);
 await db.query("select public.review_payroll_schedule('2026-12-07',null,true)");assert.equal(await overtimeTotal(),10);
 await db.query("update public.absences set status='rejected' where id=$1",[leave]);assert.equal(await overtimeTotal(),6);
 await actor(employee);await denied("select public.review_payroll_schedule('2026-12-07',null,true)");
 await actor(admin,'aal1');await denied("select public.review_payroll_schedule('2026-12-07',null,true)");
 console.log('Paid leave review, fixed sickness pay, unpaid exclusion, revocation, reapproval and withdrawal recalculate overtime.');
 await actor(employee);const inbox=(await db.query('select * from public.notifications')).rows;assert(inbox.some(n=>n.label.includes('rota')));assert(inbox.every(n=>n.user_id===employee));await db.query('select public.read_notifications(null)');assert.equal((await db.query('select * from public.notifications where read_at is null')).rows.length,0);await denied("insert into public.notifications(user_id,label,href,event_key) values($1,'Forged','/portal/overview','fake')",[other]);
 await actor(other);assert((await db.query('select * from public.notifications')).rows.every(n=>n.user_id===other));await actor(employee,'aal1');assert.equal((await db.query('select * from public.notifications')).rows.length,0);await denied('select public.read_notifications(null)');
 console.log('Automatic contract overtime snapshots, unchanged publication, copy reset and per-user notification isolation verified.');
 console.log('Security migration verification passed.');
}catch(e){console.error(e.message);process.exitCode=1;}finally{await db.close();}
