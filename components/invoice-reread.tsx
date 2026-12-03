'use client';
import {useState,useTransition} from 'react';
import {readScannedDocument} from '@/lib/browser-ocr';
import {rereadInvoice} from '@/lib/invoice-actions';
export function InvoiceReread({id,url,title,contentType}:{id:string;url:string;title:string;contentType:string}){
 const [busy,startTransition]=useTransition(),[message,setMessage]=useState(''),[error,setError]=useState('');
 return <div><button type="button" className="document-action" disabled={busy} onClick={()=>startTransition(async()=>{setError('');try{setMessage('Reading the source document…');const response=await fetch(url);if(!response.ok)throw Error('Reload this page to renew the source link.');const blob=await response.blob(),file=new File([blob],title,{type:blob.type||contentType});const text=await readScannedDocument(file,setMessage);if(!text.trim())throw Error('No readable text found. Try a clearer scan.');const result=await rereadInvoice(id,text);if(result?.error)setError(result.error);}catch(e){setError(e instanceof Error?e.message:'Unable to read this source.');}finally{setMessage('');}})}>{busy?'Reading…':'Re-read invoice details'}</button>{busy&&<p role="status" className="muted mt-3">{message}</p>}{error&&<p role="alert" className="notice mt-3">{error}</p>}<p className="muted text-sm mt-2">Re-reading replaces suggestions and returns this invoice to Draft for review.</p></div>;
}
