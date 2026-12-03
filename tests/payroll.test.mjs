import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PDFDocument,StandardFonts} from 'pdf-lib';
import {normaliseName,matchEmployee,inspectPayslip,splitPayslip} from '../lib/payroll-pdf.mjs';
const employees=[{id:'a',full_name:'Alex Fictional'},{id:'b',full_name:'Jamie Example'}];
test('name matching rejects ambiguous, partial, duplicate and unmatched names',()=>{
 assert.equal(normaliseName('  Álex   Fictional '),'alex fictional');
 assert.equal(matchEmployee('Employee: ALEX FICTIONAL Salary',employees).employee_id,'a');
 assert.equal(matchEmployee('Alex Fictionally',employees).employee_id,null);
 assert.equal(matchEmployee('Alex Fictional and Jamie Example',employees).employee_id,null);
 assert.equal(matchEmployee('Alex Fictional',[...employees,{id:'c',full_name:'Alex Fictional'}]).employee_id,null);
 assert.equal(matchEmployee('Scanned payroll',employees).employee_id,null);
});
test('combined PDF names are extracted per page and only assigned pages are copied',async()=>{
 const pdf=await PDFDocument.create();const font=await pdf.embedFont(StandardFonts.Helvetica);
 for(const text of ['Alex Fictional — pay page 1','Jamie Example — pay page 2','Alex Fictional — additional page']){const page=pdf.addPage();page.drawText(text,{x:40,y:700,font,size:14});}
 const bytes=await pdf.save();const result=await inspectPayslip(bytes,employees);assert.equal(result.pageCount,3);assert.deepEqual(result.pages.map(p=>p.employee_id),['a','b','a']);
 const split=await splitPayslip(bytes,[0,2]);const review=await inspectPayslip(split,employees);assert.equal(review.pageCount,2);assert.deepEqual(review.pages.map(p=>p.employee_id),['a','a']);
 await assert.rejects(()=>inspectPayslip(Buffer.from('not pdf'),employees));
});
