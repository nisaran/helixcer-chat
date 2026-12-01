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
