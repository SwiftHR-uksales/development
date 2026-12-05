// Shift inputs use minute precision. Keep rounding of displayed hours out of pay calculations.
export function scheduledPayCents(hours,rate){const minutes=Math.round(Number(hours)*60),pence=Math.round(Number(rate)*100);if(!Number.isFinite(minutes)||minutes<0||!Number.isFinite(pence)||pence<0)throw new Error('Use a valid approved duration and hourly rate');return Math.round(minutes*pence/60);}
// Published snapshots store normal hours and overtime separately; display their sum once.
export function approvedWorkSummary(entries){
 const approved=entries.filter(r=>r.approved),normalMinutes=approved.reduce((n,r)=>n+Math.round(Number(r.approved_hours)*60),0),overtimeMinutes=approved.reduce((n,r)=>n+Math.round(Number(r.overtime_hours||0)*60),0),groups=new Map();
 for(const row of approved){const minutes=Math.round(Number(row.overtime_hours||0)*60);if(!minutes)continue;const rate=row.overtime_hourly_pay==null?null:Number(row.overtime_hourly_pay);groups.set(rate,(groups.get(rate)||0)+minutes);}
 return {normal_hours:normalMinutes/60,approved_hours:(normalMinutes+overtimeMinutes)/60,overtime_hours:overtimeMinutes/60,overtime_rates:[...groups].map(([rate,minutes])=>({rate,hours:minutes/60}))};
}
