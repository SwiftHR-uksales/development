import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hasFileSignature,canManageAccount,dateRangeValid} from '../lib/rules.mjs';
test('upload content must match the declared file type',()=>{
 assert.equal(hasFileSignature(Buffer.from('%PDF-1.7'),'application/pdf'),true);
 assert.equal(hasFileSignature(Buffer.from('<script>alert(1)</script>'),'application/pdf'),false);
 assert.equal(hasFileSignature(Buffer.from([137,80,78,71,13,10,26,10]),'image/png'),true);
 assert.equal(hasFileSignature(Buffer.from([255,216,255,224]),'image/jpeg'),true);
 for(const mime of ['application/pdf','image/png','image/jpeg','text/html'])assert.equal(hasFileSignature(Buffer.from([]),mime),false);
});
test('account management is scoped by role and organisation',()=>{
 const a={id:'a',role:'org_admin',active:true,organisation_id:'A'};
 const e={id:'e',role:'employee',organisation_id:'A'};
 assert.equal(canManageAccount(a,e),true);
 assert.equal(canManageAccount(a,{...e,role:'store_manager'}),true);
 assert.equal(canManageAccount({...a,role:'store_manager'},e),false);
 assert.equal(canManageAccount(a,{...e,organisation_id:'B'}),false);
 assert.equal(canManageAccount(a,{...e,role:'org_admin'}),false);
 assert.equal(canManageAccount(a,a),false);
 assert.equal(canManageAccount({...a,active:false},e),false);
 assert.equal(canManageAccount({...a,role:'super_admin'},{...e,role:'org_admin'}),true);
 assert.equal(canManageAccount({...a,role:'super_admin'},e),false);
});
test('employment end date follows start date',()=>{
 assert.equal(dateRangeValid('2026-01-01','2026-01-01'),true);
 assert.equal(dateRangeValid('2026-01-01','2026-12-31'),true);
 assert.equal(dateRangeValid('2026-12-31','2026-01-01'),false);
 assert.equal(dateRangeValid('invalid','2026-01-01'),false);
});
