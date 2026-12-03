import {createClient} from '@supabase/supabase-js';
import {randomBytes} from 'node:crypto';
import {open,unlink} from 'node:fs/promises';
if(!process.env.SUPER_ADMIN_EMAIL||!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.SUPABASE_SERVICE_ROLE_KEY)throw new Error('Set Supabase URL, service-role key and SUPER_ADMIN_EMAIL in the secure environment.');
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
const {data:existing,error:lookupError}=await db.from('profiles').select('id').eq('role','super_admin').limit(1);
if(lookupError)throw lookupError;if(existing.length)throw new Error('Super Admin already exists. Bootstrap refused.');
const password='Aa1!'+randomBytes(24).toString('base64url');
const outputIndex=process.argv.indexOf('--credentials-file');
const outputPath=outputIndex>=0?process.argv[outputIndex+1]:null;
if(outputIndex>=0&&!outputPath)throw new Error('Provide a credentials file path.');
if(outputPath){const file=await open(outputPath,'wx',0o600);try{await file.writeFile(JSON.stringify({email:process.env.SUPER_ADMIN_EMAIL,password},null,2)+'\n');}finally{await file.close();}}
const {data,error}=await db.auth.admin.createUser({email:process.env.SUPER_ADMIN_EMAIL,password,email_confirm:true});
if(error){if(outputPath)await unlink(outputPath);throw error;}
const {error:profileError}=await db.from('profiles').insert({id:data.user.id,full_name:'Super Admin',role:'super_admin'});
if(profileError){const cleanup=await db.auth.admin.deleteUser(data.user.id);if(outputPath&&!cleanup.error)await unlink(outputPath);throw profileError;}
if(outputPath){console.log('Super Admin created. Credentials saved in the requested private file; no password logged.');}else{console.log('Super Admin created. Store this password securely; it is shown only once.');console.log('Email:',process.env.SUPER_ADMIN_EMAIL);console.log('Password:',password);}
