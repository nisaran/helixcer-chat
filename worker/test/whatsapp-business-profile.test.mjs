import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WHATSAPP_BUSINESS_VERTICALS,
  buildWhatsAppBusinessProfileUpdatePayload,
  fetchWhatsAppBusinessProfile,
  normalizeWhatsAppBusinessProfile,
  parseWhatsAppBusinessProfileResponse,
  updateWhatsAppBusinessProfileOnMeta,
  validateWhatsAppBusinessProfileUpdate
} from '../src/whatsapp-business-profile.js';

test('normalizeWhatsAppBusinessProfile maps Meta fields and first website', () => {
  const profile = normalizeWhatsAppBusinessProfile({
    about: 'Hello',
    address: '12 Market St',
    description: 'Retail shop',
    email: 'hello@example.com',
    profile_picture_url: 'https://cdn.example/p.jpg',
    websites: ['https://example.com', 'https://other.example'],
    vertical: 'RETAIL'
  });
  assert.equal(profile.website, 'https://example.com');
  assert.equal(profile.profilePictureUrl, 'https://cdn.example/p.jpg');
  assert.equal(profile.vertical, 'RETAIL');
  assert.equal(profile.websites.length, 2);
});

test('parseWhatsAppBusinessProfileResponse reads data array from Meta', () => {
  const profile = parseWhatsAppBusinessProfileResponse({
    data: [{
      description: 'From Meta',
      websites: ['https://helixcer.com'],
      vertical: 'PROF_SERVICES'
    }]
  });
  assert.equal(profile.description, 'From Meta');
  assert.equal(profile.website, 'https://helixcer.com');
  assert.equal(profile.vertical, 'PROF_SERVICES');
});

test('validateWhatsAppBusinessProfileUpdate rejects invalid email and website', () => {
  assert.throws(() => validateWhatsAppBusinessProfileUpdate({ email: 'not-an-email' }), /valid email/i);
  assert.throws(() => validateWhatsAppBusinessProfileUpdate({ website: 'example.com' }), /http/i);
  assert.throws(() => validateWhatsAppBusinessProfileUpdate({ vertical: 'NOPE' }), /valid WhatsApp business category/i);
  const ok = validateWhatsAppBusinessProfileUpdate({
    description: 'A shop',
    email: 'a@b.co',
    website: 'https://b.co',
    vertical: 'RETAIL'
  });
  assert.equal(ok.website, 'https://b.co');
  assert.deepEqual(ok.websites, ['https://b.co']);
});

test('buildWhatsAppBusinessProfileUpdatePayload omits empty text fields', () => {
  const body = buildWhatsAppBusinessProfileUpdatePayload({
    description: '',
    address: 'Somewhere',
    email: '',
    website: '',
    vertical: 'OTHER',
    profilePictureHandle: '4:abc'
  });
  assert.equal(body.messaging_product, 'whatsapp');
  assert.equal(body.address, 'Somewhere');
  assert.equal(body.vertical, 'OTHER');
  assert.equal(body.profile_picture_handle, '4:abc');
  assert.equal('description' in body, false);
  assert.equal('email' in body, false);
  assert.equal('websites' in body, false);
});

test('WHATSAPP_BUSINESS_VERTICALS includes Not set and RETAIL', () => {
  assert.ok(WHATSAPP_BUSINESS_VERTICALS.some((row) => row.value === ''));
  assert.ok(WHATSAPP_BUSINESS_VERTICALS.some((row) => row.value === 'RETAIL'));
});

test('fetchWhatsAppBusinessProfile calls phone-number Graph endpoint', async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return {
      ok: true,
      json: async () => ({
        data: [{ description: 'Live', websites: ['https://example.com'], vertical: 'RETAIL' }]
      })
    };
  };
  const profile = await fetchWhatsAppBusinessProfile(
    { META_GRAPH_API_VERSION: 'v26.0' },
    { config: { phoneNumberId: '12345', apiVersion: 'v26.0' } },
    { accessToken: 'token-1' },
    fetchImpl
  );
  assert.equal(profile.description, 'Live');
  assert.match(calls[0].url, /\/12345\/whatsapp_business_profile/);
  assert.match(calls[0].url, /fields=/);
  assert.equal(calls[0].options.headers.Authorization, 'Bearer token-1');
});

test('updateWhatsAppBusinessProfileOnMeta posts writable fields', async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    return { ok: true, json: async () => ({ success: true }) };
  };
  const result = await updateWhatsAppBusinessProfileOnMeta(
    {},
    { config: { phoneNumberId: '999', apiVersion: 'v26.0' } },
    { accessToken: 'token-2' },
    { description: 'Updated', vertical: 'RETAIL' },
    fetchImpl
  );
  assert.equal(result.ok, true);
  assert.equal(calls[0].options.method, 'POST');
  const body = JSON.parse(calls[0].options.body);
  assert.equal(body.messaging_product, 'whatsapp');
  assert.equal(body.description, 'Updated');
  assert.equal(body.vertical, 'RETAIL');
});
