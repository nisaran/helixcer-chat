/**
 * Amazon Buyer-Seller Messaging mailboxes.
 * Each Helixcer Amazon channel uses {channelId}@{AMAZON_SELLER_EMAIL_DOMAIN}.
 */

const DEFAULT_AMAZON_SELLER_EMAIL_DOMAIN = 'chat.amazon.helixcer.com';

export function amazonSellerEmailDomain(env = {}) {
  const domain = String(env.AMAZON_SELLER_EMAIL_DOMAIN || DEFAULT_AMAZON_SELLER_EMAIL_DOMAIN)
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\.+$/, '');
  if (!domain || !domain.includes('.')) {
    throw new Error('AMAZON_SELLER_EMAIL_DOMAIN must be a hostname like chat.amazon.helixcer.com');
  }
  return domain;
}

export function amazonSellerMailbox(env, channelId) {
  const id = String(channelId || '').trim();
  if (!id) throw new Error('channelId is required for the Amazon seller mailbox.');
  if (!/^[A-Za-z0-9._+-]+$/.test(id)) {
    throw new Error('channelId has invalid characters for an email local-part.');
  }
  return `${id}@${amazonSellerEmailDomain(env)}`;
}

/** Parse `{channelId}@{AMAZON_SELLER_EMAIL_DOMAIN}` from an envelope recipient. */
export function parseAmazonSellerRecipient(to, env = {}) {
  const raw = String(to || '').trim().toLowerCase();
  const match = raw.match(/^([^@\s]+)@([^@\s]+)$/);
  if (!match) return null;
  const local = match[1];
  const domain = match[2].replace(/\.+$/, '');
  if (domain !== amazonSellerEmailDomain(env)) return null;
  if (!/^[A-Za-z0-9._+-]+$/.test(local)) return null;
  return { channelId: local, domain, address: `${local}@${domain}` };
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

export function amazonInboundEventFromEmail({ from, to, subject, text, messageId, date }) {
  const sender = extractEmailLocalPart(from) || String(from || '').trim().toLowerCase();
  const body = String(text || '').trim();
  const subjectText = String(subject || '').trim();
  const preview = body || subjectText || '(empty Amazon message)';
  return {
    channelProfileId: sender.slice(0, 254),
    displayName: sender.split('@')[0] || sender,
    text: [subjectText && `Subject: ${subjectText}`, body].filter(Boolean).join('\n\n').slice(0, 20000),
    preview: preview.slice(0, 500),
    messageType: 'text',
    providerMessageId: String(messageId || '').trim() || undefined,
    dedupeKey: String(messageId || `${to}:${from}:${subject}:${date || ''}`).slice(0, 500),
    timestamp: date || undefined
  };
}
