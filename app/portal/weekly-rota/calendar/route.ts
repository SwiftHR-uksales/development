import {NextRequest} from 'next/server';
import {session} from '@/lib/auth';
import {shiftCalendar} from '@/lib/calendar-export.mjs';
export async function GET(request:NextRequest){
 const {client,user,profile}=await session();
 if(profile.role==='super_admin')return new Response('Forbidden',{status:403});
 const reminder=Number(request.nextUrl.searchParams.get('reminder')??30);
 if(![0,15,30,60].includes(reminder))return new Response('Invalid reminder',{status:400});
 const {data:employee,error:employeeError}=await client.from('employees').select('id').eq('user_id',user.id).eq('organisation_id',profile.organisation_id).maybeSingle();
 if(employeeError)return new Response('Unable to load your calendar',{status:500});
 if(!employee)return new Response('No employee profile is linked to this account',{status:404});
 const start=new Date(),end=new Date(start);end.setUTCDate(end.getUTCDate()+89);
 const {data,error}=await client.from('shifts').select('id,employee_id,shift_date,starts,ends,location,break_minutes').eq('organisation_id',profile.organisation_id).eq('employee_id',employee.id).eq('publication_status','published').gte('shift_date',start.toISOString().slice(0,10)).lte('shift_date',end.toISOString().slice(0,10)).order('shift_date');
 if(error)return new Response('Unable to load your calendar',{status:500});
 const own=(data||[]).map(e=>({...e,event_type:'shift',event_date:e.shift_date,full_name:profile.full_name}));
 return new Response(shiftCalendar(own,{organisation:profile.organisations?.name||'SwiftHR',reminder}),{headers:{'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':'attachment; filename="swifthr-my-shifts.ics"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
