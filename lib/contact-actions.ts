'use server';
import {createHash} from 'node:crypto';
import {headers} from 'next/headers';
import {z} from 'zod';
import nodemailer from 'nodemailer';
import {service} from './supabase';
export type ContactState={success?:boolean;error?:string};
export async function submitContact(_previous:ContactState,f:FormData):Promise<ContactState>{
 if(String(f.get('website')||''))return {success:true};
 const parsed=z.object({name:z.string().trim().min(1).max(100),email:z.email().max(254),organisation:z.string().trim().max(150),topic:z.enum(['demo','pricing','general']),message:z.string().trim().min(10).max(4000),consent:z.literal('on')}).safeParse(Object.fromEntries(['name','email','organisation','topic','message','consent'].map(k=>[k,String(f.get(k)||'')])));
 if(!parsed.success)return {error:'Enter your name, a valid email and a message of 10–4,000 characters, then confirm we may reply.'};
 const h=await headers(),ip=h.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()||h.get('x-forwarded-for')?.split(',')[0]?.trim()||'local',rateKey=createHash('sha256').update(ip).digest('hex');
 try{const client=service(),v=parsed.data,result=await client.rpc('submit_contact_enquiry',{p_name:v.name,p_email:v.email,p_organisation:v.organisation,p_topic:v.topic,p_message:v.message,p_rate_key:rateKey});if(result.error)return {error:result.error.message.includes('wait')?'Please wait 15 minutes before sending another enquiry.':'We could not submit your enquiry. Please email swifthr.uksales@gmail.com.'};
 const transport=nodemailer.createTransport({host:process.env.SMTP_HOST,port:Number(process.env.SMTP_PORT||465),secure:(process.env.SMTP_PORT||'465')==='465',requireTLS:true,auth:{user:process.env.SMTP_USER,pass:process.env.SMTP_PASSWORD},connectionTimeout:10000,socketTimeout:15000});
 try{await transport.sendMail({from:process.env.SMTP_FROM,to:'swifthr.uksales@gmail.com',replyTo:v.email,subject:'SwiftHR website: '+({demo:'Demo request',pricing:'Pricing enquiry',general:'Contact enquiry'}[v.topic]),text:`Name: ${v.name}\nOrganisation: ${v.organisation||'Not supplied'}\nReply to: ${v.email}\n\n${v.message}`});await client.from('contact_enquiries').update({email_sent_at:new Date().toISOString()}).eq('id',result.data);}catch{/* The enquiry is durably saved even when SMTP is temporarily unavailable. */}
 try{await transport.sendMail({from:process.env.SMTP_FROM,to:v.email,replyTo:'swifthr.uksales@gmail.com',subject:'Thank you for your interest in SwiftHR',text:`Hello ${v.name},\n\nThank you for getting in touch and for your interest in SwiftHR. We have received your enquiry and our team will get back to you soon.\n\nIf you have anything to add, reply to this email.\n\nBest wishes,\nThe SwiftHR team\nswifthr.uk`});await client.from('contact_enquiries').update({acknowledgement_sent_at:new Date().toISOString()}).eq('id',result.data);}catch{/* Saved enquiry remains available if acknowledgement delivery fails. */}finally{transport.close();}
 return {success:true};}catch{return {error:'We could not submit your enquiry. Please email swifthr.uksales@gmail.com.'};}
}
