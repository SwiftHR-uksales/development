import {DeleteUpload,DeletedUploads} from '@/components/upload-management';
import {formatDate} from '@/lib/date-format.mjs';
import {FileDrop} from '@/components/file-drop';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {session} from '@/lib/auth';
import {analysePayslips} from '@/lib/payroll-actions';
import {Field,Submit,Empty} from '@/components/forms';
export const maxDuration=300;
export default async function PayslipImports({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const {client,profile}=await session();if(profile.role!=='org_admin')notFound();const query=await searchParams;
 const deleted=await client.rpc('deleted_uploads',{p_table:'payroll_batches'});const {data:batches,error}=await client.from('payroll_batches').select('*').order('created_at',{ascending:false});if(error)throw new Error('Unable to load payslip imports');
 return <><Link href="/portal/payslips" className="muted text-sm">← Back to payslips</Link><h1 className="mt-4">Combined payslip import</h1><p className="muted mt-2 mb-7">Upload one PDF, review the employee matched to each page, then publish private payslips.</p>{query.error&&<p role="alert" className="bg-red-50 text-red-800 p-4 rounded mb-6">{query.error}</p>}<section className="panel mb-6"><h2>Upload combined PDF</h2><form action={analysePayslips} className="grid-form mt-5"><Field name="title" label="Payslip title"/><Field name="period" label="Pay period" type="date"/><FileDrop label="Combined PDF (up to 4 MB, 200 pages)" accept="application/pdf"/><Submit>Analyse PDF</Submit></form><p className="muted text-sm mt-4">Names are matched from PDF text. Scanned PDFs, duplicate names and unmatched pages need manual selection. Nothing is sent to employees until you review and publish. Each page must belong to one employee. Pages for the same employee are combined into one payslip.</p></section><section className="panel overflow-auto"><h2 className="mb-4">Import history</h2>{batches?.length?<table><thead><tr><th>Import</th><th>Period</th><th>Pages</th><th>Status</th><th>Review</th><th>Manage</th></tr></thead><tbody>{batches.map(b=><tr key={b.id}><td>{b.title}</td><td>{formatDate(b.period)}</td><td>{b.page_count}</td><td><span className="badge">{b.status}</span></td><td><Link href={'/portal/payslips/import/'+b.id}>Open import</Link></td><td><DeleteUpload table="payroll_batches" id={b.id}/></td></tr>)}</tbody></table>:<Empty>No combined imports yet.</Empty>}</section><DeletedUploads table="payroll_batches" rows={deleted.data||[]}/></>;
}
