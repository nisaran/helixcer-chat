import test from 'node:test';
import assert from 'node:assert/strict';
import {
  amazonInboundEventFromEmail,
  amazonInSellerEmailDomain,
  amazonInSellerMailbox,
  cleanAmazonEmailText,
  extractEmailDisplayName,
  extractPlainTextFromMime,
  parseAmazonInSellerRecipient
} from '../src/amazon-email.js';

test('amazonInSellerEmailDomain defaults to helixcer.win', () => {
  assert.equal(amazonInSellerEmailDomain({}), 'helixcer.win');
});

test('amazonInSellerEmailDomain reads AMAZON_IN_SELLER_EMAIL_DOMAIN', () => {
  assert.equal(
    amazonInSellerEmailDomain({ AMAZON_IN_SELLER_EMAIL_DOMAIN: 'Helixcer.Win' }),
    'helixcer.win'
  );
});

test('amazonInSellerEmailDomain falls back to legacy AMAZON_SELLER_EMAIL_DOMAIN', () => {
  assert.equal(
    amazonInSellerEmailDomain({ AMAZON_SELLER_EMAIL_DOMAIN: 'legacy.amazon.helixcer.com' }),
    'legacy.amazon.helixcer.com'
  );
});

test('amazonInSellerMailbox builds channel addresses', () => {
  assert.equal(
    amazonInSellerMailbox({ AMAZON_IN_SELLER_EMAIL_DOMAIN: 'helixcer.win' }, 'ch_abc'),
    'ch_abc@helixcer.win'
  );
});

test('amazonInSellerMailbox rejects empty channel ids', () => {
  assert.throws(() => amazonInSellerMailbox({}, ''), /channelId/i);
});

test('parseAmazonInSellerRecipient accepts matching domain only', () => {
  assert.deepEqual(
    parseAmazonInSellerRecipient('Ch_ABC@helixcer.win', {}),
    {
      channelId: 'ch_abc',
      domain: 'helixcer.win',
      address: 'ch_abc@helixcer.win'
    }
  );
  assert.equal(parseAmazonInSellerRecipient('ch_abc@other.example', {}), null);
});

test('extractPlainTextFromMime reads text/plain parts', () => {
  const mime = [
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="b1"',
    '',
    '--b1',
    'Content-Type: text/plain; charset=utf-8',
    '',
    'Hello from Amazon.in',
    '--b1',
    'Content-Type: text/html; charset=utf-8',
    '',
    '<p>Hello</p>',
    '--b1--'
  ].join('\n');
  assert.match(extractPlainTextFromMime(mime), /Hello from Amazon\.in/);
});

test('extractPlainTextFromMime prefers HTML buyer message when plain is truncated (Amazon template)', () => {
  const mime = [
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="b2"',
    'From: NISAR <g01gp0gvmscg8zs-ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in>',
    'Subject: Product details enquiry from Amazon customer NISAR',
    '',
    '--b2',
    'Content-Type: text/plain; charset=utf-8',
    '',
    'You have received a message.',
    '',
    'ASIN: B0HFPRJ5NB',
    '--b2',
    'Content-Type: text/html; charset=utf-8',
    '',
    '<html><body>',
    '<p>You have received a message.</p>',
    '<p>ASIN: B0HFPRJ5NB</p>',
    '<p><strong>Message:</strong></p>',
    '<p>Is it compatible with dgtf</p>',
    '<p>View Message | Resolve case | Report suspicious activity</p>',
    '<p>This service is provided solely for communication with buyers.</p>',
    '</body></html>',
    '--b2--'
  ].join('\n');
  const text = extractPlainTextFromMime(mime);
  assert.match(text, /ASIN: B0HFPRJ5NB/);
  assert.match(text, /Is it compatible with dgtf/);
  assert.doesNotMatch(text, /Resolve case/);
});

test('cleanAmazonEmailText extracts Message section', () => {
  const cleaned = cleanAmazonEmailText(
    'You have received a message.\nASIN: B0HFPRJ5NB\nMessage:\nIs it compatible with dgtf\nView Message\nResolve case'
  );
  assert.match(cleaned, /Is it compatible with dgtf/);
  assert.doesNotMatch(cleaned, /Resolve case/);
});

test('extractEmailDisplayName reads sender display name', () => {
  assert.equal(extractEmailDisplayName('NISAR <buyer@marketplace.amazon.in>'), 'NISAR');
  assert.equal(extractEmailDisplayName('"Nisar A" <buyer@marketplace.amazon.in>'), 'Nisar A');
  assert.equal(extractEmailDisplayName('buyer@marketplace.amazon.in'), '');
});

test('amazonInboundEventFromEmail uses sender display name for contact', () => {
  const event = amazonInboundEventFromEmail({
    from: 'NISAR <g01gp0gvmscg8zs-ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in>',
    to: 'ch_1@helixcer.win',
    subject: 'Product details enquiry',
    text: 'Is it compatible with dgtf'
  });
  assert.equal(event.displayName, 'NISAR');
  assert.equal(event.channelProfileId, 'g01gp0gvmscg8zs-ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in');
});

test('amazonInboundEventFromEmail builds storeInbound event', () => {
  const event = amazonInboundEventFromEmail({
    from: 'buyer@marketplace.amazon.in',
    to: 'ch_1@helixcer.win',
    subject: 'Order question',
    text: 'Where is my order?',
    messageId: '<abc@amazon>'
  });
  assert.equal(event.channelProfileId, 'buyer@marketplace.amazon.in');
  assert.equal(event.preview, 'Where is my order?');
  assert.equal(event.messageType, 'text');
  assert.equal(event.providerMessageId, '<abc@amazon>');
});
