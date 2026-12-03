const escapeText=value=>String(value||'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
const nextDate=value=>{const d=new Date(value+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);return d.toISOString().slice(0,10);};
const stamp=(day,time)=>day.replaceAll('-','')+'T'+time.slice(0,5).replace(':','')+'00';
// Fold at UTF-8 octet boundaries, never within a Unicode character (RFC 5545).
function fold(line){let result='',part='';for(const ch of line){if(Buffer.byteLength(part+ch,'utf8')>75){result+=part+'\r\n';part=' ';}part+=ch;}return result+part;}
export function shiftCalendar(events,{organisation='SwiftHR',reminder=30,now=new Date()}={}){
 if(![0,15,30,60].includes(reminder))throw new Error('Invalid reminder');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SwiftHR//Personal Shifts//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:'+escapeText(organisation+' - My shifts'),'X-WR-TIMEZONE:Europe/London','BEGIN:VTIMEZONE','TZID:Europe/London','BEGIN:DAYLIGHT','DTSTART:19700329T010000','TZOFFSETFROM:+0000','TZOFFSETTO:+0100','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU','END:DAYLIGHT','BEGIN:STANDARD','DTSTART:19701025T020000','TZOFFSETFROM:+0100','TZOFFSETTO:+0000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU','END:STANDARD','END:VTIMEZONE'];
 for(const e of events.filter(e=>e.event_type==='shift'&&e.starts&&e.ends)){
 const endDay=e.ends<=e.starts?nextDate(e.event_date):e.event_date;
 lines.push('BEGIN:VEVENT','UID:'+escapeText(e.id)+'@swifthr','DTSTAMP:'+now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z/,'Z'),'DTSTART;TZID=Europe/London:'+stamp(e.event_date,e.starts),'DTEND;TZID=Europe/London:'+stamp(endDay,e.ends),'SUMMARY:'+escapeText(organisation+' - Shift'),'DESCRIPTION:'+escapeText(`Scheduled shift for ${e.full_name}. ${e.break_minutes||0} minutes unpaid break. Imported snapshot; check SwiftHR for changes.`),'LOCATION:'+escapeText(e.location));
 if(reminder)lines.push('BEGIN:VALARM','TRIGGER:-PT'+reminder+'M','ACTION:DISPLAY','DESCRIPTION:Shift reminder');
 if(reminder)lines.push('END:VALARM');lines.push('END:VEVENT');
 }
 lines.push('END:VCALENDAR');return lines.map(fold).join('\r\n')+'\r\n';
}
