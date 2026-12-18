import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import {
  WHATSAPP_OPT_IN,
  WHATSAPP_OPT_OUT,
  applyWhatsAppOptInFromInbound,
  assertWhatsAppMarketingAllowed,
  getMessageOptInSettings,
  messageMatchesOptInPhrase,
  normalizeOptInPhrases,
  normalizeWhatsAppOptInStatus,
  updateMessageOptInSettings
} from '../src/message-opt-in.js';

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
}

async function fixture() {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE contacts (
      workspace_id TEXT NOT NULL,
      contact_id TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT '',
      PRIMARY KEY (workspace_id, contact_id)
    );
    CREATE TABLE conversations (
      workspace_id TEXT NOT NULL,
      conversation_id TEXT NOT NULL,
      contact_id TEXT NOT NULL,
      PRIMARY KEY (workspace_id, conversation_id)
    );
    CREATE TABLE channels (
      workspace_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      connector_type TEXT NOT NULL DEFAULT 'whatsapp_cloud',
      PRIMARY KEY (workspace_id, channel_id)
    );
    CREATE TABLE workspace_message_opt_in (
      workspace_id TEXT PRIMARY KEY,
      whatsapp_enabled INTEGER NOT NULL DEFAULT 0,
      whatsapp_opt_in_phrases_json TEXT NOT NULL DEFAULT '[]',
      whatsapp_opt_out_phrases_json TEXT NOT NULL DEFAULT '["STOP"]',
      updated_at TEXT NOT NULL DEFAULT '',
      updated_by TEXT NOT NULL DEFAULT ''
    );
  `);
  database.exec(await readFile(new URL('../migrations/0056_message_opt_in.sql', import.meta.url), 'utf8'));
  const workspaceId = 'ws-opt-in';
  const channelId = 'ch-wa-1';
  const now = new Date().toISOString();
  database.prepare(`INSERT INTO channels (workspace_id,channel_id,connector_type)
    VALUES (?1,?2,'whatsapp_cloud')`).run(workspaceId, channelId);
  database.exec(await readFile(new URL('../migrations/0057_channel_message_opt_in.sql', import.meta.url), 'utf8'));
  database.prepare(`INSERT INTO contacts (workspace_id,contact_id,display_name,updated_at)
    VALUES (?1,?2,?3,?4)`).run(workspaceId, 'contact-1', 'Ada', now);
  database.prepare(`INSERT INTO conversations (workspace_id,conversation_id,contact_id)
    VALUES (?1,?2,?3)`).run(workspaceId, 'conv-1', 'contact-1');
  return { database, DB: new TestD1(database), workspaceId, channelId };
}

test('phrase helpers normalize and match exact inbound text', () => {
  assert.deepEqual(normalizeOptInPhrases('START, stop\nSTART'), ['START', 'stop']);
  assert.equal(normalizeWhatsAppOptInStatus('opt out'), WHATSAPP_OPT_OUT);
  assert.equal(normalizeWhatsAppOptInStatus('OPT-IN'), WHATSAPP_OPT_IN);
  assert.equal(messageMatchesOptInPhrase('STOP', ['stop']), true);
  assert.equal(messageMatchesOptInPhrase('please STOP', ['STOP']), false);
});

test('settings CRUD and marketing gate are scoped to a channel', async () => {
  const { DB, workspaceId, channelId, database } = await fixture();
  const defaults = await getMessageOptInSettings({ DB }, workspaceId, channelId);
  assert.equal(defaults.enabled, false);
  assert.equal(defaults.channelId, channelId);

  const saved = await updateMessageOptInSettings({ DB }, workspaceId, channelId, {
    whatsappEnabled: true,
    whatsappOptInPhrases: ['START', 'YES'],
    whatsappOptOutPhrases: ['STOP', 'UNSUBSCRIBE']
  }, { user: { email: 'owner@example.com' } });
  assert.equal(saved.enabled, true);
  assert.equal(saved.channelId, channelId);
  assert.deepEqual(saved.optInPhrases, ['START', 'YES']);
  assert.deepEqual(saved.optOutPhrases, ['STOP', 'UNSUBSCRIBE']);

  const otherChannel = 'ch-wa-2';
  database.prepare(`INSERT INTO channels (workspace_id,channel_id,connector_type)
    VALUES (?1,?2,'whatsapp_cloud')`).run(workspaceId, otherChannel);
  const other = await getMessageOptInSettings({ DB }, workspaceId, otherChannel);
  assert.equal(other.enabled, false);

  await assert.doesNotReject(() => assertWhatsAppMarketingAllowed({ DB }, workspaceId, 'contact-1', {
    channel: { channelId, connectorType: 'whatsapp_cloud' }
  }));

  database.prepare(`UPDATE contacts SET whatsapp_opt_in=?3 WHERE workspace_id=?1 AND contact_id=?2`)
    .run(workspaceId, 'contact-1', WHATSAPP_OPT_OUT);
  await assert.rejects(
    () => assertWhatsAppMarketingAllowed({ DB }, workspaceId, 'contact-1', {
      channel: { channelId, connectorType: 'whatsapp_cloud' }
    }),
    /opted out/i
  );
  await assert.doesNotReject(() => assertWhatsAppMarketingAllowed({ DB }, workspaceId, 'contact-1', {
    channel: { channelId: otherChannel, connectorType: 'whatsapp_cloud' }
  }));
});

test('inbound STOP and START phrases update contact WhatsApp Opt-In for that channel', async () => {
  const { DB, workspaceId, channelId } = await fixture();
  await updateMessageOptInSettings({ DB }, workspaceId, channelId, {
    whatsappEnabled: true,
    whatsappOptInPhrases: ['START'],
    whatsappOptOutPhrases: ['STOP']
  }, { user: { email: 'owner@example.com' } });

  const channel = { workspaceId, channelId, connectorType: 'whatsapp_cloud' };
  const optedOut = await applyWhatsAppOptInFromInbound({ DB }, channel, {
    conversationId: 'conv-1',
    message: { text: 'STOP' }
  });
  assert.equal(optedOut.changed, true);
  assert.equal(optedOut.whatsappOptIn, WHATSAPP_OPT_OUT);

  const optedIn = await applyWhatsAppOptInFromInbound({ DB }, channel, {
    conversationId: 'conv-1',
    preview: 'start'
  });
  assert.equal(optedIn.changed, true);
  assert.equal(optedIn.whatsappOptIn, WHATSAPP_OPT_IN);
});
