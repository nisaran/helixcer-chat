import test from 'node:test';
import assert from 'node:assert/strict';
import {
  amazonInboundEventFromEmail,
  amazonSellerEmailDomain,
  amazonSellerMailbox,
  extractPlainTextFromMime,
  parseAmazonSellerRecipient
} from '../src/amazon-email.js';

test('amazonSellerEmailDomain defaults to chat.amazon.helixcer.com', () => {
  assert.equal(amazonSellerEmailDomain({}), 'chat.amazon.helixcer.com');
});

test('amazonSellerEmailDomain reads AMAZON_SELLER_EMAIL_DOMAIN', () => {
  assert.equal(
    amazonSellerEmailDomain({ AMAZON_SELLER_EMAIL_DOMAIN: 'Chat.Amazon.Helixcer.com' }),
    'chat.amazon.helixcer.com'
  );
});

test('amazonSellerMailbox builds channel addresses', () => {
  assert.equal(
    amazonSellerMailbox({ AMAZON_SELLER_EMAIL_DOMAIN: 'chat.amazon.helixcer.com' }, 'ch_abc'),
    'ch_abc@chat.amazon.helixcer.com'
  );
});

test('amazonSellerMailbox rejects empty channel ids', () => {
  assert.throws(() => amazonSellerMailbox({}, ''), /channelId/i);
});

test('parseAmazonSellerRecipient accepts matching domain only', () => {
  assert.deepEqual(
    parseAmazonSellerRecipient('Ch_ABC@chat.amazon.helixcer.com', {}),
    {
      channelId: 'ch_abc',
      domain: 'chat.amazon.helixcer.com',
      address: 'ch_abc@chat.amazon.helixcer.com'
    }
  );
  assert.equal(parseAmazonSellerRecipient('ch_abc@mail.helixcer.com', {}), null);
});

test('extractPlainTextFromMime reads text/plain parts', () => {
  const mime = [
    'Content-Type: multipart/alternative; boundary="b"',
    '',
    '--b',
    'Content-Type: text/plain; charset=utf-8',
    '',
    'Hello buyer',
    '--b',
    'Content-Type: text/html; charset=utf-8',
    '',
    '<p>Hello buyer</p>',
    '--b--',
    ''
  ].join('\r\n');
  assert.match(extractPlainTextFromMime(mime), /Hello buyer/);
});

test('amazonInboundEventFromEmail builds storeInbound event', () => {
  const event = amazonInboundEventFromEmail({
    from: 'buyer@marketplace.amazon.in',
    to: 'ch_1@chat.amazon.helixcer.com',
    subject: 'Delivery enquiry',
    text: 'Where is my order?',
    messageId: '<abc@amazon>'
  });
  assert.equal(event.channelProfileId, 'buyer@marketplace.amazon.in');
  assert.match(event.text, /Delivery enquiry/);
  assert.match(event.text, /Where is my order/);
  assert.equal(event.providerMessageId, '<abc@amazon>');
});
