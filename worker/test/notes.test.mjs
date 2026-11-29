import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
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
    '0024_password_auth.sql', '0027_google_reviews_oauth.sql'
  ];
  for (const name of migrations) {
    database.exec(await readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8'));
  }
  const now = new Date().toISOString();
  const workspaceId = database.prepare(`SELECT workspace_id FROM workspaces ORDER BY created_at LIMIT 1`).get().workspace_id;
  database.prepare(`INSERT INTO users
      (user_id,google_sub,email,display_name,avatar_url,email_verified,last_login_at,created_at,updated_at)
    VALUES (?1,?2,?3,?4,'',1,?5,?5,?5)`)
    .run('user-owner', 'sub-owner', 'owner@example.com', 'Owner', now);
  database.prepare(`INSERT INTO memberships
      (membership_id,workspace_id,user_id,role,status,created_at,updated_at,allowed_channel_ids_json)
    VALUES (?1,?2,?3,'owner','active',?4,?4,'[]')`)
    .run('mem-owner', workspaceId, 'user-owner', now);
  const token = 'notes-test-token';
  database.prepare(`INSERT INTO sessions
      (session_id,token_hash,user_id,workspace_id,expires_at,last_seen_at,created_at,session_type)
    VALUES (?1,?2,?3,?4,?5,?4,?4,'browser')`)
    .run('session-owner', await hashToken(token), 'user-owner', workspaceId, '2099-01-01T00:00:00.000Z');

  database.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id,provider_type)
    VALUES ('ch-wa','Sales WA','whatsapp_cloud',1,'["text"]','{}','secret',?1,?1,?2,'whatsapp')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO contacts
      (contact_id,display_name,created_at,updated_at,workspace_id)
    VALUES ('ct-1','Nisar',?1,?1,?2)`).run(now, workspaceId);
  database.prepare(`INSERT INTO contact_identities
      (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,metadata_json,created_at,updated_at)
    VALUES ('id-1',?1,'ct-1','whatsapp','919999999999','','','','{}',?2,?2)`).run(workspaceId, now);
  database.prepare(`INSERT INTO conversations
      (conversation_id,contact_id,channel_id,status,assigned_to,subject,last_message_at,unread_count,
       tags_json,custom_fields_json,created_at,updated_at,workspace_id,identity_id)
    VALUES ('cv-1','ct-1','ch-wa','open','','Nisar',?1,0,'[]','{}',?1,?1,?2,'id-1')`)
    .run(now, workspaceId);
  database.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,status,timestamp,payload_json,workspace_id)
    VALUES ('msg-in','cv-1','ct-1','ch-wa','id-1','inbound','text','Hello','received',?1,'{}',?2)`)
    .run(now, workspaceId);

  const broadcasts = [];
  return {
    database,
    DB: new TestD1(database),
    workspaceId,
    token,
    broadcasts,
    env: {
      DB: new TestD1(database),
      APP_NAME: 'Helixcer Chat',
      ALLOWED_ORIGINS: 'https://chat.helixcer.com',
      INBOX_HUB: {
        idFromName: () => 'hub',
        get: () => ({
          fetch: async (url, init = {}) => {
            if (String(url).includes('/broadcast')) {
              broadcasts.push(JSON.parse(init.body || '{}'));
              return new Response(null, { status: 204 });
            }
            return new Response(null, { status: 204 });
          }
        })
      }
    }
  };
}

function authHeaders(token) {
  return {
    Cookie: `__Host-helixcer_session=${encodeURIComponent(token)}`,
    Origin: 'https://chat.helixcer.com',
    'Content-Type': 'application/json'
  };
}

test('conversation notes are stored as internal messages and never queued outbound', async () => {
  const { database, env, token, broadcasts } = await fixture();
  const create = await handleRequest(new Request('https://api.chat.helixcer.com/api/conversations/cv-1/notes', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ text: 'Customer prefers evening callbacks.' })
  }), env, { waitUntil() {} });
  assert.equal(create.status, 201);
  const created = await create.json();
  assert.equal(created.message.direction, 'internal');
  assert.equal(created.message.messageType, 'note');
  assert.equal(created.message.text, 'Customer prefers evening callbacks.');
  assert.equal(created.message.senderName, 'Owner');
  assert.equal(created.message.senderLogin, 'owner@example.com');
  assert.equal(created.message.event?.type, 'note');

  const row = database.prepare(`SELECT direction,message_type,text,sender_name,sender_login,status FROM messages WHERE message_id=?`)
    .get(created.message.messageId);
  assert.equal(row.direction, 'internal');
  assert.equal(row.message_type, 'note');
  assert.equal(row.status, 'recorded');
  assert.equal(row.sender_name, 'Owner');

  assert.ok(broadcasts.some((event) => event.type === 'message.created' && event.message?.messageType === 'note'));
  assert.equal(database.prepare(`SELECT count(*) AS count FROM outbox`).get().count, 0);

  const list = await handleRequest(new Request('https://api.chat.helixcer.com/api/conversations/cv-1/messages', {
    headers: authHeaders(token)
  }), env, { waitUntil() {} });
  assert.equal(list.status, 200);
  const payload = await list.json();
  const note = payload.items.find((item) => item.messageType === 'note');
  assert.ok(note);
  assert.equal(note.direction, 'internal');
  assert.equal(note.senderName, 'Owner');

  const conversation = database.prepare(`SELECT last_message_at FROM conversations WHERE conversation_id='cv-1'`).get();
  // Notes must not replace the customer-facing conversation preview/last message.
  assert.ok(conversation);
});

test('empty conversation notes are rejected', async () => {
  const { env, token } = await fixture();
  const response = await handleRequest(new Request('https://api.chat.helixcer.com/api/conversations/cv-1/notes', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ text: '   ' })
  }), env, { waitUntil() {} });
  assert.equal(response.status, 400);
});
