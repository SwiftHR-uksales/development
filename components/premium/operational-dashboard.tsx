import {formatDate} from '@/lib/date-format.mjs';
import Link from 'next/link';
import {Users,CalendarDays,Clock3,ClipboardCheck,ShieldCheck,FileClock,UserPlus,ArrowUpRight,CloudUpload,CalendarPlus,PoundSterling,Check,X} from 'lucide-react';
import {session} from '@/lib/auth';
import {AnnouncementFeed} from '@/components/team-sections';
import {decideHoliday,decideAbsence} from '@/lib/actions';
import {addDays,weekStart,netMinutes,peopleSeries} from '@/lib/reporting.mjs';
import {insightRanges} from '@/lib/dashboard-metrics.mjs';
import {collectRows} from '@/lib/pagination.mjs';
import {Avatar} from '@/components/avatar';
import {KpiCard,ChartCard,EmptyState,StatusBadge} from './ui';
import {CompositionDonut} from './charts';
import {ScheduledHoursPlot,EmployerCostPlot} from './workspace-plots';
import {ChangeIndicator,RecentRequests,DashboardInsights,type InsightPeriod} from './dashboard-panels';

const dateLabel=(date:string)=>formatDate(date);
type Rate={available_hours:number;sickness_hours:number;other_hours:number;covered_employees:number;unconfigured_employees:number};

export async function OperationalDashboard(){
 const {client,profile}=await session(),admin=profile.role==='org_admin',operations=['org_admin','store_manager'].includes(profile.role);
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London'}).format(new Date()),week=weekStart(today),end=addDays(week,6),from=addDays(week,-357),month=today.slice(0,7)+'-01';
 // Every read uses the authenticated RLS session. Aggregate RPCs expose no private reasons or policies.
 const results=await Promise.all([
  collectRows((lo,hi)=>client.rpc('team_directory').order('id').range(lo,hi)),
  collectRows((lo,hi)=>client.from('shifts').select('*',{count:'exact'}).gte('shift_date',from).lte('shift_date',end).order('id').range(lo,hi)),
  collectRows((lo,hi)=>client.from('time_entries').select('*',{count:'exact'}).gte('work_date',from).lte('work_date',end).order('id').range(lo,hi)),
  collectRows((lo,hi)=>client.from('holidays').select('id,employee_id,start_date,end_date,status,created_at',{count:'exact'}).or('end_date.gte.'+from+',status.eq.pending').order('id').range(lo,hi)),
  collectRows((lo,hi)=>client.from('absences').select('id,employee_id,start_date,end_date,status,category,created_at',{count:'exact'}).or('end_date.gte.'+from+',status.eq.pending').order('id').range(lo,hi)),
  operations?collectRows((lo,hi)=>client.from('compliance').select('id,title,employee_id,expires_on',{count:'exact'}).order('id').range(lo,hi)):Promise.resolve({data:[],error:null}),
  operations?collectRows((lo,hi)=>client.from('supplier_contracts').select('id,title,supplier_name,renewal_due_on,next_renewal_on,status',{count:'exact'}).eq('status','confirmed').order('renewal_due_on').order('id').range(lo,hi)):Promise.resolve({data:[],error:null}),
  client.rpc('team_calendar',{p_start:week,p_end:end}),
  client.from('documents').select('id',{head:true,count:'exact'}),
  admin?collectRows((lo,hi)=>client.from('payroll_records').select('id,paid_on,gross_pay,net_pay,employer_ni,employer_pension,currency',{count:'exact'}).order('id').range(lo,hi)):Promise.resolve({data:[],error:null}),
  client.from('employees').select('id').eq('user_id',profile.id).maybeSingle(),
  client.from('documents').select('id,title,kind,created_at').order('created_at',{ascending:false}).limit(5),
  client.from('documents').select('id',{head:true,count:'exact'}).gte('created_at',month).lt('created_at',addDays(today,1)),
  admin?client.from('employees').select('id',{head:true,count:'exact'}).gte('created_at',month).lt('created_at',addDays(today,1)):Promise.resolve({count:null,error:null}),
  operations?Promise.all([1,3,6].map(async months=>{
   const range=insightRanges(today,months),rates=await Promise.all([
    client.rpc('absence_rate_metrics',{p_from:range.from,p_to:range.to}),
    client.rpc('absence_rate_metrics',{p_from:range.previousFrom,p_to:range.previousTo})
   ]);if(rates.some(r=>r.error))throw new Error('Unable to load absence insights');
   return {months,range,rates:rates.map(r=>r.data?.[0] as Rate|undefined)};
  })):Promise.resolve([])
 ]);
 const [directory,shiftResult,actualResult,holidayResult,absenceResult,complianceResult,contractsResult,calendarResult,files,payroll,own,recentFiles,newFiles,newPeople,insightData]=results;
 if(results.slice(0,14).some(r=>'error' in r&&r.error))throw new Error('Unable to load your dashboard');
 const people=(directory.data||[]) as {id:string;full_name:string;department:string}[],shifts=shiftResult.data||[],actuals=actualResult.data||[],holidays=holidayResult.data||[],absences=absenceResult.data||[],compliance=complianceResult.data||[],contracts=contractsResult.data||[];
 const calendar=(calendarResult.data||[]) as {id:string;employee_id:string;full_name:string;event_date:string;event_type:string;starts:string|null;ends:string|null}[];
 const weekShifts=shifts.filter(r=>r.shift_date>=week),weekActuals=actuals.filter(r=>r.work_date>=week),pending=[...holidays,...absences].filter(r=>r.status==='pending'),drafts=weekActuals.filter(r=>!r.approved);
 const awayOn=(day:string)=>new Set([...holidays,...absences].filter(r=>r.status==='approved'&&r.start_date<=day&&r.end_date>=day).map(r=>r.employee_id)).size;
 const dueCompliance=compliance.filter(r=>r.expires_on<=addDays(today,30)),dueContracts=contracts.filter(r=>r.renewal_due_on&&r.renewal_due_on<=addDays(today,30));
 const hours=(rows:typeof shifts)=>rows.reduce((n,r)=>n+netMinutes(r)/60,0),scheduled=hours(weekShifts),previousScheduled=hours(shifts.filter(r=>r.shift_date>=addDays(week,-7)&&r.shift_date<week));
 const departments=new Map<string,number>();for(const person of people){const label=person.department||'Unassigned';departments.set(label,(departments.get(label)||0)+1);}
 const colours=['#10b981','#8ec8da','#9b8dc5','#e4b871','#a4b4c8'],composition=[...departments].map(([label,value],i)=>({label,value,colour:colours[i%colours.length]}));
 const metrics=operations?[
  {label:'Employees',value:people.length,detail:admin?'Accounts added this month':'Active team members',change:admin?<ChangeIndicator current={newPeople.count||0} previous={0} mode="count"/>:undefined,icon:<Users/>,href:admin?'/portal/employees':'/portal/weekly-rota',tone:'green'},
  {label:'On leave',value:awayOn(today),detail:'vs same day last week',change:<ChangeIndicator current={awayOn(today)} previous={awayOn(addDays(today,-7))} mode="count" lowerIsBetter/>,icon:<CalendarDays/>,href:'/portal/absences',tone:'red'},
  {label:'Scheduled hours',value:<>{scheduled.toFixed(1)}<small> hrs</small></>,detail:'vs last week · includes drafts',change:<ChangeIndicator current={scheduled} previous={previousScheduled}/>,icon:<Clock3/>,href:'/portal/weekly-rota',tone:'blue'},
  {label:'Documents',value:files.count||0,detail:'Files added this month',change:<ChangeIndicator current={newFiles.count||0} previous={0} mode="count"/>,icon:<FileClock/>,href:'/portal/documents',tone:'purple'},
  {label:'Compliance',value:compliance.length?Math.round(compliance.filter(r=>r.expires_on>=today).length/compliance.length*100)+'%':'—',detail:compliance.length?'Unexpired / total records':'No records yet',change:compliance.length?<span className={'metric-change '+(compliance.every(r=>r.expires_on>=today)?'change-good':'change-caution')}>{compliance.every(r=>r.expires_on>=today)?<Check size={14}/>:<ShieldCheck size={14}/>}</span>:undefined,icon:<ShieldCheck/>,href:'/portal/compliance',tone:'green'}
 ]:[
  {label:'Your scheduled hours',value:scheduled.toFixed(1)+' h',detail:'vs last week',change:<ChangeIndicator current={scheduled} previous={previousScheduled}/>,icon:<Clock3/>,href:'/portal/weekly-rota',tone:'blue'},
  {label:'Your pending holidays',value:holidays.filter(r=>r.status==='pending').length,detail:'Waiting for review',icon:<CalendarDays/>,href:'/portal/absences',tone:'red'},
  {label:'Documents',value:files.count||0,detail:'Your authorised files',icon:<FileClock/>,href:'/portal/documents',tone:'purple'},
  {label:'My record',value:'View record',detail:'Your employment information',icon:<ClipboardCheck/>,href:'/portal/my-record',tone:'green'}
 ];
 const payrollCost=(start:string,to:string)=>{const rows=(payroll.data||[]).filter(r=>r.currency==='GBP'&&r.paid_on>=start&&r.paid_on<=to);return rows.length?rows.reduce((n,r)=>n+Math.round(Number(r.gross_pay)*100)+Math.round(Number(r.employer_ni)*100)+Math.round(Number(r.employer_pension)*100),0)/100:null;};
 const insights:InsightPeriod[]=insightData.map(({months,range,rates})=>{
  const measures=(r:Rate|undefined,start:string,to:string)=>{const covered=Number(r?.covered_employees||0),away=covered?Number(r?.sickness_hours||0)+Number(r?.other_hours||0):null;return {rate:r&&Number(r.available_hours)>0&&away!==null?away/Number(r.available_hours)*100:null,away,covered,unconfigured:Number(r?.unconfigured_employees||0),payroll:admin?payrollCost(start,to):null};};
  return {months,label:dateLabel(range.from)+' – '+dateLabel(range.to),...range,current:measures(rates[0],range.from,range.to),previous:measures(rates[1],range.previousFrom,range.previousTo)};
 });
 const recent=[...holidays.map(r=>({...r,category:'holiday'})),...absences].sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,5);
 const requests=<>{recent.length?<ul className="request-list">{recent.map(r=>{const name=people.find(p=>p.id===r.employee_id)?.full_name||'Employee';return <li key={r.category+r.id}><Link href="/portal/absences" className="request-person"><Avatar name={name}/><span><strong>{name}</strong><small>{r.category==='sick'?'Sickness':r.category==='holiday'?'Holiday':'Other absence'} · {dateLabel(r.start_date)}{r.start_date!==r.end_date?' – '+dateLabel(r.end_date):''}</small></span></Link><StatusBadge tone={r.status==='pending'?'amber':r.status==='approved'?'green':r.status==='rejected'?'red':'neutral'}>{r.status}</StatusBadge>{operations&&r.status==='pending'&&(admin||r.employee_id!==own.data?.id)&&<div className="request-decisions">{(['approved','rejected'] as const).map(status=><form key={status} action={r.category==='holiday'?decideHoliday:decideAbsence}><input type="hidden" name="id" value={r.id}/><input type="hidden" name="status" value={status}/><button type="submit" className={'request-decision '+(status==='approved'?'approve':'reject')} aria-label={(status==='approved'?'Approve':'Reject')+' '+name+' '+(r.category==='holiday'?'holiday':'absence')}>{status==='approved'?<Check size={17}/>:<X size={17}/>}</button></form>)}</div>}{!admin&&operations&&r.status==='pending'&&r.employee_id===own.data?.id&&<span className="muted text-xs">Org Admin review</span>}</li>})}</ul>:<EmptyState title="No recent requests" description="Time-away requests and their decisions will appear here."/>}</>;
 const documents=recentFiles.data?.length?<ul className="request-list">{recentFiles.data.map(r=><li key={r.id}><Link href={'/portal/documents/'+r.id} className="request-person"><span className="request-file-icon"><FileClock size={20}/></span><span><strong>{r.title}</strong><small>{r.kind==='payslip'?'Private payslip':r.kind==='company'?'Company document':'Employee document'} · {dateLabel(r.created_at.slice(0,10))}</small></span><ArrowUpRight size={15}/></Link></li>)}</ul>:<EmptyState title="No recent documents" description="Files available to your role will appear here."/>;
 const actions=[...(admin?[{label:'Add employee',href:'/portal/employees?create=1',icon:<UserPlus/>,tone:'green'}]:[]),{label:operations?'Upload document':'Open documents',href:'/portal/documents',icon:<CloudUpload/>,tone:'blue'},...(operations?[{label:'Create rota',href:'/portal/weekly-rota?create=1',icon:<CalendarPlus/>,tone:'purple'}]:[]),{label:'Request absence',href:'/portal/absences#request',icon:<CalendarDays/>,tone:'amber'},...(admin?[{label:'Log timesheet',href:'/portal/timesheets',icon:<Clock3/>,tone:'purple'}]:[]),...(admin?[{label:'Payroll finance',href:'/portal/finance',icon:<PoundSterling/>,tone:'green'}]:[])];
 const hour=Number(new Intl.DateTimeFormat('en-GB',{hour:'numeric',hourCycle:'h23',timeZone:'Europe/London'}).format(new Date()));
 return <div className="operational-dashboard">
  <section className="workspace-welcome"><div><p className="page-eyebrow">Overview</p><h1 className="welcome-greeting">Good {hour<12?'morning':hour<18?'afternoon':'evening'}, {profile.full_name} <span aria-hidden="true">👋</span></h1><p>Here’s what’s happening at {profile.organisations?.name} today.</p></div><svg viewBox="0 0 280 150" role="img" aria-label="Retail storefront illustration"><path d="M0 145Q60 30 145 100T280 120V150H0" fill="#e1f0fc"/><circle cx="50" cy="66" r="30" fill="#a6cf76"/><path d="M50 65v80" stroke="#51725d" strokeWidth="5"/><rect x="104" y="48" width="150" height="99" rx="4" fill="#b8d4e6"/><rect x="96" y="35" width="167" height="30" rx="4" fill="#163654"/><path d="M100 68h160l10 24H91z" fill="#ffd588"/><path d="M115 68h15l-7 24h-17zm35 0h15l-3 24h-17zm35 0h15l5 24h-17zm35 0h15l10 24h-17z" fill="#f3af4e"/><rect x="118" y="100" width="53" height="36" fill="#edf8ff"/><rect x="183" y="98" width="48" height="49" fill="#f6fbff"/><path d="M207 98v49M118 118h53" stroke="#50788c" strokeWidth="3"/></svg></section>
  <div className="kpi-grid overview-tiles">{metrics.map(m=><KpiCard key={m.label} {...m}/>)}</div>
  {operations&&<div className="dashboard-grid reference-summary-grid"><div className="span-4"><ChartCard title="Team overview" description="Active team members by department"><CompositionDonut items={composition}/></ChartCard></div><div className="span-8"><ScheduledHoursPlot weekly={peopleSeries({shifts,actuals,holidays,absences,from,to:end,group:'week'})} monthly={peopleSeries({shifts,actuals,holidays,absences,from,to:end,group:'month'})}/></div></div>}
  {admin&&<EmployerCostPlot records={payroll.data||[]} today={today}/>}
  <div className="dashboard-grid"><div className="span-8"><ChartCard title="This week’s rota" description={dateLabel(week)+' – '+dateLabel(end)} action={<Link className="text-action" href="/portal/weekly-rota">Open rota<ArrowUpRight size={13}/></Link>}><div className="mini-rota">{Array.from({length:7},(_,i)=>{const day=addDays(week,i),items=calendar.filter(r=>r.event_date===day&&r.event_type==='shift');return <div key={day}><h3>{new Date(day+'T12:00Z').toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'})}<strong>{Number(day.slice(-2))}</strong></h3><small>{new Set(items.map(r=>r.employee_id)).size} staff</small>{items.slice(0,3).map(r=><p key={r.id}><strong>{r.full_name}</strong><br/>{r.starts?.slice(0,5)}–{r.ends?.slice(0,5)}</p>)}{items.length>3&&<small>+{items.length-3} more</small>}{!items.length&&<small>No shifts</small>}</div>})}</div></ChartCard></div><div className="span-4"><ChartCard title="Requires attention" description="Items awaiting review"><ul className="compact-list">{pending.length>0&&<li><Link href="/portal/absences">Absence decisions<small>Holiday, sickness and other requests</small></Link><StatusBadge tone="amber">{pending.length}</StatusBadge></li>}{drafts.length>0&&operations&&<li><Link href="/portal/timesheets">Draft actual hours<small>Awaiting payroll approval</small></Link><StatusBadge tone="blue">{drafts.length}</StatusBadge></li>}{dueCompliance.length>0&&<li><Link href="/portal/compliance">Compliance due<small>Expired or due within 30 days</small></Link><StatusBadge tone="purple">{dueCompliance.length}</StatusBadge></li>}{dueContracts.length>0&&<li><Link href="/portal/invoices">Supplier renewals<small>Upcoming reviewed deadlines</small></Link><StatusBadge tone="green">{dueContracts.length}</StatusBadge></li>}</ul>{!pending.length&&!drafts.length&&!dueCompliance.length&&!dueContracts.length&&<EmptyState title="You’re all caught up" description="No current items need your attention."/>}</ChartCard></div></div>
  <div className={'dashboard-bottom-grid'+(!operations?' employee-dashboard-bottom':'')}>
   <RecentRequests absences={requests} documents={documents}/>
   <ChartCard title="Quick actions"><nav className="dashboard-quick-actions" aria-label="Quick actions">{actions.map(a=><Link key={a.label} href={a.href} className={'quick-tile tone-'+a.tone}>{a.icon}<span>{a.label}</span></Link>)}</nav></ChartCard>
   {operations&&<DashboardInsights periods={insights} showPayroll={admin}/>}
  </div>
  {!operations&&<AnnouncementFeed client={client} showEmpty/>}
  {operations&&<div className="dashboard-grid"><div className="span-6"><ChartCard title="Upcoming supplier deadlines" description="Reviewed reminder dates"><ul className="compact-list">{dueContracts.slice(0,5).map(r=><li key={r.id}><Link href={'/portal/document-register/'+r.id}>{r.title}<small>{r.supplier_name}</small></Link><StatusBadge tone={r.renewal_due_on<today?'amber':'neutral'}>{formatDate(r.renewal_due_on)}</StatusBadge></li>)}</ul>{!dueContracts.length&&<EmptyState title="No upcoming deadlines" description="Confirmed supplier reminders will appear here."/>}</ChartCard></div><div className="span-6"><AnnouncementFeed client={client} showEmpty/></div></div>}
 </div>;
}
