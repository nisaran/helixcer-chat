/** Greeting and out-of-office automation helpers. */

export const AUTOMATION_VARIABLE_HINT = '{{name}}, {{company}}, {{channel}}';
export const AUTOMATION_TIMEZONES = Object.freeze([
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'America/New_York',
  'UTC'
]);

export function parseAutomationFlag(value) {
  if (value === true || value === 1) return true;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'on' || normalized === 'yes';
  }
  return false;
}

export function customAutomationAssigneeLabel(automation) {
  return String(automation?.name || 'Automation').trim().slice(0, 160) || 'Automation';
}

export function customAutomationSenderLabel(automation) {
  const name = customAutomationAssigneeLabel(automation);
  if (!name || name.toLowerCase() === 'automation') return 'Automation';
  return `Automation - ${name}`.slice(0, 120);
}

export function customAutomationAssignmentLabel(automationOrName) {
  const name = typeof automationOrName === 'string'
    ? automationOrName.trim()
    : customAutomationAssigneeLabel(automationOrName);
  if (!name || name.toLowerCase() === 'automation') return 'Automation';
  const bareName = name.toLowerCase().startsWith('automation - ')
    ? name.slice('automation - '.length).trim()
    : name;
  if (!bareName || bareName.toLowerCase() === 'automation') return 'Automation';
  return `Automation - ${bareName}`.slice(0, 120);
}

export function customAutomationShouldMuteInboundNotification({
  automations,
  inboundText,
  session,
  now = Date.now()
} = {}) {
  const list = Array.isArray(automations) ? automations : [];
  if (session) {
    const expiresAtMs = Date.parse(String(session.expires_at ?? session.expiresAt ?? ''));
    const active = Number.isFinite(expiresAtMs) && expiresAtMs > now;
    if (active) {
      const ownerId = String(session.automation_id ?? session.automationId ?? '');
      const owner = list.find((item) => String(item?.id || '') === ownerId);
      if (owner) return Boolean(owner.disableNotifications);
    }
  }
  return list.some((item) => Boolean(item?.disableNotifications) && customAutomationTriggerMatches(item, inboundText));
}

export function parseAutomationChannelIds(raw) {
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((item) => String(item || '').trim()).filter(Boolean))];
  }
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parseAutomationChannelIds(parsed);
    } catch {
      return raw.split(',').map((item) => item.trim()).filter(Boolean);
    }
  }
  return [];
}

/** True only when channelId is in the selected allowlist. Empty allowlist matches nothing. */
export function automationAppliesToChannel(channelIds, channelId) {
  const ids = parseAutomationChannelIds(channelIds);
  if (!ids.length) return false;
  const id = String(channelId || '').trim();
  return Boolean(id) && ids.includes(id);
}

export function normalizeAutomationSessionMinutes(raw, fallback = 30) {
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(1440, Math.max(1, Math.round(value)));
}

export function parseCustomAutomations(raw) {
  let list = raw;
  if (typeof list === 'string' && list.trim()) {
    try {
      list = JSON.parse(list);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object' && String(item.id || '').trim())
    .slice(0, 50)
    .map((item) => {
      const enabled = Boolean(item.enabled);
      const parsed = {
        ...item,
        id: String(item.id || '').trim(),
        name: String(item.name || 'Untitled automation').trim() || 'Untitled automation',
        enabled,
        status: enabled ? 'on' : 'off',
        channelIds: parseAutomationChannelIds(item.channelIds ?? item.channel_ids),
        sessionMinutes: normalizeAutomationSessionMinutes(
          item.sessionMinutes ?? item.session_minutes,
          30
        ),
        sessionExpiredMessage: String(
          item.sessionExpiredMessage ?? item.session_expired_message ?? ''
        ).trim().slice(0, 4096),
        invalidReplyMessage: String(
          item.invalidReplyMessage ?? item.invalid_reply_message ?? ''
        ).trim().slice(0, 4096),
        disableNotifications: parseAutomationFlag(
          item.disableNotifications ?? item.disable_notifications
        ),
        nodes: Array.isArray(item.nodes) ? item.nodes : [],
        edges: Array.isArray(item.edges) ? item.edges : [],
        updatedAt: String(item.updatedAt || item.updated_at || '')
      };
      delete parsed.unassignExistingMember;
      delete parsed.unassign_existing_member;
      return parsed;
    });
}

export function defaultAutomationSettings(workspaceId = '') {
  return {
    workspaceId: String(workspaceId || ''),
    greetingEnabled: false,
    greetingMessage: '',
    greetingIntervalHours: 24,
    greetingChannelIds: [],
    oooEnabled: false,
    oooMessage: '',
    oooTimezone: 'Asia/Kolkata',
    oooStartTime: '18:00',
    oooEndTime: '09:00',
    oooChannelIds: [],
    customAutomations: [],
    updatedAt: '',
    updatedBy: ''
  };
}

export function serializeAutomationSettings(row, workspaceId = '') {
  if (!row) return defaultAutomationSettings(workspaceId);
  return {
    workspaceId: String(row.workspace_id || workspaceId || ''),
    greetingEnabled: Number(row.greeting_enabled || 0) === 1,
    greetingMessage: String(row.greeting_message || ''),
    greetingIntervalHours: Number(row.greeting_interval_hours || 24),
    greetingChannelIds: parseAutomationChannelIds(row.greeting_channel_ids_json),
    oooEnabled: Number(row.ooo_enabled || 0) === 1,
    oooMessage: String(row.ooo_message || ''),
    oooTimezone: String(row.ooo_timezone || 'Asia/Kolkata'),
    oooStartTime: String(row.ooo_start_time || '18:00'),
    oooEndTime: String(row.ooo_end_time || '09:00'),
    oooChannelIds: parseAutomationChannelIds(row.ooo_channel_ids_json),
    customAutomations: parseCustomAutomations(row.custom_automations_json),
    updatedAt: String(row.updated_at || ''),
    updatedBy: String(row.updated_by || '')
  };
}

export function parseTimeToMinutes(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value || '').trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return (hours * 60) + minutes;
}

/** True when local clock minutes fall inside [start, end), including overnight windows. */
export function isWithinDailyWindow(localMinutes, startMinutes, endMinutes) {
  if (!Number.isFinite(localMinutes) || startMinutes == null || endMinutes == null) return false;
  if (startMinutes === endMinutes) return true; // 24-hour window
  if (startMinutes < endMinutes) return localMinutes >= startMinutes && localMinutes < endMinutes;
  return localMinutes >= startMinutes || localMinutes < endMinutes;
}

export function localMinutesInTimeZone(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timeZone || 'UTC',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === 'hour')?.value);
  const minute = Number(parts.find((part) => part.type === 'minute')?.value);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  return (hour * 60) + minute;
}

export function localDayKey(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: timeZone || 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

const AUTOMATION_STEP_TOKEN = /\{\{\s*([^{}.\s]+)\.([^{}]+?)\s*\}\}/;

export function automationVariableToken(nodeId, fieldKey) {
  return `{{${String(nodeId || '').trim()}.${String(fieldKey || '').trim()}}}`;
}

export function automationTextHasStepToken(text) {
  return AUTOMATION_STEP_TOKEN.test(String(text || ''));
}

export function automationMappedConfigValue(config, key) {
  const sourceConfig = config && typeof config === 'object' ? config : {};
  const snake = String(key || '').replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
  const value = String(sourceConfig[key] ?? sourceConfig[snake] ?? '');
  const source = String(sourceConfig[`${key}Source`] ?? sourceConfig[`${snake}_source`] ?? '').trim();
  // Older saves kept the captured sample in the field and the variable in Source.
  if (source && AUTOMATION_STEP_TOKEN.test(source) && !automationTextHasStepToken(value)) return source;
  return value;
}

function automationStepOutputValue(stepOutputs, key) {
  const text = String(key || '').trim();
  const dot = text.indexOf('.');
  if (dot <= 0 || dot === text.length - 1) return undefined;
  const nodeId = text.slice(0, dot);
  const fieldKey = text.slice(dot + 1).trim();
  const outputs = stepOutputs && typeof stepOutputs === 'object' ? stepOutputs[nodeId] : null;
  if (!outputs || typeof outputs !== 'object' || Array.isArray(outputs)) return undefined;
  if (!Object.prototype.hasOwnProperty.call(outputs, fieldKey)) return undefined;
  const value = outputs[fieldKey];
  return value == null ? '' : String(value);
}

export function renderAutomationMessage(template, context = {}) {
  const contactName = context?.contactName || '';
  const company = context?.company || '';
  const channelName = context?.channelName || '';
  const stepOutputs = context?.stepOutputs && typeof context.stepOutputs === 'object' ? context.stepOutputs : {};
  const firstName = String(contactName || '').trim().split(/\s+/)[0] || 'there';
  const map = {
    name: String(contactName || '').trim() || firstName,
    first_name: firstName,
    firstName,
    company: String(company || '').trim(),
    channel: String(channelName || '').trim()
  };
  const rendered = String(template || '').replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (match, rawKey) => {
    const key = String(rawKey || '').trim();
    if (Object.prototype.hasOwnProperty.call(map, key)) return map[key];
    if (key.includes('.')) {
      const value = automationStepOutputValue(stepOutputs, key);
      return value === undefined ? '' : value;
    }
    return match;
  });
  return context?.trim === false ? rendered : rendered.trim();
}

export function shouldSendGreeting({ enabled, intervalHours, previousInboundAt, now = Date.now() }) {
  if (!enabled) return false;
  const hours = Number(intervalHours);
  if (!Number.isFinite(hours) || hours < 0) return false;
  if (!previousInboundAt) return true;
  const previous = Date.parse(previousInboundAt);
  if (!Number.isFinite(previous)) return true;
  return (now - previous) >= (hours * 60 * 60 * 1000);
}

export function shouldSendOutOfOffice({ enabled, timezone, startTime, endTime, now = new Date() }) {
  if (!enabled) return false;
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start == null || end == null) return false;
  let localMinutes;
  try {
    localMinutes = localMinutesInTimeZone(now, timezone);
  } catch {
    return false;
  }
  return isWithinDailyWindow(localMinutes, start, end);
}

export function normalizeAutomationMatchMode(raw) {
  const mode = String(raw || '').trim().toLowerCase();
  if (mode === 'exact' || mode === 'equal' || mode === 'equals' || mode === 'equal_to') return 'exact';
  if (mode === 'contains' || mode === 'contain' || mode === 'includes') return 'contains';
  return 'any';
}

export function matchAutomationText(mode, haystack, needle) {
  const normalized = normalizeAutomationMatchMode(mode);
  const text = String(haystack || '');
  const value = String(needle || '');
  if (normalized === 'any') return true;
  if (!value) return false;
  if (normalized === 'exact') return text.trim().toLowerCase() === value.trim().toLowerCase();
  return text.toLowerCase().includes(value.toLowerCase());
}

export function automationFilterValueAtPath(value, path = '') {
  const segments = String(path || '')
    .replace(/\[(?:"([^"]+)"|'([^']+)'|(\d+))\]/g, '.$1$2$3')
    .split('.')
    .map((segment) => segment.trim())
    .filter(Boolean);
  let current = value;

  for (const segment of segments) {
    if (typeof current === 'string') {
      try {
        current = JSON.parse(current);
      } catch {
        return undefined;
      }
    }
    if (!current || typeof current !== 'object'
      || ['__proto__', 'prototype', 'constructor'].includes(segment)
      || !Object.prototype.hasOwnProperty.call(current, segment)) {
      return undefined;
    }
    current = current[segment];
  }
  return current;
}

export function matchAutomationFilterCondition(operator, actual, expected = '') {
  const mode = String(operator || '').trim().toLowerCase();
  const normalizedText = (value) => String(value ?? '').trim().toLowerCase();
  const isEmpty = (value) => value === undefined || value === null || value === ''
    || (Array.isArray(value) && value.length === 0);
  const asNumber = (value) => {
    if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  };

  if (mode === 'any') return true;
  if (mode === 'exists') return actual !== undefined && actual !== null;
  if (mode === 'does_not_exist') return actual === undefined || actual === null;
  if (mode === 'is_empty') return isEmpty(actual);
  if (mode === 'is_not_empty') return !isEmpty(actual);
  if (mode === 'contains' || mode === 'does_not_contain' || mode === 'starts_with' || mode === 'ends_with') {
    if (!String(expected ?? '').trim()) return false;
    const contains = Array.isArray(actual)
      ? actual.some((item) => normalizedText(item) === normalizedText(expected))
      : normalizedText(actual).includes(normalizedText(expected));
    if (mode === 'contains') return contains;
    if (mode === 'does_not_contain') return !contains;
    if (mode === 'starts_with') return normalizedText(actual).startsWith(normalizedText(expected));
    return normalizedText(actual).endsWith(normalizedText(expected));
  }
  if (['greater_than', 'greater_than_or_equal', 'less_than', 'less_than_or_equal'].includes(mode)) {
    const left = asNumber(actual);
    const right = asNumber(expected);
    if (left === null || right === null) return false;
    if (mode === 'greater_than') return left > right;
    if (mode === 'greater_than_or_equal') return left >= right;
    if (mode === 'less_than') return left < right;
    return left <= right;
  }
  if ((mode === 'equals' || mode === 'exact') && String(expected ?? '').trim() === '') return false;
  const equal = typeof actual === 'boolean' && typeof expected === 'boolean'
    ? actual === expected
    : asNumber(actual) !== null && asNumber(expected) !== null
      ? asNumber(actual) === asNumber(expected)
      : normalizedText(actual) === normalizedText(expected);
  if (mode === 'not_equals' || mode === 'does_not_equal') return !equal;
  return mode === 'equals' || mode === 'exact' ? equal : false;
}

export function inboundMessageText(inbound) {
  return String(
    inbound?.message?.text
    || inbound?.preview
    || inbound?.text
    || inbound?.listReplyTitle
    || inbound?.buttonReplyTitle
    || ''
  ).trim();
}

export function inboundInteractiveReplyId(inbound) {
  return String(
    inbound?.listReplyId
    || inbound?.buttonReplyId
    || inbound?.message?.interactive?.list_reply?.id
    || inbound?.message?.interactive?.button_reply?.id
    || inbound?.interactive?.list_reply?.id
    || inbound?.interactive?.button_reply?.id
    || ''
  ).trim();
}

/** True when an inbound reply matches the options of a waiting interactive-list node. */
export function interactiveListReplyMatches(node, inboundText, replyId = '') {
  const stepKey = String(node?.stepKey || node?.step_key || '').trim();
  if (stepKey !== 'send_interactive_list') return true;
  const config = node?.config && typeof node.config === 'object' ? node.config : {};
  const rows = Array.isArray(config.rows) ? config.rows : [];
  if (!rows.length) return Boolean(String(inboundText || '').trim() || replyId);
  const needle = String(inboundText || '').trim().toLowerCase();
  const id = String(replyId || '').trim().toLowerCase();
  return rows.some((row) => {
    const rowId = String(row?.id || '').trim().toLowerCase();
    const title = String(row?.title || '').trim().toLowerCase();
    const rawTitle = String(row?.rawTitle || '').trim().toLowerCase();
    return (id && rowId && id === rowId)
      || (needle && title && needle === title)
      || (needle && rawTitle && needle === rawTitle);
  });
}

export function customAutomationTriggerMatches(automation, inboundText) {
  const nodes = Array.isArray(automation?.nodes) ? automation.nodes : [];
  const trigger = nodes.find((node) => {
    const stepKey = String(node?.stepKey || node?.step_key || '').trim();
    const type = String(node?.type || '').trim();
    return type === 'trigger'
      || stepKey === 'incoming_message'
      || stepKey === 'message_received';
  });
  if (!trigger) return false;
  const config = trigger.config && typeof trigger.config === 'object' ? trigger.config : {};
  return matchAutomationText(config.matchMode ?? config.match_mode, inboundText, config.matchText ?? config.match_text);
}

export function filterInteractiveListRows(rows, inboundText) {
  const list = Array.isArray(rows) ? rows : [];
  return list
    .map((row, index) => ({
      id: String(row?.id || `row_${index + 1}`).trim().slice(0, 200) || `row_${index + 1}`,
      title: String(row?.title || '').trim().slice(0, 24),
      description: String(row?.description || '').trim().slice(0, 72),
      ifMode: normalizeAutomationMatchMode(row?.ifMode ?? row?.if_mode),
      ifValue: String(row?.ifValue ?? row?.if_value ?? '').trim()
    }))
    .filter((row) => row.title)
    .filter((row) => matchAutomationText(row.ifMode, inboundText, row.ifValue))
    .slice(0, 10);
}

export function buildWhatsAppInteractiveList(config = {}, inboundText = '') {
  const body = String(config.body || config.message || '').trim().slice(0, 1024)
    || 'Please choose an option:';
  const buttonLabel = String(config.buttonLabel || config.button_label || 'Options').trim().slice(0, 20) || 'Options';
  const header = String(config.header || '').trim().slice(0, 60);
  const footer = String(config.footer || '').trim().slice(0, 60);
  const rows = filterInteractiveListRows(config.rows, inboundText);
  if (!rows.length) return null;
  const interactive = {
    type: 'list',
    body: { text: body },
    action: {
      button: buttonLabel,
      sections: [{
        title: 'Options',
        rows: rows.map((row) => ({
          id: row.id,
          title: row.title,
          ...(row.description ? { description: row.description } : {})
        }))
      }]
    }
  };
  if (header) interactive.header = { type: 'text', text: header };
  if (footer) interactive.footer = { text: footer };
  return {
    interactive,
    previewText: `List · ${buttonLabel}`,
    rows,
    body,
    header,
    footer,
    buttonLabel
  };
}

export function nextCustomAutomationNodes(automation, fromNodeId) {
  const edges = Array.isArray(automation?.edges) ? automation.edges : [];
  const nodes = Array.isArray(automation?.nodes) ? automation.nodes : [];
  const byId = new Map(nodes.map((node) => [String(node?.id || ''), node]));
  return edges
    .filter((edge) => String(edge?.from || '') === String(fromNodeId || ''))
    .map((edge) => byId.get(String(edge?.to || '')))
    .filter(Boolean);
}

export function customAutomationTriggerNode(automation) {
  const nodes = Array.isArray(automation?.nodes) ? automation.nodes : [];
  return nodes.find((node) => {
    const stepKey = String(node?.stepKey || node?.step_key || '').trim();
    const type = String(node?.type || '').trim();
    return type === 'trigger'
      || stepKey === 'incoming_message'
      || stepKey === 'message_received';
  }) || null;
}

export function enabledCustomAutomationsForChannel(settings, channelId) {
  const list = Array.isArray(settings?.customAutomations) ? settings.customAutomations : [];
  return list.filter((item) => item?.enabled && automationAppliesToChannel(item.channelIds, channelId));
}
