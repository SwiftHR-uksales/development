import {createHmac} from 'node:crypto';
import {expect,type Page} from '@playwright/test';
import type {SupabaseClient} from '@supabase/supabase-js';
const secrets=new Map<string,string>();
function allowed(email:string){return process.env.TEST_ALLOW_MUTATIONS==='yes'&&process.env.TEST_SUPABASE_URL?.includes('gffjhjaomxtujpgxyvrd.supabase.co')&&email.endsWith('@example.invalid');}
function code(secret:string){let bits='';for(const c of secret.replace(/=+$/,'').toUpperCase())bits+='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5,'0');const key=Buffer.from(bits.match(/.{8}/g)!.map(n=>parseInt(n,2))),counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const digest=createHmac('sha1',key).update(counter).digest(),offset=digest.at(-1)!&15;return ((digest.readUInt32BE(offset)&0x7fffffff)%1000000).toString().padStart(6,'0');}
export async function completeFixtureMfa(page:Page,email:string){
 if(!allowed(email))throw Error('Automatic MFA enrollment is restricted to disposable staging example.invalid fixtures.');
 await expect(page).toHaveURL(/\/auth\/two-factor/);
 const setup=page.getByRole('button',{name:'Set up authenticator',exact:true});
 if(await setup.count()){await setup.click();await page.getByText('Enter the setup key manually',{exact:true}).click();const secret=(await page.locator('.mfa-secret').innerText()).trim();secrets.set(email,secret);}
 const secret=secrets.get(email);if(!secret)throw Error('This fixture already has an authenticator from a different run. Recreate the disposable fixture instead of disabling MFA.');
 await page.getByLabel('Authenticator code',{exact:true}).fill(code(secret));await page.getByRole('button',{name:/^(Enable 2FA and continue|Verify and continue)$/}).click();await expect(page).toHaveURL(/\/portal\/overview/);
}
export async function elevateFixtureClient(client:SupabaseClient){
 const user=await client.auth.getUser(),email=user.data.user?.email||'';if(!allowed(email))throw Error('MFA fixture elevation is staging-only.');
 const level=await client.auth.mfa.getAuthenticatorAssuranceLevel();if(level.data?.currentLevel==='aal2')return;
 const factors=await client.auth.mfa.listFactors();if(factors.error)throw factors.error;let factorId=factors.data.totp.find(f=>f.status==='verified')?.id,secret=secrets.get(email);
 if(!factorId){const enrolled=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'Disposable test authenticator'});if(enrolled.error)throw enrolled.error;factorId=enrolled.data.id;secret=enrolled.data.totp.secret;secrets.set(email,secret);}
 if(!secret)throw Error('Recreate this disposable fixture; its authenticator belongs to another test run.');const verified=await client.auth.mfa.challengeAndVerify({factorId:factorId!,code:code(secret)});if(verified.error)throw verified.error;
}
