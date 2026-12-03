import {elevateFixtureClient} from './helpers/fixture-mfa';
import {completeFixtureMfa} from './helpers/fixture-mfa';
import {openPage} from './helpers/open-page';
import {test,expect} from '@playwright/test';
import {createClient} from '@supabase/supabase-js';
import {randomUUID} from 'node:crypto';
test('manager own leave shows Org Admin review and can only be approved by Org Admin',async({page})=>{
 test.setTimeout(90000);test.skip(process.env.TEST_ALLOW_MUTATIONS!=='yes','Disposable connected fixtures required');
 const service=createClient(process.env.TEST_SUPABASE_URL!,process.env.TEST_SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false}}),org=randomUUID(),users:string[]=[],emails=[randomUUID()+'@example.invalid',randomUUID()+'@example.invalid'],password='Fictional12!review';let employeeId='',holidayId='';
 try{
  expect((await service.from('organisations').insert({id:org,name:'Fictional Own Review Workspace'})).error).toBeNull();
  for(let i=0;i<2;i++){const u=await service.auth.admin.createUser({email:emails[i],password,email_confirm:true});if(u.error)throw u.error;users.push(u.data.user.id);expect((await service.from('profiles').insert({id:u.data.user.id,organisation_id:org,full_name:i?'Fictional Own Review Manager':'Fictional Own Review Admin',role:i?'store_manager':'org_admin'})).error).toBeNull();if(i){const e=await service.from('employees').insert({organisation_id:org,user_id:u.data.user.id,full_name:'Fictional Own Review Manager',email:emails[i],job_title:'Store Manager',start_date:'2026-01-01'}).select('id').single();if(e.error)throw e.error;employeeId=e.data.id;}}
  expect((await service.from('leave_policies').insert({organisation_id:org,employee_id:employeeId,leave_year:2027,unit:'hours',allowance:224,work_pattern:[8,8,8,8,8,0,0]})).error).toBeNull();
  const h=await service.from('holidays').insert({organisation_id:org,employee_id:employeeId,start_date:'2027-06-01',end_date:'2027-06-01',days:1,status:'pending'}).select('id').single();if(h.error)throw h.error;holidayId=h.data.id;
  async function login(i:number){await openPage(page,'/login');await page.getByLabel('Email address').fill(emails[i]);await page.getByLabel('Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Sign in',exact:true}).click();await completeFixtureMfa(page,emails[i]);await expect(page).toHaveURL(/portal\/overview/);}
  await login(1);await expect(page.locator('.recent-requests')).toContainText('Org Admin review');await expect(page.getByRole('button',{name:'Approve Fictional Own Review Manager holiday',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'Reject Fictional Own Review Manager holiday',exact:true})).toHaveCount(0);
  const manager=createClient(process.env.TEST_SUPABASE_URL!,process.env.TEST_SUPABASE_ANON_KEY!,{auth:{persistSession:false}});expect((await manager.auth.signInWithPassword({email:emails[1],password})).error).toBeNull();await elevateFixtureClient(manager);await manager.from('holidays').update({status:'approved'}).eq('id',holidayId);expect((await service.from('holidays').select('status').eq('id',holidayId).single()).data?.status).toBe('pending');
  await login(0);await page.getByRole('button',{name:'Approve Fictional Own Review Manager holiday',exact:true}).click();await expect.poll(async()=>(await service.from('holidays').select('status').eq('id',holidayId).single()).data?.status).toBe('approved');
 }finally{
  for(const table of ['payroll_time_away_days','invoice_vat_reviews','taking_reports','vat_return_estimates','payroll_schedule_days','payslip_amount_reviews','leave_charges','holidays','leave_policies','employment_history','employees']){const r=await service.from(table).delete().eq('organisation_id',org);if(r.error)throw r.error;}
  for(const id of users)await service.auth.admin.deleteUser(id);await service.from('audit_logs').delete().eq('organisation_id',org);await service.from('organisations').delete().eq('id',org);
 }
});
