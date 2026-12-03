// Explicit opt-in; the suite creates and cleans fictional fixtures.
import {loadEnvFile} from 'node:process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createClient} from '@supabase/supabase-js';
import {spawn} from 'node:child_process';
if(!process.argv.includes('--allow-test-fixtures'))throw new Error('Pass --allow-test-fixtures only for a development/staging project.');
loadEnvFile('.env.local');
const owner=JSON.parse(await readFile('.super-admin-credentials','utf8'));
const env={...process.env,TEST_SUPABASE_URL:process.env.NEXT_PUBLIC_SUPABASE_URL,TEST_SUPABASE_ANON_KEY:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,TEST_SUPABASE_SERVICE_ROLE_KEY:process.env.SUPABASE_SERVICE_ROLE_KEY,TEST_SUPER_ADMIN_EMAIL:owner.email,TEST_SUPER_ADMIN_PASSWORD:owner.password,TEST_ALLOW_MUTATIONS:'yes',TEST_BASE_URL:process.env.TEST_BASE_URL||'http://127.0.0.1:3100',PLAYWRIGHT_CHANNEL:process.env.PLAYWRIGHT_CHANNEL||'chrome'};
const dataClient=createClient(env.TEST_SUPABASE_URL,env.TEST_SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
const checkedTables=['payroll_time_away_days','invoice_vat_reviews','taking_reports','vat_return_estimates','payroll_schedule_days','payslip_amount_reviews','organisations','profiles','employees','documents','shifts','holidays','compliance','absences','announcements','payroll_batches','payroll_batch_pages','organisation_billing','billing_reminders','platform_announcements','time_entries','payroll_records','supplier_contracts','contract_renewals','account_invitations','shift_templates','rota_publications','leave_policies','leave_charges'];
async function counts(){const rows=await Promise.all(checkedTables.map(async table=>{const result=await dataClient.from(table).select('*',{head:true,count:'exact'});if(result.error)throw new Error('Unable to verify fixture cleanup for '+table);return [table,result.count];}));return Object.fromEntries(rows);}
const before=await counts();
const child=spawn(process.execPath,['node_modules/@playwright/test/cli.js','test',...process.argv.slice(2).filter(arg=>arg!=='--allow-test-fixtures')],{env,stdio:'inherit'});
child.on('exit',async code=>{try{const after=await counts(),preserved=JSON.stringify(before)===JSON.stringify(after);await mkdir('artifacts',{recursive:true});await writeFile('artifacts/test-data-integrity.json',JSON.stringify({before,after,preserved},null,2));console.log('Fixture cleanup: '+(preserved?'all '+checkedTables.length+' table counts preserved':'record counts changed; review artifacts/test-data-integrity.json'));process.exitCode=preserved?(code??1):1;}catch{console.error('Could not verify fixture cleanup');process.exitCode=1;}});
