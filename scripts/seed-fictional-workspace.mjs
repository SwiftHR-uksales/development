// Explicit, one-off manual testing data. Never runs during build/start or changes existing records.
import {loadEnvFile} from 'node:process';
import {createClient} from '@supabase/supabase-js';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {mkdir,open,readFile,writeFile} from 'node:fs/promises';
import {PDFDocument,StandardFonts} from 'pdf-lib';
import {weekStart,addDays} from '../lib/reporting.mjs';
loadEnvFile('.env.local');
const arg=name=>process.argv[process.argv.indexOf(name)+1];
if(!process.argv.includes('--create-fictional-data')||!process.argv.includes('--organisation-id')||!process.argv.includes('--expected-name'))throw new Error('Explicit fictional-data flag, organisation ID and expected name are required.');
const org=arg('--organisation-id'),expectedName=arg('--expected-name');
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const check=(r,label)=>{if(r.error)throw new Error(label+': '+r.error.message);return r.data;};
const organisation=check(await db.from('organisations').select('id,name,active').eq('id',org).single(),'Organisation lookup');
if(organisation.name!==expectedName||!organisation.active)throw new Error('Organisation does not match the explicitly selected active workspace.');
const admin=check(await db.from('profiles').select('id').eq('organisation_id',org).eq('role','org_admin').eq('active',true).limit(1),'Admin lookup');
if(!admin.length)throw new Error('An existing active organisation administrator is required.');
await mkdir('artifacts',{recursive:true});
const manifestPath='artifacts/fictional-workspace-manifest.json',credentialsPath='artifacts/swifthr-test-logins.json',textPath='artifacts/swifthr-test-logins.txt';
try{await readFile(manifestPath);throw new Error('A persistent test-data manifest already exists. Refusing duplicate creation.');}catch(e){if(e.code!=='ENOENT')throw e;}
const batch=randomBytes(4).toString('hex'),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London'}).format(new Date()),week=weekStart(today),year=Number(today.slice(0,4));
const tables=['organisations','profiles','employees','documents','shifts','holidays','compliance','absences','announcements','payroll_batches','payroll_batch_pages','organisation_billing','billing_reminders','platform_announcements','time_entries','payroll_records','supplier_contracts','contract_renewals','account_invitations','shift_templates','rota_publications','leave_policies','leave_charges'];
const snapshots={},keyOf=table=>table==='organisation_billing'?'organisation_id':table==='account_invitations'?'user_id':'id';
for(const table of tables){let rows=[];for(let offset=0;;offset+=500){const part=check(await db.from(table).select('*').order(keyOf(table)).range(offset,offset+499),'Snapshot '+table);rows.push(...part);if(part.length<500)break;}snapshots[table]=rows.map(row=>({id:row[keyOf(table)],hash:createHash('sha256').update(JSON.stringify(row)).digest('hex')}));}
const manifest={batch,organisationId:org,organisationName:expectedName,createdAt:new Date().toISOString(),state:'creating',users:[],employees:[],files:[],records:{},beforeCounts:Object.fromEntries(tables.map(t=>[t,snapshots[t].length])),originalRecordsPreserved:false};
const credentials={workspace:expectedName,url:'https://retailflow-mitul428-5381.vercel.app/login',fictional:true,accounts:[]};
async function save(){await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n',{mode:0o600});await writeFile(credentialsPath,JSON.stringify(credentials,null,2)+'\n',{mode:0o600});}
await save();
const staff=[
 {name:'Alex Morgan (Test)',slug:'alex.morgan',role:'store_manager',title:'Store Manager',type:'Full time',hours:40,pattern:[8,8,8,8,8,0,0],start:'09:00',end:'17:30',gross:3100},
 {name:'Jamie Ellis (Test)',slug:'jamie.ellis',role:'employee',title:'Retail Assistant',type:'Full time',hours:35,pattern:[7,7,7,7,7,0,0],start:'09:00',end:'16:30',gross:2250},
 {name:'Priya Shah (Test)',slug:'priya.shah',role:'employee',title:'Customer Service Assistant',type:'Part time',hours:24,pattern:[6,6,0,6,6,0,0],start:'10:00',end:'16:30',gross:1550},
 {name:'Sam Taylor (Test)',slug:'sam.taylor',role:'employee',title:'Hospitality Assistant',type:'Part time',hours:18,pattern:[0,6,6,0,6,0,0],start:'12:00',end:'18:30',gross:1200},
 {name:'Casey Reed (Test)',slug:'casey.reed',role:'employee',title:'Seasonal Sales Assistant',type:'Temporary',hours:20,pattern:[5,5,5,5,0,0,0],start:'09:00',end:'14:30',gross:1350}
];
const monthDate=(offset,day=1)=>{const [y,m]=today.split('-').map(Number);return new Date(Date.UTC(y,m-1+offset,day)).toISOString().slice(0,10);};
async function insert(table,rows){if(!rows.length)return;const data=check(await db.from(table).insert(rows).select('id'),'Create '+table);manifest.records[table]=[...(manifest.records[table]||[]),...data.map(r=>r.id)];await save();return data;}
async function document({person,kind,title,lines,period=null,category='general'}){
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),page=pdf.addPage();
 ['SWIFTHR - FICTIONAL TEST DOCUMENT',title,'For software testing only. No real employment or payroll data.',...lines].forEach((line,i)=>page.drawText(line,{x:38,y:790-i*24,size:i===0?15:11,font}));
 const bytes=await pdf.save(),path=org+'/test-'+batch+'-'+randomUUID();
 check(await db.storage.from('employee-files').upload(path,bytes,{contentType:'application/pdf',upsert:false}),'Upload fictional file');manifest.files.push({bucket:'employee-files',path});await save();
 await insert('documents',[{organisation_id:org,employee_id:person?.employeeId||null,title,kind,path,period,category,file_name:title.replaceAll(/[^a-zA-Z0-9-]/g,'-')+'.pdf',content_type:'application/pdf',file_size:bytes.length}]);
}
try{
 for(const person of staff){const email=person.slug+'.'+batch+'@example.invalid',password='Aa1!'+randomBytes(18).toString('base64url');
  const user=check(await db.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{fictional_test_data:true,batch}}),'Create fictional account').user;
  manifest.users.push(user.id);credentials.accounts.push({name:person.name,role:person.role,email,password});await save();
  await insert('profiles',[{id:user.id,organisation_id:org,full_name:person.name,role:person.role,active:true,onboarding_pending:false}]);
  const employee=(await insert('employees',[{organisation_id:org,user_id:user.id,full_name:person.name,email,job_title:person.title,department:person.role==='store_manager'?'Store management':person.slug==='sam.taylor'?'Hospitality':'Store operations',employment_type:person.type,start_date:monthDate(-8),location:'Test store',contracted_weekly_hours:person.hours,phone:'',holiday_allowance:28}]))[0];
  person.employeeId=employee.id;manifest.employees.push(employee.id);credentials.accounts.at(-1).employeeId=employee.id;await save();
  await insert('leave_policies',[year-1,year,year+1].map(leave_year=>({organisation_id:org,employee_id:employee.id,leave_year,unit:'hours',allowance:Math.round(person.hours*5.6*100)/100,work_pattern:person.pattern,reviewed_by:null})));
 }
 // Approved/pending examples use configured workdays and keep future shift conflicts visible for managers.
 await insert('holidays',[{organisation_id:org,employee_id:staff[1].employeeId,start_date:addDays(week,3),end_date:addDays(week,4),days:1,status:'approved',reason:'Fictional test holiday'},{organisation_id:org,employee_id:staff[2].employeeId,start_date:addDays(week,7),end_date:addDays(week,8),days:1,status:'pending',reason:'Fictional test request for manager approval'},{organisation_id:org,employee_id:staff[0].employeeId,start_date:addDays(week,14),end_date:addDays(week,15),days:1,status:'pending',reason:'Fictional manager request - Org Admin decision required'}]);
 await insert('absences',[{organisation_id:org,employee_id:staff[3].employeeId,category:'sick',start_date:addDays(week,1),end_date:addDays(week,1),status:'approved',reason:'Fictional private sickness note'},{organisation_id:org,employee_id:staff[4].employeeId,category:'absence',start_date:addDays(week,2),end_date:addDays(week,2),status:'pending',reason:'Fictional absence for approval'},{organisation_id:org,employee_id:staff[2].employeeId,category:'sick',start_date:addDays(week,-21),end_date:addDays(week,-21),status:'approved',reason:'Fictional historic sickness'}]);
 const holidayRows=check(await db.from('holidays').select('employee_id,start_date,end_date,status').in('employee_id',manifest.employees),'Test holidays'),absenceRows=check(await db.from('absences').select('employee_id,start_date,end_date,status').in('employee_id',manifest.employees),'Test absences');
 const away=(person,day)=>[...holidayRows,...absenceRows].some(r=>r.employee_id===person.employeeId&&r.status==='approved'&&r.start_date<=day&&r.end_date>=day);
 const shifts=[],actuals=[];
 for(const person of staff)for(let w=-3;w<=1;w++)for(let day=0;day<7;day++){const date=addDays(week,w*7+day);if(!person.pattern[day]||away(person,date))continue;
  shifts.push({organisation_id:org,employee_id:person.employeeId,shift_date:date,starts:person.start,ends:person.end,break_minutes:30,location:'Test store',publication_status:w===1?'draft':'published',published_at:w===1?null:new Date().toISOString()});
  if(date<=today&&w>=-2)actuals.push({organisation_id:org,employee_id:person.employeeId,work_date:date,starts:person.start,ends:person.end,break_minutes:30,location:'Test store',approved:w<0,notes:'Fictional test actual hours'});
 }
 await insert('shifts',shifts);await insert('time_entries',actuals);
 for(const person of staff){
  await insert('compliance',[{organisation_id:org,employee_id:person.employeeId,category:'Training',title:'TEST: Customer service training',expires_on:addDays(today,person===staff[2]?14:180),notes:'Fictional test record; not genuine certification.'},{organisation_id:org,employee_id:person.employeeId,category:'Right to work',title:'TEST: Fictional right-to-work review',expires_on:addDays(today,240),notes:'Fictional test evidence only; not an actual immigration check.'}]);
  await document({person,kind:'document',title:'TEST Employment record - '+person.slug,category:'contract',lines:[person.name,person.title,'Contract hours: '+person.hours+' per week','Test employment type: '+person.type]});
  for(let m=-6;m<=-1;m++){const paid_on=new Date(Date.UTC(Number(today.slice(0,4)),Number(today.slice(5,7))-1+m+1,0)).toISOString().slice(0,10),gross=Math.round(person.gross*(1+(m+6)*.015)*100)/100,ni=Math.round(gross*.12*100)/100,pension=Math.round(gross*.03*100)/100,net=Math.round(gross*.79*100)/100;
   await insert('payroll_records',[{organisation_id:org,employee_id:person.employeeId,paid_on,period:paid_on.slice(0,7)+' TEST',gross_pay:gross,net_pay:net,employer_ni:ni,employer_pension:pension,currency:'GBP',notes:'FICTIONAL TEST amounts entered for software testing, not statutory calculations.'}]);
   await document({person,kind:'payslip',title:'TEST Payslip '+paid_on.slice(0,7)+' - '+person.slug,period:paid_on.slice(0,7)+'-01',lines:[person.name,'Pay date: '+paid_on,'Gross pay GBP '+gross.toFixed(2),'Net pay GBP '+net.toFixed(2),'Employer NI GBP '+ni.toFixed(2),'Employer pension GBP '+pension.toFixed(2)]});
  }
 }
 await document({kind:'company',title:'TEST Company handbook',category:'policy',lines:['Fictional company document for preview/download testing.','Contact your actual organisation administrator for real company policies.']});
 await insert('announcements',[{organisation_id:org,title:'TEST: Welcome to the testing workspace',body:'Fictional staff, schedules, leave and pay documents have been added for testing. Test records are labelled and use example.invalid email addresses.',expires_on:addDays(today,45)},{organisation_id:org,title:'TEST: Next week’s rota is ready for review',body:'Managers can review the draft shifts, resolve conflicts and publish next week. This is a fictional testing notice.',expires_on:addDays(today,21)}]);
 // Confirm no row that existed before this run was changed or removed.
 for(const table of tables){const original=snapshots[table];for(let offset=0;offset<original.length;offset+=200){const group=original.slice(offset,offset+200),rows=check(await db.from(table).select('*').in(keyOf(table),group.map(r=>r.id)),'Verify existing '+table);const hashes=new Map(rows.map(row=>[row[keyOf(table)],createHash('sha256').update(JSON.stringify(row)).digest('hex')]));if(group.some(row=>hashes.get(row.id)!==row.hash))throw new Error('Existing records changed during creation: '+table);}}
 manifest.originalRecordsPreserved=true;manifest.state='ready';manifest.summary={accounts:staff.length,employees:staff.length,shifts:shifts.length,timeEntries:actuals.length,payrollRecords:manifest.records.payroll_records.length,documents:manifest.records.documents.length,holidays:3,absences:3,announcements:2};await save();
 const lines=['SwiftHR - FICTIONAL TEST LOGINS','Workspace: '+expectedName,'Login: '+credentials.url,'These reserved example.invalid addresses do not receive email. Test accounts are active for manual testing.','Use your existing Org Admin account for payroll finance and administration.','Each password is independently generated. Change it in Settings if needed.',''];for(const a of credentials.accounts)lines.push(a.name+' | '+a.role,'Email: '+a.email,'Password: '+a.password,'');
 const file=await open(textPath,'wx',0o600);await file.writeFile(lines.join('\n'));await file.close();
 console.log(JSON.stringify({state:manifest.state,workspace:expectedName,summary:manifest.summary,originalRecordsPreserved:true,credentialsFile:textPath}));
}catch(error){manifest.state='incomplete';manifest.failure=error.message;await save();throw error;}
