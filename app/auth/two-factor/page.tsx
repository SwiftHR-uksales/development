import {redirect} from 'next/navigation';
import {db,configured} from '@/lib/supabase';
import {signOut} from '@/lib/actions';
import {TwoFactorForm} from './two-factor-form';
export const metadata={title:'Two-factor authentication | SwiftHR',robots:{index:false,follow:false}};
export default async function TwoFactorPage({searchParams}:{searchParams:Promise<{next?:string}>}){
 const next=(await searchParams).next==='reset-password'?'reset-password':'portal';
 if(!configured())redirect('/login');
 const client=await db(),{data:{user}}=await client.auth.getUser();if(!user)redirect('/login');
 const [{data:level,error},{data:factors,error:factorError}]=await Promise.all([client.auth.mfa.getAuthenticatorAssuranceLevel(),client.auth.mfa.listFactors()]);
 if(!error&&level?.currentLevel==='aal2'&&factors?.totp.some(f=>f.status==='verified'))redirect(next==='reset-password'?'/reset-password':'/portal/overview');
 return <main className="auth-panel mfa-panel">{error||factorError?<><h1>Unable to verify security settings</h1><p className="muted my-4">Refresh this page to retry. Access stays locked until verification succeeds.</p></>:<TwoFactorForm next={next} factors={(factors?.totp||[]).filter(f=>f.status==='verified').map(f=>({id:f.id,name:f.friendly_name||'Authenticator'}))}/>}<form action={signOut} className="mt-6"><button className="text-action">Sign out</button></form></main>;
}
