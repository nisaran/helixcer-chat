import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import worker, { handleRequest } from '../src/index.js';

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
    '0027_google_reviews_oauth.sql', '0033_google_contact_platform.sql', '0036_amazon_in_seller.sql'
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
    AMAZON_IN_SELLER_OUTGOING_DOMAIN: 'helixcer.win',
    AMAZON_IN_SELLER_INCOMING_DOMAIN: 'marketplace.amazon.in',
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

test('Amazon India Seller channel creates with mailbox and no credentials', async () => {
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
      channelId: 'amazon-in-main',
      name: 'Amazon India Seller',
      connectorType: 'amazon_in_seller',
      config: {},
      credentials: {}
    })
  }), env);
  assert.equal(created.status, 201, await created.clone().text());
  const body = await created.json();
  assert.equal(body.ok, true);
  assert.equal(body.channelId, 'amazon-in-main');

  const listed = await handleRequest(new Request('https://api.chat.helixcer.com/api/channels', {
    headers: { Authorization: 'Bearer recovery-secret' }
  }), env);
  assert.equal(listed.status, 200, await listed.clone().text());
  const item = (await listed.json()).items.find((entry) => entry.channelId === 'amazon-in-main');
  assert.ok(item, 'created Amazon India Seller channel should appear in channel list');
  assert.equal(item.connectorType, 'amazon_in_seller');
  assert.equal(item.health, 'connected');
  assert.equal(item.setup.authMode, 'amazon_in_seller_email');
  assert.equal(item.setup.inboundEmail, 'amazon-in-main@helixcer.win');
  assert.equal(item.setup.callbackPath, '');
  assert.equal(item.setup.credentialsPresent, true);
  assert.ok(item.setup.credentialsVerifiedAt);

  const row = database.prepare('SELECT connector_type, provider_type, config_json FROM channels WHERE channel_id=?1')
    .get('amazon-in-main');
  assert.equal(row.connector_type, 'generic_http');
  assert.equal(row.provider_type, 'amazon_in_seller');
  const config = JSON.parse(row.config_json);
  assert.equal(config.authMode, 'amazon_in_seller_email');
  assert.equal(config.inboundEmail, 'amazon-in-main@helixcer.win');
  database.close();
});

test('bootstrap lists amazon_in_seller connector type', async () => {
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
  const amazon = types.find((entry) => entry.value === 'amazon_in_seller');
  assert.ok(amazon, 'amazon_in_seller should be listed in bootstrap connectorTypes');
  assert.equal(amazon.label, 'Amazon India Seller');
  database.close();
});

test('migration renames amazon_seller provider_type to amazon_in_seller', async () => {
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
    '0027_google_reviews_oauth.sql', '0033_google_contact_platform.sql'
  ]) {
    database.exec(await readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8'));
  }
  database.prepare(`INSERT INTO channels
    (channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES ('legacy-amazon','Legacy','generic_http','amazon_seller',1,'["text"]',
      '{"authMode":"amazon_seller_email"}','DATABASE',datetime('now'),datetime('now'),'ws_default')`).run();
  database.exec(await readFile(new URL('../migrations/0036_amazon_in_seller.sql', import.meta.url), 'utf8'));
  const row = database.prepare('SELECT provider_type, config_json FROM channels WHERE channel_id=?1')
    .get('legacy-amazon');
  assert.equal(row.provider_type, 'amazon_in_seller');
  assert.equal(JSON.parse(row.config_json).authMode, 'amazon_in_seller_email');
  database.close();
});

test('Worker email() uses MIME From header (not SES bounce envelope), keeps one thread, and extracts body', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  const created = await handleRequest(new Request('https://api.chat.helixcer.com/api/channels', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer recovery-secret',
      'Content-Type': 'application/json',
      Origin: 'https://chat.helixcer.com'
    },
    body: JSON.stringify({
      channelId: 'amazon-in-main',
      name: 'Helixcer',
      connectorType: 'amazon_in_seller',
      config: {},
      credentials: {}
    })
  }), env);
  assert.equal(created.status, 201);

  const buyerHeaderFrom = 'NISAR <g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in>';
  const buildEmail = ({ envelopeFrom, messageId, bodyText }) => {
    const rawMime = [
      `From: ${buyerHeaderFrom}`,
      'To: amazon-in-main@helixcer.win',
      'Subject: Product details enquiry from Amazon customer NISAR',
      `Message-ID: ${messageId}`,
      'Date: Wed, 02 Dec 2026 08:17:16 +0000',
      'MIME-Version: 1.0',
      'Content-Type: multipart/mixed;',
      '\tboundary="----=_Outer_1"',
      '',
      '------=_Outer_1',
      'Content-Type: multipart/alternative;',
      '\tboundary="----=_Inner_1"',
      '',
      '------=_Inner_1',
      'Content-Type: text/plain; charset=UTF-8',
      '',
      'You have received a message.',
      '',
      'ASIN: B0HFPRJ5NB',
      '------=_Inner_1',
      'Content-Type: text/html; charset=UTF-8',
      '',
      `<html><body><p>You have received a message.</p><p>ASIN: B0HFPRJ5NB</p><p><b>Message:</b></p><div>${bodyText}</div><p>View Message</p><p>Resolve case</p></body></html>`,
      '------=_Inner_1--',
      '------=_Outer_1--'
    ].join('\r\n');
    const hdrs = new Headers({
      from: buyerHeaderFrom,
      to: 'amazon-in-main@helixcer.win',
      subject: 'Product details enquiry from Amazon customer NISAR',
      'message-id': messageId,
      date: 'Wed, 02 Dec 2026 08:17:16 +0000'
    });
    return {
      from: envelopeFrom,
      to: 'amazon-in-main@helixcer.win',
      headers: hdrs,
      raw: new Response(rawMime).body,
      setReject(reason) {
        throw new Error(`Unexpected email reject: ${reason}`);
      }
    };
  };

  await worker.email(buildEmail({
    envelopeFrom: '010201a235ceef90-921b152d-4f51-4049-8fc0-abd27b7d015e-000000@eu-west-1.amazonses.com',
    messageId: '<010201a235ceef90-921b152d-4f51-4049-8fc0-abd27b7d015e-000000@eu-west-1.amazonses.com>',
    bodyText: 'Is it compatible with dgtf'
  }), env, { waitUntil() {} });

  await worker.email(buildEmail({
    envelopeFrom: '010201a235d45291-a2c371a9-2a98-4a51-8125-6d2906c00921-000000@eu-west-1.amazonses.com',
    messageId: '<010201a235d45291-a2c371a9-2a98-4a51-8125-6d2906c00921-000000@eu-west-1.amazonses.com>',
    bodyText: 'Second question about warranty'
  }), env, { waitUntil() {} });

  const contacts = database.prepare('SELECT contact_id, display_name FROM contacts').all();
  assert.equal(contacts.length, 1, 'both emails from same buyer must reuse one contact');
  assert.equal(contacts[0].display_name, 'NISAR');

  const identities = database.prepare('SELECT platform, profile_id FROM contact_identities').all();
  assert.equal(identities.length, 1);
  assert.equal(identities[0].platform, 'amazon_in_seller');
  assert.equal(identities[0].profile_id, 'g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in');

  const conversations = database.prepare('SELECT conversation_id FROM conversations').all();
  assert.equal(conversations.length, 1, 'both emails must stay in the same chat');

  const messages = database.prepare("SELECT text FROM messages WHERE direction='inbound' ORDER BY rowid ASC").all();
  assert.equal(messages.length, 2);
  assert.equal(messages[0].text, 'ASIN: B0HFPRJ5NB\n\nIs it compatible with dgtf');
  assert.equal(messages[1].text, 'ASIN: B0HFPRJ5NB\n\nSecond question about warranty');

  const channelRow = database.prepare('SELECT config_json FROM channels WHERE channel_id=?1').get('amazon-in-main');
  assert.ok(JSON.parse(channelRow.config_json).lastWebhookAt, 'lastWebhookAt should be stamped');

  database.close();
});

test('Amazon India Seller channel verify and outbound reply send threaded email via env.EMAIL', async () => {
  const { database, DB } = await testDatabase();
  const sentEmails = [];
  const env = envFor(DB, {
    EMAIL: {
      async send(payload) {
        sentEmails.push(payload);
        return { messageId: 'cf-msg-123' };
      }
    }
  });
  const headers = {
    Authorization: 'Bearer recovery-secret',
    'Content-Type': 'application/json',
    Origin: 'https://chat.helixcer.com'
  };

  const created = await handleRequest(new Request('https://api.chat.helixcer.com/api/channels', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      channelId: 'amazon-in-main',
      name: 'Helixcer',
      connectorType: 'amazon_in_seller',
      config: {},
      credentials: {}
    })
  }), env);
  assert.equal(created.status, 201);

  // Verify ("Recheck connection") must succeed for amazon_in_seller
  const verified = await handleRequest(new Request('https://api.chat.helixcer.com/api/channels/amazon-in-main/verify', {
    method: 'POST',
    headers
  }), env);
  assert.equal(verified.status, 200, await verified.clone().text());
  const verifyBody = await verified.json();
  assert.equal(verifyBody.ok, true);
  assert.equal(verifyBody.health, 'connected');
  assert.equal(verifyBody.inboundEmail, 'amazon-in-main@helixcer.win');

  // Receive a real-format Amazon India email
  const buyerHeaderFrom = '"NISAR" <g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in>';
  const inboundMessageId = '<010201a2360b7798-489d9cd2-18a9-4c0c-8dd3-a788a52e163c-000000@eu-west-1.amazonses.com>';
  const rawMime = [
    `From: ${buyerHeaderFrom}`,
    'To: amazon-in-main@helixcer.win',
    'Subject: Product details enquiry from Amazon customer NISAR',
    `Message-ID: ${inboundMessageId}`,
    'Date: Wed, 02 Dec 2026 09:17:30 +0000',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    'You have received a message.',
    '------------- Message:  -------------',
    'Hello',
    '------------- End message -------------',
    'Was this review helpful?  https://sellercentral.amazon.in/gp/satisfaction/survey-form.html',
    'Resolve case https://sellercentral.amazon.in/messaging/no-response-needed',
    'SPC-EUAmazon-2128656227464029'
  ].join('\r\n');

  await worker.email({
    from: '010201a2360b7798-489d9cd2-18a9-4c0c-8dd3-a788a52e163c-000000@eu-west-1.amazonses.com',
    to: 'amazon-in-main@helixcer.win',
    headers: new Headers({
      from: buyerHeaderFrom,
      to: 'amazon-in-main@helixcer.win',
      subject: 'Product details enquiry from Amazon customer NISAR',
      'message-id': inboundMessageId,
      date: 'Wed, 02 Dec 2026 09:17:30 +0000'
    }),
    raw: new Response(rawMime).body,
    setReject(reason) {
      throw new Error(`Unexpected email reject: ${reason}`);
    }
  }, env, { waitUntil() {} });

  const inboundMsg = database.prepare("SELECT conversation_id, text FROM messages WHERE direction='inbound'").get();
  assert.equal(inboundMsg.text, 'Hello');

  // Simulate legacy channel config without verifiedProviderId to confirm backward compatibility
  const row = database.prepare('SELECT config_json FROM channels WHERE channel_id=?1').get('amazon-in-main');
  const legacyConfig = JSON.parse(row.config_json);
  delete legacyConfig.verifiedProviderId;
  database.prepare('UPDATE channels SET config_json=?1 WHERE channel_id=?2')
    .run(JSON.stringify(legacyConfig), 'amazon-in-main');

  // Send outbound reply
  const pending = [];
  const sent = await handleRequest(new Request(`https://api.chat.helixcer.com/api/conversations/${inboundMsg.conversation_id}/messages`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      channelId: 'amazon-in-main',
      text: 'Order will be shipped soon'
    })
  }), env, { waitUntil(p) { pending.push(p); } });
  assert.equal(sent.status, 202, await sent.clone().text());
  const sentBody = await sent.json();
  assert.equal(sentBody.ok, true);
  await Promise.all(pending);

  const outboundRow = database.prepare('SELECT status, provider_message_id FROM messages WHERE message_id=?1')
    .get(sentBody.item.messageId);
  assert.equal(outboundRow.status, 'sent');
  assert.equal(outboundRow.provider_message_id, 'cf-msg-123');

  assert.equal(sentEmails.length, 1);
  assert.deepEqual(sentEmails[0].from, { email: 'amazon-in-main@helixcer.win', name: 'Helixcer' });
  assert.equal(sentEmails[0].to, 'g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in');
  assert.equal(sentEmails[0].replyTo, 'amazon-in-main@helixcer.win');
  assert.equal(sentEmails[0].subject, 'Re: Product details enquiry from Amazon customer NISAR');
  assert.equal(sentEmails[0].text, 'Order will be shipped soon');
  assert.deepEqual(sentEmails[0].headers, {
    'In-Reply-To': inboundMessageId,
    References: inboundMessageId
  });

  // Confirm E_SENDER_NOT_VERIFIED surfaces actionable guidance
  env.EMAIL = {
    async send() {
      const err = new Error('E_SENDER_NOT_VERIFIED: sender domain helixcer.win is not verified');
      err.code = 'E_SENDER_NOT_VERIFIED';
      throw err;
    }
  };
  const pendingFail = [];
  const failedReq = await handleRequest(new Request(`https://api.chat.helixcer.com/api/conversations/${inboundMsg.conversation_id}/messages`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      channelId: 'amazon-in-main',
      text: 'Second reply'
    })
  }), env, { waitUntil(p) { pendingFail.push(p); } });
  assert.equal(failedReq.status, 202);
  const failedBody = await failedReq.json();
  await Promise.all(pendingFail);
  const failedRow = database.prepare('SELECT status, error FROM messages WHERE message_id=?1')
    .get(failedBody.item.messageId);
  assert.equal(failedRow.status, 'failed');
  assert.match(failedRow.error, /Email Sending for helixcer\.win/i);

  // Destination-verification failure (Email Sending not onboarded for the sender
  // domain => Cloudflare only allows verified destinations) must surface the
  // same actionable guidance.
  env.EMAIL = {
    async send() {
      const err = new Error('destination address is not a verified address');
      err.code = 'E_DESTINATION_NOT_VERIFIED';
      throw err;
    }
  };
  const pendingDest = [];
  const destReq = await handleRequest(new Request(`https://api.chat.helixcer.com/api/conversations/${inboundMsg.conversation_id}/messages`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      channelId: 'amazon-in-main',
      text: 'Third reply'
    })
  }), env, { waitUntil(p) { pendingDest.push(p); } });
  assert.equal(destReq.status, 202);
  const destBody = await destReq.json();
  await Promise.all(pendingDest);
  const destRow = database.prepare('SELECT status, error FROM messages WHERE message_id=?1')
    .get(destBody.item.messageId);
  assert.equal(destRow.status, 'failed');
  assert.match(destRow.error, /Enable Email Sending for helixcer\.win/i);

  // Seller echo: replying from Seller Central makes Amazon email the seller mailbox
  // `"Amazon.in" <donotreply@amazon.com>` / `Your email to NISAR` with the seller's own text.
  // It must NOT create a donotreply@amazon.com contact; it syncs as outbound to NISAR.
  const echoRawMime = [
    'From: "Amazon.in" <donotreply@amazon.com>',
    'To: amazon-in-main@helixcer.win',
    'Reply-To: "Amazon.in" <donotreply@amazon.com>',
    'Subject: Your email to NISAR',
    'Message-ID: <echo-1@eu-west-1.amazonses.com>',
    'Date: Wed, 02 Dec 2026 09:53:41 +0000',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    '',
    'You have received a message.',
    '------------- Message:  -------------',
    'Your product will be shipped soon',
    '------------- End message -------------'
  ].join('\r\n');
  await worker.email({
    from: '010201a2362c9690-4d3dcc29-53ef-4263-b29b-17261b576a48-000000@eu-west-1.amazonses.com',
    to: 'amazon-in-main@helixcer.win',
    headers: new Headers({
      from: '"Amazon.in" <donotreply@amazon.com>',
      to: 'amazon-in-main@helixcer.win',
      'reply-to': '"Amazon.in" <donotreply@amazon.com>',
      subject: 'Your email to NISAR',
      'message-id': '<echo-1@eu-west-1.amazonses.com>',
      date: 'Wed, 02 Dec 2026 09:53:41 +0000'
    }),
    raw: new Response(echoRawMime).body,
    setReject(reason) {
      throw new Error(`Unexpected email reject: ${reason}`);
    }
  }, env, { waitUntil() {} });

  const identities = database.prepare("SELECT profile_id FROM contact_identities WHERE platform='amazon_in_seller' ORDER BY created_at").all();
  assert.deepEqual(
    identities.map((row) => row.profile_id),
    ['g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in'],
    'echo must not create donotreply@amazon.com contact'
  );

  const syncedEcho = database.prepare("SELECT conversation_id, direction, status, text FROM messages WHERE text='Your product will be shipped soon'").get();
  assert.equal(syncedEcho.conversation_id, inboundMsg.conversation_id);
  assert.equal(syncedEcho.direction, 'outbound');
  assert.equal(syncedEcho.status, 'sent');
  assert.equal(syncedEcho.text, 'Your product will be shipped soon');

  const echoConversationCount = database.prepare('SELECT COUNT(1) AS n FROM conversations cv JOIN contacts c ON c.contact_id=cv.contact_id WHERE c.display_name=?1').get('Amazon.in').n;
  assert.equal(echoConversationCount, 0, 'echo must not create Amazon.in/donotreply conversation');

  database.close();
});

test('Amazon India Seller inbound rejects mail not from the incoming domain', async () => {
  const { database, DB } = await testDatabase();
  const env = envFor(DB);
  await handleRequest(new Request('https://api.chat.helixcer.com/api/channels', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer recovery-secret',
      'Content-Type': 'application/json',
      Origin: 'https://chat.helixcer.com'
    },
    body: JSON.stringify({
      channelId: 'amazon-in-main',
      name: 'Amazon India Seller',
      connectorType: 'amazon_in_seller',
      config: {},
      credentials: {}
    })
  }), env);

  let rejectedReason = '';
  const rawMime = [
    'From: Suspicious <spammer@example.com>',
    'To: amazon-in-main@helixcer.win',
    'Subject: You won',
    'Message-ID: <spam-1@example.com>',
    'Date: Wed, 02 Dec 2026 10:00:00 +0000',
    'Content-Type: text/plain; charset=utf-8',
    '',
    'Claim your prize'
  ].join('\r\n');

  await worker.email({
    from: 'spammer@example.com',
    to: 'amazon-in-main@helixcer.win',
    headers: new Headers({
      from: 'Suspicious <spammer@example.com>',
      to: 'amazon-in-main@helixcer.win',
      subject: 'You won',
      'message-id': '<spam-1@example.com>',
      date: 'Wed, 02 Dec 2026 10:00:00 +0000'
    }),
    raw: new Response(rawMime).body,
    setReject(reason) {
      rejectedReason = String(reason);
    }
  }, env, { waitUntil() {} });

  assert.equal(rejectedReason, 'You are not allowed to send email to this email id');
  assert.doesNotMatch(rejectedReason, /amazon/i);
  const stored = database.prepare("SELECT COUNT(1) AS n FROM messages WHERE channel_id='amazon-in-main'").get().n;
  assert.equal(stored, 0, 'rejected mail must not be stored');

  database.close();
});
