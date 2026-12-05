import test from 'node:test';import assert from 'node:assert/strict';import {approvedWorkSummary,scheduledPayCents,automaticWeeklyOvertime,automaticPayrollWeeks} from '../lib/payroll-math.mjs';
test('11-hour shift including five overtime hours displays eleven, not sixteen or six',()=>{const row={approved:true,approved_hours:6,overtime_hours:5,overtime_hourly_pay:18};const r=approvedWorkSummary([row]);assert.equal(r.approved_hours,11);assert.equal(r.normal_hours,6);assert.equal(r.overtime_hours,5);assert.equal(scheduledPayCents(r.approved_hours-r.overtime_hours,12.71)+scheduledPayCents(r.overtime_hours,18),16626);});
test('weekly display includes other shifts and preserves missing or varied overtime rates',()=>{const r=approvedWorkSummary([{approved:true,approved_hours:6,overtime_hours:5,overtime_hourly_pay:null},{approved:true,approved_hours:11,overtime_hours:0},{approved:false,approved_hours:20,overtime_hours:3}]);assert.equal(r.approved_hours,22);assert.equal(r.normal_hours,17);assert.deepEqual(r.overtime_rates,[{rate:null,hours:5}]);});

const day=(date,hours,extra={})=>({employee_id:'a',publication_week:'2026-12-06',work_date:date,approved:true,approved_hours:hours,overtime_hours:0,contract_hours:40,hourly_pay:12,overtime_hourly_pay:18,...extra});
test('automatic weekly overtime crosses the contract only once, including a new shift',()=>{
 const rows=[day('2026-12-06',11),day('2026-12-07',10),day('2026-12-08',10),day('2026-12-09',10),day('2026-12-10',4)];
 const r=automaticWeeklyOvertime(rows);assert.deepEqual(r.rows.map(r=>r.overtime_hours),[0,0,0,1,4]);assert.equal(approvedWorkSummary(r.rows).approved_hours,45);assert.equal(approvedWorkSummary(r.rows).overtime_hours,5);
 assert.equal(r.rows.reduce((n,r)=>n+scheduledPayCents(r.approved_hours,r.hourly_pay)+scheduledPayCents(r.overtime_hours,r.overtime_hourly_pay),0),57000);
});
test('below and exactly at contract yield no overtime regardless of historical manual classification',()=>{
 for(const hours of [11,40]){const r=automaticWeeklyOvertime([day('2026-12-06',hours-5,{overtime_hours:5})]);assert.equal(r.rows[0].approved_hours,hours);assert.equal(r.rows[0].overtime_hours,0);}
});
test('paid leave counts towards contract without adding worked hours or repricing fixed sickness pay',()=>{
 const r=automaticWeeklyOvertime([day('2026-12-06',32)],16);assert.equal(r.rows[0].approved_hours,24);assert.equal(r.rows[0].overtime_hours,8);assert.equal(approvedWorkSummary(r.rows).approved_hours,32);
 assert.equal(automaticWeeklyOvertime([day('2026-12-06',0)],48).rows[0].overtime_hours,0);
});
test('unapproved shifts do not consume regular capacity; revocation and reapproval reallocate overtime',()=>{
 const rows=[day('2026-12-06',30,{approved:false}),day('2026-12-07',20)];assert.equal(approvedWorkSummary(automaticWeeklyOvertime(rows).rows).overtime_hours,0);
 rows[0].approved=true;assert.equal(approvedWorkSummary(automaticWeeklyOvertime(rows).rows).overtime_hours,10);
});
test('zero-hour contract is distinct from missing or inconsistent contract and unset rate',()=>{
 assert.equal(automaticWeeklyOvertime([day('2026-12-06',5,{contract_hours:0})]).rows[0].overtime_hours,5);
 for(const contract_hours of [null,undefined])assert.equal(automaticWeeklyOvertime([day('2026-12-06',5,{contract_hours})]).contract_pending,true);
 assert.equal(automaticWeeklyOvertime([day('2026-12-06',5),day('2026-12-07',5,{contract_hours:20})]).contract_pending,true);
 const r=automaticWeeklyOvertime([day('2026-12-06',45,{overtime_hourly_pay:null})]);assert.deepEqual(approvedWorkSummary(r.rows).overtime_rates,[{rate:null,hours:5}]);
});
test('finance evaluates complete publication weeks before slicing dates and keeps employees separate',()=>{
 const days=[day('2026-12-06',30),day('2026-12-07',15),day('2026-12-07',8,{employee_id:'b'})];
 const rows=automaticPayrollWeeks(days,[{employee_id:'a',work_date:'2026-12-08',hours:8,pay_mode:'hourly'},{employee_id:'a',work_date:'2026-12-09',hours:8,pay_mode:'unpaid'},{employee_id:'b',work_date:'2026-12-08',hours:40,pay_mode:'unpaid'}]);assert.equal(rows[1].overtime_hours,13);assert.equal(rows[2].overtime_hours,0);
 assert.equal(automaticWeeklyOvertime([day('2026-12-06',40.5)]).rows[0].overtime_hours,.5);
});
