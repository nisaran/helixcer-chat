import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { createPlan } from '../src/plans.js';
import { quoteWorkspaceSubscription } from '../src/razorpay-billing.js';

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
    '../migrations/0047_razorpay_billing.sql',
    '../migrations/0050_billing_config_and_plan_description.sql',
    '../migrations/0051_plans_hsn_sac.sql',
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
    tax_details TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active',
    kind TEXT NOT NULL DEFAULT 'client',
    created_at TEXT NOT NULL DEFAULT '',
    updated_at TEXT NOT NULL DEFAULT ''
  )`);
  sqlite.exec(`INSERT INTO workspaces (workspace_id,slug,name,registered_name,billing_name,phone,address_line1,city,state,postal_code,country,status,kind,created_at,updated_at)
    VALUES ('ws-1','acme','Acme','Acme Pvt Ltd','Nisar','+919999999999','12 MG Road','Bengaluru','Karnataka','560001','India','active','client','2026-01-01','2026-01-01')`);
  sqlite.exec(`UPDATE billing_config SET company_name='Helixcer Enterprises',state='Kerala',country='India' WHERE config_id='default'`);
  const env = {
    DB: {
      prepare(sql) { return new TestD1Statement(sqlite.prepare(sql)); }
    }
  };
  return { env, sqlite };
}

test('checkout quote returns the saved address and the payment breakup', async () => {
  const { env, sqlite } = await database();
  const plan = await createPlan(env, {
    name: 'Basic',
    baseAmount: '199.00',
    taxPercent: '18.00',
    hsnSac: '998314',
    billingPeriods: true
  });
  sqlite.prepare(`UPDATE plan_periods SET razorpay_plan_id='plan_monthly' WHERE plan_id=? AND period_key='monthly'`)
    .run(plan.item.planId);
  const monthly = sqlite.prepare(`SELECT base_amount_paise FROM plan_periods WHERE plan_id=? AND period_key='monthly'`)
    .get(plan.item.planId);
  const quote = await quoteWorkspaceSubscription(env, {
    workspace: { workspaceId: 'ws-1' }
  }, { planId: plan.item.planId, periodKey: 'monthly' });

  assert.equal(quote.ok, true);
  assert.equal(quote.plan.name, 'Basic');
  assert.equal(quote.plan.periodLabel, 'Monthly');
  assert.equal(quote.billing.billingName, 'Nisar');
  assert.equal(quote.billing.addressLine1, '12 MG Road');
  assert.equal(quote.billing.city, 'Bengaluru');
  const base = Number(monthly.base_amount_paise) / 100;
  const tax = Math.round(Number(monthly.base_amount_paise) * 1800 / 10000) / 100;
  assert.equal(quote.breakup.baseAmount, base.toFixed(2));
  assert.equal(quote.breakup.creditAmount, '0.00');
  assert.equal(quote.breakup.taxableAmount, base.toFixed(2));
  assert.equal(quote.breakup.taxAmount, tax.toFixed(2));
  assert.equal(quote.breakup.igst, tax.toFixed(2));
  assert.equal(quote.breakup.sgst, '0.00');
  assert.equal(quote.breakup.cgst, '0.00');
  assert.equal(quote.breakup.payableAmount, (base + tax).toFixed(2));
  assert.equal(quote.seller.state, 'Kerala');
});
