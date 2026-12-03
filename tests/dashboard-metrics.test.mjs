import {test} from 'node:test';
import assert from 'node:assert/strict';
import {insightRanges,metricChange} from '../lib/dashboard-metrics.mjs';

test('insights compare complete equal month ranges across year and leap-day boundaries',()=>{
 assert.deepEqual(insightRanges('2027-01-20',3),{from:'2026-10-01',to:'2026-12-31',previousFrom:'2026-07-01',previousTo:'2026-09-30'});
 assert.deepEqual(insightRanges('2028-03-01',1),{from:'2028-02-01',to:'2028-02-29',previousFrom:'2028-01-01',previousTo:'2028-01-31'});
});
test('changes preserve decreases and do not invent a percentage from a missing or zero baseline',()=>{
 assert.deepEqual(metricChange(8,4),{value:100,suffix:'%'});
 assert.deepEqual(metricChange(4,8),{value:-50,suffix:'%'});
 assert.equal(metricChange(8,0),null);assert.equal(metricChange(null,4),null);
 assert.deepEqual(metricChange(0,0),{value:0,suffix:'%'});
 assert.deepEqual(metricChange(3,5,'count'),{value:-2,suffix:''});
 assert.equal(metricChange(2.8,3.4,'points').suffix,'pp');
});
