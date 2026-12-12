import { hashPassword, hashToken, normalizeEmail } from './auth.js';
import { BILLING_PERIODS, PLAN_FEATURES, PLAN_LIMITS, assertClientPlanChangeAllowed, assignWorkspacePlan, businessToday, clientTrialRemaining, effectivePlan, listPlans, planPrice } from './plans.js';
import {
  syncWorkspaceSubscriptionWithRazorpay,
  startWorkspaceSubscription,
  subscriptionBillingSummary,
  unusedPlanCredit
} from './razorpay-billing.js';
import { ensureWorkspaceRoles } from './roles.js';
import { sendTransactionalEmail } from './mail.js';

const SIGNUP_TTL_MS = 24 * 60 * 60 * 1000;
export const PAID_PLAN_SUPPORT_URL = 'https://app.chat.helixcer.com/support';
const RESERVED_SLUGS = new Set(['default', 'admin', 'api', 'www', 'app', 'helixcer', 'chat', 'mail', 'support', 'billing']);

function signupError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function cleanName(value, label, min, max) {
  const text = String(value || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (text.length < min || text.length > max) throw signupError(400, `${label} must be ${min} to ${max} characters.`);
  return text;
}

function cleanPassword(value) {
  const password = String(value ?? '');
  if (password.length < 8) throw signupError(400, 'Password must be at least 8 characters.');
  if (password.length > 128) throw signupError(400, 'Password must be 128 characters or fewer.');
  if (/\s/.test(password)) throw signupError(400, 'Password cannot contain spaces.');
  return password;
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function randomOtp() {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(value).padStart(6, '0');
}

function appVerifyUrl(env, token) {
  const base = String(env.APP_ORIGIN || '').trim() || 'https://app.chat.helixcer.com';
  const url = new URL(base.endsWith('/') ? base : `${base}/`);
  url.searchParams.set('verify', token);
  return url.toString();
}

function verificationEmail(verifyUrl, otp) {
  const subject = 'Confirm your Helixcer Chat account';
  const text = [
    'Confirm your email to activate your Helixcer Chat account.',
    '',
    `Confirmation code: ${otp}`,
    '',
    'Or open this link:',
    verifyUrl,
    '',
    'This code and link expire in 24 hours. If you did not sign up, you can ignore this email.'
  ].join('\n');
  const safeUrl = verifyUrl.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const html = `<!doctype html><html><body style="font:16px/1.5 system-ui,sans-serif;color:#172321">
<p>Confirm your email to activate your Helixcer Chat account.</p>
<p style="font-size:22px;letter-spacing:.2em"><strong>${otp}</strong></p>
<p><a href="${safeUrl}">Confirm email</a></p>
<p style="color:#596561">This code and link expire in 24 hours. If you did not sign up, you can ignore this email.</p>
</body></html>`;
  return { subject, text, html };
}

function slugify(value) {
  const slug = String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  return slug || 'client';
}

async function uniqueSlug(env, value) {
  let base = slugify(value);
  if (RESERVED_SLUGS.has(base)) base = `${base}-client`;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    if (RESERVED_SLUGS.has(candidate)) continue;
    const taken = await env.DB.prepare('SELECT 1 FROM workspaces WHERE slug=?1').bind(candidate).first();
    if (!taken) return candidate;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

function publicPlan(item) {
  const features = item.features || {};
  const limits = item.limits || {};
  return {
    planId: item.planId,
    name: item.name,
    description: item.description || '',
    validityDays: item.validityDays,
    price: item.price,
    features: PLAN_FEATURES.map(feature => ({
      key: feature.key,
      label: feature.label,
      enabled: features[feature.key] !== false
    })),
    limits: PLAN_LIMITS.map(limit => ({
      key: limit.key,
      label: limit.label,
      value: limits[limit.key] == null ? null : limits[limit.key]
    })),
    periods: Array.isArray(item.periods) ? item.periods.map(period => ({
      key: period.key,
      label: period.label,
      months: period.months,
      validityDays: period.validityDays,
      suffix: period.suffix,
      discountPercent: period.discountPercent,
      price: period.price,
      perMonthAmount: period.perMonthAmount
    })) : []
  };
}

function parseSupportChoice(choice) {
  const rest = String(choice || '');
  if (!rest.startsWith('support:')) return { planId: '', periodKey: '' };
  const body = rest.slice('support:'.length);
  const split = body.indexOf(':');
  if (split < 0) return { planId: body, periodKey: '' };
  return { planId: body.slice(0, split), periodKey: body.slice(split + 1) };
}

export async function listPublicPlans(env) {
  const listed = await listPlans(env);
  return {
    ok: true,
    items: (listed.items || []).filter(item => item.status === 'active').map(publicPlan)
  };
}

export async function startSignup(env, payload = {}) {
  const email = normalizeEmail(payload.email);
  if (!email || !email.includes('@') || email.length > 254) throw signupError(400, 'A valid email is required.');
  const displayName = cleanName(payload.name ?? payload.displayName, 'Name', 2, 120);
  const companyName = cleanName(payload.companyName ?? payload.company, 'Company name', 2, 120);
  const password = cleanPassword(payload.password);
  const existing = await env.DB.prepare('SELECT user_id FROM users WHERE lower(email)=?1').bind(email).first();
  if (existing) throw signupError(409, 'An account with this email already exists. Sign in.');

  const now = new Date();
  const token = randomToken();
  const otp = randomOtp();
  const signupId = crypto.randomUUID();
  await env.DB.prepare(`DELETE FROM signup_verifications WHERE email=?1 AND consumed_at IS NULL`).bind(email).run();
  await env.DB.prepare(`INSERT INTO signup_verifications
      (signup_id,email,display_name,company_name,password_hash,token_hash,otp_hash,expires_at,created_at,consumed_at)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,NULL)`)
    .bind(
      signupId,
      email,
      displayName,
      companyName,
      await hashPassword(password),
      await hashToken(token),
      await hashToken(otp),
      new Date(now.getTime() + SIGNUP_TTL_MS).toISOString(),
      now.toISOString()
    ).run();

  try {
    await sendTransactionalEmail(env, {
      to: email,
      ...verificationEmail(appVerifyUrl(env, token), otp)
    });
  } catch (error) {
    await env.DB.prepare('DELETE FROM signup_verifications WHERE signup_id=?1').bind(signupId).run();
    console.error('signup_email_failed', { code: error?.code || '', message: error?.message || '' });
    throw signupError(503, 'We could not send the confirmation email. Try again.');
  }
  return { ok: true, email };
}

async function consumeSignup(env, row) {
  const now = new Date().toISOString();
  const userId = crypto.randomUUID();
  const workspaceId = crypto.randomUUID();
  const slug = await uniqueSlug(env, row.company_name);
  const marked = await env.DB.prepare(`UPDATE signup_verifications SET consumed_at=?2
    WHERE signup_id=?1 AND consumed_at IS NULL`).bind(row.signup_id, now).run();
  if (!marked?.meta?.changes) throw signupError(400, 'This confirmation is invalid or expired.');
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO users
        (user_id,google_sub,email,display_name,avatar_url,email_verified,password_hash,last_login_at,created_at,updated_at)
      VALUES (?1,?2,?3,?4,'',1,?5,?6,?6,?6)`)
      .bind(userId, `password:${userId}`, row.email, row.display_name, row.password_hash, now),
    env.DB.prepare(`INSERT INTO workspaces
        (workspace_id,slug,name,registered_name,status,kind,notes,plan_choice,created_at,updated_at)
      VALUES (?1,?2,?3,?3,'active','client','','required',?4,?4)`)
      .bind(workspaceId, slug, row.company_name, now),
    env.DB.prepare(`INSERT INTO memberships
        (membership_id,workspace_id,user_id,role,status,created_at,updated_at)
      VALUES (?1,?2,?3,'owner','active',?4,?4)`)
      .bind(crypto.randomUUID(), workspaceId, userId, now)
  ]);
  try {
    await ensureWorkspaceRoles(env, workspaceId);
  } catch (error) {
    if (!/no such table/i.test(String(error?.message || error))) throw error;
  }
  return { ok: true, email: row.email };
}

export async function verifySignup(env, payload = {}) {
  const now = new Date().toISOString();
  const token = String(payload.token || payload.verify || '').trim();
  const otp = String(payload.otp || payload.code || '').replace(/\s+/g, '');
  const email = normalizeEmail(payload.email);
  let row = null;
  if (token) {
    if (token.length > 256) throw signupError(400, 'This confirmation link is invalid or expired.');
    row = await env.DB.prepare(`SELECT * FROM signup_verifications
      WHERE token_hash=?1 AND consumed_at IS NULL AND expires_at>?2`)
      .bind(await hashToken(token), now).first();
  } else if (email && /^\d{6}$/.test(otp)) {
    row = await env.DB.prepare(`SELECT * FROM signup_verifications
      WHERE email=?1 AND otp_hash=?2 AND consumed_at IS NULL AND expires_at>?3
      ORDER BY created_at DESC LIMIT 1`)
      .bind(email, await hashToken(otp), now).first();
  } else {
    throw signupError(400, 'Enter the confirmation code or open the link from your email.');
  }
  if (!row) throw signupError(400, 'This confirmation is invalid or expired.');
  const taken = await env.DB.prepare('SELECT user_id FROM users WHERE lower(email)=?1').bind(row.email).first();
  if (taken) throw signupError(409, 'An account with this email already exists. Sign in.');
  return consumeSignup(env, row);
}

export async function workspaceSignupState(env, workspaceId) {
  const empty = { needsPlan: false, pendingSupport: false, pendingPlanId: '' };
  if (!workspaceId) return empty;
  try {
    const row = await env.DB.prepare('SELECT kind, plan_choice FROM workspaces WHERE workspace_id=?1')
      .bind(workspaceId).first();
    if (!row || row.kind !== 'client') return empty;
    const choice = String(row.plan_choice || '');
    if (choice === 'required') return { needsPlan: true, pendingSupport: false, pendingPlanId: '' };
    if (choice.startsWith('support:') || choice.startsWith('razorpay:')) {
      const pending = parseSupportChoice(choice.replace(/^razorpay:/, 'support:'));
      return {
        needsPlan: false,
        pendingSupport: choice.startsWith('support:'),
        pendingPayment: choice.startsWith('razorpay:'),
        pendingPlanId: pending.planId,
        pendingPeriodKey: pending.periodKey
      };
    }
    return empty;
  } catch (error) {
    if (/no such column|no such table/i.test(String(error?.message || error))) return empty;
    throw error;
  }
}

export async function chooseSignupPlan(env, principal, payload = {}) {
  const workspaceId = principal?.workspace?.workspaceId;
  const workspace = workspaceId
    ? await env.DB.prepare('SELECT kind FROM workspaces WHERE workspace_id=?1').bind(workspaceId).first()
    : null;
  if (!workspace || workspace.kind !== 'client') {
    throw signupError(409, 'This workspace already has a plan choice.');
  }
  const planId = String(payload.planId || '').trim();
  const periodKey = String(payload.periodKey || '').trim();
  const listed = await listPublicPlans(env);
  const plan = listed.items.find(item => item.planId === planId);
  if (!plan) throw signupError(404, 'Choose an active plan.');
  const period = periodKey ? (plan.periods || []).find(item => item.key === periodKey) : null;
  if (periodKey && !period) throw signupError(400, 'Choose a monthly, quarterly, half yearly, or yearly period.');
  const price = period?.price || plan.price;
  await assertClientPlanChangeAllowed(env, workspaceId, planId);
  if (price?.totalAmount === '0.00') {
    await assignWorkspacePlan(env, principal, workspaceId, {
      planId,
      periodKey: period?.key || '',
      effectiveFrom: businessToday(),
      clientChoice: true
    });
    await env.DB.prepare(`UPDATE workspaces SET plan_choice='', updated_at=?2 WHERE workspace_id=?1`)
      .bind(workspaceId, new Date().toISOString()).run();
    return { ok: true, activated: true, redirect: '' };
  }
  const supportChoice = period ? `support:${planId}:${period.key}` : `support:${planId}`;
  const fallbackToSupport = async () => {
    await env.DB.prepare(`UPDATE workspaces SET plan_choice=?2, updated_at=?3 WHERE workspace_id=?1`)
      .bind(workspaceId, supportChoice, new Date().toISOString()).run();
    return { ok: true, activated: false, redirect: PAID_PLAN_SUPPORT_URL, plan, period: period || null };
  };
  if (!period?.key) return fallbackToSupport();
  try {
    return await startWorkspaceSubscription(env, principal, { planId, periodKey: period.key });
  } catch (error) {
    if (error?.code === 'billing_details_required') throw error;
    // Keep the support path when Razorpay is missing, unmapped, or temporarily unavailable.
    if ([409, 502, 503].includes(Number(error?.status))) return fallbackToSupport();
    throw error;
  }
}

export async function signupBilling(env, workspaceId) {
  const emptyPrice = { currency: 'INR', baseAmount: '0.00', taxPercent: '0.00', taxAmount: '0.00', totalAmount: '0.00' };
  let workspace = null;
  try {
    workspace = await env.DB.prepare('SELECT name, kind, plan_choice FROM workspaces WHERE workspace_id=?1')
      .bind(workspaceId).first();
  } catch (error) {
    if (!/no such column/i.test(String(error?.message || error))) throw error;
    workspace = await env.DB.prepare('SELECT name, kind FROM workspaces WHERE workspace_id=?1')
      .bind(workspaceId).first();
  }
  const choice = String(workspace?.plan_choice || '');
  await syncWorkspaceSubscriptionWithRazorpay(env, workspaceId);
  const active = await effectivePlan(env, workspaceId);
  const razorpay = await subscriptionBillingSummary(env, workspaceId);
  let pending = null;
  let price = emptyPrice;
  const pendingChoice = parseSupportChoice(choice.startsWith('razorpay:') ? choice.replace(/^razorpay:/, 'support:') : choice);
  if (pendingChoice.planId) {
    const row = await env.DB.prepare(`SELECT plan_id, name, validity_days, base_amount_paise, tax_rate_bps
      FROM plans WHERE plan_id=?1`).bind(pendingChoice.planId).first();
    if (row) {
      let period = null;
      if (pendingChoice.periodKey) {
        try {
          period = await env.DB.prepare(`SELECT period_key, base_amount_paise FROM plan_periods
            WHERE plan_id=?1 AND period_key=?2`).bind(pendingChoice.planId, pendingChoice.periodKey).first();
        } catch (error) {
          if (!/no such table/i.test(String(error?.message || error))) throw error;
        }
      }
      const catalog = BILLING_PERIODS.find(item => item.key === pendingChoice.periodKey) || null;
      pending = {
        planId: row.plan_id,
        name: row.name,
        periodKey: pendingChoice.periodKey,
        periodLabel: catalog?.label || '',
        validityDays: period ? (catalog?.validityDays || 0) : (Number(row.validity_days) > 0 ? Number(row.validity_days) : null)
      };
      if (!active?.planId) price = planPrice(period?.base_amount_paise ?? row.base_amount_paise, row.tax_rate_bps);
    }
  }
  if (!pending && razorpay && ['created', 'authenticated', 'pending', 'halted'].includes(razorpay.status)) {
    pending = {
      planId: razorpay.planId,
      name: razorpay.planName,
      periodKey: razorpay.periodKey,
      periodLabel: razorpay.periodLabel,
      validityDays: null
    };
  }
  let activePeriodLabel = '';
  let currentBaseAmount = '';
  if (active?.planId) {
    const row = await env.DB.prepare('SELECT base_amount_paise, tax_rate_bps FROM plans WHERE plan_id=?1')
      .bind(active.planId).first();
    currentBaseAmount = planPrice(row?.base_amount_paise, 0).baseAmount;
    let basePaise = row?.base_amount_paise;
    if (active.periodKey) {
      try {
        const period = await env.DB.prepare(`SELECT base_amount_paise FROM plan_periods
          WHERE plan_id=?1 AND period_key=?2`).bind(active.planId, active.periodKey).first();
        if (period) basePaise = period.base_amount_paise;
      } catch (error) {
        if (!/no such table/i.test(String(error?.message || error))) throw error;
      }
      activePeriodLabel = active.periodLabel || '';
    }
    price = planPrice(basePaise, row?.tax_rate_bps);
  }
  let status = active ? 'active' : 'none';
  if (!active) {
    if (razorpay?.status === 'created') status = 'pending_payment';
    else if (choice.startsWith('support:') || choice.startsWith('razorpay:')) status = 'pending_support';
  } else if (razorpay?.graceUntil) {
    status = 'grace';
  } else if (active && razorpay?.cancelAtPeriodEnd) {
    status = 'cancel_scheduled';
  }
  const credit = active ? await unusedPlanCredit(env, workspaceId) : null;
  return {
    ok: true,
    companyName: workspace?.name || '',
    subscription: {
      status,
      planId: active?.planId || '',
      currentBaseAmount,
      planName: active?.name || pending?.name || '',
      pendingPlanId: pending?.planId || '',
      pendingPlanName: pending?.name || '',
      periodKey: active?.periodKey || pending?.periodKey || '',
      periodLabel: activePeriodLabel || pending?.periodLabel || '',
      effectiveFrom: active?.effectiveFrom || '',
      validThrough: active?.validThrough || '',
      validityDays: active?.validityDays || pending?.validityDays || null,
      autoRenew: Boolean(active?.autoRenew),
      graceUntil: razorpay?.graceUntil || '',
      razorpayStatus: razorpay?.status || '',
      cancelAtPeriodEnd: Boolean(razorpay?.cancelAtPeriodEnd),
      canCancel: Boolean(
        active?.planId
        && razorpay?.razorpaySubscriptionId
        && ['active', 'authenticated'].includes(razorpay.status)
        && !razorpay.cancelAtPeriodEnd
      )
    },
    credit: credit && credit.creditPaise > 0 ? {
      creditAmount: credit.creditAmount,
      remainingDays: credit.remainingDays,
      validThrough: credit.validThrough
    } : null,
    billing: price,
    trialRemaining: await clientTrialRemaining(env, workspaceId),
    supportUrl: status === 'pending_support' ? PAID_PLAN_SUPPORT_URL : ''
  };
}
