import {
  getBillingConfig,
  invoiceHsnSac,
  invoiceItemLabel
} from './billing-config.js';
import { allocateInvoiceNumber } from './invoice-sequence.js';
import { findIndianGstState, invoicePlaceOfSupply, isIndiaCountry } from './india-gst-states.js';
import { businessToday, planPrice } from './plans.js';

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

function formatBusinessDate(isoOrDate) {
  const raw = String(isoOrDate || '').trim();
  if (!raw) return '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T00:00:00Z`) : new Date(raw);
  if (!Number.isFinite(date.getTime())) return raw;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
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
  if (config.showGstin && config.gstin) lines.push(`GSTIN ${config.gstin}`);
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
  if (isIndiaCountry(config.country) && isIndiaCountry(buyer?.country)) {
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
  if (periodKey) {
    try {
      const period = await env.DB.prepare(`SELECT base_amount_paise FROM plan_periods
        WHERE plan_id=?1 AND period_key=?2`).bind(planId, periodKey).first();
      if (period) basePaise = Number(period.base_amount_paise) || basePaise;
    } catch (error) {
      if (!missingTable(error)) throw error;
    }
  }
  const price = planPrice(basePaise, row.tax_rate_bps);
  return {
    planId: String(row.plan_id || ''),
    name: String(row.name || ''),
    description: String(row.description || ''),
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
    createdAt: String(row.created_at || '')
  };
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

  const { cycleStart, cycleEnd } = razorpaySubscriptionCycleDates(remoteSubscription || {
    current_start: subscriptionRow.current_start,
    current_end: subscriptionRow.current_end
  });
  const issuedOn = invoiceDate || businessToday();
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
        payments = [{ id: row.last_payment_id, status: 'captured', amount: 0, created_at: Math.floor(Date.now() / 1000) }];
      }
    }
    if (!payments.length && row.last_payment_id) {
      payments = [{ id: row.last_payment_id, status: 'captured', amount: 0, created_at: Math.floor(Date.now() / 1000) }];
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
        invoiceDate: razorpayUnixToBusinessDate(payment.created_at),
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
      WHERE workspace_id=?1 ORDER BY invoice_date DESC, created_at DESC LIMIT 200`)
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

export function renderWorkspaceInvoiceHtml(env, invoiceRow, { config, plan, buyer }) {
  const sellerLines = sellerAddressLines(config);
  const buyerLines = buyerAddressLines(buyer);
  const lineTitle = invoiceItemLabel(config, plan || { name: 'Subscription', description: '' });
  const subtitle = String(plan?.description || '').trim();
  const showSubtitle = subtitle && subtitle !== lineTitle;
  const currency = invoiceRow.currency || config.currency || 'INR';
  const taxLabel = config.taxLabel || 'GST';
  const hsnLabel = config.hsnSacLabel || 'SAC';
  const hsnValue = config.showHsn ? (invoiceHsnSac(config, plan || {}) || '—') : '—';
  const title = config.invoiceTitle || 'Tax Invoice';
  const invoiceDate = formatBusinessDate(invoiceRow.invoice_date);
  const buyerGstin = config.showBuyerGstin && buyer?.gstin ? buyer.gstin : '';
  const gst = invoiceGstComponents(config, buyer, invoiceRow.tax_amount);
  const periodNote = invoiceRow.period_start && invoiceRow.period_end
    ? `Service period: ${formatBusinessDate(invoiceRow.period_start)} – ${formatBusinessDate(invoiceRow.period_end)}`
    : '';
  const styles = `
    body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#101828;margin:0;padding:24px;background:#fff}
    .invoice{max-width:860px;margin:0 auto}
    .header{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;margin-bottom:24px}
    .brand strong{font-size:18px}
    .brand p,.block p{white-space:pre-line;color:#475467;margin:8px 0 0;font-size:13px;line-height:1.5}
  h1{margin:0;font-size:28px}
  .meta{font-size:13px;color:#475467;margin-top:8px}
  .columns{display:grid;grid-template-columns:1fr 220px;gap:24px;margin-bottom:20px}
  .block h4,.notes h4{margin:0 0 6px;font-size:12px;letter-spacing:.04em;text-transform:uppercase;color:#667085}
  .dates{font-size:13px;color:#344054;line-height:1.7;text-align:right}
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
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)} ${escapeHtml(invoiceRow.invoice_number)}</title><style>${styles}</style></head>
<body><article class="invoice">
  <header class="header">
    <div class="brand"><strong>${escapeHtml(config.companyName || config.tradeName || 'Helixcer')}</strong>
      <p>${escapeHtml(sellerLines.join('\n') || ' ')}</p></div>
    <div><h1>${escapeHtml(title)}</h1>
      <div class="meta">Invoice# <strong>${escapeHtml(invoiceRow.invoice_number)}</strong></div></div>
  </header>
  <div class="columns">
    <div class="block"><h4>Bill To</h4><p>${escapeHtml(buyerLines.join('\n') || 'Customer')}${buyerGstin ? `\nGSTIN ${escapeHtml(buyerGstin)}` : ''}</p>
      ${invoicePlaceOfSupply(buyer) ? `<p><strong>Place Of Supply:</strong> ${escapeHtml(invoicePlaceOfSupply(buyer))}</p>` : ''}
      ${periodNote ? `<p>${escapeHtml(periodNote)}</p>` : ''}</div>
    <div class="dates">
      <div>Invoice Date : ${escapeHtml(invoiceDate)}</div>
      <div>Terms : Due On Receipt</div>
    </div>
  </div>
  <table><thead><tr>
    <th>#</th><th>Item &amp; Description</th><th class="num">${escapeHtml(taxLabel)} %</th>
    <th class="num">${escapeHtml(hsnLabel)}</th><th class="num">Amount</th></tr></thead>
  <tbody><tr>
    <td>1</td><td><div class="item-title">${escapeHtml(lineTitle)}</div>${showSubtitle ? `<div class="item-desc">${escapeHtml(subtitle)}</div>` : ''}</td>
    <td class="num">${escapeHtml(invoiceRow.tax_percent)}%</td><td class="num">${escapeHtml(hsnValue)}</td>
    <td class="num">${escapeHtml(currency)} ${escapeHtml(invoiceRow.total_amount)}</td></tr></tbody></table>
  <div class="totals">
    <div><span>Sub Total</span><span>${escapeHtml(currency)} ${escapeHtml(invoiceRow.base_amount)}</span></div>
    <div><span>SGST</span><span>${escapeHtml(currency)} ${escapeHtml(gst.sgst)}</span></div>
    <div><span>CGST</span><span>${escapeHtml(currency)} ${escapeHtml(gst.cgst)}</span></div>
    <div><span>IGST</span><span>${escapeHtml(currency)} ${escapeHtml(gst.igst)}</span></div>
    <div class="grand"><span>Total</span><span>${escapeHtml(currency)} ${escapeHtml(invoiceRow.total_amount)}</span></div>
  </div>
  ${config.footerNote || config.terms ? `<div class="notes">${config.footerNote ? `<h4>Notes</h4><p>${escapeHtml(config.footerNote)}</p>` : ''}${config.terms ? `<h4>Terms &amp; Conditions</h4><p>${escapeHtml(config.terms)}</p>` : ''}</div>` : ''}
</article></body></html>`;
}

export async function workspaceInvoiceDocument(env, workspaceId, invoiceId, { download = false } = {}) {
  const invoiceRow = await loadInvoiceForWorkspace(env, workspaceId, invoiceId);
  const config = (await getBillingConfig(env)).item;
  const plan = invoiceRow.plan_id
    ? await loadPlanForInvoice(env, invoiceRow.plan_id, invoiceRow.period_key)
    : { name: 'Subscription', description: '' };
  const buyer = await workspaceBuyerProfile(env, workspaceId);
  const html = renderWorkspaceInvoiceHtml(env, invoiceRow, { config, plan, buyer });
  const filename = `${invoiceRow.invoice_number || 'invoice'}.html`.replace(/[^\w.-]+/g, '_');
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'private, no-store'
  });
  if (download) {
    headers.set('Content-Disposition', `attachment; filename="${filename}"`);
  } else {
    headers.set('Content-Disposition', `inline; filename="${filename}"`);
  }
  return new Response(html, { status: 200, headers });
}