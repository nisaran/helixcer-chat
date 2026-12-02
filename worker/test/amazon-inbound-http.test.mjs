import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractEmailAddresses,
  findAmazonInSellerRecipient,
  normalizeAmazonInboundEmail,
  stripHtmlToText,
  verifyAmazonInboundSecret
} from '../src/amazon-email.js';

const env = { AMAZON_IN_SELLER_EMAIL_DOMAIN: 'chat.amazon.helixcer.com' };

test('extractEmailAddresses pulls addresses from display-name lists', () => {
  assert.deepEqual(
    extractEmailAddresses('Buyer <buyer@marketplace.amazon.in>, ch_1@chat.amazon.helixcer.com'),
    ['buyer@marketplace.amazon.in', 'ch_1@chat.amazon.helixcer.com']
  );
});

test('findAmazonInSellerRecipient matches inside To lists', () => {
  const parsed = findAmazonInSellerRecipient(
    'Team <team@example.com>, Ch_ABC@chat.amazon.helixcer.com', env
  );
  assert.equal(parsed?.channelId, 'ch_abc');
  assert.equal(findAmazonInSellerRecipient('other@example.com', env), null);
});

test('normalize handles Mailgun form payloads', () => {
  const out = normalizeAmazonInboundEmail({
    recipient: 'ch_1@chat.amazon.helixcer.com',
    sender: 'buyer@marketplace.amazon.in',
    subject: 'Order question',
    'body-plain': 'Where is my order?',
    'Message-Id': '<mg-1@amazon>',
    Date: 'Mon, 01 Dec 2026 10:00:00 +0530'
  });
  assert.equal(out.provider, 'mailgun');
  assert.equal(out.to, 'ch_1@chat.amazon.helixcer.com');
  assert.equal(out.from, 'buyer@marketplace.amazon.in');
  assert.match(out.text, /Where is my order/);
  assert.equal(out.messageId, '<mg-1@amazon>');
});

test('normalize handles SendGrid Parse payloads', () => {
  const out = normalizeAmazonInboundEmail({
    from: 'buyer@marketplace.amazon.in',
    to: 'ch_2@chat.amazon.helixcer.com',
    subject: 'Hi',
    text: 'Hello seller',
    headers: JSON.stringify({ 'Message-ID': '<sg-2@amazon>', Date: 'Mon, 01 Dec 2026 10:00:00 +0530' })
  });
  assert.equal(out.text, 'Hello seller');
  assert.equal(out.messageId, '<sg-2@amazon>');
});

test('normalize handles Postmark JSON payloads', () => {
  const out = normalizeAmazonInboundEmail({
    From: 'buyer@marketplace.amazon.in',
    To: 'ch_3@chat.amazon.helixcer.com',
    Subject: 'Postmark',
    TextBody: 'Via Postmark',
    MessageID: 'pm-3',
    Date: '2026-12-01T10:00:00+05:30',
    Headers: [{ Name: 'Message-ID', Value: '<pm-3@amazon>' }]
  });
  assert.equal(out.provider, 'postmark');
  assert.equal(out.text, 'Via Postmark');
  assert.equal(out.messageId, 'pm-3');
});

test('normalize falls back to stripped HTML when no plain text', () => {
  const out = normalizeAmazonInboundEmail({
    to: 'ch_4@chat.amazon.helixcer.com',
    from: 'buyer@marketplace.amazon.in',
    html: '<p>Hello<br>from HTML</p>'
  });
  assert.equal(out.text, 'Hello\nfrom HTML');
});

test('stripHtmlToText decodes entities', () => {
  assert.equal(stripHtmlToText('<p>A &amp; B</p>'), 'A & B');
});

test('verifyAmazonInboundSecret accepts header and bearer, rejects wrong', () => {
  const secretEnv = { ...env, AMAZON_IN_SELLER_INBOUND_SECRET: 's3cret-token' };
  const headers = (obj) => ({ get: (k) => obj[k.toLowerCase()] ?? '' });
  assert.equal(verifyAmazonInboundSecret({
    headers: headers({ 'x-amazon-inbound-secret': 's3cret-token' }),
    url: 'https://api.example/webhooks/amazon-in-seller/inbound',
    env: secretEnv
  }).ok, true);
  assert.equal(verifyAmazonInboundSecret({
    headers: headers({ authorization: 'Bearer s3cret-token' }),
    url: 'https://api.example/webhooks/amazon-in-seller/inbound',
    env: secretEnv
  }).ok, true);
  assert.equal(verifyAmazonInboundSecret({
    headers: headers({ 'x-amazon-inbound-secret': 'wrong' }),
    url: 'https://api.example/webhooks/amazon-in-seller/inbound',
    env: secretEnv
  }).ok, false);
  assert.equal(verifyAmazonInboundSecret({
    headers: headers({}),
    url: 'https://api.example/webhooks/amazon-in-seller/inbound?secret=s3cret-token',
    env: secretEnv
  }).ok, true);
});

test('verifyAmazonInboundSecret reports unconfigured when secret missing', () => {
  const headers = { get: () => '' };
  const result = verifyAmazonInboundSecret({ headers, url: 'https://x/', env });
  assert.equal(result.configured, false);
  assert.equal(result.ok, false);
});
