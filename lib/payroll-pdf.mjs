import {PDFDocument} from 'pdf-lib';
export const normaliseName=text=>text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
export function matchEmployee(text,employees) {
 const haystack=' '+normaliseName(text)+' ';
 const matches=employees.filter(e=>{const name=normaliseName(e.full_name);return name.length>=3&&haystack.includes(' '+name+' ')});
 return {employee_id:matches.length===1?matches[0].id:null,match_note:matches.length===1?'Name matched — confirm before publishing':matches.length>1?'Multiple names or duplicate employee names — automatically excluded; select to include':'No unique name match — automatically excluded; select to include'};
}
export async function inspectPayslip(bytes,employees) {
 const pdf=await PDFDocument.load(bytes);if(pdf.isEncrypted)throw new Error('Password-protected PDFs are not supported');
 const pageCount=pdf.getPageCount();if(pageCount<1||pageCount>200)throw new Error('Choose a PDF with 1–200 pages');
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const task=getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:true});
 const document=await task.promise;const pages=[];
 try {for(let i=1;i<=pageCount;i++){const page=await document.getPage(i);const content=await page.getTextContent();const text=content.items.map(item=>'str' in item?item.str:'').join(' ');const match=matchEmployee(text,employees);pages.push({page_number:i,...match,excluded:!match.employee_id,excerpt:text.slice(0,500)});page.cleanup();}}
 finally{await task.destroy();}
 return {pageCount,pages};
}
export async function splitPayslip(bytes,indices) {
 const source=await PDFDocument.load(bytes);const output=await PDFDocument.create();
 for(const page of await output.copyPages(source,indices))output.addPage(page);
 return output.save();
}
