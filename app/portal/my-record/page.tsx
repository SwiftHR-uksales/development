import {notFound,redirect} from 'next/navigation';
import {session} from '@/lib/auth';
/** Resolve only the signed-in person's record; never accept an employee ID from the client. */
export default async function MyRecord(){
 const {client,profile}=await session();
 if(profile.role==='super_admin')notFound();
 const {data,error}=await client.from('employees').select('id').eq('user_id',profile.id).maybeSingle();
 if(error)throw new Error('Unable to load your employee record');
 if(!data)notFound();
 redirect('/portal/employees/'+data.id);
}
