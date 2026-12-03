'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {z} from 'zod';
import {session} from './auth';
const tables=z.enum(['documents','supplier_contracts','taking_reports','payroll_batches']);
export async function manageUpload(f:FormData){
 const {client}=await session(),table=tables.parse(f.get('table')),id=z.uuid().parse(f.get('id')),remove=f.get('operation')!=='restore';
 const paths={documents:'/portal/documents',supplier_contracts:'/portal/invoices',taking_reports:'/portal/vat-returns',payroll_batches:'/portal/payslips/import'};
 const result=await client.rpc('manage_uploaded_file',{p_table:table,p_id:id,p_delete:remove});
 if(result.error)redirect(paths[table]+'?error='+encodeURIComponent(remove?'Unable to delete this upload. Check your permissions and try again.':'Unable to restore this file. A duplicate may already exist.'));
 revalidatePath('/portal','layout');redirect(paths[table]+(remove?'?deleted=1':'?restored=1'));
}
