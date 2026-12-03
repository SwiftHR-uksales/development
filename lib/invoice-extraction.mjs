import {parseDate} from './date-format.mjs';
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const one=values=>{const distinct=[...new Set(values.filter(v=>v!==null&&v!==undefined&&v!==''))];return distinct.length===1?distinct[0]:null;};
const datePattern='(?:\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2}|\\d{1,2}[-/.]\\d{1,2}[-/.]\\d{2,4}|\\d{1,2}(?:st|nd|rd|th)?[ -]+[A-Za-z]{3,9}[ ,.-]+\\d{4}|[A-Za-z]{3,9}[ -]+\\d{1,2},? +\\d{4})';
function invoiceDate(raw){
 const numeric=raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/);
 if(numeric)return parseDate(`${numeric[1].padStart(2,'0')}-${numeric[2].padStart(2,'0')}-${numeric[3].length===2?'20'+numeric[3]:numeric[3]}`)||null;
 const written=raw.match(/^(\d{1,2})(?:st|nd|rd|th)?[ -]+([A-Za-z]+)[ ,.-]+(\d{4})$/i),us=raw.match(/^([A-Za-z]+)[ -]+(\d{1,2}),? +(\d{4})$/);
 if(written||us){const day=written?.[1]||us[2],monthName=written?.[2]||us[1],year=written?.[3]||us[3],month=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(monthName.slice(0,3).toLowerCase())+1;return month?parseDate(`${year}-${String(month).padStart(2,'0')}-${day.padStart(2,'0')}`)||null:null;}
 return parseDate(raw.replace(/[/.]/g,'-'))||null;
}
function number(raw){let v=raw.replace(/(?:GBP|EUR|USD|£|€|\$|\s)/gi,'').replace(/[()]/g,'');if(/,\d{2}$/.test(v)&&!(/\.\d{2}$/.test(v)))v=v.replaceAll('.','').replace(/,(?=\d{2}$)/,'.');v=v.replaceAll(',','');return /^\d+(?:\.\d{1,2})?$/.test(v)?Number(v):null;}
function amounts(text){return [...text.matchAll(/(?:GBP|EUR|USD|£|€|\$)?\s*(?:\d{1,3}(?:[ ,.]\d{3})+|\d+)(?:[.,]\d{1,2})?\s*(?:GBP|EUR|USD)?/gi)].filter(m=>!/^\s*%/.test(text.slice(m.index+m[0].length))).map(m=>number(m[0])).filter(n=>n!==null);}
const labels={
 net:/\b(?:net\s*(?:amount|total|value|payable)?|total\s*net|sub[ -]?total|goods\s*(?:value|total|amount)|total\s*(?:excl(?:uding)?\.?\s*(?:VAT|tax)|before\s*(?:VAT|tax))|taxable\s*(?:amount|value)|amount\s*(?:excl(?:uding)?\.?\s*VAT))\b/i,
 vat:/\b(?:total\s*(?:VAT|tax)|(?:VAT|tax)\s*(?:amount|paid|total|charged)|VAT(?:\s*(?:at|@|rate)?\s*(?:0|5|20)(?:\.0+)?\s*%)?)\b/i,
 total:/\b(?:grand\s*total|invoice\s*(?:total|amount)|total\s*(?:amount|due|payable|incl(?:uding)?\.?\s*(?:VAT|tax)|inc\.?\s*VAT)|amount\s*(?:due|payable)|balance\s*due|gross\s*(?:amount|total)|total\s*GBP|total)\b/i
};
export function analyseInvoice(text){
 const lines=String(text).normalize('NFKC').replace(/\u00a0/g,' ').split(/\r?\n/).map(l=>l.replace(/[\t ]+/g,' ').trim()).filter(Boolean);
 const candidates={net:[],vat:[],total:[]},evidence={},warnings=[],tableRates=[];
 for(let i=0;i<lines.length;i++)for(const kind of Object.keys(labels)){
  const line=lines[i],match=line.match(labels[kind]);if(!match)continue;
  if(kind==='vat'&&/\b(?:registration|reg\.?|number|no\.?|id)\b/i.test(line.slice(match.index+match[0].length)))continue;
  if(kind==='total'&&(labels.net.test(line)||/total\s*(?:VAT|tax)|VAT\s*total|tax\s*total/i.test(line)))continue;
  if(kind==='net'&&/\bunit\s|\bitem\s/i.test(line))continue;
  let tail=line.slice(match.index+match[0].length).replace(/^\s*[:=|–]\s*/,''),values=amounts(tail),source=line;if(/-\s*(?:£|GBP)?\s*\d/.test(tail)||/\([£\d]/.test(tail)){candidates[kind].push({value:null,score:5,source});continue;}
  if(Object.entries(labels).some(([k,re])=>k!==kind&&re.test(tail)))continue;
  if(!values.length&&i+1<lines.length&&/^(?:[£€$\d(]|GBP\b|EUR\b|USD\b)/i.test(lines[i+1])){values=amounts(lines[i+1]);source+=' / '+lines[i+1];}
  if(!values.length||kind==='vat'&&values.length>1)continue;
  const value=values.at(-1);let score=3;
  if(kind==='total'&&/grand|including|incl\.?|invoice total|amount payable/i.test(match[0]))score=5;
  if(kind==='total'&&/balance due/i.test(match[0]))score=2;
  if(kind==='net'&&/net amount|net total|total net|excl|before/i.test(match[0]))score=5;
  if(kind==='vat'&&/total|amount|paid|charged/i.test(match[0]))score=5;
  candidates[kind].push({value,score,source});
 }
 // A summary can print headings on one row and their values on the next.
 for(let i=0;i<lines.length-1;i++){
  const headers=[...lines[i].matchAll(/net(?: amount| total| value)?|sub[ -]?total|VAT(?: amount| total| paid)?|tax amount|gross(?: amount| total)?|grand total|total(?: incl(?:uding)? VAT)?/gi)];
  if(headers.length<2||headers.length>4)continue;
  const values=amounts(lines[i+1]);if(values.length!==headers.length)continue;
  headers.forEach((h,j)=>{const kind=/VAT|tax/i.test(h[0])?'vat':/net|sub/i.test(h[0])?'net':'total';candidates[kind].push({value:values[j],score:5,source:lines[i]+' / '+lines[i+1]});});
 }
 // Supplier tax summaries often list one row per VAT rate. Sum the labelled
 // columns rather than guessing that an arbitrary percentage is the invoice rate.
 for(let i=0;i<lines.length-1;i++){
  const header=lines[i],hasRate=/\b(?:VAT\s*rate|tax\s*rate|rate)\b/i.test(header);
  if(!hasRate||!/(?:net|taxable|goods)/i.test(header)||!/(?:VAT|tax)/i.test(header))continue;
  const columns=[...header.matchAll(/VAT\s*rate|tax\s*rate|rate|net(?: amount| value| total)?|taxable(?: amount| value)?|goods(?: amount| value)?|VAT(?: amount)?|tax(?: amount)?|gross(?: amount)?|total/gi)].map(m=>/rate/i.test(m[0])?'rate':/net|taxable|goods/i.test(m[0])?'net':/VAT|tax/i.test(m[0])?'vat':'total');
  if(!columns.includes('net')||!columns.includes('vat')||columns.filter(c=>c==='rate').length!==1)continue;
  const sums={net:0,vat:0,total:0};let count=0;
  for(let j=i+1;j<Math.min(lines.length,i+12);j++){
   const rate=lines[j].match(/^\s*(0|5|20)(?:\.0+)?\s*%/);if(!rate)break;
   const values=amounts(lines[j].slice(rate[0].length)),amountColumns=columns.filter(c=>c!=='rate');if(values.length!==amountColumns.length)break;
   const row=Object.fromEntries(amountColumns.map((c,k)=>[c,values[k]]));if(Math.abs(round(row.net*Number(rate[1])/100)-row.vat)>.03)break;
   amountColumns.forEach((c,k)=>sums[c]=round(sums[c]+values[k]));tableRates.push(Number(rate[1]));count++;
  }
  if(count)for(const kind of ['net','vat',...(columns.includes('total')?['total']:[])])candidates[kind].push({value:sums[kind],score:4,source:'Summed '+count+' VAT breakdown rows: '+header});
 }
 const choose=kind=>{const list=candidates[kind];if(!list.length)return null;const best=Math.max(...list.map(c=>c.score)),top=list.filter(c=>c.score===best),value=one(top.map(c=>c.value));if(value===null)warnings.push('Conflicting '+kind+' amounts: check the source totals.');else evidence[kind]=top.find(c=>c.value===value).source;return value;};
 let net=choose('net'),vat=choose('vat'),total=choose('total');
 if(net!==null&&vat!==null&&total===null&&!candidates.total.length){total=round(net+vat);evidence.total='Calculated from labelled net + VAT';}
 if(net!==null&&total!==null&&vat===null&&!candidates.vat.length&&total>=net){vat=round(total-net);evidence.vat='Calculated from labelled total − net';}
 if(vat!==null&&total!==null&&net===null&&!candidates.net.length&&total>=vat){net=round(total-vat);evidence.net='Calculated from labelled total − VAT';}
 if(net!==null&&vat!==null&&total!==null&&Math.abs(round(net+vat)-total)>.02)warnings.push('Net + VAT does not match the invoice total. Check discounts, deposits and other charges.');
 const ids=[],dates=[],explicitSupplier=[],rates=[...tableRates];
 for(let i=0;i<lines.length;i++){
  const line=lines[i],idMatch=line.match(/(?:tax\s+)?(?:invoice|credit\s*note)\s*(?:number|no\.?|id|#|ref(?:erence)?)\s*[:#=–-]?\s*/i);
  if(idMatch){const rest=line.slice(idMatch.index+idMatch[0].length)||lines[i+1]||'',v=rest.split(/\s+(?:invoice date|date|due|account|customer|order)\b|\s*\|/i)[0].trim();if(/^[a-z0-9][a-z0-9/_. -]{0,99}$/i.test(v)&&!invoiceDate(v))ids.push(v);}
  if(!idMatch){const compact=line.match(/^(?:tax\s+)?(?:invoice|credit note)\s*[:#]\s*([a-z0-9][a-z0-9/_.-]{1,99})$/i);if(compact)ids.push(compact[1]);}
  const dateLabel=line.match(/\b(invoice\s*date|date\s*(?:of\s*invoice|issued)|tax\s*point(?:\s*date)?|date)\s*[:=–-]?\s*/i);
  if(dateLabel&&!/\b(?:due|delivery|payment|order)\s+date\b/i.test(line.slice(0,dateLabel.index+dateLabel[0].length))){const raw=line.slice(dateLabel.index+dateLabel[0].length)||lines[i+1]||'',m=raw.match(new RegExp(datePattern,'i'));if(m)dates.push({value:invoiceDate(m[0]),score:/invoice|issued/i.test(dateLabel[1])?2:1});}
  const supplier=line.match(/^(?:supplier(?:\s*name)?|vendor(?:\s*name)?|sold by|issued by|from)\s*[:=–-]\s*(.*)$/i);if(supplier){const v=supplier[1]||lines[i+1];if(v&&/[a-z]/i.test(v))explicitSupplier.push(v);}
  if(/\bVAT\b/i.test(line)&&!/(?:reg|registration|number|no\.)/i.test(line))for(const m of line.matchAll(/\b(0|5|20)(?:\.0+)?\s*%/g))rates.push(Number(m[1]));
 }
 const customer=lines.findIndex(l=>/^(?:bill(?:ed)?\s*to|ship\s*to|customer|deliver(?:y)?\s*to|invoice\s*to)\b/i.test(l));
 const heading=lines.slice(0,customer<0?12:Math.min(customer,12)),supplierCandidates=heading.filter(l=>/^[a-z][a-z0-9 &'().,/-]{2,100}$/i.test(l)&&!/(invoice|credit note|statement|receipt|date|account|VAT|tax|telephone|phone|email|www\.|https|customer|payment|bank|address|page|order|subtotal|total|street|road|postcode)/i.test(l));
 const supplier=one(explicitSupplier)||supplierCandidates.find(l=>/\b(?:limited|ltd\.?|plc|wholesale|supplies|foods|services)\b/i.test(l))||supplierCandidates[0]||null;
 const dateScore=dates.length?Math.max(...dates.map(d=>d.score)):0,selectedDates=dates.filter(d=>d.score===dateScore),date=selectedDates.some(d=>!d.value)?null:one(selectedDates.map(d=>d.value));
 let rate=one(rates);if(!rates.length&&net!==null&&net>0&&vat!==null)rate=one([0,5,20].filter(r=>Math.abs(round(net*r/100)-vat)<=.02));
 if(new Set(rates).size>1)warnings.push('Mixed VAT rates detected; review the VAT total.');
 const fields={invoice_number:one(ids),supplier_name:supplier,invoice_date:date,net_amount:net,vat_amount:vat,total_amount:total,vat_rate:rate,document_type:/\bcredit note\b/i.test(text)?'credit_note':'invoice'};
 const missing=Object.entries(fields).filter(([k,v])=>v===null&&k!=='vat_rate').map(([k])=>k.replaceAll('_',' '));if(missing.length)warnings.push('Could not reliably identify: '+missing.join(', ')+'.');
 return {fields,evidence,warnings};
}
export function parseInvoiceFields(text){return analyseInvoice(text).fields;}
