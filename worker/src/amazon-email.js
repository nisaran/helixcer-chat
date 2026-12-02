/**
 * Amazon India Seller Buyer-Seller Messaging mailboxes.
 * Each Helixcer amazon_in_seller channel uses {channelId}@{AMAZON_IN_SELLER_EMAIL_DOMAIN}.
 */

const DEFAULT_AMAZON_IN_SELLER_EMAIL_DOMAIN = 'chat.amazon.helixcer.com';

export function amazonInSellerEmailDomain(env = {}) {
  const domain = String(
    env.AMAZON_IN_SELLER_EMAIL_DOMAIN
      || env.AMAZON_IN_EMAIL_DOMAIN
      || env.AMAZON_SELLER_EMAIL_DOMAIN
      || DEFAULT_AMAZON_IN_SELLER_EMAIL_DOMAIN
  )
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\.+$/, '');
  if (!domain || !domain.includes('.')) {
    throw new Error('AMAZON_IN_SELLER_EMAIL_DOMAIN must be a hostname like chat.amazon.helixcer.com');
  }
  return domain;
}

/** @deprecated Prefer amazonInSellerEmailDomain */
export function amazonInEmailDomain(env = {}) {
  return amazonInSellerEmailDomain(env);
}

/** @deprecated Prefer amazonInSellerEmailDomain */
export function amazonSellerEmailDomain(env = {}) {
  return amazonInSellerEmailDomain(env);
}

export function amazonInSellerMailbox(env, channelId) {
  const id = String(channelId || '').trim();
  if (!id) throw new Error('channelId is required for the Amazon India Seller mailbox.');
  if (!/^[A-Za-z0-9._+-]+$/.test(id)) {
    throw new Error('channelId has invalid characters for an email local-part.');
  }
  return `${id}@${amazonInSellerEmailDomain(env)}`;
}

/** @deprecated Prefer amazonInSellerMailbox */
export function amazonInMailbox(env, channelId) {
  return amazonInSellerMailbox(env, channelId);
}

/** @deprecated Prefer amazonInSellerMailbox */
export function amazonSellerMailbox(env, channelId) {
  return amazonInSellerMailbox(env, channelId);
}

/** Parse `{channelId}@{AMAZON_IN_SELLER_EMAIL_DOMAIN}` from an envelope recipient. */
export function parseAmazonInSellerRecipient(to, env = {}) {
  const raw = String(to || '').trim().toLowerCase();
  const match = raw.match(/^([^@\s]+)@([^@\s]+)$/);
  if (!match) return null;
  const local = match[1];
  const domain = match[2].replace(/\.+$/, '');
  if (domain !== amazonInSellerEmailDomain(env)) return null;
  if (!/^[A-Za-z0-9._+-]+$/.test(local)) return null;
  return { channelId: local, domain, address: `${local}@${domain}` };
}

/** @deprecated Prefer parseAmazonInSellerRecipient */
export function parseAmazonInRecipient(to, env = {}) {
  return parseAmazonInSellerRecipient(to, env);
}

/** @deprecated Prefer parseAmazonInSellerRecipient */
export function parseAmazonSellerRecipient(to, env = {}) {
  return parseAmazonInSellerRecipient(to, env);
}

/** Extract every bare email address from a header value (display names, lists). */
export function extractEmailAddresses(value) {
  const raw = String(value || '');
  if (!raw) return [];
  const matches = raw.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g);
  return matches ? [...new Set(matches.map((a) => a.trim().toLowerCase()))] : [];
}

/** Find a `{channelId}@domain` mailbox inside a To/recipient header (list or display name). */
export function findAmazonInSellerRecipient(toValue, env = {}) {
  const candidates = extractEmailAddresses(toValue);
  if (!candidates.length && toValue) candidates.push(String(toValue).trim().toLowerCase());
  for (const candidate of candidates) {
    const parsed = parseAmazonInSellerRecipient(candidate, env);
    if (parsed) return parsed;
  }
  return null;
}

export function amazonInboundSecret(env = {}) {
  return String(
    env.AMAZON_IN_SELLER_INBOUND_SECRET
    || env.AMAZON_IN_SELLER_WEBHOOK_SECRET
    || ''
  ).trim();
}

function timingSafeEqual(a, b) {
  const left = String(a || '');
  const right = String(b || '');
  if (!left || !right || left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

/**
 * Verify the shared secret for the HTTP email-parse webhook.
 * Accepts `X-Amazon-Inbound-Secret`, `Authorization: Bearer …`, or `?secret=`.
 */
export function verifyAmazonInboundSecret({ headers, url, env = {} } = {}) {
  const secret = amazonInboundSecret(env);
  if (!secret) return { configured: false, ok: false };
  const headerSecret = String(headers?.get?.('x-amazon-inbound-secret') || '').trim();
  const auth = String(headers?.get?.('authorization') || '').trim();
  const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  let querySecret = '';
  try {
    querySecret = String(new URL(url || 'http://localhost/').searchParams.get('secret') || '').trim();
  } catch {
    querySecret = '';
  }
  const ok = timingSafeEqual(headerSecret, secret)
    || timingSafeEqual(bearer, secret)
    || timingSafeEqual(querySecret, secret);
  return { configured: true, ok };
}

export function stripHtmlToText(html) {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function pick(obj, keys) {
  for (const key of keys) {
    const value = obj?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== '') return String(value).trim();
  }
  return '';
}

function parseMaybeJson(value) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
}

function headerValue(headers, name) {
  if (!headers) return '';
  if (Array.isArray(headers)) {
    const found = headers.find((h) => String(h?.Name || h?.name || '').toLowerCase() === name.toLowerCase());
    return String(found?.Value || found?.value || '').trim();
  }
  if (typeof headers === 'object') {
    for (const [key, val] of Object.entries(headers)) {
      if (key.toLowerCase() === name.toLowerCase()) return String(val || '').trim();
    }
  }
  return '';
}

/**
 * Normalize Mailgun / SendGrid / Postmark / generic JSON or form payloads
 * into `{ to, from, subject, text, messageId, date, provider }`.
 * Pure helper — no I/O, safe to unit-test.
 */
export function normalizeAmazonInboundEmail(input = {}) {
  const data = input && typeof input === 'object' ? input : {};
  const isPostmark = 'TextBody' in data || 'HtmlBody' in data || 'MessageID' in data
    || ('From' in data && 'To' in data && 'Subject' in data);
  const isMailgun = 'body-plain' in data || 'body_plain' in data || 'recipient' in data
    || ('sender' in data && 'subject' in data && !('envelope' in data));
  const provider = isPostmark ? 'postmark' : isMailgun ? 'mailgun' : 'sendgrid_or_generic';

  const to = pick(data, ['to', 'To', 'recipient', 'Recipient', 'envelope_to']);
  const from = pick(data, ['from', 'From', 'sender', 'Sender', 'envelope_from']);
  const subject = pick(data, ['subject', 'Subject']);
  let text = pick(data, [
    'text', 'TextBody', 'body-plain', 'body_plain', 'bodyPlain', 'body', 'Body', 'plain', 'stripped-text'
  ]);
  const html = pick(data, ['html', 'HtmlBody', 'body-html', 'body_html', 'bodyHtml']);
  if (!text && html) text = stripHtmlToText(html);

  const headers = parseMaybeJson(data.headers || data.Headers) || data.headers || data.Headers;
  let messageId = pick(data, ['messageId', 'MessageID', 'Message-Id', 'message-id', 'MessageId', 'id']);
  let date = pick(data, ['date', 'Date', 'timestamp']);
  if (!messageId) messageId = headerValue(headers, 'Message-ID');
  if (!date) date = headerValue(headers, 'Date');

  return { to, from, subject, text, messageId, date, provider };
}

export function extractEmailLocalPart(address) {
  const raw = String(address || '').trim();
  const match = raw.match(/^(.*)<([^>]+)>\s*$/);
  const value = (match ? match[2] : raw).trim().toLowerCase();
  return value.includes('@') ? value : '';
}

/** Lightweight MIME text extraction (no postal-mime dependency). */
export function extractPlainTextFromMime(rawMime) {
  const raw = String(rawMime || '');
  if (!raw) return '';
  const textPart = raw.match(
    /Content-Type:\s*text\/plain[^\n]*\n(?:Content-Transfer-Encoding:[^\n]*\n)?(?:Content-[^\n]*\n)*\s*\n([\s\S]*?)(?=\n--|\nContent-Type:|$)/i
  );
  if (textPart?.[1]) return decodeMimeBody(textPart[1].trim(), raw);
  const stripped = raw
    .replace(/^[\s\S]*?\r?\n\r?\n/, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return stripped.slice(0, 20000);
}

function decodeMimeBody(body, fullRaw) {
  const encodingMatch = fullRaw.match(/Content-Transfer-Encoding:\s*([^\s;]+)/i);
  const encoding = String(encodingMatch?.[1] || '').toLowerCase();
  if (encoding === 'base64') {
    try {
      const cleaned = body.replace(/\s+/g, '');
      return atob(cleaned);
    } catch {
      return body;
    }
  }
  if (encoding === 'quoted-printable') {
    return body
      .replace(/=\r?\n/g, '')
      .replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
  }
  return body;
}

export function amazonInboundEventFromEmail({
  from = '',
  to = '',
  subject = '',
  text = '',
  messageId = '',
  date = ''
} = {}) {
  const fromAddress = extractEmailLocalPart(from) || String(from || '').trim().toLowerCase();
  const body = String(text || '').trim();
  const preview = body.slice(0, 240) || String(subject || '').trim() || 'Amazon India Seller message';
  const timestamp = date ? new Date(date).toISOString() : new Date().toISOString();
  return {
    channelProfileId: fromAddress,
    displayName: fromAddress.split('@')[0] || 'Amazon buyer',
    preview,
    text: body || preview,
    messageType: 'text',
    providerMessageId: String(messageId || '').trim() || undefined,
    timestamp,
    to
  };
}
