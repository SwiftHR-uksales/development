import {test} from 'node:test';
import assert from 'node:assert/strict';
import {requestedAbsenceHours} from '../lib/absence-hours.mjs';
test('explicit positive decimal hours support partial days',()=>{assert.equal(requestedAbsenceHours('2','2027-01-04','2027-01-04'),2);assert.equal(requestedAbsenceHours('3.50','2027-01-04','2027-01-05'),3.5);assert.equal(requestedAbsenceHours('0.01','2027-01-04','2027-01-04'),.01);});
test('missing, nonpositive, imprecise and invalid date-range hours are rejected',()=>{for(const value of ['',null,'0','-1','NaN','2.345','1e2','25'])assert.throws(()=>requestedAbsenceHours(value,'2027-01-04','2027-01-04'));assert.throws(()=>requestedAbsenceHours('2','2027-01-05','2027-01-04'));assert.throws(()=>requestedAbsenceHours('2','bad','2027-01-04'));});
