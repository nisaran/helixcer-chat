/**
 * WhatsApp Message Opt-In / Opt-Out for campaigns and external API sends.
 */

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

export const WHATSAPP_OPT_IN = 'Opt-In';
export const WHATSAPP_OPT_OUT = 'Opt-Out';

const MAX_PHRASES = 20;
const MAX_PHRASE_LENGTH = 80;

function asBool(value, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (value === 1 || value === '1' || value === 'true') return true;
  if (value === 0 || value === '0' || value === 'false') return false;
  return Boolean(fallback);
}

function safeJsonParse(value, fallback) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function normalizeOptInPhrases(raw, { fallback = [] } = {}) {
  const source = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(/[\n,]+/)
      : fallback;
  const phrases = [];
  const seen = new Set();
  for (const item of source) {
    const phrase = String(item || '').trim().slice(0, MAX_PHRASE_LENGTH);
    if (!phrase) continue;
    const key = phrase.toLocaleLowerCase('en-US');
    if (seen.has(key)) continue;
    seen.add(key);
    phrases.push(phrase);
    if (phrases.length >= MAX_PHRASES) break;
  }
  return phrases;
}

export function normalizeWhatsAppOptInStatus(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const key = text.toLocaleLowerCase('en-US').replace(/\s+/g, '-').replace(/_/g, '-');
  if (key === 'opt-in' || key === 'optin' || key === 'in') return WHATSAPP_OPT_IN;
  if (key === 'opt-out' || key === 'optout' || key === 'out') return WHATSAPP_OPT_OUT;
  if (text === WHATSAPP_OPT_IN || text === WHATSAPP_OPT_OUT) return text;
  return '';
}

/** Empty / Not set is treated as Opt-In for campaigns and API sends. */
export function effectiveWhatsAppOptInStatus(value) {
  const normalized = normalizeWhatsAppOptInStatus(value);
  return normalized || WHATSAPP_OPT_IN;
}

export function isWhatsAppMarketingOptedOut(value) {
  return normalizeWhatsAppOptInStatus(value) === WHATSAPP_OPT_OUT;
}

export function defaultMessageOptInSettings(workspaceId = '') {
  return {
    workspaceId: String(workspaceId || ''),
    whatsappEnabled: false,
    whatsappOptInPhrases: ['START'],
    whatsappOptOutPhrases: ['STOP'],
    updatedAt: '',
    updatedBy: ''
  };
}

export function serializeMessageOptInSettings(row, workspaceId) {
  const defaults = defaultMessageOptInSettings(workspaceId);
  if (!row) return defaults;
  return {
    workspaceId: String(row.workspace_id || workspaceId || ''),
    whatsappEnabled: Boolean(row.whatsapp_enabled),
    whatsappOptInPhrases: normalizeOptInPhrases(
      safeJsonParse(row.whatsapp_opt_in_phrases_json, defaults.whatsappOptInPhrases),
      { fallback: defaults.whatsappOptInPhrases }
    ),
    whatsappOptOutPhrases: normalizeOptInPhrases(
      safeJsonParse(row.whatsapp_opt_out_phrases_json, defaults.whatsappOptOutPhrases),
      { fallback: defaults.whatsappOptOutPhrases }
    ),
    updatedAt: String(row.updated_at || ''),
    updatedBy: String(row.updated_by || '')
  };
}

export async function getMessageOptInSettings(env, workspaceId) {
  try {
    const row = await env.DB.prepare(
      `SELECT * FROM workspace_message_opt_in WHERE workspace_id=?1`
    ).bind(workspaceId).first();
    return serializeMessageOptInSettings(row, workspaceId);
  } catch (error) {
    if (/no such table/i.test(String(error?.message || error))) {
      return defaultMessageOptInSettings(workspaceId);
    }
    throw error;
  }
}

export async function updateMessageOptInSettings(env, workspaceId, payload, principal) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw httpError(400, 'Message Opt-In settings must be an object.');
  }
  const current = await getMessageOptInSettings(env, workspaceId);
  const next = { ...current };
  if (payload.whatsappEnabled !== undefined) next.whatsappEnabled = asBool(payload.whatsappEnabled);
  if (payload.whatsappOptInPhrases !== undefined) {
    next.whatsappOptInPhrases = normalizeOptInPhrases(payload.whatsappOptInPhrases);
  }
  if (payload.whatsappOptOutPhrases !== undefined) {
    next.whatsappOptOutPhrases = normalizeOptInPhrases(payload.whatsappOptOutPhrases);
  }
  if (next.whatsappEnabled) {
    if (!next.whatsappOptOutPhrases.length) {
      throw httpError(400, 'Add at least one WhatsApp opt-out phrase before enabling.');
    }
    if (!next.whatsappOptInPhrases.length) {
      throw httpError(400, 'Add at least one WhatsApp opt-in phrase before enabling.');
    }
  }
  const now = new Date().toISOString();
  const updatedBy = String(principal?.user?.email || principal?.user?.displayName || '').slice(0, 254);
  await env.DB.prepare(`INSERT INTO workspace_message_opt_in
      (workspace_id,whatsapp_enabled,whatsapp_opt_in_phrases_json,whatsapp_opt_out_phrases_json,updated_at,updated_by)
    VALUES (?1,?2,?3,?4,?5,?6)
    ON CONFLICT(workspace_id) DO UPDATE SET
      whatsapp_enabled=excluded.whatsapp_enabled,
      whatsapp_opt_in_phrases_json=excluded.whatsapp_opt_in_phrases_json,
      whatsapp_opt_out_phrases_json=excluded.whatsapp_opt_out_phrases_json,
      updated_at=excluded.updated_at,
      updated_by=excluded.updated_by`)
    .bind(
      workspaceId,
      next.whatsappEnabled ? 1 : 0,
      JSON.stringify(next.whatsappOptInPhrases),
      JSON.stringify(next.whatsappOptOutPhrases),
      now,
      updatedBy
    ).run();
  return getMessageOptInSettings(env, workspaceId);
}

export function normalizePhraseText(value) {
  return String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}

export function messageMatchesOptInPhrase(text, phrases) {
  const body = normalizePhraseText(text);
  if (!body) return false;
  return (phrases || []).some((phrase) => normalizePhraseText(phrase) === body);
}

export async function setContactWhatsAppOptIn(env, workspaceId, contactId, status, source = 'manual') {
  const next = normalizeWhatsAppOptInStatus(status);
  if (!next) throw httpError(400, 'WhatsApp Opt-In must be Opt-In or Opt-Out.');
  const now = new Date().toISOString();
  const result = await env.DB.prepare(`UPDATE contacts
    SET whatsapp_opt_in=?3, whatsapp_opt_in_updated_at=?4, whatsapp_opt_in_source=?5, updated_at=?4
    WHERE workspace_id=?1 AND contact_id=?2`)
    .bind(workspaceId, contactId, next, now, String(source || 'manual').slice(0, 40))
    .run();
  if (!result?.meta?.changes) throw httpError(404, 'Contact not found.');
  return { contactId, whatsappOptIn: next, whatsappOptInUpdatedAt: now, whatsappOptInSource: source };
}

/**
 * Apply inbound WhatsApp phrase matching. Returns the new status when changed.
 */
export async function applyWhatsAppOptInFromInbound(env, channel, inbound) {
  if (!channel?.workspaceId || channel?.connectorType !== 'whatsapp_cloud') return null;
  const text = String(inbound?.message?.text || inbound?.preview || inbound?.text || '').trim();
  if (!text) return null;
  const settings = await getMessageOptInSettings(env, channel.workspaceId);
  if (!settings.whatsappEnabled) return null;

  let nextStatus = '';
  if (messageMatchesOptInPhrase(text, settings.whatsappOptOutPhrases)) nextStatus = WHATSAPP_OPT_OUT;
  else if (messageMatchesOptInPhrase(text, settings.whatsappOptInPhrases)) nextStatus = WHATSAPP_OPT_IN;
  if (!nextStatus) return null;

  const conversationId = String(inbound?.conversationId || '').trim();
  if (!conversationId) return null;
  const conversation = await env.DB.prepare(
    `SELECT contact_id FROM conversations WHERE workspace_id=?1 AND conversation_id=?2 LIMIT 1`
  ).bind(channel.workspaceId, conversationId).first();
  const contactId = String(conversation?.contact_id || '').trim();
  if (!contactId) return null;

  const current = await env.DB.prepare(
    `SELECT whatsapp_opt_in FROM contacts WHERE workspace_id=?1 AND contact_id=?2 LIMIT 1`
  ).bind(channel.workspaceId, contactId).first().catch(() => null);
  if (normalizeWhatsAppOptInStatus(current?.whatsapp_opt_in) === nextStatus) {
    return { contactId, whatsappOptIn: nextStatus, changed: false };
  }

  await setContactWhatsAppOptIn(env, channel.workspaceId, contactId, nextStatus, 'phrase');
  return { contactId, whatsappOptIn: nextStatus, changed: true };
}

/**
 * Block campaign / external API WhatsApp sends when the contact has opted out.
 * Empty / Not set is treated as Opt-In.
 */
export async function assertWhatsAppMarketingAllowed(env, workspaceId, contactId, { channel } = {}) {
  if (channel && channel.connectorType && channel.connectorType !== 'whatsapp_cloud') return;
  const settings = await getMessageOptInSettings(env, workspaceId);
  if (!settings.whatsappEnabled) return;
  const id = String(contactId || '').trim();
  if (!id) return;
  let row;
  try {
    row = await env.DB.prepare(
      `SELECT whatsapp_opt_in FROM contacts WHERE workspace_id=?1 AND contact_id=?2 LIMIT 1`
    ).bind(workspaceId, id).first();
  } catch (error) {
    if (/no such column|no such table/i.test(String(error?.message || error))) return;
    throw error;
  }
  if (isWhatsAppMarketingOptedOut(row?.whatsapp_opt_in)) {
    throw httpError(409, 'Contact has opted out of WhatsApp campaign and API messages.');
  }
}
