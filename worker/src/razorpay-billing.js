import {
  BILLING_PERIODS,
  addCalendarDays,
  assignWorkspacePlan,
  businessToday
} from './plans.js';

export const BILLING_GRACE_DAYS = 4;
const RAZORPAY_API = 'https://api.razorpay.com/v1';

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

async function razorpayRequest(env, method, path, body) {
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

async function latestSubscription(env, workspaceId) {
  try {
    return await env.DB.prepare(`SELECT * FROM workspace_subscriptions
      WHERE workspace_id=?1 ORDER BY updated_at DESC LIMIT 1`).bind(workspaceId).first();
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
      updated_at=excluded.updated_at`).bind(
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
    row.updated_at
  ).run();
}

async function cancelOpenCheckouts(env, workspaceId) {
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE workspace_subscriptions
    SET status='cancelled', updated_at=?2
    WHERE workspace_id=?1 AND status IN ('created','authenticated')`)
    .bind(workspaceId, now).run();
}

async function activatePlanForSubscription(env, row, principal) {
  await assignWorkspacePlan(env, principal || { user: { email: 'razorpay@helixcer.com' } }, row.workspace_id, {
    planId: row.plan_id,
    periodKey: row.period_key,
    effectiveFrom: businessToday()
  });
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
    await env.DB.prepare(`UPDATE workspace_plans SET validity_days=?2 WHERE assignment_id=?1`)
      .bind(latest.assignment_id, BILLING_GRACE_DAYS).run();
  }
  return graceUntil;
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
}

export async function startWorkspaceSubscription(env, principal, payload = {}) {
  requireRazorpayConfig(env);
  const workspaceId = principal?.workspace?.workspaceId;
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

  const existing = await latestSubscription(env, workspaceId);
  if (existing && ['active', 'authenticated'].includes(existing.status)
    && existing.plan_id === planId && existing.period_key === periodKey) {
    return {
      ok: true,
      activated: true,
      redirect: '',
      checkout: null,
      subscription: existing
    };
  }

  await cancelOpenCheckouts(env, workspaceId);

  const created = await razorpayRequest(env, 'POST', '/subscriptions', {
    plan_id: razorpayPlanId,
    total_count: totalCountForPeriod(periodKey),
    quantity: 1,
    customer_notify: 1,
    notes: {
      workspace_id: workspaceId,
      plan_id: planId,
      period_key: periodKey,
      plan_name: plan.name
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
    updated_at: now
  };
  await saveSubscriptionRow(env, row);
  await env.DB.prepare(`UPDATE workspaces SET plan_choice=?2, updated_at=?3 WHERE workspace_id=?1`)
    .bind(workspaceId, `razorpay:${planId}:${periodKey}`, now).run();

  const catalog = periodCatalog(periodKey);
  return {
    ok: true,
    activated: false,
    redirect: '',
    checkout: {
      key: apiKey(env),
      subscription_id: created.id,
      name: 'Helixcer Chat',
      description: `${plan.name} · ${catalog?.label || periodKey}`,
      prefill: {
        name: principal?.user?.displayName || principal?.user?.email || '',
        email: principal?.user?.email || '',
        contact: principal?.user?.phone || ''
      },
      theme: { color: '#0f766e' },
      notes: {
        workspace_id: workspaceId,
        plan_id: planId,
        period_key: periodKey
      }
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

  if (['active', 'authenticated'].includes(status)) {
    await activatePlanForSubscription(env, row, principal);
  }

  return {
    ok: true,
    activated: ['active', 'authenticated'].includes(status),
    status,
    subscriptionId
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
    await activatePlanForSubscription(env, row, { user: { email: 'razorpay@helixcer.com' } });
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
    if (missingTable(error)) return { ok: true, suspended: 0 };
    throw error;
  }
  const now = new Date().toISOString();
  let suspended = 0;
  for (const row of rows) {
    const workspace = await env.DB.prepare(`SELECT workspace_id, status, kind FROM workspaces WHERE workspace_id=?1`)
      .bind(row.workspace_id).first();
    if (!workspace || workspace.kind !== 'client' || workspace.status === 'suspended') continue;
    await env.DB.batch([
      env.DB.prepare(`UPDATE workspaces SET status='suspended', updated_at=?2 WHERE workspace_id=?1 AND kind='client'`)
        .bind(row.workspace_id, now),
      env.DB.prepare(`UPDATE sessions SET revoked_at=?2
        WHERE workspace_id=?1 AND revoked_at IS NULL`).bind(row.workspace_id, now)
    ]);
    suspended += 1;
  }
  return { ok: true, suspended };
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
    currentEnd: row.current_end || ''
  };
}

export async function deleteWorkspaceSubscriptions(env, workspaceId) {
  try {
    await env.DB.prepare('DELETE FROM workspace_subscriptions WHERE workspace_id=?1').bind(workspaceId).run();
  } catch (error) {
    if (!missingTable(error)) throw error;
  }
}
