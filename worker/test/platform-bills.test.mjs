import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { listPlatformInvoices, platformInvoiceDocument } from '../src/subscription-invoices.js';
import { createPlan } from '../src/plans.js';
import { issueWorkspaceInvoice } from '../src/subscription-invoices.js';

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
  sqlite.exec(`INSERT INTO workspaces
      (workspace_id,slug,name,registered_name,billing_name,phone,address_line1,city,state,postal_code,country,gstin,status,kind,created_at,updated_at)
    VALUES
      ('ws-a','acme','Acme','Acme Pvt Ltd','Acme Billing','+919999999991','12 MG Road','Bengaluru','Karnataka','560001','India','29AAAAA0000A1Z5','active','client','2026-01-01','2026-01-01'),
      ('ws-b','bravo','Bravo','Bravo LLP','Bravo Billing','+919999999992','44 Residency','Kochi','Kerala','682001','India','','active','client','2026-01-01','2026-01-01')`);
  sqlite.exec(`CREATE TABLE users (
    user_id TEXT PRIMARY KEY,
    email TEXT NOT NULL DEFAULT '',
    display_name TEXT NOT NULL DEFAULT ''
  )`);
  sqlite.exec(`CREATE TABLE memberships (
    membership_id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'agent',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT ''
  )`);
  sqlite.exec(`CREATE TABLE invitations (
    invitation_id TEXT PRIMARY KEY,
    workspace_id TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'agent',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT ''
  )`);
  sqlite.exec(`INSERT INTO users (user_id,email,display_name) VALUES ('user-a','abc@abc.com','Acme Owner')`);
  sqlite.exec(`INSERT INTO memberships (membership_id,workspace_id,user_id,role,status,created_at)
    VALUES ('mem-a','ws-a','user-a','owner','active','2026-01-01')`);
  sqlite.exec(`UPDATE billing_config SET company_name='Helixcer Enterprises',state='Kerala',country='India',show_address=1 WHERE config_id='default'`);
  const env = {
    DB: {
      prepare(sql) { return new TestD1Statement(sqlite.prepare(sql)); }
    }
  };
  return { env, sqlite };
}

function url(search = '') {
  return new URL(`https://api.chat.helixcer.com/api/platform/bills${search}`);
}

async function seedInvoices(env) {
  const created = await createPlan(env, {
    name: 'Growth',
    baseAmount: '999.00',
    taxPercent: '18.00',
    hsnSac: '998314'
  });
  const plan = created.item || created;
  const first = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-a',
    paymentId: 'pay_a1',
    subscriptionRow: { plan_id: plan.planId, period_key: 'monthly', razorpay_subscription_id: 'sub_a' },
    invoiceDate: '2026-02-01',
    paidAmountPaise: 117882
  });
  const second = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-a',
    paymentId: 'pay_a2',
    subscriptionRow: { plan_id: plan.planId, period_key: 'monthly', razorpay_subscription_id: 'sub_a' },
    invoiceDate: '2026-03-15',
    paidAmountPaise: 117882
  });
  const third = await issueWorkspaceInvoice(env, {
    workspaceId: 'ws-b',
    paymentId: 'pay_b1',
    subscriptionRow: { plan_id: plan.planId, period_key: 'monthly', razorpay_subscription_id: 'sub_b' },
    invoiceDate: '2026-03-01',
    paidAmountPaise: 117882
  });
  return { plan, first, second, third };
}

test('platform bills list filters by client, payment status and bill date range', async () => {
  const { env } = await database();
  await seedInvoices(env);

  const all = await listPlatformInvoices(env, url('?pageSize=100'));
  assert.equal(all.total, 3);
  assert.equal(all.items.length, 3);
  assert.equal(all.items[0].paymentStatus, 'paid');
  assert.ok(all.items.every(item => item.clientName));
  assert.ok(all.items.every(item => item.companyName));
  const acme = all.items.find(item => item.workspaceId === 'ws-a');
  assert.equal(acme?.companyName, 'Acme');
  assert.equal(acme?.clientName, 'Acme Billing');
  assert.equal(acme?.contactEmail, 'abc@abc.com');
  assert.equal(acme?.contactPhone, '+919999999991');
  assert.equal(acme?.clientCompany, 'Acme Pvt Ltd');
  assert.equal(acme?.clientAddress1, '12 MG Road');
  assert.equal(acme?.clientCity, 'Bengaluru');
  assert.equal(acme?.clientState, 'Karnataka');
  assert.equal(acme?.clientStateCode, '29');
  assert.equal(acme?.clientGstin, '29AAAAA0000A1Z5');
  assert.equal(acme?.clientGstRegType, 'Regular');
  assert.equal(all.items.find(item => item.workspaceId === 'ws-b')?.clientGstRegType, 'Unregistered/Consumer');
  assert.equal(acme?.placeOfSupply, 'Karnataka');
  assert.equal(acme?.planName, 'Growth');
  assert.equal(acme?.sac, '998314');
  assert.equal(acme?.paymentGateway, 'Razorpay');
  assert.equal(acme?.planTaxType, 'GST');
  assert.equal(acme?.cessAmount, '0');
  assert.equal(acme?.vatAmount, '0');
  assert.ok(Number(acme?.totalTaxAmount) > 0);
  assert.equal(
    Number(acme?.sgtAmount) + Number(acme?.cgtAmount) + Number(acme?.igstAmount),
    Number(acme?.totalTaxAmount)
  );
  assert.ok(acme?.totalBillAmount);

  const client = await listPlatformInvoices(env, url('?workspaceId=ws-b&pageSize=100'));
  assert.equal(client.total, 1);
  assert.equal(client.items[0].workspaceId, 'ws-b');

  const multiClients = await listPlatformInvoices(env, url('?workspaceId=ws-a&workspaceId=ws-b&pageSize=100'));
  assert.equal(multiClients.total, 3);
  assert.deepEqual([...new Set(multiClients.items.map(item => item.workspaceId))].sort(), ['ws-a', 'ws-b']);

  const paid = await listPlatformInvoices(env, url('?paymentStatus=paid&pageSize=100'));
  assert.equal(paid.total, 3);
  const unpaid = await listPlatformInvoices(env, url('?paymentStatus=unpaid&pageSize=100'));
  assert.equal(unpaid.total, 0);
  const bothStatuses = await listPlatformInvoices(env, url('?paymentStatus=paid&paymentStatus=unpaid&pageSize=100'));
  assert.equal(bothStatuses.total, 3);

  const ranged = await listPlatformInvoices(env, url('?dateFrom=2026-03-01&dateTo=2026-03-31&pageSize=100'));
  assert.equal(ranged.total, 2);
  assert.deepEqual(ranged.items.map(item => item.invoiceDate).sort(), ['2026-03-01', '2026-03-15']);
});

test('platform bills paginate with 100 default sizes and support all', async () => {
  const { env, sqlite } = await database();
  const { plan } = await seedInvoices(env);
  for (let index = 0; index < 5; index += 1) {
    await issueWorkspaceInvoice(env, {
      workspaceId: 'ws-a',
      paymentId: `pay_extra_${index}`,
      subscriptionRow: { plan_id: plan.planId, period_key: 'monthly', razorpay_subscription_id: 'sub_a' },
      invoiceDate: `2026-04-${String(index + 1).padStart(2, '0')}`,
      paidAmountPaise: 117882
    });
  }
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM workspace_invoices').get().n, 8);

  await assert.rejects(() => listPlatformInvoices(env, url('?pageSize=20')), /Page size must be/);

  const page1 = await listPlatformInvoices(env, url('?pageSize=100&page=1'));
  assert.equal(page1.pageSize, 100);
  assert.equal(page1.items.length, 8);
  assert.equal(page1.totalPages, 1);

  const all = await listPlatformInvoices(env, url('?pageSize=all'));
  assert.equal(all.pageSize, 'all');
  assert.equal(all.items.length, 8);
  assert.equal(all.page, 1);
});

test('platform bill document can preview HTML and download PDF', async () => {
  const { env } = await database();
  const { first } = await seedInvoices(env);
  const html = await platformInvoiceDocument(env, first.invoiceId);
  assert.equal(html.status, 200);
  assert.match(html.headers.get('Content-Type'), /text\/html/);
  assert.match(await html.text(), /Invoice/);

  const pdf = await platformInvoiceDocument(env, first.invoiceId, { download: true });
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get('Content-Type'), 'application/pdf');
  const bytes = new Uint8Array(await pdf.arrayBuffer());
  assert.equal(String.fromCharCode(...bytes.slice(0, 5)), '%PDF-');
});
