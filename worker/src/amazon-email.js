/**
 * Amazon India Seller Buyer-Seller Messaging mailboxes.
 * Each Helixcer amazon_in_seller channel uses {channelId}@{mailbox domain}.
 * - AMAZON_IN_SELLER_OUTGOING_DOMAIN (required, replaces
 *   AMAZON_IN_SELLER_EMAIL_DOMAIN): Helixcer's own domain — the From address
 *   for replies and the mailbox domain Amazon sends notifications to
 *   ({channelId}@domain), e.g. helixcer.win. There is no hardcoded default.
 * - AMAZON_IN_SELLER_INCOMING_DOMAIN: comma-separated sender domains;
 *   inbound mail is only accepted when a sender domain matches, e.g.
 *   "marketplace.amazon.in" (Amazon's buyer relay domain). Add extra
 *   domains (e.g. for temporary testing) as "marketplace.amazon.in,helixcer.com".
 */

const DEFAULT_AMAZON_IN_SELLER_INCOMING_DOMAIN = 'marketplace.amazon.in';

export function amazonInSellerIncomingDomains(env = {}) {
  const raw = String(
    env.AMAZON_IN_SELLER_INCOMING_DOMAIN || DEFAULT_AMAZON_IN_SELLER_INCOMING_DOMAIN
  );
  const domains = raw
    .split(',')
    .map((part) => part.trim().toLowerCase().replace(/^@+/, '').replace(/\.+$/, ''))
    .filter(Boolean);
  if (!domains.length || domains.some((domain) => !domain.includes('.'))) {
    throw new Error('AMAZON_IN_SELLER_INCOMING_DOMAIN must be a comma-separated hostname list like marketplace.amazon.in');
  }
  return [...new Set(domains)];
}

/** @deprecated Prefer amazonInSellerIncomingDomains */
export function amazonInSellerIncomingDomain(env = {}) {
  return amazonInSellerIncomingDomains(env)[0];
}

/**
 * Helixcer's mailbox/From domain ({channelId}@domain). Read only from
 * AMAZON_IN_SELLER_OUTGOING_DOMAIN — no hardcoded fallback.
 */
export function amazonInSellerOutgoingDomain(env = {}) {
  const raw = String(env.AMAZON_IN_SELLER_OUTGOING_DOMAIN || '').trim();
  if (!raw) throw new Error('AMAZON_IN_SELLER_OUTGOING_DOMAIN is required and must be a hostname like helixcer.win');
  const domain = raw.toLowerCase().replace(/^@+/, '').replace(/\.+$/, '');
  if (!domain || !domain.includes('.')) {
    throw new Error('AMAZON_IN_SELLER_OUTGOING_DOMAIN must be a hostname like helixcer.win');
  }
  return domain;
}

/** @deprecated Prefer amazonInSellerOutgoingDomain */
export function amazonInSellerEmailDomain(env = {}) {
  return amazonInSellerOutgoingDomain(env);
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
    .replace(/<hr\b[^>]*>/gi, '\n')
    .replace(/<\/(p|div|tr|td|th|li|h[1-6]|table|section|article|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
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
  const headers = parseMaybeJson(data.headers || data.Headers) || data.headers || data.Headers;
  const headerFrom = pick(data, ['from', 'From']) || headerValue(headers, 'From');
  const replyTo = pick(data, ['reply-to', 'ReplyTo', 'Reply-To']) || headerValue(headers, 'Reply-To');
  const envelopeFrom = pick(data, ['sender', 'Sender', 'envelope_from']);
  const subject = decodeRfc2047(pick(data, ['subject', 'Subject']));
  const resolvedSender = resolveAmazonSender({ headerFrom, replyTo, envelopeFrom, subject });
  const from = resolvedSender.rawFrom;

  const plainText = pick(data, [
    'text', 'TextBody', 'body-plain', 'body_plain', 'bodyPlain', 'body', 'Body', 'plain', 'stripped-text'
  ]);
  const html = pick(data, ['html', 'HtmlBody', 'body-html', 'body_html', 'bodyHtml']);
  const candidates = [];
  if (plainText) candidates.push({ kind: 'plain', raw: plainText });
  if (html) candidates.push({ kind: 'html', raw: stripHtmlToText(html) });
  const text = pickBestAmazonTextCandidate(candidates);

  // Extract order/ASIN from the raw (pre-clean) text for the inbox header.
  const metadata = extractAmazonEmailMetadata(
    [subject, plainText || '', html ? stripHtmlToText(html) : ''].join('\n')
  );

  let messageId = pick(data, ['messageId', 'MessageID', 'Message-Id', 'message-id', 'MessageId', 'id']);
  let date = pick(data, ['date', 'Date', 'timestamp']);
  if (!messageId) messageId = headerValue(headers, 'Message-ID');
  if (!date) date = headerValue(headers, 'Date');

  return { to, from, headerFrom, replyTo: replyTo || '', envelopeFrom: envelopeFrom || '', subject, text, messageId, date, provider, orderId: metadata.orderId, asin: metadata.asin };
}

export function decodeRfc2047(value) {
  const raw = String(value || '');
  if (!raw.includes('=?')) return raw;
  // Remove linear whitespace between adjacent RFC 2047 encoded-words.
  const collapsed = raw.replace(/\?=\s+=\?/g, '?==?');
  return collapsed.replace(/=\?([^?]+)\?([bBqQ])\?([^?]*)\?=/g, (match, charset, enc, text) => {
    try {
      const encoding = enc.toUpperCase();
      let bytes;
      if (encoding === 'B') {
        const binary = atob(text.replace(/\s+/g, ''));
        bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      } else {
        const qp = text.replace(/_/g, ' ');
        bytes = decodeQuotedPrintableToBytes(qp);
      }
      return new TextDecoder(charset.toLowerCase()).decode(bytes);
    } catch {
      return match;
    }
  });
}

export function extractMimeHeader(rawMime, headerName) {
  const raw = String(rawMime || '');
  if (!raw || !headerName) return '';
  const headerEnd = raw.search(/\r?\n\r?\n/);
  const headerBlock = headerEnd === -1 ? raw : raw.slice(0, headerEnd);
  const unfolded = headerBlock.replace(/\r?\n[ \t]+/g, ' ');
  const target = String(headerName).toLowerCase();
  for (const line of unfolded.split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    if (line.slice(0, colon).trim().toLowerCase() === target) {
      return decodeRfc2047(line.slice(colon + 1).trim());
    }
  }
  return '';
}

export function extractEmailLocalPart(address) {
  const raw = String(address || '').trim();
  if (!raw) return '';
  const angleMatch = raw.match(/<([^>\s]+@[^>\s]+)>/);
  if (angleMatch) return angleMatch[1].trim().toLowerCase();
  const bareMatch = raw.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (bareMatch) return bareMatch[0].trim().toLowerCase();
  const value = raw.toLowerCase();
  return value.includes('@') ? value : '';
}

export function extractEmailDisplayName(address) {
  const raw = decodeRfc2047(String(address || '').trim());
  const match = raw.match(/^(.*)<([^>]+)>\s*$/);
  if (!match) return '';
  const name = match[1].trim().replace(/^"+|"+$/g, '').trim();
  return name && !name.includes('@') ? name : '';
}

export function isAmazonBounceAddress(address) {
  const email = extractEmailLocalPart(address);
  if (!email) return false;
  const domain = email.split('@')[1] || '';
  return /(^|\.)amazonses\.com$/i.test(domain)
    || /^bounces?\./i.test(domain)
    || /^010[0-9a-f]{13}-[0-9a-f-]{20,}-000000@/i.test(email);
}

function extractCustomerNameFromSubject(subject) {
  const decoded = decodeRfc2047(String(subject || '').trim());
  if (!decoded) return '';
  const match = decoded.match(/from\s+Amazon\s+customer\s+(.+?)\s*$/i);
  return match?.[1]?.trim() || '';
}

export function extractAmazonSellerRecipientName(subject) {
  const decoded = decodeRfc2047(String(subject || '').trim());
  const match = decoded.match(/^Your email to\s+(.+?)\s*$/i);
  return match?.[1]?.trim() || '';
}

function amazonDomainOf(address) {
  const email = extractEmailLocalPart(address);
  if (!email || !email.includes('@')) return '';
  return (email.split('@')[1] || '').toLowerCase();
}

export function isAmazonNoReplySystemAddress(address) {
  const email = extractEmailLocalPart(address);
  if (!email) return false;
  const domain = amazonDomainOf(email);
  if (!/(^|\.)amazon\.(com|in)$/i.test(domain)) return false;
  if (/marketplace\.amazon\.in$/i.test(domain)) return false;
  const local = (email.split('@')[0] || '').toLowerCase();
  return /(?:^|[-_.])?(?:do[-_.]?not[-_.]?reply|no[-_.]?reply|noreply|notification)(?:[-_.]|$)/.test(local)
    || local === 'donotreply';
}

/**
 * When a seller replies from Seller Central, Amazon emails the seller's own
 * channel mailbox a copy of that sent message:
 *   From: "Amazon.in" <donotreply@amazon.com>
 *   Subject: Your email to NISAR
 * That copy is the seller's own outbound message, not a new buyer message,
 * and must never create a "donotreply@amazon.com" contact/chat.
 */
export function classifyAmazonSellerEcho({ headerFrom = '', replyTo = '', envelopeFrom = '', subject = '' } = {}) {
  const decodedSubject = decodeRfc2047(String(subject || '').trim());
  const buyerDisplayName = extractAmazonSellerRecipientName(decodedSubject);
  const fromTexts = [headerFrom, replyTo, envelopeFrom];
  const hasSystemSender = fromTexts.some((value) => isAmazonNoReplySystemAddress(value));
  if (buyerDisplayName && hasSystemSender) {
    return { isSellerEcho: true, isSystemNotification: false, buyerDisplayName };
  }
  if (hasSystemSender) {
    return { isSellerEcho: false, isSystemNotification: true, buyerDisplayName: '' };
  }
  return { isSellerEcho: false, isSystemNotification: false, buyerDisplayName: '' };
}

function hostMatchesDomain(host, domain) {
  const h = String(host || '').trim().toLowerCase().replace(/\.+$/, '');
  const d = String(domain || '').trim().toLowerCase().replace(/\.+$/, '');
  if (!h || !d) return false;
  return h === d || h.endsWith(`.${d}`);
}

/**
 * Inbound sender allow-list: only accept Amazon mail whose sender domain is in
 * AMAZON_IN_SELLER_INCOMING_DOMAIN (default marketplace.amazon.in; the var
 * accepts a comma-separated list). Accepts when the MIME From:, Reply-To:, or
 * the SMTP envelope MAIL FROM matches — Amazon delivers via an SES bounce
 * envelope (amazonses.com) while the buyer's relay address lives in the MIME
 * From: @marketplace.amazon.in. Seller Central echoes (donotreply@amazon.com)
 * are classified separately and must be checked before this filter.
 */
export function isAmazonIncomingSenderAllowed({ headerFrom = '', replyTo = '', envelopeFrom = '' } = {}, env = {}) {
  const allowedDomains = amazonInSellerIncomingDomains(env);
  const candidates = [headerFrom, replyTo, envelopeFrom];
  return candidates.some((value) => allowedDomains.some((domain) => hostMatchesDomain(amazonDomainOf(value), domain)));
}

/**
 * Resolve the true Amazon buyer address and display name.
 * Cloudflare Email Workers exposes the SMTP MAIL FROM bounce address on
 * `message.from` (a unique SES UUID per email like `010201...@eu-west-1.amazonses.com`),
 * while the buyer's stable marketplace address and name live in the MIME `From:` header.
 */
export function resolveAmazonSender({
  headerFrom = '',
  replyTo = '',
  envelopeFrom = '',
  subject = ''
} = {}) {
  const decodedHeaderFrom = decodeRfc2047(String(headerFrom || '').trim());
  const decodedReplyTo = decodeRfc2047(String(replyTo || '').trim());
  const decodedEnvelope = String(envelopeFrom || '').trim();

  const headerAddr = extractEmailLocalPart(decodedHeaderFrom);
  const replyToAddr = extractEmailLocalPart(decodedReplyTo);
  const envelopeAddr = extractEmailLocalPart(decodedEnvelope);

  let address = '';
  if (headerAddr && !isAmazonBounceAddress(headerAddr)) address = headerAddr;
  else if (replyToAddr && !isAmazonBounceAddress(replyToAddr)) address = replyToAddr;
  else address = headerAddr || replyToAddr || envelopeAddr;

  const displayName = extractEmailDisplayName(decodedHeaderFrom)
    || extractEmailDisplayName(decodedReplyTo)
    || extractCustomerNameFromSubject(subject)
    || (address ? address.split('@')[0] : '')
    || 'Amazon buyer';

  const rawFrom = address
    ? (displayName && displayName !== address.split('@')[0] ? `${displayName} <${address}>` : address)
    : (decodedHeaderFrom || decodedReplyTo || decodedEnvelope);

  return { address, displayName, rawFrom };
}

function hasSubstantiveAmazonBody(cleanedText) {
  const stripped = String(cleanedText || '')
    .replace(/You have received a message\.?/gi, '')
    .replace(/ASIN:\s*[A-Z0-9]{10}/gi, '')
    .replace(/Order\s*(?:ID|#):\s*[0-9-]+/gi, '')
    .replace(/\bMessage:\s*/gi, '')
    .replace(/[-_=|\s]+/g, '')
    .trim();
  return stripped.length > 0;
}

export function extractAmazonEmailMetadata(value) {
  const text = String(value || '');
  const orderId = text.match(/Order\s*(?:ID|#):\s*([0-9]{3}-[0-9]{7}-[0-9]{7})/i);
  let asinMatch = text.match(/ASIN:\s*([A-Z0-9]{10})/i);
  if (!asinMatch) {
    // HTML table form: "1 B0HFPRJ5NB Helixcer Capricorn ..." or "| B0HFPRJ5NB |".
    asinMatch = text.match(/(?:^|\n)\s*#?\s*\d+\s+([A-Z0-9]{10})\b/)
      || text.match(/\|\s*([A-Z0-9]{10})\s*\|/);
  }
  return {
    orderId: orderId ? orderId[1] : '',
    asin: asinMatch ? asinMatch[1].toUpperCase() : ''
  };
}

/**
 * Compose the inbox message text for Amazon India Seller mail:
 *
 *   Order ID: 402-8130053-5423518
 *   ASIN: B0HFPRJ5NB
 *
 *   <buyer message>
 *
 * The Order ID / ASIN lines are omitted when the mail carries none.
 */
export function composeAmazonInboxText(body, { orderId = '', asin = '' } = {}) {
  const text = String(body || '').trim();
  const headerLines = [];
  if (orderId) headerLines.push(`Order ID: ${orderId}`);
  if (asin) headerLines.push(`ASIN: ${asin}`);
  if (!headerLines.length) return text;
  return text ? `${headerLines.join('\n')}\n\n${text}` : headerLines.join('\n');
}

const AMAZON_FOOTER_START_PATTERN = /(?:Was this review helpful\?|View Message|Resolve case|Report suspicious|This service is provided solely for communication with buyers|Please be aware that Amazon will never ask you|For your information:\s*To help (?:to )?protect|Copyright \d{4}\s+Amazon|Reply to this message|Respond on Seller Central|SPC-[A-Z0-9-]+)/i;

export function cleanAmazonEmailText(value) {
  const text = String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!text) return '';

  // Match Amazon's standard plain-text delimiters:
  // "------------- Message: -------------" or "------------- Begin message -------------"
  // through "------------- End message -------------".
  const delimitedMatch = text.match(
    /-{3,}\s*(?:Begin\s+message|Message\s*:?)\s*-{3,}\s*([\s\S]*?)\s*-{3,}\s*End\s+message\s*-{3,}/i
  );
  if (delimitedMatch && delimitedMatch[1].trim()) {
    return delimitedMatch[1].trim().replace(/\n{3,}/g, '\n\n').slice(0, 20000);
  }

  // Fallback when opening dashed header exists without a matching End message line.
  const openDelimitedMatch = text.match(
    /-{3,}\s*(?:Begin\s+message|Message\s*:?)\s*-{3,}\s*([\s\S]*?)(?=\s*(?:\n|\|)\s*(?:Was this review helpful\?|View Message|Resolve case|Report suspicious|This service is provided|For your information|Copyright \d{4}\s+Amazon|Reply to this message|Respond on Seller Central|SPC-[A-Z0-9-]+)|$)/i
  );
  if (openDelimitedMatch && openDelimitedMatch[1].trim()) {
    return openDelimitedMatch[1].trim().replace(/\n{3,}/g, '\n\n').slice(0, 20000);
  }

  const messageMatch = text.match(
    /(?:^|\n)\s*Message:\s*([\s\S]*?)(?=\s*(?:\n|\|)\s*(?:-{3,}\s*End\s+message\s*-{3,}|View Message|Resolve case|Report suspicious|This service is provided|Was this review helpful\?|For your information|Copyright \d{4}\s+Amazon|Reply to this message|Respond on Seller Central|SPC-[A-Z0-9-]+)|$)/i
  );
  if (messageMatch && messageMatch[1].trim()) {
    const buyerMessage = messageMatch[1]
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .filter((line) => line && !/^-{3,}\s*End\s+message\s*-{3,}$/i.test(line))
      .join('\n');
    if (buyerMessage) {
      return buyerMessage.slice(0, 20000);
    }
  }

  const kept = [];
  for (const rawLine of text.split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (AMAZON_FOOTER_START_PATTERN.test(trimmed)) break;
    if (/^[-_=]{3,}$/.test(trimmed)) continue;
    if (/^-{3,}\s*(?:Begin\s+message|Message\s*:?|End\s+message)\s*-{3,}$/i.test(trimmed)) continue;
    if (/^You have received a message\.?$/i.test(trimmed)) continue;
    if (/^amazon$/i.test(trimmed)) continue;
    if (/^\[image:[^\]]*\]\s*$/i.test(trimmed)) continue;
    if (/^<?https?:\/\/\S+>?$/i.test(trimmed)) continue;
    if (/^ASIN:\s*[A-Z0-9]{10}$/i.test(trimmed)) continue;
    if (/^Order\s*(?:ID|#):\s*[0-9-]+\s*:?$/i.test(trimmed)) continue;
    if (/^#\s*ASIN\s+Product\s+Name$/i.test(trimmed)) continue;
    if (/^#?\s*\d+\s+[A-Z0-9]{10}\s+\S/.test(trimmed)) continue;
    if (/\*\s*Message:?\s*\*$/.test(trimmed)) continue;
    if (/^\*?\s*Message:?\s*\*?$/i.test(trimmed)) continue;
    if (/^https?:\/\/sellercentral\.amazon\.[a-z.]+\/\S*$/i.test(trimmed)) continue;
    if (/^Unsubscribe$/i.test(trimmed)) continue;
    kept.push(trimmed);
  }
  return kept.join('\n').trim().slice(0, 20000);
}

function decodeQuotedPrintableToBytes(input) {
  const cleaned = String(input || '').replace(/=\r?\n/g, '');
  const bytes = [];
  for (let i = 0; i < cleaned.length; i += 1) {
    if (cleaned[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(cleaned.slice(i + 1, i + 3))) {
      bytes.push(Number.parseInt(cleaned.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(cleaned.charCodeAt(i) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

function decodePartBody(body, encoding, charset = 'utf-8') {
  const enc = String(encoding || '').toLowerCase();
  const decodeBytes = (bytes) => {
    try {
      return new TextDecoder(charset || 'utf-8').decode(bytes);
    } catch {
      return new TextDecoder('utf-8').decode(bytes);
    }
  };
  if (enc === 'base64') {
    try {
      const cleaned = String(body || '').replace(/\s+/g, '');
      const binary = atob(cleaned);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return decodeBytes(bytes);
    } catch {
      return String(body || '');
    }
  }
  if (enc === 'quoted-printable') {
    try {
      return decodeBytes(decodeQuotedPrintableToBytes(body));
    } catch {
      return String(body || '');
    }
  }
  return String(body || '');
}

function parseContentTypeHeader(headerBlock) {
  const unfolded = String(headerBlock || '').replace(/\r?\n[ \t]+/g, ' ');
  const ctLineMatch = unfolded.match(/^Content-Type:\s*(.+)$/im);
  const ctValue = ctLineMatch?.[1]?.trim() || 'text/plain';
  const type = ctValue.split(';')[0].trim().toLowerCase() || 'text/plain';
  const boundaryMatch = ctValue.match(/boundary=(?:"([^"]+)"|([^\s;]+))/i);
  const boundary = boundaryMatch ? (boundaryMatch[1] || boundaryMatch[2] || '').trim() : '';
  const charsetMatch = ctValue.match(/charset=(?:"([^"]+)"|([^\s;]+))/i);
  const charset = charsetMatch ? (charsetMatch[1] || charsetMatch[2] || '').trim().toLowerCase() : 'utf-8';
  const encMatch = unfolded.match(/^Content-Transfer-Encoding:\s*([^\s;]+)/im);
  const encoding = String(encMatch?.[1] || '').trim().toLowerCase();
  return { type, boundary, charset, encoding };
}

function collectMimeTextParts(raw, depth = 0) {
  if (!raw || depth > 8) return [];
  const text = String(raw);
  const headerEnd = text.search(/\r?\n\r?\n/);
  if (headerEnd === -1) {
    return [{ kind: 'plain', raw: text.trim() }];
  }
  const headerBlock = text.slice(0, headerEnd);
  const body = text.slice(headerEnd).replace(/^\r?\n\r?\n/, '');
  const { type, boundary, charset, encoding } = parseContentTypeHeader(headerBlock);

  if (type.startsWith('multipart/') && boundary) {
    const delimiter = `--${boundary}`;
    const segments = body.split(delimiter);
    const collected = [];
    // Skip preamble (index 0) and epilogue (starts with '--').
    for (let i = 1; i < segments.length; i += 1) {
      const seg = segments[i];
      if (seg.startsWith('--')) break;
      const trimmed = seg.replace(/^\r?\n/, '').replace(/\r?\n$/, '');
      if (!trimmed) continue;
      collected.push(...collectMimeTextParts(trimmed, depth + 1));
    }
    return collected;
  }

  if (type === 'text/plain' || type === 'text/html') {
    const decoded = decodePartBody(body, encoding, charset).trim();
    if (!decoded) return [];
    return [{ kind: type === 'text/html' ? 'html' : 'plain', raw: type === 'text/html' ? stripHtmlToText(decoded) : decoded }];
  }

  return [];
}

function pickBestAmazonTextCandidate(candidates) {
  if (!candidates.length) return '';
  const scored = candidates
    .map((candidate) => {
      const cleaned = cleanAmazonEmailText(candidate.raw);
      return {
        kind: candidate.kind,
        cleaned,
        substantive: hasSubstantiveAmazonBody(cleaned)
      };
    })
    .filter((item) => item.cleaned.length > 0);
  if (!scored.length) return '';

  const substantive = scored.filter((item) => item.substantive);
  if (substantive.length) {
    // Prefer plain text when it carries the full buyer body; otherwise pick richest substantive candidate.
    const plain = substantive.find((item) => item.kind === 'plain');
    if (plain) return plain.cleaned.slice(0, 20000);
    return substantive.sort((a, b) => b.cleaned.length - a.cleaned.length)[0].cleaned.slice(0, 20000);
  }
  return scored.sort((a, b) => b.cleaned.length - a.cleaned.length)[0].cleaned.slice(0, 20000);
}

/** Recursive MIME text extraction (supports nested multipart/mixed -> multipart/alternative). */
export function extractPlainTextFromMime(rawMime) {
  const raw = String(rawMime || '');
  if (!raw) return '';
  const parts = collectMimeTextParts(raw, 0);
  if (parts.length) return pickBestAmazonTextCandidate(parts);

  const headerEnd = raw.search(/\r?\n\r?\n/);
  const bodyAfterHeaders = headerEnd === -1 ? raw : raw.slice(headerEnd).replace(/^\r?\n\r?\n/, '');
  return cleanAmazonEmailText(stripHtmlToText(bodyAfterHeaders)).slice(0, 20000);
}

export function amazonInboundEventFromEmail({
  from = '',
  headerFrom = '',
  replyTo = '',
  to = '',
  subject = '',
  text = '',
  messageId = '',
  date = '',
  orderId = '',
  asin = ''
} = {}) {
  const sender = resolveAmazonSender({
    headerFrom: headerFrom || from,
    replyTo,
    envelopeFrom: from,
    subject
  });
  const body = composeAmazonInboxText(String(text || '').trim(), { orderId, asin });
  const preview = body.slice(0, 240) || decodeRfc2047(String(subject || '').trim()) || 'Amazon India Seller message';
  const timestamp = date ? new Date(date).toISOString() : new Date().toISOString();
  return {
    channelProfileId: sender.address,
    displayName: sender.displayName,
    preview,
    text: body || preview,
    messageType: 'text',
    providerMessageId: String(messageId || '').trim() || undefined,
    timestamp,
    to
  };
}
