/**
 * Transactional email helper for password-reset links.
 *
 * Preference order:
 * 1. Cloudflare Email Service binding (env.EMAIL) — no SMTP
 * 2. Resend (RESEND_API_KEY) — optional fallback for local/tests
 */

export async function sendTransactionalEmail(env, { to, subject, text, html }) {
  const fromRaw = String(env.EMAIL_FROM || 'Helixcer Chat <noreply@mail.helixcer.com>').trim();
  const fromAddress = parseEmailAddress(fromRaw);
  return sendChannelEmail(env, {
    from: fromAddress.email,
    fromName: fromAddress.name || '',
    to,
    subject,
    text,
    html
  });
}

function sanitizeHeaderValue(value) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim();
}

function plainTextToHtml(text) {
  const escaped = escapeHtml(String(text || '')).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return `<div style="font:14px/1.5 system-ui,-apple-system,sans-serif;white-space:pre-wrap">${escaped.replace(/\n/g, '<br>')}</div>`;
}

export async function sendChannelEmail(env, {
  from,
  fromName = '',
  to,
  replyTo = '',
  subject = '',
  text = '',
  html = '',
  headers = null
} = {}) {
  const recipient = String(to || '').trim();
  if (!recipient || !recipient.includes('@')) {
    throw new Error('A valid recipient email is required.');
  }
  const parsedFrom = parseEmailAddress(from);
  if (!parsedFrom.email || !parsedFrom.email.includes('@')) {
    throw new Error('A valid sender email is required.');
  }
  const senderName = sanitizeHeaderValue(fromName || parsedFrom.name || '');
  const senderAddress = senderName
    ? { email: parsedFrom.email, name: senderName }
    : { email: parsedFrom.email };
  const replyToAddress = parseEmailAddress(replyTo).email;
  const subjectText = sanitizeHeaderValue(subject);
  const textBody = String(text || '');
  const htmlBody = String(html || '') || plainTextToHtml(textBody);
  const cleanHeaders = {};
  if (headers && typeof headers === 'object') {
    for (const [key, val] of Object.entries(headers)) {
      const cleanKey = sanitizeHeaderValue(key);
      const cleanVal = sanitizeHeaderValue(val);
      if (cleanKey && cleanVal) cleanHeaders[cleanKey] = cleanVal;
    }
  }

  if (env.EMAIL && typeof env.EMAIL.send === 'function') {
    // Named From must be { email, name }; bare addresses stay plain strings.
    const fromField = senderAddress.name
      ? { email: senderAddress.email, name: senderAddress.name }
      : senderAddress.email;
    const payload = {
      from: fromField,
      to: recipient,
      subject: subjectText,
      text: textBody,
      html: htmlBody
    };
    if (replyToAddress && replyToAddress.includes('@')) payload.replyTo = replyToAddress;
    if (Object.keys(cleanHeaders).length) payload.headers = cleanHeaders;
    const result = await env.EMAIL.send(payload);
    return {
      provider: 'cloudflare_email',
      messageId: result?.messageId || null
    };
  }

  if (env.RESEND_API_KEY) {
    const body = {
      from: formatEmailAddress(senderAddress),
      to: [recipient],
      subject: subjectText,
      text: textBody,
      html: htmlBody
    };
    if (replyToAddress && replyToAddress.includes('@')) body.reply_to = replyToAddress;
    if (Object.keys(cleanHeaders).length) body.headers = cleanHeaders;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    const raw = await response.text().catch(() => '');
    if (!response.ok) {
      throw new Error(`Resend email failed (${response.status}): ${raw.slice(0, 300)}`);
    }
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch { parsed = null; }
    return { provider: 'resend', messageId: parsed?.id || null };
  }

  const error = new Error('Transactional email is not configured.');
  error.code = 'email_not_configured';
  throw error;
}

export function passwordResetEmailContent(resetUrl) {
  const subject = 'Reset your Helixcer Chat password';
  const text = [
    'Use this link to set or reset your Helixcer Chat password:',
    resetUrl,
    '',
    'This link expires in one hour. If you did not request it, you can ignore this email.'
  ].join('\n');
  const html = `<!doctype html><html><body style="font:16px/1.5 system-ui,sans-serif;color:#172321">
<p>Use this link to set or reset your Helixcer Chat password:</p>
<p><a href="${escapeHtml(resetUrl)}">${escapeHtml(resetUrl)}</a></p>
<p style="color:#596561">This link expires in one hour. If you did not request it, you can ignore this email.</p>
</body></html>`;
  return { subject, text, html };
}

/** @deprecated Kept for tests and MIME helpers; SMTP delivery was removed. */
export function buildMimeMessage({ from, to, subject, text, html }) {
  const boundary = `helixcer_${crypto.randomUUID().replace(/-/g, '')}`;
  const headers = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    'Content-Transfer-Encoding: 7bit'
  ];
  const parts = [
    `--${boundary}`,
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    normalizeNewlines(text || ''),
    `--${boundary}`,
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    normalizeNewlines(html || text || ''),
    `--${boundary}--`,
    ''
  ];
  return `${headers.join('\r\n')}\r\n\r\n${parts.join('\r\n')}`;
}

export function extractEmailAddress(value) {
  return parseEmailAddress(value).email;
}

export function parseEmailAddress(value) {
  const raw = String(value || '').trim();
  const match = raw.match(/^(.*)<([^>]+)>\s*$/);
  if (match) {
    const name = match[1].trim().replace(/^["']|["']$/g, '');
    const email = match[2].trim();
    if (name) return { email, name };
    return { email };
  }
  return { email: raw };
}

function formatEmailAddress(address) {
  if (!address?.email) return '';
  if (address.name) return `${address.name} <${address.email}>`;
  return address.email;
}

function encodeHeader(value) {
  const text = String(value || '').replace(/[\r\n]+/g, ' ').trim();
  if (/^[\x20-\x7E]*$/.test(text)) return text;
  return `=?UTF-8?B?${btoa(unescape(encodeURIComponent(text)))}?=`;
}

function normalizeNewlines(value) {
  return String(value || '').replace(/\r?\n/g, '\r\n');
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}
