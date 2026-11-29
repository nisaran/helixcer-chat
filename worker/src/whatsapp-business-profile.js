/**
 * WhatsApp Cloud API business profile helpers (phone-number scoped).
 * Docs: GET/POST /{PHONE_NUMBER_ID}/whatsapp_business_profile
 */

export const WHATSAPP_BUSINESS_VERTICALS = Object.freeze([
  { value: '', label: 'Not set' },
  { value: 'OTHER', label: 'Other' },
  { value: 'AUTO', label: 'Automotive' },
  { value: 'BEAUTY', label: 'Beauty, Spa and Salon' },
  { value: 'APPAREL', label: 'Clothing and Apparel' },
  { value: 'EDU', label: 'Education' },
  { value: 'ENTERTAIN', label: 'Entertainment' },
  { value: 'EVENT_PLAN', label: 'Event Planning and Service' },
  { value: 'FINANCE', label: 'Finance and Banking' },
  { value: 'GROCERY', label: 'Food and Grocery' },
  { value: 'GOVT', label: 'Public Service' },
  { value: 'HOTEL', label: 'Hotel and Lodging' },
  { value: 'HEALTH', label: 'Medical and Health' },
  { value: 'NONPROFIT', label: 'Non-profit' },
  { value: 'PROF_SERVICES', label: 'Professional Services' },
  { value: 'RETAIL', label: 'Shopping and Retail' },
  { value: 'TRAVEL', label: 'Travel and Transportation' },
  { value: 'RESTAURANT', label: 'Restaurant' },
  { value: 'ALCOHOL', label: 'Alcoholic Beverages' },
  { value: 'ONLINE_GAMBLING', label: 'Online Gambling & Gaming' },
  { value: 'PHYSICAL_GAMBLING', label: 'Non-Online Gambling & Gaming' },
  { value: 'OTC_DRUGS', label: 'Over-the-Counter Drugs' }
]);

const VERTICAL_VALUES = new Set(WHATSAPP_BUSINESS_VERTICALS.map((item) => item.value));

function asText(value) {
  return String(value ?? '').trim();
}

export function normalizeWhatsAppBusinessProfile(raw = {}) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const nested = source.business_profile && typeof source.business_profile === 'object'
    ? source.business_profile
    : source;
  const websites = Array.isArray(nested.websites)
    ? nested.websites.map((item) => asText(item)).filter(Boolean).slice(0, 2)
    : [];
  const vertical = asText(nested.vertical).toUpperCase();
  return {
    about: asText(nested.about).slice(0, 139),
    address: asText(nested.address).slice(0, 256),
    description: asText(nested.description).slice(0, 512),
    email: asText(nested.email).slice(0, 128),
    profilePictureUrl: asText(nested.profile_picture_url || nested.profilePictureUrl),
    websites,
    website: websites[0] || '',
    vertical: VERTICAL_VALUES.has(vertical) ? vertical : '',
    messagingProduct: asText(nested.messaging_product || nested.messagingProduct) || 'whatsapp'
  };
}

export function parseWhatsAppBusinessProfileResponse(payload) {
  const rows = Array.isArray(payload?.data) ? payload.data : [];
  const first = rows[0] || payload || {};
  return normalizeWhatsAppBusinessProfile(first);
}

function assertOptionalLength(value, label, maximum) {
  const text = asText(value);
  if (text.length > maximum) {
    const error = new Error(`${label} may be at most ${maximum} characters.`);
    error.status = 400;
    throw error;
  }
  return text;
}

function assertOptionalEmail(value) {
  const text = assertOptionalLength(value, 'Email', 128);
  if (!text) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
    const error = new Error('Enter a valid email address.');
    error.status = 400;
    throw error;
  }
  return text;
}

function assertOptionalWebsite(value) {
  const text = assertOptionalLength(value, 'Website', 256);
  if (!text) return '';
  if (!/^https?:\/\/.+/i.test(text)) {
    const error = new Error('Website must start with http:// or https://.');
    error.status = 400;
    throw error;
  }
  return text;
}

export function validateWhatsAppBusinessProfileUpdate(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const description = assertOptionalLength(source.description, 'Description', 512);
  const address = assertOptionalLength(source.address, 'Address', 256);
  const email = assertOptionalEmail(source.email);
  const website = assertOptionalWebsite(source.website || (Array.isArray(source.websites) ? source.websites[0] : ''));
  const verticalRaw = asText(source.vertical).toUpperCase();
  const vertical = VERTICAL_VALUES.has(verticalRaw) ? verticalRaw : '';
  if (asText(source.vertical) && !VERTICAL_VALUES.has(verticalRaw)) {
    const error = new Error('Choose a valid WhatsApp business category.');
    error.status = 400;
    throw error;
  }
  const profilePictureHandle = asText(source.profilePictureHandle || source.profile_picture_handle);
  return {
    description,
    address,
    email,
    website,
    websites: website ? [website] : [],
    vertical,
    profilePictureHandle
  };
}

export function buildWhatsAppBusinessProfileUpdatePayload(input = {}) {
  const validated = validateWhatsAppBusinessProfileUpdate(input);
  const body = { messaging_product: 'whatsapp' };
  // Meta updates only included fields. Omit empty text/email (Meta often rejects blanks).
  if (Object.prototype.hasOwnProperty.call(input, 'description') && validated.description) {
    body.description = validated.description;
  }
  if (Object.prototype.hasOwnProperty.call(input, 'address') && validated.address) {
    body.address = validated.address;
  }
  if (Object.prototype.hasOwnProperty.call(input, 'email') && validated.email) {
    body.email = validated.email;
  }
  if (Object.prototype.hasOwnProperty.call(input, 'website')
    || Object.prototype.hasOwnProperty.call(input, 'websites')) {
    if (validated.websites.length) body.websites = validated.websites;
  }
  if (Object.prototype.hasOwnProperty.call(input, 'vertical')) body.vertical = validated.vertical;
  if (validated.profilePictureHandle) body.profile_picture_handle = validated.profilePictureHandle;
  return body;
}

const PROFILE_FIELDS = [
  'about',
  'address',
  'description',
  'email',
  'profile_picture_url',
  'websites',
  'vertical'
].join(',');

function metaErrorMessage(payload, fallback) {
  return String(
    payload?.error?.error_user_msg
    || payload?.error?.message
    || payload?.message
    || fallback
  ).slice(0, 240);
}

export async function fetchWhatsAppBusinessProfile(env, channel, credentials, fetchImpl = fetch) {
  const phoneNumberId = String(channel?.config?.phoneNumberId || credentials?.phoneNumberId || '').trim();
  const token = String(credentials?.accessToken || '').trim();
  if (!phoneNumberId || !token) {
    const error = new Error('WhatsApp phone number credentials are not configured.');
    error.status = 409;
    throw error;
  }
  const version = String(channel?.config?.apiVersion || env?.META_GRAPH_API_VERSION || 'v26.0').trim() || 'v26.0';
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/whatsapp_business_profile`);
  endpoint.searchParams.set('fields', PROFILE_FIELDS);
  const response = await fetchImpl(endpoint.toString(), {
    headers: { Authorization: `Bearer ${token}` }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(`Meta could not load the WhatsApp business profile: ${metaErrorMessage(payload, `HTTP ${response.status}`)}`);
    error.status = response.status >= 500 ? 502 : 422;
    throw error;
  }
  return parseWhatsAppBusinessProfileResponse(payload);
}

export async function updateWhatsAppBusinessProfileOnMeta(env, channel, credentials, input, fetchImpl = fetch) {
  const phoneNumberId = String(channel?.config?.phoneNumberId || credentials?.phoneNumberId || '').trim();
  const token = String(credentials?.accessToken || '').trim();
  if (!phoneNumberId || !token) {
    const error = new Error('WhatsApp phone number credentials are not configured.');
    error.status = 409;
    throw error;
  }
  const body = buildWhatsAppBusinessProfileUpdatePayload(input);
  const writableKeys = Object.keys(body).filter((key) => key !== 'messaging_product');
  if (!writableKeys.length) {
    const error = new Error('Provide at least one profile field to update.');
    error.status = 400;
    throw error;
  }
  const version = String(channel?.config?.apiVersion || env?.META_GRAPH_API_VERSION || 'v26.0').trim() || 'v26.0';
  const endpoint = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/whatsapp_business_profile`;
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(`Meta could not update the WhatsApp business profile: ${metaErrorMessage(payload, `HTTP ${response.status}`)}`);
    error.status = response.status >= 500 ? 502 : 422;
    throw error;
  }
  return { ok: true, meta: payload };
}

export const WHATSAPP_PROFILE_PICTURE_LIMITS = Object.freeze({
  maxBytes: 5 * 1024 * 1024,
  mimeTypes: new Set(['image/jpeg', 'image/jpg', 'image/png'])
});
