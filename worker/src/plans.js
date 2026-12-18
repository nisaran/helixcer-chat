const PLAN_TIME_ZONE = 'Asia/Kolkata';

export const PLAN_FEATURES = [
  { key: 'chat', label: 'Chat' },
  { key: 'contacts', label: 'Contacts' },
  { key: 'campaigns', label: 'Campaigns' },
  { key: 'channels', label: 'Channels' },
  { key: 'templates', label: 'WhatsApp templates' },
  { key: 'payments', label: 'WhatsApp payments' },
  { key: 'importChat', label: 'Import chat' },
  { key: 'integrations', label: 'Integrations' },
  { key: 'api', label: 'Developer API' },
  { key: 'team', label: 'Team' },
  { key: 'automation', label: 'Automation' },
  { key: 'customAutomations', label: 'Custom automations' }
];

export const PLAN_LIMITS = [
  { key: 'members', label: 'Team members' },
  { key: 'channels', label: 'Channels' },
  { key: 'contacts', label: 'Contacts' },
  { key: 'campaigns', label: 'Campaigns' },
  { key: 'customAutomations', label: 'Custom automations' }
];

const FEATURE_KEYS = new Set(PLAN_FEATURES.map(item => item.key));
const LIMIT_KEYS = new Set(PLAN_LIMITS.map(item => item.key));

function planError(status, message) {
  const error = new Error(message);
  error.status = status;
  error.code = status === 403 ? 'plan_restricted' : 'invalid_request';
  return error;
}

export function businessToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PLAN_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(now);
}

export function normalizeFeatures(value) {
  const source = value && typeof value === 'object' ? value : {};
  const features = {};
  for (const key of FEATURE_KEYS) features[key] = source[key] !== false;
  return features;
}

export function normalizeLimits(value) {
  const source = value && typeof value === 'object' ? value : {};
  const limits = {};
  for (const key of LIMIT_KEYS) {
    if (source[key] === '' || source[key] === null || source[key] === undefined) continue;
    const number = Number(source[key]);
    if (!Number.isInteger(number) || number < 0 || number > 10000000) {
      throw planError(400, 'Plan limits must be a whole number, or left blank for no limit.');
    }
    limits[key] = number;
  }
  return limits;
}

function cleanName(value) {
  const name = String(value || '').trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 80) throw planError(400, 'Plan name must be 2 to 80 characters.');
  return name;
}

function cleanDescription(value) {
  const text = String(value || '').replace(/\r\n?/g, '\n').trim();
  if (text.length > 500) throw planError(400, 'Plan description must be 500 characters or fewer.');
  return text;
}

function cleanHsnSac(value) {
  const text = String(value ?? '').replace(/\s+/g, '').trim();
  if (text.length > 16) throw planError(400, 'SAC / HSN code must be 16 characters or fewer.');
  return text;
}

function cleanStatus(value, fallback = 'active') {
  const status = String(value || fallback);
  if (status !== 'active' && status !== 'inactive') throw planError(400, 'Plan status must be active or inactive.');
  return status;
}

function roundRupee(paise) {
  return Math.round((Number(paise) || 0) / 100) * 100;
}

function rupeesToPaise(value, label) {
  const text = String(value ?? '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) throw planError(400, `${label} must be a rupee amount with up to 2 decimals.`);
  const [whole, fraction = ''] = text.split('.');
  const paise = Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
  if (paise > 10000000000) throw planError(400, `${label} is too large.`);
  return paise;
}

function percentToBps(value) {
  const text = String(value ?? '').trim();
  if (text === '') return 0;
  if (!/^\d+(\.\d{1,2})?$/.test(text)) throw planError(400, 'Tax percent must be from 0 to 100, with up to 2 decimals.');
  const [whole, fraction = ''] = text.split('.');
  const bps = Number(whole) * 100 + Number((fraction + '00').slice(0, 2));
  if (bps > 10000) throw planError(400, 'Tax percent must be from 0 to 100.');
  return bps;
}

export function planPrice(baseAmountPaise, taxRateBps) {
  const base = Math.max(0, Number(baseAmountPaise) || 0);
  const rate = Math.max(0, Number(taxRateBps) || 0);
  const tax = Math.round(base * rate / 10000);
  const formatPaise = (paise) => {
    const abs = Math.abs(Math.round(paise));
    return `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
  };
  const formatPercent = (bps) => {
    const abs = Math.abs(Math.round(bps));
    return `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
  };
  return {
    currency: 'INR',
    baseAmount: formatPaise(base),
    taxPercent: formatPercent(rate),
    taxAmount: formatPaise(tax),
    totalAmount: formatPaise(base + tax)
  };
}

export const BILLING_PERIODS = [
  { key: 'monthly', label: 'Monthly', months: 1, validityDays: 30, suffix: 'month' },
  { key: 'quarterly', label: 'Quarterly', months: 3, validityDays: 90, suffix: 'quarter' },
  { key: 'halfyearly', label: 'Half yearly', months: 6, validityDays: 180, suffix: 'half year' },
  { key: 'yearly', label: 'Yearly', months: 12, validityDays: 365, suffix: 'year' }
];

export function periodBasePaise(monthlyPaise, months, discountBps) {
  const monthly = Math.max(0, Number(monthlyPaise) || 0);
  const span = Math.max(1, Number(months) || 1);
  const discount = Math.min(10000, Math.max(0, Number(discountBps) || 0));
  return roundRupee(monthly * span * (10000 - discount) / 10000);
}

function periodCatalog(key) {
  return BILLING_PERIODS.find(item => item.key === key) || null;
}

function periodView(row, taxRateBps) {
  const catalog = periodCatalog(row.period_key);
  if (!catalog) return null;
  const base = Number(row.base_amount_paise) || 0;
  const perMonth = roundRupee(base / catalog.months);
  return {
    key: catalog.key,
    label: catalog.label,
    months: catalog.months,
    validityDays: catalog.validityDays,
    suffix: catalog.suffix,
    discountPercent: planPrice(0, row.discount_bps).taxPercent,
    price: planPrice(base, taxRateBps),
    perMonthAmount: planPrice(perMonth, 0).baseAmount,
    razorpayPlanId: String(row.razorpay_plan_id || ''),
    billingDescription: String(row.billing_description || '').trim()
  };
}

const PERIOD_DESCRIPTION_FIELDS = {
  monthly: 'monthlyBillingDescription',
  quarterly: 'quarterlyBillingDescription',
  halfyearly: 'halfYearlyBillingDescription',
  yearly: 'yearlyBillingDescription'
};

async function existingPeriodDescriptions(env, planId) {
  try {
    const result = await env.DB.prepare(`SELECT period_key, billing_description FROM plan_periods WHERE plan_id=?1`)
      .bind(planId).all();
    const map = {};
    for (const row of result.results || []) map[row.period_key] = String(row.billing_description || '');
    return map;
  } catch (error) {
    if (/no such table|no such column|has no column named/i.test(String(error?.message || error))) return {};
    throw error;
  }
}

function periodBillingDescription(payload, key, previous) {
  const field = PERIOD_DESCRIPTION_FIELDS[key];
  if (!payload || payload[field] === undefined) return String(previous || '').trim().slice(0, 500);
  try {
    return cleanDescription(payload[field]);
  } catch (error) {
    if (error?.status === 400) throw planError(400, 'Billing description must be 500 characters or fewer.');
    throw error;
  }
}

function priceFromPayload(payload, current = {}) {
  const base = roundRupee(payload?.baseAmount === undefined
    ? Number(current.base_amount_paise) || 0
    : rupeesToPaise(payload.baseAmount, 'Plan amount'));
  const taxRate = payload?.taxPercent === undefined
    ? Number(current.tax_rate_bps) || 0
    : percentToBps(payload.taxPercent);
  return { base, taxRate };
}

export function addCalendarDays(date, days) {
  const [year, month, day] = String(date).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** Add whole calendar months, clamping the day (31 Jan + 1 month → 28/29 Feb). */
export function addCalendarMonths(date, months) {
  const [year, month, day] = String(date).split('-').map(Number);
  const span = Math.trunc(Number(months) || 0);
  const anchor = new Date(Date.UTC(year, month - 1 + span, 1));
  const lastDay = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 0)).getUTCDate();
  anchor.setUTCDate(Math.min(day, lastDay));
  return anchor.toISOString().slice(0, 10);
}

/** Inclusive day count from `from` through `through` (both YYYY-MM-DD). */
export function inclusiveDayCount(from, through) {
  if (!from || !through || String(through) < String(from)) return 0;
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${through}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return Math.round((end - start) / 86400000) + 1;
}

/**
 * Paid billing periods follow Razorpay anniversary cycles (date + N months),
 * not fixed 30/90/180/365 day blocks.
 */
export function periodValidThrough(effectiveFrom, months) {
  if (!effectiveFrom) return '';
  const span = Math.max(1, Math.trunc(Number(months) || 1));
  return addCalendarMonths(effectiveFrom, span);
}

export function planValidThrough(effectiveFrom, validityDays) {
  const days = Number(validityDays) || 0;
  if (days <= 0 || !effectiveFrom) return '';
  return addCalendarDays(effectiveFrom, days - 1);
}

function cleanValidityDays(value) {
  if (value === '' || value === null || value === undefined || Number(value) === 0) return 0;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > 36500) {
    throw planError(400, 'Validity must be a whole number of days, or left blank so the plan does not expire.');
  }
  return number;
}

function cleanDate(value) {
  const date = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw planError(400, 'Choose the date the plan should take effect.');
  const [year, month, day] = date.split('-').map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    throw planError(400, 'Choose a real calendar date for the plan.');
  }
  return date;
}

function parseJson(value, fallback) {
  try {
    const parsed = JSON.parse(value || '');
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

const PLAN_COLUMNS = `plan_id,name,description,hsn_sac,status,features_json,limits_json,notes,base_amount_paise,tax_rate_bps,validity_days,created_at,updated_at`;
const PLAN_COLUMNS_LEGACY = `plan_id,name,status,features_json,limits_json,notes,base_amount_paise,tax_rate_bps,validity_days,created_at,updated_at`;

function planView(row, periodRows = []) {
  const periods = (periodRows || []).map(period => periodView(period, row.tax_rate_bps)).filter(Boolean);
  return {
    planId: row.plan_id,
    name: row.name,
    description: String(row.description || ''),
    hsnSac: String(row.hsn_sac || ''),
    status: row.status,
    features: normalizeFeatures(parseJson(row.features_json, {})),
    limits: normalizeLimits(parseJson(row.limits_json, {})),
    price: planPrice(row.base_amount_paise, row.tax_rate_bps),
    validityDays: Number(row.validity_days) > 0 ? Number(row.validity_days) : null,
    billingPeriods: periods.length > 0,
    periods,
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function selectPlanRow(env, planId) {
  try {
    return await env.DB.prepare(`SELECT ${PLAN_COLUMNS} FROM plans WHERE plan_id=?1`).bind(planId).first();
  } catch (error) {
    if (!/no such column|has no column named/i.test(String(error?.message || error))) throw error;
    return await env.DB.prepare(`SELECT ${PLAN_COLUMNS_LEGACY} FROM plans WHERE plan_id=?1`).bind(planId).first();
  }
}

async function periodsByPlan(env) {
  try {
    const result = await env.DB.prepare(`SELECT period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order,razorpay_plan_id,billing_description
      FROM plan_periods ORDER BY sort_order, period_key`).all();
    const grouped = new Map();
    for (const row of result.results || []) {
      const list = grouped.get(row.plan_id) || [];
      list.push(row);
      grouped.set(row.plan_id, list);
    }
    return grouped;
  } catch (error) {
    if (missingTable(error)) return new Map();
    if (!/no such column|has no column named/i.test(String(error?.message || error))) throw error;
    try {
      const withIds = await env.DB.prepare(`SELECT period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order,razorpay_plan_id
        FROM plan_periods ORDER BY sort_order, period_key`).all();
      const groupedIds = new Map();
      for (const row of withIds.results || []) {
        const list = groupedIds.get(row.plan_id) || [];
        list.push(row);
        groupedIds.set(row.plan_id, list);
      }
      return groupedIds;
    } catch (inner) {
      if (!/no such column|has no column named/i.test(String(inner?.message || inner))) throw inner;
    }
    const result = await env.DB.prepare(`SELECT period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order
      FROM plan_periods ORDER BY sort_order, period_key`).all();
    const grouped = new Map();
    for (const row of result.results || []) {
      const list = grouped.get(row.plan_id) || [];
      list.push(row);
      grouped.set(row.plan_id, list);
    }
    return grouped;
  }
}

const PERIOD_OFFERS = {
  monthly: 'offerMonthly',
  quarterly: 'offerQuarterly',
  halfyearly: 'offerHalfYearly',
  yearly: 'offerYearly'
};

function selectedPeriodKeys(payload) {
  if (!payload) return null;
  const named = BILLING_PERIODS.some(period => payload[PERIOD_OFFERS[period.key]] !== undefined);
  if (!named && payload.billingPeriods === undefined) return null;
  if (!named) return payload.billingPeriods === true ? BILLING_PERIODS.map(period => period.key) : [];
  return BILLING_PERIODS.filter(period => payload[PERIOD_OFFERS[period.key]] === true).map(period => period.key);
}

async function existingRazorpayPlanIds(env, planId) {
  try {
    const result = await env.DB.prepare(`SELECT period_key, razorpay_plan_id FROM plan_periods WHERE plan_id=?1`)
      .bind(planId).all();
    const map = {};
    for (const row of result.results || []) map[row.period_key] = String(row.razorpay_plan_id || '');
    return map;
  } catch (error) {
    if (/no such table|no such column/i.test(String(error?.message || error))) return {};
    throw error;
  }
}

async function replacePlanPeriods(env, planId, monthlyPaise, payload) {
  const keys = selectedPeriodKeys(payload);
  if (!keys) return;
  const preserved = await existingRazorpayPlanIds(env, planId);
  const previousDescriptions = await existingPeriodDescriptions(env, planId);
  const overrides = payload?.razorpayPlanIds && typeof payload.razorpayPlanIds === 'object'
    ? payload.razorpayPlanIds
    : {};
  try {
    await env.DB.prepare('DELETE FROM plan_periods WHERE plan_id=?1').bind(planId).run();
  } catch (error) {
    if (missingTable(error)) {
      if (keys.length > 0) throw planError(503, 'Billing periods are not ready yet.');
      return;
    }
    throw error;
  }
  if (!keys.length) return;
  const discounts = {
    monthly: 0,
    quarterly: percentToBps(payload.quarterlyDiscount ?? 0),
    halfyearly: percentToBps(payload.halfYearlyDiscount ?? 0),
    yearly: percentToBps(payload.yearlyDiscount ?? 0)
  };
  const chosen = new Set(keys);
  let order = 0;
  for (const period of BILLING_PERIODS) {
    if (!chosen.has(period.key)) continue;
    const base = periodBasePaise(monthlyPaise, period.months, discounts[period.key]);
    const razorpayPlanId = String(
      overrides[period.key] !== undefined ? overrides[period.key] : (preserved[period.key] || '')
    ).trim();
    const billingDescription = periodBillingDescription(payload, period.key, previousDescriptions[period.key]);
    try {
      await env.DB.prepare(`INSERT INTO plan_periods
          (period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order,razorpay_plan_id,billing_description)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`)
        .bind(crypto.randomUUID(), planId, period.key, period.months, discounts[period.key], base, order, razorpayPlanId, billingDescription).run();
    } catch (error) {
      if (!/no such column|has no column named/i.test(String(error?.message || error))) throw error;
      try {
        await env.DB.prepare(`INSERT INTO plan_periods
            (period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order,razorpay_plan_id)
          VALUES (?1,?2,?3,?4,?5,?6,?7,?8)`)
          .bind(crypto.randomUUID(), planId, period.key, period.months, discounts[period.key], base, order, razorpayPlanId).run();
      } catch (inner) {
        if (!/no such column|has no column named/i.test(String(inner?.message || inner))) throw inner;
        try {
          await env.DB.prepare(`INSERT INTO plan_periods
              (period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order,billing_description)
            VALUES (?1,?2,?3,?4,?5,?6,?7,?8)`)
            .bind(crypto.randomUUID(), planId, period.key, period.months, discounts[period.key], base, order, billingDescription).run();
        } catch (legacy) {
          if (!/no such column|has no column named/i.test(String(legacy?.message || legacy))) throw legacy;
          await env.DB.prepare(`INSERT INTO plan_periods
              (period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order)
            VALUES (?1,?2,?3,?4,?5,?6,?7)`)
            .bind(crypto.randomUUID(), planId, period.key, period.months, discounts[period.key], base, order).run();
        }
      }
    }
    order += 1;
  }
}

function missingTable(error) {
  return /no such table/i.test(String(error?.message || error));
}

async function planList(env, rows) {
  const periods = await periodsByPlan(env);
  return { ok: true, items: (rows || []).map(row => planView(row, periods.get(row.plan_id))) };
}

export async function listPlans(env) {
  try {
    const result = await env.DB.prepare(`SELECT ${PLAN_COLUMNS}
      FROM plans ORDER BY sort_order, name COLLATE NOCASE, plan_id`).all();
    return planList(env, result.results);
  } catch (error) {
    if (missingTable(error)) return { ok: true, items: [] };
    if (!/no such column|has no column named/i.test(String(error?.message || error))) throw error;
    try {
      const result = await env.DB.prepare(`SELECT ${PLAN_COLUMNS_LEGACY}
        FROM plans ORDER BY sort_order, name COLLATE NOCASE, plan_id`).all();
      return planList(env, result.results);
    } catch (inner) {
      if (!/no such column|has no column named/i.test(String(inner?.message || inner))) throw inner;
      const result = await env.DB.prepare(`SELECT ${PLAN_COLUMNS_LEGACY}
        FROM plans ORDER BY status, name COLLATE NOCASE`).all();
      return planList(env, result.results);
    }
  }
}

async function nextSortOrder(env) {
  try {
    const row = await env.DB.prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM plans').first();
    return Number(row?.next_order) || 0;
  } catch (error) {
    if (/no such column|has no column named/i.test(String(error?.message || error))) return null;
    throw error;
  }
}

export async function createPlan(env, payload) {
  const name = cleanName(payload?.name);
  const description = cleanDescription(payload?.description);
  const hsnSac = cleanHsnSac(payload?.hsnSac);
  const status = cleanStatus(payload?.status, 'active');
  const features = normalizeFeatures(payload?.features);
  const limits = normalizeLimits(payload?.limits);
  const notes = String(payload?.notes || '').trim().slice(0, 2000);
  const validityDays = cleanValidityDays(payload?.validityDays);
  const { base, taxRate } = priceFromPayload(payload);
  const now = new Date().toISOString();
  const planId = crypto.randomUUID();
  const sortOrder = await nextSortOrder(env);
  try {
    if (sortOrder === null) {
      await env.DB.prepare(`INSERT INTO plans
          (plan_id,name,description,hsn_sac,status,features_json,limits_json,notes,base_amount_paise,tax_rate_bps,validity_days,created_at,updated_at)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?12)`)
        .bind(planId, name, description, hsnSac, status, JSON.stringify(features), JSON.stringify(limits), notes, base, taxRate, validityDays, now).run();
    } else {
      await env.DB.prepare(`INSERT INTO plans
          (plan_id,name,description,hsn_sac,status,features_json,limits_json,notes,base_amount_paise,tax_rate_bps,validity_days,sort_order,created_at,updated_at)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?13)`)
        .bind(planId, name, description, hsnSac, status, JSON.stringify(features), JSON.stringify(limits), notes, base, taxRate, validityDays, sortOrder, now).run();
    }
  } catch (error) {
    if (!/no such column|has no column named/i.test(String(error?.message || error))) throw error;
    if (sortOrder === null) {
      await env.DB.prepare(`INSERT INTO plans
          (plan_id,name,status,features_json,limits_json,notes,base_amount_paise,tax_rate_bps,validity_days,created_at,updated_at)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?10)`)
        .bind(planId, name, status, JSON.stringify(features), JSON.stringify(limits), notes, base, taxRate, validityDays, now).run();
    } else {
      await env.DB.prepare(`INSERT INTO plans
          (plan_id,name,status,features_json,limits_json,notes,base_amount_paise,tax_rate_bps,validity_days,sort_order,created_at,updated_at)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?11)`)
        .bind(planId, name, status, JSON.stringify(features), JSON.stringify(limits), notes, base, taxRate, validityDays, sortOrder, now).run();
    }
  }
  await replacePlanPeriods(env, planId, base, payload);
  const row = await selectPlanRow(env, planId);
  const periods = await periodsByPlan(env);
  return { ok: true, item: planView(row, periods.get(planId)) };
}

export async function movePlan(env, planId, payload = {}) {
  const direction = String(payload?.direction || '');
  if (direction !== 'up' && direction !== 'down') throw planError(400, 'Choose up or down.');
  let rows;
  try {
    const result = await env.DB.prepare(`SELECT plan_id FROM plans ORDER BY sort_order, name COLLATE NOCASE, plan_id`).all();
    rows = result.results || [];
  } catch (error) {
    if (missingTable(error)) throw planError(404, 'Plan not found.');
    throw error;
  }
  const index = rows.findIndex(row => row.plan_id === planId);
  if (index < 0) throw planError(404, 'Plan not found.');
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= rows.length) return listPlans(env);
  const ordered = rows.map(row => row.plan_id);
  const [moved] = ordered.splice(index, 1);
  ordered.splice(target, 0, moved);
  const now = new Date().toISOString();
  for (let position = 0; position < ordered.length; position += 1) {
    await env.DB.prepare('UPDATE plans SET sort_order=?2, updated_at=?3 WHERE plan_id=?1')
      .bind(ordered[position], position, now).run();
  }
  return listPlans(env);
}

export async function updatePlan(env, planId, payload) {
  const current = await selectPlanRow(env, planId);
  if (!current) throw planError(404, 'Plan not found.');
  const name = payload?.name === undefined ? current.name : cleanName(payload.name);
  const description = payload?.description === undefined
    ? String(current.description || '')
    : cleanDescription(payload.description);
  const hsnSac = payload?.hsnSac === undefined
    ? String(current.hsn_sac || '')
    : cleanHsnSac(payload.hsnSac);
  const status = payload?.status === undefined ? current.status : cleanStatus(payload.status);
  const features = payload?.features === undefined
    ? normalizeFeatures(parseJson(current.features_json, {}))
    : normalizeFeatures(payload.features);
  const limits = payload?.limits === undefined
    ? normalizeLimits(parseJson(current.limits_json, {}))
    : normalizeLimits(payload.limits);
  const notes = payload?.notes === undefined ? (current.notes || '') : String(payload.notes || '').trim().slice(0, 2000);
  const validityDays = payload?.validityDays === undefined
    ? Number(current.validity_days) || 0
    : cleanValidityDays(payload.validityDays);
  const { base, taxRate } = priceFromPayload(payload, current);
  const now = new Date().toISOString();
  try {
    await env.DB.prepare(`UPDATE plans
      SET name=?2,description=?3,hsn_sac=?4,status=?5,features_json=?6,limits_json=?7,notes=?8,base_amount_paise=?9,tax_rate_bps=?10,validity_days=?11,updated_at=?12
      WHERE plan_id=?1`)
      .bind(planId, name, description, hsnSac, status, JSON.stringify(features), JSON.stringify(limits), notes, base, taxRate, validityDays, now).run();
  } catch (error) {
    if (!/no such column|has no column named/i.test(String(error?.message || error))) throw error;
    await env.DB.prepare(`UPDATE plans
      SET name=?2,status=?3,features_json=?4,limits_json=?5,notes=?6,base_amount_paise=?7,tax_rate_bps=?8,validity_days=?9,updated_at=?10
      WHERE plan_id=?1`)
      .bind(planId, name, status, JSON.stringify(features), JSON.stringify(limits), notes, base, taxRate, validityDays, now).run();
  }
  await replacePlanPeriods(env, planId, base, payload);
  const row = await selectPlanRow(env, planId);
  const periods = await periodsByPlan(env);
  return { ok: true, item: planView(row, periods.get(planId)) };
}

function assignmentValidity(row) {
  const chosen = Number(row.assignment_validity_days) || 0;
  return chosen > 0 ? chosen : Number(row.validity_days) || 0;
}

/** Paid periods use calendar-month anniversaries (same as Razorpay); trials use fixed day counts. */
export function assignmentValidThrough(row) {
  if (!row?.effective_from) return '';
  const period = periodCatalog(row.period_key);
  const assignmentDays = Number(row.assignment_validity_days) || 0;
  if (period) {
    const calendarThrough = periodValidThrough(row.effective_from, period.months);
    if (assignmentDays > 0) {
      const calendarDaySpan = inclusiveDayCount(row.effective_from, calendarThrough);
      // Billing grace shortens the assignment (fewer days than a full paid period).
      if (assignmentDays < calendarDaySpan) {
        return planValidThrough(row.effective_from, assignmentDays);
      }
    }
    return calendarThrough;
  }
  const days = assignmentValidity(row);
  if (!days) {
    const keys = Array.isArray(row.plan_period_keys) ? row.plan_period_keys : [];
    const key = keys.includes('monthly') ? 'monthly' : keys.find(item => periodCatalog(item));
    const fallback = periodCatalog(key);
    if (fallback) return periodValidThrough(row.effective_from, fallback.months);
  }
  return planValidThrough(row.effective_from, days);
}

function assignmentValidityDays(row) {
  const through = assignmentValidThrough(row);
  if (!through) return 0;
  return inclusiveDayCount(row.effective_from, through);
}

function normalizeAssignmentRows(rows) {
  return (rows || []).map(row => ({
    ...row,
    validity_days: assignmentValidity(row),
    period_key: row.period_key || ''
  }));
}

async function withPlanPeriods(env, rows) {
  const normalized = normalizeAssignmentRows(rows);
  try {
    const result = await env.DB.prepare('SELECT plan_id, period_key FROM plan_periods').all();
    const byPlan = new Map();
    for (const item of result.results || []) {
      const list = byPlan.get(item.plan_id) || [];
      list.push(String(item.period_key || ''));
      byPlan.set(item.plan_id, list);
    }
    return normalized.map(row => ({ ...row, plan_period_keys: byPlan.get(row.plan_id) || [] }));
  } catch (error) {
    if (/no such table|no such column/i.test(String(error?.message || error))) return normalized;
    throw error;
  }
}

async function assignmentsFor(env, workspaceId) {
  try {
    const result = await env.DB.prepare(`SELECT a.assignment_id,a.workspace_id,a.plan_id,a.effective_from,a.created_at,a.created_by_email,
        a.period_key,a.validity_days AS assignment_validity_days,a.auto_renew,
        p.name,p.status,p.features_json,p.limits_json,p.validity_days
      FROM workspace_plans a JOIN plans p ON p.plan_id=a.plan_id
      WHERE a.workspace_id=?1`).bind(workspaceId).all();
    return withPlanPeriods(env, result.results);
  } catch (error) {
    if (!/no such column|has no column named/i.test(String(error?.message || error))) throw error;
    try {
      const result = await env.DB.prepare(`SELECT a.assignment_id,a.workspace_id,a.plan_id,a.effective_from,a.created_at,a.created_by_email,
          a.period_key,a.validity_days AS assignment_validity_days,
          p.name,p.status,p.features_json,p.limits_json,p.validity_days
        FROM workspace_plans a JOIN plans p ON p.plan_id=a.plan_id
        WHERE a.workspace_id=?1`).bind(workspaceId).all();
      return withPlanPeriods(env, result.results);
    } catch (inner) {
      if (!/no such column|has no column named/i.test(String(inner?.message || inner))) throw inner;
      const result = await env.DB.prepare(`SELECT a.assignment_id,a.workspace_id,a.plan_id,a.effective_from,a.created_at,
          p.name,p.status,p.features_json,p.limits_json,p.validity_days
        FROM workspace_plans a JOIN plans p ON p.plan_id=a.plan_id
        WHERE a.workspace_id=?1`).bind(workspaceId).all();
      return withPlanPeriods(env, result.results);
    }
  }
}

function assignmentCovers(row, today) {
  if (!row || row.effective_from > today) return false;
  const through = assignmentValidThrough(row);
  return !through || today <= through;
}

function governingAssignments(rows) {
  const latest = new Map();
  for (const row of rows || []) {
    const key = `${row.workspace_id || ''}|${row.effective_from}`;
    const existing = latest.get(key);
    if (!existing || String(row.created_at || '') >= String(existing.created_at || '')) latest.set(key, row);
  }
  return [...latest.values()];
}

function splitAssignments(rows, today) {
  const governing = governingAssignments(rows);
  const started = governing
    .filter(row => row.effective_from <= today)
    .sort((a, b) => b.effective_from.localeCompare(a.effective_from));
  const current = started.find(row => assignmentCovers(row, today)) || null;
  const latestStarted = started[0] || null;
  const expired = latestStarted && !assignmentCovers(latestStarted, today) ? latestStarted : null;
  const scheduled = governing
    .filter(row => row.effective_from > today)
    .sort((a, b) => a.effective_from.localeCompare(b.effective_from))[0] || null;
  return { current, scheduled, expired };
}

function historyViews(rows, today, current) {
  const governingIds = new Set(governingAssignments(rows).map(row => row.assignment_id));
  return [...(rows || [])]
    .sort((a, b) => {
      const byDate = b.effective_from.localeCompare(a.effective_from);
      if (byDate) return byDate;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    })
    .map(row => {
      let status = 'ended';
      if (row.assignment_id === current?.assignment_id) status = 'in_effect';
      else if (!governingIds.has(row.assignment_id)) status = 'replaced';
      else if (row.effective_from > today) status = 'scheduled';
      return { ...assignmentView(row), status };
    });
}

function assignmentView(row) {
  if (!row) return null;
    return {
      assignmentId: row.assignment_id,
      planId: row.plan_id,
      name: row.name,
      status: row.status,
      effectiveFrom: row.effective_from,
      createdAt: row.created_at || '',
      createdBy: row.created_by_email || '',
    validityDays: (() => {
      const days = assignmentValidityDays(row);
      return days > 0 ? days : null;
    })(),
    validThrough: assignmentValidThrough(row),
    periodKey: row.period_key || '',
    periodLabel: periodCatalog(row.period_key)?.label || '',
    autoRenew: Number(row.auto_renew) === 1,
    features: normalizeFeatures(parseJson(row.features_json, {})),
    limits: normalizeLimits(parseJson(row.limits_json, {}))
  };
}

export async function workspacePlanState(env, workspaceId) {
  try {
    await renewDueAutoRenewals(env, workspaceId);
    const rows = await assignmentsFor(env, workspaceId);
    const today = businessToday();
    const { current, scheduled, expired } = splitAssignments(rows, today);
    return {
      current: assignmentView(current),
      scheduled: assignmentView(scheduled),
      expired: assignmentView(expired),
      history: historyViews(rows, today, current)
    };
  } catch (error) {
    if (missingTable(error)) return { current: null, scheduled: null, expired: null };
    throw error;
  }
}

function isTrialPlan(plan) {
  return (Number(plan?.base_amount_paise) || 0) <= 0 && (Number(plan?.validity_days) || 0) > 0;
}

function assignmentOrder(left, right) {
  const byDate = String(left.effective_from || '').localeCompare(String(right.effective_from || ''));
  if (byDate) return byDate;
  return String(left.created_at || '').localeCompare(String(right.created_at || ''));
}

/** Days already used on this trial, counted as inclusive calendar days the trial was in effect. */
export async function remainingTrialDays(env, workspaceId, planId, today = businessToday()) {
  const plan = await env.DB.prepare('SELECT plan_id, base_amount_paise, validity_days FROM plans WHERE plan_id=?1')
    .bind(planId).first();
  if (!isTrialPlan(plan)) return null;
  const validity = Number(plan.validity_days) || 0;
  const rows = await assignmentsFor(env, workspaceId);
  const governing = governingAssignments(rows);
  const governingIds = new Set(governing.map(row => row.assignment_id));
  const ordered = [...rows].sort(assignmentOrder);
  let used = 0;
  for (const row of ordered) {
    if (row.plan_id !== planId || row.effective_from > today) continue;
    const granted = assignmentValidityDays(row) || validity;
    const through = assignmentValidThrough(row);
    let days = 0;
    if (!governingIds.has(row.assignment_id)) {
      days = 1;
    } else {
      const next = governing
        .filter(item => item.assignment_id !== row.assignment_id)
        .filter(item => assignmentOrder(row, item) < 0)
        .sort(assignmentOrder)[0];
      let end = through || today;
      if (next) {
        if (next.effective_from <= row.effective_from) end = row.effective_from;
        else {
          const dayBefore = addCalendarDays(next.effective_from, -1);
          end = through && through < dayBefore ? through : dayBefore;
        }
      }
      if (end > today) end = today;
      if (through && end > through) end = through;
      days = next && next.effective_from <= row.effective_from
        ? 1
        : inclusiveDayCount(row.effective_from, end);
    }
    used += Math.min(Math.max(0, days), granted || days);
  }
  return Math.max(0, validity - used);
}

export async function clientTrialRemaining(env, workspaceId) {
  let rows = [];
  try {
    const result = await env.DB.prepare('SELECT plan_id, base_amount_paise, validity_days FROM plans').all();
    rows = result.results || [];
  } catch (error) {
    if (/no such table|no such column/i.test(String(error?.message || error))) return {};
    throw error;
  }
  const remaining = {};
  for (const row of rows) {
    if (!isTrialPlan(row)) continue;
    remaining[row.plan_id] = await remainingTrialDays(env, workspaceId, row.plan_id);
  }
  return remaining;
}

export async function assertClientPlanChangeAllowed(env, workspaceId, planId) {
  const current = await effectivePlan(env, workspaceId);
  if (!current?.planId || current.planId === planId) return current;
  const currentPlan = await env.DB.prepare('SELECT base_amount_paise FROM plans WHERE plan_id=?1')
    .bind(current.planId).first();
  const targetPlan = await env.DB.prepare('SELECT base_amount_paise FROM plans WHERE plan_id=?1')
    .bind(planId).first();
  const currentBase = Number(currentPlan?.base_amount_paise) || 0;
  const targetBase = Number(targetPlan?.base_amount_paise) || 0;
  if (targetBase < currentBase) {
    const until = current.validThrough ? ` on ${current.validThrough}` : '';
    throw planError(400, `Cancel the current plan first. After it ends${until}, you can start any plan.`);
  }
  return current;
}

export async function assignWorkspacePlan(env, principal, workspaceId, payload) {
  const workspace = await env.DB.prepare(`SELECT workspace_id,kind FROM workspaces WHERE workspace_id=?1`)
    .bind(workspaceId).first();
  if (!workspace || workspace.kind !== 'client') throw planError(404, 'Client workspace not found.');
  const plan = await env.DB.prepare('SELECT plan_id,status,name,base_amount_paise,validity_days FROM plans WHERE plan_id=?1')
    .bind(String(payload?.planId || '')).first();
  if (!plan) throw planError(404, 'Plan not found.');
  if (plan.status !== 'active') throw planError(409, 'Inactive plans cannot be applied. Choose an active plan.');
  const effectiveFrom = cleanDate(payload?.effectiveFrom);
  if (!payload?.razorpaySourced && effectiveFrom < businessToday()) {
    throw planError(400, 'Choose today or a later date. A plan cannot start in the past.');
  }
  if (payload?.clientChoice) {
    const current = await assertClientPlanChangeAllowed(env, workspaceId, plan.plan_id);
    if (current?.planId === plan.plan_id && isTrialPlan(plan)) {
      return { ok: true, ...(await workspacePlanState(env, workspaceId)) };
    }
  }
  let periodKey = String(payload?.periodKey || '').trim();
  let period = periodKey ? periodCatalog(periodKey) : null;
  if (periodKey && !period) throw planError(400, 'Choose a monthly, quarterly, half yearly, or yearly period.');
  if (!periodKey && !payload?.razorpaySourced) {
    periodKey = await defaultPeriodKey(env, plan.plan_id);
    period = periodKey ? periodCatalog(periodKey) : null;
  }
  let validityDays = period
    ? inclusiveDayCount(effectiveFrom, periodValidThrough(effectiveFrom, period.months))
    : 0;
  if (payload?.clientChoice && isTrialPlan(plan) && !period) {
    const remaining = await remainingTrialDays(env, workspaceId, plan.plan_id);
    if (!(remaining > 0)) throw planError(400, 'This trial has already been used.');
    validityDays = remaining;
  }
  const autoRenew = payload?.allowAutoRenew === true && payload?.autoRenew === true ? 1 : 0;
  if (autoRenew && !period && !(await planValidityDays(env, plan.plan_id))) {
    throw planError(400, 'Auto renew needs a plan that expires on its normal end date.');
  }
  await insertWorkspacePlan(env, {
    assignmentId: crypto.randomUUID(),
    workspaceId,
    planId: plan.plan_id,
    effectiveFrom,
    createdAt: new Date().toISOString(),
    email: principal?.user?.email || '',
    periodKey,
    validityDays,
    autoRenew
  });
  return { ok: true, ...(await workspacePlanState(env, workspaceId)) };
}

async function planValidityDays(env, planId) {
  const row = await env.DB.prepare('SELECT validity_days FROM plans WHERE plan_id=?1').bind(planId).first();
  return Number(row?.validity_days) || 0;
}

async function defaultPeriodKey(env, planId) {
  try {
    const result = await env.DB.prepare(`SELECT period_key FROM plan_periods WHERE plan_id=?1 ORDER BY sort_order, period_key`).bind(planId).all();
    const keys = (result.results || []).map(row => String(row.period_key || '')).filter(key => periodCatalog(key));
    if (keys.includes('monthly')) return 'monthly';
    return keys[0] || '';
  } catch (error) {
    if (/no such table|no such column/i.test(String(error?.message || error))) return '';
    throw error;
  }
}

async function insertWorkspacePlan(env, row) {
  try {
    await env.DB.prepare(`INSERT INTO workspace_plans
        (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days,auto_renew)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`)
      .bind(row.assignmentId, row.workspaceId, row.planId, row.effectiveFrom, row.createdAt, row.email, row.periodKey, row.validityDays, row.autoRenew ? 1 : 0).run();
  } catch (error) {
    if (!/no such column|has no column named/i.test(String(error?.message || error))) throw error;
    if (row.autoRenew) throw planError(503, 'Auto renew is not ready yet. Apply database migrations first.');
    try {
      await env.DB.prepare(`INSERT INTO workspace_plans
          (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email,period_key,validity_days)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?8)`)
        .bind(row.assignmentId, row.workspaceId, row.planId, row.effectiveFrom, row.createdAt, row.email, row.periodKey, row.validityDays).run();
    } catch (inner) {
      if (!/no such column|has no column named/i.test(String(inner?.message || inner))) throw inner;
      await env.DB.prepare(`INSERT INTO workspace_plans
          (assignment_id,workspace_id,plan_id,effective_from,created_at,created_by_email)
        VALUES (?1,?2,?3,?4,?5,?6)
        ON CONFLICT(workspace_id, effective_from) DO UPDATE SET
          plan_id=excluded.plan_id,
          created_at=excluded.created_at,
          created_by_email=excluded.created_by_email`)
        .bind(row.assignmentId, row.workspaceId, row.planId, row.effectiveFrom, row.createdAt, row.email).run();
    }
  }
}

/** Renew admin-applied special-client plans after their normal end date, without payment. */
export async function renewDueAutoRenewals(env, workspaceId = '') {
  const today = businessToday();
  let rows;
  try {
    const sql = workspaceId
      ? `SELECT DISTINCT workspace_id FROM workspace_plans WHERE auto_renew=1 AND workspace_id=?1`
      : `SELECT DISTINCT workspace_id FROM workspace_plans WHERE auto_renew=1`;
    const result = workspaceId
      ? await env.DB.prepare(sql).bind(workspaceId).all()
      : await env.DB.prepare(sql).all();
    rows = result.results || [];
  } catch (error) {
    if (/no such table|no such column/i.test(String(error?.message || error))) return { renewed: 0 };
    throw error;
  }
  let renewed = 0;
  for (const item of rows) {
    renewed += await renewWorkspaceAutoRenewal(env, item.workspace_id, today);
  }
  return { renewed };
}

async function renewWorkspaceAutoRenewal(env, workspaceId, today) {
  let renewed = 0;
  for (let step = 0; step < 36; step += 1) {
    const assignments = await assignmentsFor(env, workspaceId);
    const governing = governingAssignments(assignments);
    const started = governing
      .filter(row => row.effective_from <= today)
      .sort((a, b) => b.effective_from.localeCompare(a.effective_from) || String(b.created_at || '').localeCompare(String(a.created_at || '')));
    const latest = started[0];
    if (!latest || Number(latest.auto_renew) !== 1) return renewed;
    const through = assignmentValidThrough(latest);
    if (!through || today <= through) return renewed;
    const nextFrom = addCalendarDays(through, 1);
    const already = governing.some(row => row.effective_from >= nextFrom);
    if (already) return renewed;
    const period = periodCatalog(latest.period_key);
    const validityDays = period
      ? inclusiveDayCount(nextFrom, periodValidThrough(nextFrom, period.months))
      : Number(latest.assignment_validity_days) || 0;
    await insertWorkspacePlan(env, {
      assignmentId: crypto.randomUUID(),
      workspaceId,
      planId: latest.plan_id,
      effectiveFrom: nextFrom,
      createdAt: new Date().toISOString(),
      email: 'auto-renew@helixcer.com',
      periodKey: latest.period_key || '',
      validityDays,
      autoRenew: 1
    });
    renewed += 1;
  }
  return renewed;
}

async function workspaceKind(env, workspaceId) {
  try {
    const row = await env.DB.prepare('SELECT kind FROM workspaces WHERE workspace_id=?1').bind(workspaceId).first();
    return row?.kind || '';
  } catch (error) {
    if (/no such column|has no column named/i.test(String(error?.message || error))) return '';
    throw error;
  }
}

async function planAccess(env, workspaceId) {
  try {
    if (!workspaceId) return { required: false, plan: null };
    if (await workspaceKind(env, workspaceId) !== 'client') return { required: false, plan: null };
    await renewDueAutoRenewals(env, workspaceId);
    const rows = await assignmentsFor(env, workspaceId);
    const { current, expired } = splitAssignments(rows, businessToday());
    return { required: true, plan: assignmentView(current), expired: assignmentView(expired) };
  } catch (error) {
    if (missingTable(error)) return { required: false, plan: null };
    throw error;
  }
}

export async function effectivePlan(env, workspaceId) {
  const access = await planAccess(env, workspaceId);
  return access.plan;
}

export async function clientPlanView(env, workspaceId) {
  const access = await planAccess(env, workspaceId);
  if (!access.required) return null;
  if (!access.plan) {
    return {
      blocked: true,
      required: true,
      name: access.expired?.name || '',
      endedOn: access.expired?.validThrough || ''
    };
  }
  return access.plan;
}

function allowedWithoutPlan(pathname) {
  return pathname === '/api/me'
    || pathname.startsWith('/api/me/')
    || pathname === '/api/logout'
    || pathname === '/api/bootstrap'
    || pathname.startsWith('/api/notifications')
    || pathname.startsWith('/api/support')
    || pathname.startsWith('/api/push')
    || pathname === '/api/realtime'
    || pathname === '/api/workspace'
    || pathname.startsWith('/api/signup');
}

/** End product access while keeping the workspace active for login + subscription. */
export async function endWorkspacePlanAccess(env, workspaceId, endedOn = '') {
  if (!workspaceId) return { ok: true };
  const today = businessToday();
  const endDate = endedOn && String(endedOn) < today ? String(endedOn) : addCalendarDays(today, -1);
  const now = new Date().toISOString();
  let rows = [];
  try {
    rows = await assignmentsFor(env, workspaceId);
  } catch (error) {
    if (!missingTable(error)) throw error;
  }
  for (const row of governingAssignments(rows)) {
    const through = assignmentValidThrough(row);
    if (row.effective_from > today) {
      await env.DB.prepare(`UPDATE workspace_plans SET effective_from=?2, validity_days=1 WHERE assignment_id=?1`)
        .bind(row.assignment_id, endDate).run();
      continue;
    }
    if (through && through < today) continue;
    const days = inclusiveDayCount(row.effective_from, endDate);
    if (days < 1) {
      await env.DB.prepare(`UPDATE workspace_plans SET effective_from=?2, validity_days=1 WHERE assignment_id=?1`)
        .bind(row.assignment_id, endDate).run();
    } else {
      await env.DB.prepare(`UPDATE workspace_plans SET validity_days=?2 WHERE assignment_id=?1`)
        .bind(row.assignment_id, days).run();
    }
  }
  try {
    await env.DB.prepare(`UPDATE workspaces SET plan_choice='required', updated_at=?2
      WHERE workspace_id=?1 AND kind='client'`).bind(workspaceId, now).run();
  } catch (error) {
    if (!/no such column|no such table/i.test(String(error?.message || error))) throw error;
  }
  return { ok: true, endedOn: endDate };
}

function featureForPath(pathname) {
  if (pathname.startsWith('/api/v1/')) return 'api';
  if (pathname.startsWith('/api/contacts') || pathname.startsWith('/api/tags')) return 'contacts';
  if (pathname.startsWith('/api/campaigns')) return 'campaigns';
  if (pathname.startsWith('/api/channel-data/whatsapp-templates')) return 'templates';
  if (pathname.startsWith('/api/channel-data/whatsapp-payments')) return 'payments';
  if (pathname.startsWith('/api/channel-data/import-chat')) return 'importChat';
  if (pathname.startsWith('/api/channel-data/')) return 'channels';
  if (pathname.startsWith('/api/channels')) return 'channels';
  if (pathname.startsWith('/api/conversations') || pathname.startsWith('/api/messages') || pathname === '/api/search/messages') return 'chat';
  if (pathname.startsWith('/api/developer')) return 'api';
  if (pathname.startsWith('/api/team') || pathname.startsWith('/api/roles')) return 'team';
  if (pathname.startsWith('/api/automation')) return 'automation';
  return '';
}

function limitForRequest(method, pathname) {
  if (method !== 'POST') return '';
  if (pathname === '/api/contacts' || pathname === '/api/v1/contacts') return 'contacts';
  if (pathname === '/api/channels') return 'channels';
  if (pathname === '/api/campaigns') return 'campaigns';
  if (pathname === '/api/team/invitations') return 'members';
  return '';
}

const LIMIT_SQL = {
  members: `SELECT count(*) AS count FROM memberships WHERE workspace_id=?1 AND status='active'`,
  channels: 'SELECT count(*) AS count FROM channels WHERE workspace_id=?1',
  contacts: 'SELECT count(*) AS count FROM contacts WHERE workspace_id=?1',
  campaigns: 'SELECT count(*) AS count FROM campaigns WHERE workspace_id=?1'
};

export async function enforceWorkspacePlan(env, workspaceId, method, pathname) {
  const access = await planAccess(env, workspaceId);
  if (!access.required) return;
  if (!access.plan) {
    if (allowedWithoutPlan(pathname)) return;
    if (access.expired?.validThrough) {
      throw planError(403, `The ${access.expired.name} plan ended on ${access.expired.validThrough}. Existing records stay as they are.`);
    }
    throw planError(403, 'This workspace has no plan in effect. Existing records stay as they are.');
  }
  const plan = access.plan;
  const feature = featureForPath(pathname);
  if (feature && plan.features[feature] === false) {
    const label = PLAN_FEATURES.find(item => item.key === feature)?.label || 'This function';
    throw planError(403, `${label} is not included in the ${plan.name} plan. Existing records stay as they are.`);
  }
  const limitKey = limitForRequest(method, pathname);
  if (!limitKey || plan.limits[limitKey] === undefined) return;
  const countRow = await env.DB.prepare(LIMIT_SQL[limitKey]).bind(workspaceId).first();
  const count = Number(countRow?.count || 0);
  if (count >= plan.limits[limitKey]) {
    const label = PLAN_LIMITS.find(item => item.key === limitKey)?.label || 'items';
    throw planError(403, `The ${plan.name} plan allows ${plan.limits[limitKey]} ${label.toLowerCase()}. Existing records stay as they are.`);
  }
}

/** Enforce plan feature + count limit when saving custom automations (PATCH body). */
export async function assertCustomAutomationPlanAccess(env, workspaceId, count) {
  const access = await planAccess(env, workspaceId);
  if (!access.required) return;
  if (!access.plan) {
    if (access.expired?.validThrough) {
      throw planError(403, `The ${access.expired.name} plan ended on ${access.expired.validThrough}. Existing records stay as they are.`);
    }
    throw planError(403, 'This workspace has no plan in effect. Existing records stay as they are.');
  }
  if (access.plan.features?.customAutomations === false) {
    throw planError(403, `Custom automations is not included in the ${access.plan.name} plan. Existing records stay as they are.`);
  }
  const limit = access.plan.limits?.customAutomations;
  if (limit !== undefined && Number(count) > Number(limit)) {
    throw planError(403, `The ${access.plan.name} plan allows ${limit} custom automations. Existing records stay as they are.`);
  }
}

export async function plansForWorkspaces(env, workspaceIds) {
  const ids = [...new Set(workspaceIds.filter(Boolean))];
  if (!ids.length) return {};
  try {
    const placeholders = ids.map((_, index) => `?${index + 1}`).join(',');
    let result;
    try {
      result = await env.DB.prepare(`SELECT a.workspace_id,a.effective_from,a.validity_days AS assignment_validity_days,a.period_key,p.name,p.validity_days
        FROM workspace_plans a JOIN plans p ON p.plan_id=a.plan_id
        WHERE a.workspace_id IN (${placeholders})`).bind(...ids).all();
    } catch (error) {
      if (!/no such column|has no column named/i.test(String(error?.message || error))) throw error;
      result = await env.DB.prepare(`SELECT a.workspace_id,a.effective_from,p.name,p.validity_days
        FROM workspace_plans a JOIN plans p ON p.plan_id=a.plan_id
        WHERE a.workspace_id IN (${placeholders})`).bind(...ids).all();
    }
    const rows = normalizeAssignmentRows(result.results);
    const today = businessToday();
    const grouped = new Map();
    for (const row of rows) {
      const list = grouped.get(row.workspace_id) || [];
      list.push(row);
      grouped.set(row.workspace_id, list);
    }
    const summary = {};
    for (const id of ids) {
      const { current, scheduled, expired } = splitAssignments(grouped.get(id) || [], today);
      summary[id] = {
        currentName: current?.name || '',
        currentThrough: current ? assignmentValidThrough(current) : '',
        scheduledName: scheduled?.name || '',
        scheduledFrom: scheduled?.effective_from || '',
        expiredName: expired?.name || '',
        expiredOn: expired ? assignmentValidThrough(expired) : ''
      };
    }
    return summary;
  } catch (error) {
    if (missingTable(error)) return {};
    throw error;
  }
}

export async function deleteWorkspacePlans(env, workspaceId) {
  try {
    await env.DB.prepare('DELETE FROM workspace_plans WHERE workspace_id=?1').bind(workspaceId).run();
  } catch (error) {
    if (!missingTable(error)) throw error;
  }
}
