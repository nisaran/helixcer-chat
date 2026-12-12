import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { loginWithPassword } from '../src/auth.js';
import { createPlan } from '../src/plans.js';
import {
  chooseSignupPlan, listPublicPlans, signupBilling, startSignup, verifySignup, PAID_PLAN_SUPPORT_URL
} from '../src/signup.js';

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
  sqlite.exec(`
    CREATE TABLE users (
      user_id TEXT PRIMARY KEY,
      google_sub TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      email_verified INTEGER NOT NULL DEFAULT 0,
      password_hash TEXT,
      phone TEXT NOT NULL DEFAULT '',
      address_line1 TEXT NOT NULL DEFAULT '',
      address_line2 TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      postal_code TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      last_login_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE workspaces (
      workspace_id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      registered_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      kind TEXT NOT NULL DEFAULT 'internal',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE memberships (
      membership_id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT NOT NULL,
      allowed_channel_ids_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE sessions (
      session_id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL,
      user_id TEXT NOT NULL,
      workspace_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      session_type TEXT,
      device_id TEXT
    );
    CREATE TABLE audit_log (
      audit_id TEXT PRIMARY KEY,
      actor TEXT,
      action TEXT,
      target_type TEXT,
      target_id TEXT,
      details_json TEXT,
      timestamp TEXT,
      workspace_id TEXT,
      actor_user_id TEXT,
      actor_email TEXT
    );
  `);
  sqlite.exec(await readFile(new URL('../migrations/0037_plans.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0038_plan_price.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0039_plan_validity.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0040_public_signup.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0042_plan_periods.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0043_plan_history.sql', import.meta.url), 'utf8'));
  const sent = [];
  return {
    sent,
    APP_ORIGIN: 'https://app.chat.helixcer.com',
    EMAIL_FROM: 'Helixcer Chat <noreply@mail.helixcer.com>',
    EMAIL: { async send(message) { sent.push(message); return { messageId: 'mail-1' }; } },
    DB: {
      prepare(sql) { return new TestD1Statement(sqlite.prepare(sql)); },
      async batch(statements) {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        return results;
      }
    }
  };
}

function confirmationFromEmail(message) {
  const text = message.text || '';
  const otp = text.match(/Confirmation code: (\d{6})/)?.[1] || '';
  const token = text.match(/verify=([a-f0-9]+)/)?.[1] || '';
  return { otp, token };
}

test('a public signup stays inactive until the email link or code is confirmed', async () => {
  const env = await database();
  const started = await startSignup(env, {
    name: 'Nisar Ahammed',
    email: 'owner@example.com',
    companyName: 'Acme Traders',
    password: 'correct-horse'
  });
  assert.equal(started.email, 'owner@example.com');
  assert.equal(env.sent.length, 1);
  assert.equal(env.sent[0].to, 'owner@example.com');
  assert.match(env.sent[0].from.email || env.sent[0].from, /noreply@mail\.helixcer\.com/);
  const { otp, token } = confirmationFromEmail(env.sent[0]);
  assert.match(otp, /^\d{6}$/);
  assert.ok(token);
  const stored = await env.DB.prepare('SELECT password_hash, token_hash, otp_hash FROM signup_verifications').first();
  assert.equal(stored.password_hash.includes('correct-horse'), false);
  assert.equal(stored.token_hash.includes(token), false);
  assert.equal(stored.otp_hash.includes(otp), false);
  await assert.rejects(
    () => loginWithPassword(env, { email: 'owner@example.com', password: 'correct-horse' }),
    /Confirm your email before signing in/
  );

  await verifySignup(env, { token });
  const session = await loginWithPassword(env, { email: 'owner@example.com', password: 'correct-horse' });
  assert.equal(session.me.user.email, 'owner@example.com');
  assert.equal(session.me.workspace.name, 'Acme Traders');
  const choice = await env.DB.prepare('SELECT plan_choice, kind FROM workspaces').first();
  assert.equal(choice.kind, 'client');
  assert.equal(choice.plan_choice, 'required');
  await assert.rejects(() => verifySignup(env, { token }), /invalid or expired/);
});

test('a zero-amount plan starts immediately and a paid plan goes to support', async () => {
  const env = await database();
  await startSignup(env, {
    name: 'Asha Rao', email: 'asha@example.com', companyName: 'Rao Stores', password: 'store-pass'
  });
  const { otp } = confirmationFromEmail(env.sent[0]);
  await verifySignup(env, { email: 'asha@example.com', otp });
  const session = await loginWithPassword(env, { email: 'asha@example.com', password: 'store-pass' });
  const free = await createPlan(env, { name: 'Free trial', validityDays: 14, baseAmount: '0', taxPercent: '0' });
  const paid = await createPlan(env, { name: 'Growth', baseAmount: '1000', taxPercent: '18' });
  const listed = await listPublicPlans(env);
  assert.deepEqual(listed.items.map(item => item.name), ['Free trial', 'Growth']);
  assert.equal(listed.items[0].features.find(feature => feature.key === 'chat').enabled, true);
  assert.equal(listed.items[0].limits.find(limit => limit.key === 'members').value, null);

  const principal = {
    user: { email: 'asha@example.com' },
    workspace: { workspaceId: session.me.workspace.workspaceId }
  };
  const paidChoice = await chooseSignupPlan(env, principal, { planId: paid.item.planId });
  assert.equal(paidChoice.activated, false);
  assert.equal(paidChoice.redirect, PAID_PLAN_SUPPORT_URL);
  const waiting = await signupBilling(env, principal.workspace.workspaceId);
  assert.equal(waiting.subscription.status, 'pending_support');
  assert.equal(waiting.subscription.planName, 'Growth');
  assert.equal(waiting.billing.totalAmount, '1180.00');
  assert.equal(waiting.supportUrl, PAID_PLAN_SUPPORT_URL);

  const termed = await createPlan(env, {
    name: 'Termed',
    baseAmount: '199',
    taxPercent: '18',
    billingPeriods: true,
    quarterlyDiscount: '10',
    yearlyDiscount: '20'
  });
  const quarter = await chooseSignupPlan(env, principal, { planId: termed.item.planId, periodKey: 'quarterly' });
  assert.equal(quarter.activated, false);
  assert.equal(quarter.period.key, 'quarterly');
  const quoted = await signupBilling(env, principal.workspace.workspaceId);
  assert.equal(quoted.subscription.status, 'pending_support');
  assert.equal(quoted.subscription.pendingPlanId, termed.item.planId);
  assert.equal(quoted.subscription.periodLabel, 'Quarterly');
  assert.equal(quoted.billing.baseAmount, '537.00');

  const half = await chooseSignupPlan(env, principal, { planId: termed.item.planId, periodKey: 'halfyearly' });
  assert.equal(half.period.label, 'Half yearly');
  assert.equal(half.period.validityDays, 180);
  const halfQuoted = await signupBilling(env, principal.workspace.workspaceId);
  assert.equal(halfQuoted.subscription.periodLabel, 'Half yearly');
  assert.equal(halfQuoted.subscription.validityDays, 180);

  const started = await chooseSignupPlan(env, principal, { planId: free.item.planId });
  assert.equal(started.activated, true);
  const billing = await signupBilling(env, principal.workspace.workspaceId);
  assert.equal(billing.subscription.status, 'active');
  assert.equal(billing.subscription.planId, free.item.planId);
  assert.equal(billing.subscription.planName, 'Free trial');
  assert.equal(billing.subscription.autoRenew, false);
  assert.equal(billing.billing.totalAmount, '0.00');
  assert.ok(billing.subscription.validThrough);

  const change = await chooseSignupPlan(env, principal, { planId: paid.item.planId });
  assert.equal(change.activated, false);
  assert.equal(change.redirect, PAID_PLAN_SUPPORT_URL);
  const changed = await signupBilling(env, principal.workspace.workspaceId);
  assert.equal(changed.subscription.status, 'active');
  assert.equal(changed.subscription.planName, 'Free trial');
  assert.equal(changed.subscription.pendingPlanName, 'Growth');
  assert.equal(changed.subscription.pendingPlanId, paid.item.planId);
});
