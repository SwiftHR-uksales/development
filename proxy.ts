import {brandedDomainRedirect} from './lib/domain-routing.mjs';
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
export async function proxy(request:NextRequest) {
 const redirectTo=brandedDomainRedirect(request.headers.get('host')||request.nextUrl.hostname,request.nextUrl.pathname,request.nextUrl.search);
 if(redirectTo)return NextResponse.redirect(redirectTo,307);
 let response=NextResponse.next({request});
 if(!request.nextUrl.pathname.startsWith('/portal')&&!request.nextUrl.pathname.startsWith('/auth/two-factor'))return response;
 if(!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return response;
 const client=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{cookies:{getAll:()=>request.cookies.getAll(),setAll:values=>{values.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});values.forEach(({name,value,options})=>response.cookies.set(name,value,options));}}});
 await client.auth.getUser(); return response;
}
export const config={matcher:['/','/portal/:path*','/login','/forgot-password','/reset-password','/activate','/setup','/auth/:path*']};
