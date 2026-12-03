'use server';
import {redirect} from 'next/navigation';
import {db} from './supabase';

async function authenticated(){const client=await db();const {data:{user},error}=await client.auth.getUser();if(error||!user)redirect('/login');return client;}
export async function beginMfa(){
 const client=await authenticated(),factors=await client.auth.mfa.listFactors();
 if(factors.error)return {error:'Unable to load authenticator settings. Try again.'};
 if(factors.data.totp.some(f=>f.status==='verified'))return {error:'An authenticator is already set up. Enter its code to continue.'};
 // Clean up only this user's unfinished TOTP setups, never a verified factor.
 for(const f of factors.data.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified')){const result=await client.auth.mfa.unenroll({factorId:f.id});if(result.error)return {error:'Unable to restart setup. Try again.'};}
 const {data,error}=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'SwiftHR authenticator',issuer:'SwiftHR'});
 if(error)return {error:'Authenticator setup is unavailable. Please try again or contact support.'};
 return {factorId:data.id,qr:data.totp.qr_code,secret:data.totp.secret};
}
export async function verifyMfa(factorId:string,code:string,next='portal'){
 if(!/^[a-f0-9-]{36}$/i.test(factorId)||!/^\d{6}$/.test(code))return {error:'Enter the six-digit code from your authenticator.'};
 const client=await authenticated();
 const factors=await client.auth.mfa.listFactors();if(factors.error||!factors.data.all.some(f=>f.id===factorId&&f.factor_type==='totp'))return {error:'Authenticator not found. Restart setup.'};
 const result=await client.auth.mfa.challengeAndVerify({factorId,code});
 if(result.error)return {error:'That code was not accepted. Use the current code and try again.'};
 redirect(next==='reset-password'?'/reset-password':'/portal/overview');
}
