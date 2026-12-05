import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import {
  deleteStoredWhatsAppTemplate,
  findStoredWhatsAppTemplate,
  listStoredWhatsAppPaymentConfigurations,
  listStoredWhatsAppTemplates,
  replaceStoredWhatsAppPaymentConfigurations,
  paymentConfigurationsForWhatsAppChannel,
  replaceStoredWhatsAppTemplates,
  templatesForWhatsAppChannel,
  upsertStoredWhatsAppTemplate,
  whatsAppTemplateSyncedAt
} from '../src/whatsapp-template-store.js';

class TestD1Statement {
  constructor(statement, values = []) {
    this.statement = statement;
    this.values = values;
  }
  bind(...values) { return new TestD1Statement(this.statement, values); }
  async run() {
    this.statement.run(...this.values);
    return { success: true };
  }
  async first() { return this.statement.get(...this.values) || null; }
  async all() { return { results: this.statement.all(...this.values) }; }
}

async function database() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(await readFile(new URL('../migrations/0044_whatsapp_template_store.sql', import.meta.url), 'utf8'));
  sqlite.exec(await readFile(new URL('../migrations/0045_waba_template_store.sql', import.meta.url), 'utf8'));
  return {
    DB: {
      prepare(sql) { return new TestD1Statement(sqlite.prepare(sql)); },
      async batch(statements) {
        for (const statement of statements) await statement.run();
      }
    }
  };
}

const channel = {
  workspaceId: 'ws-1',
  channelId: 'ch-1',
  config: { wabaId: '111', phoneNumberId: '222' }
};

test('a channel sync replaces saved templates and keeps channel identifiers', async () => {
  const env = await database();
  await replaceStoredWhatsAppTemplates(env, channel, [
    {
      templateId: 't-old',
      name: 'old_one',
      language: { code: 'en' },
      status: 'APPROVED',
      category: 'UTILITY',
      components: [{ type: 'BODY', text: 'Old' }],
      variables: []
    }
  ]);
  await replaceStoredWhatsAppTemplates(env, channel, [
    {
      templateId: 't-1',
      name: 'order_update',
      language: { code: 'en' },
      status: 'APPROVED',
      category: 'UTILITY',
      components: [{ type: 'BODY', text: 'Hello {{1}}' }],
      variables: [{ key: '1', kind: 'text' }]
    },
    {
      templateId: 't-2',
      name: 'promo',
      language: { code: 'en' },
      status: 'PENDING',
      category: 'MARKETING',
      components: [],
      variables: []
    }
  ]);
  const saved = await listStoredWhatsAppTemplates(env, 'ws-1', { wabaId: '111' });
  assert.deepEqual(saved.map(item => item.name), ['order_update', 'promo']);
  assert.equal(saved[0].wabaId, '111');
  assert.equal(saved[0].components[0].text, 'Hello {{1}}');
  const approved = await listStoredWhatsAppTemplates(env, 'ws-1', { wabaId: '111', approvedOnly: true });
  assert.deepEqual(approved.map(item => item.name), ['order_update']);
  const otherPhone = { ...channel, channelId: 'ch-2', config: { wabaId: '111', phoneNumberId: '333' } };
  assert.equal((await findStoredWhatsAppTemplate(env, otherPhone, 'order_update', 'en')).templateId, 't-1');
  assert.ok(await whatsAppTemplateSyncedAt(env, 'ws-1', '111'));
});

test('create, update, and delete keep one saved template row', async () => {
  const env = await database();
  await upsertStoredWhatsAppTemplate(env, channel, {
    templateId: 't-1', name: 'welcome', language: { code: 'en_US' }, status: 'PENDING', category: 'UTILITY', components: [], variables: []
  });
  await upsertStoredWhatsAppTemplate(env, channel, {
    templateId: 't-1', name: 'welcome', language: { code: 'en_US' }, status: 'APPROVED', category: 'UTILITY', components: [{ type: 'BODY', text: 'Hi' }], variables: []
  });
  const saved = await listStoredWhatsAppTemplates(env, 'ws-1');
  assert.equal(saved.length, 1);
  assert.equal(saved[0].status, 'APPROVED');
  await deleteStoredWhatsAppTemplate(env, channel, { templateId: 't-1', name: 'welcome', language: 'en_US' });
  assert.deepEqual(await listStoredWhatsAppTemplates(env, 'ws-1'), []);
});

test('composer templates stay on the selected channel account', () => {
  const selected = { channelId: 'ch-1', config: { wabaId: '111' } };
  const templates = [
    { name: 'shared', wabaId: '111', status: 'APPROVED' },
    { name: 'other_account', wabaId: '999', status: 'APPROVED' },
    { name: 'untagged', status: 'APPROVED' }
  ];
  assert.deepEqual(templatesForWhatsAppChannel(templates, selected).map(item => item.name), ['shared']);
  assert.equal(templatesForWhatsAppChannel(templates, selected)[0].channelId, 'ch-1');
  assert.deepEqual(
    templatesForWhatsAppChannel(templates, selected, { allowUntagged: true }).map(item => item.name),
    ['shared', 'untagged']
  );
});

test('composer payment configurations stay on the selected channel account', () => {
  const selected = { channelId: 'ch-1', config: { wabaId: '111', phoneNumberId: '222' } };
  const rows = [
    { configurationName: 'shop_upi', wabaId: '111', status: 'Active', providerType: 'upi_vpa' },
    { configurationName: 'other_upi', wabaId: '999', status: 'Active', providerType: 'upi_vpa' },
    { configurationName: 'untagged', status: 'Active', providerType: 'upi_vpa' }
  ];
  const scoped = paymentConfigurationsForWhatsAppChannel(rows, selected);
  assert.deepEqual(scoped.map(item => item.configurationName), ['shop_upi']);
  assert.equal(scoped[0].channelId, 'ch-1');
  assert.equal(scoped[0].phoneNumberId, '222');
  assert.deepEqual(
    paymentConfigurationsForWhatsAppChannel(rows, selected, { allowUntagged: true }).map(item => item.configurationName),
    ['shop_upi', 'untagged']
  );
});

test('payment configurations are saved with the channel phone number', async () => {
  const env = await database();
  await replaceStoredWhatsAppPaymentConfigurations(env, channel, [
    { configurationName: 'Old', status: 'Inactive', providerType: 'upi_vpa', providerName: 'upi_vpa' },
    { configurationName: 'Federal_3250_UPI', status: 'Active', providerType: 'upi_vpa', providerName: 'upi_vpa', merchantVpa: 'shop@okaxis' }
  ]);
  await replaceStoredWhatsAppPaymentConfigurations(env, channel, [
    { configurationName: 'Federal_3250_UPI', status: 'Active', providerType: 'upi_vpa', providerName: 'upi_vpa', merchantVpa: 'shop@okaxis' }
  ]);
  const rows = await listStoredWhatsAppPaymentConfigurations(env, 'ws-1', '111');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].configurationName, 'Federal_3250_UPI');
  assert.equal(rows[0].wabaId, '111');
  assert.equal(rows[0].merchantVpa, 'shop@okaxis');
  const otherPhone = { ...channel, channelId: 'ch-2', config: { wabaId: '111', phoneNumberId: '333' } };
  await replaceStoredWhatsAppPaymentConfigurations(env, otherPhone, [
    { configurationName: 'Federal_3250_UPI', status: 'Active', providerType: 'upi_vpa', providerName: 'upi_vpa', merchantVpa: 'shop@okaxis' }
  ]);
  assert.equal((await listStoredWhatsAppPaymentConfigurations(env, 'ws-1', '111')).length, 1);
});
