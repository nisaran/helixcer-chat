import test from 'node:test';
import assert from 'node:assert/strict';
import {
  amazonInboundEventFromEmail,
  amazonInSellerEmailDomain,
  amazonInSellerIncomingDomain,
  amazonInSellerIncomingDomains,
  amazonInSellerMailbox,
  amazonInSellerOutgoingDomain,
  classifyAmazonSellerEcho,
  cleanAmazonEmailText,
  composeAmazonInboxText,
  decodeRfc2047,
  extractAmazonEmailMetadata,
  extractAmazonSellerRecipientName,
  extractEmailDisplayName,
  extractMimeHeader,
  extractPlainTextFromMime,
  isAmazonBounceAddress,
  isAmazonIncomingSenderAllowed,
  isAmazonNoReplySystemAddress,
  parseAmazonInSellerRecipient,
  resolveAmazonSender
} from '../src/amazon-email.js';

test('amazonInSellerEmailDomain delegates to the outgoing domain', () => {
  assert.equal(
    amazonInSellerEmailDomain({ AMAZON_IN_SELLER_OUTGOING_DOMAIN: 'Helixcer.Win' }),
    'helixcer.win'
  );
  assert.throws(() => amazonInSellerEmailDomain({}), /AMAZON_IN_SELLER_OUTGOING_DOMAIN/);
});

test('amazonInSellerMailbox builds channel addresses', () => {
  assert.equal(
    amazonInSellerMailbox({ AMAZON_IN_SELLER_OUTGOING_DOMAIN: 'helixcer.win' }, 'ch_abc'),
    'ch_abc@helixcer.win'
  );
});

test('amazonInSellerMailbox requires the outgoing domain', () => {
  assert.throws(() => amazonInSellerMailbox({}, 'ch_abc'), /AMAZON_IN_SELLER_OUTGOING_DOMAIN/);
});

test('amazonInSellerMailbox rejects empty channel ids', () => {
  assert.throws(() => amazonInSellerMailbox({ AMAZON_IN_SELLER_OUTGOING_DOMAIN: 'helixcer.win' }, ''), /channelId/i);
});

test('amazonInSellerIncomingDomain defaults to marketplace.amazon.in', () => {
  assert.equal(amazonInSellerIncomingDomain({}), 'marketplace.amazon.in');
});

test('amazonInSellerIncomingDomain reads AMAZON_IN_SELLER_INCOMING_DOMAIN', () => {
  assert.equal(
    amazonInSellerIncomingDomain({ AMAZON_IN_SELLER_INCOMING_DOMAIN: 'Marketplace.Amazon.In' }),
    'marketplace.amazon.in'
  );
});

test('amazonInSellerIncomingDomains supports comma-separated lists', () => {
  assert.deepEqual(
    amazonInSellerIncomingDomains({ AMAZON_IN_SELLER_INCOMING_DOMAIN: 'marketplace.amazon.in, helixcer.com' }),
    ['marketplace.amazon.in', 'helixcer.com']
  );
});

test('isAmazonIncomingSenderAllowed accepts any domain in the list', () => {
  const env = { AMAZON_IN_SELLER_INCOMING_DOMAIN: 'marketplace.amazon.in,helixcer.com' };
  assert.equal(isAmazonIncomingSenderAllowed({ headerFrom: 'NISAR <g01+x@marketplace.amazon.in>' }, env), true);
  assert.equal(isAmazonIncomingSenderAllowed({ headerFrom: 'Nisar <nisaran@helixcer.com>' }, env), true);
  assert.equal(isAmazonIncomingSenderAllowed({ headerFrom: 'Spammer <spammer@example.com>' }, env), false);
});

test('amazonInSellerOutgoingDomain throws when AMAZON_IN_SELLER_OUTGOING_DOMAIN is unset', () => {
  assert.throws(() => amazonInSellerOutgoingDomain({}), /AMAZON_IN_SELLER_OUTGOING_DOMAIN/);
  assert.throws(() => amazonInSellerOutgoingDomain({ AMAZON_IN_SELLER_OUTGOING_DOMAIN: 'not-a-host' }), /AMAZON_IN_SELLER_OUTGOING_DOMAIN/);
});

test('amazonInSellerOutgoingDomain reads AMAZON_IN_SELLER_OUTGOING_DOMAIN', () => {
  assert.equal(
    amazonInSellerOutgoingDomain({ AMAZON_IN_SELLER_OUTGOING_DOMAIN: 'Helixcer.Win' }),
    'helixcer.win'
  );
});

test('amazonInSellerOutgoingDomain ignores the legacy EMAIL_DOMAIN var', () => {
  assert.throws(
    () => amazonInSellerOutgoingDomain({ AMAZON_IN_SELLER_EMAIL_DOMAIN: 'legacy.helixcer.com' }),
    /AMAZON_IN_SELLER_OUTGOING_DOMAIN/
  );
});

test('amazonInSellerMailbox uses the outgoing domain', () => {
  assert.equal(
    amazonInSellerMailbox({ AMAZON_IN_SELLER_OUTGOING_DOMAIN: 'helixcer.win' }, 'ch_abc'),
    'ch_abc@helixcer.win'
  );
});

test('isAmazonIncomingSenderAllowed matches MIME From or envelope From', () => {
  assert.equal(isAmazonIncomingSenderAllowed({
    headerFrom: '"NISAR" <g01+x@marketplace.amazon.in>',
    envelopeFrom: '010201a236@eu-west-1.amazonses.com'
  }), true);
  assert.equal(isAmazonIncomingSenderAllowed({
    headerFrom: 'buyer@example.com',
    envelopeFrom: '010201a236@eu-west-1.amazonses.com'
  }), false);
  assert.equal(isAmazonIncomingSenderAllowed({
    headerFrom: '"Amazon.in" <donotreply@amazon.com>'
  }), false);
});

test('isAmazonIncomingSenderAllowed honors custom incoming domain', () => {
  const env = { AMAZON_IN_SELLER_INCOMING_DOMAIN: 'amazonses.com' };
  assert.equal(isAmazonIncomingSenderAllowed({
    headerFrom: 'buyer@example.com',
    envelopeFrom: '010201a236@eu-west-1.amazonses.com'
  }, env), true);
});

const recipientEnv = { AMAZON_IN_SELLER_OUTGOING_DOMAIN: 'helixcer.win' };
test('parseAmazonInSellerRecipient accepts matching domain only', () => {
  assert.deepEqual(
    parseAmazonInSellerRecipient('Ch_ABC@helixcer.win', recipientEnv),
    {
      channelId: 'ch_abc',
      domain: 'helixcer.win',
      address: 'ch_abc@helixcer.win'
    }
  );
  assert.equal(parseAmazonInSellerRecipient('ch_abc@other.example', recipientEnv), null);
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
  assert.equal(text, 'Is it compatible with dgtf');
});

test('cleanAmazonEmailText extracts Message section', () => {
  const cleaned = cleanAmazonEmailText(
    'You have received a message.\nASIN: B0HFPRJ5NB\nMessage:\nIs it compatible with dgtf\nView Message\nResolve case'
  );
  assert.equal(cleaned, 'Is it compatible with dgtf');
});

test('cleanAmazonEmailText extracts ONLY buyer message from real Amazon.in Message:/End message format', () => {
  const realBody = [
    'You have received a message.',
    '------------- Message:  -------------',
    'Hello',
    '------------- End message -------------',
    'Was this review helpful?  https://sellercentral.amazon.in/gp/satisfaction/survey-form.html?ie=UTF8',
    'Resolve case https://sellercentral.amazon.in/messaging/no-response-needed?t=A123',
    'Report suspicious activity https://sellercentral.amazon.in/messaging/inbox?fi=caseId',
    'Copyright 2026 Amazon, Inc, or its affiliates. All rights reserved. Amazon.com, 410 Terry Avenue North, Seattle, WA 98109-5210',
    'For your information: To help to protect the trust and safety of our marketplace, and to help arbitrate potential disputes, we retain all messages that buyers and sellers send through Amazon.in for two years.',
    'SPC-EUAmazon-2128656227464029'
  ].join('\n');
  assert.equal(cleanAmazonEmailText(realBody), 'Hello');
});

test('extractAmazonEmailMetadata reads labelled order id and ASIN', () => {
  const metadata = extractAmazonEmailMetadata('Order ID: 402-8130053-5423518\nASIN: B0HFPRJ5NB');
  assert.equal(metadata.orderId, '402-8130053-5423518');
  assert.equal(metadata.asin, 'B0HFPRJ5NB');
});

test('extractAmazonEmailMetadata reads ASIN from the HTML table row form', () => {
  const metadata = extractAmazonEmailMetadata('# ASIN Product Name\n1 B0HFPRJ5NB Helixcer Capricorn Digital Signature (DSC)');
  assert.equal(metadata.asin, 'B0HFPRJ5NB');
  assert.equal(metadata.orderId, '');
});

test('extractAmazonEmailMetadata returns empty without order details', () => {
  assert.deepEqual(extractAmazonEmailMetadata('Hello there'), { orderId: '', asin: '' });
});

test('composeAmazonInboxText prepends Order ID and ASIN headers', () => {
  assert.equal(
    composeAmazonInboxText('Is it compatible with dgtf', { orderId: '402-8130053-5423518', asin: 'B0HFPRJ5NB' }),
    'Order ID: 402-8130053-5423518\nASIN: B0HFPRJ5NB\n\nIs it compatible with dgtf'
  );
});

test('cleanAmazonEmailText strips the forwarded HTML-table boilerplate', () => {
  const forwarded = [
    '[image: Amazon.com]',
    '<https://sellercentral.amazon.in/nms/redirect/abc?nt=BBC_MESSAGE_SENT_TO_MERCHANT>',
    'Order ID: 402-8130053-5423518:',
    '# ASIN Product Name',
    '1 B0HFPRJ5NB Helixcer Capricorn Digital Signature (DSC) Class 3 -',
    'Individual - Signing - 2 Years (without USB Token) *Message: *',
    'Dear Amazon Seller,',
    'This is Amazon\'s Customer Service team. A customer reached out to us',
    'View Message',
    'Resolve case'
  ].join('\n');
  assert.equal(
    cleanAmazonEmailText(forwarded),
    'Dear Amazon Seller,\nThis is Amazon\'s Customer Service team. A customer reached out to us'
  );
});

test('composeAmazonInboxText omits missing labels', () => {
  assert.equal(composeAmazonInboxText('Hello', { asin: 'B0HFPRJ5NB' }), 'ASIN: B0HFPRJ5NB\n\nHello');
  assert.equal(composeAmazonInboxText('Hello', { orderId: '402-8130053-5423518' }), 'Order ID: 402-8130053-5423518\n\nHello');
  assert.equal(composeAmazonInboxText('Hello'), 'Hello');
  assert.equal(composeAmazonInboxText('', { asin: 'B0HFPRJ5NB' }), 'ASIN: B0HFPRJ5NB');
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

test('extractPlainTextFromMime handles nested multipart/mixed -> multipart/alternative with Begin/End markers and folded headers', () => {
  const mime = [
    'MIME-Version: 1.0',
    'From: NISAR <g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in>',
    'Subject: Product details enquiry from Amazon customer NISAR',
    'Content-Type: multipart/mixed;',
    '\tboundary="----=_Part_Outer_1"',
    '',
    '------=_Part_Outer_1',
    'Content-Type: multipart/alternative;',
    '\tboundary="----=_Part_Inner_2"',
    '',
    '------=_Part_Inner_2',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    'You have received a message.',
    '',
    'ASIN: B0HFPRJ5NB',
    '',
    '------------- Begin message -------------',
    '',
    'Is it compatible with dgtf=3F',
    '',
    '------------- End message -------------',
    '',
    'For Your Information: To help protect the trust and safety of our marketplace.',
    '------=_Part_Inner_2',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    '<html><body><table><tr><td>You have received a message.</td></tr><tr><td>ASIN: B0HFPRJ5NB</td></tr><tr><td><b>Message:</b></td></tr><tr><td>Is it compatible with dgtf?</td></tr><tr><td>View Message</td><td>Resolve case</td></tr></table></body></html>',
    '------=_Part_Inner_2--',
    '------=_Part_Outer_1--'
  ].join('\r\n');
  const text = extractPlainTextFromMime(mime);
  assert.equal(text, 'Is it compatible with dgtf?');
});

test('resolveAmazonSender uses MIME From header over Amazon SES bounce envelope', () => {
  const sender = resolveAmazonSender({
    headerFrom: 'NISAR <g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in>',
    envelopeFrom: '010201a235d45291-a2c371a9-2a98-4a51-8125-6d2906c00921-000000@eu-west-1.amazonses.com',
    subject: 'Product details enquiry from Amazon customer NISAR'
  });
  assert.equal(sender.address, 'g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in');
  assert.equal(sender.displayName, 'NISAR');
  assert.equal(isAmazonBounceAddress('010201a235d45291-a2c371a9-2a98-4a51-8125-6d2906c00921-000000@eu-west-1.amazonses.com'), true);
  assert.equal(isAmazonBounceAddress('g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in'), false);
});

test('decodeRfc2047 and extractMimeHeader decode encoded From headers', () => {
  assert.equal(decodeRfc2047('=?UTF-8?Q?NISAR?= <buyer@marketplace.amazon.in>'), 'NISAR <buyer@marketplace.amazon.in>');
  const raw = 'From: =?UTF-8?B?TklTQVI=?=\r\n <g01gp0gvmscg8zs+ce5d5094@marketplace.amazon.in>\r\nSubject: Hi\r\n\r\nBody';
  assert.equal(extractMimeHeader(raw, 'from'), 'NISAR <g01gp0gvmscg8zs+ce5d5094@marketplace.amazon.in>');
});

test('classifyAmazonSellerEcho detects seller echo sent from Seller Central', () => {
  const echo = classifyAmazonSellerEcho({
    headerFrom: '"Amazon.in" <donotreply@amazon.com>',
    replyTo: '"Amazon.in" <donotreply@amazon.com>',
    envelopeFrom: '010201a2362c9690-4d3dcc29-53ef-4263-b29b-17261b576a48-000000@eu-west-1.amazonses.com',
    subject: 'Your email to NISAR'
  });
  assert.deepEqual(echo, { isSellerEcho: true, isSystemNotification: false, buyerDisplayName: 'NISAR' });
  assert.equal(extractAmazonSellerRecipientName('Your email to NISAR'), 'NISAR');
  assert.equal(isAmazonNoReplySystemAddress('"Amazon.in" <donotreply@amazon.com>'), true);
  assert.equal(isAmazonNoReplySystemAddress('010201a2362c9690-4d3dcc29-53ef-4263-b29b-17261b576a48-000000@eu-west-1.amazonses.com'), false);
});

test('classifyAmazonSellerEcho does not flag buyer relay messages', () => {
  const buyer = classifyAmazonSellerEcho({
    headerFrom: '"NISAR" <g01gp0gvmscg8zs+ce5d5094-5ade-4dd8-9cb0-8b232bbf119f@marketplace.amazon.in>',
    subject: 'Product details enquiry from Amazon customer NISAR'
  });
  assert.deepEqual(buyer, { isSellerEcho: false, isSystemNotification: false, buyerDisplayName: '' });
});
