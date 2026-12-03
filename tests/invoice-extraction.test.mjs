import test from 'node:test';import assert from 'node:assert/strict';import {parseInvoiceFields} from '../lib/invoice-extraction.mjs';
test('photographed invoice layouts extract headers, adjacent values and written dates',()=>{const r=parseInvoiceFields('NORTHFIELD FOODS LTD\nTAX INVOICE\nInvoice No.\nNF-2048\nInvoice Date\n3 December 2026\nBill To: Fictional Retail\nSubtotal £1,000.00\nVAT @ 20% £200.00\nAmount Payable £1,200.00');assert.equal(r.supplier_name,'NORTHFIELD FOODS LTD');assert.equal(r.invoice_number,'NF-2048');assert.equal(r.invoice_date,'2026-12-03');assert.equal(r.net_amount,1000);assert.equal(r.vat_amount,200);assert.equal(r.total_amount,1200);assert.equal(r.vat_rate,20);});
test('missing arithmetic field can be completed but contradictory labels remain for review',()=>{assert.equal(parseInvoiceFields('Supplier: Fictional Supplies\nNet amount 100\nTotal 120').vat_amount,20);assert.equal(parseInvoiceFields('Net amount 100\nVAT 20\nVAT 25\nTotal 120').vat_amount,null);assert.equal(parseInvoiceFields('Date: 03/12/2026\nDate: 31/02/2026').invoice_date,null);assert.equal(parseInvoiceFields('Invoice date: 31-02-2026').invoice_date,null);});

test('supplier header and horizontal totals extract all requested invoice fields',()=>{
 const r=parseInvoiceFields('ACME WHOLESALE LIMITED\nInvoice ID: AC-91 Invoice date: 2026-12-03\nCustomer: Sample Shop\nNet amount | VAT amount | Gross amount\nGBP 1,250.00 | GBP 250.00 | GBP 1,500.00\nVAT Registration No GB123456789\nPayment due date: 17/12/2026');
 assert.deepEqual(r,{invoice_number:'AC-91',supplier_name:'ACME WHOLESALE LIMITED',invoice_date:'2026-12-03',net_amount:1250,vat_amount:250,total_amount:1500,vat_rate:20,document_type:'invoice'});
});
test('due dates and part-payment balances do not replace invoice date or gross total',()=>{
 const r=parseInvoiceFields('Supplier: Fictional Energy Ltd\nInvoice Reference: INV/507\nInvoice date: 03/12/26\nDue date: 17/12/2026\nTotal excluding VAT: £100.00\nVAT amount: £5.00\nGrand total: £105.00\nBalance due: £55.00');
 assert.equal(r.invoice_date,'2026-12-03');assert.equal(r.total_amount,105);assert.equal(r.vat_rate,5);assert.equal(r.invoice_number,'INV/507');
});
test('European amount separators and written dates are supported',()=>{
 const r=parseInvoiceFields('Issued by: Fictional Supplies Ltd\nInvoice #: EU-19\nInvoice date: December 3, 2026\nNet amount: 1.000,00 GBP\nTotal VAT: 200,00 GBP\nInvoice total: 1.200,00 GBP');assert.equal(r.net_amount,1000);assert.equal(r.vat_amount,200);assert.equal(r.total_amount,1200);assert.equal(r.invoice_date,'2026-12-03');
});
test('tax registration, customer reference and due date are not invoice fields',()=>{
 const r=parseInvoiceFields('Supplier: Fictional Shop\nCustomer ref: 123456\nVAT No: GB123456789\nDue date 05/12/2026');assert.equal(r.invoice_number,null);assert.equal(r.vat_amount,null);assert.equal(r.invoice_date,null);
});
test('mixed-rate VAT breakdowns sum the printed net and VAT columns',()=>{const r=parseInvoiceFields('Fictional Wholesale Ltd\nInvoice No: MIX-51\nInvoice date: 03-12-2026\nVAT Rate | Net Amount | VAT Amount\n20% | 100.00 | 20.00\n5% | 200.00 | 10.00\n0% | 50.00 | 0.00\nGrand Total £380.00');assert.equal(r.net_amount,350);assert.equal(r.vat_amount,30);assert.equal(r.total_amount,380);assert.equal(r.vat_rate,null);});
