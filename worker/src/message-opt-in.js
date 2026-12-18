/**
 * Per-channel WhatsApp Message Opt-In / Opt-Out for campaigns and external API sends.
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

export function defaultMessageOptInSettings({ workspaceId = '', channelId = '' } = {}) {
  return {
    workspaceId: String(workspaceId || ''),
    channelId: String(channelId || ''),
    enabled: false,
    // Keep legacy aliases used by the UI / older payloads.
    whatsappEnabled: false,
    optInPhrases: ['START'],
    optOutPhrases: ['STOP'],
    whatsappOptInPhrases: ['START'],
    whatsappOptOutPhrases: ['STOP'],
    updatedAt: '',
    updatedBy: ''
  };
}

function phrasesFromRow(raw, fallback) {
  return normalizeOptInPhrases(
    typeof raw === 'string' ? safeJsonParse(raw, fallback) : raw,
    { fallback }
  );
}

export function serializeMessageOptInSettings(row, { workspaceId = '', channelId = '' } = {}) {
  const defaults = defaultMessageOptInSettings({ workspaceId, channelId });
  if (!row) return defaults;
  const enabled = asBool(
    row.enabled ?? row.whatsapp_enabled ?? row.whatsappEnabled,
    defaults.enabled
  );
  const optInPhrases = phrasesFromRow(
    row.opt_in_phrases_json ?? row.whatsapp_opt_in_phrases_json ?? row.optInPhrases ?? row.whatsappOptInPhrases,
    defaults.optInPhrases
  );
  const optOutPhrases = phrasesFromRow(
    row.opt_out_phrases_json ?? row.whatsapp_opt_out_phrases_json ?? row.optOutPhrases ?? row.whatsappOptOutPhrases,
    defaults.optOutPhrases
  );
  return {
    workspaceId: String(row.workspace_id || workspaceId || ''),
    channelId: String(row.channel_id || channelId || ''),
    enabled,
    whatsappEnabled: enabled,
    optInPhrases,
    optOutPhrases,
    whatsappOptInPhrases: optInPhrases,
    whatsappOptOutPhrases: optOutPhrases,
    updatedAt: String(row.updated_at || row.updatedAt || ''),
    updatedBy: String(row.updated_by || row.updatedBy || '')
  };
}

async function loadChannelMessageOptInRow(env, workspaceId, channelId) {
  try {
    return await env.DB.prepare(
      `SELECT * FROM channel_message_opt_in WHERE workspace_id=?1 AND channel_id=?2`
    ).bind(workspaceId, channelId).first();
  } catch (error) {
    if (/no such table/i.test(String(error?.message || error))) return null;
    throw error;
  }
}

export async function getMessageOptInSettings(env, workspaceId, channelId) {
  const id = String(channelId || '').trim();
  if (!id) throw httpError(400, 'Channel ID is required.');
  const row = await loadChannelMessageOptInRow(env, workspaceId, id);
  return serializeMessageOptInSettings(row, { workspaceId, channelId: id });
}

export async function updateMessageOptInSettings(env, workspaceId, channelId, payload, principal) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw httpError(400, 'Message Opt-In settings must be an object.');
  }
  const id = String(channelId || payload.channelId || '').trim();
  if (!id) throw httpError(400, 'Channel ID is required.');
  const current = await getMessageOptInSettings(env, workspaceId, id);
  const next = { ...current };
  if (payload.enabled !== undefined || payload.whatsappEnabled !== undefined) {
    next.enabled = asBool(payload.enabled ?? payload.whatsappEnabled);
    next.whatsappEnabled = next.enabled;
  }
  if (payload.optInPhrases !== undefined || payload.whatsappOptInPhrases !== undefined) {
    next.optInPhrases = normalizeOptInPhrases(payload.optInPhrases ?? payload.whatsappOptInPhrases);
    next.whatsappOptInPhrases = next.optInPhrases;
  }
  if (payload.optOutPhrases !== undefined || payload.whatsappOptOutPhrases !== undefined) {
    next.optOutPhrases = normalizeOptInPhrases(payload.optOutPhrases ?? payload.whatsappOptOutPhrases);
    next.whatsappOptOutPhrases = next.optOutPhrases;
  }
  if (next.enabled) {
    if (!next.optOutPhrases.length) {
      throw httpError(400, 'Add at least one WhatsApp opt-out phrase before enabling.');
    }
    if (!next.optInPhrases.length) {
      throw httpError(400, 'Add at least one WhatsApp opt-in phrase before enabling.');
    }
  }
  const now = new Date().toISOString();
  const updatedBy = String(principal?.user?.email || principal?.user?.displayName || '').slice(0, 254);
  await env.DB.prepare(`INSERT INTO channel_message_opt_in
      (workspace_id,channel_id,enabled,opt_in_phrases_json,opt_out_phrases_json,updated_at,updated_by)
    VALUES (?1,?2,?3,?4,?5,?6,?7)
    ON CONFLICT(workspace_id, channel_id) DO UPDATE SET
      enabled=excluded.enabled,
      opt_in_phrases_json=excluded.opt_in_phrases_json,
      opt_out_phrases_json=excluded.opt_out_phrases_json,
      updated_at=excluded.updated_at,
      updated_by=excluded.updated_by`)
    .bind(
      workspaceId,
      id,
      next.enabled ? 1 : 0,
      JSON.stringify(next.optInPhrases),
      JSON.stringify(next.optOutPhrases),
      now,
      updatedBy
    ).run();
  return getMessageOptInSettings(env, workspaceId, id);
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
 * Apply inbound WhatsApp phrase matching for the inbound channel.
 */
export async function applyWhatsAppOptInFromInbound(env, channel, inbound) {
  if (!channel?.workspaceId || !channel?.channelId || channel?.connectorType !== 'whatsapp_cloud') return null;
  const text = String(inbound?.message?.text || inbound?.preview || inbound?.text || '').trim();
  if (!text) return null;
  const settings = await getMessageOptInSettings(env, channel.workspaceId, channel.channelId);
  if (!settings.enabled) return null;

  let nextStatus = '';
  if (messageMatchesOptInPhrase(text, settings.optOutPhrases)) nextStatus = WHATSAPP_OPT_OUT;
  else if (messageMatchesOptInPhrase(text, settings.optInPhrases)) nextStatus = WHATSAPP_OPT_IN;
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
 * Block campaign / external API WhatsApp sends when the contact has opted out
 * and the send channel has Message Opt-In enabled.
 */
export async function assertWhatsAppMarketingAllowed(env, workspaceId, contactId, { channel } = {}) {
  if (!channel?.channelId) return;
  if (channel.connectorType && channel.connectorType !== 'whatsapp_cloud') return;
  const settings = await getMessageOptInSettings(env, workspaceId, channel.channelId);
  if (!settings.enabled) return;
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
  if (normalizeWhatsAppOptInStatus(row?.whatsapp_opt_in) === WHATSAPP_OPT_OUT) {
    throw httpError(409, 'Contact has opted out of WhatsApp campaign and API messages.');
  }
}
