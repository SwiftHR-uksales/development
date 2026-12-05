// Local least-squares trend on contiguous complete months; not an LLM or a guarantee.
export function forecastMonths(totals,today=new Date().toISOString().slice(0,10)){
 const current=today.slice(0,7),keys=Object.keys(totals).filter(k=>/^\d{4}-\d{2}$/.test(k)&&k<current).sort().slice(-6);
 if(keys.length<3)return null;
 const serial=k=>Number(k.slice(0,4))*12+Number(k.slice(5))-1;
 if(keys.some((k,i)=>i&&serial(k)!==serial(keys[i-1])+1))return null;
 const y=keys.map(k=>Number(totals[k]));if(y.some(v=>!Number.isFinite(v)||v<0))return null;
 const n=y.length,xm=(n-1)/2,ym=y.reduce((a,b)=>a+b,0)/n,slope=y.reduce((a,v,i)=>a+(i-xm)*(v-ym),0)/y.reduce((a,_,i)=>a+(i-xm)**2,0),intercept=ym-slope*xm,estimate=Math.max(0,intercept+slope*n),error=y.reduce((a,v,i)=>a+Math.abs(v-(intercept+slope*i)),0)/n;
 const next=serial(keys.at(-1))+1,label=Math.floor(next/12)+'-'+String(next%12+1).padStart(2,'0');return {label,estimate,meanAbsoluteError:error,months:n};
}
