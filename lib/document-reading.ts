'use server';
import {PDFDocument} from 'pdf-lib';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {session} from './auth';
import {service} from './supabase';
export async function prepareDocumentRead(id:string){
 const {client,profile}=await session();if(!z.uuid().safeParse(id).success)return {error:'Document not found.'};
 const {data:d}=await client.from('documents').select('id,path,kind,required_read,employee_id,organisation_id,content_type,page_count').eq('id',id).single();
 if(!d||!d.required_read||d.kind==='payslip')return {error:'Reading record is unavailable.'};
 if(d.kind!=='company'){const {data:e}=await client.from('employees').select('id').eq('id',d.employee_id).eq('user_id',profile.id).maybeSingle();if(!e)return {error:'This document is assigned to another person.'};}
 let count=d.page_count,contentType=d.content_type;
 if(!count){const source=await client.storage.from('employee-files').download(d.path);if(source.error)return {error:'Unable to open the source.'};contentType=source.data.type;try{count=source.data.type==='application/pdf'?(await PDFDocument.load(await source.data.arrayBuffer())).getPageCount():1;}catch{return {error:'This PDF cannot be read. Ask your administrator for an accessible copy.'};}if(count<1||count>200)return {error:'This document exceeds the supported 200 pages.'};const update=await service().from('documents').update({page_count:count,content_type:contentType}).eq('id',id).eq('organisation_id',d.organisation_id).is('page_count',null);if(update.error)return {error:'Unable to prepare the reading record.'};}
 const [{data:source,error},{data:progress}]=await Promise.all([client.storage.from('employee-files').createSignedUrl(d.path,600),client.from('document_reads').select('last_page,completed_at').eq('document_id',id).eq('user_id',profile.id).maybeSingle()]);
 if(error||!source)return {error:'Unable to open the source.'};return {url:source.signedUrl,pageCount:count,contentType:contentType||'application/pdf',lastPage:progress?.last_page||0,completed:Boolean(progress?.completed_at)};
}
export async function recordDocumentPage(id:string,page:number){const {client}=await session();if(!z.uuid().safeParse(id).success||!Number.isInteger(page)||page<1||page>200)return {error:'Invalid page.'};const {data,error}=await client.rpc('record_document_page',{p_document:id,p_page:page});if(error)return {error:'Unable to save reading progress. Open each page in order and retry.'};revalidatePath('/portal/documents');revalidatePath('/portal/compliance');return {lastPage:data.last_page as number,completed:Boolean(data.completed_at)};}
export async function setRequiredReading(f:FormData){const {client,profile}=await session();if(!['org_admin','store_manager'].includes(profile.role))return;const id=z.uuid().parse(f.get('id'));const result=await client.from('documents').update({required_read:f.get('required_read')==='on'}).eq('id',id).eq('organisation_id',profile.organisation_id).neq('kind','payslip');if(result.error)throw Error('Unable to change reading requirements.');revalidatePath('/portal','layout');}
