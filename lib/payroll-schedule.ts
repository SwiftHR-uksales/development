import {scheduledPayCents,approvedWorkSummary,automaticPayrollWeeks} from './payroll-math.mjs';
import {session} from './auth';
import {collectRows} from './pagination.mjs';
import {rotaWeekStart} from './date-format.mjs';
import {addDays} from './reporting.mjs';
import {z} from 'zod';
export type AwayDay={date:string;kind:string;source_id:string;hours:number|null;conflict:boolean;pay_mode:string;amount:number;reviewed:boolean;locked_hours?:boolean};
export async function payrollSchedule(query:Record<string,string|undefined>){
 const c=await session();if(c.profile.role!=='org_admin')throw new Error('Permission denied');
 const startDay=z.coerce.number().int().min(0).max(6).parse(query.start_day??c.profile.organisations?.rota_start_day??0),from=rotaWeekStart(z.iso.date().parse(query.week||new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London'}).format(new Date())),startDay),to=addDays(from,6);
 const [people,days,holidays,absences,policies,payments]=await Promise.all([
  collectRows((lo,hi)=>c.client.from('employees').select('id,full_name,contracted_weekly_hours,hourly_pay,overtime_hourly_pay',{count:'exact'}).order('id').range(lo,hi)),
  collectRows((lo,hi)=>c.client.from('payroll_schedule_days').select('*',{count:'exact'}).gte('work_date',addDays(from,-6)).lte('work_date',addDays(to,6)).order('id').range(lo,hi)),
  collectRows((lo,hi)=>c.client.from('holidays').select('id,employee_id,start_date,end_date,status,requested_hours,requested_hours_by_date',{count:'exact'}).eq('status','approved').lte('start_date',to).gte('end_date',from).order('id').range(lo,hi)),
  collectRows((lo,hi)=>c.client.from('absences').select('id,employee_id,start_date,end_date,status,category,requested_hours,requested_hours_by_date',{count:'exact'}).eq('status','approved').lte('start_date',to).gte('end_date',from).order('id').range(lo,hi)),
  collectRows((lo,hi)=>c.client.from('leave_policies').select('id,employee_id,leave_year,work_pattern',{count:'exact'}).order('id').range(lo,hi)),
  collectRows((lo,hi)=>c.client.from('payroll_time_away_days').select('*',{count:'exact'}).gte('work_date',addDays(from,-6)).lte('work_date',addDays(to,6)).order('id').range(lo,hi))
 ]);
 if([people,days,holidays,absences,policies,payments].some(r=>r.error))throw new Error('Unable to load payroll hours and time away');
 const allocated=automaticPayrollWeeks(days.data||[],payments.data||[]);
 const rows=(people.data||[]).filter(p=>!query.employee||p.id===query.employee).map(p=>{
  const entries:NonNullable<typeof days.data>=allocated.filter(r=>r.employee_id===p.id&&r.work_date>=from&&r.work_date<=to),away:AwayDay[]=[];
  for(let date=from;date<=to;date=addDays(date,1)){
   const sources=[...(holidays.data||[]).map(r=>({...r,category:'holiday'})),...(absences.data||[])].filter(r=>r.employee_id===p.id&&r.start_date<=date&&r.end_date>=date&&(!r.requested_hours_by_date||Number(r.requested_hours_by_date[date]||0)>0));
   if(!sources.length)continue;
   const source=sources[0],review=(payments.data||[]).find(r=>r.employee_id===p.id&&r.work_date===date&&r.source_id===source.id&&r.source_kind===source.category),policy=(policies.data||[]).find(r=>r.employee_id===p.id&&r.leave_year===Number(date.slice(0,4))),requested=source.requested_hours_by_date?Number(source.requested_hours_by_date[date]||0):null,hours=requested!==null?requested:review?Number(review.hours):policy?Number(policy.work_pattern[(new Date(date+'T12:00Z').getUTCDay()+6)%7]):null;
   away.push({date,kind:source.category,source_id:source.id,hours,conflict:sources.length>1,pay_mode:review?.pay_mode||'unreviewed',amount:review?Number(review.amount):0,reviewed:!!review,locked_hours:requested!==null});
  }
  const allocation={contract_pending:entries.some(r=>r.contract_pending),contract_hours:entries[0]?.contract_hours??null},approved=entries.filter(r=>r.approved),minutes=approved.reduce((n,r)=>n+Math.round(Number(r.approved_hours)*60),0),rates=[...new Set(approved.filter(r=>Number(r.approved_hours)>0).map(r=>r.hourly_pay==null?null:Number(r.hourly_pay)))];
  const unknown=away.some(r=>r.hours===null||r.conflict),awayHundredths=away.reduce((n,r)=>n+Math.round((r.hours||0)*100),0),pending=away.some(r=>r.conflict||!r.reviewed&&(r.hours===null||r.hours>0)),awayPay=away.reduce((n,r)=>n+Math.round(r.amount*100),0),overtimeHours=approvedWorkSummary(entries).overtime_hours,overtimePay=approved.reduce((n,r)=>n+scheduledPayCents(r.overtime_hours||0,r.overtime_hourly_pay||0),0),missingRate=rates.includes(null)||approved.some(r=>Number(r.overtime_hours)>0&&r.overtime_hourly_pay===null),shiftPay=approved.reduce((n,r)=>n+scheduledPayCents(r.approved_hours,r.hourly_pay||0),0),total=allocation.contract_pending&&approved.some(r=>Number(r.approved_hours)+Number(r.overtime_hours)>0)||missingRate||pending||!approved.length&&!away.length?null:(shiftPay+overtimePay+awayPay)/100;
  const categories=[...new Set(away.map(r=>r.kind))].map(kind=>({kind,hours:away.filter(r=>r.kind===kind).reduce((n,r)=>n+(r.hours||0),0)}));
  return {...p,contract_pending:allocation.contract_pending,contract_hours:allocation.contract_hours,...approvedWorkSummary(entries),overtime_pay:overtimePay/100,hourly_rate:rates.length===1?rates[0]:rates.length?'Varies':p.hourly_pay,total_pay:total,away_pay:awayPay/100,worked_days:approved.filter(r=>Number(r.approved_hours)+Number(r.overtime_hours||0)>0).map(r=>({date:r.work_date,hours:approvedWorkSummary([r]).approved_hours,overtime:Number(r.overtime_hours||0),rate:r.overtime_hourly_pay==null?null:Number(r.overtime_hourly_pay)})),away_days:away,away_categories:categories,away_pay_pending:pending,approved_entries:approved.length,published_entries:entries.length,all_approved:entries.length>0&&approved.length===entries.length,time_away:unknown?null:awayHundredths/100,total_hours:unknown?null:minutes/60+overtimeHours+awayHundredths/100};
 });return {...c,from,to,startDay,rows,days:(days.data||[]).filter(r=>r.work_date>=from&&r.work_date<=to)};
}
