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
    '0033_google_contact_platform.sql', '0036_amazon_in_seller.sql'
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
    VALUES (?1,'WhatsApp','whatsapp_cloud',1,'["text"]','{}','secret',?2,?2,?3,'whatsapp_cloud'),
           (?4,'Instagram','generic_http',1,'["text"]','{}','secret',?2,?2,?3,'instagram'),
           ('ch-wa-support','Support WhatsApp','whatsapp_cloud',1,'["text"]','{}','secret',?2,?2,?3,'whatsapp_cloud'),
           ('ch-ig-2','Instagram Support','generic_http',1,'["text"]','{}','secret',?2,?2,?3,'instagram'),
           ('ch-tg','Telegram Support','telegram',1,'["text"]','{}','secret',?2,?2,?3,'telegram'),
           ('ch-am','Amazon Sales','generic_http',1,'["text"]','{}','secret',?2,?2,?3,'amazon_in_seller'),
           ('ch-am-2','Amazon Support','generic_http',1,'["text"]','{}','secret',?2,?2,?3,'amazon_in_seller'),
           ('ch-gr','Google Reviews','generic_http',1,'["text"]','{}','secret',?2,?2,?3,'google_reviews'),
           ('ch-wa-off','Old WhatsApp','whatsapp_cloud',0,'["text"]','{}','secret',?2,?2,?3,'whatsapp_cloud')`)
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


async function api(env, token, path) {
  return handleRequest(new Request(`https://api.chat.helixcer.com${path}`, {
    headers: { Cookie: `__Host-helixcer_session=${encodeURIComponent(token)}`, Origin: 'https://chat.helixcer.com' }
  }), env, { waitUntil() {} });
}

function seedSalesContact(database, workspaceId, now) {
  insertContact(database, workspaceId, 'ct-a', 'Nisar', '', [], now);
  insertIdentity(database, workspaceId, 'id-wa', 'ct-a', 'whatsapp', '919999999999', 'ch-wa', now);
  insertConversation(database, workspaceId, 'conv-a', 'ct-a', 'ch-wa', 'id-wa', 'open', now, 0, now);
  insertMessage(database, workspaceId, 'msg-a1', 'conv-a', 'ct-a', 'ch-wa', 'id-wa', 'inbound', 'hi', now);
}

const env = DB => ({ DB, APP_NAME: 'Helixcer Chat', ALLOWED_ORIGINS: 'https://chat.helixcer.com' });

test('contact with a WhatsApp ID can be reached from other enabled WhatsApp channels', async () => {
  const { database, DB, workspaceId, token, now } = await fixture();
  seedSalesContact(database, workspaceId, now);
  const response = await api(env(DB), token, '/api/conversations');
  assert.equal(response.status, 200);
  const payload = await response.json();
  const item = (payload.items || payload.conversations || []).find(entry => entry.conversationId === 'conv-a');
  const byChannel = Object.fromEntries(item.routeOptions.map(route => [route.channelId, route]));
  assert.deepEqual(Object.keys(byChannel).sort(), ['ch-wa', 'ch-wa-support']);
  assert.equal(byChannel['ch-wa-support'].identityId, 'id-wa');
  assert.equal(byChannel['ch-wa-support'].channelProfileId, '919999999999');
  assert.equal(byChannel['ch-wa-support'].enabled, true);
  assert.equal(byChannel['ch-wa-support'].freeformAllowed, false);
  assert.equal(byChannel['ch-wa-support'].lastInboundAt, '');
  assert.equal(database.prepare(`SELECT COUNT(*) AS n FROM channel_identity_bindings`).get().n, 1,
    'listing routes must not write bindings');
});

test('selecting an unbound WhatsApp channel creates its binding on demand', async () => {
  const { database, DB, workspaceId, token, now } = await fixture();
  seedSalesContact(database, workspaceId, now);
  const response = await api(env(DB), token,
    '/api/conversations/conv-a/templates?channelId=ch-wa-support&identityId=id-wa');
  assert.notEqual(response.status, 404);
  const message = String((await response.json()).error || '');
  assert.doesNotMatch(message, /selected channel route is not available/);
  const binding = database.prepare(`SELECT scoped_profile_id,active FROM channel_identity_bindings
    WHERE identity_id='id-wa' AND channel_id='ch-wa-support'`).get();
  assert.equal(binding.scoped_profile_id, '919999999999');
  assert.equal(binding.active, 1);

  const disabled = await api(env(DB), token,
    '/api/conversations/conv-a/templates?channelId=ch-wa-off&identityId=id-wa');
  assert.match(String((await disabled.json()).error || ''), /selected channel route is not available/);
  assert.equal(database.prepare(`SELECT COUNT(*) AS n FROM channel_identity_bindings WHERE channel_id='ch-wa-off'`).get().n, 0);
});

test('every platform with a contact ID gets routes for that platform channels only', async () => {
  const { database, DB, workspaceId, token, now } = await fixture();
  insertContact(database, workspaceId, 'ct-i', 'Ig User', '', [], now);
  insertIdentity(database, workspaceId, 'id-ig', 'ct-i', 'instagram', 'ig-user', 'ch-ig', now);
  insertIdentity(database, workspaceId, 'id-tg', 'ct-i', 'telegram', '555111', null, now);
  insertConversation(database, workspaceId, 'conv-i', 'ct-i', 'ch-ig', 'id-ig', 'open', now, 0, now);
  const payload = await (await api(env(DB), token, '/api/conversations')).json();
  const item = (payload.items || payload.conversations || []).find(entry => entry.conversationId === 'conv-i');
  const routes = Object.fromEntries(item.routeOptions.map(route => [route.channelId, route]));
  assert.deepEqual(Object.keys(routes).sort(), ['ch-ig', 'ch-ig-2', 'ch-tg']);
  assert.equal(routes['ch-ig-2'].identityId, 'id-ig');
  assert.equal(routes['ch-ig-2'].freeformAllowed, false);
  assert.equal(routes['ch-tg'].identityId, 'id-tg');
  assert.equal(routes['ch-tg'].channelProfileId, '555111');
  assert.equal(routes['ch-tg'].freeformAllowed, true);
});

test('Amazon buyer email can be messaged from other Amazon channels', async () => {
  const { database, DB, workspaceId, token, now } = await fixture();
  insertContact(database, workspaceId, 'ct-m', 'Buyer', '', [], now);
  insertIdentity(database, workspaceId, 'id-am', 'ct-m', 'amazon_in_seller', 'buyer@marketplace.amazon.in', 'ch-am', now);
  insertConversation(database, workspaceId, 'conv-m', 'ct-m', 'ch-am', 'id-am', 'open', now, 0, now);
  const payload = await (await api(env(DB), token, '/api/conversations')).json();
  const item = (payload.items || payload.conversations || []).find(entry => entry.conversationId === 'conv-m');
  const routes = Object.fromEntries(item.routeOptions.map(route => [route.channelId, route]));
  assert.deepEqual(Object.keys(routes).sort(), ['ch-am', 'ch-am-2']);
  assert.equal(routes['ch-am-2'].channelProfileId, 'buyer@marketplace.amazon.in');
  assert.equal(routes['ch-am-2'].freeformAllowed, true);
});

test('unbound non-WhatsApp channel is bound on first use; review channels are refused', async () => {
  const { database, DB, workspaceId, token, now } = await fixture();
  insertContact(database, workspaceId, 'ct-i', 'Ig User', '', [], now);
  insertIdentity(database, workspaceId, 'id-ig', 'ct-i', 'instagram', 'ig-user', 'ch-ig', now);
  insertConversation(database, workspaceId, 'conv-i', 'ct-i', 'ch-ig', 'id-ig', 'open', now, 0, now);
  await api(env(DB), token, '/api/conversations/conv-i/templates?channelId=ch-ig-2&identityId=id-ig');
  const binding = database.prepare(`SELECT scoped_profile_id FROM channel_identity_bindings
    WHERE identity_id='id-ig' AND channel_id='ch-ig-2' AND active=1`).get();
  assert.equal(binding.scoped_profile_id, 'ig-user');
  await api(env(DB), token, '/api/conversations/conv-i/templates?channelId=ch-gr&identityId=id-ig');
  assert.equal(database.prepare(`SELECT COUNT(*) AS n FROM channel_identity_bindings WHERE channel_id='ch-gr'`).get().n, 0);
});
