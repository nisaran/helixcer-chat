import {
  assertDayFitsMonth,
  cleanDayMonth,
  cleanInvoiceTemplate,
  formatInvoiceNumber as buildInvoiceNumber
} from './invoice-number.js';
import { findIndianGstState, isIndiaCountry } from './india-gst-states.js';

const CONFIG_ID = 'default';
const ITEM_SOURCES = new Set(['plan_name', 'plan_description', 'custom']);

function configError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function cleanText(value, label, max, { required = false } = {}) {
  const text = String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (required && !text) throw configError(400, `${label} is required.`);
  if (text.length > max) throw configError(400, `${label} must be ${max} characters or fewer.`);
  return text;
}

function cleanMultiline(value, label, max) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n').trim();
  if (text.length > max) throw configError(400, `${label} must be ${max} characters or fewer.`);
  return text;
}

function cleanInt(value, label, { min = 0, max = 1000000000, fallback = 0 } = {}) {
  if (value === '' || value === null || value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw configError(400, `${label} must be a whole number from ${min} to ${max}.`);
  }
  return number;
}

function cleanGstin(value) {
  const gstin = cleanText(value, 'GSTIN', 15).toUpperCase();
  if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
    throw configError(400, 'GSTIN must be a valid 15-character Indian GST number.');
  }
  return gstin;
}

function cleanItemSource(value) {
  const source = String(value || 'plan_name').trim();
  if (!ITEM_SOURCES.has(source)) {
    throw configError(400, 'Invoice item source must be plan name, plan description, or custom.');
  }
  return source;
}

function defaultBillingConfig() {
  return {
    configId: CONFIG_ID,
    companyName: '',
    tradeName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    phone: '',
    email: '',
    website: '',
    gstin: '',
    placeOfSupplyState: '',
    stateCode: '',
    invoiceTitle: 'Tax Invoice',
    invoicePrefix: 'HC{{NO}}',
    invoiceSuffix: '',
    invoiceNextNumber: 1,
    invoiceNumberPadding: 4,
    financialYearStartDay: 1,
    financialYearStartMonth: 4,
    financialYearEndDay: 31,
    financialYearEndMonth: 3,
    invoiceResetDay: 0,
    invoiceResetMonth: 0,
    invoiceSequenceKey: '',
    invoiceItemSource: 'plan_name',
    invoiceItemCustom: '',
    hsnSacLabel: 'SAC',
    taxLabel: 'GST',
    currency: 'INR',
    footerNote: '',
    terms: '',
    showGstin: true,
    showHsn: true,
    showAddress: true,
    showBuyerGstin: true,
    updatedAt: '',
    updatedBy: ''
  };
}

function billingConfigView(row) {
  if (!row) return defaultBillingConfig();
  return {
    configId: String(row.config_id || CONFIG_ID),
    companyName: String(row.company_name || ''),
    tradeName: String(row.trade_name || ''),
    addressLine1: String(row.address_line1 || ''),
    addressLine2: String(row.address_line2 || ''),
    city: String(row.city || ''),
    state: String(row.state || ''),
    postalCode: String(row.postal_code || ''),
    country: String(row.country || 'India'),
    phone: String(row.phone || ''),
    email: String(row.email || ''),
    website: String(row.website || ''),
    gstin: String(row.gstin || ''),
    placeOfSupplyState: String(row.place_of_supply_state || ''),
    stateCode: String(row.state_code || ''),
    invoiceTitle: String(row.invoice_title || 'Tax Invoice'),
    invoicePrefix: String(row.invoice_prefix || 'HC{{NO}}'),
    invoiceSuffix: String(row.invoice_suffix || ''),
    invoiceNextNumber: Math.max(1, Number(row.invoice_next_number) || 1),
    invoiceNumberPadding: Math.min(8, Math.max(1, Number(row.invoice_number_padding) || 4)),
    financialYearStartDay: Math.min(31, Math.max(1, Number(row.financial_year_start_day) || 1)),
    financialYearStartMonth: Math.min(12, Math.max(1, Number(row.financial_year_start_month) || 4)),
    financialYearEndDay: Math.min(31, Math.max(1, Number(row.financial_year_end_day) || 31)),
    financialYearEndMonth: Math.min(12, Math.max(1, Number(row.financial_year_end_month) || 3)),
    invoiceResetDay: Math.min(31, Math.max(0, Number(row.invoice_reset_day) || 0)),
    invoiceResetMonth: Math.min(12, Math.max(0, Number(row.invoice_reset_month) || 0)),
    invoiceSequenceKey: String(row.invoice_sequence_key || ''),
    invoiceItemSource: ITEM_SOURCES.has(row.invoice_item_source) ? row.invoice_item_source : 'plan_name',
    invoiceItemCustom: String(row.invoice_item_custom || ''),
    hsnSacLabel: String(row.hsn_sac_label || 'SAC'),
    taxLabel: String(row.tax_label || 'GST'),
    currency: String(row.currency || 'INR'),
    footerNote: String(row.footer_note || ''),
    terms: String(row.terms || ''),
    showGstin: Number(row.show_gstin) !== 0,
    showHsn: Number(row.show_hsn) !== 0,
    showAddress: Number(row.show_address) !== 0,
    showBuyerGstin: Number(row.show_buyer_gstin) !== 0,
    updatedAt: String(row.updated_at || ''),
    updatedBy: String(row.updated_by || '')
  };
}

export function formatInvoiceNumber(config, number = config.invoiceNextNumber, dateText) {
  return buildInvoiceNumber(config, number, dateText);
}

/** SAC / HSN code comes from the plan row (see plans.hsn_sac). */
export function invoiceHsnSac(_config, plan = {}) {
  return String(plan.hsnSac || plan.hsn_sac || '').trim();
}

export function invoiceItemLabel(config, plan = {}) {
  const source = config.invoiceItemSource || 'plan_name';
  if (source === 'plan_description') {
    return String(plan.billingDescription || plan.description || plan.name || '').trim() || 'Subscription';
  }
  if (source === 'custom') {
    return String(config.invoiceItemCustom || plan.name || 'Subscription').trim() || 'Subscription';
  }
  return String(plan.name || 'Subscription').trim() || 'Subscription';
}

/** Sample subscription invoice amounts for admin live preview (single line, no quantity/rate columns). */
export function invoicePreviewAmounts(plan = {}) {
  const price = plan.price || {};
  return {
    baseAmount: String(price.baseAmount || '199.00'),
    taxPercent: String(price.taxPercent || '18.00'),
    taxAmount: String(price.taxAmount || '35.82'),
    totalAmount: String(price.totalAmount || '234.82')
  };
}

export async function getBillingConfig(env) {
  try {
    const row = await env.DB.prepare(`SELECT * FROM billing_config WHERE config_id=?1 LIMIT 1`)
      .bind(CONFIG_ID).first();
    return { ok: true, item: billingConfigView(row) };
  } catch (error) {
    if (/no such table/i.test(String(error?.message || error))) {
      return { ok: true, item: defaultBillingConfig() };
    }
    throw error;
  }
}

export async function updateBillingConfig(env, payload = {}, principal = null) {
  if (!payload || typeof payload !== 'object') throw configError(400, 'Billing config must be an object.');
  const current = (await getBillingConfig(env)).item;
  const next = {
    companyName: payload.companyName === undefined ? current.companyName : cleanText(payload.companyName, 'Company name', 180),
    tradeName: payload.tradeName === undefined ? current.tradeName : cleanText(payload.tradeName, 'Trade name', 180),
    addressLine1: payload.addressLine1 === undefined ? current.addressLine1 : cleanText(payload.addressLine1, 'Address line 1', 200),
    addressLine2: payload.addressLine2 === undefined ? current.addressLine2 : cleanText(payload.addressLine2, 'Address line 2', 200),
    city: payload.city === undefined ? current.city : cleanText(payload.city, 'City', 100),
    state: payload.state === undefined ? current.state : cleanText(payload.state, 'State', 100),
    postalCode: payload.postalCode === undefined ? current.postalCode : cleanText(payload.postalCode, 'Postal code', 24),
    country: payload.country === undefined ? current.country : cleanText(payload.country, 'Country', 100) || 'India',
    phone: payload.phone === undefined ? current.phone : cleanText(payload.phone, 'Phone', 32),
    email: payload.email === undefined ? current.email : cleanText(payload.email, 'Email', 254),
    website: payload.website === undefined ? current.website : cleanText(payload.website, 'Website', 200),
    gstin: payload.gstin === undefined ? current.gstin : cleanGstin(payload.gstin),
    placeOfSupplyState: '',
    stateCode: payload.stateCode === undefined ? current.stateCode : cleanText(payload.stateCode, 'State code', 8),
    invoiceTitle: payload.invoiceTitle === undefined
      ? current.invoiceTitle
      : cleanText(payload.invoiceTitle, 'Invoice title', 80) || 'Tax Invoice',
    invoicePrefix: payload.invoicePrefix === undefined
      ? current.invoicePrefix
      : cleanInvoiceTemplate(payload.invoicePrefix, 'Invoice prefix') || 'HC{{NO}}',
    invoiceSuffix: payload.invoiceSuffix === undefined
      ? current.invoiceSuffix
      : cleanInvoiceTemplate(payload.invoiceSuffix, 'Invoice suffix'),
    financialYearStartDay: payload.financialYearStartDay === undefined
      ? current.financialYearStartDay
      : cleanDayMonth(payload.financialYearStartDay, 'Financial year start day'),
    financialYearStartMonth: payload.financialYearStartMonth === undefined
      ? current.financialYearStartMonth
      : cleanDayMonth(payload.financialYearStartMonth, 'Financial year start month'),
    financialYearEndDay: payload.financialYearEndDay === undefined
      ? current.financialYearEndDay
      : cleanDayMonth(payload.financialYearEndDay, 'Financial year end day'),
    financialYearEndMonth: payload.financialYearEndMonth === undefined
      ? current.financialYearEndMonth
      : cleanDayMonth(payload.financialYearEndMonth, 'Financial year end month'),
    invoiceResetDay: payload.invoiceResetDay === undefined
      ? current.invoiceResetDay
      : cleanDayMonth(payload.invoiceResetDay, 'Invoice reset day', { allowZero: true }),
    invoiceResetMonth: payload.invoiceResetMonth === undefined
      ? current.invoiceResetMonth
      : cleanDayMonth(payload.invoiceResetMonth, 'Invoice reset month', { allowZero: true }),
    invoiceNextNumber: payload.invoiceNextNumber === undefined
      ? current.invoiceNextNumber
      : cleanInt(payload.invoiceNextNumber, 'Next invoice number', { min: 1, max: 1000000000, fallback: 1 }),
    invoiceNumberPadding: payload.invoiceNumberPadding === undefined
      ? current.invoiceNumberPadding
      : cleanInt(payload.invoiceNumberPadding, 'Invoice number padding', { min: 1, max: 8, fallback: 4 }),
    invoiceItemSource: payload.invoiceItemSource === undefined
      ? current.invoiceItemSource
      : cleanItemSource(payload.invoiceItemSource),
    invoiceItemCustom: payload.invoiceItemCustom === undefined
      ? current.invoiceItemCustom
      : cleanText(payload.invoiceItemCustom, 'Custom invoice item', 200),
    hsnSacLabel: payload.hsnSacLabel === undefined
      ? current.hsnSacLabel
      : cleanText(payload.hsnSacLabel, 'HSN / SAC label', 12) || 'SAC',
    taxLabel: payload.taxLabel === undefined ? current.taxLabel : cleanText(payload.taxLabel, 'Tax label', 20) || 'GST',
    currency: payload.currency === undefined ? current.currency : cleanText(payload.currency, 'Currency', 8) || 'INR',
    footerNote: payload.footerNote === undefined ? current.footerNote : cleanMultiline(payload.footerNote, 'Footer note', 2000),
    terms: payload.terms === undefined ? current.terms : cleanMultiline(payload.terms, 'Terms', 4000),
    showGstin: payload.showGstin === undefined ? current.showGstin : Boolean(payload.showGstin),
    showHsn: payload.showHsn === undefined ? current.showHsn : Boolean(payload.showHsn),
    showAddress: payload.showAddress === undefined ? current.showAddress : Boolean(payload.showAddress),
    showBuyerGstin: payload.showBuyerGstin === undefined ? current.showBuyerGstin : Boolean(payload.showBuyerGstin)
  };
  if (next.invoiceItemSource === 'custom' && !next.invoiceItemCustom) {
    throw configError(400, 'Enter a custom invoice item label, or choose plan name / description.');
  }
  assertDayFitsMonth(next.financialYearStartDay, next.financialYearStartMonth, 'Financial year start day');
  assertDayFitsMonth(next.financialYearEndDay, next.financialYearEndMonth, 'Financial year end day');
  if (next.invoiceResetDay > 0 || next.invoiceResetMonth > 0) {
    if (next.invoiceResetDay < 1 || next.invoiceResetMonth < 1) {
      throw configError(400, 'Choose both a month and a date for the invoice number reset, or turn reset off.');
    }
    assertDayFitsMonth(next.invoiceResetDay, next.invoiceResetMonth, 'Invoice reset day');
  } else {
    next.invoiceResetDay = 0;
    next.invoiceResetMonth = 0;
  }
  if (isIndiaCountry(next.country)) {
    const stateText = String(next.state || '').trim();
    if (stateText) {
      const indiaState = findIndianGstState(stateText);
      if (!indiaState) throw configError(400, 'Choose a valid Indian state from the list.');
      next.state = indiaState.name;
      next.stateCode = indiaState.code;
    }
  } else {
    next.stateCode = next.stateCode ? cleanText(next.stateCode, 'State code', 8) : '';
  }
  const now = new Date().toISOString();
  const updatedBy = String(principal?.user?.email || principal?.user?.displayName || '').slice(0, 254);
  try {
    await env.DB.prepare(`INSERT INTO billing_config (
        config_id,company_name,trade_name,address_line1,address_line2,city,state,postal_code,country,
        phone,email,website,gstin,place_of_supply_state,state_code,invoice_title,invoice_prefix,invoice_suffix,
        invoice_next_number,invoice_number_padding,financial_year_start_day,financial_year_start_month,
        financial_year_end_day,financial_year_end_month,invoice_reset_day,invoice_reset_month,invoice_sequence_key,
        invoice_item_source,invoice_item_custom,hsn_sac,
        hsn_sac_label,tax_label,currency,footer_note,terms,show_gstin,show_hsn,show_address,
        show_buyer_gstin,updated_at,updated_by
      ) VALUES (
        ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?19,?20,?21,?22,?23,?24,?25,?26,?27,?28,?29,?30,?31,?32,?33,?34,?35,?36,?37,?38,?39,?40,?41
      ) ON CONFLICT(config_id) DO UPDATE SET
        company_name=excluded.company_name,
        trade_name=excluded.trade_name,
        address_line1=excluded.address_line1,
        address_line2=excluded.address_line2,
        city=excluded.city,
        state=excluded.state,
        postal_code=excluded.postal_code,
        country=excluded.country,
        phone=excluded.phone,
        email=excluded.email,
        website=excluded.website,
        gstin=excluded.gstin,
        place_of_supply_state=excluded.place_of_supply_state,
        state_code=excluded.state_code,
        invoice_title=excluded.invoice_title,
        invoice_prefix=excluded.invoice_prefix,
        invoice_suffix=excluded.invoice_suffix,
        invoice_next_number=excluded.invoice_next_number,
        invoice_number_padding=excluded.invoice_number_padding,
        financial_year_start_day=excluded.financial_year_start_day,
        financial_year_start_month=excluded.financial_year_start_month,
        financial_year_end_day=excluded.financial_year_end_day,
        financial_year_end_month=excluded.financial_year_end_month,
        invoice_reset_day=excluded.invoice_reset_day,
        invoice_reset_month=excluded.invoice_reset_month,
        invoice_sequence_key=excluded.invoice_sequence_key,
        invoice_item_source=excluded.invoice_item_source,
        invoice_item_custom=excluded.invoice_item_custom,
        hsn_sac=excluded.hsn_sac,
        hsn_sac_label=excluded.hsn_sac_label,
        tax_label=excluded.tax_label,
        currency=excluded.currency,
        footer_note=excluded.footer_note,
        terms=excluded.terms,
        show_gstin=excluded.show_gstin,
        show_hsn=excluded.show_hsn,
        show_address=excluded.show_address,
        show_buyer_gstin=excluded.show_buyer_gstin,
        updated_at=excluded.updated_at,
        updated_by=excluded.updated_by`)
      .bind(
        CONFIG_ID,
        next.companyName,
        next.tradeName,
        next.addressLine1,
        next.addressLine2,
        next.city,
        next.state,
        next.postalCode,
        next.country,
        next.phone,
        next.email,
        next.website,
        next.gstin,
        next.placeOfSupplyState,
        next.stateCode,
        next.invoiceTitle,
        next.invoicePrefix,
        next.invoiceSuffix,
        next.invoiceNextNumber,
        next.invoiceNumberPadding,
        next.financialYearStartDay,
        next.financialYearStartMonth,
        next.financialYearEndDay,
        next.financialYearEndMonth,
        next.invoiceResetDay,
        next.invoiceResetMonth,
        current.invoiceSequenceKey,
        next.invoiceItemSource,
        next.invoiceItemCustom,
        '',
        next.hsnSacLabel,
        next.taxLabel,
        next.currency,
        next.footerNote,
        next.terms,
        next.showGstin ? 1 : 0,
        next.showHsn ? 1 : 0,
        next.showAddress ? 1 : 0,
        next.showBuyerGstin ? 1 : 0,
        now,
        updatedBy
      ).run();
  } catch (error) {
    if (/no such table/i.test(String(error?.message || error))) {
      throw configError(503, 'Billing config is not ready yet. Apply database migrations first.');
    }
    throw error;
  }
  return getBillingConfig(env);
}

function cleanRazorpayPlanId(value) {
  const id = String(value || '').trim();
  if (!id) return '';
  if (!/^plan_[A-Za-z0-9]+$/.test(id)) {
    throw configError(400, 'Razorpay plan IDs must look like plan_XXXXXXXX.');
  }
  if (id.length > 64) throw configError(400, 'Razorpay plan ID is too long.');
  return id;
}

export async function listRazorpayPlanMappings(env) {
  let plans;
  try {
    plans = await env.DB.prepare(`SELECT plan_id,name,status,description,base_amount_paise,tax_rate_bps
      FROM plans ORDER BY sort_order, name COLLATE NOCASE, plan_id`).all();
  } catch (error) {
    if (/no such column: description|has no column named description/i.test(String(error?.message || error))) {
      plans = await env.DB.prepare(`SELECT plan_id,name,status,'' AS description,base_amount_paise,tax_rate_bps
        FROM plans ORDER BY sort_order, name COLLATE NOCASE, plan_id`).all();
    } else if (/no such table/i.test(String(error?.message || error))) {
      return { ok: true, items: [] };
    } else {
      throw error;
    }
  }
  let periods;
  try {
    periods = await env.DB.prepare(`SELECT period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order,razorpay_plan_id
      FROM plan_periods ORDER BY sort_order, period_key`).all();
  } catch (error) {
    if (/no such column: razorpay_plan_id|has no column named razorpay_plan_id/i.test(String(error?.message || error))) {
      periods = await env.DB.prepare(`SELECT period_id,plan_id,period_key,months,discount_bps,base_amount_paise,sort_order,'' AS razorpay_plan_id
        FROM plan_periods ORDER BY sort_order, period_key`).all();
    } else if (/no such table/i.test(String(error?.message || error))) {
      periods = { results: [] };
    } else {
      throw error;
    }
  }
  const byPlan = new Map();
  for (const row of periods.results || []) {
    const list = byPlan.get(row.plan_id) || [];
    list.push(row);
    byPlan.set(row.plan_id, list);
  }
  const { planPrice, BILLING_PERIODS } = await import('./plans.js');
  const catalog = new Map(BILLING_PERIODS.map(item => [item.key, item]));
  return {
    ok: true,
    items: (plans.results || []).map(plan => {
      const rows = byPlan.get(plan.plan_id) || [];
      return {
        planId: plan.plan_id,
        name: plan.name,
        description: String(plan.description || ''),
        status: plan.status,
        price: planPrice(plan.base_amount_paise, plan.tax_rate_bps),
        periods: rows.map(row => {
          const meta = catalog.get(row.period_key) || { key: row.period_key, label: row.period_key, months: row.months };
          return {
            periodId: row.period_id,
            key: row.period_key,
            label: meta.label || row.period_key,
            months: Number(row.months) || meta.months || 1,
            price: planPrice(row.base_amount_paise, plan.tax_rate_bps),
            razorpayPlanId: String(row.razorpay_plan_id || '')
          };
        })
      };
    })
  };
}

export async function updateRazorpayPlanMappings(env, payload = {}) {
  const mappings = Array.isArray(payload?.mappings) ? payload.mappings : null;
  if (!mappings) throw configError(400, 'Provide a mappings array.');
  if (mappings.length > 500) throw configError(400, 'Too many Razorpay mappings in one request.');
  for (const item of mappings) {
    const planId = String(item?.planId || '').trim();
    const periodKey = String(item?.periodKey || '').trim();
    const razorpayPlanId = cleanRazorpayPlanId(item?.razorpayPlanId);
    if (!planId || !periodKey) throw configError(400, 'Each mapping needs planId and periodKey.');
    try {
      const result = await env.DB.prepare(`UPDATE plan_periods SET razorpay_plan_id=?3
        WHERE plan_id=?1 AND period_key=?2`)
        .bind(planId, periodKey, razorpayPlanId).run();
      if (!result.meta?.changes) {
        throw configError(404, `No period ${periodKey} found for that plan.`);
      }
    } catch (error) {
      if (error.status) throw error;
      if (/no such column: razorpay_plan_id|has no column named razorpay_plan_id/i.test(String(error?.message || error))) {
        throw configError(503, 'Razorpay plan mapping is not ready yet. Apply database migrations first.');
      }
      throw error;
    }
  }
  return listRazorpayPlanMappings(env);
}
