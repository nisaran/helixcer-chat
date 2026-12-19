import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import {
  handleRequest,
  runCustomAutomation,
  executeCustomAutomationApiRequest,
  maybeRunAutomationReplies,
  storeLiveInbound,
  expireAutomationSessions,
  automationOutboundKeepsSession,
  pickAvailableMemberForRole
} from '../src/index.js';
import {
  automationAppliesToChannel,
  buildWhatsAppInteractiveList,
  customAutomationAssigneeLabel,
  customAutomationAssignmentLabel,
  customAutomationSenderLabel,
  customAutomationShouldMuteInboundNotification,
  customAutomationTriggerMatches,
  enabledCustomAutomationsForChannel,
  automationFilterValueAtPath,
  interactiveListReplyMatches,
  isWithinDailyWindow,
  matchAutomationFilterCondition,
  matchAutomationText,
  normalizeAutomationSessionMinutes,
  parseAutomationChannelIds,
  parseCustomAutomations,
  parseTimeToMinutes,
  renderAutomationMessage,
  automationMappedConfigValue,
  shouldSendGreeting,
  shouldSendOutOfOffice
} from '../src/automation.js';

class TestD1Statement {
  constructor(statement, values = []) {
    this.statement = statement;
    this.values = values;
  }

  bind(...values) {
    return new TestD1Statement(this.statement, values);
  }

  async run() {
    const result = this.statement.run(...this.values);
    return { success: true, meta: { changes: Number(result.changes) } };
  }

  async first() {
    return this.statement.get(...this.values) || null;
  }

  async all() {
    return { success: true, results: this.statement.all(...this.values) };
  }
}

class TestD1 {
  constructor(database) {
    this.database = database;
  }

  prepare(sql) {
    return new TestD1Statement(this.database.prepare(sql));
  }

  async batch(statements) {
    this.database.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      this.database.exec('COMMIT');
      return results;
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
  }
}

async function testDatabase() {
  const database = new DatabaseSync(':memory:');
  const migrations = [
    '0001_initial.sql', '0002_identity_and_workspaces.sql', '0003_whatsapp_channel.sql',
    '0004_multichannel_credentials.sql', '0005_external_template_api.sql', '0006_contact_profiles.sql',
    '0007_conversation_uniqueness.sql', '0008_push_subscriptions.sql', '0009_workspace_profile.sql',
    '0011_mobile_push_devices.sql', '0012_contact_identities.sql', '0013_flat_contact_platform_ids.sql',
    '0014_unified_contact_conversations.sql', '0015_saas_clients.sql', '0016_internal_slug.sql',
    '0017_agent_channel_access.sql', '0019_outbound_sender.sql', '0020_user_profile.sql',
    '0021_campaigns.sql', '0022_facebook_messenger_page.sql', '0023_workspace_roles.sql',
    '0024_password_auth.sql', '0025_campaign_jobs.sql', '0026_campaign_upload_chunks.sql',
    '0027_google_reviews_oauth.sql', '0028_campaign_scheduled_at.sql', '0029_workspace_automation.sql',
    '0034_automation_channel_ids.sql', '0060_automation_custom_drafts.sql',
    '0061_automation_sessions.sql', '0063_automation_session_step_outputs.sql'
  ];
  for (const name of migrations) {
    database.exec(await readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8'));
  }
  return { database, DB: new TestD1(database) };
}

function envFor(DB, overrides = {}) {
  return {
    DB,
    APP_NAME: 'Helixcer Chat',
    APP_ORIGIN: 'https://chat.helixcer.com',
    ALLOWED_ORIGINS: 'https://chat.helixcer.com',
    ADMIN_TOKEN: 'recovery-secret',
    RECOVERY_MODE: 'true',
    CHANNEL_CREDENTIALS_KEY: 'test-channel-master-key-material-'.repeat(2),
    ...overrides
  };
}

test('renderAutomationMessage replaces supported variables', () => {
  const text = renderAutomationMessage(
    'Hi {{name}} / {{first_name}} at {{company}} on {{channel}}',
    { contactName: 'Ada Lovelace', company: 'Analytical Engines', channelName: 'WhatsApp Support' }
  );
  assert.equal(text, 'Hi Ada Lovelace / Ada at Analytical Engines on WhatsApp Support');
});

test('renderAutomationMessage resolves previous-step variables', () => {
  const text = renderAutomationMessage(
    'Hi {{n_trigger.contact.name}} / {{name}} — {{n_api.response.status}}',
    {
      contactName: 'Ada Lovelace',
      stepOutputs: {
        n_trigger: { 'contact.name': 'Grace Hopper' },
        n_api: { 'response.status': '201' }
      }
    }
  );
  assert.equal(text, 'Hi Grace Hopper / Ada Lovelace — 201');
});

test('automationMappedConfigValue prefers an older source token over the sample text', () => {
  assert.equal(
    automationMappedConfigValue({
      matchText: 'sample order',
      matchTextSource: '{{n_trigger.message}}'
    }, 'matchText'),
    '{{n_trigger.message}}'
  );
  assert.equal(
    automationMappedConfigValue({ matchText: 'Hello {{n_trigger.message}}' }, 'matchText'),
    'Hello {{n_trigger.message}}'
  );
});

test('renderAutomationMessage keeps multiline greeting templates', () => {
  const text = renderAutomationMessage(
    'Hi {{name}},\nThanks for reaching out to us. We are glad to help you.\nRegards, Helixcer',
    { contactName: 'Ada Lovelace' }
  );
  assert.equal(
    text,
    'Hi Ada Lovelace,\nThanks for reaching out to us. We are glad to help you.\nRegards, Helixcer'
  );
});

test('shouldSendGreeting respects quiet-interval hours', () => {
  const now = Date.parse('2026-11-12T12:00:00.000Z');
  assert.equal(shouldSendGreeting({
    enabled: true,
    intervalHours: 24,
    previousInboundAt: '',
    now
  }), true);
  assert.equal(shouldSendGreeting({
    enabled: true,
    intervalHours: 24,
    previousInboundAt: '2026-11-12T01:00:00.000Z',
    now
  }), false);
  assert.equal(shouldSendGreeting({
    enabled: true,
    intervalHours: 6,
    previousInboundAt: '2026-11-12T01:00:00.000Z',
    now
  }), true);
  assert.equal(shouldSendGreeting({
    enabled: false,
    intervalHours: 0,
    previousInboundAt: '',
    now
  }), false);
});

test('out-of-office window supports overnight ranges', () => {
  assert.equal(parseTimeToMinutes('18:00'), 18 * 60);
  assert.equal(parseTimeToMinutes('09:30'), 9 * 60 + 30);
  assert.equal(isWithinDailyWindow(19 * 60, 18 * 60, 9 * 60), true);
  assert.equal(isWithinDailyWindow(8 * 60, 18 * 60, 9 * 60), true);
  assert.equal(isWithinDailyWindow(12 * 60, 18 * 60, 9 * 60), false);
  assert.equal(isWithinDailyWindow(10 * 60, 9 * 60, 17 * 60), true);
  assert.equal(isWithinDailyWindow(18 * 60, 9 * 60, 17 * 60), false);
});

test('shouldSendOutOfOffice uses timezone local clock', () => {
  // 2026-11-12 20:30 IST == 15:00 UTC
  const eveningIst = new Date('2026-11-12T15:00:00.000Z');
  assert.equal(shouldSendOutOfOffice({
    enabled: true,
    timezone: 'Asia/Kolkata',
    startTime: '18:00',
    endTime: '09:00',
    now: eveningIst
  }), true);

  // 2026-11-12 12:00 IST == 06:30 UTC
  const middayIst = new Date('2026-11-12T06:30:00.000Z');
  assert.equal(shouldSendOutOfOffice({
    enabled: true,
    timezone: 'Asia/Kolkata',
    startTime: '18:00',
    endTime: '09:00',
    now: middayIst
  }), false);
});

test('automation channel allowlists match only selected channels', () => {
  assert.deepEqual(parseAutomationChannelIds('["wa-1","wa-2","wa-1"]'), ['wa-1', 'wa-2']);
  assert.equal(automationAppliesToChannel([], 'wa-1'), false);
  assert.equal(automationAppliesToChannel(['wa-1', 'ig-1'], 'wa-1'), true);
  assert.equal(automationAppliesToChannel(['wa-1', 'ig-1'], 'tg-1'), false);
});

test('PATCH /api/automation accepts multiline greeting messages', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const headers = {
    Authorization: 'Bearer recovery-secret',
    Origin: 'https://chat.helixcer.com',
    'Content-Type': 'application/json'
  };
  const now = '2026-01-01T00:00:00.000Z';
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-sales','Sales WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?,?, 'ws_default')`).run(now, now);
  const greetingMessage = 'Hi {{name}},\nThanks for reaching out to us. We are glad to help you.\nRegards, Helixcer';
  const response = await handleRequest(new Request('https://api.chat.helixcer.com/api/automation', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      greetingEnabled: true,
      greetingMessage,
      greetingIntervalHours: 24,
      greetingChannelIds: ['wa-sales']
    })
  }), env);
  assert.equal(response.status, 200, await response.clone().text());
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.item.greetingEnabled, true);
  assert.equal(body.item.greetingMessage, greetingMessage);
  assert.deepEqual(body.item.greetingChannelIds, ['wa-sales']);

  const loaded = await handleRequest(new Request('https://api.chat.helixcer.com/api/automation', {
    headers: { Authorization: 'Bearer recovery-secret', Origin: 'https://chat.helixcer.com' }
  }), env);
  assert.equal(loaded.status, 200);
  const loadedBody = await loaded.json();
  assert.equal(loadedBody.item.greetingMessage, greetingMessage);
  assert.deepEqual(loadedBody.item.greetingChannelIds, ['wa-sales']);
  database.close();
});

test('PATCH /api/automation requires channels when enabling greeting', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const response = await handleRequest(new Request('https://api.chat.helixcer.com/api/automation', {
    method: 'PATCH',
    headers: {
      Authorization: 'Bearer recovery-secret',
      Origin: 'https://chat.helixcer.com',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      greetingEnabled: true,
      greetingMessage: 'Hello',
      greetingChannelIds: []
    })
  }), env);
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.match(String(body.error || body.message || ''), /channel/i);
  database.close();
});

test('parseCustomAutomations preserves enabled status and session fields', () => {
  const parsed = parseCustomAutomations([
    {
      id: 'auto_1',
      name: 'Welcome flow',
      enabled: true,
      status: 'live',
      channelIds: ['wa-1'],
      session_minutes: 90,
      session_expired_message: ' Session ended ',
      invalid_reply_message: ' Try again ',
      disable_notifications: 'true',
      nodes: [{ id: 'n1' }],
      edges: []
    },
    {
      id: 'auto_2',
      name: 'Paused flow',
      enabled: false,
      channelIds: ['wa-2'],
      nodes: [],
      edges: []
    }
  ]);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].enabled, true);
  assert.equal(parsed[0].status, 'on');
  assert.equal(parsed[1].enabled, false);
  assert.equal(parsed[1].status, 'off');
  assert.deepEqual(parsed[0].channelIds, ['wa-1']);
  assert.equal(parsed[0].sessionMinutes, 90);
  assert.equal(parsed[0].sessionExpiredMessage, 'Session ended');
  assert.equal(parsed[0].invalidReplyMessage, 'Try again');
  assert.equal(parsed[0].disableNotifications, true);
  assert.equal(parsed[0].unassignExistingMember, undefined);
  assert.equal(parsed[1].sessionMinutes, 30);
  assert.equal(parsed[1].disableNotifications, false);
  assert.equal(normalizeAutomationSessionMinutes(0, 30), 1);
  assert.equal(normalizeAutomationSessionMinutes(5000, 30), 1440);
});

test('customAutomationShouldMuteInboundNotification follows session and trigger', () => {
  const muted = {
    id: 'auto_mute',
    disableNotifications: true,
    nodes: [{
      id: 't1',
      type: 'trigger',
      stepKey: 'incoming_message',
      config: { matchMode: 'exact', matchText: 'help' }
    }]
  };
  const open = {
    id: 'auto_open',
    disableNotifications: false,
    nodes: [{
      id: 't2',
      type: 'trigger',
      stepKey: 'incoming_message',
      config: { matchMode: 'any', matchText: '' }
    }]
  };
  assert.equal(customAutomationAssigneeLabel({ name: ' Support bot ' }), 'Support bot');
  assert.equal(customAutomationSenderLabel({ name: 'Test' }), 'Automation - Test');
  assert.equal(customAutomationAssignmentLabel({ name: 'Test' }), 'Automation - Test');
  assert.equal(customAutomationAssignmentLabel('automation - Test'), 'Automation - Test');
  assert.equal(customAutomationAssignmentLabel('Automation - Test'), 'Automation - Test');
  assert.equal(customAutomationShouldMuteInboundNotification({
    automations: [muted, open],
    inboundText: 'help'
  }), true);
  assert.equal(customAutomationShouldMuteInboundNotification({
    automations: [muted, open],
    inboundText: 'hello'
  }), false);
  assert.equal(customAutomationShouldMuteInboundNotification({
    automations: [muted, open],
    inboundText: 'anything',
    session: {
      automation_id: 'auto_mute',
      expires_at: new Date(Date.now() + 60_000).toISOString()
    }
  }), true);
  assert.equal(customAutomationShouldMuteInboundNotification({
    automations: [muted, open],
    inboundText: 'help',
    session: {
      automation_id: 'auto_open',
      expires_at: new Date(Date.now() + 60_000).toISOString()
    }
  }), false);
  assert.equal(customAutomationShouldMuteInboundNotification({
    automations: [muted],
    inboundText: 'help',
    session: {
      automation_id: 'auto_mute',
      expires_at: new Date(Date.now() - 1000).toISOString()
    }
  }), true);
});

test('interactiveListReplyMatches validates list option replies', () => {
  const node = {
    stepKey: 'send_interactive_list',
    config: {
      rows: [
        { id: 'row_sales', title: 'Sales' },
        { id: 'row_support', title: 'Support' }
      ]
    }
  };
  assert.equal(interactiveListReplyMatches(node, 'Sales', ''), true);
  assert.equal(interactiveListReplyMatches(node, '', 'row_support'), true);
  assert.equal(interactiveListReplyMatches(node, 'Billing', ''), false);
  assert.equal(interactiveListReplyMatches(node, 'Okay', ''), false);
  assert.equal(interactiveListReplyMatches({ stepKey: 'send_reply', config: {} }, 'anything', ''), true);
});

test('automation filters read nested JSON paths and compare typed values', () => {
  const response = '{"data":{"customer":{"status":"paid"},"items":[{"quantity":3}]}}';
  assert.equal(automationFilterValueAtPath(response, 'data.customer.status'), 'paid');
  assert.equal(automationFilterValueAtPath(response, 'data.items[0].quantity'), 3);
  assert.equal(automationFilterValueAtPath(response, 'data.__proto__.status'), undefined);
  assert.equal(matchAutomationFilterCondition('equals', 200, '200'), true);
  assert.equal(matchAutomationFilterCondition('greater_than', '522', 500), true);
  assert.equal(matchAutomationFilterCondition('contains', ['paid', 'ready'], 'ready'), true);
  assert.equal(matchAutomationFilterCondition('exists', undefined), false);
  assert.equal(matchAutomationFilterCondition('is_empty', ''), true);
});

test('custom automation matching and interactive list payload', () => {
  assert.equal(matchAutomationText('any', 'Hi', ''), true);
  assert.equal(matchAutomationText('exact', 'Hi', 'hi'), true);
  assert.equal(matchAutomationText('contains', 'Hello there', 'lo th'), true);
  assert.equal(matchAutomationText('contains', 'Hello', 'bye'), false);

  const automation = {
    enabled: true,
    channelIds: ['wa-1'],
    nodes: [{
      id: 't1',
      type: 'trigger',
      stepKey: 'incoming_message',
      config: { matchMode: 'any', matchText: '' }
    }],
    edges: []
  };
  assert.equal(customAutomationTriggerMatches(automation, 'Hi'), true);
  assert.deepEqual(
    enabledCustomAutomationsForChannel({ customAutomations: [automation] }, 'wa-1').map((item) => item.channelIds),
    [['wa-1']]
  );
  assert.equal(enabledCustomAutomationsForChannel({ customAutomations: [automation] }, 'wa-2').length, 0);

  const list = buildWhatsAppInteractiveList({
    body: 'Pick one',
    buttonLabel: 'Menu',
    rows: [
      { id: 'a', title: 'Alpha', ifMode: 'any' },
      { id: 'b', title: 'Beta', ifMode: 'exact', ifValue: 'Beta only' }
    ]
  }, 'hello');
  assert.equal(list.interactive.type, 'list');
  assert.equal(list.interactive.action.button, 'Menu');
  assert.equal(list.interactive.action.sections[0].rows.length, 1);
  assert.equal(list.interactive.action.sections[0].rows[0].title, 'Alpha');
});

test('PATCH /api/automation stores custom automations with enabled flag', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const headers = {
    Authorization: 'Bearer recovery-secret',
    Origin: 'https://chat.helixcer.com',
    'Content-Type': 'application/json'
  };
  const draft = {
    id: 'auto_draft_1',
    name: 'New custom automation',
    enabled: true,
    status: 'live',
    channelIds: ['wa-sales'],
    sessionMinutes: 45,
    sessionExpiredMessage: 'Session timed out',
    invalidReplyMessage: 'Please pick a valid option',
    disableNotifications: true,
    nodes: [{ id: 'n1', type: 'trigger', stepKey: 'message_received' }],
    edges: []
  };
  const now = '2026-01-01T00:00:00.000Z';
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-sales','Sales WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?,?, 'ws_default')`).run(now, now);

  const response = await handleRequest(new Request('https://api.chat.helixcer.com/api/automation', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ customAutomations: [draft] })
  }), env);
  assert.equal(response.status, 200, await response.clone().text());
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.equal(body.item.customAutomations.length, 1);
  assert.equal(body.item.customAutomations[0].id, 'auto_draft_1');
  assert.equal(body.item.customAutomations[0].enabled, true);
  assert.equal(body.item.customAutomations[0].status, 'on');
  assert.equal(body.item.customAutomations[0].sessionMinutes, 45);
  assert.equal(body.item.customAutomations[0].sessionExpiredMessage, 'Session timed out');
  assert.equal(body.item.customAutomations[0].invalidReplyMessage, 'Please pick a valid option');
  assert.equal(body.item.customAutomations[0].disableNotifications, true);
  assert.equal(body.item.customAutomations[0].unassignExistingMember, undefined);

  const greetingResponse = await handleRequest(new Request('https://api.chat.helixcer.com/api/automation', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      greetingEnabled: false,
      greetingMessage: 'Hello again'
    })
  }), env);
  assert.equal(greetingResponse.status, 200, await greetingResponse.clone().text());
  const greetingBody = await greetingResponse.json();
  assert.equal(greetingBody.item.greetingMessage, 'Hello again');
  assert.equal(greetingBody.item.customAutomations.length, 1);
  assert.equal(greetingBody.item.customAutomations[0].id, 'auto_draft_1');
  assert.equal(greetingBody.item.customAutomations[0].enabled, true);
  database.close();
});

test('runCustomAutomation assign_chat sets conversation assignee', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = '2026-01-01T00:00:00.000Z';
  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES ('user-agent','sub-agent','agent@example.com','Agent Ada','',1,?1,?1,?1)`).run(now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES ('mem-agent',?1,'user-agent','agent','active',?2,?2,'[]')`).run(workspaceId, now);
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-assign','Assign WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-assign','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-assign','ct-assign','wa-assign','open','','Customer',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);

  const automation = {
    id: 'auto_assign_1',
    enabled: true,
    channelIds: ['wa-assign'],
    sessionMinutes: 30,
    nodes: [
      {
        id: 'n_trigger',
        type: 'trigger',
        stepKey: 'incoming_message',
        config: { matchMode: 'any', matchText: '' }
      },
      {
        id: 'n_assign',
        type: 'action',
        stepKey: 'assign_chat',
        config: { assignee: 'agent@example.com' }
      }
    ],
    edges: [{ id: 'e1', from: 'n_trigger', to: 'n_assign' }]
  };
  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-assign',
    channel: { channelId: 'wa-assign', connectorType: 'whatsapp_cloud', name: 'Assign WhatsApp' },
    inbound: { conversationId: 'cv-assign', text: 'hello' },
    inboundText: 'hello',
    context: { contactName: 'Customer', company: '', channelName: 'Assign WhatsApp' },
    principal,
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => null,
    activeSession: null
  });

  const row = database.prepare(
    `SELECT assigned_to FROM conversations WHERE conversation_id='cv-assign' AND workspace_id=?1`
  ).get(workspaceId);
  assert.equal(row.assigned_to, 'agent@example.com');

  const event = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-assign' AND direction='internal' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.match(String(event?.text || ''), /Agent Ada/);
  database.close();
});

test('automationOutboundKeepsSession only while waiting for continuations', () => {
  const automation = {
    nodes: [
      { id: 't1', type: 'trigger', stepKey: 'incoming_message' },
      { id: 'r1', type: 'action', stepKey: 'send_reply' },
      { id: 'r2', type: 'action', stepKey: 'send_reply' },
      { id: 'l1', type: 'action', stepKey: 'send_interactive_list' },
      { id: 'a1', type: 'action', stepKey: 'assign_chat' },
      { id: 'rt1', type: 'router', stepKey: 'router' },
      { id: 'r3', type: 'action', stepKey: 'send_reply' },
      { id: 'rt2', type: 'router', stepKey: 'router' },
      { id: 'a2', type: 'action', stepKey: 'assign_chat' }
    ],
    edges: [
      { id: 'e1', from: 't1', to: 'r1' },
      { id: 'e2', from: 'r1', to: 'r2' },
      { id: 'e3', from: 'r2', to: 'a1' },
      { id: 'e4', from: 'l1', to: 'rt1' },
      { id: 'e5', from: 'rt1', to: 'r3' },
      { id: 'e6', from: 'r3', to: 'rt2' },
      { id: 'e7', from: 'rt2', to: 'a2' }
    ]
  };
  assert.equal(automationOutboundKeepsSession(automation, 'r1', 'send_reply'), true);
  assert.equal(automationOutboundKeepsSession(automation, 'r2', 'send_reply'), false);
  assert.equal(automationOutboundKeepsSession(automation, 'l1', 'send_interactive_list'), true);
  assert.equal(automationOutboundKeepsSession(automation, 'r3', 'send_reply'), false);
});

test('expireAutomationSessions sends expired reply without waiting for inbound', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  const inboundAt = new Date(Date.now() - 60_000).toISOString();
  const expiredAt = new Date(Date.now() - 5_000).toISOString();

  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-expire','Expire WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-expire','Expire Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-expire',?1,'ct-expire','whatsapp','919999000111','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-expire',?1,'id-expire','wa-expire','919999000111','{}',1,?2,?2,?3,?2,?2)`)
    .run(workspaceId, now, inboundAt);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-expire','ct-expire','wa-expire','open','','Expire Customer',?1,0,'[]','{}',?1,?1,?2,'id-expire')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-in-expire','cv-expire','ct-expire','wa-expire','id-expire','inbound','text','hi',
      'prov-in','delivered',?1,'{}','',?2)`).run(inboundAt, workspaceId);

  const automation = {
    id: 'auto_expire_1',
    name: 'Test',
    enabled: true,
    channelIds: ['wa-expire'],
    sessionMinutes: 1,
    sessionExpiredMessage: 'Session timed out. Please start again.',
    nodes: [
      { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
      { id: 'n_ask', type: 'action', stepKey: 'send_reply', config: { message: 'Pick next' } },
      { id: 'n_done', type: 'action', stepKey: 'send_reply', config: { message: 'Done' } }
    ],
    edges: [
      { id: 'e1', from: 'n_trigger', to: 'n_ask' },
      { id: 'e2', from: 'n_ask', to: 'n_done' }
    ]
  };
  database.prepare(`INSERT INTO workspace_automation_settings
      (workspace_id,greeting_enabled,greeting_message,greeting_interval_hours,ooo_enabled,ooo_message,
       ooo_timezone,ooo_start_time,ooo_end_time,updated_at,updated_by,greeting_channel_ids_json,
       ooo_channel_ids_json,custom_automations_json)
    VALUES (?1,0,'',24,0,'','Asia/Kolkata','18:00','09:00',?2,'test','[]','[]',?3)`)
    .run(workspaceId, now, JSON.stringify([automation]));
  database.prepare(`INSERT INTO automation_sessions
      (session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at)
    VALUES ('sess-expire',?1,'cv-expire','auto_expire_1','n_ask',?2,?3,?3)`)
    .run(workspaceId, expiredAt, inboundAt);

  const result = await expireAutomationSessions(env);
  assert.equal(result.expired, 1);

  const session = database.prepare(
    `SELECT session_id FROM automation_sessions WHERE conversation_id='cv-expire'`
  ).get();
  assert.equal(session, undefined);

  const outbound = database.prepare(
    `SELECT text, sender_name FROM messages WHERE conversation_id='cv-expire' AND direction='outbound' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.equal(outbound?.text, 'Session timed out. Please start again.');
  assert.equal(outbound?.sender_name, 'Automation - Test');
  const expiredChat = database.prepare(
    `SELECT status, assigned_to FROM conversations WHERE conversation_id='cv-expire'`
  ).get();
  assert.equal(expiredChat.status, 'closed');
  assert.equal(expiredChat.assigned_to, '');

  const log = database.prepare(
    `SELECT rule_type FROM automation_send_log WHERE conversation_id='cv-expire' AND rule_type LIKE 'custom-expired:%'`
  ).get();
  assert.ok(log?.rule_type);

  // Second sweep must not resend the same session.
  const again = await expireAutomationSessions(env);
  assert.equal(again.expired, 0);
  const outboundCount = database.prepare(
    `SELECT count(*) AS count FROM messages WHERE conversation_id='cv-expire' AND direction='outbound'`
  ).get().count;
  assert.equal(outboundCount, 1);

  // A later restart (new session id) must be allowed to send expired again,
  // even if an earlier expired log exists for this conversation + automation.
  const laterExpiredAt = new Date(Date.now() - 1_000).toISOString();
  database.prepare(`INSERT INTO automation_sessions
      (session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at)
    VALUES ('sess-expire-2',?1,'cv-expire','auto_expire_1','n_ask',?2,?3,?3)`)
    .run(workspaceId, laterExpiredAt, now);
  const second = await expireAutomationSessions(env);
  assert.equal(second.expired, 1);
  const outboundCount2 = database.prepare(
    `SELECT count(*) AS count FROM messages WHERE conversation_id='cv-expire' AND direction='outbound'`
  ).get().count;
  assert.equal(outboundCount2, 2);
  const expiredLogs = database.prepare(
    `SELECT count(*) AS count FROM automation_send_log
     WHERE conversation_id='cv-expire' AND rule_type LIKE 'custom-expired:%'`
  ).get().count;
  assert.equal(expiredLogs, 2);
  database.close();
});

test('invalid automation outbound resets session expires_at and keeps session_id', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  const inboundAt = new Date(Date.now() - 60_000).toISOString();
  const originalExpires = new Date(Date.now() + 60_000).toISOString();

  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-reset','Reset WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-reset','Reset Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-reset',?1,'ct-reset','whatsapp','919999000333','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-reset',?1,'id-reset','wa-reset','919999000333','{}',1,?2,?2,?3,?2,?2)`)
    .run(workspaceId, now, inboundAt);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-reset','ct-reset','wa-reset','open','','Reset Customer',?1,0,'[]','{}',?1,?1,?2,'id-reset')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-in-reset','cv-reset','ct-reset','wa-reset','id-reset','inbound','text','hi',
      'prov-in','delivered',?1,'{}','',?2)`).run(inboundAt, workspaceId);

  const automation = {
    id: 'auto_reset_1',
    enabled: true,
    channelIds: ['wa-reset'],
    sessionMinutes: 10,
    invalidReplyMessage: 'Please pick from the list',
    sessionExpiredMessage: 'Expired',
    nodes: [
      { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
      {
        id: 'n_list',
        type: 'action',
        stepKey: 'send_interactive_list',
        config: {
          body: 'Pick one',
          buttonLabel: 'Options',
          rows: [{ id: 'opt_a', title: 'Option A' }]
        }
      }
    ],
    edges: [{ id: 'e1', from: 'n_trigger', to: 'n_list' }]
  };
  database.prepare(`INSERT INTO automation_sessions
      (session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at)
    VALUES ('sess-reset',?1,'cv-reset','auto_reset_1','n_list',?2,?3,?3)`)
    .run(workspaceId, originalExpires, inboundAt);

  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };
  const beforeMs = Date.now();
  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-reset',
    channel: { channelId: 'wa-reset', connectorType: 'whatsapp_cloud', name: 'Reset WhatsApp' },
    inbound: { conversationId: 'cv-reset', text: 'not-a-list-choice' },
    inboundText: 'not-a-list-choice',
    context: { contactName: 'Reset Customer', company: '', channelName: 'Reset WhatsApp' },
    principal,
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => ({ messageId: 'msg-invalid' }),
    activeSession: {
      session_id: 'sess-reset',
      automation_id: 'auto_reset_1',
      waiting_node_id: 'n_list',
      expires_at: originalExpires
    }
  });
  const afterMs = Date.now();

  const session = database.prepare(
    `SELECT session_id, expires_at, waiting_node_id FROM automation_sessions WHERE conversation_id='cv-reset'`
  ).get();
  assert.equal(session?.session_id, 'sess-reset');
  assert.equal(session?.waiting_node_id, 'n_list');
  const expiresMs = Date.parse(String(session?.expires_at || ''));
  assert.ok(Number.isFinite(expiresMs));
  // Window restarts from the invalid outbound (~10 minutes from now).
  assert.ok(expiresMs >= beforeMs + (9 * 60 * 1000));
  assert.ok(expiresMs <= afterMs + (11 * 60 * 1000));
  assert.notEqual(session.expires_at, originalExpires);
  database.close();
});

test('runCustomAutomation terminal send_reply finalizes without session', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  const inboundAt = new Date(Date.now() - 60_000).toISOString();

  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-final','Final WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-final','Final Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-final',?1,'ct-final','whatsapp','919999000222','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-final',?1,'id-final','wa-final','919999000222','{}',1,?2,?2,?3,?2,?2)`)
    .run(workspaceId, now, inboundAt);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-final','ct-final','wa-final','open','','Final Customer',?1,0,'[]','{}',?1,?1,?2,'id-final')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-in-final','cv-final','ct-final','wa-final','id-final','inbound','text','hi',
      'prov-in','delivered',?1,'{}','',?2)`).run(inboundAt, workspaceId);

  const automation = {
    id: 'auto_final_1',
    name: 'Test',
    enabled: true,
    channelIds: ['wa-final'],
    sessionMinutes: 30,
    sessionExpiredMessage: 'Should not send',
    nodes: [
      { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
      { id: 'n_bye', type: 'action', stepKey: 'send_reply', config: { message: 'Thanks, done.' } }
    ],
    edges: [{ id: 'e1', from: 'n_trigger', to: 'n_bye' }]
  };
  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-final',
    channel: { channelId: 'wa-final', connectorType: 'whatsapp_cloud', name: 'Final WhatsApp' },
    inbound: { conversationId: 'cv-final', text: 'hello' },
    inboundText: 'hello',
    context: { contactName: 'Final Customer', company: '', channelName: 'Final WhatsApp' },
    principal,
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => null,
    activeSession: null
  });

  const session = database.prepare(
    `SELECT session_id FROM automation_sessions WHERE conversation_id='cv-final'`
  ).get();
  assert.equal(session, undefined);
  const finished = database.prepare(
    `SELECT status, assigned_to FROM conversations WHERE conversation_id='cv-final'`
  ).get();
  assert.equal(finished.status, 'closed');
  assert.equal(finished.assigned_to, '');
  const outbound = database.prepare(
    `SELECT sender_name FROM messages WHERE conversation_id='cv-final' AND direction='outbound' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.equal(outbound?.sender_name, 'Automation - Test');
  database.close();
});

test('router path final step finishes session so next inbound starts fresh', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  const inboundAt = new Date(Date.now() - 60_000).toISOString();
  const finishLogs = [];

  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-path','Path WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-path','Path Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-path',?1,'ct-path','whatsapp','919999000444','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-path',?1,'id-path','wa-path','919999000444','{}',1,?2,?2,?3,?2,?2)`)
    .run(workspaceId, now, inboundAt);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-path','ct-path','wa-path','open','','Path Customer',?1,0,'[]','{}',?1,?1,?2,'id-path')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-in-path','cv-path','ct-path','wa-path','id-path','inbound','text','hi',
      'prov-in','delivered',?1,'{}','',?2)`).run(inboundAt, workspaceId);
  database.prepare(`INSERT INTO automation_sessions
      (session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at)
    VALUES ('sess-path',?1,'cv-path','auto_path_1','n_list',?2,?3,?3)`)
    .run(workspaceId, new Date(Date.now() + 600_000).toISOString(), inboundAt);

  const automation = {
    id: 'auto_path_1',
    enabled: true,
    channelIds: ['wa-path'],
    sessionMinutes: 10,
    sessionExpiredMessage: 'Expired',
    invalidReplyMessage: 'Invalid',
    nodes: [
      { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
      {
        id: 'n_list',
        type: 'action',
        stepKey: 'send_interactive_list',
        config: {
          body: 'Pick',
          buttonLabel: 'Options',
          rows: [{ id: 'row_1', title: 'Option1' }, { id: 'row_2', title: 'Option2' }]
        }
      },
      { id: 'n_router', type: 'router', stepKey: 'router', config: { note: 'paths' } },
      { id: 'n_done', type: 'action', stepKey: 'send_reply', config: { message: 'Thank you' } }
    ],
    edges: [
      { id: 'e1', from: 'n_trigger', to: 'n_list' },
      { id: 'e2', from: 'n_list', to: 'n_router' },
      { id: 'e3', from: 'n_router', to: 'n_done' }
    ]
  };
  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-path',
    channel: { channelId: 'wa-path', connectorType: 'whatsapp_cloud', name: 'Path WhatsApp' },
    inbound: {
      conversationId: 'cv-path',
      text: 'Option1',
      listReplyId: 'row_1',
      listReplyTitle: 'Option1'
    },
    inboundText: 'Option1',
    context: { contactName: 'Path Customer', company: '', channelName: 'Path WhatsApp' },
    principal,
    automation,
    logAutomationSend: async (ruleType, messageId) => {
      finishLogs.push({ ruleType, messageId });
      const dayKey = now.slice(0, 10);
      database.prepare(`INSERT INTO automation_send_log
          (log_id,workspace_id,conversation_id,rule_type,message_id,sent_at,day_key)
        VALUES (?1,?2,?3,?4,?5,?6,?7)`)
        .run(crypto.randomUUID(), workspaceId, 'cv-path', ruleType, messageId || '', now, dayKey);
    },
    sendAutomation: async () => null,
    activeSession: {
      session_id: 'sess-path',
      automation_id: 'auto_path_1',
      waiting_node_id: 'n_list',
      expires_at: new Date(Date.now() + 600_000).toISOString()
    }
  });

  const outbound = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-path' AND direction='outbound' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.equal(outbound?.text, 'Thank you');

  const session = database.prepare(
    `SELECT session_id FROM automation_sessions WHERE conversation_id='cv-path'`
  ).get();
  assert.equal(session, undefined);

  assert.ok(finishLogs.some((item) => String(item.ruleType || '').startsWith('custom-finished:')));
  database.close();
});

test('nested routers: any final leaf finishes and skips sibling waits', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  const inboundAt = new Date(Date.now() - 60_000).toISOString();
  const finishLogs = [];

  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-multi','Multi WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-multi','Multi Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-multi',?1,'ct-multi','whatsapp','919999000555','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-multi',?1,'id-multi','wa-multi','919999000555','{}',1,?2,?2,?3,?2,?2)`)
    .run(workspaceId, now, inboundAt);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-multi','ct-multi','wa-multi','open','','Multi Customer',?1,0,'[]','{}',?1,?1,?2,'id-multi')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-in-multi','cv-multi','ct-multi','wa-multi','id-multi','inbound','text','hi',
      'prov-in','delivered',?1,'{}','',?2)`).run(inboundAt, workspaceId);
  database.prepare(`INSERT INTO automation_sessions
      (session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at)
    VALUES ('sess-multi',?1,'cv-multi','auto_multi_1','n_list',?2,?3,?3)`)
    .run(workspaceId, new Date(Date.now() + 600_000).toISOString(), inboundAt);

  // list → router1 → router2 → final reply, with a sibling list that must NOT keep the session
  // once the final leaf on the other nested path runs first.
  const automation = {
    id: 'auto_multi_1',
    enabled: true,
    channelIds: ['wa-multi'],
    sessionMinutes: 10,
    nodes: [
      { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
      {
        id: 'n_list',
        type: 'action',
        stepKey: 'send_interactive_list',
        config: {
          body: 'Pick',
          buttonLabel: 'Options',
          rows: [{ id: 'row_1', title: 'Option1' }]
        }
      },
      { id: 'n_router1', type: 'router', stepKey: 'router', config: {} },
      { id: 'n_router2', type: 'router', stepKey: 'router', config: {} },
      { id: 'n_done', type: 'action', stepKey: 'send_reply', config: { message: 'Path complete' } },
      {
        id: 'n_sibling_list',
        type: 'action',
        stepKey: 'send_interactive_list',
        config: {
          body: 'Should not send',
          buttonLabel: 'No',
          rows: [{ id: 'row_x', title: 'X' }]
        }
      }
    ],
    edges: [
      { id: 'e1', from: 'n_trigger', to: 'n_list' },
      { id: 'e2', from: 'n_list', to: 'n_router1' },
      { id: 'e3', from: 'n_router1', to: 'n_router2' },
      { id: 'e4', from: 'n_router1', to: 'n_sibling_list' },
      { id: 'e5', from: 'n_router2', to: 'n_done' }
    ]
  };
  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-multi',
    channel: { channelId: 'wa-multi', connectorType: 'whatsapp_cloud', name: 'Multi WhatsApp' },
    inbound: {
      conversationId: 'cv-multi',
      text: 'Option1',
      listReplyId: 'row_1',
      listReplyTitle: 'Option1'
    },
    inboundText: 'Option1',
    context: { contactName: 'Multi Customer', company: '', channelName: 'Multi WhatsApp' },
    principal,
    automation,
    logAutomationSend: async (ruleType, messageId) => {
      finishLogs.push({ ruleType, messageId });
      database.prepare(`INSERT INTO automation_send_log
          (log_id,workspace_id,conversation_id,rule_type,message_id,sent_at,day_key)
        VALUES (?1,?2,?3,?4,?5,?6,?7)`)
        .run(crypto.randomUUID(), workspaceId, 'cv-multi', ruleType, messageId || '', now, now.slice(0, 10));
    },
    sendAutomation: async () => null,
    activeSession: {
      session_id: 'sess-multi',
      automation_id: 'auto_multi_1',
      waiting_node_id: 'n_list',
      expires_at: new Date(Date.now() + 600_000).toISOString()
    }
  });

  const outbound = database.prepare(
    `SELECT text, message_type FROM messages
     WHERE conversation_id='cv-multi' AND direction='outbound' ORDER BY timestamp DESC`
  ).all();
  assert.equal(outbound[0]?.text, 'Path complete');
  assert.equal(outbound.length, 1);

  const session = database.prepare(
    `SELECT session_id FROM automation_sessions WHERE conversation_id='cv-multi'`
  ).get();
  assert.equal(session, undefined);
  assert.ok(finishLogs.some((item) => String(item.ruleType || '').startsWith('custom-finished:')));
  database.close();
});

test('pickAvailableMemberForRole chooses the least-loaded active teammate', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = '2026-01-01T00:00:00.000Z';

  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES ('user-busy','sub-busy','busy@example.com','Busy Agent','',1,?1,?1,?1),
           ('user-free','sub-free','free@example.com','Free Agent','',1,?1,?1,?1)`).run(now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES ('mem-busy',?1,'user-busy','agent','active',?2,?2,'[]'),
           ('mem-free',?1,'user-free','agent','active',?2,?2,'[]')`).run(workspaceId, now);
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-role','Role WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-busy','Busy Contact','','[]',?1,?1,?2),
           ('ct-free','Free Contact','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-busy','ct-busy','wa-role','open','busy@example.com','Busy',?1,0,'[]','{}',?1,?1,?2,''),
           ('cv-target','ct-free','wa-role','open','','Target',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);

  const picked = await pickAvailableMemberForRole(env, workspaceId, 'agent');
  assert.equal(picked.email, 'free@example.com');
  assert.equal(picked.openCount, 0);
  database.close();
});

test('runCustomAutomation assign_chat role mode assigns available member', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = '2026-01-01T00:00:00.000Z';

  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES ('user-role','sub-role','role.agent@example.com','Role Agent','',1,?1,?1,?1)`).run(now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES ('mem-role',?1,'user-role','agent','active',?2,?2,'[]')`).run(workspaceId, now);
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-role-assign','Role Assign WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-role-assign','Role Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-role-assign','ct-role-assign','wa-role-assign','open','','Role Customer',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);

  const automation = {
    id: 'auto_role_assign_1',
    enabled: true,
    channelIds: ['wa-role-assign'],
    sessionMinutes: 30,
    nodes: [
      {
        id: 'n_trigger',
        type: 'trigger',
        stepKey: 'incoming_message',
        config: { matchMode: 'any', matchText: '' }
      },
      {
        id: 'n_assign',
        type: 'action',
        stepKey: 'assign_chat',
        config: { assignMode: 'role', assigneeRole: 'agent' }
      }
    ],
    edges: [{ id: 'e1', from: 'n_trigger', to: 'n_assign' }]
  };
  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-role-assign',
    channel: { channelId: 'wa-role-assign', connectorType: 'whatsapp_cloud', name: 'Role Assign WhatsApp' },
    inbound: { conversationId: 'cv-role-assign', text: 'hello' },
    inboundText: 'hello',
    context: { contactName: 'Role Customer', company: '', channelName: 'Role Assign WhatsApp' },
    principal,
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => null,
    activeSession: null
  });

  const row = database.prepare(
    `SELECT assigned_to FROM conversations WHERE conversation_id='cv-role-assign' AND workspace_id=?1`
  ).get(workspaceId);
  assert.equal(row.assigned_to, 'role.agent@example.com');
  database.close();
});

test('runCustomAutomation assigns a new session chat to the automation', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = '2026-01-01T00:00:00.000Z';
  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES ('user-unassign','sub-unassign','agent@example.com','Agent Ada','',1,?1,?1,?1)`).run(now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES ('mem-unassign',?1,'user-unassign','agent','active',?2,?2,'[]')`).run(workspaceId, now);
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-unassign','Unassign WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-unassign','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-unassign','ct-unassign','wa-unassign','open','agent@example.com','Customer',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);

  const automation = {
    id: 'auto_unassign_1',
    name: 'Support bot',
    enabled: true,
    channelIds: ['wa-unassign'],
    sessionMinutes: 30,
    nodes: [
      {
        id: 'n_trigger',
        type: 'trigger',
        stepKey: 'incoming_message',
        config: { matchMode: 'any', matchText: '' }
      }
    ],
    edges: []
  };
  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-unassign',
    channel: { channelId: 'wa-unassign', connectorType: 'whatsapp_cloud', name: 'Unassign WhatsApp' },
    inbound: { conversationId: 'cv-unassign', text: 'hello' },
    inboundText: 'hello',
    context: { contactName: 'Customer', company: '', channelName: 'Unassign WhatsApp' },
    principal,
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => null,
    activeSession: null
  });

  const row = database.prepare(
    `SELECT assigned_to FROM conversations WHERE conversation_id='cv-unassign' AND workspace_id=?1`
  ).get(workspaceId);
  assert.equal(row.assigned_to, 'Support bot');
  const event = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-unassign' AND direction='internal' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.equal(String(event?.text || ''), 'Chat assigned to Automation - Support bot.');
  database.close();
});

test('runCustomAutomation assigns the automation then assign_chat notifies the member', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = '2026-01-01T00:00:00.000Z';
  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES ('user-reassign','sub-reassign','agent@example.com','Agent Ada','',1,?1,?1,?1)`).run(now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES ('mem-reassign',?1,'user-reassign','agent','active',?2,?2,'[]')`).run(workspaceId, now);
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-reassign','Reassign WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-reassign','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-reassign','ct-reassign','wa-reassign','open','agent@example.com','Customer',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);

  const automation = {
    id: 'auto_reassign_1',
    name: 'Support bot',
    enabled: true,
    channelIds: ['wa-reassign'],
    sessionMinutes: 30,
    nodes: [
      {
        id: 'n_trigger',
        type: 'trigger',
        stepKey: 'incoming_message',
        config: { matchMode: 'any', matchText: '' }
      },
      {
        id: 'n_assign',
        type: 'action',
        stepKey: 'assign_chat',
        config: { assignee: 'agent@example.com' }
      }
    ],
    edges: [{ id: 'e1', from: 'n_trigger', to: 'n_assign' }]
  };
  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-reassign',
    channel: { channelId: 'wa-reassign', connectorType: 'whatsapp_cloud', name: 'Reassign WhatsApp' },
    inbound: { conversationId: 'cv-reassign', text: 'hello' },
    inboundText: 'hello',
    context: { contactName: 'Customer', company: '', channelName: 'Reassign WhatsApp' },
    principal,
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => null,
    activeSession: null
  });

  const row = database.prepare(
    `SELECT assigned_to FROM conversations WHERE conversation_id='cv-reassign' AND workspace_id=?1`
  ).get(workspaceId);
  assert.equal(row.assigned_to, 'agent@example.com');
  const events = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-reassign' AND direction='internal' ORDER BY timestamp ASC`
  ).all();
  assert.equal(events.length >= 2, true);
  assert.match(String(events[0]?.text || ''), /Support bot/);
  assert.match(String(events.at(-1)?.text || ''), /Agent Ada/);
  database.close();
});

test('runCustomAutomation continuing session does not unassign a later member', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = '2026-01-01T00:00:00.000Z';
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-continue','Continue WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-continue','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-continue','ct-continue','wa-continue','open','agent@example.com','Customer',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);

  const automation = {
    id: 'auto_continue_1',
    name: 'Support bot',
    enabled: true,
    invalidReplyMessage: 'Please choose again',
    channelIds: ['wa-continue'],
    sessionMinutes: 30,
    nodes: [
      {
        id: 'n_trigger',
        type: 'trigger',
        stepKey: 'incoming_message',
        config: { matchMode: 'any', matchText: '' }
      },
      {
        id: 'n_reply',
        type: 'action',
        stepKey: 'send_reply',
        config: { message: 'Pick an option' }
      }
    ],
    edges: [{ id: 'e1', from: 'n_trigger', to: 'n_reply' }]
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-continue',
    channel: { channelId: 'wa-continue', connectorType: 'whatsapp_cloud', name: 'Continue WhatsApp' },
    inbound: { conversationId: 'cv-continue', text: 'still here' },
    inboundText: 'still here',
    context: { contactName: 'Customer', company: '', channelName: 'Continue WhatsApp' },
    principal: {
      authType: 'automation',
      user: { userId: 'automation', email: '', displayName: 'Automation' },
      workspace: { workspaceId }
    },
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => null,
    activeSession: {
      automation_id: 'auto_continue_1',
      waiting_node_id: 'n_reply',
      expires_at: new Date(Date.now() + 60_000).toISOString()
    }
  });

  const row = database.prepare(
    `SELECT assigned_to FROM conversations WHERE conversation_id='cv-continue' AND workspace_id=?1`
  ).get(workspaceId);
  assert.equal(row.assigned_to, 'agent@example.com');
  database.close();
});

test('list reply sends handoff message and assigns the member in the same turn', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  const inboundAt = new Date(Date.now() - 60_000).toISOString();

  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES ('user-handoff','sub-handoff','agent@example.com','Agent Ada','',1,?1,?1,?1)`).run(now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES ('mem-handoff',?1,'user-handoff','agent','active',?2,?2,'[]')`).run(workspaceId, now);
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-handoff','Handoff WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-handoff','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-handoff',?1,'ct-handoff','whatsapp','919999000555','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-handoff',?1,'id-handoff','wa-handoff','919999000555','{}',1,?2,?2,?3,?2,?2)`)
    .run(workspaceId, now, inboundAt);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-handoff','ct-handoff','wa-handoff','open','Test','Customer',?1,0,'[]','{}',?1,?1,?2,'id-handoff')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-in-handoff','cv-handoff','ct-handoff','wa-handoff','id-handoff','inbound','interactive','Option2',
      'prov-in','delivered',?1,'{}','',?2)`).run(inboundAt, workspaceId);
  database.prepare(`INSERT INTO automation_sessions
      (session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at)
    VALUES ('sess-handoff',?1,'cv-handoff','auto_handoff_1','n_list',?2,?3,?3)`)
    .run(workspaceId, new Date(Date.now() + 180_000).toISOString(), inboundAt);

  const automation = {
    id: 'auto_handoff_1',
    name: 'Test',
    enabled: true,
    channelIds: ['wa-handoff'],
    sessionMinutes: 3,
    nodes: [
      { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
      {
        id: 'n_list',
        type: 'action',
        stepKey: 'send_interactive_list',
        config: {
          body: 'Welcome',
          buttonLabel: 'Choose from the list',
          rows: [{ id: 'row_1', title: 'Option1' }, { id: 'row_2', title: 'Option2' }]
        }
      },
      { id: 'n_reply', type: 'action', stepKey: 'send_reply', config: { message: 'Connecting to an agent' } },
      {
        id: 'n_assign',
        type: 'action',
        stepKey: 'assign_chat',
        config: { assignMode: 'member', assignee: 'agent@example.com' }
      }
    ],
    edges: [
      { id: 'e1', from: 'n_trigger', to: 'n_list' },
      { id: 'e2', from: 'n_list', to: 'n_reply' },
      { id: 'e3', from: 'n_reply', to: 'n_assign' }
    ]
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-handoff',
    channel: { channelId: 'wa-handoff', connectorType: 'whatsapp_cloud', name: 'Handoff WhatsApp' },
    inbound: {
      conversationId: 'cv-handoff',
      text: 'Option2',
      listReplyId: 'row_2',
      listReplyTitle: 'Option2'
    },
    inboundText: 'Option2',
    context: { contactName: 'Customer', company: '', channelName: 'Handoff WhatsApp' },
    principal: {
      authType: 'automation',
      user: { userId: 'automation', email: '', displayName: 'Automation' },
      workspace: { workspaceId }
    },
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => null,
    activeSession: {
      session_id: 'sess-handoff',
      automation_id: 'auto_handoff_1',
      waiting_node_id: 'n_list',
      expires_at: new Date(Date.now() + 180_000).toISOString()
    }
  });

  const outbound = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-handoff' AND direction='outbound' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.equal(outbound?.text, 'Connecting to an agent');

  const row = database.prepare(
    `SELECT status, assigned_to FROM conversations WHERE conversation_id='cv-handoff' AND workspace_id=?1`
  ).get(workspaceId);
  assert.equal(row.assigned_to, 'agent@example.com');
  assert.equal(row.status, 'open');

  const event = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-handoff' AND direction='internal' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.match(String(event?.text || ''), /Agent Ada/);

  const session = database.prepare(
    `SELECT session_id FROM automation_sessions WHERE conversation_id='cv-handoff'`
  ).get();
  assert.equal(session, undefined);
  database.close();
});

test('customer messages stay with the assigned member until the chat is closed', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();

  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES ('user-hold','sub-hold','agent@example.com','Agent Ada','',1,?1,?1,?1)`).run(now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES ('mem-hold',?1,'user-hold','agent','active',?2,?2,'[]')`).run(workspaceId, now);
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-hold','Hold WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-hold','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-hold',?1,'ct-hold','whatsapp','919999000666','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-hold',?1,'id-hold','wa-hold','919999000666','{}',1,?2,?2,?2,?2,?2)`)
    .run(workspaceId, now);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-hold','ct-hold','wa-hold','open','agent@example.com','Customer',?1,0,'[]','{}',?1,?1,?2,'id-hold')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO workspace_automation_settings
      (workspace_id,greeting_enabled,greeting_message,greeting_interval_hours,ooo_enabled,ooo_message,
       ooo_timezone,ooo_start_time,ooo_end_time,updated_at,updated_by,greeting_channel_ids_json,
       ooo_channel_ids_json,custom_automations_json)
    VALUES (?1,0,'',24,0,'','Asia/Kolkata','18:00','09:00',?2,'test','[]','[]',?3)`)
    .run(workspaceId, now, JSON.stringify([{
      id: 'auto_hold_1',
      name: 'Test',
      enabled: true,
      channelIds: ['wa-hold'],
      sessionMinutes: 3,
      nodes: [
        { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
        { id: 'n_reply', type: 'action', stepKey: 'send_reply', config: { message: 'Welcome back' } }
      ],
      edges: [{ id: 'e1', from: 'n_trigger', to: 'n_reply' }]
    }]));

  await maybeRunAutomationReplies(env, {
    workspaceId,
    channelId: 'wa-hold',
    connectorType: 'whatsapp_cloud',
    name: 'Hold WhatsApp'
  }, {
    conversationId: 'cv-hold',
    messageId: 'msg-hold',
    text: 'Hi'
  });

  const held = database.prepare(
    `SELECT assigned_to FROM conversations WHERE conversation_id='cv-hold'`
  ).get();
  assert.equal(held.assigned_to, 'agent@example.com');
  const outboundWhileAssigned = database.prepare(
    `SELECT count(*) AS count FROM messages WHERE conversation_id='cv-hold' AND direction='outbound'`
  ).get();
  assert.equal(outboundWhileAssigned.count, 0);

  database.prepare(`UPDATE conversations SET assigned_to='Test', status='open'
    WHERE conversation_id='cv-hold'`).run();
  await maybeRunAutomationReplies(env, {
    workspaceId,
    channelId: 'wa-hold',
    connectorType: 'whatsapp_cloud',
    name: 'Hold WhatsApp'
  }, {
    conversationId: 'cv-hold',
    messageId: 'msg-hold-assigned-bot',
    text: 'Hi'
  });
  const outboundWhileAutomationAssigned = database.prepare(
    `SELECT count(*) AS count FROM messages WHERE conversation_id='cv-hold' AND direction='outbound'`
  ).get();
  assert.equal(outboundWhileAutomationAssigned.count, 0);

  database.prepare(`UPDATE conversations SET assigned_to='', status='open'
    WHERE conversation_id='cv-hold'`).run();
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-hold-in','cv-hold','ct-hold','wa-hold','id-hold','inbound','text','Hi',
      'prov-hold','delivered',?1,'{}','',?2)`).run(now, workspaceId);

  await maybeRunAutomationReplies(env, {
    workspaceId,
    channelId: 'wa-hold',
    connectorType: 'whatsapp_cloud',
    name: 'Hold WhatsApp'
  }, {
    conversationId: 'cv-hold',
    messageId: 'msg-hold-2',
    text: 'Hi'
  });

  const restarted = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-hold' AND direction='outbound' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.equal(restarted?.text, 'Welcome back');
  database.close();
});

test('live inbound messages are marked read while custom automation owns the chat', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  const channel = {
    workspaceId,
    channelId: 'wa-read',
    connectorType: 'whatsapp_cloud',
    name: 'Read WhatsApp'
  };

  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES ('user-read','sub-read','agent@example.com','Agent Ada','',1,?1,?1,?1)`).run(now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES ('mem-read',?1,'user-read','agent','active',?2,?2,'[]')`).run(workspaceId, now);
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-read','Read WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-read','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-read',?1,'ct-read','whatsapp','919999000777','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-read',?1,'id-read','wa-read','919999000777','{}',1,?2,?2,?2,?2,?2)`)
    .run(workspaceId, now);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-read','ct-read','wa-read','open','','Customer',?1,0,'[]','{}',?1,?1,?2,'id-read')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO workspace_automation_settings
      (workspace_id,greeting_enabled,greeting_message,greeting_interval_hours,ooo_enabled,ooo_message,
       ooo_timezone,ooo_start_time,ooo_end_time,updated_at,updated_by,greeting_channel_ids_json,
       ooo_channel_ids_json,custom_automations_json)
    VALUES (?1,0,'',24,0,'','Asia/Kolkata','18:00','09:00',?2,'test','[]','[]',?3)`)
    .run(workspaceId, now, JSON.stringify([{
      id: 'auto_read_1',
      name: 'Read bot',
      enabled: true,
      channelIds: ['wa-read'],
      sessionMinutes: 3,
      nodes: [
        { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'exact', matchText: 'Hi' } },
        { id: 'n_reply', type: 'action', stepKey: 'send_reply', config: { message: 'Hello from automation' } }
      ],
      edges: [{ id: 'e1', from: 'n_trigger', to: 'n_reply' }]
    }]));

  const started = await storeLiveInbound(env, channel, {
    channelProfileId: '919999000777',
    text: 'Hi',
    providerMessageId: 'prov-read-1',
    timestamp: now,
    messageType: 'text',
    displayName: 'Customer'
  }, {});
  assert.equal(started.conversation.unreadCount, 0);
  assert.equal(database.prepare(`SELECT unread_count FROM conversations WHERE conversation_id='cv-read'`).get().unread_count, 0);

  database.prepare(`UPDATE conversations SET assigned_to='agent@example.com', unread_count=0
    WHERE conversation_id='cv-read'`).run();
  database.prepare(`DELETE FROM automation_sessions WHERE conversation_id='cv-read'`).run();
  const memberHeld = await storeLiveInbound(env, channel, {
    channelProfileId: '919999000777',
    text: 'Hi',
    providerMessageId: 'prov-read-2',
    timestamp: new Date().toISOString(),
    messageType: 'text',
    displayName: 'Customer'
  }, {});
  assert.equal(memberHeld.conversation.unreadCount, 1);
  assert.equal(database.prepare(`SELECT unread_count FROM conversations WHERE conversation_id='cv-read'`).get().unread_count, 1);

  database.prepare(`UPDATE conversations SET assigned_to='', unread_count=0
    WHERE conversation_id='cv-read'`).run();
  const unmatched = await storeLiveInbound(env, channel, {
    channelProfileId: '919999000777',
    text: 'Need pricing',
    providerMessageId: 'prov-read-3',
    timestamp: new Date().toISOString(),
    messageType: 'text',
    displayName: 'Customer'
  }, {});
  assert.equal(unmatched.conversation.unreadCount, 1);

  database.prepare(`UPDATE conversations SET assigned_to='Read bot', unread_count=2
    WHERE conversation_id='cv-read'`).run();
  const sessionNow = new Date().toISOString();
  database.prepare(`INSERT INTO automation_sessions
      (session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at)
    VALUES ('sess-read',?1,'cv-read','auto_read_1','n_reply',?2,?3,?3)`)
    .run(workspaceId, new Date(Date.now() + 60_000).toISOString(), sessionNow);
  const continued = await storeLiveInbound(env, channel, {
    channelProfileId: '919999000777',
    text: 'Still here',
    providerMessageId: 'prov-read-4',
    timestamp: new Date().toISOString(),
    messageType: 'text',
    displayName: 'Customer'
  }, {});
  assert.equal(continued.conversation.unreadCount, 0);
  assert.equal(database.prepare(`SELECT unread_count FROM conversations WHERE conversation_id='cv-read'`).get().unread_count, 0);
  database.close();
});

test('chat history labels automation messages and assignment with the automation name', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = '2026-01-01T00:00:00.000Z';
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-label','Label WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-label','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-label','ct-label','wa-label','closed','','Customer',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO workspace_automation_settings
      (workspace_id,greeting_enabled,greeting_message,greeting_interval_hours,ooo_enabled,ooo_message,
       ooo_timezone,ooo_start_time,ooo_end_time,updated_at,updated_by,greeting_channel_ids_json,
       ooo_channel_ids_json,custom_automations_json)
    VALUES (?1,0,'',24,0,'','Asia/Kolkata','18:00','09:00',?2,'test','[]','[]',?3)`)
    .run(workspaceId, now, JSON.stringify([{
      id: 'auto_label_1',
      name: 'Test',
      enabled: true,
      channelIds: ['wa-label'],
      nodes: [],
      edges: []
    }]));
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id,sender_login,sender_name)
    VALUES ('msg-auto','cv-label','ct-label','wa-label','','outbound','text','Welcome',
      'prov-auto','read',?1,'{"senderName":"Automation"}','',?2,'agent','Automation')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO automation_send_log
      (log_id,workspace_id,conversation_id,rule_type,message_id,sent_at,day_key)
    VALUES ('log-auto',?1,'cv-label','custom:auto_label_1','msg-auto',?2,'2026-01-01')`)
    .run(workspaceId, now);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id,sender_login,sender_name)
    VALUES ('msg-assign','cv-label','ct-label','wa-label','','internal','event','Chat assigned to automation - Test.',
      '','recorded',?1,?2,'',?3,'agent','Automation')`)
    .run(now, JSON.stringify({
      event: 'assigned',
      assignedTo: 'Test',
      assignedToName: 'automation - Test',
      assignedBy: 'agent',
      assignedByName: 'Automation'
    }), workspaceId);
  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES ('user-label','sub-label','agent@example.com','NISAR AHAMMED N','',1,?1,?1,?1)`).run(now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES ('mem-label',?1,'user-label','agent','active',?2,?2,'[]')`).run(workspaceId, now);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id,sender_login,sender_name)
    VALUES ('msg-member','cv-label','ct-label','wa-label','','internal','event','Chat assigned to NISAR AHAMMED N.',
      '','recorded',?1,?2,'',?3,'agent','Automation')`)
    .run(now, JSON.stringify({
      event: 'assigned',
      assignedTo: 'agent@example.com',
      assignedToName: 'NISAR AHAMMED N',
      assignedBy: 'agent',
      assignedByName: 'Automation'
    }), workspaceId);

  const response = await handleRequest(new Request(
    'https://api.chat.helixcer.com/api/conversations/cv-label/messages',
    { headers: { Authorization: 'Bearer recovery-secret', Origin: 'https://chat.helixcer.com' } }
  ), env);
  assert.equal(response.status, 200);
  const body = await response.json();
  const outbound = body.items.find((item) => item.messageId === 'msg-auto');
  const assigned = body.items.find((item) => item.messageId === 'msg-assign');
  const memberAssigned = body.items.find((item) => item.messageId === 'msg-member');
  assert.equal(outbound?.senderName, 'Automation - Test');
  assert.equal(assigned?.text, 'Chat assigned to Automation - Test.');
  assert.equal(assigned?.event?.assignedToName, 'Automation - Test');
  assert.equal(memberAssigned?.text, 'Chat assigned to NISAR AHAMMED N.');
  assert.equal(memberAssigned?.event?.assignedToName, 'NISAR AHAMMED N');
  database.close();
});

test('automation close and open timeline events include the automation name', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = '2026-01-01T00:00:00.000Z';
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-life','Life WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-life','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-life','ct-life','wa-life','open','','Customer',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO workspace_automation_settings
      (workspace_id,greeting_enabled,greeting_message,greeting_interval_hours,ooo_enabled,ooo_message,
       ooo_timezone,ooo_start_time,ooo_end_time,updated_at,updated_by,greeting_channel_ids_json,
       ooo_channel_ids_json,custom_automations_json)
    VALUES (?1,0,'',24,0,'','Asia/Kolkata','18:00','09:00',?2,'test','[]','[]',?3)`)
    .run(workspaceId, now, JSON.stringify([{
      id: 'auto_life_1',
      name: 'Test',
      enabled: true,
      channelIds: ['wa-life'],
      nodes: [],
      edges: []
    }]));
  database.prepare(`INSERT INTO automation_send_log
      (log_id,workspace_id,conversation_id,rule_type,message_id,sent_at,day_key)
    VALUES ('log-life',?1,'cv-life','custom:auto_life_1','msg-life',?2,'2026-01-01')`)
    .run(workspaceId, now);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id,sender_login,sender_name)
    VALUES ('msg-life-close','cv-life','ct-life','wa-life','','internal','event','Chat closed by Automation.',
      '','recorded',?1,?2,'',?3,'automation','Automation')`)
    .run(now, JSON.stringify({ event: 'closed', actor: 'automation', actorName: 'Automation' }), workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id,sender_login,sender_name)
    VALUES ('msg-life-open','cv-life','ct-life','wa-life','','internal','event','Chat opened by Automation.',
      '','recorded',?1,?2,'',?3,'automation','Automation')`)
    .run('2026-01-01T00:00:01.000Z', JSON.stringify({ event: 'opened', actor: 'automation', actorName: 'Automation' }), workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id,sender_login,sender_name)
    VALUES ('msg-life-customer','cv-life','ct-life','wa-life','','internal','event','Chat opened by NISAR AHAMMED.',
      '','recorded',?1,?2,'',?3,'customer','NISAR AHAMMED')`)
    .run('2026-01-01T00:00:02.000Z', JSON.stringify({ event: 'opened', actor: 'customer', actorName: 'NISAR AHAMMED' }), workspaceId);

  const response = await handleRequest(new Request(
    'https://api.chat.helixcer.com/api/conversations/cv-life/messages',
    { headers: { Authorization: 'Bearer recovery-secret', Origin: 'https://chat.helixcer.com' } }
  ), env);
  assert.equal(response.status, 200);
  const body = await response.json();
  const closed = body.items.find((item) => item.messageId === 'msg-life-close');
  const opened = body.items.find((item) => item.messageId === 'msg-life-open');
  const customer = body.items.find((item) => item.messageId === 'msg-life-customer');
  assert.equal(closed?.text, 'Chat closed by Automation - Test.');
  assert.equal(closed?.event?.actorName, 'Automation - Test');
  assert.equal(opened?.text, 'Chat opened by Automation - Test.');
  assert.equal(opened?.event?.actorName, 'Automation - Test');
  assert.equal(customer?.text, 'Chat opened by NISAR AHAMMED.');
  database.close();
});

test('customer message restarts automation after the previous session closed the chat', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();

  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-reopen','Reopen WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-reopen','Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-reopen',?1,'ct-reopen','whatsapp','919999000888','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-reopen',?1,'id-reopen','wa-reopen','919999000888','{}',1,?2,?2,?2,?2,?2)`)
    .run(workspaceId, now);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-reopen','ct-reopen','wa-reopen','open','','Customer',?1,0,'[]','{}',?1,?1,?2,'id-reopen')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO workspace_automation_settings
      (workspace_id,greeting_enabled,greeting_message,greeting_interval_hours,ooo_enabled,ooo_message,
       ooo_timezone,ooo_start_time,ooo_end_time,updated_at,updated_by,greeting_channel_ids_json,
       ooo_channel_ids_json,custom_automations_json)
    VALUES (?1,0,'',24,0,'','Asia/Kolkata','18:00','09:00',?2,'test','[]','[]',?3)`)
    .run(workspaceId, now, JSON.stringify([{
      id: 'auto_reopen_1',
      name: 'Test',
      enabled: true,
      channelIds: ['wa-reopen'],
      sessionMinutes: 3,
      nodes: [
        { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
        { id: 'n_reply', type: 'action', stepKey: 'send_reply', config: { message: 'Welcome back' } }
      ],
      edges: [{ id: 'e1', from: 'n_trigger', to: 'n_reply' }]
    }]));
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-reopen-1','cv-reopen','ct-reopen','wa-reopen','id-reopen','inbound','text','Hi',
      'prov-reopen-1','delivered',?1,'{}','',?2)`).run(now, workspaceId);

  const channel = {
    workspaceId,
    channelId: 'wa-reopen',
    connectorType: 'whatsapp_cloud',
    name: 'Reopen WhatsApp'
  };
  await maybeRunAutomationReplies(env, channel, {
    conversationId: 'cv-reopen',
    messageId: 'msg-reopen-1',
    text: 'Hi'
  });

  const closed = database.prepare(
    `SELECT status, assigned_to FROM conversations WHERE conversation_id='cv-reopen'`
  ).get();
  assert.equal(closed.status, 'closed');
  assert.equal(closed.assigned_to, '');
  const closeEvent = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-reopen' AND text LIKE 'Chat closed by%' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.equal(closeEvent?.text, 'Chat closed by Automation - Test.');

  database.prepare(`UPDATE conversations SET status='open', assigned_to='' WHERE conversation_id='cv-reopen'`).run();
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-reopen-2','cv-reopen','ct-reopen','wa-reopen','id-reopen','inbound','text','Hi again',
      'prov-reopen-2','delivered',?1,'{}','',?2)`).run(new Date().toISOString(), workspaceId);

  await maybeRunAutomationReplies(env, channel, {
    conversationId: 'cv-reopen',
    messageId: 'msg-reopen-2',
    text: 'Hi again'
  });

  const replies = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-reopen' AND direction='outbound' ORDER BY timestamp ASC`
  ).all();
  assert.equal(replies.length, 2);
  assert.equal(replies[1].text, 'Welcome back');
  database.close();
});

test('automation API capture runs on the Worker and rejects private URLs', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init?.method, authorization: init?.headers?.Authorization || '' });
    return new Response(JSON.stringify({
      messaging_product: 'whatsapp',
      contacts: [{ input: '919999000111', wa_id: '919999000111' }],
      messages: [{ id: 'wamid.test' }]
    }), {
      status: 202,
      headers: { 'Content-Type': 'application/json' }
    });
  };
  try {
    await assert.rejects(
      () => executeCustomAutomationApiRequest({ method: 'POST', url: 'http://127.0.0.1/hook' }),
      /local or private/
    );
    const response = await handleRequest(new Request('https://api.chat.helixcer.com/api/automation/api-request', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer recovery-secret',
        Origin: 'https://chat.helixcer.com',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        method: 'POST',
        url: 'https://api.chat.helixcer.com/api/v1/whatsapp/template-messages',
        headers: '{"Authorization":"Bearer test-key"}',
        body: '{"channelId":"wa-sales","to":"919999000111"}'
      })
    }), env);
    assert.equal(response.status, 200, await response.clone().text());
    const payload = await response.json();
    assert.equal(payload.status, 202);
    assert.match(payload.body, /wamid\.test/);
    assert.equal(payload.jsonFields['response.json.messaging_product'], 'whatsapp');
    assert.equal(payload.jsonFields['response.json.contacts.0.input'], '919999000111');
    assert.equal(payload.jsonFields['response.json.contacts.0.wa_id'], '919999000111');
    assert.equal(payload.jsonFields['response.json.messages.0.id'], 'wamid.test');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://api.chat.helixcer.com/api/v1/whatsapp/template-messages');
    assert.equal(calls[0].authorization, 'Bearer test-key');
  } finally {
    globalThis.fetch = originalFetch;
    database.close();
  }
});

test('runCustomAutomation api_request calls the configured endpoint', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-api','API WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-api','Api Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-api','ct-api','wa-api','open','','Api Customer',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);

  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: String(init?.body || '') });
    return new Response(JSON.stringify({
      contacts: [{ input: '919999000555' }]
    }), { status: 200 });
  };
  try {
    await runCustomAutomation(env, {
      workspaceId,
      conversationId: 'cv-api',
      channel: { channelId: 'wa-api', connectorType: 'whatsapp_cloud', name: 'API WhatsApp' },
      inbound: { conversationId: 'cv-api', text: 'hello' },
      inboundText: 'hello',
      context: { contactName: 'Api Customer', company: '', channelName: 'API WhatsApp' },
      principal: {
        authType: 'automation',
        user: { userId: 'automation', email: '', displayName: 'Automation' },
        workspace: { workspaceId }
      },
      automation: {
        id: 'auto_api_1',
        name: 'API bot',
        enabled: true,
        channelIds: ['wa-api'],
        sessionMinutes: 30,
        nodes: [
          { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
          {
            id: 'n_api',
            type: 'action',
            stepKey: 'api_request',
            config: {
              method: 'POST',
              url: 'https://hooks.example.com/automation',
              headers: '{"Authorization":"Bearer hook"}',
              body: '{"name":"{{name}}"}'
            }
          },
          {
            id: 'n_follow_up',
            type: 'action',
            stepKey: 'api_request',
            config: {
              method: 'POST',
              url: 'https://hooks.example.com/follow-up',
              body: '{"to":"{{n_api.response.json.contacts.0.input}}"}'
            }
          }
        ],
        edges: [
          { id: 'e1', from: 'n_trigger', to: 'n_api' },
          { id: 'e2', from: 'n_api', to: 'n_follow_up' }
        ]
      },
      logAutomationSend: async () => {},
      sendAutomation: async () => null,
      activeSession: null
    });
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, 'https://hooks.example.com/automation');
    assert.equal(calls[0].body, '{"name":"Api Customer"}');
    assert.equal(calls[1].url, 'https://hooks.example.com/follow-up');
    assert.equal(calls[1].body, '{"to":"919999000555"}');
  } finally {
    globalThis.fetch = originalFetch;
    database.close();
  }
});

test('runCustomAutomation filter and API use live previous-step values', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-map','Map WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-map','Live Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-map','ct-map','wa-map','open','','Live Customer',?1,0,'[]','{}',?1,?1,?2,'')`)
    .run(now, workspaceId);

  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: String(init?.body || '') });
    return new Response('{"ok":true}', { status: 200 });
  };
  try {
    await runCustomAutomation(env, {
      workspaceId,
      conversationId: 'cv-map',
      channel: { channelId: 'wa-map', connectorType: 'whatsapp_cloud', name: 'Map WhatsApp' },
      inbound: { conversationId: 'cv-map', text: 'Live Customer' },
      inboundText: 'Live Customer',
      context: { contactName: 'Live Customer', company: '', channelName: 'Map WhatsApp' },
      principal: {
        authType: 'automation',
        user: { userId: 'automation', email: '', displayName: 'Automation' },
        workspace: { workspaceId }
      },
      automation: {
        id: 'auto_map_1',
        name: 'Map bot',
        enabled: true,
        channelIds: ['wa-map'],
        sessionMinutes: 30,
        nodes: [
          { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
          {
            id: 'n_filter',
            type: 'filter',
            stepKey: 'filter_values',
            config: {
              field: 'message',
              matchMode: 'exact',
              matchText: 'Sample Customer',
              matchTextSource: '{{n_trigger.contact.name}}'
            }
          },
          {
            id: 'n_api',
            type: 'action',
            stepKey: 'api_request',
            config: {
              method: 'POST',
              url: 'https://hooks.example.com/mapped',
              headers: '',
              body: '{"text":"{{n_trigger.message}}","name":"{{n_trigger.contact.name}}"}'
            }
          },
          {
            id: 'n_filter_api',
            type: 'filter',
            stepKey: 'filter_values',
            config: {
              conditionLogic: 'all',
              conditions: [{
                field: '{{n_api.response.json}}',
                path: 'ok',
                operator: 'equals',
                value: 'true'
              }, {
                field: '{{n_api.response.status}}',
                path: '',
                operator: 'greater_than',
                value: '199'
              }]
            }
          },
          {
            id: 'n_filter_or',
            type: 'filter',
            stepKey: 'filter_values',
            config: {
              conditionLogic: 'any',
              conditions: [{
                field: '{{n_api.response.json}}',
                path: 'missing',
                operator: 'exists',
                value: ''
              }, {
                field: '{{n_api.response.status}}',
                operator: 'equals',
                value: '200'
              }]
            }
          },
          {
            id: 'n_confirm',
            type: 'action',
            stepKey: 'api_request',
            config: {
              method: 'POST',
              url: 'https://hooks.example.com/confirmed',
              headers: '',
              body: ''
            }
          }
        ],
        edges: [
          { id: 'e1', from: 'n_trigger', to: 'n_filter' },
          { id: 'e2', from: 'n_filter', to: 'n_api' },
          { id: 'e3', from: 'n_api', to: 'n_filter_api' },
          { id: 'e4', from: 'n_filter_api', to: 'n_filter_or' },
          { id: 'e5', from: 'n_filter_or', to: 'n_confirm' }
        ]
      },
      logAutomationSend: async () => {},
      sendAutomation: async () => null,
      activeSession: null
    });
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, 'https://hooks.example.com/mapped');
    assert.equal(calls[0].body, '{"text":"Live Customer","name":"Live Customer"}');
    assert.equal(calls[1].url, 'https://hooks.example.com/confirmed');
  } finally {
    globalThis.fetch = originalFetch;
    database.close();
  }
});

test('runCustomAutomation maps list selection and the original trigger after a wait', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const workspaceId = 'ws_default';
  const now = new Date().toISOString();
  const inboundAt = new Date(Date.now() - 60_000).toISOString();
  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('wa-wait','Wait WhatsApp','whatsapp_cloud',1,'["text"]','{}','SECRET',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES ('ct-wait','Wait Customer','','[]',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-wait',?1,'ct-wait','whatsapp','919999000555','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,last_inbound_at,created_at,updated_at)
    VALUES ('bind-wait',?1,'id-wait','wa-wait','919999000555','{}',1,?2,?2,?3,?2,?2)`)
    .run(workspaceId, now, inboundAt);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-wait','ct-wait','wa-wait','open','','Wait Customer',?1,0,'[]','{}',?1,?1,?2,'id-wait')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
       provider_message_id,status,timestamp,payload_json,error,workspace_id)
    VALUES ('msg-in-wait','cv-wait','ct-wait','wa-wait','id-wait','inbound','text','start',
      'prov-in','delivered',?1,'{}','',?2)`).run(inboundAt, workspaceId);

  const automation = {
    id: 'auto_wait_1',
    name: 'Wait bot',
    enabled: true,
    channelIds: ['wa-wait'],
    sessionMinutes: 30,
    nodes: [
      { id: 'n_trigger', type: 'trigger', stepKey: 'incoming_message', config: { matchMode: 'any' } },
      {
        id: 'n_list',
        type: 'action',
        stepKey: 'send_interactive_list',
        config: {
          body: 'Pick for {{n_trigger.contact.name}}',
          buttonLabel: 'Options',
          rows: [{ id: 'row_1', title: 'Billing' }, { id: 'row_2', title: 'Sales' }]
        }
      },
      {
        id: 'n_reply',
        type: 'action',
        stepKey: 'send_reply',
        config: { message: 'You chose {{n_list.selected_row_title}} after {{n_trigger.message}}' }
      }
    ],
    edges: [
      { id: 'e1', from: 'n_trigger', to: 'n_list' },
      { id: 'e2', from: 'n_list', to: 'n_reply' }
    ]
  };
  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-wait',
    channel: { channelId: 'wa-wait', connectorType: 'whatsapp_cloud', name: 'Wait WhatsApp' },
    inbound: { conversationId: 'cv-wait', text: 'start order' },
    inboundText: 'start order',
    context: { contactName: 'Wait Customer', company: '', channelName: 'Wait WhatsApp' },
    principal,
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => null,
    activeSession: null
  });

  const waiting = database.prepare(
    `SELECT waiting_node_id, step_outputs FROM automation_sessions WHERE conversation_id='cv-wait'`
  ).get();
  assert.equal(waiting?.waiting_node_id, 'n_list');
  assert.match(String(waiting?.step_outputs || ''), /start order/);

  const listMessage = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-wait' AND direction='outbound' ORDER BY timestamp DESC LIMIT 1`
  ).get();
  assert.match(String(listMessage?.text || ''), /Pick for Wait Customer|List/);

  await runCustomAutomation(env, {
    workspaceId,
    conversationId: 'cv-wait',
    channel: { channelId: 'wa-wait', connectorType: 'whatsapp_cloud', name: 'Wait WhatsApp' },
    inbound: { conversationId: 'cv-wait', text: 'Sales', listReplyId: 'row_2', listReplyTitle: 'Sales' },
    inboundText: 'Sales',
    context: { contactName: 'Wait Customer', company: '', channelName: 'Wait WhatsApp' },
    principal,
    automation,
    logAutomationSend: async () => {},
    sendAutomation: async () => null,
    activeSession: {
      session_id: 'sess-wait',
      automation_id: 'auto_wait_1',
      waiting_node_id: waiting.waiting_node_id,
      step_outputs: waiting.step_outputs
    }
  });

  const reply = database.prepare(
    `SELECT text FROM messages WHERE conversation_id='cv-wait' AND direction='outbound' AND text LIKE 'You chose%' LIMIT 1`
  ).get();
  assert.equal(reply?.text, 'You chose Sales after start order');
  database.close();
});
