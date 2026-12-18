import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import {
  addCalendarDays, addCalendarMonths, assertCustomAutomationPlanAccess, assignWorkspacePlan, businessToday, createPlan, effectivePlan, enforceWorkspacePlan, inclusiveDayCount, listPlans, movePlan, periodValidThrough, planPrice, planValidThrough, remainingTrialDays, renewDueAutoRenewals, updatePlan, workspacePlanState
} from '../src/plans.js';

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
  sqlite.exec(await readFile(new URL('../migrations/0043_plan_history.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0047_razorpay_billing.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0050_billing_config_and_plan_description.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0051_plans_hsn_sac.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0054_plan_auto_renew.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0055_plan_period_billing_description.sql', import.meta.url), 'utf8'));
  sqlite.exec(`
    CREATE TABLE workspaces (
      workspace_id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      name TEXT NOT NULL
    );
    CREATE TABLE memberships (
      membership_id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      status TEXT NOT NULL
    );
    CREATE TABLE contacts (
      contact_id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL
    );
  `);
  sqlite.prepare(`INSERT INTO workspaces (workspace_id,kind,name) VALUES ('client-1','client','Acme')`).run();
  sqlite.prepare(`INSERT INTO workspaces (workspace_id,kind,name) VALUES ('internal-1','internal','Helixcer')`).run();
  sqlite.prepare(`INSERT INTO contacts (contact_id,workspace_id) VALUES ('c1','client-1')`).run();
  return { DB: { prepare(sql) { return new TestD1Statement(sqlite.prepare(sql)); } } };
}

test('a client with no plan in effect is blocked, and an effective plan can limit new records', async () => {
  const env = await database();
  const created = await createPlan(env, {
    name: 'Starter',
    features: { chat: true, contacts: true, api: false },
    limits: { contacts: 1 }
  });
  assert.equal(created.item.features.chat, true);
  assert.equal(created.item.features.api, false);
  assert.equal(created.item.features.campaigns, true);
  assert.equal(created.item.limits.contacts, 1);
  assert.equal(created.item.price.totalAmount, '0.00');

  const tomorrow = shiftDate(businessToday(), 1);
  await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: created.item.planId,
    effectiveFrom: tomorrow
  });
  assert.equal(await effectivePlan(env, 'client-1'), null);
  await assert.rejects(
    () => enforceWorkspacePlan(env, 'client-1', 'POST', '/api/contacts'),
    /no plan in effect/
  );
  await assert.rejects(
    () => enforceWorkspacePlan(env, 'client-1', 'GET', '/api/conversations'),
    /no plan in effect/
  );
  await enforceWorkspacePlan(env, 'client-1', 'GET', '/api/workspace');
  // Bootstrap stays available so the client can open Subscription after the plan ends.
  await enforceWorkspacePlan(env, 'client-1', 'GET', '/api/bootstrap');
  await enforceWorkspacePlan(env, 'client-1', 'GET', '/api/signup/billing');

  const today = businessToday();
  await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: created.item.planId,
    effectiveFrom: today
  });
  const active = await effectivePlan(env, 'client-1');
  assert.equal(active.name, 'Starter');
  assert.equal(active.effectiveFrom, today);
  await assert.rejects(
    () => enforceWorkspacePlan(env, 'client-1', 'POST', '/api/developer/api-keys'),
    /Developer API is not included/
  );
  await assert.rejects(
    () => enforceWorkspacePlan(env, 'client-1', 'POST', '/api/contacts'),
    /allows 1 contacts/
  );
  await enforceWorkspacePlan(env, 'client-1', 'GET', '/api/contacts');
  assert.equal(await effectivePlan(env, 'internal-1'), null);
  await enforceWorkspacePlan(env, 'internal-1', 'POST', '/api/contacts');

  await updatePlan(env, created.item.planId, { status: 'inactive' });
  await assert.rejects(
    () => assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
      planId: created.item.planId,
      effectiveFrom: shiftDate(today, 3)
    }),
    /Inactive plans cannot be applied/
  );
  assert.equal((await effectivePlan(env, 'client-1')).name, 'Starter');
});

test('tax amount and total follow the base amount and tax percent', async () => {
  assert.deepEqual(planPrice(100000, 1800), {
    currency: 'INR', baseAmount: '1000.00', taxPercent: '18.00', taxAmount: '180.00', totalAmount: '1180.00'
  });
  const env = await database();
  const created = await createPlan(env, { name: 'Basic', baseAmount: '1000.50', taxPercent: '18' });
  assert.equal(created.item.price.baseAmount, '1001.00');
  assert.equal(created.item.price.taxPercent, '18.00');
  assert.equal(created.item.price.taxAmount, '180.18');
  assert.equal(created.item.price.totalAmount, '1181.18');
  const updated = await updatePlan(env, created.item.planId, { taxPercent: '5' });
  assert.equal(updated.item.price.baseAmount, '1001.00');
  assert.equal(updated.item.price.taxAmount, '50.05');
  assert.equal(updated.item.price.totalAmount, '1051.05');
});

test('validity is counted from the date the plan takes effect', async () => {
  const today = businessToday();
  assert.equal(planValidThrough('2026-12-05', 14), '2026-12-18');
  assert.equal(planValidThrough('2026-12-05', null), '');
  assert.equal(periodValidThrough('2026-12-08', 1), '2027-01-08');
  assert.equal(addCalendarMonths('2026-01-31', 1), '2026-02-28');
  const env = await database();
  const trial = await createPlan(env, { name: 'Free trial', validityDays: 14, baseAmount: '0', taxPercent: '0' });
  assert.equal(trial.item.validityDays, 14);
  const open = await createPlan(env, { name: 'Growth' });
  assert.equal(open.item.validityDays, null);
  await assert.rejects(() => createPlan(env, { name: 'Bad', validityDays: 1.5 }), /whole number of days/);

  const endedOn = addCalendarDays(today, -14);
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days)
    VALUES ('ended-1','client-1',?1,?2,'2020-01-01T00:00:00.000Z','owner@example.com','',0)`)
    .bind(trial.item.planId, endedOn).run();
  assert.equal(await effectivePlan(env, 'client-1'), null);
  await assert.rejects(
    () => enforceWorkspacePlan(env, 'client-1', 'GET', '/api/contacts'),
    new RegExp(`Free trial plan ended on ${addCalendarDays(endedOn, 13)}`)
  );

  await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: trial.item.planId,
    effectiveFrom: today
  });
  const active = await effectivePlan(env, 'client-1');
  assert.equal(active.validityDays, 14);
  assert.equal(active.validThrough, addCalendarDays(today, 13));
  await enforceWorkspacePlan(env, 'client-1', 'GET', '/api/contacts');

  const shortened = await updatePlan(env, trial.item.planId, { validityDays: 7 });
  assert.equal(shortened.item.validityDays, 7);
  assert.equal((await effectivePlan(env, 'client-1')).validThrough, addCalendarDays(today, 6));
  const cleared = await updatePlan(env, trial.item.planId, { validityDays: '' });
  assert.equal(cleared.item.validityDays, null);
  assert.equal((await effectivePlan(env, 'client-1')).validThrough, '');
});

test('moving a plan up or down keeps that order everywhere the catalog is listed', async () => {
  const env = await database();
  const advanced = await createPlan(env, { name: 'Advanced' });
  const basic = await createPlan(env, { name: 'Basic' });
  await createPlan(env, { name: 'Free Trial' });
  const names = async () => (await listPlans(env)).items.map(item => item.name);
  assert.deepEqual(await names(), ['Advanced', 'Basic', 'Free Trial']);
  await movePlan(env, advanced.item.planId, { direction: 'down' });
  assert.deepEqual(await names(), ['Basic', 'Advanced', 'Free Trial']);
  await movePlan(env, 'missing', { direction: 'up' }).then(() => assert.fail('missing plan'), (error) => {
    assert.equal(error.status, 404);
  });
  const listed = await movePlan(env, basic.item.planId, { direction: 'up' });
  assert.deepEqual(listed.items.map(item => item.name), ['Basic', 'Advanced', 'Free Trial']);
});

test('billing periods store the discounted amount for the whole term', async () => {
  const env = await database();
  const created = await createPlan(env, {
    name: 'Growth',
    baseAmount: '199',
    taxPercent: '18',
    billingPeriods: true,
    quarterlyDiscount: '10',
    halfYearlyDiscount: '15',
    yearlyDiscount: '20'
  });
  const quarterly = created.item.periods.find(item => item.key === 'quarterly');
  const halfYearly = created.item.periods.find(item => item.key === 'halfyearly');
  const yearly = created.item.periods.find(item => item.key === 'yearly');
  assert.deepEqual(created.item.periods.map(item => item.key), ['monthly', 'quarterly', 'halfyearly', 'yearly']);
  assert.equal(quarterly.price.baseAmount, '537.00');
  assert.equal(quarterly.price.taxAmount, '96.66');
  assert.equal(quarterly.price.totalAmount, '633.66');
  assert.equal(quarterly.perMonthAmount, '179.00');
  assert.equal(quarterly.discountPercent, '10.00');
  assert.equal(quarterly.validityDays, 90);
  assert.equal(halfYearly.price.baseAmount, '1015.00');
  assert.equal(halfYearly.perMonthAmount, '169.00');
  assert.equal(halfYearly.discountPercent, '15.00');
  assert.equal(halfYearly.validityDays, 180);
  assert.equal(halfYearly.suffix, 'half year');
  assert.equal(yearly.price.baseAmount, '1910.00');
  assert.equal(yearly.validityDays, 365);

  const yearlyOnly = await updatePlan(env, created.item.planId, {
    offerMonthly: false,
    offerQuarterly: false,
    offerHalfYearly: false,
    offerYearly: true,
    yearlyDiscount: '20'
  });
  assert.deepEqual(yearlyOnly.item.periods.map(item => item.key), ['yearly']);
  assert.equal(yearlyOnly.item.periods[0].price.baseAmount, '1910.00');
  const unchanged = await updatePlan(env, created.item.planId, { status: 'active' });
  assert.deepEqual(unchanged.item.periods.map(item => item.key), ['yearly']);

  const halfOnly = await createPlan(env, {
    name: 'Half',
    baseAmount: '199',
    taxPercent: '18',
    offerMonthly: false,
    offerQuarterly: false,
    offerHalfYearly: true,
    offerYearly: false,
    halfYearlyDiscount: '15'
  });
  assert.deepEqual(halfOnly.item.periods.map(item => item.key), ['halfyearly']);
  assert.equal(halfOnly.item.periods[0].price.baseAmount, '1015.00');
  assert.equal(halfOnly.item.billingPeriods, true);
  const today = businessToday();
  await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: created.item.planId,
    periodKey: 'quarterly',
    effectiveFrom: today
  });
  const active = await effectivePlan(env, 'client-1');
  assert.equal(active.periodKey, 'quarterly');
  assert.equal(active.validThrough, periodValidThrough(today, 3));
  assert.equal(active.validityDays, active.validThrough ? (
    Math.round((Date.parse(`${active.validThrough}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000) + 1
  ) : 0);

  await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: created.item.planId,
    periodKey: 'monthly',
    effectiveFrom: today
  });
  const monthly = await effectivePlan(env, 'client-1');
  const monthlyAssignmentId = (await workspacePlanState(env, 'client-1')).current?.assignmentId;
  assert.ok(monthlyAssignmentId);
  const graceUntil = addCalendarDays(today, 4);
  await env.DB.prepare('UPDATE workspace_plans SET validity_days=?2 WHERE assignment_id=?1')
    .bind(monthlyAssignmentId, inclusiveDayCount(today, graceUntil)).run();
  const graceView = await effectivePlan(env, 'client-1');
  assert.equal(graceView.validThrough, graceUntil);
  assert.notEqual(graceView.validThrough, periodValidThrough(today, 1));
});

test('applying another plan keeps the earlier plan in the client history', async () => {
  const env = await database();
  const today = businessToday();
  const trial = await createPlan(env, { name: 'Free trial', validityDays: 14, baseAmount: '0', taxPercent: '0' });
  const basic = await createPlan(env, { name: 'Basic', baseAmount: '199', taxPercent: '18' });
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days)
    VALUES ('ended-1','client-1',?1,?2,'2020-01-01T00:00:00.000Z','owner@example.com','',0)`)
    .bind(trial.item.planId, addCalendarDays(today, -20)).run();
  const first = await workspacePlanState(env, 'client-1');
  assert.equal(first.history.length, 1);
  assert.equal(first.history[0].status, 'ended');
  await assert.rejects(
    () => assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
      planId: basic.item.planId,
      effectiveFrom: addCalendarDays(today, -1)
    }),
    /cannot start in the past/
  );
  await new Promise(resolve => setTimeout(resolve, 5));
  const second = await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: basic.item.planId,
    effectiveFrom: today
  });
  assert.equal(second.current.name, 'Basic');
  assert.deepEqual(second.history.map(item => `${item.name}:${item.status}`), ['Basic:in_effect', 'Free trial:ended']);
  await new Promise(resolve => setTimeout(resolve, 5));
  const replaced = await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: trial.item.planId,
    effectiveFrom: today
  });
  assert.equal(replaced.current.name, 'Free trial');
  assert.equal(replaced.history.length, 3);
  assert.equal(replaced.history.find(item => item.name === 'Basic').status, 'replaced');
  assert.equal((await effectivePlan(env, 'client-1')).name, 'Free trial');
});

test('a manually applied plan expires on its normal date counted from the start date', async () => {
  const env = await database();
  const today = businessToday();
  const start = addCalendarDays(today, 1);
  const basic = await createPlan(env, {
    name: 'Basic',
    baseAmount: '199',
    taxPercent: '18',
    billingPeriods: true
  });
  const applied = await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: basic.item.planId,
    periodKey: 'monthly',
    effectiveFrom: start
  });
  assert.equal(applied.scheduled.effectiveFrom, start);
  assert.equal(applied.scheduled.validThrough, periodValidThrough(start, 1));
  assert.equal(applied.scheduled.autoRenew, false);

  const defaulted = await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: basic.item.planId,
    effectiveFrom: start
  });
  assert.equal(defaulted.scheduled.periodKey, 'monthly');
  assert.equal(defaulted.scheduled.validThrough, periodValidThrough(start, 1));

  const trial = await createPlan(env, { name: 'Free trial', validityDays: 7, baseAmount: '0', taxPercent: '0' });
  const trialApplied = await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: trial.item.planId,
    effectiveFrom: today
  });
  assert.equal(trialApplied.current.validThrough, addCalendarDays(today, 6));
  assert.equal(trialApplied.current.autoRenew, false);
});

test('auto renew without payment applies only when an admin enables it', async () => {
  const env = await database();
  const today = businessToday();
  const basic = await createPlan(env, {
    name: 'Basic',
    baseAmount: '199',
    taxPercent: '18',
    billingPeriods: true
  });
  const ignored = await assignWorkspacePlan(env, { user: { email: 'client@example.com' } }, 'client-1', {
    planId: basic.item.planId,
    periodKey: 'monthly',
    effectiveFrom: today,
    autoRenew: true
  });
  assert.equal(ignored.current.autoRenew, false);

  const special = await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: basic.item.planId,
    periodKey: 'monthly',
    effectiveFrom: today,
    allowAutoRenew: true,
    autoRenew: true
  });
  assert.equal(special.current.autoRenew, true);
  assert.equal(special.current.validThrough, periodValidThrough(today, 1));

  const start = addCalendarDays(today, -40);
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days,auto_renew)
    VALUES ('renew-1','client-1',?1,?2,'2020-01-01T00:00:00.000Z','owner@example.com','monthly',?3,1)`)
    .bind(basic.item.planId, start, inclusiveDayCount(start, periodValidThrough(start, 1))).run();
  const renewed = await effectivePlan(env, 'client-1');
  assert.equal(renewed.name, 'Basic');
  assert.equal(renewed.autoRenew, true);
  assert.ok(renewed.effectiveFrom <= today);
  assert.ok(renewed.validThrough >= today);
  assert.equal(renewed.validThrough, periodValidThrough(renewed.effectiveFrom, 1));

  await env.DB.prepare(`DELETE FROM workspace_plans WHERE workspace_id='client-1'`).run();
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days,auto_renew)
    VALUES ('normal-1','client-1',?1,?2,'2020-01-01T00:00:00.000Z','client@example.com','monthly',?3,0)`)
    .bind(basic.item.planId, start, inclusiveDayCount(start, periodValidThrough(start, 1))).run();
  assert.equal(await effectivePlan(env, 'client-1'), null);
  const state = await workspacePlanState(env, 'client-1');
  assert.equal(state.history.length, 1);
  assert.equal(state.expired?.autoRenew, false);
  assert.equal((await renewDueAutoRenewals(env, 'client-1')).renewed, 0);
});

test('an earlier manual plan without a period still ends on the normal date from its start', async () => {
  const env = await database();
  const today = businessToday();
  const basic = await createPlan(env, {
    name: 'Basic',
    baseAmount: '199',
    taxPercent: '18',
    billingPeriods: true
  });
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days,auto_renew)
    VALUES ('open-1','client-1',?1,?2,'2020-01-01T00:00:00.000Z','owner@example.com','',0,0)`)
    .bind(basic.item.planId, today).run();
  const active = await effectivePlan(env, 'client-1');
  assert.equal(active.validThrough, periodValidThrough(today, 1));
  assert.equal(active.autoRenew, false);

  await env.DB.prepare(`DELETE FROM workspace_plans WHERE workspace_id='client-1'`).run();
  const start = addCalendarMonths(today, -2);
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days,auto_renew)
    VALUES ('open-2','client-1',?1,?2,'2020-01-01T00:00:00.000Z','owner@example.com','',0,0)`)
    .bind(basic.item.planId, start).run();
  assert.equal(await effectivePlan(env, 'client-1'), null);
  assert.equal((await workspacePlanState(env, 'client-1')).expired.validThrough, periodValidThrough(start, 1));
});

test('each billing period keeps its own invoice billing description', async () => {
  const env = await database();
  const created = await createPlan(env, {
    name: 'Basic',
    description: 'Optional plan note',
    baseAmount: '199',
    taxPercent: '18',
    billingPeriods: true,
    monthlyBillingDescription: 'Helixcer Chat Basic Plan - Monthly',
    quarterlyBillingDescription: 'Helixcer Chat Basic Plan - Quarterly',
    halfYearlyBillingDescription: 'Helixcer Chat Basic Plan - Half yearly',
    yearlyBillingDescription: 'Helixcer Chat Basic Plan - Yearly'
  });
  assert.equal(created.item.description, 'Optional plan note');
  assert.deepEqual(created.item.periods.map(item => item.billingDescription), [
    'Helixcer Chat Basic Plan - Monthly',
    'Helixcer Chat Basic Plan - Quarterly',
    'Helixcer Chat Basic Plan - Half yearly',
    'Helixcer Chat Basic Plan - Yearly'
  ]);
  const kept = await updatePlan(env, created.item.planId, {
    offerMonthly: true,
    offerQuarterly: true,
    offerHalfYearly: true,
    offerYearly: true,
    quarterlyDiscount: '0',
    halfYearlyDiscount: '0',
    yearlyDiscount: '0',
    monthlyBillingDescription: 'Monthly subscription'
  });
  assert.equal(kept.item.periods.find(item => item.key === 'monthly').billingDescription, 'Monthly subscription');
  assert.equal(kept.item.periods.find(item => item.key === 'quarterly').billingDescription, 'Helixcer Chat Basic Plan - Quarterly');
  const listed = await listPlans(env);
  assert.equal(listed.items[0].periods.find(item => item.key === 'yearly').billingDescription, 'Helixcer Chat Basic Plan - Yearly');
  await assert.rejects(
    () => updatePlan(env, created.item.planId, {
      offerMonthly: true,
      offerQuarterly: true,
      offerHalfYearly: true,
      offerYearly: true,
      monthlyBillingDescription: 'x'.repeat(501)
    }),
    /Billing description must be 500 characters or fewer/
  );
});

test('a client cannot downgrade while the current plan is still valid', async () => {
  const env = await database();
  const today = businessToday();
  const basic = await createPlan(env, { name: 'Basic', baseAmount: '199', taxPercent: '18', billingPeriods: true });
  const growth = await createPlan(env, { name: 'Growth', baseAmount: '499', taxPercent: '18', billingPeriods: true });
  const trial = await createPlan(env, { name: 'Free trial', validityDays: 7, baseAmount: '0', taxPercent: '0' });
  await assignWorkspacePlan(env, { user: { email: 'client@example.com' } }, 'client-1', {
    planId: growth.item.planId,
    periodKey: 'monthly',
    effectiveFrom: today,
    clientChoice: true
  });
  await assert.rejects(
    () => assignWorkspacePlan(env, { user: { email: 'client@example.com' } }, 'client-1', {
      planId: basic.item.planId,
      periodKey: 'monthly',
      effectiveFrom: today,
      clientChoice: true
    }),
    /Cancel the current plan first/
  );
  await assert.rejects(
    () => assignWorkspacePlan(env, { user: { email: 'client@example.com' } }, 'client-1', {
      planId: trial.item.planId,
      effectiveFrom: today,
      clientChoice: true
    }),
    /Cancel the current plan first/
  );
  assert.equal((await effectivePlan(env, 'client-1')).name, 'Growth');

  const upgraded = await assignWorkspacePlan(env, { user: { email: 'client@example.com' } }, 'client-1', {
    planId: growth.item.planId,
    periodKey: 'yearly',
    effectiveFrom: today,
    clientChoice: true
  });
  assert.equal(upgraded.current.periodKey, 'yearly');

  const adminLower = await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: basic.item.planId,
    periodKey: 'monthly',
    effectiveFrom: today
  });
  assert.equal(adminLower.current.name, 'Basic');

  await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: growth.item.planId,
    periodKey: 'monthly',
    effectiveFrom: today
  });
  const start = addCalendarDays(today, -40);
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days)
    VALUES ('ended-growth','client-1',?1,?2,'2020-01-01T00:00:00.000Z','owner@example.com','monthly',?3)`)
    .bind(growth.item.planId, start, inclusiveDayCount(start, periodValidThrough(start, 1))).run();
  await env.DB.prepare(`DELETE FROM workspace_plans WHERE workspace_id='client-1' AND assignment_id<>'ended-growth'`).run();
  assert.equal(await effectivePlan(env, 'client-1'), null);
  const later = await assignWorkspacePlan(env, { user: { email: 'client@example.com' } }, 'client-1', {
    planId: basic.item.planId,
    periodKey: 'monthly',
    effectiveFrom: today,
    clientChoice: true
  });
  assert.equal(later.current.name, 'Basic');
});

test('a returning trial receives only the unused remainder of its days', async () => {
  const env = await database();
  const today = businessToday();
  const trial = await createPlan(env, { name: 'Free trial', validityDays: 7, baseAmount: '0', taxPercent: '0' });
  const paid = await createPlan(env, { name: 'Growth', baseAmount: '499', taxPercent: '18', billingPeriods: true });
  const first = await assignWorkspacePlan(env, { user: { email: 'client@example.com' } }, 'client-1', {
    planId: trial.item.planId,
    effectiveFrom: today,
    clientChoice: true
  });
  assert.equal(first.current.validityDays, 7);
  assert.equal(first.current.validThrough, addCalendarDays(today, 6));

  const trialStart = addCalendarDays(today, -10);
  const paidStart = addCalendarDays(today, -7);
  await env.DB.prepare(`DELETE FROM workspace_plans WHERE workspace_id='client-1'`).run();
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days)
    VALUES ('trial-used','client-1',?1,?2,'2020-01-01T00:00:00.000Z','client@example.com','',7)`)
    .bind(trial.item.planId, trialStart).run();
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days)
    VALUES ('paid-ended','client-1',?1,?2,'2020-01-02T00:00:00.000Z','client@example.com','monthly',2)`)
    .bind(paid.item.planId, paidStart).run();
  assert.equal(await remainingTrialDays(env, 'client-1', trial.item.planId), 4);
  assert.equal(await effectivePlan(env, 'client-1'), null);

  const again = await assignWorkspacePlan(env, { user: { email: 'client@example.com' } }, 'client-1', {
    planId: trial.item.planId,
    effectiveFrom: today,
    clientChoice: true
  });
  assert.equal(again.current.validityDays, 4);
  assert.equal(again.current.validThrough, addCalendarDays(today, 3));

  await env.DB.prepare(`DELETE FROM workspace_plans WHERE workspace_id='client-1'`).run();
  await env.DB.prepare(`INSERT INTO workspace_plans
      (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days)
    VALUES ('trial-full','client-1',?1,?2,'2020-01-01T00:00:00.000Z','client@example.com','',7)`)
    .bind(trial.item.planId, addCalendarDays(today, -8)).run();
  assert.equal(await remainingTrialDays(env, 'client-1', trial.item.planId), 0);
  await assert.rejects(
    () => assignWorkspacePlan(env, { user: { email: 'client@example.com' } }, 'client-1', {
      planId: trial.item.planId,
      effectiveFrom: today,
      clientChoice: true
    }),
    /already been used/
  );
});

test('custom automations plan feature and limit are enforced on save count', async () => {
  const env = await database();
  const created = await createPlan(env, {
    name: 'Automation Pro',
    features: { chat: true, automation: true, customAutomations: true },
    limits: { customAutomations: 2 }
  });
  assert.equal(created.item.features.customAutomations, true);
  assert.equal(created.item.limits.customAutomations, 2);

  const today = businessToday();
  await assignWorkspacePlan(env, { user: { email: 'owner@example.com' } }, 'client-1', {
    planId: created.item.planId,
    effectiveFrom: today
  });

  await assertCustomAutomationPlanAccess(env, 'client-1', 2);
  await assert.rejects(
    () => assertCustomAutomationPlanAccess(env, 'client-1', 3),
    /allows 2 custom automations/
  );

  await updatePlan(env, created.item.planId, {
    name: 'Automation Pro',
    features: { chat: true, automation: true, customAutomations: false },
    limits: { customAutomations: 2 }
  });
  await assert.rejects(
    () => assertCustomAutomationPlanAccess(env, 'client-1', 1),
    /Custom automations is not included/
  );
});

test('plan migration creates the catalog tables', async () => {
  const sql = await readFile(new URL('../migrations/0037_plans.sql', import.meta.url), 'utf8');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS plans/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS workspace_plans/);
  assert.match(sql, /effective_from/);
});

function shiftDate(date, days) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}
