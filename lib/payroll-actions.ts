'use server';
import {queuePayslipAmounts} from './payslip-extraction';
import {randomUUID} from 'node:crypto';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {session} from './auth';
import {inspectPayslip,splitPayslip} from './payroll-pdf.mjs';
const value=(f:FormData,k:string)=>String(f.get(k)||'').trim();
function fail(message:string):never{redirect('/portal/payslips/import?error='+encodeURIComponent(message))}
function check(error:{message:string}|null){if(error)throw new Error(error.message)}
async function admin(){const context=await session();if(context.profile.role!=='org_admin')fail('Only organisation administrators can import payslips');return context;}
export async function analysePayslips(f:FormData) {
 const {client,profile}=await admin();const file=f.get('file');
 if(!(file instanceof File)||file.size===0||file.size>4194304||file.type!=='application/pdf')fail('Choose a PDF up to 4 MB');
 const title=z.string().min(1).max(150).parse(value(f,'title'));const period=z.iso.date().parse(value(f,'period'));
 const bytes=new Uint8Array(await file.arrayBuffer());if(Buffer.from(bytes.subarray(0,5)).toString()!=='%PDF-')fail('Choose a valid PDF');
 const {data:employees,error}=await client.from('employees').select('id,full_name');check(error);if(!employees?.length)fail('Create employee accounts first');
 let result;try{result=await inspectPayslip(bytes,employees)}catch{fail('Unable to read this PDF. Use an unencrypted PDF with 1–200 pages. Scanned pages may need manual matching.');}
 const id=randomUUID(),path=profile.organisation_id+'/'+id;check((await client.storage.from('payroll-imports').upload(path,bytes,{contentType:'application/pdf'})).error);
 const batch=await client.from('payroll_batches').insert({id,organisation_id:profile.organisation_id,title,period,source_path:path,page_count:result.pageCount});
 if(batch.error){await client.storage.from('payroll-imports').remove([path]);fail('Unable to save import');}
 const pages=await client.from('payroll_batch_pages').insert(result.pages.map(p=>({...p,batch_id:id,organisation_id:profile.organisation_id})));
 if(pages.error){await client.from('payroll_batch_pages').delete().eq('batch_id',id);await client.rpc('manage_uploaded_file',{p_table:'payroll_batches',p_id:id,p_delete:true});await client.storage.from('payroll-imports').remove([path]);fail('Unable to save page assignments');}
 redirect('/portal/payslips/import/'+id);
}
export async function saveAssignments(f:FormData) {
 const {client}=await admin();const id=z.uuid().parse(value(f,'id'));const {data:batch}=await client.from('payroll_batches').select('*').eq('id',id).eq('status','draft').single();if(!batch)fail('Only draft imports may be edited');
 const {data:pages,error}=await client.from('payroll_batch_pages').select('id,page_number').eq('batch_id',id);check(error);
 // One RPC-free statement upserts the full existing page set atomically; the trigger locks the draft.
 const updates=(pages||[]).map(page=>{const selected=value(f,'page_'+page.page_number);return {id:page.id,batch_id:id,organisation_id:batch.organisation_id,page_number:page.page_number,employee_id:selected&&selected!=='exclude'?z.uuid().parse(selected):null,excluded:!selected||selected==='exclude'}});
 check((await client.from('payroll_batch_pages').upsert(updates,{onConflict:'id'})).error);revalidatePath('/portal/payslips/import/'+id);redirect('/portal/payslips/import/'+id+'?saved='+randomUUID());
}
export async function publishPayslips(f:FormData) {
 const {client,profile}=await admin();if(value(f,'confirmed')!=='yes')fail('Confirm that you reviewed every page assignment');const id=z.uuid().parse(value(f,'id'));
 const {data:batch,error}=await client.from('payroll_batches').update({status:'publishing',claimed_at:new Date().toISOString()}).eq('id',id).eq('status','draft').select('*').single();if(error||!batch)fail('Import is already publishing or has been published');
 const uploaded:string[]=[];
 try {
  const {data:pages,error:pageError}=await client.from('payroll_batch_pages').select('*').eq('batch_id',id).order('page_number');check(pageError);
  if(!pages||pages.length!==batch.page_count||pages.some(p=>!p.employee_id&&!p.excluded))throw new Error('Assign or explicitly exclude every page, then save your review first');
  const groups=new Map<string,number[]>();for(const page of pages)if(!page.excluded&&page.employee_id)groups.set(page.employee_id,[...(groups.get(page.employee_id)||[]),page.page_number-1]);
  if(!groups.size)throw new Error('Select at least one employee');
  const {data:file,error:fileError}=await client.storage.from('payroll-imports').download(batch.source_path);check(fileError);if(!file)throw new Error('Source PDF unavailable');const bytes=new Uint8Array(await file.arrayBuffer());
  const documents=[];
  for(const [employee_id,indices] of groups){const output=await splitPayslip(bytes,indices);if(output.length>4194304)throw new Error('Split payslip exceeds the 4 MB limit');const path=profile.organisation_id+'/'+id+'/'+employee_id;check((await client.storage.from('employee-files').upload(path,output,{contentType:'application/pdf',upsert:false})).error);uploaded.push(path);documents.push({employee_id,path});}
  check((await client.rpc('finalize_payroll_batch',{p_batch:id,p_documents:documents})).error);
  const published=await client.from('documents').select('id,organisation_id,employee_id,path').eq('payroll_batch_id',id);for(const document of published.data||[]){const source=await client.storage.from('employee-files').download(document.path);if(source.data){try{await queuePayslipAmounts(client,document,new Uint8Array(await source.data.arrayBuffer()));}catch{/* Finance can retry existing payslips; published private files remain intact. */}}}
 } catch(error) {
  const current=await client.from('payroll_batches').select('status').eq('id',id).single();
  if(current.data?.status==='published'){revalidatePath('/portal','layout');redirect('/portal/payslips/import/'+id);}
  const existing=await client.from('documents').select('id',{count:'exact',head:true}).eq('payroll_batch_id',id);
  if(current.error||existing.error||existing.count!==0)redirect('/portal/payslips/import/'+id+'?error=Publishing%20result%20needs%20review.%20No%20files%20were%20removed.');
  const cleanup=uploaded.length?await client.storage.from('employee-files').remove(uploaded):{error:null};
  if(!cleanup.error)await client.from('payroll_batches').update({status:'draft',claimed_at:null}).eq('id',id).eq('status','publishing');
  revalidatePath('/portal','layout');redirect('/portal/payslips/import/'+id+'?error='+encodeURIComponent(cleanup.error?'Import needs recovery. No payslips were published.':error instanceof Error?error.message:'Import failed'));
 }
 revalidatePath('/portal','layout');redirect('/portal/payslips/import/'+id);
}
export async function recoverPayslipImport(f:FormData) {
 const {client,profile}=await admin();const id=z.uuid().parse(value(f,'id'));const cutoff=new Date(Date.now()-10*60*1000).toISOString();
 const {data:batch}=await client.from('payroll_batches').select('*').eq('id',id).eq('status','publishing').lt('claimed_at',cutoff).single();if(!batch)fail('Wait ten minutes before recovering an interrupted import');
 const existing=await client.from('documents').select('id',{count:'exact',head:true}).eq('payroll_batch_id',id);if(existing.error||existing.count!==0)fail('Existing published documents require administrator review; no files were removed');
 const {data:files,error}=await client.storage.from('employee-files').list(profile.organisation_id+'/'+id,{limit:200});check(error);if(files?.length)check((await client.storage.from('employee-files').remove(files.map(file=>profile.organisation_id+'/'+id+'/'+file.name))).error);
 check((await client.from('payroll_batches').update({status:'draft',claimed_at:null}).eq('id',id).eq('status','publishing').lt('claimed_at',cutoff)).error);revalidatePath('/portal','layout');redirect('/portal/payslips/import/'+id);
}
