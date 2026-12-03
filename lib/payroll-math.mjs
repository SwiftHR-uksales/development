// Shift inputs use minute precision. Keep rounding of displayed hours out of pay calculations.
export function scheduledPayCents(hours,rate){const minutes=Math.round(Number(hours)*60),pence=Math.round(Number(rate)*100);if(!Number.isFinite(minutes)||minutes<0||!Number.isFinite(pence)||pence<0)throw new Error('Use a valid approved duration and hourly rate');return Math.round(minutes*pence/60);}
