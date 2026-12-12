/**
 * WhatsApp Payments (India) helpers for listing WABA payment configurations
 * and building interactive order_details payloads.
 */

const AMOUNT_OFFSET = 100;
const MAX_REFERENCE_ID = 35;
const MAX_ITEM_NAME = 60;
const MAX_BODY_TEXT = 1024;
const MAX_CONFIG_NAME = 60;
const GATEWAY_TYPES = new Set(['razorpay', 'payu', 'billdesk', 'zaakpay']);
const UPI_VPA_TYPE = 'upi_vpa';
const SUPPORTED_TYPES = new Set([...GATEWAY_TYPES, UPI_VPA_TYPE]);
const PAYMENT_METHODS = new Set(['upi', 'card', 'wallet', 'netbanking']);
export const META_PAYMENT_CURRENCIES = ['INR', 'BRL'];

/** Razorpay/PayU/BillDesk/Zaakpay deep integration — WhatsApp payment webhooks + lookup API. */
export function isGatewayPaymentProvider(providerType) {
  return GATEWAY_TYPES.has(String(providerType || '').trim().toLowerCase());
}

/**
 * Meta payment webhook `payment` object / lookup response fields used for Paid details.
 * Prefer pg_transaction_id as Payment ID; method.type as Payment method.
 */
export function extractMetaPaymentDetails(source = {}) {
  const payload = source && typeof source === 'object' ? source : {};
  let transaction = payload.transaction && typeof payload.transaction === 'object'
    ? payload.transaction
    : null;
  if (!transaction && Array.isArray(payload.transactions)) {
    transaction = payload.transactions.find((row) => {
      const status = String(row?.status || '').trim().toLowerCase();
      return status === 'success' || status === 'captured';
    }) || null;
  }
  if (!transaction || typeof transaction !== 'object') return {};
  const paymentId = String(transaction.pg_transaction_id || transaction.id || '').trim().slice(0, 120);
  const gatewayOrderId = String(transaction.id || '').trim().slice(0, 120);
  const method = String(transaction.method?.type || '').trim().toLowerCase();
  const paymentMethod = PAYMENT_METHODS.has(method) ? method : '';
  const gatewayType = String(transaction.type || '').trim().toLowerCase().slice(0, 40);
  return {
    ...(paymentId ? { paymentId } : {}),
    ...(gatewayOrderId && gatewayOrderId !== paymentId ? { gatewayOrderId } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
    ...(GATEWAY_TYPES.has(gatewayType) ? { gatewayType } : {})
  };
}

function resolveProviderType(row = {}) {
  const merchantVpa = String(row?.merchant_vpa || row?.merchantVpa || row?.upi_vpa || row?.upiVpa || '').trim();
  const candidates = [
    row?.provider_name,
    row?.provider,
    row?.type,
    row?.providerType,
    row?.providerName
  ].map((value) => String(value || '').trim().toLowerCase().replace(/\s+/g, '_'));
  for (const candidate of candidates) {
    if (SUPPORTED_TYPES.has(candidate)) return candidate;
    if (candidate === 'vpa' || candidate === 'upi' || candidate === 'upi-vpa') return UPI_VPA_TYPE;
    if (candidate === 'razor_pay' || candidate === 'razor-pay') return 'razorpay';
  }
  if (merchantVpa) return UPI_VPA_TYPE;
  return '';
}

export function normalizePaymentConfigurations(payload) {
  const rows = [];
  const data = Array.isArray(payload?.data) ? payload.data : [];
  for (const entry of data) {
    const list = Array.isArray(entry?.payment_configurations)
      ? entry.payment_configurations
      : (Array.isArray(entry) ? entry : (entry?.configuration_name ? [entry] : []));
    for (const row of list) {
      const configurationName = String(row?.configuration_name || '').trim();
      if (!configurationName || configurationName.length > MAX_CONFIG_NAME) continue;
      const status = String(row?.status || '').trim();
      const providerType = resolveProviderType(row);
      const providerName = String(row?.provider_name || row?.provider || providerType || '').trim().toLowerCase();
      rows.push({
        configurationName,
        status,
        providerName: providerName || providerType || '',
        providerType,
        providerMid: String(row?.provider_mid || '').trim(),
        merchantVpa: String(row?.merchant_vpa || row?.upi_vpa || '').trim(),
        createdTimestamp: Number(row?.created_timestamp) || 0,
        updatedTimestamp: Number(row?.updated_timestamp) || 0
      });
    }
  }
  return rows;
}

export function activePaymentConfigurations(rows) {
  return (Array.isArray(rows) ? rows : []).filter((row) => {
    const status = String(row?.status || '').replace(/\s+/g, '_');
    const providerType = String(row?.providerType || row?.providerName || '').trim().toLowerCase();
    // Active gateway configs (Razorpay/PayU/…) or Active UPI VPA configs.
    return /^active$/i.test(status)
      && Boolean(row.configurationName)
      && SUPPORTED_TYPES.has(providerType);
  });
}

export function findActivePaymentConfiguration(rows, configurationName) {
  const wanted = String(configurationName || '').trim();
  if (!wanted) return null;
  return activePaymentConfigurations(rows).find((row) => row.configurationName === wanted) || null;
}

export function formatCurrencyPreview(amountValue, currency = 'INR') {
  const value = Number(amountValue) || 0;
  const rupees = value / AMOUNT_OFFSET;
  const options = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  if (currency === 'BRL') return `R$${rupees.toLocaleString('pt-BR', options)}`;
  return `₹${rupees.toLocaleString('en-IN', options)}`;
}

export function formatInrPreview(amountValue) {
  return formatCurrencyPreview(amountValue, 'INR');
}

export function parsePaymentAmountRupees(raw, { allowZero = false, label = 'Amount' } = {}) {
  const text = String(raw ?? '').trim().replace(/,/g, '');
  if (!text) {
    const error = new Error(`${label} is required.`);
    error.status = 400;
    throw error;
  }
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    const error = new Error(`${label} must be an INR value with up to 2 decimal places.`);
    error.status = 400;
    throw error;
  }
  const rupees = Number(text);
  if (!Number.isFinite(rupees) || rupees < 0 || (!allowZero && rupees <= 0)) {
    const error = new Error(allowZero
      ? `${label} must be zero or greater.`
      : `${label} must be greater than zero.`);
    error.status = 400;
    throw error;
  }
  if (rupees > 500000) {
    const error = new Error('UPI payment requests are limited to ₹5,00,000.');
    error.status = 400;
    throw error;
  }
  return Math.round(rupees * AMOUNT_OFFSET);
}

export function parsePaymentQuantity(raw) {
  const text = String(raw ?? '1').trim();
  if (!/^\d+$/.test(text)) {
    const error = new Error('Quantity must be a whole number.');
    error.status = 400;
    throw error;
  }
  const quantity = Number(text);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    const error = new Error('Quantity must be between 1 and 100.');
    error.status = 400;
    throw error;
  }
  return quantity;
}

export function buildPaymentReferenceId(prefix = 'pay') {
  const safePrefix = String(prefix || 'pay').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 8) || 'pay';
  const stamp = Date.now().toString(36);
  const rand = crypto.randomUUID().replace(/-/g, '').slice(0, 8);
  return `${safePrefix}-${stamp}${rand}`.slice(0, MAX_REFERENCE_ID);
}

export function validatePaymentRequestInput(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    const error = new Error('Payment request payload must be an object.');
    error.status = 400;
    throw error;
  }
  const configurationName = String(payload.configurationName || '').trim();
  if (!configurationName || configurationName.length > MAX_CONFIG_NAME) {
    const error = new Error('Payment configuration name is required.');
    error.status = 400;
    throw error;
  }
  const providerType = String(payload.providerType || payload.providerName || '').trim().toLowerCase();
  if (!SUPPORTED_TYPES.has(providerType)) {
    const error = new Error('Payment configuration provider must be upi_vpa, razorpay, payu, billdesk, or zaakpay.');
    error.status = 400;
    throw error;
  }
  const currency = String(payload.currency || 'INR').trim().toUpperCase() || 'INR';
  if (!META_PAYMENT_CURRENCIES.includes(currency)) {
    const error = new Error('Currency must be one of Meta’s supported WhatsApp payment currencies: INR or BRL.');
    error.status = 400;
    throw error;
  }
  if (currency !== 'INR') {
    const error = new Error('Helixcer currently sends the India payment payload shape only. Meta also supports BRL for Brazil payments, but BRL is not implemented in this flow yet.');
    error.status = 400;
    throw error;
  }
  const unitAmountValue = Object.prototype.hasOwnProperty.call(payload, 'amountValue')
    ? Number(payload.amountValue)
    : parsePaymentAmountRupees(payload.amount, { label: 'Amount' });
  if (!Number.isInteger(unitAmountValue) || unitAmountValue <= 0) {
    const error = new Error('Amount is invalid.');
    error.status = 400;
    throw error;
  }
  const quantity = Object.prototype.hasOwnProperty.call(payload, 'quantity')
    ? parsePaymentQuantity(payload.quantity)
    : 1;
  const taxValue = Object.prototype.hasOwnProperty.call(payload, 'taxValue')
    ? Number(payload.taxValue)
    : parsePaymentAmountRupees(payload.tax ?? '0', { allowZero: true, label: 'Tax' });
  if (!Number.isInteger(taxValue) || taxValue < 0) {
    const error = new Error('Tax is invalid.');
    error.status = 400;
    throw error;
  }
  const subtotalValue = unitAmountValue * quantity;
  const totalValue = subtotalValue + taxValue;
  if (totalValue > 500000 * AMOUNT_OFFSET) {
    const error = new Error('UPI payment requests are limited to ₹5,00,000.');
    error.status = 400;
    throw error;
  }
  const itemName = String(payload.itemName || 'Service Charge').trim().slice(0, MAX_ITEM_NAME) || 'Service Charge';
  const bodyText = String(payload.bodyText || `Please pay ${formatCurrencyPreview(totalValue, currency)} for ${itemName}.`)
    .trim()
    .slice(0, MAX_BODY_TEXT);
  if (!bodyText) {
    const error = new Error('Payment message text is required.');
    error.status = 400;
    throw error;
  }
  let referenceId = String(payload.referenceId || '').trim();
  if (!referenceId) referenceId = buildPaymentReferenceId('pay');
  if (!/^[A-Za-z0-9._-]{1,35}$/.test(referenceId)) {
    const error = new Error('Order ID may only use letters, numbers, underscores, dashes, or dots (max 35).');
    error.status = 400;
    throw error;
  }
  const goodsType = String(payload.goodsType || 'digital-goods').trim();
  if (!['digital-goods', 'physical-goods'].includes(goodsType)) {
    const error = new Error('Goods type must be digital-goods or physical-goods.');
    error.status = 400;
    throw error;
  }
  if (goodsType === 'physical-goods') {
    const error = new Error('Inbox payment requests currently support digital-goods only.');
    error.status = 400;
    throw error;
  }
  return {
    configurationName,
    providerType,
    amountValue: unitAmountValue,
    quantity,
    taxValue,
    subtotalValue,
    totalValue,
    currency,
    itemName,
    bodyText,
    referenceId,
    goodsType,
    countryOfOrigin: String(payload.countryOfOrigin || 'India').trim().slice(0, 60) || 'India',
    importerName: String(payload.importerName || 'Merchant').trim().slice(0, 60) || 'Merchant',
    importerAddress: normalizeImporterAddress(payload.importerAddress)
  };
}

function normalizeImporterAddress(raw) {
  const source = (raw && typeof raw === 'object' && !Array.isArray(raw))
    ? raw
    : {};
  const addressLine1 = String(source.address_line1 || source.addressLine1 || 'India')
    .trim()
    .slice(0, 100) || 'India';
  const addressLine2 = String(source.address_line2 || source.addressLine2 || '')
    .trim()
    .slice(0, 100);
  const city = String(source.city || 'India').trim().slice(0, 100) || 'India';
  const zoneCode = String(source.zone_code || source.zoneCode || 'DL')
    .trim()
    .toUpperCase()
    .slice(0, 2) || 'DL';
  const postalCode = String(source.postal_code || source.postalCode || '110001')
    .trim()
    .replace(/\D/g, '')
    .slice(0, 6) || '110001';
  const countryCode = String(source.country_code || source.countryCode || 'IN')
    .trim()
    .toUpperCase()
    .slice(0, 2) || 'IN';
  const address = {
    address_line1: addressLine1,
    city,
    zone_code: zoneCode,
    postal_code: postalCode.padStart(6, '0').slice(0, 6),
    country_code: countryCode
  };
  if (addressLine2) address.address_line2 = addressLine2;
  return address;
}

export function buildWhatsAppPaymentInteractive(request) {
  const unitAmount = { value: request.amountValue, offset: AMOUNT_OFFSET };
  const subtotal = { value: request.subtotalValue ?? (request.amountValue * (request.quantity || 1)), offset: AMOUNT_OFFSET };
  const tax = { value: request.taxValue || 0, offset: AMOUNT_OFFSET };
  const total = { value: request.totalValue ?? (subtotal.value + tax.value), offset: AMOUNT_OFFSET };
  const parameters = {
    reference_id: request.referenceId,
    type: request.goodsType,
    currency: request.currency || 'INR',
    total_amount: total,
    order: {
      status: 'pending',
      items: [{
        name: request.itemName,
        amount: unitAmount,
        quantity: request.quantity || 1,
        country_of_origin: request.countryOfOrigin,
        importer_name: request.importerName,
        // Graph API expects the correctly spelled importer_address key.
        importer_address: request.importerAddress
      }],
      subtotal,
      tax
    }
  };
  if (request.providerType === UPI_VPA_TYPE) {
    // Older UPI VPA payment-configuration flow (WhatsApp Manager → VPA).
    parameters.payment_type = 'upi';
    parameters.payment_configuration = request.configurationName;
  } else {
    parameters.payment_settings = [{
      type: 'payment_gateway',
      payment_gateway: {
        type: request.providerType,
        configuration_name: request.configurationName
      }
    }];
  }
  return {
    type: 'order_details',
    body: { text: request.bodyText },
    action: {
      name: 'review_and_pay',
      parameters
    }
  };
}

export function buildWhatsAppPaymentMessagePayload(recipient, interactive, messageId = '') {
  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: String(recipient || ''),
    type: 'interactive',
    interactive,
    ...(messageId ? { biz_opaque_callback_data: String(messageId).slice(0, 512) } : {})
  };
}

export async function fetchWhatsAppPaymentConfigurations(env, channel, credentials, fetchImpl = fetch) {
  const wabaId = String(channel?.config?.wabaId || '').trim();
  const token = String(credentials?.accessToken || '').trim();
  if (!wabaId || !token) {
    const error = new Error('WhatsApp Business Account credentials are not configured.');
    error.status = 409;
    throw error;
  }
  const version = String(channel?.config?.apiVersion || env?.META_GRAPH_API_VERSION || 'v26.0').trim() || 'v26.0';
  const endpoint = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(wabaId)}/payment_configurations`;
  const response = await fetchImpl(endpoint, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = String(
      payload?.error?.error_user_msg
      || payload?.error?.message
      || payload?.message
      || `HTTP ${response.status}`
    ).slice(0, 240);
    const error = new Error(`Meta could not list payment configurations: ${details}`);
    error.status = response.status >= 500 ? 502 : 422;
    throw error;
  }
  return normalizePaymentConfigurations(payload);
}

/**
 * Meta Payments (PG deep integration) lookup:
 * GET /{PHONE_NUMBER_ID}/payments/{PAYMENT_CONFIGURATION}/{REFERENCE_ID}
 * status is pending | captured.
 */
export async function lookupWhatsAppPaymentStatus(
  env,
  channel,
  credentials,
  { configurationName, referenceId } = {},
  fetchImpl = fetch
) {
  const token = String(credentials?.accessToken || '').trim();
  const phoneNumberId = String(channel?.config?.phoneNumberId || '').trim();
  const configuration = String(configurationName || '').trim().slice(0, MAX_CONFIG_NAME);
  const reference = String(referenceId || '').trim().slice(0, MAX_REFERENCE_ID);
  if (!token || !phoneNumberId || !configuration || !reference) return null;
  const version = String(channel?.config?.apiVersion || env?.META_GRAPH_API_VERSION || 'v26.0').trim() || 'v26.0';
  const endpoint = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/payments/${encodeURIComponent(configuration)}/${encodeURIComponent(reference)}`;
  // Keep lookups short so a slow Graph response cannot hang Workers background work.
  const signal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(2500)
    : undefined;
  const response = await fetchImpl(endpoint, {
    headers: { Authorization: `Bearer ${token}` },
    ...(signal ? { signal } : {})
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) return null;
  const status = String(payload?.status || '').trim().toLowerCase();
  if (status !== 'pending' && status !== 'captured') return null;
  return {
    referenceId: String(payload?.reference_id || reference).trim().slice(0, MAX_REFERENCE_ID) || reference,
    status,
    ...extractMetaPaymentDetails(payload)
  };
}
