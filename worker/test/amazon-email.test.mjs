import test from 'node:test';
import assert from 'node:assert/strict';
import { amazonSellerEmailDomain, amazonSellerMailbox } from '../src/amazon-email.js';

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
