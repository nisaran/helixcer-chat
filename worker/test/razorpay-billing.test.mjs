import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { businessToday, effectivePlan, inclusiveDayCount, periodValidThrough } from '../src/plans.js';
import {
  BILLING_GRACE_DAYS,
  calendarDaysRemaining,
  handleRazorpayBillingWebhook,
  razorpaySubscriptionCycleDates,
  razorpayUnixToBusinessDate,
  subscriptionRowPriority,
  suspendExpiredBillingGrace,
  totalCountForPeriod,
  applyUnusedBaseCredit,
  creditedSubscriptionCreateFields,
  creditedSubscriptionStartAt,
  firstPaymentRefundPaise,
  firstPaymentSubscriptionFields,
  unusedBalancePaise,
  unusedBalanceRefundPaise,
  verifyCheckoutSignature,
  verifyWebhookSignature,
  workspaceBillingComplete
} from '../src/razorpay-billing.js';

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

class TestD1 {
  constructor(sqlite) {
    this.sqlite = sqlite;
  }
  prepare(sql) { return new TestD1Statement(this.sqlite.prepare(sql)); }
  async batch(statements) {
    for (const statement of statements) await statement.run();
    return statements.map(() => ({ success: true }));
  }
}

async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return [...new Uint8Array(signature)].map(byte => byte.toString(16).padStart(2, '0')).join('');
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
  sqlite.exec(`
    CREATE TABLE workspaces (
      workspace_id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      plan_choice TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE sessions (
      session_id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      revoked_at TEXT
    );
  `);
  const now = new Date().toISOString();
  sqlite.prepare(`INSERT INTO plans
    (plan_id,name,status,features_json,limits_json,notes,created_at,updated_at,base_amount_paise,tax_rate_bps,validity_days,sort_order)
    VALUES ('plan-basic','Basic','active','{}','{}','',?,?,19900,1800,0,1)`).run(now, now);
  sqlite.prepare(`INSERT INTO plan_periods
    (period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order,razorpay_plan_id)
    VALUES ('period-q','plan-basic','quarterly',3,1000,53700,0,'plan_U9EflVHGyB7zAT')`).run();
  sqlite.prepare(`INSERT INTO workspaces (workspace_id,kind,name,status,plan_choice,updated_at)
    VALUES ('ws-1','client','Acme','active','',?)`).run(now);
  return { env: { DB: new TestD1(sqlite), RAZORPAY_API_KEY: 'rzp_test', RAZORPAY_API_SECRET: 'api_secret', RAZORPAY_WEBHOOK_SECRET: 'hook_secret' }, sqlite };
}

test('billing period total_count covers about ten years', () => {
  assert.equal(totalCountForPeriod('monthly'), 120);
  assert.equal(totalCountForPeriod('quarterly'), 40);
  assert.equal(totalCountForPeriod('yearly'), 10);
});

test('unused balance is prorated from remaining validity days', () => {
  assert.equal(calendarDaysRemaining('2026-12-01', '2026-12-10'), 10);
  assert.equal(unusedBalancePaise({ periodTotalPaise: 10000, validityDays: 100, remainingDays: 40 }), 4000);
  assert.equal(unusedBalancePaise({ periodBasePaise: 19900, validityDays: 32, remainingDays: 29 }), 18034);
  assert.equal(unusedBalancePaise({ periodTotalPaise: 19900, validityDays: 90, remainingDays: 0 }), 0);
  assert.equal(unusedBalancePaise({ periodTotalPaise: 0, validityDays: 7, remainingDays: 7 }), 0);
});

test('unused base credit is deducted before GST is added', () => {
  const unusedBase = unusedBalancePaise({ periodBasePaise: 19900, validityDays: 32, remainingDays: 29 });
  const credited = applyUnusedBaseCredit({
    basePaise: 39900,
    taxRateBps: 1800,
    creditBasePaise: unusedBase
  });
  assert.equal(credited.appliedCreditPaise, 18034);
  assert.equal(credited.taxablePaise, 21866);
  assert.equal(credited.taxPaise, 3936);
  assert.equal(credited.payablePaise, 25802);
  assert.equal(credited.fullTotalPaise, 47082);
  assert.equal(credited.refundPaise, 21280);

  const sample = applyUnusedBaseCredit({
    basePaise: 39900,
    taxRateBps: 1800,
    creditBasePaise: 10000
  });
  assert.equal(sample.taxablePaise, 29900);
  assert.equal(sample.taxPaise, 5382);
  assert.equal(sample.payablePaise, 35282);

  const covered = applyUnusedBaseCredit({
    basePaise: 39900,
    taxRateBps: 1800,
    creditBasePaise: 50000
  });
  assert.equal(covered.taxablePaise, 0);
  assert.equal(covered.taxPaise, 0);
  assert.equal(covered.payablePaise, 0);
});

test('first Razorpay payment is always the checkout amount payable', () => {
  const credited = firstPaymentSubscriptionFields({
    periodKey: 'monthly',
    payablePaise: 25802,
    fromDate: '2026-12-11'
  });
  assert.equal(credited.addons[0].item.amount, 25802);
  assert.equal(credited.addons[0].item.name, 'Amount payable');
  assert.equal(credited.addons[0].item.currency, 'INR');
  assert.equal(credited.start_at, creditedSubscriptionStartAt('monthly', '2026-12-11'));
  assert.equal(credited.start_at, Math.floor(Date.parse('2027-01-11T00:00:00+05:30') / 1000));

  const full = firstPaymentSubscriptionFields({
    periodKey: 'monthly',
    payablePaise: 47082,
    fromDate: '2026-12-11'
  });
  assert.equal(full.addons[0].item.amount, 47082);
  assert.equal(full.start_at, credited.start_at);
  assert.deepEqual(firstPaymentSubscriptionFields({
    periodKey: 'monthly',
    payablePaise: 0,
    fromDate: '2026-12-11'
  }), {});
  assert.equal(creditedSubscriptionCreateFields({
    periodKey: 'quarterly',
    payablePaise: 12000,
    fromDate: '2026-12-11'
  }).addons[0].item.amount, 12000);
  assert.equal(firstPaymentRefundPaise({ paidPaise: 25802, payablePaise: 25802 }), 0);
  assert.equal(firstPaymentRefundPaise({ paidPaise: 47082, payablePaise: 25802 }), 21280);
  assert.equal(firstPaymentRefundPaise({ paidPaise: 47082, payablePaise: 47082 }), 0);
  assert.equal(unusedBalanceRefundPaise({ paidPaise: 25802, payablePaise: 25802, refundPaise: 21280 }), 0);
  assert.equal(unusedBalanceRefundPaise({ paidPaise: 47082, payablePaise: 25802, refundPaise: 21280 }), 21280);
});

test('paid subscriptions require complete workspace billing details', () => {
  assert.equal(workspaceBillingComplete({}), false);
  assert.equal(workspaceBillingComplete({
    billingName: 'Nisar',
    registeredName: 'Helixcer',
    phone: '+919876543210',
    addressLine1: '12 MG Road',
    city: 'Bengaluru',
    state: 'KA',
    postalCode: '560001',
    country: 'India'
  }), true);
  assert.equal(workspaceBillingComplete({
    billingName: 'Nisar',
    registeredName: 'Helixcer',
    phone: '',
    addressLine1: '12 MG Road',
    city: 'Bengaluru',
    state: 'KA',
    postalCode: '560001',
    country: 'India'
  }), false);
});

test('an active paid subscription row wins over a newer created checkout', () => {
  const active = subscriptionRowPriority({
    status: 'active',
    current_start: '1',
    current_end: '2',
    updated_at: '2026-12-08T00:00:00.000Z'
  });
  const created = subscriptionRowPriority({
    status: 'created',
    updated_at: '2026-12-09T00:00:00.000Z'
  });
  assert.ok(active > created);
});

test('Razorpay billing-cycle start lines up with the monthly renewal anniversary', () => {
  const cycleStartUnix = Math.floor(Date.parse('2026-12-08T19:07:46+05:30') / 1000);
  assert.equal(razorpayUnixToBusinessDate(cycleStartUnix), '2026-12-08');
  const { cycleStart } = razorpaySubscriptionCycleDates({ current_start: cycleStartUnix });
  assert.equal(periodValidThrough(cycleStart, 1), '2027-01-08');
});

test('checkout and webhook signatures verify with HMAC SHA256', async () => {
  const env = {
    RAZORPAY_API_KEY: 'rzp_test',
    RAZORPAY_API_SECRET: 'api_secret',
    RAZORPAY_WEBHOOK_SECRET: 'hook_secret'
  };
  const paymentId = 'pay_123';
  const subscriptionId = 'sub_123';
  const checkoutSignature = await hmacHex('api_secret', `${paymentId}|${subscriptionId}`);
  assert.equal(await verifyCheckoutSignature(env, { paymentId, subscriptionId, signature: checkoutSignature }), true);
  assert.equal(await verifyCheckoutSignature(env, { paymentId, subscriptionId, signature: 'bad' }), false);

  const body = '{"event":"subscription.activated"}';
  const webhookSignature = await hmacHex('hook_secret', body);
  assert.equal(await verifyWebhookSignature(env, body, webhookSignature), true);
  assert.equal(await verifyWebhookSignature(env, body, 'bad'), false);
});

test('activated webhook assigns the plan, and expired grace blocks the workspace without suspending', async () => {
  const { env, sqlite } = await database();
  const now = new Date().toISOString();
  sqlite.prepare(`INSERT INTO workspace_subscriptions
    (subscription_row_id,workspace_id,plan_id,period_key,razorpay_plan_id,razorpay_subscription_id,
     status,grace_until,current_start,current_end,last_payment_id,created_at,updated_at)
    VALUES ('row-1','ws-1','plan-basic','quarterly','plan_U9EflVHGyB7zAT','sub_live',
            'created','','','','',?,?)`).run(now, now);

  const body = JSON.stringify({
    event: 'subscription.activated',
    payload: {
      subscription: {
        entity: {
          id: 'sub_live',
          status: 'active',
          current_start: 1,
          current_end: 2,
          notes: { workspace_id: 'ws-1', plan_id: 'plan-basic', period_key: 'quarterly' }
        }
      }
    }
  });
  const signature = await hmacHex('hook_secret', body);
  const request = new Request('https://api.chat.helixcer.com/webhooks/razorpay/billing', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': signature },
    body
  });
  const activated = await handleRazorpayBillingWebhook(env, request);
  assert.equal(activated.ok, true);
  const assignment = sqlite.prepare(`SELECT plan_id, period_key, validity_days FROM workspace_plans WHERE workspace_id='ws-1'`).get();
  assert.equal(assignment.plan_id, 'plan-basic');
  assert.equal(assignment.period_key, 'quarterly');
  const today = businessToday();
  assert.equal(
    assignment.validity_days,
    inclusiveDayCount(today, periodValidThrough(today, 3))
  );

  const yesterday = (() => {
    const [y, m, d] = businessToday().split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  })();
  sqlite.prepare(`UPDATE workspace_subscriptions SET status='pending', grace_until=? WHERE razorpay_subscription_id='sub_live'`)
    .run(yesterday);
  const blocked = await suspendExpiredBillingGrace(env);
  assert.equal(blocked.blocked, 1);
  assert.equal(blocked.suspended, 0);
  const workspace = sqlite.prepare(`SELECT status, plan_choice FROM workspaces WHERE workspace_id='ws-1'`).get();
  assert.equal(workspace.status, 'active');
  assert.equal(workspace.plan_choice, 'required');
  assert.equal(
    sqlite.prepare(`SELECT grace_until FROM workspace_subscriptions WHERE razorpay_subscription_id='sub_live'`).get().grace_until,
    ''
  );
  assert.equal(await effectivePlan(env, 'ws-1'), null);
  assert.equal(BILLING_GRACE_DAYS, 4);
});

test('expired grace on an old cancelled subscription does not suspend a recovered workspace', async () => {
  const { env, sqlite } = await database();
  const now = new Date().toISOString();
  const yesterday = (() => {
    const [y, m, d] = businessToday().split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  })();
  sqlite.prepare(`INSERT INTO workspace_subscriptions
    (subscription_row_id,workspace_id,plan_id,period_key,razorpay_plan_id,razorpay_subscription_id,
     status,grace_until,current_start,current_end,last_payment_id,created_at,updated_at)
    VALUES ('row-old','ws-1','plan-basic','quarterly','plan_U9EflVHGyB7zAT','sub_old',
            'cancelled',?,'','','',?,?)`).run(yesterday, now, now);
  sqlite.prepare(`INSERT INTO workspace_subscriptions
    (subscription_row_id,workspace_id,plan_id,period_key,razorpay_plan_id,razorpay_subscription_id,
     status,grace_until,current_start,current_end,last_payment_id,created_at,updated_at)
    VALUES ('row-new','ws-1','plan-basic','quarterly','plan_U9EflVHGyB7zAT','sub_new',
            'active','','1','2','pay_1',?,?)`).run(now, now);

  const result = await suspendExpiredBillingGrace(env);
  assert.equal(result.suspended, 0);
  assert.equal(sqlite.prepare(`SELECT status FROM workspaces WHERE workspace_id='ws-1'`).get().status, 'active');
  assert.equal(
    sqlite.prepare(`SELECT grace_until FROM workspace_subscriptions WHERE razorpay_subscription_id='sub_old'`).get().grace_until,
    ''
  );
});
