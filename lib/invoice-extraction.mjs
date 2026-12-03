import {parseDate} from './date-format.mjs';
const unique=values=>{const clean=[...new Set(values.filter(v=>v!==null&&v!==undefined&&v!==''))];return clean.length===1?clean[0]:null;};
function invoiceDate(value){const raw=String(value||'').trim();const numeric=raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);if(numeric)return parseDate(`${numeric[1].padStart(2,'0')}-${numeric[2].padStart(2,'0')}-${numeric[3]}`)||null;const written=raw.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)[,\s]+(\d{4})$/i);if(written){const month=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(written[2].slice(0,3).toLowerCase())+1;return month?parseDate(`${written[3]}-${String(month).padStart(2,'0')}-${written[1].padStart(2,'0')}`)||null:null;}return parseDate(raw)||null;}
export function parseInvoiceFields(text){
 const lines=String(text).replace(/\u00a0/g,' ').split(/\r?\n/).map(l=>l.replace(/[ \t]+/g,' ').trim()).filter(Boolean);
 const matches=(labels,valuePattern='(.+)')=>lines.flatMap((line,i)=>{if(new RegExp('^(?:'+labels+')\\s*[:#=–-]?\\s*$','i').test(line))return lines[i+1]?[lines[i+1]]:[];const m=line.match(new RegExp('^(?:'+labels+')\\s*[:#=–-]?\\s*'+valuePattern+'$','i'));return m?[m[1].trim()]:[];});
 const amount=labels=>unique(matches(labels).flatMap(value=>{const m=value.match(/^(?:GBP|£)?\s*([\d,]+(?:\.\d{1,2})?)\s*(?:GBP)?$/i);return m?[Number(m[1].replaceAll(',',''))]:[]}));
 const id=unique(matches('(?:tax\\s+)?(?:invoice|credit note)\\s*(?:number|no\\.?|id|#|ref(?:erence)?)').filter(v=>/^[a-z0-9][a-z0-9/_. -]{0,99}$/i.test(v)));
 const explicitSupplier=unique(matches('supplier(?: name)?|vendor(?: name)?|from').filter(v=>/[a-z]/i.test(v)));
 const heading=lines.slice(0,Math.min(12,lines.findIndex(l=>/^(?:bill(?:ed)? to|ship to|customer|deliver(?:y)? to)\b/i.test(l))<0?12:lines.findIndex(l=>/^(?:bill(?:ed)? to|ship to|customer|deliver(?:y)? to)\b/i.test(l))));
 const candidates=heading.filter(l=>/^[a-z][a-z0-9 &'().,-]{2,100}$/i.test(l)&&!/(invoice|credit note|statement|receipt|date|account|vat|tax|telephone|phone|email|www\.|customer|payment|bank|address|page|order|subtotal|total)/i.test(l)&&!/^\d/.test(l));
 const supplier=explicitSupplier||candidates.find(l=>/\b(?:limited|ltd\.?|plc|wholesale|supplies|foods|services)\b/i.test(l))||candidates[0]||null;
 let net=amount('net(?: amount| total| value)?|total net|sub\\s?total|goods (?:value|total)|total (?:excl(?:uding)?\\.? VAT|before (?:VAT|tax))'),vat=amount('VAT(?: amount| paid| total)?(?:\\s*(?:at|@)?\\s*(?:0|5|20)(?:\\.0+)?\\s*%)?|total VAT|tax(?: amount| total)?'),total=amount('grand total|total(?: amount| due| incl(?:uding)?\\.? VAT)?|invoice total|amount (?:due|payable)|balance due');
 // Complete a missing amount only when the other two labelled values establish it.
 if(net!==null&&vat!==null&&total===null&&!matches('grand total|total(?: amount| due| incl(?:uding)?\\.? VAT)?|invoice total|amount (?:due|payable)|balance due').length)total=Math.round((net+vat)*100)/100;
 if(net!==null&&total!==null&&vat===null&&total>=net&&!matches('VAT(?: amount| paid| total)?(?:\\s*(?:at|@)?\\s*(?:0|5|20)(?:\\.0+)?\\s*%)?|total VAT|tax(?: amount| total)?').length)vat=Math.round((total-net)*100)/100;
 if(vat!==null&&total!==null&&net===null&&total>=vat)net=Math.round((total-vat)*100)/100;
 const dates=matches('invoice date|date issued|tax point(?: date)?|date').map(invoiceDate);
 const rates=lines.flatMap(l=>{const m=l.match(/^VAT(?: rate)?\s*(?:at|@|:|=)?\s*(0|5|20)(?:\.0+)?\s*%(?:\s+.*)?$/i);return m?[Number(m[1])]:[];});
 return {invoice_number:id,supplier_name:supplier,invoice_date:dates.length&&dates.every(Boolean)?unique(dates):null,net_amount:net,vat_amount:vat,total_amount:total,vat_rate:unique(rates),document_type:/\bcredit note\b/i.test(text)?'credit_note':'invoice'};
}
