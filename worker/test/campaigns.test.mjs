import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import {
  applyTextVariables,
  campaignTemplatePreview,
  buildTemplateComponentsFromMappings,
  campaignCountsFromRows,
  campaignFinalStatus,
  preferCampaignRecipientStatus,
  resolveCampaignVariableValue
} from '../src/campaigns.js';

test('campaign variable resolution prefers contact fields, CSV headers, and constants', () => {
  assert.equal(resolveCampaignVariableValue({ source: 'contact.displayName' }, {
    contact: { displayName: 'Ada' }
  }), 'Ada');
  assert.equal(resolveCampaignVariableValue({ source: 'field.Phone' }, {
    row: { Phone: '919999999999' }
  }), '919999999999');
  assert.equal(resolveCampaignVariableValue({ source: 'constant', value: 'Hello' }, {}), 'Hello');
  assert.equal(resolveCampaignVariableValue({ source: 'workspace.name' }, {
    workspace: { name: 'Helixcer' }
  }), 'Helixcer');
});

test('campaign text templates substitute mapped variables', () => {
  const text = applyTextVariables('Hello {{name}} from {{company}}', [
    { key: 'name', source: 'contact.displayName' },
    { key: 'company', source: 'constant', value: 'Helixcer' }
  ], { contact: { displayName: 'Ada' } });
  assert.equal(text, 'Hello Ada from Helixcer');
});

test('campaign template components build media links and text parameters', () => {
  const components = buildTemplateComponentsFromMappings([
    { kind: 'media', componentType: 'header', mediaType: 'image', source: 'url', value: 'https://cdn.example/a.jpg' },
    { kind: 'text', componentType: 'body', parameterIndex: 0, source: 'contact.displayName' }
  ], { contact: { displayName: 'Ada' } });
  assert.deepEqual(components[0], {
    type: 'header',
    parameters: [{ type: 'image', image: { link: 'https://cdn.example/a.jpg' } }]
  });
  assert.deepEqual(components[1], {
    type: 'body',
    parameters: [{ type: 'text', text: 'Ada' }]
  });
});

test('campaign template components keep coupon codes and carousel card variables', () => {
  const components = buildTemplateComponentsFromMappings([
    { kind: 'text', componentType: 'body', parameterIndex: 0, source: 'constant', value: 'Hello' },
    { kind: 'copy_code', componentType: 'button', buttonIndex: 0, subType: 'copy_code', source: 'constant', value: 'SAVE20' },
    { kind: 'text', componentType: 'body', cardIndex: 1, parameterIndex: 0, source: 'constant', value: 'Second' },
    { kind: 'text', componentType: 'body', cardIndex: 0, parameterIndex: 0, source: 'constant', value: 'First' },
    { kind: 'text', componentType: 'button', cardIndex: 0, buttonIndex: 0, subType: 'url', source: 'constant', value: 'sku-1' }
  ], {});
  assert.deepEqual(components[0], {
    type: 'body',
    parameters: [{ type: 'text', text: 'Hello' }]
  });
  assert.deepEqual(components[1], {
    type: 'button',
    sub_type: 'copy_code',
    index: '0',
    parameters: [{ type: 'coupon_code', coupon_code: 'SAVE20' }]
  });
  assert.equal(components[2].type, 'carousel');
  assert.deepEqual(components[2].cards.map((card) => card.card_index), [0, 1]);
  assert.deepEqual(components[2].cards[0].components, [
    { type: 'body', parameters: [{ type: 'text', text: 'First' }] },
    { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: 'sku-1' }] }
  ]);
  assert.deepEqual(components[2].cards[1].components, [
    { type: 'body', parameters: [{ type: 'text', text: 'Second' }] }
  ]);
});

test('campaign counts and final status aggregate recipient delivery', () => {
  const counts = campaignCountsFromRows([
    { status: 'delivered' },
    { status: 'read' },
    { status: 'failed' },
    { status: 'pending' }
  ]);
  assert.deepEqual(counts, {
    totalCount: 4,
    pendingCount: 1,
    sentCount: 2,
    deliveredCount: 2,
    readCount: 1,
    failedCount: 1
  });
  assert.equal(campaignFinalStatus(counts), 'sending');
  assert.equal(campaignFinalStatus({ ...counts, pendingCount: 0 }), 'completed_with_errors');
  assert.equal(preferCampaignRecipientStatus('sent', 'delivered'), 'delivered');
  assert.equal(preferCampaignRecipientStatus('failed', 'read'), 'failed');
});

test('campaigns migration creates campaign tables', async () => {
  const sql = await readFile(new URL('../migrations/0021_campaigns.sql', import.meta.url), 'utf8');
  const database = new DatabaseSync(':memory:');
  database.exec(sql);
  const tables = database.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((row) => row.name);
  assert.ok(tables.includes('campaigns'));
  assert.ok(tables.includes('campaign_recipients'));
});

test('campaign schedule migration adds scheduled_at', async () => {
  const database = new DatabaseSync(':memory:');
  database.exec(await readFile(new URL('../migrations/0021_campaigns.sql', import.meta.url), 'utf8'));
  database.exec(await readFile(new URL('../migrations/0028_campaign_scheduled_at.sql', import.meta.url), 'utf8'));
  const columns = database.prepare("SELECT name FROM pragma_table_info('campaigns')").all().map((row) => row.name);
  assert.ok(columns.includes('scheduled_at'));
});

test('campaign template previews defer to approved copy for new and legacy name-only previews', () => {
  assert.equal(campaignTemplatePreview('', 'outstanding_reminder_amt'), '');
  assert.equal(campaignTemplatePreview('outstanding_reminder_amt', 'outstanding_reminder_amt'), '');
  assert.equal(campaignTemplatePreview('  outstanding_reminder_amt  ', 'outstanding_reminder_amt'), '');
  assert.equal(campaignTemplatePreview('Hello Ada, your payment is due.', 'outstanding_reminder_amt'), 'Hello Ada, your payment is due.');
});
