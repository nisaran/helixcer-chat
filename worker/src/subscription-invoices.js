import {
  getBillingConfig,
  invoiceHsnSac,
  invoiceItemLabel
} from './billing-config.js';
import { allocateInvoiceNumber } from './invoice-sequence.js';
import { findIndianGstState, invoicePlaceOfSupply, isIndiaCountry } from './india-gst-states.js';
import { BILLING_PERIODS, businessToday, periodValidThrough, planPrice } from './plans.js';

function razorpayUnixToBusinessDate(value) {
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds <= 0) return '';
  return businessToday(new Date(seconds * 1000));
}

function razorpaySubscriptionCycleDates(source) {
  return {
    cycleStart: razorpayUnixToBusinessDate(source?.current_start),
    cycleEnd: razorpayUnixToBusinessDate(source?.current_end)
  };
}

function invoiceError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function missingTable(error) {
  return /no such table|no such column/i.test(String(error?.message || error));
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const INVOICE_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatBusinessDate(isoOrDate) {
  const raw = String(isoOrDate || '').trim();
  if (!raw) return '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00Z`) : new Date(raw);
  if (!Number.isFinite(date.getTime())) return raw;
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${day}-${INVOICE_MONTHS[date.getUTCMonth()]}-${date.getUTCFullYear()}`;
}

function gstStateCode(state, storedCode = '') {
  const stored = String(storedCode || '').trim();
  if (stored) return stored;
  return findIndianGstState(state)?.code || '';
}

/** Stored period end is the renewal date. The service period ends the day before. */
export function servicePeriodThrough(periodEnd) {
  const raw = String(periodEnd || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const [year, month, day] = raw.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
}

function applicableGstLines(gst) {
  const lines = [];
  if (Number(gst.igst) > 0) lines.push(['IGST', gst.igst]);
  else {
    if (Number(gst.sgst) > 0) lines.push(['SGST', gst.sgst]);
    if (Number(gst.cgst) > 0) lines.push(['CGST', gst.cgst]);
  }
  return lines;
}

function invoiceDocumentModel(invoiceRow, { config, plan, buyer }) {
  const sellerLines = sellerAddressLines(config);
  const buyerLines = buyerAddressLines(buyer);
  const lineTitle = invoiceItemLabel(config, plan || { name: 'Subscription', description: '' });
  const cycleDescription = String(plan?.billingDescription || '').trim();
  const subtitle = cycleDescription || String(plan?.description || '').trim();
  const showSubtitle = Boolean(subtitle && subtitle !== lineTitle);
  const currency = invoiceRow.currency || config.currency || 'INR';
  const taxLabel = config.taxLabel || 'GST';
  const hsnLabel = config.hsnSacLabel || 'SAC';
  const hsnValue = config.showHsn ? (invoiceHsnSac(config, plan || {}) || '—') : '—';
  const title = config.invoiceTitle || 'Tax Invoice';
  const invoiceDate = formatBusinessDate(invoiceRow.invoice_date);
  const buyerGstin = String(buyer?.gstin || '').trim() || '—';
  const buyerOutsideIndia = Boolean(String(buyer?.country || '').trim()) && !isIndiaCountry(buyer.country);
  const buyerStateCode = buyerOutsideIndia ? '' : gstStateCode(buyer?.state);
  const gst = invoiceGstComponents(config, buyer, invoiceRow.tax_amount);
  const periodEnd = servicePeriodThrough(invoiceRow.period_end);
  const periodNote = invoiceRow.period_start && invoiceRow.period_end
    ? `Service period: ${formatBusinessDate(invoiceRow.period_start)} To ${formatBusinessDate(periodEnd)}`
    : '';
  return {
    sellerLines,
    buyerLines,
    lineTitle,
    subtitle,
    showSubtitle,
    currency,
    taxLabel,
    hsnLabel,
    hsnValue,
    title,
    invoiceDate,
    buyerGstin,
    buyerStateCode,
    buyerOutsideIndia,
    gstLines: applicableGstLines(gst),
    periodNote,
    placeOfSupply: buyerOutsideIndia ? '' : invoicePlaceOfSupply(buyer),
    companyName: config.companyName || config.tradeName || 'Helixcer',
    invoiceNumber: String(invoiceRow.invoice_number || ''),
    taxPercent: String(invoiceRow.tax_percent || ''),
    baseAmount: String(invoiceRow.base_amount || '0.00'),
    totalAmount: String(invoiceRow.total_amount || '0.00'),
    footerNote: String(config.footerNote || ''),
    terms: String(config.terms || '')
  };
}

async function workspaceBuyerProfile(env, workspaceId) {
  let row;
  try {
    row = await env.DB.prepare(`SELECT workspace_id,name,registered_name,billing_name,phone,address_line1,address_line2,
        city,state,postal_code,country,gstin
      FROM workspaces WHERE workspace_id=?1 LIMIT 1`).bind(workspaceId).first();
  } catch (error) {
    if (!/no such column/i.test(String(error?.message || error))) throw error;
    row = await env.DB.prepare(`SELECT workspace_id,name,registered_name,address_line1,address_line2,
        city,state,postal_code,country,gstin
      FROM workspaces WHERE workspace_id=?1 LIMIT 1`).bind(workspaceId).first();
  }
  if (!row) return null;
  return {
    registeredName: String(row.registered_name || row.name || '').trim(),
    billingName: String(row.billing_name || '').trim(),
    phone: String(row.phone || '').trim(),
    addressLine1: String(row.address_line1 || '').trim(),
    addressLine2: String(row.address_line2 || '').trim(),
    city: String(row.city || '').trim(),
    state: String(row.state || '').trim(),
    postalCode: String(row.postal_code || '').trim(),
    country: String(row.country || '').trim(),
    gstin: String(row.gstin || '').trim()
  };
}

function buyerAddressLines(profile = {}) {
  const lines = [];
  const company = profile.registeredName || profile.billingName;
  if (company) lines.push(company);
  if (profile.billingName && profile.billingName !== company) lines.push(profile.billingName);
  if (profile.addressLine1) lines.push(profile.addressLine1);
  if (profile.addressLine2) lines.push(profile.addressLine2);
  const cityLine = [profile.city, profile.state, profile.postalCode].filter(Boolean).join(', ');
  if (cityLine) lines.push(cityLine);
  if (profile.country) lines.push(profile.country);
  if (profile.phone) lines.push(profile.phone);
  return lines;
}

function sellerAddressLines(config = {}) {
  if (!config.showAddress) return [];
  const lines = [];
  if (config.addressLine1) lines.push(config.addressLine1);
  if (config.addressLine2) lines.push(config.addressLine2);
  const cityLine = [config.city, config.state, config.postalCode].filter(Boolean).join(', ');
  if (cityLine) lines.push(cityLine);
  if (config.country) lines.push(config.country);
  if (config.showGstin && config.gstin) lines.push(`GSTIN: ${config.gstin}`);
  const stateCode = gstStateCode(config.state, config.stateCode);
  if (stateCode) lines.push(`State Code: ${stateCode}`);
  return lines;
}

function formatInvoiceMoney(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toFixed(2) : '0.00';
}

/** SGST / CGST for intra-state India supply; IGST when states differ or for integrated tax. */
export function invoiceGstComponents(config = {}, buyer = {}, taxAmount) {
  const tax = Number(taxAmount);
  if (!Number.isFinite(tax) || tax <= 0) {
    return { sgst: '0.00', cgst: '0.00', igst: '0.00' };
  }
  const buyerCountry = String(buyer?.country || '').trim();
  const buyerOutsideIndia = Boolean(buyerCountry) && !isIndiaCountry(buyerCountry);
  if (!buyerOutsideIndia && isIndiaCountry(config.country) && isIndiaCountry(buyer?.country)) {
    const sellerState = findIndianGstState(config.state);
    const buyerState = findIndianGstState(buyer?.state);
    const intrastate = sellerState && buyerState
      ? sellerState.code === buyerState.code
      : String(config.state || '').trim().toLowerCase() === String(buyer?.state || '').trim().toLowerCase();
    if (intrastate) {
      const half = formatInvoiceMoney(tax / 2);
      return { sgst: half, cgst: half, igst: '0.00' };
    }
  }
  const integrated = formatInvoiceMoney(tax);
  return { sgst: '0.00', cgst: '0.00', igst: integrated };
}

async function loadPlanForInvoice(env, planId, periodKey) {
  const row = await env.DB.prepare(`SELECT plan_id,name,description,base_amount_paise,tax_rate_bps,hsn_sac
    FROM plans WHERE plan_id=?1`).bind(planId).first();
  if (!row) return null;
  let basePaise = Number(row.base_amount_paise) || 0;
  let billingDescription = '';
  if (periodKey) {
    try {
      const period = await env.DB.prepare(`SELECT base_amount_paise, billing_description FROM plan_periods
        WHERE plan_id=?1 AND period_key=?2`).bind(planId, periodKey).first();
      if (period) {
        basePaise = Number(period.base_amount_paise) || basePaise;
        billingDescription = String(period.billing_description || '').trim();
      }
    } catch (error) {
      if (!missingTable(error)) throw error;
      try {
        const period = await env.DB.prepare(`SELECT base_amount_paise FROM plan_periods
          WHERE plan_id=?1 AND period_key=?2`).bind(planId, periodKey).first();
        if (period) basePaise = Number(period.base_amount_paise) || basePaise;
      } catch (inner) {
        if (!missingTable(inner)) throw inner;
      }
    }
  }
  const price = planPrice(basePaise, row.tax_rate_bps);
  return {
    planId: String(row.plan_id || ''),
    name: String(row.name || ''),
    description: String(row.description || ''),
    billingDescription,
    hsnSac: String(row.hsn_sac || ''),
    basePaise,
    taxRateBps: Number(row.tax_rate_bps) || 0,
    price
  };
}

async function creditedInvoicePrice(env, plan, subscriptionRow, paymentId) {
  const creditBasePaise = Math.max(0, Number(subscriptionRow?.credit_paise) || 0);
  if (!plan || creditBasePaise <= 0) return null;
  const subscriptionId = String(subscriptionRow?.razorpay_subscription_id || '').trim();
  if (subscriptionId) {
    const prior = await env.DB.prepare(`SELECT razorpay_payment_id FROM workspace_invoices
      WHERE razorpay_subscription_id=?1 ORDER BY created_at ASC LIMIT 1`).bind(subscriptionId).first();
    if (prior?.razorpay_payment_id && prior.razorpay_payment_id !== paymentId) return null;
  }
  const { creditedPlanPrice } = await import('./razorpay-billing.js');
  return creditedPlanPrice(plan.basePaise, plan.taxRateBps, creditBasePaise);
}

function invoicePaymentStatus(row = {}) {
  return String(row.razorpay_payment_id || '').trim() ? 'paid' : 'unpaid';
}

function invoiceView(row = {}) {
  return {
    invoiceId: String(row.invoice_id || ''),
    invoiceNumber: String(row.invoice_number || ''),
    paymentId: String(row.razorpay_payment_id || ''),
    subscriptionId: String(row.razorpay_subscription_id || ''),
    planId: String(row.plan_id || ''),
    periodKey: String(row.period_key || ''),
    currency: String(row.currency || 'INR'),
    baseAmount: String(row.base_amount || '0.00'),
    taxPercent: String(row.tax_percent || '0.00'),
    taxAmount: String(row.tax_amount || '0.00'),
    totalAmount: String(row.total_amount || '0.00'),
    invoiceDate: String(row.invoice_date || ''),
    periodStart: String(row.period_start || ''),
    periodEnd: String(row.period_end || ''),
    createdAt: String(row.created_at || ''),
    paymentStatus: invoicePaymentStatus(row)
  };
}

function moneyOrZero(value) {
  const amount = Number(String(value ?? '').trim());
  if (!Number.isFinite(amount) || amount === 0) return '0';
  return formatInvoiceMoney(amount);
}

function platformInvoiceTaxType(sellerConfig = {}, buyer = {}) {
  const configured = String(sellerConfig.taxLabel || '').trim();
  if (configured) return configured;
  const buyerCountry = String(buyer?.country || '').trim();
  if (buyerCountry && !isIndiaCountry(buyerCountry)) return 'VAT';
  return 'GST';
}

function platformInvoiceTaxBreakdown(sellerConfig = {}, buyer = {}, taxAmount) {
  const totalTax = moneyOrZero(taxAmount);
  const taxType = platformInvoiceTaxType(sellerConfig, buyer);
  const usesVat = /^vat$/i.test(taxType)
    || (Boolean(String(buyer?.country || '').trim()) && !isIndiaCountry(buyer.country) && !/^gst$/i.test(taxType));
  if (usesVat) {
    return {
      planTaxType: taxType,
      sgtAmount: '0',
      cgtAmount: '0',
      igstAmount: '0',
      vatAmount: totalTax,
      cessAmount: '0',
      totalTaxAmount: totalTax
    };
  }
  const gst = invoiceGstComponents(sellerConfig, buyer, taxAmount);
  return {
    planTaxType: taxType,
    sgtAmount: moneyOrZero(gst.sgst),
    cgtAmount: moneyOrZero(gst.cgst),
    igstAmount: moneyOrZero(gst.igst),
    vatAmount: '0',
    cessAmount: '0',
    totalTaxAmount: totalTax
  };
}

function platformInvoiceView(row = {}, sellerConfig = {}) {
  const companyName = String(row.company_name || row.workspace_name || '').trim();
  const clientName = String(row.client_name || '').trim() || companyName || 'Client';
  const clientCompany = String(row.client_company || row.registered_name || '').trim() || companyName || clientName;
  const clientAddress1 = String(row.client_address_1 || row.address_line1 || '').trim();
  const clientAddress2 = String(row.client_address_2 || row.address_line2 || '').trim();
  const clientCity = String(row.client_city || row.city || '').trim();
  const clientState = String(row.client_state || row.state || '').trim();
  const clientPostalCode = String(row.client_postal_code || row.postal_code || '').trim();
  const clientCountry = String(row.client_country || row.country || '').trim();
  const clientOutsideIndia = Boolean(clientCountry) && !isIndiaCountry(clientCountry);
  const clientStateCode = clientOutsideIndia ? '' : gstStateCode(clientState);
  const clientGstin = String(row.client_gstin || row.gstin || '').trim();
  const clientGstRegType = clientGstin ? 'Regular' : 'Unregistered/Consumer';
  const planName = String(row.plan_name || '').trim();
  const planDescription = String(row.plan_description || row.billing_description || '').trim();
  const sac = String(row.sac || row.hsn_sac || '').trim();
  const paymentId = String(row.razorpay_payment_id || '').trim();
  const subscriptionId = String(row.razorpay_subscription_id || '').trim();
  const buyer = { state: clientState, country: clientCountry };
  const taxBreakdown = platformInvoiceTaxBreakdown(sellerConfig, buyer, row.tax_amount);
  return {
    ...invoiceView(row),
    workspaceId: String(row.workspace_id || ''),
    companyName: companyName || clientName,
    clientName,
    clientSlug: String(row.client_slug || row.workspace_slug || '').trim(),
    contactEmail: String(row.contact_email || row.owner_email || '').trim(),
    contactPhone: String(row.contact_phone || row.phone || '').trim(),
    clientCompany,
    clientAddress1,
    clientAddress2,
    clientCity,
    clientState,
    clientPostalCode,
    clientCountry,
    clientStateCode,
    clientGstRegType,
    clientGstin,
    placeOfSupply: clientOutsideIndia ? '' : invoicePlaceOfSupply(buyer),
    planName,
    planDescription,
    planFrom: String(row.period_start || '').trim(),
    planTo: servicePeriodThrough(row.period_end),
    planBaseAmount: moneyOrZero(row.base_amount),
    planTaxType: taxBreakdown.planTaxType,
    planTaxRate: moneyOrZero(row.tax_percent),
    sgtAmount: taxBreakdown.sgtAmount,
    cgtAmount: taxBreakdown.cgtAmount,
    igstAmount: taxBreakdown.igstAmount,
    vatAmount: taxBreakdown.vatAmount,
    cessAmount: taxBreakdown.cessAmount,
    totalTaxAmount: taxBreakdown.totalTaxAmount,
    sac,
    totalBillAmount: moneyOrZero(row.total_amount),
    paymentGateway: paymentId || subscriptionId ? 'Razorpay' : '',
    paymentId,
    subscriptionId
  };
}

function parseInvoiceDateParam(value, label) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw invoiceError(400, `${label} must be YYYY-MM-DD.`);
  return text;
}

function parseBillsPageSize(value) {
  const raw = String(value || '100').trim().toLowerCase();
  if (raw === 'all') return 'all';
  const size = Number(raw);
  if ([100, 500, 1000].includes(size)) return size;
  throw invoiceError(400, 'Page size must be 100, 500, 1000, or all.');
}

export async function issueWorkspaceInvoice(env, {
  workspaceId,
  paymentId,
  subscriptionRow = {},
  remoteSubscription = null,
  invoiceDate = '',
  paidAmountPaise = 0
} = {}) {
  const razorpayPaymentId = String(paymentId || '').trim();
  if (!workspaceId || !razorpayPaymentId) return null;
  try {
    const existing = await env.DB.prepare(`SELECT * FROM workspace_invoices
      WHERE razorpay_payment_id=?1 LIMIT 1`).bind(razorpayPaymentId).first();
    if (existing?.invoice_id) return invoiceView(existing);
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }

  const planId = String(subscriptionRow.plan_id || '').trim();
  const periodKey = String(subscriptionRow.period_key || '').trim();
  const plan = planId ? await loadPlanForInvoice(env, planId, periodKey) : null;
  let price = plan?.price || { currency: 'INR', baseAmount: '0.00', taxPercent: '0.00', taxAmount: '0.00', totalAmount: '0.00' };
  const credited = await creditedInvoicePrice(env, plan, {
    ...subscriptionRow,
    razorpay_subscription_id: subscriptionRow.razorpay_subscription_id || remoteSubscription?.id || ''
  }, razorpayPaymentId);
  if (credited) {
    price = {
      ...price,
      baseAmount: credited.baseAmount,
      taxPercent: credited.taxPercent,
      taxAmount: credited.taxAmount,
      totalAmount: credited.totalAmount
    };
  } else if (paidAmountPaise > 0) {
    const paid = `${Math.floor(paidAmountPaise / 100)}.${String(paidAmountPaise % 100).padStart(2, '0')}`;
    if (paid !== price.totalAmount) {
      const base = Number(price.baseAmount) || 0;
      const tax = Number(price.taxAmount) || 0;
      const total = Number(price.totalAmount) || 0;
      if (total > 0 && Math.abs(Number(paid) - total) > 0.01) {
        price = { ...price, totalAmount: paid };
      } else if (!total) {
        price = { ...price, totalAmount: paid };
      } else if (!base && !tax) {
        price = { ...price, totalAmount: paid };
      }
    }
  }

  let { cycleStart, cycleEnd } = razorpaySubscriptionCycleDates(remoteSubscription || {
    current_start: subscriptionRow.current_start,
    current_end: subscriptionRow.current_end
  });
  const issuedOn = invoiceDate || businessToday();
  const periodMonths = BILLING_PERIODS.find(item => item.key === periodKey)?.months || 0;
  if (!cycleStart || cycleStart > issuedOn) {
    cycleStart = issuedOn;
    if (periodMonths) cycleEnd = periodValidThrough(cycleStart, periodMonths);
  } else if (!cycleEnd && periodMonths) {
    cycleEnd = periodValidThrough(cycleStart, periodMonths);
  }
  const invoiceId = crypto.randomUUID();
  const invoiceNumber = await allocateInvoiceNumber(env, { invoiceDate: issuedOn });
  const now = new Date().toISOString();
  const row = {
    invoice_id: invoiceId,
    workspace_id: workspaceId,
    invoice_number: invoiceNumber,
    razorpay_payment_id: razorpayPaymentId,
    razorpay_subscription_id: String(subscriptionRow.razorpay_subscription_id || remoteSubscription?.id || ''),
    plan_id: planId,
    period_key: periodKey,
    currency: price.currency || 'INR',
    base_amount: price.baseAmount,
    tax_percent: price.taxPercent,
    tax_amount: price.taxAmount,
    total_amount: price.totalAmount,
    invoice_date: issuedOn,
    period_start: cycleStart,
    period_end: cycleEnd,
    created_at: now
  };
  try {
    await env.DB.prepare(`INSERT INTO workspace_invoices (
        invoice_id,workspace_id,invoice_number,razorpay_payment_id,razorpay_subscription_id,
        plan_id,period_key,currency,base_amount,tax_percent,tax_amount,total_amount,
        invoice_date,period_start,period_end,created_at)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16)`).bind(
      row.invoice_id,
      row.workspace_id,
      row.invoice_number,
      row.razorpay_payment_id,
      row.razorpay_subscription_id,
      row.plan_id,
      row.period_key,
      row.currency,
      row.base_amount,
      row.tax_percent,
      row.tax_amount,
      row.total_amount,
      row.invoice_date,
      row.period_start,
      row.period_end,
      row.created_at
    ).run();
  } catch (error) {
    if (/UNIQUE constraint failed/i.test(String(error?.message || error))) {
      const existing = await env.DB.prepare(`SELECT * FROM workspace_invoices
        WHERE razorpay_payment_id=?1 LIMIT 1`).bind(razorpayPaymentId).first();
      return existing ? invoiceView(existing) : null;
    }
    if (missingTable(error)) return null;
    throw error;
  }
  return invoiceView(row);
}

export async function syncWorkspaceInvoicesFromRazorpay(env, workspaceId, { fetchPayments } = {}) {
  if (!workspaceId || typeof fetchPayments !== 'function') return;
  let rows = [];
  try {
    const result = await env.DB.prepare(`SELECT * FROM workspace_subscriptions
      WHERE workspace_id=?1 ORDER BY updated_at DESC`).bind(workspaceId).all();
    rows = result?.results || [];
  } catch (error) {
    if (missingTable(error)) return;
    throw error;
  }
  for (const row of rows) {
    const subscriptionId = String(row.razorpay_subscription_id || '').trim();
    if (!subscriptionId) continue;
    let payments = [];
    try {
      const payload = await fetchPayments(subscriptionId);
      payments = Array.isArray(payload?.items) ? payload.items : [];
    } catch {
      if (row.last_payment_id) {
        payments = [{ id: row.last_payment_id, status: 'captured', amount: 0, created_at: row.current_start }];
      }
    }
    if (!payments.length && row.last_payment_id) {
      payments = [{ id: row.last_payment_id, status: 'captured', amount: 0, created_at: row.current_start }];
    }
    for (const payment of payments) {
      const status = String(payment?.status || '').toLowerCase();
      if (status && status !== 'captured' && status !== 'authorized') continue;
      const paymentId = String(payment?.id || '').trim();
      if (!paymentId) continue;
      await issueWorkspaceInvoice(env, {
        workspaceId,
        paymentId,
        subscriptionRow: row,
        remoteSubscription: null,
        invoiceDate: razorpayUnixToBusinessDate(payment.created_at) || razorpayUnixToBusinessDate(row.current_start),
        paidAmountPaise: Number(payment.amount) || 0
      });
    }
  }
}

export async function listWorkspaceInvoices(env, workspaceId, { sync = true, fetchPayments } = {}) {
  if (!workspaceId) return { ok: true, items: [] };
  if (sync) {
    try {
      await syncWorkspaceInvoicesFromRazorpay(env, workspaceId, { fetchPayments });
    } catch {
      // Listing still works from stored rows when Razorpay is unreachable.
    }
  }
  try {
    const result = await env.DB.prepare(`SELECT * FROM workspace_invoices
      WHERE workspace_id=?1 ORDER BY invoice_date DESC, created_at DESC`)
      .bind(workspaceId).all();
    const items = (result?.results || []).map(invoiceView);
    return { ok: true, items };
  } catch (error) {
    if (missingTable(error)) return { ok: true, items: [] };
    throw error;
  }
}

async function loadInvoiceForWorkspace(env, workspaceId, invoiceId) {
  const row = await env.DB.prepare(`SELECT * FROM workspace_invoices
    WHERE workspace_id=?1 AND invoice_id=?2 LIMIT 1`).bind(workspaceId, invoiceId).first();
  if (!row) throw invoiceError(404, 'Invoice not found.');
  return row;
}

function parsePlatformBillsListParam(url, names = []) {
  const values = [];
  for (const name of names) {
    for (const raw of url.searchParams.getAll(name)) {
      String(raw || '').split(',').forEach((part) => {
        const value = String(part || '').trim();
        if (value) values.push(value);
      });
    }
  }
  return [...new Set(values)];
}

export async function listPlatformInvoices(env, url) {
  const workspaceIds = parsePlatformBillsListParam(url, ['workspaceId', 'workspaceIds', 'clientId', 'clientIds']);
  const paymentStatuses = parsePlatformBillsListParam(url, ['paymentStatus', 'paymentStatuses'])
    .map((value) => value.toLowerCase());
  const invalidPayment = paymentStatuses.find((value) => value !== 'paid' && value !== 'unpaid');
  if (invalidPayment) {
    throw invoiceError(400, 'Payment status must be paid or unpaid.');
  }
  const wantsPaid = paymentStatuses.includes('paid');
  const wantsUnpaid = paymentStatuses.includes('unpaid');
  const dateFrom = parseInvoiceDateParam(url.searchParams.get('dateFrom') || url.searchParams.get('from'), 'From date');
  const dateTo = parseInvoiceDateParam(url.searchParams.get('dateTo') || url.searchParams.get('to'), 'To date');
  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw invoiceError(400, 'From date must be on or before the to date.');
  }
  const pageSize = parseBillsPageSize(url.searchParams.get('pageSize') || url.searchParams.get('limit'));
  const page = Math.max(1, Number(url.searchParams.get('page') || 1) || 1);

  const conditions = ['1=1'];
  const params = [];
  if (workspaceIds.length === 1) {
    params.push(workspaceIds[0]);
    conditions.push(`i.workspace_id=?${params.length}`);
  } else if (workspaceIds.length > 1) {
    const placeholders = workspaceIds.map((id) => {
      params.push(id);
      return `?${params.length}`;
    });
    conditions.push(`i.workspace_id IN (${placeholders.join(',')})`);
  }
  if (wantsPaid && !wantsUnpaid) conditions.push(`trim(i.razorpay_payment_id)<>''`);
  if (wantsUnpaid && !wantsPaid) conditions.push(`trim(i.razorpay_payment_id)=''`);
  if (dateFrom) {
    params.push(dateFrom);
    conditions.push(`i.invoice_date>=?${params.length}`);
  }
  if (dateTo) {
    params.push(dateTo);
    conditions.push(`i.invoice_date<=?${params.length}`);
  }
  const where = conditions.join(' AND ');

  try {
    const countRow = await (params.length
      ? env.DB.prepare(`SELECT count(*) AS total FROM workspace_invoices i WHERE ${where}`).bind(...params)
      : env.DB.prepare(`SELECT count(*) AS total FROM workspace_invoices i WHERE ${where}`)
    ).first();
    const total = Number(countRow?.total || 0);
    const limit = pageSize === 'all' ? Math.max(total, 1) : pageSize;
    const totalPages = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(total / limit));
    const safePage = pageSize === 'all' ? 1 : Math.min(page, totalPages);
    const offset = pageSize === 'all' ? 0 : (safePage - 1) * limit;
    const listParams = [...params, limit, offset];
    const result = await env.DB.prepare(`SELECT i.*,
        COALESCE(NULLIF(w.name,''), NULLIF(w.registered_name,''), 'Client') AS company_name,
        COALESCE(NULLIF(w.billing_name,''), NULLIF(w.name,''), NULLIF(w.registered_name,''), 'Client') AS client_name,
        COALESCE(NULLIF(w.registered_name,''), NULLIF(w.name,''), 'Client') AS client_company,
        w.slug AS client_slug,
        w.phone AS contact_phone,
        w.address_line1 AS client_address_1,
        w.address_line2 AS client_address_2,
        w.city AS client_city,
        w.state AS client_state,
        w.postal_code AS client_postal_code,
        w.country AS client_country,
        w.gstin AS client_gstin,
        p.name AS plan_name,
        COALESCE(NULLIF(pp.billing_description,''), NULLIF(p.description,''), '') AS plan_description,
        p.hsn_sac AS sac,
        COALESCE(
          (SELECT u.email FROM memberships m JOIN users u ON u.user_id=m.user_id
            WHERE m.workspace_id=w.workspace_id AND m.role='owner' ORDER BY m.created_at LIMIT 1),
          (SELECT inv.email FROM invitations inv WHERE inv.workspace_id=w.workspace_id
            AND inv.role='owner' AND inv.status='pending' ORDER BY inv.created_at DESC LIMIT 1),
          ''
        ) AS contact_email
      FROM workspace_invoices i
      LEFT JOIN workspaces w ON w.workspace_id=i.workspace_id
      LEFT JOIN plans p ON p.plan_id=i.plan_id
      LEFT JOIN plan_periods pp ON pp.plan_id=i.plan_id AND pp.period_key=i.period_key
      WHERE ${where}
      ORDER BY i.invoice_date DESC, i.created_at DESC, i.invoice_id DESC
      LIMIT ?${params.length + 1} OFFSET ?${params.length + 2}`)
      .bind(...listParams).all();
    let sellerConfig = {};
    try {
      sellerConfig = (await getBillingConfig(env))?.item || {};
    } catch {
      sellerConfig = {};
    }
    return {
      ok: true,
      items: (result?.results || []).map(row => platformInvoiceView(row, sellerConfig)),
      page: safePage,
      pageSize,
      total,
      totalPages
    };
  } catch (error) {
    if (missingTable(error)) {
      return { ok: true, items: [], page: 1, pageSize, total: 0, totalPages: 1 };
    }
    throw error;
  }
}

export async function platformInvoiceDocument(env, invoiceId, { download = false } = {}) {
  const id = String(invoiceId || '').trim();
  if (!id) throw invoiceError(400, 'Invoice id is required.');
  const row = await env.DB.prepare(`SELECT * FROM workspace_invoices WHERE invoice_id=?1 LIMIT 1`)
    .bind(id).first();
  if (!row) throw invoiceError(404, 'Invoice not found.');
  return workspaceInvoiceDocument(env, row.workspace_id, row.invoice_id, { download });
}

export function renderWorkspaceInvoiceHtml(env, invoiceRow, { config, plan, buyer }) {
  const doc = invoiceDocumentModel(invoiceRow, { config, plan, buyer });
  const styles = `
    @page{size:A4;margin:18mm}
    *{box-sizing:border-box}
    body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#101828;margin:0;padding:18mm;background:#fff}
    .invoice{max-width:860px;margin:0 auto}
    .header{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;margin-bottom:24px}
    .brand strong{font-size:18px}
    .brand p,.block p{white-space:pre-line;color:#475467;margin:8px 0 0;font-size:13px;line-height:1.5}
    h1{margin:0;font-size:28px;text-align:right}
    .columns{display:grid;grid-template-columns:1fr auto;gap:24px;margin-bottom:20px}
    .block h4,.notes h4{margin:0 0 6px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#667085}
    .block h4.bill-to{text-transform:none;letter-spacing:0;font-size:13px;color:#101828}
    .dates{font-size:13px;color:#344054;line-height:1.7;text-align:right;font-weight:400}
    .dates .invoice-number{margin-bottom:2px;font-weight:400}
    table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
    th,td{padding:10px 8px;border-bottom:1px solid #eaecf0;vertical-align:top}
    th{text-align:left;color:#667085;font-weight:600;background:#f9fafb}
    .num{text-align:right;white-space:nowrap}
    .item-title{font-weight:600;color:#101828}
    .item-desc{color:#667085;margin-top:4px}
    .totals{margin-top:16px;margin-left:auto;width:min(280px,100%);font-size:13px}
    .totals div{display:flex;justify-content:space-between;gap:16px;padding:6px 0}
    .grand{font-weight:700;font-size:15px;border-top:1px solid #d0d5dd;margin-top:4px;padding-top:10px}
    .notes{margin-top:20px;font-size:13px;color:#475467}
    @media print{body{padding:0}}
  `;
  const gstHtml = doc.gstLines.map(([label, amount]) =>
    `<div><span>${escapeHtml(label)}</span><span>${escapeHtml(doc.currency)} ${escapeHtml(amount)}</span></div>`
  ).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(doc.title)} ${escapeHtml(doc.invoiceNumber)}</title><style>${styles}</style></head>
<body><article class="invoice">
  <header class="header">
    <div class="brand"><strong>${escapeHtml(doc.companyName)}</strong>
      <p>${escapeHtml(doc.sellerLines.join('\n') || ' ')}</p></div>
    <div><h1>${escapeHtml(doc.title)}</h1></div>
  </header>
  <div class="columns">
    <div class="block"><h4 class="bill-to">Bill To:</h4><p>${escapeHtml(doc.buyerLines.join('\n') || 'Customer')}\nGSTIN: ${escapeHtml(doc.buyerGstin)}${doc.buyerOutsideIndia ? '\nState Code: ' : (doc.buyerStateCode ? `\nState Code: ${escapeHtml(doc.buyerStateCode)}` : '')}</p>
      ${doc.buyerOutsideIndia ? '<p>Place Of Supply: </p>' : (doc.placeOfSupply ? `<p>Place Of Supply: ${escapeHtml(doc.placeOfSupply)}</p>` : '')}</div>
    <div class="dates">
      <div class="invoice-number">Invoice No. ${escapeHtml(doc.invoiceNumber)}</div>
      <div>Invoice Date : ${escapeHtml(doc.invoiceDate)}</div>
      ${doc.periodNote ? `<div>${escapeHtml(doc.periodNote)}</div>` : ''}
    </div>
  </div>
  <table><thead><tr>
    <th>#</th><th>Item &amp; Description</th><th class="num">${escapeHtml(doc.taxLabel)} %</th>
    <th class="num">${escapeHtml(doc.hsnLabel)}</th><th class="num">Amount</th></tr></thead>
  <tbody><tr>
    <td>1</td><td><div class="item-title">${escapeHtml(doc.lineTitle)}</div>${doc.showSubtitle ? `<div class="item-desc">${escapeHtml(doc.subtitle)}</div>` : ''}</td>
    <td class="num">${escapeHtml(doc.taxPercent)}%</td><td class="num">${escapeHtml(doc.hsnValue)}</td>
    <td class="num">${escapeHtml(doc.currency)} ${escapeHtml(doc.baseAmount)}</td></tr></tbody></table>
  <div class="totals">
    <div><span>Sub Total</span><span>${escapeHtml(doc.currency)} ${escapeHtml(doc.baseAmount)}</span></div>
    ${gstHtml}
    <div class="grand"><span>Total</span><span>${escapeHtml(doc.currency)} ${escapeHtml(doc.totalAmount)}</span></div>
  </div>
  ${doc.footerNote || doc.terms ? `<div class="notes">${doc.footerNote ? `<h4>Notes</h4><p>${escapeHtml(doc.footerNote)}</p>` : ''}${doc.terms ? `<h4>Terms &amp; Conditions</h4><p>${escapeHtml(doc.terms)}</p>` : ''}</div>` : ''}
</article></body></html>`;
}

const HELVETICA_WIDTHS = [
  278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
  1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,
  667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,
  333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,
  556,556,333,500,278,556,500,722,500,500,500,334,260,334,584
];
const HELVETICA_BOLD_WIDTHS = [
  278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,
  975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,
  667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,
  333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,
  611,611,389,556,333,611,556,778,556,556,500,389,280,389,584
];

function pdfSafe(value) {
  return String(value ?? '')
    .replace(/[–—]/g, '-')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/₹/g, 'INR ')
    .replace(/[^\x20-\x7E]/g, '?');
}

function pdfEscape(value) {
  return pdfSafe(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function pdfTextWidth(value, size, bold = false) {
  const widths = bold ? HELVETICA_BOLD_WIDTHS : HELVETICA_WIDTHS;
  let width = 0;
  for (const char of pdfSafe(value)) {
    const code = char.charCodeAt(0);
    width += (code >= 32 && code <= 126 ? widths[code - 32] : 500) * size / 1000;
  }
  return width;
}

function wrapPdfText(value, size, maxWidth, bold = false) {
  const words = pdfSafe(value).split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && pdfTextWidth(next, size, bold) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function renderWorkspaceInvoicePdf(invoiceRow, { config, plan, buyer }) {
  const doc = invoiceDocumentModel(invoiceRow, { config, plan, buyer });
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 54;
  const right = pageWidth - margin;
  const commands = [];
  let y = pageHeight - margin;

  const text = (value, x, size, bold = false) => {
    commands.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${x.toFixed(2)} ${y.toFixed(2)} Td (${pdfEscape(value)}) Tj ET`);
  };
  const textRight = (value, size, bold = false) => {
    text(value, right - pdfTextWidth(value, size, bold), size, bold);
  };

  text(doc.companyName, margin, 14, true);
  textRight(doc.title, 20, true);
  y -= 16;
  for (const line of doc.sellerLines) {
    for (const part of wrapPdfText(line, 9, 280)) {
      text(part, margin, 9);
      y -= 12;
    }
  }

  y -= 18;
  const leftTop = y;
  text('Bill To:', margin, 9, true);
  y -= 14;
  for (const line of [...doc.buyerLines, `GSTIN: ${doc.buyerGstin}`, ...(doc.buyerOutsideIndia ? ['State Code:'] : (doc.buyerStateCode ? [`State Code: ${doc.buyerStateCode}`] : []))]) {
    for (const part of wrapPdfText(line, 9, 300)) {
      text(part || ' ', margin, 9);
      y -= 12;
    }
  }
  if (!doc.buyerLines.length) {
    text('Customer', margin, 9);
    y -= 12;
  }
  if (doc.buyerOutsideIndia) {
    y -= 4;
    text('Place Of Supply:', margin, 9);
    y -= 12;
  } else if (doc.placeOfSupply) {
    y -= 4;
    text(`Place Of Supply: ${doc.placeOfSupply}`, margin, 9);
    y -= 12;
  }
  const leftBottom = y;

  y = leftTop;
  textRight(`Invoice No. ${doc.invoiceNumber}`, 10);
  y -= 14;
  textRight(`Invoice Date : ${doc.invoiceDate}`, 10);
  if (doc.periodNote) {
    y -= 14;
    textRight(doc.periodNote, 9);
  }
  y = Math.min(leftBottom, y - 18) - 10;

  const columns = [margin, margin + 28, margin + 250, margin + 330, right];
  commands.push(`0.6 w 0.92 0.93 0.95 rg ${margin.toFixed(2)} ${(y - 6).toFixed(2)} ${(right - margin).toFixed(2)} 18 re f`);
  commands.push('0 0 0 rg');
  text('#', columns[0], 9, true);
  text('Item & Description', columns[1], 9, true);
  text(`${doc.taxLabel} %`, columns[2], 9, true);
  text(doc.hsnLabel, columns[3], 9, true);
  textRight('Amount', 9, true);
  y -= 20;
  text('1', columns[0], 9);
  text(doc.lineTitle, columns[1], 9, true);
  text(`${doc.taxPercent}%`, columns[2], 9);
  text(doc.hsnValue, columns[3], 9);
  textRight(`${doc.currency} ${doc.baseAmount}`, 9);
  if (doc.showSubtitle) {
    y -= 12;
    text(doc.subtitle, columns[1], 8);
  }
  y -= 10;
  commands.push(`0.85 0.87 0.9 RG ${margin.toFixed(2)} ${y.toFixed(2)} m ${right.toFixed(2)} ${y.toFixed(2)} l S`);
  commands.push('0 0 0 RG');

  y -= 22;
  const totalLabelX = right - 180;
  const drawTotal = (label, amount, bold = false) => {
    text(label, totalLabelX, bold ? 11 : 9, bold);
    textRight(`${doc.currency} ${amount}`, bold ? 11 : 9, bold);
    y -= bold ? 16 : 14;
  };
  drawTotal('Sub Total', doc.baseAmount);
  for (const [label, amount] of doc.gstLines) drawTotal(label, amount);
  commands.push(`0.75 0.78 0.82 RG ${totalLabelX.toFixed(2)} ${(y + 8).toFixed(2)} m ${right.toFixed(2)} ${(y + 8).toFixed(2)} l S`);
  commands.push('0 0 0 RG');
  y -= 4;
  drawTotal('Total', doc.totalAmount, true);

  if (doc.footerNote || doc.terms) {
    y -= 12;
    if (doc.footerNote) {
      text('Notes', margin, 9, true);
      y -= 12;
      for (const line of String(doc.footerNote).split(/\n/)) {
        for (const part of wrapPdfText(line, 9, right - margin)) {
          text(part, margin, 9);
          y -= 12;
        }
      }
    }
    if (doc.terms) {
      text('Terms & Conditions', margin, 9, true);
      y -= 12;
      for (const line of String(doc.terms).split(/\n/)) {
        for (const part of wrapPdfText(line, 9, right - margin)) {
          text(part, margin, 9);
          y -= 12;
        }
      }
    }
  }

  const stream = commands.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let index = 1; index <= objects.length; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

export async function workspaceInvoiceDocument(env, workspaceId, invoiceId, { download = false } = {}) {
  const invoiceRow = await loadInvoiceForWorkspace(env, workspaceId, invoiceId);
  const config = (await getBillingConfig(env)).item;
  const plan = invoiceRow.plan_id
    ? await loadPlanForInvoice(env, invoiceRow.plan_id, invoiceRow.period_key)
    : { name: 'Subscription', description: '' };
  const buyer = await workspaceBuyerProfile(env, workspaceId);
  if (download) {
    const pdf = renderWorkspaceInvoicePdf(invoiceRow, { config, plan, buyer });
    const filename = `${invoiceRow.invoice_number || 'invoice'}.pdf`.replace(/[^\w.-]+/g, '_');
    return new Response(pdf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'private, no-store'
      }
    });
  }
  const html = renderWorkspaceInvoiceHtml(env, invoiceRow, { config, plan, buyer });
  const filename = `${invoiceRow.invoice_number || 'invoice'}.html`.replace(/[^\w.-]+/g, '_');
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': `inline; filename="${filename}"`,
      'Cache-Control': 'private, no-store'
    }
  });
}