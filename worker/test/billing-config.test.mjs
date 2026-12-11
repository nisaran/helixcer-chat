import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import {
  formatInvoiceNumber,
  getBillingConfig,
  invoiceHsnSac,
  invoiceItemLabel,
  invoicePreviewAmounts,
  listRazorpayPlanMappings,
  updateBillingConfig,
  updateRazorpayPlanMappings
} from '../src/billing-config.js';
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
  sqlite.exec(await readFile(new URL('../migrations/0037_plans.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0038_plan_price.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0039_plan_validity.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0041_plan_order.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0042_plan_periods.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0047_razorpay_billing.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0050_billing_config_and_plan_description.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0051_plans_hsn_sac.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0053_invoice_number_format.sql', import.meta.url), 'utf8'));
  return { DB: { prepare(sql) { return new TestD1Statement(sqlite.prepare(sql)); } } };
}

test('billing config saves seller and invoice display settings', async () => {
  const env = await database();
  const empty = await getBillingConfig(env);
  assert.equal(empty.item.invoicePrefix, 'HC');
  assert.equal(formatInvoiceNumber(empty.item, 1, '2026-12-08'), 'HC0001');

  const saved = await updateBillingConfig(env, {
    companyName: 'Helixcer Technologies',
    state: 'Kerala',
    gstin: '32AAAAA0000A1Z5',
    invoicePrefix: 'HXC{{NO}}',
    invoiceNextNumber: 12,
    invoiceNumberPadding: 3,
    invoiceItemSource: 'plan_description',
    showBuyerGstin: false
  }, { user: { email: 'owner@helixcer.com' } });

  const plan = await createPlan(env, {
    name: 'Basic',
    description: 'Basic SaaS seat',
    hsnSac: '998314',
    baseAmount: '199',
    taxPercent: '18'
  });
  assert.equal(plan.item.hsnSac, '998314');
  assert.equal(invoiceHsnSac(saved.item, plan.item), '998314');
  assert.equal(invoicePreviewAmounts(plan.item).totalAmount, plan.item.price.totalAmount);

  assert.equal(saved.item.companyName, 'Helixcer Technologies');
  assert.equal(saved.item.gstin, '32AAAAA0000A1Z5');
  assert.equal(saved.item.invoiceItemSource, 'plan_description');
  assert.equal(saved.item.showBuyerGstin, false);
  assert.equal(formatInvoiceNumber(saved.item, 12, '2026-04-15'), 'HXC012');
  assert.equal(invoiceItemLabel(saved.item, { name: 'Basic', description: 'Basic SaaS seat' }), 'Basic SaaS seat');
});

test('billing config saves the invoice number reset date', async () => {
  const env = await database();
  const saved = await updateBillingConfig(env, {
    financialYearStartDay: 29,
    financialYearStartMonth: 2,
    financialYearEndDay: 28,
    financialYearEndMonth: 2,
    invoiceResetDay: 1,
    invoiceResetMonth: 4
  });
  assert.equal(saved.item.financialYearStartDay, 29);
  assert.equal(saved.item.financialYearStartMonth, 2);
  assert.equal(saved.item.invoiceResetDay, 1);
  assert.equal(saved.item.invoiceResetMonth, 4);

  const kept = await updateBillingConfig(env, { companyName: 'Helixcer Enterprises' });
  assert.equal(kept.item.invoiceResetDay, 1);
  assert.equal(kept.item.invoiceResetMonth, 4);
  assert.equal(kept.item.financialYearStartDay, 29);

  const reloaded = await getBillingConfig(env);
  assert.equal(reloaded.item.invoiceResetDay, 1);
  assert.equal(reloaded.item.invoiceResetMonth, 4);

  const disabled = await updateBillingConfig(env, { invoiceResetDay: 0, invoiceResetMonth: 0 });
  assert.equal(disabled.item.invoiceResetDay, 0);
  assert.equal(disabled.item.invoiceResetMonth, 0);

  await assert.rejects(
    () => updateBillingConfig(env, { invoiceResetDay: 31, invoiceResetMonth: 4 }),
    /not valid for the selected month/
  );
  await assert.rejects(
    () => updateBillingConfig(env, { invoiceResetDay: 1, invoiceResetMonth: 0 }),
    /both a month and a date/
  );
});

test('razorpay mappings are saved on plan periods and survive plan edits', async () => {
  const env = await database();
  const created = await createPlan(env, {
    name: 'Advanced',
    description: 'Advanced Helixcer Chat plan',
    baseAmount: '399.00',
    taxPercent: '18.00',
    offerMonthly: true,
    offerYearly: true,
    yearlyDiscount: '10'
  });
  assert.equal(created.item.description, 'Advanced Helixcer Chat plan');
  assert.equal(created.item.periods.length, 2);

  const mapped = await updateRazorpayPlanMappings(env, {
    mappings: [
      { planId: created.item.planId, periodKey: 'monthly', razorpayPlanId: 'plan_U9EjBGrxD2F1pf' },
      { planId: created.item.planId, periodKey: 'yearly', razorpayPlanId: 'plan_U9EmPB1vVbEjWm' }
    ]
  });
  const advanced = mapped.items.find(item => item.planId === created.item.planId);
  assert.equal(advanced.periods.find(item => item.key === 'monthly').razorpayPlanId, 'plan_U9EjBGrxD2F1pf');
  assert.equal(advanced.periods.find(item => item.key === 'yearly').razorpayPlanId, 'plan_U9EmPB1vVbEjWm');

  const { updatePlan } = await import('../src/plans.js');
  const updated = await updatePlan(env, created.item.planId, {
    name: 'Advanced',
    description: 'Advanced Helixcer Chat plan',
    baseAmount: '399.00',
    taxPercent: '18.00',
    offerMonthly: true,
    offerYearly: true,
    yearlyDiscount: '12'
  });
  assert.equal(updated.item.periods.find(item => item.key === 'monthly').razorpayPlanId, 'plan_U9EjBGrxD2F1pf');
  assert.equal(updated.item.periods.find(item => item.key === 'yearly').razorpayPlanId, 'plan_U9EmPB1vVbEjWm');

  const listed = await listRazorpayPlanMappings(env);
  assert.ok(listed.items.some(item => item.name === 'Advanced'));
});
