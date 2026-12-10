import test from 'node:test';
import assert from 'node:assert/strict';
import {
  financialYearLabel,
  formatInvoiceNumber,
  invoiceSequencePeriodKey
} from '../src/invoice-number.js';

const aprilIndia = {
  invoicePrefix: 'HC/{{FY}}/',
  invoiceSuffix: '',
  invoiceNumberPadding: 4,
  financialYearStartDay: 1,
  financialYearStartMonth: 4,
  financialYearEndDay: 31,
  financialYearEndMonth: 3,
  invoiceResetDay: 1,
  invoiceResetMonth: 4
};

test('invoice numbers use prefix and suffix templates without extra dividers', () => {
  assert.equal(
    formatInvoiceNumber({ invoicePrefix: 'HC{{NO}}', invoiceNumberPadding: 4 }, 7, '2026-12-08'),
    'HC0007'
  );
  assert.equal(
    formatInvoiceNumber({ ...aprilIndia, invoicePrefix: 'HC/{{FY}}/{{NO}}' }, 1, '2026-05-02'),
    'HC/26-27/0001'
  );
  assert.equal(
    formatInvoiceNumber({ invoicePrefix: 'INV', invoiceSuffix: '{{FY}}{{NO}}', invoiceNumberPadding: 3 }, 9, '2026-01-10'),
    'INV25-26009'
  );
});

test('financial year label follows configured start month', () => {
  const date = new Date('2026-02-10T00:00:00Z');
  assert.equal(financialYearLabel(aprilIndia, date), '25-26');
  assert.equal(financialYearLabel(aprilIndia, new Date('2026-04-01T00:00:00Z')), '26-27');
});

test('invoice sequence period key changes on reset date', () => {
  assert.equal(invoiceSequencePeriodKey({ invoiceResetDay: 0, invoiceResetMonth: 0 }, '2026-12-08'), 'all');
  assert.equal(invoiceSequencePeriodKey(aprilIndia, '2026-03-31'), '2025-04-01');
  assert.equal(invoiceSequencePeriodKey(aprilIndia, '2026-04-01'), '2026-04-01');
});