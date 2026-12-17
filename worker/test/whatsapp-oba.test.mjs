import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  parseWhatsAppObaStatus,
  publicWhatsAppObaState,
  validateWhatsAppObaRequest,
  whatsAppObaRequestBody
} from '../src/whatsapp-oba.js';

const valid = {
  businessWebsiteUrl: 'https://helixcer.com',
  primaryCountryOfOperation: 'India',
  primaryLanguage: 'English'
};

test('validateWhatsAppObaRequest requires website, country and language', () => {
  assert.throws(() => validateWhatsAppObaRequest({ ...valid, businessWebsiteUrl: '' }), /https/i);
  assert.throws(() => validateWhatsAppObaRequest({ ...valid, businessWebsiteUrl: 'http://helixcer.com' }), /https/i);
  assert.throws(() => validateWhatsAppObaRequest({ ...valid, primaryCountryOfOperation: ' ' }), /Country of operation is required/);
  assert.throws(() => validateWhatsAppObaRequest({ ...valid, primaryLanguage: '' }), /Primary language is required/);
});

test('validateWhatsAppObaRequest checks supporting links', () => {
  assert.throws(() => validateWhatsAppObaRequest({ ...valid, supportingLinks: ['notaurl'] }), /Supporting link 1/);
  const many = Array.from({ length: 6 }, (_, index) => `https://example.com/${index}`);
  assert.throws(() => validateWhatsAppObaRequest({ ...valid, supportingLinks: many }), /at most 5/);
  const parsed = validateWhatsAppObaRequest({
    ...valid,
    supportingLinks: 'https://a.example/x\n\nhttps://a.example/x\nhttps://b.example/y'
  });
  assert.deepEqual(parsed.supportingLinks, ['https://a.example/x', 'https://b.example/y']);
});

test('whatsAppObaRequestBody maps to Meta fields and omits empty optionals', () => {
  assert.deepEqual(whatsAppObaRequestBody(validateWhatsAppObaRequest(valid)), {
    business_website_url: 'https://helixcer.com/',
    primary_country_of_operation: 'India',
    primary_language: 'English'
  });
  const body = whatsAppObaRequestBody(validateWhatsAppObaRequest({
    ...valid,
    parentBusinessOrBrand: 'Helixcer',
    additionalSupportingInformation: 'Featured in press',
    supportingLinks: ['https://news.example/helixcer']
  }));
  assert.equal(body.parent_business_or_brand, 'Helixcer');
  assert.equal(body.additional_supporting_information, 'Featured in press');
  assert.deepEqual(body.supporting_links, ['https://news.example/helixcer']);
});

test('parseWhatsAppObaStatus reads the approved flag and request state', () => {
  assert.equal(parseWhatsAppObaStatus({ is_official_business_account: true }), 'approved');
  assert.equal(parseWhatsAppObaStatus({ is_official_business_account: false }), 'none');
  assert.equal(parseWhatsAppObaStatus({ is_official_business_account: false }, { requested: true }), 'pending');
  assert.equal(parseWhatsAppObaStatus({ official_business_account: { oba_status: 'REJECTED' } }, { requested: true }), 'rejected');
  assert.equal(parseWhatsAppObaStatus({ official_business_account: { oba_status: 'PENDING' } }), 'pending');
  assert.equal(parseWhatsAppObaStatus({ official_business_account: { oba_status: 'APPROVED' } }), 'approved');
});

test('publicWhatsAppObaState only exposes known statuses', () => {
  assert.deepEqual(publicWhatsAppObaState({ obaStatus: 'approved', obaCheckedAt: 't1', obaRequestedAt: 't0' }),
    { obaStatus: 'approved', obaCheckedAt: 't1', obaRequestedAt: 't0' });
  assert.equal(publicWhatsAppObaState({ obaStatus: 'weird' }).obaStatus, '');
});

test('worker checks OBA status on verify and new channels, and exposes the request route', async () => {
  const index = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(index, /\/api\/channel-data\/whatsapp-oba\/request/);
  const verify = index.slice(index.indexOf('async function verifyWhatsAppChannel'),
    index.indexOf('async function fetchWhatsAppObaStatus'));
  assert.match(verify, /refreshWhatsAppObaStatusQuietly/);
  const save = index.slice(index.indexOf('async function saveChannel('), index.indexOf('async function saveLegacyChannel'));
  assert.match(save, /refreshWhatsAppObaStatusQuietly/);
  const signup = index.slice(index.indexOf('async function completeWhatsAppEmbeddedSignup'),
    index.indexOf('async function getGoogleBusinessPending'));
  assert.match(signup, /refreshWhatsAppObaStatusQuietly/);
});
