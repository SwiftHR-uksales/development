import {openPage} from './helpers/open-page';
import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
// Opt-in read-only verification of the manually requested persistent fictional accounts.
test('requested fictional logins access only their own employee profile and payslips',async({page})=>{
 test.setTimeout(120000);test.skip(!process.env.TEST_PERSISTENT_TEST_CREDENTIALS,'Explicit private test-login file required');
 const credentials=JSON.parse(await readFile(process.env.TEST_PERSISTENT_TEST_CREDENTIALS!,'utf8'));
 for(const account of credentials.accounts){
  expect(account.email).toMatch(/@example\.invalid$/);
  await openPage(page,'/login');await page.getByLabel('Email address').fill(account.email);await page.getByLabel('Password',{exact:true}).fill(account.password);await page.getByRole('button',{name:'Sign in',exact:true}).click();await expect(page).toHaveURL(/portal\/overview/);
  await expect(page.getByRole('heading',{name:'Latest announcements',exact:true})).toHaveCount(1);
  await expect(page.getByRole('heading',{name:'Recent activity',exact:true})).toHaveCount(0);
  await page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:'My record',exact:true}).click();await expect(page).toHaveURL(new RegExp('/portal/employees/'+account.employeeId+'$'));
  await expect(page.getByRole('heading',{name:account.name,exact:true})).toBeVisible();await expect(page.getByLabel('Employee email',{exact:true})).toHaveValue(account.email);await expect(page.getByLabel('Employee email',{exact:true})).toHaveAttribute('readonly','');await expect(page.getByRole('tab')).toHaveCount(7);await expect(page.locator('.profile-summary-stats')).not.toContainText('Needs review');
  await page.getByRole('tab',{name:'Payslips',exact:true}).click();await expect(page.locator('#panel-payslips tbody tr')).toHaveCount(6);
  await expect(page.locator('#panel-payslips')).toContainText('TEST Payslip');
  await page.getByRole('tab',{name:'Documents',exact:true}).click();await expect(page.locator('#panel-documents tbody tr')).toHaveCount(1);await page.locator('#panel-documents').getByRole('link',{name:'View',exact:true}).click();await expect(page).toHaveURL(/portal\/documents\//);await expect(page.getByRole('link',{name:/Download/}).or(page.getByRole('button',{name:/Download/})).first()).toBeVisible();
  await page.setViewportSize({width:390,height:844});await openPage(page,'/portal/my-record');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.setViewportSize({width:1440,height:1000});
  await openPage(page,'/portal/finance');await expect(page.getByText('This page could not be found.',{exact:true})).toBeVisible();
  await openPage(page,'/portal/overview');await page.getByRole('button',{name:'Sign out',exact:true}).first().click();
 }
});
