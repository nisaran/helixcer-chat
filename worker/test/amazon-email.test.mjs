import test from 'node:test';
import assert from 'node:assert/strict';
import {
  amazonInboundEventFromEmail,
  amazonInSellerEmailDomain,
  amazonInSellerMailbox,
  extractPlainTextFromMime,
  parseAmazonInSellerRecipient
} from '../src/amazon-email.js';

test('amazonInSellerEmailDomain defaults to chat.amazon.helixcer.com', () => {
  assert.equal(amazonInSellerEmailDomain({}), 'chat.amazon.helixcer.com');
});

test('amazonInSellerEmailDomain reads AMAZON_IN_SELLER_EMAIL_DOMAIN', () => {
  assert.equal(
    amazonInSellerEmailDomain({ AMAZON_IN_SELLER_EMAIL_DOMAIN: 'Chat.Amazon.Helixcer.com' }),
    'chat.amazon.helixcer.com'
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
    amazonInSellerMailbox({ AMAZON_IN_SELLER_EMAIL_DOMAIN: 'chat.amazon.helixcer.com' }, 'ch_abc'),
    'ch_abc@chat.amazon.helixcer.com'
  );
});

test('amazonInSellerMailbox rejects empty channel ids', () => {
  assert.throws(() => amazonInSellerMailbox({}, ''), /channelId/i);
});

test('parseAmazonInSellerRecipient accepts matching domain only', () => {
  assert.deepEqual(
    parseAmazonInSellerRecipient('Ch_ABC@chat.amazon.helixcer.com', {}),
    {
      channelId: 'ch_abc',
      domain: 'chat.amazon.helixcer.com',
      address: 'ch_abc@chat.amazon.helixcer.com'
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

test('amazonInboundEventFromEmail builds storeInbound event', () => {
  const event = amazonInboundEventFromEmail({
    from: 'buyer@marketplace.amazon.in',
    to: 'ch_1@chat.amazon.helixcer.com',
    subject: 'Order question',
    text: 'Where is my order?',
    messageId: '<abc@amazon>'
  });
  assert.equal(event.channelProfileId, 'buyer@marketplace.amazon.in');
  assert.equal(event.preview, 'Where is my order?');
  assert.equal(event.messageType, 'text');
  assert.equal(event.providerMessageId, '<abc@amazon>');
});
