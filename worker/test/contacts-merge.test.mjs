import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { defaultPermissionsForRole } from '../src/roles.js';
import { handleRequest } from '../src/index.js';
import { hashToken } from '../src/auth.js';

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

async function fixture() {
  const database = new DatabaseSync(':memory:');
  const migrations = [
    '0001_initial.sql', '0002_identity_and_workspaces.sql', '0003_whatsapp_channel.sql',
    '0004_multichannel_credentials.sql', '0005_external_template_api.sql', '0006_contact_profiles.sql',
    '0007_conversation_uniqueness.sql', '0008_push_subscriptions.sql', '0009_workspace_profile.sql',
    '0011_mobile_push_devices.sql', '0012_contact_identities.sql', '0013_flat_contact_platform_ids.sql',
    '0014_unified_contact_conversations.sql', '0015_saas_clients.sql', '0016_internal_slug.sql',
    '0017_agent_channel_access.sql', '0019_outbound_sender.sql', '0020_user_profile.sql',
    '0021_campaigns.sql', '0022_facebook_messenger_page.sql', '0023_workspace_roles.sql',
    '0024_password_auth.sql', '0027_google_reviews_oauth.sql', '0029_workspace_automation.sql',
    '0033_google_contact_platform.sql'
  ];
  for (const name of migrations) {
    database.exec(await readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8'));
  }
  const now = '2026-01-01T00:00:00.000Z';
  const workspaceId = database.prepare(`SELECT workspace_id FROM workspaces ORDER BY created_at LIMIT 1`).get().workspace_id;
  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES (?1,?2,?3,?4,'',1,?5,?5,?5)`)
    .run('user-owner', 'sub-owner', 'owner@example.com', 'Owner', now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES (?1,?2,?3,'owner','active',?4,?4,'[]')`)
    .run('mem-owner', workspaceId, 'user-owner', now);
  const token = 'merge-test-token';
  database.prepare(`INSERT INTO sessions
      (session_id,token_hash,user_id,workspace_id,expires_at,last_seen_at,created_at,session_type)
    VALUES (?1,?2,?3,?4,?5,?4,?4,'browser')`)
    .run('session-owner', await hashToken(token), 'user-owner', workspaceId, '2099-01-01T00:00:00.000Z');

  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id,provider_type)
    VALUES (?1,'WhatsApp','whatsapp_cloud',1,'["text"]','{}','secret',?2,?2,?3,'whatsapp'),
           (?4,'Instagram','generic_http',1,'["text"]','{}','secret',?2,?2,?3,'instagram')`)
    .run('ch-wa', now, workspaceId, 'ch-ig');

  return { database, DB: new TestD1(database), workspaceId, token, now };
}

function insertContact(database, workspaceId, contactId, displayName, company, tags, createdAt) {
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,company,tags_json,created_at,updated_at,workspace_id)
    VALUES (?1,?2,?3,?4,?5,?5,?6)`)
    .run(contactId, displayName, company, JSON.stringify(tags), createdAt, workspaceId);
}

function insertIdentity(database, workspaceId, identityId, contactId, platform, profileId, channelId, createdAt,
  { active = 1 } = {}) {
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES (?1,?2,?3,?4,?5,'','','', '{}',?6,?6)`)
    .run(identityId, workspaceId, contactId, platform, profileId, createdAt);
  database.prepare(`INSERT INTO contact_platform_ids
      (workspace_id,contact_id,platform,profile_id,identity_id,created_at,updated_at)
    VALUES (?1,?2,?3,?4,?5,?6,?6)`)
    .run(workspaceId, contactId, platform, profileId, identityId, createdAt);
  if (!channelId) return;
  database.prepare(`INSERT INTO channel_identity_bindings
      (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
       first_seen_at,last_seen_at,created_at,updated_at)
    VALUES (?1,?2,?3,?4,?5,'{}',?6,?7,?7,?7,?7)`)
    .run(`bind-${identityId}`, workspaceId, identityId, channelId, profileId, active ? 1 : 0, createdAt);
}

function insertConversation(database, workspaceId, conversationId, contactId, channelId, identityId, status,
  lastMessageAt, unreadCount, createdAt) {
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES (?1,?2,?3,?4,'',?5,?6,?7,'[]','{}',?8,?8,?9,?10)`)
    .run(conversationId, contactId, channelId, status, contactId, lastMessageAt, unreadCount, createdAt,
      workspaceId, identityId);
}

function insertMessage(database, workspaceId, messageId, conversationId, contactId, channelId, identityId,
  direction, text, timestamp) {
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,direction,message_type,text,provider_message_id,
       status,timestamp,payload_json,error,workspace_id,identity_id)
    VALUES (?1,?2,?3,?4,?5,'text',?6,?7,'delivered',?8,'{}','',?9,?10)`)
    .run(messageId, conversationId, contactId, channelId, direction, text, `prov-${messageId}`,
      timestamp, workspaceId, identityId);
}

async function mergeRequest(env, token, body) {
  return handleRequest(new Request('https://api.chat.helixcer.com/api/contacts/merge', {
    method: 'POST',
    headers: {
      Cookie: `__Host-helixcer_session=${encodeURIComponent(token)}`,
      Origin: 'https://chat.helixcer.com',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  }), env, { waitUntil() {} });
}

test('merge contacts consolidates chats into one conversation while preserving routes', async () => {
  const { database, DB, workspaceId, token, now } = await fixture();
  insertContact(database, workspaceId, 'ct-a', 'Nisar A', 'DropX', ['ads'], now);
  insertContact(database, workspaceId, 'ct-b', 'Nisar B', '', ['dsc'], '2026-01-02T00:00:00.000Z');
  insertIdentity(database, workspaceId, 'id-wa', 'ct-a', 'whatsapp', '919999999999', 'ch-wa', now);
  insertIdentity(database, workspaceId, 'id-ig', 'ct-b', 'instagram', 'ig-nisar', 'ch-ig', '2026-01-02T00:00:00.000Z');
  insertConversation(database, workspaceId, 'conv-a', 'ct-a', 'ch-wa', 'id-wa', 'open',
    '2026-01-03T10:00:00.000Z', 2, now);
  insertConversation(database, workspaceId, 'conv-b', 'ct-b', 'ch-ig', 'id-ig', 'closed',
    '2026-01-04T10:00:00.000Z', 1, '2026-01-02T00:00:00.000Z');
  insertMessage(database, workspaceId, 'msg-a1', 'conv-a', 'ct-a', 'ch-wa', 'id-wa',
    'inbound', 'hello whatsapp', '2026-01-03T10:00:00.000Z');
  insertMessage(database, workspaceId, 'msg-b1', 'conv-b', 'ct-b', 'ch-ig', 'id-ig',
    'inbound', 'hello instagram', '2026-01-04T10:00:00.000Z');

  const response = await mergeRequest({
    DB,
    APP_NAME: 'Helixcer Chat',
    ALLOWED_ORIGINS: 'https://chat.helixcer.com'
  }, token, {
    contactIds: ['ct-a', 'ct-b'],
    primaryContactId: 'ct-a',
    displayName: 'Nisar Ahammed'
  });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.contactId, 'ct-a');
  assert.deepEqual(payload.mergedContactIds, ['ct-b']);
  assert.equal(payload.conversationId, 'conv-a');
  assert.deepEqual(payload.removedConversationIds, ['conv-b']);

  const contacts = database.prepare(`SELECT contact_id,display_name,company,tags_json FROM contacts
    WHERE workspace_id=? ORDER BY contact_id`).all(workspaceId);
  assert.equal(contacts.length, 1);
  assert.equal(contacts[0].contact_id, 'ct-a');
  assert.equal(contacts[0].display_name, 'Nisar Ahammed');
  assert.equal(contacts[0].company, 'DropX');
  assert.deepEqual(JSON.parse(contacts[0].tags_json).sort(), ['ads', 'dsc']);

  const conversations = database.prepare(`SELECT conversation_id,contact_id,status,unread_count
    FROM conversations WHERE workspace_id=?`).all(workspaceId);
  assert.equal(conversations.length, 1);
  assert.equal(conversations[0].conversation_id, 'conv-a');
  assert.equal(conversations[0].contact_id, 'ct-a');
  assert.equal(conversations[0].status, 'open');
  assert.equal(conversations[0].unread_count, 3);

  const messages = database.prepare(`SELECT message_id,conversation_id,contact_id,channel_id,identity_id,text
    FROM messages WHERE workspace_id=? ORDER BY timestamp`).all(workspaceId);
  assert.equal(messages.length, 2);
  assert.ok(messages.every((row) => row.conversation_id === 'conv-a' && row.contact_id === 'ct-a'));
  assert.equal(messages.find((row) => row.message_id === 'msg-a1').channel_id, 'ch-wa');
  assert.equal(messages.find((row) => row.message_id === 'msg-a1').identity_id, 'id-wa');
  assert.equal(messages.find((row) => row.message_id === 'msg-b1').channel_id, 'ch-ig');
  assert.equal(messages.find((row) => row.message_id === 'msg-b1').identity_id, 'id-ig');

  const platforms = database.prepare(`SELECT platform,profile_id FROM contact_platform_ids
    WHERE workspace_id=? AND contact_id='ct-a' ORDER BY platform`).all(workspaceId)
    .map((row) => ({ platform: row.platform, profile_id: row.profile_id }));
  assert.deepEqual(platforms, [
    { platform: 'instagram', profile_id: 'ig-nisar' },
    { platform: 'whatsapp', profile_id: '919999999999' }
  ]);
});

test('merge contacts folds duplicate platform identities into one chat', async () => {
  const { database, DB, workspaceId, token, now } = await fixture();
  insertContact(database, workspaceId, 'ct-1', 'Same WA 1', '', [], now);
  insertContact(database, workspaceId, 'ct-2', 'Same WA 2', '', [], '2026-01-02T00:00:00.000Z');
  insertIdentity(database, workspaceId, 'id-1', 'ct-1', 'whatsapp', '911111111111', 'ch-wa', now);
  insertIdentity(database, workspaceId, 'id-2', 'ct-2', 'whatsapp', '911111111111', 'ch-wa',
    '2026-01-02T00:00:00.000Z', { active: 0 });
  insertConversation(database, workspaceId, 'conv-1', 'ct-1', 'ch-wa', 'id-1', 'open',
    '2026-01-03T00:00:00.000Z', 0, now);
  insertConversation(database, workspaceId, 'conv-2', 'ct-2', 'ch-wa', 'id-2', 'open',
    '2026-01-04T00:00:00.000Z', 0, '2026-01-02T00:00:00.000Z');
  insertMessage(database, workspaceId, 'm1', 'conv-1', 'ct-1', 'ch-wa', 'id-1',
    'inbound', 'first', '2026-01-03T00:00:00.000Z');
  insertMessage(database, workspaceId, 'm2', 'conv-2', 'ct-2', 'ch-wa', 'id-2',
    'inbound', 'second', '2026-01-04T00:00:00.000Z');

  const response = await mergeRequest({
    DB,
    APP_NAME: 'Helixcer Chat',
    ALLOWED_ORIGINS: 'https://chat.helixcer.com'
  }, token, { contactIds: ['ct-1', 'ct-2'], primaryContactId: 'ct-1' });
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.conversationId, 'conv-1');

  const identities = database.prepare(`SELECT identity_id,contact_id,platform,profile_id FROM contact_identities
    WHERE workspace_id=?`).all(workspaceId);
  assert.equal(identities.length, 1);
  assert.equal(identities[0].identity_id, 'id-1');
  assert.equal(identities[0].contact_id, 'ct-1');

  const messages = database.prepare(`SELECT message_id,conversation_id,identity_id FROM messages
    WHERE workspace_id=? ORDER BY timestamp`).all(workspaceId);
  assert.equal(messages.length, 2);
  assert.ok(messages.every((row) => row.conversation_id === 'conv-1' && row.identity_id === 'id-1'));
  assert.equal(database.prepare(`SELECT count(*) AS count FROM conversations WHERE workspace_id=?`)
    .get(workspaceId).count, 1);
  assert.equal(database.prepare(`SELECT count(*) AS count FROM contacts WHERE workspace_id=?`)
    .get(workspaceId).count, 1);
});

test('merge contacts requires edit permission and at least two contacts', async () => {
  const { database, DB, workspaceId, token, now } = await fixture();
  insertContact(database, workspaceId, 'ct-only', 'Only', '', [], now);
  const tooFew = await mergeRequest({
    DB,
    APP_NAME: 'Helixcer Chat',
    ALLOWED_ORIGINS: 'https://chat.helixcer.com'
  }, token, { contactIds: ['ct-only'] });
  assert.equal(tooFew.status, 400);

  database.prepare(`UPDATE memberships SET role='agent' WHERE membership_id='mem-owner'`).run();
  database.prepare(`INSERT INTO workspace_roles
      (workspace_id,role_key,name,description,permissions_json,is_system,created_at,updated_at)
    VALUES (?1,'agent','Agent','',?2,1,?3,?3)
    ON CONFLICT(workspace_id,role_key) DO UPDATE SET permissions_json=excluded.permissions_json`)
    .run(workspaceId, JSON.stringify({
      ...defaultPermissionsForRole('agent'),
      contacts: { view: true, create: false, edit: false, delete: false }
    }), now);

  const forbidden = await mergeRequest({
    DB,
    APP_NAME: 'Helixcer Chat',
    ALLOWED_ORIGINS: 'https://chat.helixcer.com'
  }, token, { contactIds: ['ct-only', 'missing'] });
  assert.equal(forbidden.status, 403);
});
