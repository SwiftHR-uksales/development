// Shift inputs use minute precision. Keep rounding of displayed hours out of pay calculations.
export function scheduledPayCents(hours,rate){const minutes=Math.round(Number(hours)*60),pence=Math.round(Number(rate)*100);if(!Number.isFinite(minutes)||minutes<0||!Number.isFinite(pence)||pence<0)throw new Error('Use a valid approved duration and hourly rate');return Math.round(minutes*pence/60);}
// Published snapshots store normal hours and overtime separately; display their sum once.
export function approvedWorkSummary(entries){
 const approved=entries.filter(r=>r.approved),normalMinutes=approved.reduce((n,r)=>n+Math.round(Number(r.approved_hours)*60),0),overtimeMinutes=approved.reduce((n,r)=>n+Math.round(Number(r.overtime_hours||0)*60),0),groups=new Map();
 for(const row of approved){const minutes=Math.round(Number(row.overtime_hours||0)*60);if(!minutes)continue;const rate=row.overtime_hourly_pay==null?null:Number(row.overtime_hourly_pay);groups.set(rate,(groups.get(rate)||0)+minutes);}
 return {normal_hours:normalMinutes/60,approved_hours:(normalMinutes+overtimeMinutes)/60,overtime_hours:overtimeMinutes/60,overtime_rates:[...groups].map(([rate,minutes])=>({rate,hours:minutes/60}))};
}

// Overtime is a weekly classification of worked time, never extra hours added to it.
// Approved paid leave reduces the regular-hours capacity; its reviewed pay stays separate.
// Historical snapshots retain their captured contract and rates. Missing contracts need review.
export function automaticWeeklyOvertime(entries, paidLeaveHours=0){
 const captured=[...new Set(entries.map(r=>r.contract_hours).filter(v=>v!=null).map(Number))];
 const contract=captured.length===1&&entries.every(r=>r.contract_hours!=null)?captured[0]:null;
 const contractPending=contract===null||!Number.isFinite(contract)||contract<0;
 const paidMinutes=Math.max(0,Math.round(Number(paidLeaveHours)*60));
 let remaining=contractPending?Infinity:Math.max(0,Math.round(contract*60)-paidMinutes);
 const rows=entries.map((r,index)=>({r,index})).sort((a,b)=>String(a.r.work_date).localeCompare(String(b.r.work_date))||String(a.r.id||'').localeCompare(String(b.r.id||''))).map(({r,index})=>{
  const worked=Math.round((Number(r.approved_hours)+Number(r.overtime_hours||0))*60);
  const regular=r.approved?Math.min(remaining,worked):worked;
  if(r.approved)remaining-=regular;
  return {index,row:{...r,approved_hours:regular/60,overtime_hours:(worked-regular)/60,contract_pending:contractPending}};
 });
 return {contract_hours:contract,contract_pending:contractPending,rows:rows.sort((a,b)=>a.index-b.index).map(r=>r.row)};
}
export function automaticPayrollWeeks(entries,payments){
 const groups=new Map();
 for(const row of entries){const key=row.employee_id+':'+row.publication_week;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
 return [...groups.values()].flatMap(rows=>{const first=rows[0],end=new Date(first.publication_week+'T12:00Z');end.setUTCDate(end.getUTCDate()+6);const until=end.toISOString().slice(0,10);
  const paid=payments.filter(p=>p.employee_id===first.employee_id&&p.work_date>=first.publication_week&&p.work_date<=until&&p.pay_mode!=='unpaid').reduce((n,p)=>n+Number(p.hours),0);
  return automaticWeeklyOvertime(rows,paid).rows;
 });
}
