import {
  BILLING_PERIODS,
  addCalendarDays,
  assertClientPlanChangeAllowed,
  assignWorkspacePlan,
  businessToday,
  effectivePlan,
  endWorkspacePlanAccess,
  inclusiveDayCount,
  periodValidThrough,
  planPrice
} from './plans.js';
import { getBillingConfig } from './billing-config.js';
import { invoiceGstComponents, issueWorkspaceInvoice } from './subscription-invoices.js';

export const BILLING_GRACE_DAYS = 4;
const RAZORPAY_API = 'https://api.razorpay.com/v1';

/** Razorpay subscription timestamps are Unix seconds; plan dates use Asia/Kolkata calendar days. */
export function razorpayUnixToBusinessDate(value) {
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  return businessToday(new Date(seconds * 1000));
}

export function razorpaySubscriptionCycleDates(source) {
  const cycleStart = razorpayUnixToBusinessDate(source?.current_start);
  const cycleEnd = razorpayUnixToBusinessDate(source?.current_end);
  return { cycleStart, cycleEnd };
}

export function calendarDaysRemaining(today, validThrough) {
  if (!today || !validThrough || String(validThrough) < String(today)) return 0;
  const start = Date.parse(`${today}T00:00:00Z`);
  const end = Date.parse(`${validThrough}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.round((end - start) / 86400000) + 1;
}

export function unusedBalancePaise({ periodTotalPaise, periodBasePaise, validityDays, remainingDays }) {
  const total = Math.max(0, Math.round(Number(periodBasePaise ?? periodTotalPaise) || 0));
  const days = Math.max(0, Math.round(Number(validityDays) || 0));
  const left = Math.max(0, Math.min(days, Math.round(Number(remainingDays) || 0)));
  if (!total || !days || !left) return 0;
  return Math.round(total * left / days);
}

/** Deduct unused base credit from the new plan base, then add GST on the remainder. */
export function applyUnusedBaseCredit({ basePaise, taxRateBps, creditBasePaise }) {
  const base = Math.max(0, Math.round(Number(basePaise) || 0));
  const credit = Math.max(0, Math.round(Number(creditBasePaise) || 0));
  const appliedCreditPaise = Math.min(credit, base);
  const taxablePaise = Math.max(0, base - appliedCreditPaise);
  const rate = Math.max(0, Number(taxRateBps) || 0);
  const taxPaise = Math.round(taxablePaise * rate / 10000);
  const fullTaxPaise = Math.round(base * rate / 10000);
  const payablePaise = taxablePaise + taxPaise;
  const fullTotalPaise = base + fullTaxPaise;
  return {
    appliedCreditPaise,
    taxablePaise,
    taxPaise,
    payablePaise,
    fullTotalPaise,
    refundPaise: appliedCreditPaise > 0 ? Math.max(0, fullTotalPaise - payablePaise) : 0
  };
}

function amountFromPaise(paise) {
  const abs = Math.abs(Math.round(Number(paise) || 0));
  return `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** Refund only when Razorpay collected more than the credited amount payable. */
export function unusedBalanceRefundPaise({ paidPaise, payablePaise, refundPaise }) {
  const paid = Math.max(0, Math.round(Number(paidPaise) || 0));
  const payable = Math.max(0, Math.round(Number(payablePaise) || 0));
  const refund = Math.max(0, Math.round(Number(refundPaise) || 0));
  if (!(paid > payable) || !(refund > 0)) return 0;
  return Math.min(refund, paid - payable, paid);
}

/** Unix seconds for midnight Asia/Kolkata on the next billing anniversary. */
export function creditedSubscriptionStartAt(periodKey, fromDate = businessToday()) {
  const period = periodCatalog(periodKey);
  const renewalDate = periodValidThrough(fromDate, period?.months || 1);
  return Math.floor(Date.parse(`${renewalDate}T00:00:00+05:30`) / 1000);
}

/** Refund any first payment that Razorpay collected above the amount payable. */
export function firstPaymentRefundPaise({ paidPaise, payablePaise }) {
  const paid = Math.max(0, Math.round(Number(paidPaise) || 0));
  const payable = Math.max(0, Math.round(Number(payablePaise) || 0));
  return paid > payable ? paid - payable : 0;
}

/**
 * The first Razorpay payment is always the checkout amount payable.
 * A future start plus that upfront amount charges it now, then the plan amount
 * from the next renewal.
 */
export function firstPaymentSubscriptionFields({
  periodKey,
  payablePaise,
  fromDate = businessToday()
} = {}) {
  const payable = Math.max(0, Math.round(Number(payablePaise) || 0));
  if (!(payable > 0)) return {};
  return {
    start_at: creditedSubscriptionStartAt(periodKey, fromDate),
    addons: [{
      item: {
        name: 'Amount payable',
        amount: payable,
        currency: 'INR'
      }
    }]
  };
}

export function creditedSubscriptionCreateFields(options = {}) {
  return firstPaymentSubscriptionFields(options);
}

export function creditedPlanPrice(basePaise, taxRateBps, creditBasePaise) {
  const applied = applyUnusedBaseCredit({ basePaise, taxRateBps, creditBasePaise });
  const rate = Math.max(0, Number(taxRateBps) || 0);
  return {
    ...applied,
    baseAmount: amountFromPaise(applied.taxablePaise),
    taxPercent: `${Math.floor(rate / 100)}.${String(rate % 100).padStart(2, '0')}`,
    taxAmount: amountFromPaise(applied.taxPaise),
    totalAmount: amountFromPaise(applied.payablePaise)
  };
}

function formatPaise(paise) {
  const abs = Math.abs(Math.round(Number(paise) || 0));
  return `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

function billingError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function missingTable(error) {
  return /no such table|no such column/i.test(String(error?.message || error));
}

function periodCatalog(key) {
  return BILLING_PERIODS.find(item => item.key === key) || null;
}

export function totalCountForPeriod(periodKey) {
  const period = periodCatalog(periodKey);
  if (!period) return 120;
  // Keep renewals open for ~10 years; cancel/halt ends access via webhooks + grace.
  return Math.max(1, Math.round(120 / period.months));
}

function apiKey(env) {
  return String(env.RAZORPAY_API_KEY || '').trim();
}

function apiSecret(env) {
  return String(env.RAZORPAY_API_SECRET || '').trim();
}

function webhookSecret(env) {
  return String(env.RAZORPAY_WEBHOOK_SECRET || '').trim();
}

function requireRazorpayConfig(env) {
  if (!apiKey(env) || !apiSecret(env)) {
    throw billingError(503, 'Razorpay billing is not configured yet.');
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

export async function verifyCheckoutSignature(env, { paymentId, subscriptionId, signature }) {
  requireRazorpayConfig(env);
  const expected = await hmacHex(apiSecret(env), `${paymentId}|${subscriptionId}`);
  return expected === String(signature || '');
}

export async function verifyWebhookSignature(env, rawBody, signature) {
  const secret = webhookSecret(env);
  if (!secret) throw billingError(503, 'Razorpay webhook secret is not configured.');
  const expected = await hmacHex(secret, rawBody);
  return expected === String(signature || '');
}

export async function razorpayRequest(env, method, path, body) {
  requireRazorpayConfig(env);
  const auth = btoa(`${apiKey(env)}:${apiSecret(env)}`);
  const response = await fetch(`${RAZORPAY_API}${path}`, {
    method,
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let data = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  if (!response.ok) {
    const message = data?.error?.description || data?.error?.reason || `Razorpay request failed (${response.status}).`;
    throw billingError(response.status >= 400 && response.status < 600 ? response.status : 502, message);
  }
  return data;
}

export function workspaceBillingComplete(profile = {}) {
  const required = ['billingName', 'registeredName', 'phone', 'addressLine1', 'city', 'state', 'postalCode', 'country'];
  return required.every((key) => String(profile?.[key] || '').trim().length > 0);
}

async function loadWorkspaceBillingProfile(env, workspaceId) {
  let row;
  try {
    row = await env.DB.prepare(`SELECT workspace_id,name,registered_name,billing_name,phone,address_line1,address_line2,
        city,state,postal_code,country,gstin,tax_details
      FROM workspaces WHERE workspace_id=?1 LIMIT 1`).bind(workspaceId).first();
  } catch (error) {
    if (!/no such column/i.test(String(error?.message || error))) throw error;
    row = await env.DB.prepare(`SELECT workspace_id,name,registered_name,address_line1,address_line2,
        city,state,postal_code,country,gstin,tax_details
      FROM workspaces WHERE workspace_id=?1 LIMIT 1`).bind(workspaceId).first();
  }
  if (!row) return null;
  return {
    workspaceId: String(row.workspace_id || ''),
    displayName: String(row.name || ''),
    registeredName: String(row.registered_name || ''),
    billingName: String(row.billing_name || ''),
    phone: String(row.phone || ''),
    addressLine1: String(row.address_line1 || ''),
    addressLine2: String(row.address_line2 || ''),
    city: String(row.city || ''),
    state: String(row.state || ''),
    postalCode: String(row.postal_code || ''),
    country: String(row.country || ''),
    gstin: String(row.gstin || ''),
    taxDetails: String(row.tax_details || '')
  };
}

async function loadPayablePeriod(env, planId, periodKey) {
  const plan = await env.DB.prepare(`SELECT plan_id, name, status, base_amount_paise, tax_rate_bps
    FROM plans WHERE plan_id=?1`).bind(planId).first();
  if (!plan || plan.status !== 'active') throw billingError(404, 'Choose an active plan.');
  if (!periodKey) throw billingError(400, 'Choose a billing period.');
  let period;
  try {
    period = await env.DB.prepare(`SELECT period_id, period_key, months, base_amount_paise, razorpay_plan_id
      FROM plan_periods WHERE plan_id=?1 AND period_key=?2`).bind(planId, periodKey).first();
  } catch (error) {
    if (!missingTable(error)) throw error;
    throw billingError(503, 'Razorpay billing is not configured yet.');
  }
  if (!period) throw billingError(400, 'That billing period is not available for this plan.');
  const razorpayPlanId = String(period.razorpay_plan_id || '').trim();
  if (!razorpayPlanId) throw billingError(409, 'Online checkout is not available for this plan yet. Contact support.');
  return { plan, period, razorpayPlanId };
}

export function subscriptionRowPriority(row) {
  const status = String(row?.status || '');
  const rank = {
    active: 50,
    authenticated: 45,
    cancel_scheduled: 40,
    pending: 20,
    halted: 20,
    created: 10,
    cancelled: 0,
    completed: 0
  };
  let score = rank[status] ?? 0;
  if (row?.current_start) score += 15;
  if (row?.current_end) score += 5;
  if (row?.grace_until) score += 3;
  return score;
}

async function latestSubscription(env, workspaceId) {
  try {
    const result = await env.DB.prepare(`SELECT * FROM workspace_subscriptions
      WHERE workspace_id=?1 ORDER BY updated_at DESC`).bind(workspaceId).all();
    const rows = result.results || [];
    if (!rows.length) return null;
    let best = rows[0];
    let bestScore = subscriptionRowPriority(best);
    for (const row of rows) {
      const score = subscriptionRowPriority(row);
      const rowUpdated = String(row.updated_at || '');
      const bestUpdated = String(best.updated_at || '');
      if (score > bestScore || (score === bestScore && rowUpdated > bestUpdated)) {
        best = row;
        bestScore = score;
      }
    }
    return best;
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
}

async function subscriptionByRazorpayId(env, razorpaySubscriptionId) {
  return await env.DB.prepare(`SELECT * FROM workspace_subscriptions
    WHERE razorpay_subscription_id=?1 LIMIT 1`).bind(razorpaySubscriptionId).first();
}

async function saveSubscriptionRow(env, row) {
  const values = [
    row.subscription_row_id,
    row.workspace_id,
    row.plan_id,
    row.period_key,
    row.razorpay_plan_id,
    row.razorpay_subscription_id,
    row.status,
    row.grace_until || '',
    row.current_start || '',
    row.current_end || '',
    row.last_payment_id || '',
    row.created_at,
    row.updated_at,
    Number(row.credit_paise) || 0,
    Number(row.cancel_at_period_end) ? 1 : 0,
    row.replaces_subscription_id || ''
  ];
  try {
    await env.DB.prepare(`INSERT INTO workspace_subscriptions
        (subscription_row_id,workspace_id,plan_id,period_key,razorpay_plan_id,razorpay_subscription_id,
         status,grace_until,current_start,current_end,last_payment_id,created_at,updated_at,
         credit_paise,cancel_at_period_end,replaces_subscription_id)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16)
      ON CONFLICT(razorpay_subscription_id) DO UPDATE SET
        status=excluded.status,
        grace_until=excluded.grace_until,
        current_start=excluded.current_start,
        current_end=excluded.current_end,
        last_payment_id=excluded.last_payment_id,
        credit_paise=excluded.credit_paise,
        cancel_at_period_end=excluded.cancel_at_period_end,
        replaces_subscription_id=excluded.replaces_subscription_id,
        updated_at=excluded.updated_at`).bind(...values).run();
  } catch (error) {
    if (!missingTable(error)) throw error;
    await env.DB.prepare(`INSERT INTO workspace_subscriptions
        (subscription_row_id,workspace_id,plan_id,period_key,razorpay_plan_id,razorpay_subscription_id,
         status,grace_until,current_start,current_end,last_payment_id,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13)
      ON CONFLICT(razorpay_subscription_id) DO UPDATE SET
        status=excluded.status,
        grace_until=excluded.grace_until,
        current_start=excluded.current_start,
        current_end=excluded.current_end,
        last_payment_id=excluded.last_payment_id,
        updated_at=excluded.updated_at`).bind(...values.slice(0, 13)).run();
  }
}

export async function unusedPlanCredit(env, workspaceId) {
  const empty = {
    creditPaise: 0,
    creditAmount: '0.00',
    remainingDays: 0,
    validityDays: 0,
    periodTotalPaise: 0,
    periodTotalAmount: '0.00',
    planId: '',
    planName: '',
    periodKey: '',
    validThrough: ''
  };
  const active = await effectivePlan(env, workspaceId);
  if (!active?.planId || !active.validThrough) return empty;
  const today = businessToday();
  const remainingDays = calendarDaysRemaining(today, active.validThrough);
  if (remainingDays <= 0) return empty;
  const plan = await env.DB.prepare('SELECT name, base_amount_paise, tax_rate_bps FROM plans WHERE plan_id=?1')
    .bind(active.planId).first();
  if (!plan) return empty;
  let basePaise = Number(plan.base_amount_paise) || 0;
  if (active.periodKey) {
    try {
      const period = await env.DB.prepare(`SELECT base_amount_paise FROM plan_periods
        WHERE plan_id=?1 AND period_key=?2`).bind(active.planId, active.periodKey).first();
      if (period) basePaise = Number(period.base_amount_paise) || 0;
    } catch (error) {
      if (!missingTable(error)) throw error;
    }
  }
  const periodBasePaise = Math.max(0, Math.round(basePaise));
  const validityDays = Number(active.validityDays)
    || periodCatalog(active.periodKey)?.validityDays
    || remainingDays;
  const creditPaise = unusedBalancePaise({ periodBasePaise, validityDays, remainingDays });
  return {
    creditPaise,
    creditAmount: formatPaise(creditPaise),
    remainingDays,
    validityDays,
    periodTotalPaise: periodBasePaise,
    periodTotalAmount: formatPaise(periodBasePaise),
    periodBasePaise,
    planId: active.planId,
    planName: active.name || plan.name || '',
    periodKey: active.periodKey || '',
    validThrough: active.validThrough || ''
  };
}

async function creditedAmountsForSubscription(env, row, creditBasePaise) {
  const plan = await env.DB.prepare('SELECT base_amount_paise, tax_rate_bps FROM plans WHERE plan_id=?1')
    .bind(row.plan_id).first();
  let basePaise = Number(plan?.base_amount_paise) || 0;
  if (row.period_key) {
    try {
      const period = await env.DB.prepare(`SELECT base_amount_paise FROM plan_periods
        WHERE plan_id=?1 AND period_key=?2`).bind(row.plan_id, row.period_key).first();
      if (period) basePaise = Number(period.base_amount_paise) || 0;
    } catch (error) {
      if (!missingTable(error)) throw error;
    }
  }
  return applyUnusedBaseCredit({
    basePaise,
    taxRateBps: plan?.tax_rate_bps,
    creditBasePaise
  });
}

async function cancelOpenCheckouts(env, workspaceId) {
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE workspace_subscriptions
    SET status='cancelled', updated_at=?2
    WHERE workspace_id=?1 AND status IN ('created','authenticated')`)
    .bind(workspaceId, now).run();
}

async function syncWorkspacePlanFromRazorpaySubscription(env, row, remote, principal) {
  const actor = principal || { user: { email: 'razorpay@helixcer.com' } };
  const source = remote || row;
  const { cycleStart, cycleEnd } = razorpaySubscriptionCycleDates(source);
  const period = periodCatalog(row.period_key);
  const today = businessToday();
  // A credited first payment starts the Razorpay cycle on the next renewal.
  // Keep the paid term active from today until that cycle begins.
  const cycleStarted = cycleStart && cycleStart <= today ? cycleStart : '';
  const effectiveFrom = cycleStarted || today;
  const validThrough = period
    ? periodValidThrough(effectiveFrom, period.months)
    : (cycleEnd || '');
  const validityDays = validThrough ? inclusiveDayCount(effectiveFrom, validThrough) : 0;

  const assignment = await env.DB.prepare(`SELECT assignment_id, effective_from
    FROM workspace_plans
    WHERE workspace_id=?1 AND plan_id=?2
    ORDER BY effective_from DESC, created_at DESC LIMIT 1`).bind(row.workspace_id, row.plan_id).first();
  if (assignment?.assignment_id && cycleStart && !cycleStarted) return;
  if (assignment?.assignment_id && cycleStarted) {
    await env.DB.prepare(`UPDATE workspace_plans
      SET effective_from=?2, period_key=?3, validity_days=?4
      WHERE assignment_id=?1`)
      .bind(
        assignment.assignment_id,
        effectiveFrom,
        row.period_key || '',
        validityDays
      ).run();
    return;
  }

  await assignWorkspacePlan(env, actor, row.workspace_id, {
    planId: row.plan_id,
    periodKey: row.period_key,
    effectiveFrom,
    razorpaySourced: Boolean(cycleStarted)
  });
  if (cycleStarted && validityDays > 0) {
    const latest = await env.DB.prepare(`SELECT assignment_id FROM workspace_plans
      WHERE workspace_id=?1 AND plan_id=?2 AND effective_from=?3
      ORDER BY created_at DESC LIMIT 1`)
      .bind(row.workspace_id, row.plan_id, effectiveFrom).first();
    if (latest?.assignment_id) {
      await env.DB.prepare(`UPDATE workspace_plans SET validity_days=?2 WHERE assignment_id=?1`)
        .bind(latest.assignment_id, validityDays).run();
    }
  }
}

async function activatePlanForSubscription(env, row, principal, remote = null) {
  await syncWorkspacePlanFromRazorpaySubscription(env, row, remote, principal);
  await env.DB.prepare(`UPDATE workspaces SET plan_choice='', updated_at=?2 WHERE workspace_id=?1`)
    .bind(row.workspace_id, new Date().toISOString()).run();
}

async function markGrace(env, row, status) {
  const today = businessToday();
  const graceUntil = addCalendarDays(today, BILLING_GRACE_DAYS);
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE workspace_subscriptions
    SET status=?2, grace_until=?3, updated_at=?4 WHERE razorpay_subscription_id=?1`)
    .bind(row.razorpay_subscription_id, status, graceUntil, now).run();
  // Keep product access during the grace window with a short assignment.
  await assignWorkspacePlan(env, { user: { email: 'razorpay@helixcer.com' } }, row.workspace_id, {
    planId: row.plan_id,
    periodKey: row.period_key,
    effectiveFrom: today
  });
  const latest = await env.DB.prepare(`SELECT assignment_id FROM workspace_plans
    WHERE workspace_id=?1 AND plan_id=?2 AND effective_from=?3
    ORDER BY created_at DESC LIMIT 1`).bind(row.workspace_id, row.plan_id, today).first();
  if (latest?.assignment_id) {
    const graceValidityDays = inclusiveDayCount(today, graceUntil);
    await env.DB.prepare(`UPDATE workspace_plans SET validity_days=?2 WHERE assignment_id=?1`)
      .bind(latest.assignment_id, graceValidityDays).run();
  }
  return graceUntil;
}

/** During billing grace, product access ends on grace_until (not a full paid period). */
export function applyBillingGraceToPlan(plan, billing) {
  if (!plan || plan.blocked || !billing?.graceUntil) return plan;
  const graceUntil = String(billing.graceUntil);
  if (!graceUntil) return plan;
  if (!plan.validThrough || graceUntil < plan.validThrough) {
    return { ...plan, validThrough: graceUntil };
  }
  return plan;
}

async function clearGrace(env, razorpaySubscriptionId, status, extras = {}) {
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE workspace_subscriptions
    SET status=?2, grace_until='', current_start=?3, current_end=?4, last_payment_id=?5, updated_at=?6
    WHERE razorpay_subscription_id=?1`).bind(
    razorpaySubscriptionId,
    status,
    extras.current_start || '',
    extras.current_end || '',
    extras.last_payment_id || '',
    now
  ).run();
  // Drop leftover grace on older cancelled/pending attempts for this workspace so the
  // minute cron cannot auto-suspend a client that already recovered on a newer sub.
  const row = await subscriptionByRazorpayId(env, razorpaySubscriptionId);
  if (row?.workspace_id) {
    await env.DB.prepare(`UPDATE workspace_subscriptions
      SET grace_until='', updated_at=?2
      WHERE workspace_id=?1 AND razorpay_subscription_id<>?3 AND grace_until<>''`)
      .bind(row.workspace_id, now, razorpaySubscriptionId).run();
  }
}

async function activeRazorpaySubscription(env, workspaceId) {
  const row = await latestSubscription(env, workspaceId);
  if (!row) return null;
  if (!['active', 'authenticated', 'cancel_scheduled'].includes(row.status)) return null;
  return row;
}

async function cancelRazorpaySubscription(env, razorpaySubscriptionId, { atCycleEnd = true } = {}) {
  try {
    return await razorpayRequest(env, 'POST', `/subscriptions/${encodeURIComponent(razorpaySubscriptionId)}/cancel`, {
      cancel_at_cycle_end: atCycleEnd ? 1 : 0
    });
  } catch (error) {
    if (atCycleEnd) {
      // Some states only allow immediate cancel.
      return await razorpayRequest(env, 'POST', `/subscriptions/${encodeURIComponent(razorpaySubscriptionId)}/cancel`, {
        cancel_at_cycle_end: 0
      });
    }
    throw error;
  }
}

export async function quoteWorkspaceSubscription(env, principal, payload = {}) {
  const workspaceId = principal?.workspace?.workspaceId;
  if (!workspaceId) throw billingError(401, 'Sign in to review checkout.');
  const workspace = await env.DB.prepare(`SELECT workspace_id, kind, status FROM workspaces WHERE workspace_id=?1`)
    .bind(workspaceId).first();
  if (!workspace || workspace.kind !== 'client') {
    throw billingError(409, 'Only client workspaces can start a subscription.');
  }
  if (workspace.status !== 'active') throw billingError(403, 'This workspace is suspended.');

  const planId = String(payload.planId || '').trim();
  const periodKey = String(payload.periodKey || '').trim();
  await assertClientPlanChangeAllowed(env, workspaceId, planId);
  const { plan, period } = await loadPayablePeriod(env, planId, periodKey);
  const billingProfile = await loadWorkspaceBillingProfile(env, workspaceId);
  const catalog = periodCatalog(periodKey);
  const newBasePaise = Math.max(0, Math.round(Number(period.base_amount_paise) || 0));
  const credit = await unusedPlanCredit(env, workspaceId);
  const applied = applyUnusedBaseCredit({
    basePaise: newBasePaise,
    taxRateBps: plan.tax_rate_bps,
    creditBasePaise: credit.creditPaise
  });
  let config = { country: 'India', state: '' };
  try {
    config = (await getBillingConfig(env)).item || config;
  } catch {
    // Seller defaults keep the quote available when billing config cannot be loaded.
  }
  const taxAmount = formatPaise(applied.taxPaise);
  const gst = invoiceGstComponents(config, billingProfile || {}, taxAmount);
  const rate = Math.max(0, Number(plan.tax_rate_bps) || 0);
  return {
    ok: true,
    plan: {
      planId,
      name: plan.name,
      periodKey,
      periodLabel: catalog?.label || periodKey,
      validityDays: catalog?.validityDays || null
    },
    billing: billingProfile,
    seller: {
      country: config.country || 'India',
      state: config.state || ''
    },
    breakup: {
      baseAmount: formatPaise(newBasePaise),
      creditAmount: formatPaise(applied.appliedCreditPaise),
      unusedCreditAmount: formatPaise(credit.creditPaise),
      taxableAmount: formatPaise(applied.taxablePaise),
      taxPercent: `${Math.floor(rate / 100)}.${String(rate % 100).padStart(2, '0')}`,
      taxAmount,
      sgst: gst.sgst,
      cgst: gst.cgst,
      igst: gst.igst,
      payableAmount: formatPaise(applied.payablePaise),
      fullAmount: formatPaise(applied.fullTotalPaise),
      remainingDays: credit.remainingDays
    }
  };
}

export async function startWorkspaceSubscription(env, principal, payload = {}) {
  const workspaceId = principal?.workspace?.workspaceId;
  if (workspaceId) await assertClientPlanChangeAllowed(env, workspaceId, String(payload.planId || '').trim());
  requireRazorpayConfig(env);
  const workspace = workspaceId
    ? await env.DB.prepare(`SELECT workspace_id, kind, name, status FROM workspaces WHERE workspace_id=?1`)
      .bind(workspaceId).first()
    : null;
  if (!workspace || workspace.kind !== 'client') {
    throw billingError(409, 'Only client workspaces can start a subscription.');
  }
  if (workspace.status !== 'active') throw billingError(403, 'This workspace is suspended.');

  const planId = String(payload.planId || '').trim();
  const periodKey = String(payload.periodKey || '').trim();
  const { plan, period, razorpayPlanId } = await loadPayablePeriod(env, planId, periodKey);
  const billingProfile = await loadWorkspaceBillingProfile(env, workspaceId);
  if (!workspaceBillingComplete(billingProfile)) {
    const error = billingError(409, 'Add billing details before starting a paid subscription.');
    error.code = 'billing_details_required';
    error.billing = billingProfile;
    throw error;
  }
  const catalog = periodCatalog(periodKey);
  const newBasePaise = Math.max(0, Math.round(Number(period.base_amount_paise) || 0));
  const credit = await unusedPlanCredit(env, workspaceId);
  const appliedCredit = applyUnusedBaseCredit({
    basePaise: newBasePaise,
    taxRateBps: plan.tax_rate_bps,
    creditBasePaise: credit.creditPaise
  });
  const creditPaise = appliedCredit.appliedCreditPaise;
  const payablePaise = appliedCredit.payablePaise;
  const newTotalPaise = appliedCredit.fullTotalPaise;

  const existing = await activeRazorpaySubscription(env, workspaceId);
  if (existing && existing.plan_id === planId && existing.period_key === periodKey && existing.status !== 'cancel_scheduled') {
    return {
      ok: true,
      activated: true,
      redirect: '',
      checkout: null,
      credit: {
        creditAmount: formatPaise(creditPaise),
        payableAmount: formatPaise(payablePaise),
        newAmount: formatPaise(newTotalPaise),
        remainingDays: credit.remainingDays
      },
      subscription: existing
    };
  }

  // The first payment is collected in checkout as the amount payable.
  // An in-place plan update can charge a different amount, so plan changes use checkout.

  // Unused balance already covers the first term: switch locally and stop renewals on the old plan.
  if (payablePaise <= 0) {
    if (existing?.razorpay_subscription_id) {
      try {
        await cancelRazorpaySubscription(env, existing.razorpay_subscription_id, { atCycleEnd: true });
        await env.DB.prepare(`UPDATE workspace_subscriptions
          SET status='cancel_scheduled', cancel_at_period_end=1, updated_at=?2
          WHERE razorpay_subscription_id=?1`)
          .bind(existing.razorpay_subscription_id, new Date().toISOString()).run().catch(async () => {
            await env.DB.prepare(`UPDATE workspace_subscriptions
              SET status='cancel_scheduled', updated_at=?2 WHERE razorpay_subscription_id=?1`)
              .bind(existing.razorpay_subscription_id, new Date().toISOString()).run();
          });
      } catch {
        // Keep access via the new assignment even if Razorpay cancel fails.
      }
    }
    await activatePlanForSubscription(env, {
      workspace_id: workspaceId,
      plan_id: planId,
      period_key: periodKey
    }, principal);
    return {
      ok: true,
      activated: true,
      credited: true,
      redirect: '',
      checkout: null,
      credit: {
        creditAmount: formatPaise(creditPaise),
        payableAmount: '0.00',
        newAmount: formatPaise(newTotalPaise),
        remainingDays: credit.remainingDays
      },
      plan: { planId, name: plan.name, periodKey, periodLabel: catalog?.label || '' }
    };
  }

  await cancelOpenCheckouts(env, workspaceId);

  const created = await razorpayRequest(env, 'POST', '/subscriptions', {
    plan_id: razorpayPlanId,
    total_count: totalCountForPeriod(periodKey),
    quantity: 1,
    customer_notify: 1,
    ...firstPaymentSubscriptionFields({
      periodKey,
      payablePaise
    }),
    notes: {
      workspace_id: workspaceId,
      plan_id: planId,
      period_key: periodKey,
      plan_name: plan.name,
      credit_paise: String(creditPaise),
      payable_paise: String(payablePaise)
    }
  });

  const now = new Date().toISOString();
  const row = {
    subscription_row_id: crypto.randomUUID(),
    workspace_id: workspaceId,
    plan_id: planId,
    period_key: periodKey,
    razorpay_plan_id: razorpayPlanId,
    razorpay_subscription_id: created.id,
    status: created.status || 'created',
    grace_until: '',
    current_start: '',
    current_end: '',
    last_payment_id: '',
    created_at: now,
    updated_at: now,
    credit_paise: creditPaise,
    cancel_at_period_end: 0,
    replaces_subscription_id: existing?.razorpay_subscription_id || ''
  };
  await saveSubscriptionRow(env, row);
  await env.DB.prepare(`UPDATE workspaces SET plan_choice=?2, updated_at=?3 WHERE workspace_id=?1`)
    .bind(workspaceId, `razorpay:${planId}:${periodKey}`, now).run();

  const description = creditPaise > 0
    ? `${plan.name} · ${catalog?.label || periodKey} · ₹${formatPaise(payablePaise)} after ₹${formatPaise(creditPaise)} credit`
    : `${plan.name} · ${catalog?.label || periodKey}`;
  return {
    ok: true,
    activated: false,
    redirect: '',
    checkout: {
      key: apiKey(env),
      subscription_id: created.id,
      name: 'Helixcer Chat',
      description,
      prefill: {
        name: billingProfile.billingName || principal?.user?.displayName || principal?.user?.email || '',
        email: principal?.user?.email || '',
        contact: billingProfile.phone || principal?.user?.phone || ''
      },
      theme: { color: '#0f766e' },
      notes: {
        workspace_id: workspaceId,
        plan_id: planId,
        period_key: periodKey,
        credit_paise: String(creditPaise),
        payable_paise: String(payablePaise),
        company: billingProfile.registeredName || '',
        gstin: billingProfile.gstin || ''
      }
    },
    billing: billingProfile,
    credit: {
      creditAmount: formatPaise(creditPaise),
      payableAmount: formatPaise(payablePaise),
      newAmount: formatPaise(newTotalPaise),
      remainingDays: credit.remainingDays
    },
    plan: { planId, name: plan.name, periodKey, periodLabel: catalog?.label || '' }
  };
}

export async function confirmWorkspaceSubscription(env, principal, payload = {}) {
  requireRazorpayConfig(env);
  const workspaceId = principal?.workspace?.workspaceId;
  if (!workspaceId) throw billingError(401, 'Sign in to confirm the subscription.');
  const paymentId = String(payload.razorpay_payment_id || payload.paymentId || '').trim();
  const subscriptionId = String(payload.razorpay_subscription_id || payload.subscriptionId || '').trim();
  const signature = String(payload.razorpay_signature || payload.signature || '').trim();
  if (!paymentId || !subscriptionId || !signature) {
    throw billingError(400, 'Payment confirmation is incomplete.');
  }

  const row = await subscriptionByRazorpayId(env, subscriptionId);
  if (!row || row.workspace_id !== workspaceId) {
    throw billingError(404, 'Subscription not found for this workspace.');
  }
  if (!(await verifyCheckoutSignature(env, { paymentId, subscriptionId, signature }))) {
    throw billingError(400, 'Payment signature could not be verified.');
  }

  const remote = await razorpayRequest(env, 'GET', `/subscriptions/${encodeURIComponent(subscriptionId)}`);
  const status = String(remote.status || row.status || 'authenticated');
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE workspace_subscriptions
    SET status=?2, last_payment_id=?3, current_start=?4, current_end=?5, grace_until='', updated_at=?6
    WHERE razorpay_subscription_id=?1`).bind(
    subscriptionId,
    status,
    paymentId,
    remote.current_start ? String(remote.current_start) : '',
    remote.current_end ? String(remote.current_end) : '',
    now
  ).run();

  const creditPaise = Math.max(0, Number(row.credit_paise) || 0);
  let refundedAmount = '0.00';
  if (paymentId) {
    try {
      const payment = await razorpayRequest(env, 'GET', `/payments/${encodeURIComponent(paymentId)}`);
      const paid = Math.max(0, Number(payment.amount) || 0);
      const expected = await creditedAmountsForSubscription(env, row, creditPaise);
      const refundAmount = firstPaymentRefundPaise({
        paidPaise: paid,
        payablePaise: expected.payablePaise
      });
      if (refundAmount > 0) {
        await razorpayRequest(env, 'POST', `/payments/${encodeURIComponent(paymentId)}/refund`, {
          amount: refundAmount,
          notes: {
            reason: creditPaise > 0 ? 'unused_balance_credit' : 'first_payment_amount',
            workspace_id: workspaceId
          }
        });
        refundedAmount = formatPaise(refundAmount);
      }
    } catch {
      // Plan still activates; an amount difference can be handled manually if Razorpay rejects the refund.
    }
  }

  if (row.replaces_subscription_id) {
    try {
      await cancelRazorpaySubscription(env, row.replaces_subscription_id, { atCycleEnd: true });
      await env.DB.prepare(`UPDATE workspace_subscriptions
        SET status='cancel_scheduled', cancel_at_period_end=1, updated_at=?2
        WHERE razorpay_subscription_id=?1`)
        .bind(row.replaces_subscription_id, now).run().catch(async () => {
          await env.DB.prepare(`UPDATE workspace_subscriptions
            SET status='cancel_scheduled', updated_at=?2 WHERE razorpay_subscription_id=?1`)
            .bind(row.replaces_subscription_id, now).run();
        });
    } catch {
      // New subscription is already paid; keep going.
    }
  }

  if (['active', 'authenticated'].includes(status)) {
    await activatePlanForSubscription(env, row, principal, remote);
  }

  let paidAmountPaise = 0;
  let invoiceDate = '';
  try {
    const payment = await razorpayRequest(env, 'GET', `/payments/${encodeURIComponent(paymentId)}`);
    paidAmountPaise = Number(payment.amount) || 0;
    invoiceDate = razorpayUnixToBusinessDate(payment.created_at);
  } catch {
    paidAmountPaise = 0;
  }
  await issueWorkspaceInvoice(env, {
    workspaceId,
    paymentId,
    subscriptionRow: { ...row, current_start: remote.current_start, current_end: remote.current_end },
    remoteSubscription: remote,
    invoiceDate,
    paidAmountPaise
  });

  return {
    ok: true,
    activated: ['active', 'authenticated'].includes(status),
    status,
    subscriptionId,
    creditRefunded: refundedAmount,
    creditApplied: creditPaise > 0 ? formatPaise(creditPaise) : '0.00'
  };
}

export async function cancelWorkspaceSubscription(env, principal) {
  requireRazorpayConfig(env);
  const workspaceId = principal?.workspace?.workspaceId;
  if (!workspaceId) throw billingError(401, 'Sign in to cancel the subscription.');
  const active = await effectivePlan(env, workspaceId);
  if (!active?.planId) throw billingError(409, 'There is no active subscription to cancel.');
  const row = await activeRazorpaySubscription(env, workspaceId);
  const now = new Date().toISOString();
  if (row?.razorpay_subscription_id) {
    await cancelRazorpaySubscription(env, row.razorpay_subscription_id, { atCycleEnd: true });
    try {
      await env.DB.prepare(`UPDATE workspace_subscriptions
        SET status='cancel_scheduled', cancel_at_period_end=1, updated_at=?2
        WHERE razorpay_subscription_id=?1`)
        .bind(row.razorpay_subscription_id, now).run();
    } catch (error) {
      if (!missingTable(error)) throw error;
      await env.DB.prepare(`UPDATE workspace_subscriptions
        SET status='cancel_scheduled', updated_at=?2 WHERE razorpay_subscription_id=?1`)
        .bind(row.razorpay_subscription_id, now).run();
    }
  }
  // Keep current assignment until validThrough; do not shorten access.
  return {
    ok: true,
    cancelled: true,
    cancelAtPeriodEnd: true,
    validThrough: active.validThrough || '',
    planName: active.name || ''
  };
}

function entityFromWebhook(payload) {
  const entity = payload?.payload?.subscription?.entity
    || payload?.payload?.payment?.entity
    || null;
  const subscription = payload?.payload?.subscription?.entity || null;
  const payment = payload?.payload?.payment?.entity || null;
  return { entity, subscription, payment };
}

export async function handleRazorpayBillingWebhook(env, request) {
  const rawBody = await request.text();
  const signature = request.headers.get('X-Razorpay-Signature') || '';
  if (!(await verifyWebhookSignature(env, rawBody, signature))) {
    throw billingError(400, 'Invalid Razorpay webhook signature.');
  }
  let payload = {};
  try { payload = JSON.parse(rawBody); } catch {
    throw billingError(400, 'Webhook body must be JSON.');
  }
  const event = String(payload.event || '');
  const { subscription, payment } = entityFromWebhook(payload);
  const razorpaySubscriptionId = String(
    subscription?.id
    || payment?.subscription_id
    || payload?.payload?.subscription?.entity?.id
    || ''
  ).trim();
  if (!razorpaySubscriptionId) return { ok: true, ignored: true, event };

  let row = await subscriptionByRazorpayId(env, razorpaySubscriptionId);
  if (!row) {
    const notes = subscription?.notes || {};
    const workspaceId = String(notes.workspace_id || '').trim();
    const planId = String(notes.plan_id || '').trim();
    const periodKey = String(notes.period_key || '').trim();
    if (workspaceId && planId && periodKey) {
      const now = new Date().toISOString();
      row = {
        subscription_row_id: crypto.randomUUID(),
        workspace_id: workspaceId,
        plan_id: planId,
        period_key: periodKey,
        razorpay_plan_id: String(subscription?.plan_id || ''),
        razorpay_subscription_id: razorpaySubscriptionId,
        status: subscription?.status || 'created',
        grace_until: '',
        current_start: '',
        current_end: '',
        last_payment_id: '',
        created_at: now,
        updated_at: now
      };
      await saveSubscriptionRow(env, row);
    }
  }
  if (!row) return { ok: true, ignored: true, event, reason: 'unknown_subscription' };

  if (event === 'subscription.activated' || event === 'subscription.charged' || event === 'subscription.authenticated') {
    await clearGrace(env, razorpaySubscriptionId, subscription?.status || 'active', {
      current_start: subscription?.current_start ? String(subscription.current_start) : '',
      current_end: subscription?.current_end ? String(subscription.current_end) : '',
      last_payment_id: payment?.id || row.last_payment_id || ''
    });
    await activatePlanForSubscription(env, row, { user: { email: 'razorpay@helixcer.com' } }, subscription);
    const paymentId = String(payment?.id || row.last_payment_id || '').trim();
    if (paymentId && event === 'subscription.charged') {
      await issueWorkspaceInvoice(env, {
        workspaceId: row.workspace_id,
        paymentId,
        subscriptionRow: row,
        remoteSubscription: subscription,
        invoiceDate: razorpayUnixToBusinessDate(payment?.created_at),
        paidAmountPaise: Number(payment?.amount) || 0
      });
    }
    // Reactivate workspace if it was suspended for billing and payment recovered.
    await env.DB.prepare(`UPDATE workspaces SET status='active', updated_at=?2
      WHERE workspace_id=?1 AND status='suspended' AND kind='client'`)
      .bind(row.workspace_id, new Date().toISOString()).run();
    return { ok: true, event, workspaceId: row.workspace_id, status: 'active' };
  }

  if (event === 'subscription.pending' || event === 'subscription.halted' || event === 'payment.failed') {
    const status = event === 'payment.failed' ? (subscription?.status || row.status || 'pending') : (subscription?.status || 'pending');
    const graceUntil = await markGrace(env, row, status === 'halted' ? 'halted' : 'pending');
    return { ok: true, event, workspaceId: row.workspace_id, graceUntil };
  }

  if (event === 'subscription.cancelled' || event === 'subscription.completed') {
    // Intentional cancel-at-period-end keeps access until the current assignment ends.
    if (Number(row.cancel_at_period_end) === 1 || row.status === 'cancel_scheduled') {
      await env.DB.prepare(`UPDATE workspace_subscriptions
        SET status='cancelled', grace_until='', updated_at=?2 WHERE razorpay_subscription_id=?1`)
        .bind(razorpaySubscriptionId, new Date().toISOString()).run();
      return { ok: true, event, workspaceId: row.workspace_id, cancelAtPeriodEnd: true };
    }
    const graceUntil = await markGrace(env, row, subscription?.status || 'cancelled');
    return { ok: true, event, workspaceId: row.workspace_id, graceUntil };
  }

  if (subscription?.status) {
    await env.DB.prepare(`UPDATE workspace_subscriptions SET status=?2, updated_at=?3
      WHERE razorpay_subscription_id=?1`)
      .bind(razorpaySubscriptionId, subscription.status, new Date().toISOString()).run();
  }
  return { ok: true, event, ignored: false };
}

export async function suspendExpiredBillingGrace(env) {
  const today = businessToday();
  let rows = [];
  try {
    const result = await env.DB.prepare(`SELECT workspace_id, razorpay_subscription_id, status, grace_until
      FROM workspace_subscriptions
      WHERE grace_until<>'' AND grace_until<?1 AND status IN ('pending','halted','cancelled','completed')`)
      .bind(today).all();
    rows = result.results || [];
  } catch (error) {
    if (missingTable(error)) return { ok: true, blocked: 0, suspended: 0 };
    throw error;
  }
  const now = new Date().toISOString();
  let blocked = 0;
  const seen = new Set();
  for (const row of rows) {
    if (seen.has(row.workspace_id)) continue;
    seen.add(row.workspace_id);
    const workspace = await env.DB.prepare(`SELECT workspace_id, status, kind FROM workspaces WHERE workspace_id=?1`)
      .bind(row.workspace_id).first();
    // Admin-suspended clients stay suspended. Billing grace never auto-suspends.
    if (!workspace || workspace.kind !== 'client' || workspace.status === 'suspended') continue;

    // Prefer the current Razorpay subscription for this workspace. An older cancelled
    // attempt can keep an expired grace_until after the client already paid on a new sub.
    const current = await latestSubscription(env, row.workspace_id);
    const currentId = String(current?.razorpay_subscription_id || '');
    const currentStatus = String(current?.status || '');
    const currentGrace = String(current?.grace_until || '');
    const recovered = currentId
      && currentId !== String(row.razorpay_subscription_id || '')
      && ['active', 'authenticated', 'cancel_scheduled', 'created'].includes(currentStatus)
      && (!currentGrace || currentGrace >= today);
    if (recovered) {
      await env.DB.prepare(`UPDATE workspace_subscriptions
        SET grace_until='', updated_at=?2
        WHERE workspace_id=?1 AND grace_until<>'' AND grace_until<?3
          AND status IN ('pending','halted','cancelled','completed')`)
        .bind(row.workspace_id, now, today).run();
      continue;
    }

    // Keep login working: end the plan so the app is subscription-blocked, not suspended.
    await endWorkspacePlanAccess(env, row.workspace_id, row.grace_until || '');
    await env.DB.prepare(`UPDATE workspace_subscriptions
      SET grace_until='', updated_at=?2
      WHERE workspace_id=?1 AND grace_until<>'' AND grace_until<?3
        AND status IN ('pending','halted','cancelled','completed')`)
      .bind(row.workspace_id, now, today).run();
    blocked += 1;
  }
  return { ok: true, blocked, suspended: 0 };
}

/** Pull Razorpay billing-cycle dates and align the workspace plan (renewal via auto-charge). */
export async function syncWorkspaceSubscriptionWithRazorpay(env, workspaceId) {
  const row = await latestSubscription(env, workspaceId);
  if (!row?.razorpay_subscription_id) return false;
  const localStatus = String(row.status || '');
  const shouldSync = Boolean(row.grace_until)
    || ['pending', 'halted', 'created', 'active', 'authenticated', 'cancel_scheduled'].includes(localStatus);
  if (!shouldSync) return false;
  try {
    requireRazorpayConfig(env);
  } catch {
    return false;
  }
  let remote;
  try {
    remote = await razorpayRequest(env, 'GET', `/subscriptions/${encodeURIComponent(row.razorpay_subscription_id)}`);
  } catch {
    return false;
  }
  const remoteStatus = String(remote?.status || '');
  if (!['active', 'authenticated', 'cancel_scheduled'].includes(remoteStatus)) return false;
  await clearGrace(env, row.razorpay_subscription_id, remoteStatus, {
    current_start: remote.current_start ? String(remote.current_start) : '',
    current_end: remote.current_end ? String(remote.current_end) : '',
    last_payment_id: row.last_payment_id || ''
  });
  row.current_start = remote.current_start ? String(remote.current_start) : row.current_start;
  row.current_end = remote.current_end ? String(remote.current_end) : row.current_end;
  row.period_key = row.period_key || '';
  await syncWorkspacePlanFromRazorpaySubscription(
    env,
    row,
    remote,
    { user: { email: 'razorpay@helixcer.com' } }
  );
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE workspaces SET status='active', updated_at=?2
    WHERE workspace_id=?1 AND status='suspended' AND kind='client'`)
    .bind(workspaceId, now).run();
  return true;
}

/** @deprecated alias — use syncWorkspaceSubscriptionWithRazorpay */
export async function refreshWorkspaceSubscriptionFromRazorpay(env, workspaceId) {
  return syncWorkspaceSubscriptionWithRazorpay(env, workspaceId);
}

export async function subscriptionBillingSummary(env, workspaceId) {
  const row = await latestSubscription(env, workspaceId);
  if (!row) return null;
  const catalog = periodCatalog(row.period_key);
  const plan = await env.DB.prepare('SELECT name FROM plans WHERE plan_id=?1').bind(row.plan_id).first();
  return {
    status: row.status,
    planId: row.plan_id,
    planName: plan?.name || '',
    periodKey: row.period_key,
    periodLabel: catalog?.label || '',
    razorpaySubscriptionId: row.razorpay_subscription_id,
    graceUntil: row.grace_until || '',
    currentEnd: row.current_end || '',
    cancelAtPeriodEnd: Number(row.cancel_at_period_end) === 1 || row.status === 'cancel_scheduled',
    creditPaise: Number(row.credit_paise) || 0
  };
}

export async function listSubscriptionPayments(env, subscriptionId) {
  const id = String(subscriptionId || '').trim();
  if (!id) return { items: [] };
  requireRazorpayConfig(env);
  const data = await razorpayRequest(env, 'GET', `/payments?subscription_id=${encodeURIComponent(id)}&count=100`);
  return { items: Array.isArray(data?.items) ? data.items : [] };
}

export async function deleteWorkspaceSubscriptions(env, workspaceId) {
  try {
    await env.DB.prepare('DELETE FROM workspace_subscriptions WHERE workspace_id=?1').bind(workspaceId).run();
  } catch (error) {
    if (!missingTable(error)) throw error;
  }
}
