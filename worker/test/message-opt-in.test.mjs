import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import {
  WHATSAPP_OPT_IN,
  WHATSAPP_OPT_OUT,
  applyWhatsAppOptInFromInbound,
  assertWhatsAppMarketingAllowed,
  autoReplyTextForOptInStatus,
  effectiveWhatsAppOptInStatus,
  getMessageOptInSettings,
  isWhatsAppMarketingOptedOut,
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
  `);
  database.exec(await readFile(new URL('../migrations/0056_message_opt_in.sql', import.meta.url), 'utf8'));
  database.exec(await readFile(new URL('../migrations/0059_message_opt_in_auto_reply.sql', import.meta.url), 'utf8'));
  const workspaceId = 'ws-opt-in';
  const now = new Date().toISOString();
  database.prepare(`INSERT INTO contacts (workspace_id,contact_id,display_name,updated_at)
    VALUES (?1,?2,?3,?4)`).run(workspaceId, 'contact-1', 'Ada', now);
  database.prepare(`INSERT INTO conversations (workspace_id,conversation_id,contact_id)
    VALUES (?1,?2,?3)`).run(workspaceId, 'conv-1', 'contact-1');
  return { database, DB: new TestD1(database), workspaceId };
}

test('phrase helpers normalize and match exact inbound text', () => {
  assert.deepEqual(normalizeOptInPhrases('START, stop\nSTART'), ['START', 'stop']);
  assert.equal(normalizeWhatsAppOptInStatus('opt out'), WHATSAPP_OPT_OUT);
  assert.equal(normalizeWhatsAppOptInStatus('OPT-IN'), WHATSAPP_OPT_IN);
  assert.equal(effectiveWhatsAppOptInStatus(''), WHATSAPP_OPT_IN);
  assert.equal(effectiveWhatsAppOptInStatus(null), WHATSAPP_OPT_IN);
  assert.equal(isWhatsAppMarketingOptedOut(''), false);
  assert.equal(isWhatsAppMarketingOptedOut(WHATSAPP_OPT_OUT), true);
  assert.equal(messageMatchesOptInPhrase('STOP', ['stop']), true);
  assert.equal(messageMatchesOptInPhrase('please STOP', ['STOP']), false);
});

test('settings CRUD and marketing gate honor WhatsApp opt-out', async () => {
  const { DB, workspaceId, database } = await fixture();
  const defaults = await getMessageOptInSettings({ DB }, workspaceId);
  assert.equal(defaults.whatsappEnabled, false);

  const saved = await updateMessageOptInSettings({ DB }, workspaceId, {
    whatsappEnabled: true,
    whatsappOptInPhrases: ['START', 'YES'],
    whatsappOptOutPhrases: ['STOP', 'UNSUBSCRIBE'],
    whatsappOptInAutoReplyEnabled: true,
    whatsappOptInAutoReplyMessage: 'You are opted in.',
    whatsappOptOutAutoReplyEnabled: true,
    whatsappOptOutAutoReplyMessage: 'You are opted out.'
  }, { user: { email: 'owner@example.com' } });
  assert.equal(saved.whatsappEnabled, true);
  assert.deepEqual(saved.whatsappOptInPhrases, ['START', 'YES']);
  assert.deepEqual(saved.whatsappOptOutPhrases, ['STOP', 'UNSUBSCRIBE']);
  assert.equal(saved.whatsappOptInAutoReplyEnabled, true);
  assert.equal(saved.whatsappOptInAutoReplyMessage, 'You are opted in.');
  assert.equal(saved.whatsappOptOutAutoReplyEnabled, true);
  assert.equal(saved.whatsappOptOutAutoReplyMessage, 'You are opted out.');
  assert.equal(autoReplyTextForOptInStatus(saved, WHATSAPP_OPT_IN), 'You are opted in.');
  assert.equal(autoReplyTextForOptInStatus(saved, WHATSAPP_OPT_OUT), 'You are opted out.');

  // Empty / Not set is treated as Opt-In.
  await assert.doesNotReject(() => assertWhatsAppMarketingAllowed({ DB }, workspaceId, 'contact-1', {
    channel: { connectorType: 'whatsapp_cloud' }
  }));

  database.prepare(`UPDATE contacts SET whatsapp_opt_in=?3 WHERE workspace_id=?1 AND contact_id=?2`)
    .run(workspaceId, 'contact-1', WHATSAPP_OPT_IN);
  await assert.doesNotReject(() => assertWhatsAppMarketingAllowed({ DB }, workspaceId, 'contact-1', {
    channel: { connectorType: 'whatsapp_cloud' }
  }));

  database.prepare(`UPDATE contacts SET whatsapp_opt_in=?3 WHERE workspace_id=?1 AND contact_id=?2`)
    .run(workspaceId, 'contact-1', WHATSAPP_OPT_OUT);
  await assert.rejects(
    () => assertWhatsAppMarketingAllowed({ DB }, workspaceId, 'contact-1', {
      channel: { connectorType: 'whatsapp_cloud' }
    }),
    /opted out/i
  );
  await assert.doesNotReject(() => assertWhatsAppMarketingAllowed({ DB }, workspaceId, 'contact-1', {
    channel: { connectorType: 'instagram' }
  }));
});

test('inbound STOP and START phrases update contact WhatsApp Opt-In', async () => {
  const { DB, workspaceId, database } = await fixture();
  await updateMessageOptInSettings({ DB }, workspaceId, {
    whatsappEnabled: true,
    whatsappOptInPhrases: ['START'],
    whatsappOptOutPhrases: ['STOP']
  }, { user: { email: 'owner@example.com' } });

  const channel = { workspaceId, connectorType: 'whatsapp_cloud', channelId: 'ch-1' };
  const optedOut = await applyWhatsAppOptInFromInbound({ DB }, channel, {
    conversationId: 'conv-1',
    message: { text: 'STOP' }
  });
  assert.equal(optedOut.changed, true);
  assert.equal(optedOut.whatsappOptIn, WHATSAPP_OPT_OUT);
  assert.equal(
    database.prepare(`SELECT whatsapp_opt_in,whatsapp_opt_in_source FROM contacts
      WHERE workspace_id=?1 AND contact_id=?2`).get(workspaceId, 'contact-1').whatsapp_opt_in,
    WHATSAPP_OPT_OUT
  );

  const optedIn = await applyWhatsAppOptInFromInbound({ DB }, channel, {
    conversationId: 'conv-1',
    preview: 'start'
  });
  assert.equal(optedIn.changed, true);
  assert.equal(optedIn.whatsappOptIn, WHATSAPP_OPT_IN);

  const unchanged = await applyWhatsAppOptInFromInbound({ DB }, channel, {
    conversationId: 'conv-1',
    message: { text: 'START' }
  });
  assert.equal(unchanged.changed, false);
});

test('inbound phrases return confirmation auto-reply text when enabled', async () => {
  const { DB, workspaceId } = await fixture();
  await updateMessageOptInSettings({ DB }, workspaceId, {
    whatsappEnabled: true,
    whatsappOptInPhrases: ['START'],
    whatsappOptOutPhrases: ['STOP'],
    whatsappOptInAutoReplyEnabled: true,
    whatsappOptInAutoReplyMessage: 'Thanks, you are opted in.',
    whatsappOptOutAutoReplyEnabled: true,
    whatsappOptOutAutoReplyMessage: 'You have been opted out.'
  }, { user: { email: 'owner@example.com' } });

  const channel = { workspaceId, connectorType: 'whatsapp_cloud', channelId: 'ch-1' };
  const optedOut = await applyWhatsAppOptInFromInbound({ DB }, channel, {
    conversationId: 'conv-1',
    message: { text: 'STOP' }
  });
  assert.equal(optedOut.changed, true);
  assert.equal(optedOut.autoReplyText, 'You have been opted out.');

  const optedIn = await applyWhatsAppOptInFromInbound({ DB }, channel, {
    conversationId: 'conv-1',
    message: { text: 'START' }
  });
  assert.equal(optedIn.changed, true);
  assert.equal(optedIn.autoReplyText, 'Thanks, you are opted in.');

  const again = await applyWhatsAppOptInFromInbound({ DB }, channel, {
    conversationId: 'conv-1',
    message: { text: 'START' }
  });
  assert.equal(again.changed, false);
  assert.equal(again.autoReplyText, 'Thanks, you are opted in.');
});

test('auto reply requires a confirmation message when enabled', async () => {
  const { DB, workspaceId } = await fixture();
  await assert.rejects(
    () => updateMessageOptInSettings({ DB }, workspaceId, {
      whatsappOptInAutoReplyEnabled: true,
      whatsappOptInAutoReplyMessage: ''
    }, { user: { email: 'owner@example.com' } }),
    /opt-in confirmation message/i
  );
});
