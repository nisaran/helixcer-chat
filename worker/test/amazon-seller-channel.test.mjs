import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { handleRequest } from '../src/index.js';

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

  prepare(query) {
    return new TestD1Statement(this.database.prepare(query));
  }

  async batch(statements) {
    const results = [];
    this.database.exec('BEGIN');
    try {
      for (const statement of statements) results.push(await statement.run());
      this.database.exec('COMMIT');
    } catch (error) {
      this.database.exec('ROLLBACK');
      throw error;
    }
    return results;
  }
}

async function testDatabase() {
  const database = new DatabaseSync(':memory:');
  for (const name of [
    '0001_initial.sql', '0002_identity_and_workspaces.sql', '0003_whatsapp_channel.sql',
    '0004_multichannel_credentials.sql', '0005_external_template_api.sql', '0006_contact_profiles.sql',
    '0007_conversation_uniqueness.sql', '0008_push_subscriptions.sql', '0009_workspace_profile.sql',
    '0011_mobile_push_devices.sql', '0012_contact_identities.sql', '0013_flat_contact_platform_ids.sql',
    '0014_unified_contact_conversations.sql', '0015_saas_clients.sql', '0016_internal_slug.sql',
    '0017_agent_channel_access.sql', '0019_outbound_sender.sql', '0020_user_profile.sql',
    '0021_campaigns.sql', '0022_facebook_messenger_page.sql', '0023_workspace_roles.sql',
    '0024_password_auth.sql', '0025_campaign_jobs.sql', '0026_campaign_upload_chunks.sql',
    '0027_google_reviews_oauth.sql'
  ]) {
    database.exec(await readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8'));
  }
  return { database, DB: new TestD1(database) };
}

function envFor(DB, overrides = {}) {
  const env = {
    DB,
    APP_NAME: 'Helixcer Chat',
    APP_ORIGIN: 'https://chat.helixcer.com',
    ALLOWED_ORIGINS: 'https://chat.helixcer.com',
    BOOTSTRAP_OWNER_EMAIL: 'owner@example.com',
    DEFAULT_WORKSPACE_ID: 'ws_default',
    SESSION_TTL_SECONDS: '3600',
    ADMIN_TOKEN: 'recovery-secret',
    RECOVERY_MODE: 'true',
    CHANNEL_CREDENTIALS_KEY: 'test-channel-master-key-material-'.repeat(2),
    AMAZON_SELLER_EMAIL_DOMAIN: 'chat.amazon.helixcer.com',
    ...overrides
  };
  env.INBOX_HUB = {
    idFromName: value => value,
    get: () => ({
      fetch: async () => new Response(null, { status: 200 })
    })
  };
  return env;
}

test('Amazon Seller channel creates with mailbox and no credentials', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const headers = {
    Authorization: 'Bearer recovery-secret',
    'Content-Type': 'application/json',
    Origin: 'https://chat.helixcer.com'
  };
  const created = await handleRequest(new Request('https://api.chat.helixcer.com/api/channels', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      channelId: 'amazon-main',
      name: 'Amazon Seller',
      connectorType: 'amazon_seller',
      config: {},
      credentials: {}
    })
  }), env);
  assert.equal(created.status, 201, await created.clone().text());
  const body = await created.json();
  assert.equal(body.ok, true);
  assert.equal(body.channelId, 'amazon-main');

  const listed = await handleRequest(new Request('https://api.chat.helixcer.com/api/channels', {
    headers: { Authorization: 'Bearer recovery-secret' }
  }), env);
  assert.equal(listed.status, 200, await listed.clone().text());
  const item = (await listed.json()).items.find((entry) => entry.channelId === 'amazon-main');
  assert.ok(item, 'created Amazon channel should appear in channel list');
  assert.equal(item.connectorType, 'amazon_seller');
  assert.equal(item.health, 'connected');
  assert.equal(item.setup.authMode, 'amazon_seller_email');
  assert.equal(item.setup.inboundEmail, 'amazon-main@chat.amazon.helixcer.com');
  assert.equal(item.setup.callbackPath, '');
  assert.equal(item.setup.credentialsPresent, true);
  assert.ok(item.setup.credentialsVerifiedAt);

  const row = database.prepare('SELECT connector_type, provider_type, config_json FROM channels WHERE channel_id=?1')
    .get('amazon-main');
  assert.equal(row.connector_type, 'generic_http');
  assert.equal(row.provider_type, 'amazon_seller');
  const config = JSON.parse(row.config_json);
  assert.equal(config.authMode, 'amazon_seller_email');
  assert.equal(config.inboundEmail, 'amazon-main@chat.amazon.helixcer.com');
  database.close();
});

test('bootstrap lists amazon_seller connector type', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const response = await handleRequest(new Request('https://api.chat.helixcer.com/api/bootstrap', {
    method: 'GET',
    headers: {
      Authorization: 'Bearer recovery-secret',
      Origin: 'https://chat.helixcer.com'
    }
  }), env);
  assert.equal(response.status, 200, await response.clone().text());
  const body = await response.json();
  const types = body.connectorTypes || body.connectors || [];
  const amazon = types.find((entry) => entry.value === 'amazon_seller');
  assert.ok(amazon, 'amazon_seller should be listed in bootstrap connectorTypes');
  assert.equal(amazon.label, 'Amazon Seller');
  database.close();
});
