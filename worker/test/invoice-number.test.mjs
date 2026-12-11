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
    'HC/2627/0001'
  );
  assert.equal(
    formatInvoiceNumber({ invoicePrefix: 'INV', invoiceSuffix: '{{FY}}{{NO}}', invoiceNumberPadding: 3 }, 9, '2026-01-10'),
    'INV2526009'
  );
});

test('financial year label follows configured start month', () => {
  const date = new Date('2026-02-10T00:00:00Z');
  assert.equal(financialYearLabel(aprilIndia, date), '2526');
  assert.equal(financialYearLabel(aprilIndia, new Date('2026-04-01T00:00:00Z')), '2627');
});

test('invoice sequence period key changes on reset date', () => {
  assert.equal(invoiceSequencePeriodKey({ invoiceResetDay: 0, invoiceResetMonth: 0 }, '2026-12-08'), 'all');
  assert.equal(invoiceSequencePeriodKey(aprilIndia, '2026-03-31'), '2025-04-01');
  assert.equal(invoiceSequencePeriodKey(aprilIndia, '2026-04-01'), '2026-04-01');
});

test('29 February starts the financial year on 28 February outside leap years', () => {
  const leapDayStart = {
    ...aprilIndia,
    financialYearStartDay: 29,
    financialYearStartMonth: 2
  };
  assert.equal(financialYearLabel(leapDayStart, new Date('2027-02-27T00:00:00Z')), '2627');
  assert.equal(financialYearLabel(leapDayStart, new Date('2027-02-28T00:00:00Z')), '2728');
  assert.equal(financialYearLabel(leapDayStart, new Date('2028-02-28T00:00:00Z')), '2728');
  assert.equal(financialYearLabel(leapDayStart, new Date('2028-02-29T00:00:00Z')), '2829');
});

test('29 February invoice reset uses 28 February outside leap years', () => {
  const leapDayReset = { invoiceResetDay: 29, invoiceResetMonth: 2 };
  assert.equal(invoiceSequencePeriodKey(leapDayReset, '2027-02-27'), '2026-02-29');
  assert.equal(invoiceSequencePeriodKey(leapDayReset, '2027-02-28'), '2027-02-29');
  assert.equal(invoiceSequencePeriodKey(leapDayReset, '2028-02-28'), '2027-02-29');
  assert.equal(invoiceSequencePeriodKey(leapDayReset, '2028-02-29'), '2028-02-29');
});