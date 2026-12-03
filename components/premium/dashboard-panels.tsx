'use client';
import {useId,useState,type ReactNode} from 'react';
import {ArrowDown,ArrowUp,Minus,CalendarDays,Clock3,PoundSterling,BarChart3} from 'lucide-react';
import {metricChange} from '@/lib/dashboard-metrics.mjs';

export function ChangeIndicator({current,previous,mode='percent',lowerIsBetter=false}:{current:number|null;previous:number|null;mode?:'percent'|'count'|'points';lowerIsBetter?:boolean}) {
  const change=metricChange(current,previous,mode);
  if(!change)return <span className="metric-no-baseline">No prior baseline</span>;
  const positive=change.value>0,negative=change.value<0,Icon=positive?ArrowUp:negative?ArrowDown:Minus;
  return <span className={'metric-change '+(change.value===0?'change-neutral':(lowerIsBetter?negative:positive)?'change-good':'change-caution')}><Icon size={13}/>{positive?'+':''}{Number(change.value.toFixed(1))}{change.suffix}</span>;
}

export function RecentRequests({absences,documents}:{absences:ReactNode;documents:ReactNode}) {
  const [active,setActive]=useState(0),id=useId(),labels=['Absences','Documents'];
  return <section className="panel chart-card recent-requests"><div className="card-heading"><h2>Recent requests</h2><a href={active?'/portal/documents':'/portal/absences'} className="text-action">View all ↗</a></div><div role="tablist" aria-label="Recent requests" className="dashboard-tabs">{labels.map((label,i)=><button key={label} type="button" role="tab" id={id+'-tab-'+i} aria-controls={id+'-panel-'+i} aria-selected={active===i} tabIndex={active===i?0:-1} onClick={()=>setActive(i)} onKeyDown={e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?1:1-active;setActive(next);document.getElementById(id+'-tab-'+next)?.focus();}}}>{label}</button>)}</div>{[absences,documents].map((panel,i)=><div key={i} role="tabpanel" id={id+'-panel-'+i} aria-labelledby={id+'-tab-'+i} hidden={active!==i}>{panel}</div>)}</section>;
}

type Measures={rate:number|null;away:number|null;payroll:number|null;covered:number;unconfigured:number};
export type InsightPeriod={months:number;label:string;from:string;to:string;current:Measures;previous:Measures};
export function DashboardInsights({periods,showPayroll}:{periods:InsightPeriod[];showPayroll:boolean}) {
  const [months,setMonths]=useState(3),period=periods.find(p=>p.months===months)!;
  const money=(value:number)=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0}).format(value);
  const rows=[{label:'Absence rate',value:period.current.rate,previous:period.previous.rate,display:period.current.rate===null?'Needs policy':period.current.rate.toFixed(1)+'%',mode:'points' as const,icon:<CalendarDays/>,href:'/portal/analytics'},
    {label:'Sick / other time away',value:period.current.away,previous:period.previous.away,display:period.current.away===null?'Needs policy':period.current.away.toFixed(1)+' h',mode:'percent' as const,icon:<Clock3/>,href:'/portal/analytics'},
    ...(showPayroll?[{label:'Reviewed payroll cost',value:period.current.payroll,previous:period.previous.payroll,display:period.current.payroll===null?'Not recorded':money(period.current.payroll),mode:'percent' as const,icon:<PoundSterling/>,href:'/portal/finance'}]:[])];
  return <section className="panel chart-card dashboard-insights"><div className="card-heading"><h2><BarChart3 size={19}/>Insights</h2><label className="sr-only" htmlFor="insight-period">Insights period</label><select id="insight-period" aria-label="Insights period" value={months} onChange={e=>setMonths(Number(e.target.value))}>{periods.map(p=><option key={p.months} value={p.months}>Last {p.months} {p.months===1?'month':'months'}</option>)}</select></div><p className="insight-period">{period.label} · complete months</p><div aria-live="polite">{rows.map(row=><a href={row.href} className="insight-row" key={row.label}><span className="insight-icon">{row.icon}</span><span className="insight-label">{row.label}</span><strong>{row.display}</strong><ChangeIndicator current={row.value} previous={row.previous} mode={row.mode} lowerIsBetter/></a>)}</div></section>;
}
