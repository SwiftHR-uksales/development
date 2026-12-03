const minutes=t=>{const [h,m]=t.split(':').map(Number);return h*60+m;};
const addDay=d=>{const date=new Date(d+'T12:00Z');date.setUTCDate(date.getUTCDate()+1);return date.toISOString().slice(0,10);};
export function calendarSegments(events){return events.flatMap(e=>{
 if(e.event_type!=='shift')return [{...e,display_date:e.event_date}];
 const start=minutes(e.starts),end=minutes(e.ends);
 if(end>start)return [{...e,display_date:e.event_date,startMinute:start,endMinute:end}];
 return [{...e,display_date:e.event_date,startMinute:start,endMinute:1440},...(end>0?[{...e,display_date:addDay(e.event_date),startMinute:0,endMinute:end,continuation:true}]:[])];
});}
export function layoutShifts(events){
 const sorted=[...events].sort((a,b)=>a.startMinute-b.startMinute||b.endMinute-a.endMinute||a.id.localeCompare(b.id));
 let group=[],until=-1;const result=[];
 const flush=()=>{if(!group.length)return;const lanes=[];const placed=group.map(e=>{let lane=lanes.findIndex(end=>end<=e.startMinute);if(lane<0)lane=lanes.length;lanes[lane]=e.endMinute;return {...e,lane};});result.push(...placed.map(e=>({...e,columns:lanes.length})));group=[];};
 for(const e of sorted){if(e.startMinute>=until){flush();until=-1;}group.push(e);until=Math.max(until,e.endMinute);}flush();return result;
}
