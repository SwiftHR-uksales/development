import {cache} from 'react';
import { redirect } from 'next/navigation';
import { db, configured } from './supabase';
// React cache is scoped to one server render/request; never shared across users.
export const session=cache(async function session() {
 if(!configured()) redirect('/login');
 const client=await db(); const {data:{user}}=await client.auth.getUser();
 if(!user) redirect('/login');
 const {data:assurance,error:assuranceError}=await client.auth.mfa.getAuthenticatorAssuranceLevel();
 if(assuranceError||(assurance?.currentLevel!=='aal2'||assurance?.nextLevel!=='aal2'))redirect('/auth/two-factor');
 const {data:profile}=await client.from('profiles').select('*, organisations(name, active, rota_start_day)').eq('id',user.id).single();
 if(!profile || !profile.active || (profile.role!=='super_admin' && !profile.organisations?.active)) redirect('/login?error=Account%20is%20inactive');
 return {client,user,profile};
});
