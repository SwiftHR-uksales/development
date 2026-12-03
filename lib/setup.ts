'use server';
import {randomBytes, timingSafeEqual, createHash} from 'node:crypto';
import {service} from './supabase';
export type SetupState={error?:string;email?:string;password?:string};
export async function bootstrapOwner(_previous:SetupState, form:FormData):Promise<SetupState> {
 const expected=process.env.RETAILFLOW_SETUP_TOKEN;
 const submitted=String(form.get('token')||'');
 const hash=(s:string)=>createHash('sha256').update(s).digest();
 if(!expected || expected.length<32 || !timingSafeEqual(hash(expected),hash(submitted))) return {error:'Setup is unavailable or the setup token is invalid.'};
 const email=String(form.get('email')||'').trim();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254) return {error:'Enter a valid email address.'};
 try {
 const admin=service();
 const {data:existing,error}=await admin.from('profiles').select('id').eq('role','super_admin').limit(1);
 if(error) return {error:'Database setup is incomplete. Apply the migrations first.'};
 if(existing?.length) return {error:'Setup is already complete. Use the shared login page.'};
 const password='Aa1!'+randomBytes(24).toString('base64url');
 const {data,error:authError}=await admin.auth.admin.createUser({email,password,email_confirm:true});
 if(authError||!data.user) return {error:'Unable to create this account. Verify the email and Supabase configuration.'};
 const {error:profileError}=await admin.from('profiles').insert({id:data.user.id,full_name:'Super Admin',role:'super_admin'});
 if(profileError) {
 const {error:cleanupError}=await admin.auth.admin.deleteUser(data.user.id);
 return {error:cleanupError?'Setup failed and account cleanup needs administrator attention.':'Setup could not complete or another owner was already created.'};
 }
 return {email,password};
 } catch { return {error:'Setup is unavailable. Check the server environment variables.'}; }
}
