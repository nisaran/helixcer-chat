import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import {
  invoiceGstComponents,
  issueWorkspaceInvoice,
  listWorkspaceInvoices,
  servicePeriodThrough,
  workspaceInvoiceDocument
} from '../src/subscription-invoices.js';
import { createPlan } from '../src/plans.js';

class TestD1Statement {
  constructor(statement, values = []) {
    this.statement = statement;
    this.values = values;
  }
  bind(...values) { return new TestD1Statement(this.statement, values); }
  async run() {
    const result = this.statement.run(...this.values);
    return { success: true, meta: { changes: Number(result.changes) } };
  }
  async first() { return this.statement.get(...this.values) || null; }
  async all() { return { success: true, results: this.statement.all(...this.values) }; }
}

async function database() {
  const sqlite = new DatabaseSync(':memory:');
  for (const file of [
    '../migrations/0037_plans.sql',
    '../migrations/0038_plan_price.sql',
    '../migrations/0039_plan_validity.sql',
    '../migrations/0042_plan_periods.sql',
    '../migrations/0050_billing_config_and_plan_description.sql',
    '../migrations/0051_plans_hsn_sac.sql',
    '../migrations/0052_workspace_invoices.sql',
    '../migrations/0053_invoice_number_format.sql',
    '../migrations/0055_plan_period_billing_description.sql'
  ]) {
    sqlite.exec(await readFile(new URL(file, import.meta.url), 'utf8'));
  }
  sqlite.exec(`CREATE TABLE workspaces (
    workspace_id TEXT PRIMARY KEY,
    slug TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL DEFAULT '',
    registered_name TEXT NOT NULL DEFAULT '',
    billing_name TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    address_line1 TEXT NOT NULL DEFAULT '',
    address_line2 TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    state TEXT NOT NULL DEFAULT '',
    postal_code TEXT NOT NULL DEFAULT '',
    country TEXT NOT NULL DEFAULT '',
    gstin TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active',
    kind TEXT NOT NULL DEFAULT 'client',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT ''
  )`);
  sqlite.exec(`INSERT INTO workspaces (workspace_id,slug,name,registered_name,billing_name,phone,address_line1,city,state,postal_code,country,status,kind,created_at,updated_at)
    VALUES ('ws-1','acme','Acme','Acme Pvt Ltd','Nisar','+919999999999','12 MG Road','Bengaluru','Karnataka','560001','India','active','client','2026-01-01','2026-01-01')`);
  sqlite.exec(`UPDATE billing_config SET company_name='Helixcer Enterprises',state='Kerala',country='India',show_address=1 WHERE config_id='default'`);
  const env = {
    DB: {
      prepare(sql) { return new TestD1Statement(sqlite.prepare(sql)); }
    }
  };
  return { env, sqlite };
}

test('subscription invoices are issued once per payment and can be listed', async () => {
  const { env } = await database();
  const plan = await createPlan(env, {
    name: 'Basic',
    baseAmount: '199.00',
    taxPercent: '18.00',
    hsnSac: '998314'
  });
  const subscriptionRow = {
    plan_id: plan.item.planId,
    period_key: 'monthly',
    razorpay_subscription_id: 'sub_test_1',
    current_start: '1733616000',
    current_end: '1736294400'
  };
  const first = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-1',
    paymentId: 'pay_test_1',
    subscriptionRow
  });
  const duplicate = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-1',
    paymentId: 'pay_test_1',
    subscriptionRow
  });
  assert.equal(first.invoiceNumber, duplicate.invoiceNumber);
  const listed = await listWorkspaceInvoices(env, 'ws-1', { sync: false });
  assert.equal(listed.items.length, 1);
  assert.equal(listed.items[0].totalAmount, plan.item.price.totalAmount);

  const response = await workspaceInvoiceDocument(env, 'ws-1', first.invoiceId);
  const html = await response.text();
  assert.match(html, new RegExp(first.invoiceNumber));
  assert.match(html, /Acme Pvt Ltd/);
  assert.match(html, /998314/);
  assert.doesNotMatch(html, /Balance Due/);
  assert.doesNotMatch(html, /Due Date/);
  assert.match(html, /IGST/);
  assert.doesNotMatch(html, /SGST/);
  assert.doesNotMatch(html, /CGST/);
  assert.match(html, /Place Of Supply: Karnataka/);
  assert.doesNotMatch(html, /<strong>Place Of Supply:/);
  assert.match(html, /Invoice No\. [^<]+<\/div>\s*<div>Invoice Date :[\s\S]*Service period:/);
  assert.doesNotMatch(html, /Invoice No\. <strong>/);
  assert.doesNotMatch(html, /Terms : Due On Receipt/);
  assert.match(html, /Bill To:/);
  assert.match(html, /GSTIN: —/);
  assert.match(html, /GSTIN: /);
  assert.match(html, /State Code: 29/);
  assert.match(html, /State Code: 32/);
  assert.match(html, /@page\{size:A4;margin:18mm\}/);
  assert.match(html, /08-Dec-2024 To 07-Jan-2025/);
  assert.match(html, new RegExp(`INR ${plan.item.price.baseAmount.replace('.', '\\.')}`));
  assert.match(html, new RegExp(plan.item.price.taxAmount.replace('.', '\\.')));

  const download = await workspaceInvoiceDocument(env, 'ws-1', first.invoiceId, { download: true });
  assert.equal(download.headers.get('Content-Type'), 'application/pdf');
  assert.match(download.headers.get('Content-Disposition') || '', /\.pdf"/);
  const pdf = Buffer.from(await download.arrayBuffer()).toString('latin1');
  assert.match(pdf, /^%PDF-1\.4/);
  assert.match(pdf, new RegExp(first.invoiceNumber));
  assert.match(pdf, /IGST/);
  assert.doesNotMatch(pdf, /SGST/);
  assert.match(pdf, /07-Jan-2025/);
  assert.match(pdf, /Invoice No\./);
  assert.match(pdf, /Bill To:/);
  assert.match(pdf, /GSTIN/);
  assert.match(pdf, / To /);
  assert.doesNotMatch(pdf, /Due On Receipt/);
});

test('intra-state invoices show SGST and CGST and omit IGST', async () => {
  const { env, sqlite } = await database();
  sqlite.exec(`UPDATE workspaces SET state='Kerala' WHERE workspace_id='ws-1'`);
  const plan = await createPlan(env, {
    name: 'Basic',
    baseAmount: '199.00',
    taxPercent: '18.00',
    hsnSac: '998314'
  });
  const invoice = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-1',
    paymentId: 'pay_intra_1',
    subscriptionRow: {
      plan_id: plan.item.planId,
      period_key: 'monthly',
      razorpay_subscription_id: 'sub_intra_1',
      current_start: '1733616000',
      current_end: '1736294400'
    }
  });
  const html = await (await workspaceInvoiceDocument(env, 'ws-1', invoice.invoiceId)).text();
  assert.match(html, /SGST/);
  assert.match(html, /CGST/);
  assert.doesNotMatch(html, /IGST/);
});

test('service period ends the day before renewal', () => {
  assert.equal(servicePeriodThrough('2027-01-08'), '2027-01-07');
  assert.equal(servicePeriodThrough('2026-03-01'), '2026-02-28');
});

test('credited first invoice covers the term that starts on the payment day', async () => {
  const { env } = await database();
  const plan = await createPlan(env, {
    name: 'Advanced',
    baseAmount: '399.00',
    taxPercent: '18.00',
    hsnSac: '998314'
  });
  const invoice = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-1',
    paymentId: 'pay_credit_start',
    invoiceDate: '2026-12-11',
    subscriptionRow: {
      plan_id: plan.item.planId,
      period_key: 'monthly',
      razorpay_subscription_id: 'sub_credit_start',
      credit_paise: 18034
    },
    paidAmountPaise: 25802
  });
  assert.equal(invoice.periodStart, '2026-12-11');
  assert.equal(invoice.periodEnd, '2027-01-11');
  assert.equal(invoice.totalAmount, '258.02');
});

test('plan change invoices deduct unused base credit before GST', async () => {
  const { env } = await database();
  const plan = await createPlan(env, {
    name: 'Advanced',
    baseAmount: '399.00',
    taxPercent: '18.00',
    hsnSac: '998314'
  });
  const subscriptionRow = {
    plan_id: plan.item.planId,
    period_key: 'monthly',
    razorpay_subscription_id: 'sub_credit_1',
    credit_paise: 18034,
    current_start: '1733616000',
    current_end: '1736294400'
  };
  const first = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-1',
    paymentId: 'pay_credit_1',
    subscriptionRow,
    paidAmountPaise: 47082
  });
  assert.equal(first.baseAmount, '218.66');
  assert.equal(first.taxAmount, '39.36');
  assert.equal(first.totalAmount, '258.02');

  const renewal = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-1',
    paymentId: 'pay_credit_2',
    subscriptionRow,
    paidAmountPaise: 47082
  });
  assert.equal(renewal.baseAmount, plan.item.price.baseAmount);
  assert.equal(renewal.taxAmount, plan.item.price.taxAmount);
  assert.equal(renewal.totalAmount, plan.item.price.totalAmount);
});

test('synced invoices use the payment date in India', async () => {
  const { env, sqlite } = await database();
  sqlite.exec(await readFile(new URL('../migrations/0047_razorpay_billing.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0048_subscription_cancel_credit.sql', import.meta.url), 'utf8'));
  const plan = await createPlan(env, {
    name: 'Basic',
    baseAmount: '199.00',
    taxPercent: '18.00',
    hsnSac: '998314'
  });
  sqlite.prepare(`INSERT INTO workspace_subscriptions (
    subscription_row_id, workspace_id, plan_id, period_key, razorpay_plan_id, razorpay_subscription_id,
    status, current_start, current_end, last_payment_id, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
    'sub-row-1',
    'ws-1',
    plan.item.planId,
    'monthly',
    'plan_test',
    'sub_sync_1',
    'active',
    '1796737116',
    '1799346600',
    'pay_sync_1',
    '2026-12-08T13:37:47.569Z',
    '2026-12-08T13:37:47.569Z'
  );

  const listed = await listWorkspaceInvoices(env, 'ws-1', {
    sync: true,
    fetchPayments: async () => ({
      items: [{ id: 'pay_sync_1', status: 'captured', amount: 23482, created_at: 1796737116 }]
    })
  });
  assert.equal(listed.items.length, 1);
  assert.equal(listed.items[0].invoiceDate, '2026-12-08');
  const html = await (await workspaceInvoiceDocument(env, 'ws-1', listed.items[0].invoiceId)).text();
  assert.match(html, /Invoice Date : 08-Dec-2026/);

  sqlite.exec(`DELETE FROM workspace_invoices`);
  const fallback = await listWorkspaceInvoices(env, 'ws-1', {
    sync: true,
    fetchPayments: async () => { throw new Error('unavailable'); }
  });
  assert.equal(fallback.items[0].invoiceDate, '2026-12-08');
});

test('invoice item description uses the billing description for that payment cycle', async () => {
  const { env, sqlite } = await database();
  const plan = await createPlan(env, {
    name: 'Basic',
    description: 'Optional plan note',
    baseAmount: '199.00',
    taxPercent: '18.00',
    hsnSac: '998314',
    billingPeriods: true,
    quarterlyDiscount: '0',
    monthlyBillingDescription: 'Helixcer Chat Basic Plan - Monthly',
    quarterlyBillingDescription: 'Helixcer Chat Basic Plan - Quarterly'
  });
  sqlite.exec(`UPDATE billing_config SET invoice_item_source='plan_name' WHERE config_id='default'`);
  const monthly = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-1',
    paymentId: 'pay_cycle_monthly',
    subscriptionRow: {
      plan_id: plan.item.planId,
      period_key: 'monthly',
      razorpay_subscription_id: 'sub_cycle_monthly',
      current_start: '1733616000',
      current_end: '1736294400'
    }
  });
  const monthlyHtml = await (await workspaceInvoiceDocument(env, 'ws-1', monthly.invoiceId)).text();
  assert.match(monthlyHtml, /Helixcer Chat Basic Plan - Monthly/);
  assert.doesNotMatch(monthlyHtml, /Helixcer Chat Basic Plan - Quarterly/);
  assert.doesNotMatch(monthlyHtml, /Optional plan note/);

  const quarterly = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-1',
    paymentId: 'pay_cycle_quarterly',
    subscriptionRow: {
      plan_id: plan.item.planId,
      period_key: 'quarterly',
      razorpay_subscription_id: 'sub_cycle_quarterly',
      current_start: '1733616000',
      current_end: '1741392000'
    }
  });
  const quarterlyHtml = await (await workspaceInvoiceDocument(env, 'ws-1', quarterly.invoiceId)).text();
  assert.match(quarterlyHtml, /Helixcer Chat Basic Plan - Quarterly/);
  assert.doesNotMatch(quarterlyHtml, /Helixcer Chat Basic Plan - Monthly/);

  sqlite.exec(`UPDATE billing_config SET invoice_item_source='plan_description' WHERE config_id='default'`);
  const described = await (await workspaceInvoiceDocument(env, 'ws-1', monthly.invoiceId)).text();
  assert.match(described, /item-title">Helixcer Chat Basic Plan - Monthly/);
});

test('clients outside India are billed IGST with blank state code and place of supply', async () => {
  const { env, sqlite } = await database();
  sqlite.exec(`UPDATE workspaces SET country='United States', state='Karnataka', city='Austin', postal_code='78701' WHERE workspace_id='ws-1'`);
  const plan = await createPlan(env, {
    name: 'Basic',
    baseAmount: '199.00',
    taxPercent: '18.00',
    hsnSac: '998314',
    billingPeriods: true,
    monthlyBillingDescription: 'Helixcer Chat Basic Plan - Monthly'
  });
  const invoice = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-1',
    paymentId: 'pay_outside_india',
    subscriptionRow: {
      plan_id: plan.item.planId,
      period_key: 'monthly',
      razorpay_subscription_id: 'sub_outside_india',
      current_start: '1733616000',
      current_end: '1736294400'
    }
  });
  const html = await (await workspaceInvoiceDocument(env, 'ws-1', invoice.invoiceId)).text();
  assert.match(html, /IGST/);
  assert.doesNotMatch(html, /SGST/);
  assert.doesNotMatch(html, /CGST/);
  assert.match(html, /State Code: <\/p>/);
  assert.doesNotMatch(html, /State Code: 29/);
  assert.match(html, /Place Of Supply: <\/p>/);
  assert.doesNotMatch(html, /Place Of Supply: Karnataka/);
  assert.match(html, /United States/);

  const download = await workspaceInvoiceDocument(env, 'ws-1', invoice.invoiceId, { download: true });
  const pdf = Buffer.from(await download.arrayBuffer()).toString('latin1');
  assert.match(pdf, /IGST/);
  assert.doesNotMatch(pdf, /SGST/);
  assert.match(pdf, /Place Of Supply:/);
  assert.doesNotMatch(pdf, /Place Of Supply: Karnataka/);
  assert.match(pdf, /State Code:/);
  assert.doesNotMatch(pdf, /State Code: 29/);

  const outside = invoiceGstComponents(
    { country: 'India', state: 'Kerala' },
    { country: 'United States', state: 'Kerala' },
    '18.00'
  );
  assert.equal(outside.igst, '18.00');
  assert.equal(outside.sgst, '0.00');
  assert.equal(outside.cgst, '0.00');
});

test('invoice GST splits intra-state into SGST and CGST', () => {
  const tax = '18.00';
  const intrastate = invoiceGstComponents(
    { country: 'India', state: 'Kerala' },
    { country: 'India', state: 'Kerala' },
    tax
  );
  assert.equal(intrastate.sgst, '9.00');
  assert.equal(intrastate.cgst, '9.00');
  assert.equal(intrastate.igst, '0.00');
  const interstate = invoiceGstComponents(
    { country: 'India', state: 'Kerala' },
    { country: 'India', state: 'Karnataka' },
    tax
  );
  assert.equal(interstate.igst, tax);
  assert.equal(interstate.sgst, '0.00');
  assert.equal(interstate.cgst, '0.00');
});