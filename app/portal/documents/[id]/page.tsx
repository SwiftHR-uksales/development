import {setRequiredReading} from '@/lib/document-reading';
import {DocumentReader} from '@/components/document-reader';
import {DeleteUpload} from '@/components/upload-management';
import {Notice} from '@/components/premium/ui';
import {PayslipPayrollDetails} from '@/components/premium/payslip-finance';
import {formatDate} from '@/lib/date-format.mjs';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {session} from '@/lib/auth';
import {downloadDocument} from '@/lib/actions';
import {Hidden,Submit} from '@/components/forms';
import {Button} from '@/components/ui/button';
export default async function DocumentViewer({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{error?:string;amounts_saved?:string}>}) {
 const {id}=await params,query=await searchParams;
 if(!/^[0-9a-f-]{36}$/i.test(id))notFound();
 const {client,profile}=await session();
 // Read with the signed-in user's RLS permissions before issuing any storage URL.
 const {data:document}=await client.from('documents').select('id,title,path,kind,period,required_read,employee_id').eq('id',id).single();
 if(!document)notFound();let assigned=document.kind==='company';if(document.required_read&&document.employee_id){const {data:e}=await client.from('employees').select('id').eq('id',document.employee_id).eq('user_id',profile.id).maybeSingle();assigned=Boolean(e);}
 const {data:link,error}=await client.storage.from('employee-files').createSignedUrl(document.path,300);
 if(error||!link)throw new Error('Unable to open this document. Please try again.');
 return <>{query.error&&<Notice tone="warning">{query.error}</Notice>}{query.amounts_saved&&<Notice>Payroll details saved.</Notice>}<Link href={'/portal/documents?tab='+(document.kind==='company'?'company':'employee')+'#'+(document.kind==='company'?'company':document.kind==='payslip'?'payslips':'employee-files')} className="muted text-sm">← Back to {document.kind==='payslip'?'payslips':'documents'}</Link><div className="flex items-center justify-between flex-wrap gap-4 my-6"><div><p className="muted text-sm mb-2">Private document{document.period?' · '+formatDate(document.period):''}</p><h1>{document.title}</h1></div><div className="flex gap-2">{(profile.role==='org_admin'||profile.role==='store_manager'&&document.kind!=='payslip')&&<DeleteUpload table="documents" id={id}/>}<a className="document-action" href={link.signedUrl} target="_blank" rel="noopener noreferrer">Open in new tab</a><form action={downloadDocument}><Hidden name="id" value={document.id}/><Button>Download</Button></form></div></div>{document.kind!=='payslip'&&['org_admin','store_manager'].includes(profile.role)&&<form action={setRequiredReading} className="panel mb-5 flex gap-4 items-center flex-wrap"><Hidden name="id" value={id}/><label><input type="checkbox" name="required_read" defaultChecked={document.required_read}/>Require assigned users to read this document</label><Submit>Save reading requirement</Submit></form>}{document.kind==='payslip'&&profile.role==='org_admin'&&<PayslipPayrollDetails client={client} document={document}/>}{document.required_read&&assigned?<DocumentReader id={id} title={document.title}/>:<iframe className="document-viewer" title={document.title+' preview'} src={link.signedUrl} referrerPolicy="no-referrer"/>}<p className="muted text-xs mt-3">If your browser cannot display the file, open it in a new tab or download a copy. Refresh this page to renew an expired preview.</p></>;
}
