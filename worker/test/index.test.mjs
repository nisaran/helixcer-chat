import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import {
  assertAllowedHttpsEndpoint,
  buildWhatsAppTemplatePayload,
  decryptOutboundPayload,
  decryptChannelCredential,
  encryptChannelCredential,
  encryptOutboundPayload,
  handleRequest,
  inboundPushNotification,
  InboxHub,
  isRetryableWhatsAppStatus,
  messageReferralView,
  normalizeGeneric,
  normalizeGenericStatuses,
  facebookMessengerNameFromMessageGraph,
  facebookMessengerProfileNameFromGraph,
  fetchFacebookMessengerNameFromMessage,
  fetchFacebookMessengerProfileName,
  fetchInstagramProfileName,
  instagramProfileNameFromGraph,
  normalizeFacebookMessenger,
  normalizeInstagram,
  normalizeTelegram,
  normalizeWhatsApp,
  isWhatsAppPlaceholderContactName,
  normalizeWhatsAppRecipient,
  outboundSenderAttribution,
  outboundSenderLabel,
  resolveTemplate,
  sanitizeWhatsAppTemplateDefinition,
  decodeWhatsAppTemplateUrlPlaceholders,
  normalizeWhatsAppTemplateButtonUrl,
  searchMessages,
  timingSafeEqual,
  validateWhatsAppTemplateRequest,
  validateHelixcerWhatsAppTemplateRequest,
  validateWhatsAppTemplateCreateRequest,
  validateWhatsAppTemplateUpdateRequest,
  validateWhatsAppTemplateDeleteRequest,
  buildMetaWhatsAppTemplateCreatePayload,
  buildMetaWhatsAppTemplateUpdatePayload,
  buildMetaComponentsFromHelixcerVariables,
  providerError,
  encodeMetaUploadSessionToken,
  metaResumableUploadSessionPath,
  metaResumableUploadSessionUrl,
  metaResumableUploadSessionIdFromResponse,
  metaTemplateSampleFileName,
  whatsappReplyWindowState,
  verifyMetaSignature
} from '../src/index.js';

test('outbound sender labels are internal metadata only', () => {
  assert.deepEqual(outboundSenderAttribution({ apiKeyId: 'key-1' }), { login: 'API', name: 'API' });
  assert.equal(outboundSenderLabel({ apiKeyId: 'key-1' }), 'API');
  assert.deepEqual(outboundSenderAttribution({
    user: { displayName: 'Nisar Admin', email: 'nisar@example.com' },
    membership: { role: 'admin' }
  }), { login: 'nisar@example.com', name: 'Nisar Admin' });
  assert.equal(outboundSenderLabel({
    user: { displayName: 'Nisar Admin', email: 'nisar@example.com' },
    membership: { role: 'admin' }
  }), 'Nisar Admin');
  assert.deepEqual(outboundSenderAttribution({
    user: { displayName: 'Agent One', email: 'agent@example.com' },
    membership: { role: 'agent' }
  }), { login: 'agent@example.com', name: 'Agent One' });
  assert.equal(outboundSenderLabel({
    user: { displayName: 'Agent One', email: 'agent@example.com' },
    membership: { role: 'agent' }
  }), 'Agent One');
  assert.deepEqual(outboundSenderAttribution({
    authType: 'recovery',
    user: { displayName: 'Emergency recovery', email: 'emergency-recovery' }
  }), { login: 'emergency-recovery', name: 'Emergency recovery' });
  assert.equal(outboundSenderLabel({
    authType: 'recovery',
    user: { displayName: 'Emergency recovery', email: 'emergency-recovery' }
  }), 'Emergency recovery');
});

test('conversation route options stay scoped for inbox bootstrap', async () => {
  const index = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  const listConversations = index.slice(index.indexOf('async function listConversations'),
    index.indexOf('function assertPrincipalChannelAccess'));
  assert.match(listConversations, /const searching = Boolean\(q\)/);
  assert.match(listConversations, /conversationRouteOptionsByContact\(env, workspaceId, \{ contactIds \}\)/);
  assert.match(listConversations, /if \(searching\)/);
  assert.match(listConversations, /nextCursor/);
  assert.match(listConversations, /items: mapped/);
  const routeOptions = index.slice(index.indexOf('async function conversationRouteOptionsByContact'),
    index.indexOf('async function listConversationRouteOptions'));
  assert.match(routeOptions, /json_each\(\?3\)/);
  assert.match(routeOptions, /refreshFromMessages/);
  assert.match(routeOptions, /widespread 500\/504s|bootstrap 500\/504/);
});

test('contact and conversation lists page at 100 with totals and cursors', async () => {
  const index = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  const bootstrap = index.slice(index.indexOf("url.pathname === '/api/bootstrap'"),
    index.indexOf("url.pathname === '/api/workspace'"));
  assert.match(bootstrap, /conversationNextCursor/);
  assert.match(bootstrap, /contactTotal/);
  assert.match(bootstrap, /contactPage/);
  assert.match(bootstrap, /BOOTSTRAP_CONTACT_LIMIT/);
  assert.match(bootstrap, /BOOTSTRAP_CONVERSATION_LIMIT/);
  assert.match(bootstrap, /withSearchParams\(url/);
  assert.match(index, /const BOOTSTRAP_CONTACT_LIMIT = 100/);
  assert.match(index, /const BOOTSTRAP_CONVERSATION_LIMIT = 100/);
  assert.match(index, /const DEFAULT_CONVERSATION_PAGE_SIZE = 100/);
  assert.match(index, /const MAX_CONTACT_LIST_LIMIT = 2000/);
  const listConversations = index.slice(index.indexOf('async function listConversations'),
    index.indexOf('function assertPrincipalChannelAccess'));
  // Message-body search lives on /api/search/messages; listConversations only
  // matches metadata so inbox search does not hit D1 CPU limits.
  assert.doesNotMatch(listConversations, /search_message/);
  assert.match(listConversations, /const searching = Boolean\(q\)/);
  assert.match(listConversations, /ct\.display_name/);
  assert.match(listConversations, /'' AS last_message/);
  const listContacts = index.slice(index.indexOf('async function listContacts'),
    index.indexOf('function csvCell'));
  assert.match(listContacts, /searchParams\.get\('page'\)/);
  assert.match(listContacts, /OFFSET/);
  assert.match(listContacts, /COUNT\(\*\)/);
  assert.match(listContacts, /nextCursor/);
  assert.match(listContacts, /MAX_CONTACT_LIST_LIMIT/);
  const hydrate = index.slice(index.indexOf('async function contactIdentityRows'),
    index.indexOf('async function hydrateContactViews'));
  assert.match(hydrate, /json_each\(\?2\)/);
  assert.doesNotMatch(hydrate, /placeholders|IN \(\$\{/);
});

test('send and delivery status updates never replace message payload_json', async () => {
  const index = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  const markMessageSent = index.slice(index.indexOf('async function markMessageSent'),
    index.indexOf('async function retryDueMessages'));
  assert.match(markMessageSent, /Keep the original payload_json/);
  assert.doesNotMatch(markMessageSent, /payload_json\s*=/);
  assert.doesNotMatch(markMessageSent, /JSON\.stringify\(result\)/);
  assert.match(markMessageSent, /persistMessageStatusHistory/);
  const applyProviderStatus = index.slice(index.indexOf('async function applyProviderStatus'),
    index.indexOf('async function applyProviderWatermarkStatus'));
  assert.match(applyProviderStatus, /must not replace payload_json/);
  assert.doesNotMatch(applyProviderStatus, /payload_json\s*=/);
  assert.match(applyProviderStatus, /persistMessageStatusHistory/);
  assert.match(applyProviderStatus, /persistMessagePayment/);
  assert.match(applyProviderStatus, /must not replace sent\/delivered\/read/);
  assert.doesNotMatch(applyProviderStatus, /relayWhatsAppOrderStatusPaid|order_status/);
  assert.match(applyProviderStatus, /findMessagesForProviderStatus|payment\.reference_id|paymentRequest\.referenceId/);
  const watermark = index.slice(index.indexOf('async function applyProviderWatermarkStatus'),
    index.indexOf('function realtimeMessageStatus'));
  assert.doesNotMatch(watermark, /payload_json\s*=/);
  assert.match(watermark, /persistMessageStatusHistory/);
  const persist = index.slice(index.indexOf('async function persistMessageStatusHistory'),
    index.indexOf('async function broadcastMessageStatusChanges'));
  assert.match(persist, /Merge only statusHistory keys/);
  assert.match(persist, /UPDATE messages SET payload_json=\?2 WHERE message_id=\?1/);
});

test('message search is bounded and explicitly scoped to the authenticated workspace', async () => {
  let sql = '';
  let bindings = [];
  const env = {
    DB: {
      prepare(statement) {
        sql = statement;
        return {
          bind(...values) {
            bindings = values;
            return {
              async all() {
                return { results: [{
                  message_id: 'message-1', conversation_id: 'conversation-1', contact_id: 'contact-1',
                  display_name: 'Asha Rao', company: 'Helixcer', channel_id: 'channel-1', channel_name: 'Sales',
                  connector_type: 'whatsapp_cloud', provider_type: '', channel_profile_id: '919999999999',
                  text: 'Need the invoice', message_type: 'text', direction: 'inbound',
                  timestamp: '2026-10-27T12:00:00.000Z', conversation_status: 'open', assigned_to: '', unread_count: 2
                }] };
              }
            };
          }
        };
      }
    }
  };

  const items = await searchMessages(
    env,
    'workspace-a',
    new URL('https://api.chat.helixcer.com/api/search/messages?q=invoice&limit=500&textOnly=1')
  );

  assert.deepEqual(bindings, ['workspace-a', 'invoice', 100, 0, '[]', '']);
  assert.match(sql, /WHERE m\.workspace_id=\?1/);
  assert.match(sql, /m\.direction!='internal'/);
  assert.match(sql, /ct\.workspace_id=m\.workspace_id/);
  assert.match(sql, /ch\.workspace_id=m\.workspace_id/);
  assert.match(sql, /json_each\(\?5\)/);
  assert.match(sql, /\(\?6='' OR m\.conversation_id=\?6\)/);
  assert.match(sql, /instr\(lower\(COALESCE\(m\.text,''\)\),lower\(\?2\)\)>0/);
  assert.doesNotMatch(sql, /channel_identity_bindings/);
  assert.deepEqual(items, [{
    messageId: 'message-1', conversationId: 'conversation-1', contactId: 'contact-1',
    contactIdentityId: '', identityId: '',
    contactName: 'Asha Rao', company: 'Helixcer', channelId: 'channel-1', channelName: 'Sales',
    connectorType: 'whatsapp_cloud', channelProfileId: '919999999999', text: 'Need the invoice',
    messageType: 'text', direction: 'inbound', timestamp: '2026-10-27T12:00:00.000Z',
    conversationStatus: 'open', assignedTo: '', unreadCount: 2
  }]);

  const untouchedEnv = { DB: { prepare() { throw new Error('blank queries must not reach D1'); } } };
  assert.deepEqual(await searchMessages(
    untouchedEnv,
    'workspace-a',
    new URL('https://api.chat.helixcer.com/api/search/messages?q=%20%20')
  ), []);
});

test('inbound push notifications use the saved sender name and a bounded message preview', () => {
  const notification = inboundPushNotification({ channelId: 'wa-sales' }, {
    conversationId: 'conversation-123',
    senderName: '  Asha   Rao  ',
    preview: `  Hello\nthere ${'x'.repeat(300)}  `,
    messageType: 'text'
  });
  assert.equal(notification.title, 'Asha Rao');
  assert.match(notification.body, /^Hello there /);
  assert.equal(notification.body.length, 240);
  assert.equal(notification.tag, 'helixcer-conversation-123');
  assert.equal(notification.url, '/inbox/conversation-123');

  const counted = inboundPushNotification({ channelId: 'wa-sales' }, {
    conversationId: 'conversation-123', senderName: 'Asha', preview: 'Hi', messageType: 'text',
    unreadCount: 12, conversation: { unreadCount: 4 },
    message: { timestamp: '2026-10-27T12:00:00.000Z' }
  });
  assert.equal(counted.unreadCount, 12);
  assert.equal(counted.conversationUnreadCount, 4);
  assert.equal(counted.eventTimestamp, '2026-10-27T12:00:00.000Z');

  assert.deepEqual(inboundPushNotification({ channelId: 'telegram-support' }, {
    conversationId: 'conversation-media', senderName: '', preview: '', messageType: 'image'
  }), {
    title: 'Customer', body: 'Sent a photo', tag: 'helixcer-conversation-media',
    url: '/inbox/conversation-media'
  });
  assert.equal(inboundPushNotification({ channelId: 'wa-sales' }, {
    senderName: 'Nisar', preview: '[WhatsApp document received]', messageType: 'document'
  }).body, 'Sent a document');
  assert.equal(inboundPushNotification({ channelId: 'wa-sales' }, {
    conversationId: '../settings', senderName: 'Nisar', preview: 'Hi', messageType: 'text'
  }).url, '/inbox');
});

test('WhatsApp free-form replies follow the latest inbound 24-hour window', () => {
  const now = Date.parse('2026-10-25T12:00:00.000Z');
  assert.deepEqual(whatsappReplyWindowState('telegram', '', now), {
    freeformAllowed: true, replyWindowExpiresAt: '', replyWindowReason: ''
  });
  const open = whatsappReplyWindowState('whatsapp_cloud', '2026-10-24T13:00:00.000Z', now);
  assert.equal(open.freeformAllowed, true);
  assert.equal(open.replyWindowExpiresAt, '2026-10-25T13:00:00.000Z');
  const closed = whatsappReplyWindowState('whatsapp_cloud', '2026-10-24T11:59:59.000Z', now);
  assert.equal(closed.freeformAllowed, false);
  assert.match(closed.replyWindowReason, /approved template/i);
  const unopened = whatsappReplyWindowState('whatsapp_cloud', '', now);
  assert.equal(unopened.freeformAllowed, false);
  assert.equal(unopened.replyWindowExpiresAt, '');
  const igOpen = whatsappReplyWindowState('instagram', '2026-10-24T13:00:00.000Z', now);
  assert.equal(igOpen.freeformAllowed, true);
  const igClosed = whatsappReplyWindowState('instagram', '2026-10-24T11:59:59.000Z', now);
  assert.equal(igClosed.freeformAllowed, false);
  assert.match(igClosed.replyWindowReason, /Instagram 24-hour messaging window/i);
});

test('normalizes inbound WhatsApp messages and statuses', () => {
  const result = normalizeWhatsApp({ entry: [{ changes: [{ value: {
    metadata: { phone_number_id: '123456789' },
    contacts: [{ wa_id: '919999999999', profile: { name: 'Asha' } }],
    messages: [
      { id: 'wamid.1', from: '919999999999', timestamp: '1761360000', type: 'text', text: { body: 'Hello' } },
      { id: 'wamid.2', from: '919999999999', timestamp: '1761360002', type: 'image', context: { id: 'wamid.1' },
        image: { id: 'wa-media-2', mime_type: 'image/jpeg', caption: 'Receipt' } },
      { id: 'wamid.3', from: '919999999999', timestamp: '1761360003', type: 'document',
        document: { id: 'wa-media-3', mime_type: 'application/pdf', filename: 'invoice.pdf' } }
    ],
    statuses: [{ id: 'wamid.out', status: 'delivered', timestamp: '1761360001', biz_opaque_callback_data: 'internal-message-1' }]
  } }] }] });
  assert.equal(result.messages[0].displayName, 'Asha');
  assert.equal(result.messages[0].text, 'Hello');
  assert.equal(result.messages[0].referral, undefined);
  assert.equal(result.messages[1].text, 'Receipt');
  assert.deepEqual(result.messages[1].attachment, {
    type: 'image', filename: 'image-wamid.2.jpeg', mimeType: 'image/jpeg', size: 0,
    caption: 'Receipt', providerMediaId: 'wa-media-2'
  });
  assert.deepEqual(result.messages[1].reply, { channelMessageId: 'wamid.1' });
  assert.equal(result.messages[2].text, '');
  assert.equal(result.messages[2].attachment.filename, 'invoice.pdf');
  assert.equal(result.statuses[0].status, 'delivered');
  assert.equal(result.statuses[0].internalMessageId, 'internal-message-1');
  assert.equal(result.statuses[0].payment, undefined);
  assert.deepEqual(result.echoes, []);
  assert.deepEqual(result.historyChunks, []);
  assert.deepEqual(result.phoneNumberIds, ['123456789']);
});

test('WhatsApp payment success becomes a paid tag without changing delivery status', () => {
  const paid = normalizeWhatsApp({ entry: [{ changes: [{ value: {
    metadata: { phone_number_id: '123456789' },
    statuses: [{
      id: 'wamid.pay', status: 'success', timestamp: '1761360001', type: 'payment',
      payment: { reference_id: 'PAY-MXGCOH2L453511A3' },
      biz_opaque_callback_data: 'message-1'
    }]
  } }] }] });
  assert.equal(paid.statuses[0].status, 'success');
  assert.equal(paid.statuses[0].internalMessageId, 'message-1');
  assert.deepEqual(paid.statuses[0].payment, { status: 'paid', referenceId: 'PAY-MXGCOH2L453511A3' });
  const pending = normalizeWhatsApp({ entry: [{ changes: [{ value: {
    statuses: [{
      id: 'wamid.pay', status: 'pending', type: 'payment',
      payment: { reference_id: 'PAY-1' }
    }]
  } }] }] });
  assert.equal(pending.statuses[0].payment, undefined);
  // Meta PG deep-integration docs: outer payment webhook status is captured|pending.
  const capturedWebhook = normalizeWhatsApp({ entry: [{ changes: [{ value: {
    statuses: [{
      id: 'gBGGFlB5YjhvAgnhuF1qIUvCo7A',
      recipient_id: '919995761029',
      status: 'captured',
      type: 'payment',
      payment: {
        reference_id: 'pay-mxhpw4hq1fd76432',
        transaction: {
          id: 'order_ABC',
          pg_transaction_id: 'pay_XYZ123',
          type: 'razorpay',
          status: 'success',
          method: { type: 'upi' }
        }
      }
    }]
  } }] }] });
  assert.equal(capturedWebhook.statuses[0].channelProfileId, '919995761029');
  assert.deepEqual(capturedWebhook.statuses[0].payment, {
    status: 'paid',
    referenceId: 'pay-mxhpw4hq1fd76432',
    paymentId: 'pay_XYZ123',
    gatewayOrderId: 'order_ABC',
    paymentMethod: 'upi',
    gatewayType: 'razorpay'
  });
});

test('payment Paid matching scopes by Meta recipient_id', async () => {
  const index = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  const finder = index.slice(
    index.indexOf('async function findMessagesForProviderStatus'),
    index.indexOf('async function applyProviderStatus')
  );
  assert.match(finder, /channelProfileId/);
  assert.match(finder, /matched_profile_id/);
  assert.match(finder, /whatsappProfileIdsEquivalent/);
  assert.match(finder, /recipient_id|channelProfileId/);
  const apply = index.slice(
    index.indexOf('async function applyProviderStatus'),
    index.indexOf('async function applyProviderWatermarkStatus')
  );
  assert.match(apply, /channelProfileId/);
  assert.match(apply, /:pay:paid:.*channelProfileId|paymentKey.*channelProfileId|any/);
});

test('normalizes Click to WhatsApp ad referrals onto inbound messages', () => {
  const result = normalizeWhatsApp({ entry: [{ changes: [{ value: {
    metadata: { phone_number_id: '123456789' },
    contacts: [{ wa_id: '919999999999', profile: { name: 'Asha' } }],
    messages: [{
      id: 'wamid.ctwa.1', from: '919999999999', timestamp: '1761360100', type: 'text',
      text: { body: 'Hello! Can I get more info on this?' },
      referral: {
        source_url: 'https://fb.me/2aGVJPBjMh',
        source_id: '120226305854810726',
        source_type: 'ad',
        headline: 'Helixcer',
        body: 'Every customer conversation in one inbox.',
        media_type: 'video',
        video_url: 'https://video.example.com/ad.mp4',
        thumbnail_url: 'https://cdn.example.com/ad-thumb.jpg',
        ctwa_clid: 'ctwa-clid-1',
        welcome_message: { text: 'Hello! Can I get more info on this?' }
      }
    }, {
      id: 'wamid.ctwa.2', from: '919999999999', timestamp: '1761360200', type: 'text',
      text: { body: 'Is this in stock?' },
      referral: {
        source_url: 'https://www.instagram.com/p/ABC123/',
        source_id: '180123456789',
        source_type: 'post',
        headline: 'Summer sale',
        media_type: 'image',
        image_url: 'https://cdn.example.com/promo.jpg'
      }
    }, {
      id: 'wamid.plain', from: '919999999999', timestamp: '1761360300', type: 'text',
      text: { body: 'No ad here' }
    }]
  } }] }] });
  assert.equal(result.messages.length, 3);
  const first = result.messages[0];
  assert.equal(first.text, 'Hello! Can I get more info on this?');
  assert.deepEqual(first.referral, {
    sourceType: 'ad',
    sourceId: '120226305854810726',
    sourceUrl: 'https://fb.me/2aGVJPBjMh',
    headline: 'Helixcer',
    body: 'Every customer conversation in one inbox.',
    mediaType: 'video',
    imageUrl: '',
    videoUrl: 'https://video.example.com/ad.mp4',
    thumbnailUrl: 'https://cdn.example.com/ad-thumb.jpg',
    ctwaClid: 'ctwa-clid-1',
    welcomeMessage: 'Hello! Can I get more info on this?'
  });
  const second = result.messages[1];
  assert.equal(second.referral.sourceType, 'post');
  assert.equal(second.referral.mediaType, 'image');
  assert.equal(second.referral.imageUrl, 'https://cdn.example.com/promo.jpg');
  assert.equal(result.messages[2].referral, undefined);
});

test('serves Click to WhatsApp referrals from storage and renders their card', async () => {
  const indexSource = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  const appSource = await readFile(new URL('../../assets/app.js', import.meta.url), 'utf8');
  const cssSource = await readFile(new URL('../../assets/styles.css', import.meta.url), 'utf8');
  assert.match(indexSource, /function whatsappInboundReferral\(message\)/);
  assert.match(indexSource, /\.\.\.\(referral \? \{ referral \} : \{\}\)/);
  assert.match(indexSource, /function messageReferralView\(payload, providerMessageId = ''\)/);
  assert.match(indexSource, /referral: messageReferralView\(storedPayload\)/);
  assert.match(indexSource, /referral: messageReferralView\(payload, row\.provider_message_id\)/);
  assert.match(appSource, /function normalizeReferral\(raw\)/);
  assert.match(appSource, /const referral = normalizeReferral\(raw\?\.referral\)/);
  assert.match(appSource, /function renderReferralCard\(message\)/);
  assert.match(appSource, /message-referral-card/);
  assert.match(appSource, /bubble\.append\(referralCard\)/);
  assert.match(cssSource, /\.message-bubble\.is-referral/);
  assert.match(cssSource, /\.message-referral-card\s*\{[^}]*background:\s*#eef1f0/);
  assert.match(cssSource, /\.message-bubble\.is-referral\s+\.message-text\s*\{[^}]*padding:\s*10px 14px 0/);
  assert.doesNotMatch(cssSource, /\.message-bubble\.is-referral\s*\{[^}]*background:\s*#fff/);
  assert.match(cssSource, /\.message-referral-media/);
  assert.doesNotMatch(appSource, /View ad/);
  assert.doesNotMatch(cssSource, /\.message-referral-link/);
  assert.match(appSource, /const adUrl = referral\.sourceUrl \|\| referral\.videoUrl/);
  assert.match(appSource, /message-referral-media is-link/);
  assert.match(appSource, /message-referral-body is-link/);
  assert.match(cssSource, /\.message-referral-body\.is-link:hover \.message-referral-headline/);
});

test('extracts Click to WhatsApp referral from legacy raw WhatsApp webhook payload_json', () => {
  const legacyPayload = {
    object: 'whatsapp_business_account',
    entry: [{
      id: '2053926168641345',
      changes: [{
        field: 'messages',
        value: {
          messaging_product: 'whatsapp',
          messages: [{
            id: 'wamid.ctwa.legacy',
            from: '918848389380',
            timestamp: '1796377024',
            type: 'text',
            text: { body: 'Hello! Can I get more info on this?' },
            referral: {
              source_url: 'https://fb.me/6A97QC1ZG',
              source_id: '52555290942496',
              source_type: 'ad',
              headline: 'Helixcer',
              body: 'Every customer conversation in one inbox...',
              media_type: 'video',
              video_url: 'https://www.facebook.com/story.php?story_fbid=123',
              thumbnail_url: 'https://scontent.example.com/thumb.jpg',
              ctwa_clid: 'clid-legacy-1'
            }
          }]
        }
      }]
    }]
  };
  const view = messageReferralView(legacyPayload, 'wamid.ctwa.legacy');
  assert.deepEqual(view, {
    sourceType: 'ad',
    sourceId: '52555290942496',
    sourceUrl: 'https://fb.me/6A97QC1ZG',
    headline: 'Helixcer',
    body: 'Every customer conversation in one inbox...',
    mediaType: 'video',
    imageUrl: '',
    videoUrl: 'https://www.facebook.com/story.php?story_fbid=123',
    thumbnailUrl: 'https://scontent.example.com/thumb.jpg',
    ctwaClid: 'clid-legacy-1',
    welcomeMessage: ''
  });
  assert.equal(messageReferralView(legacyPayload, 'wamid.other'), null);
});

test('normalizes WhatsApp Business app coexistence message echoes as outbound', () => {
  const result = normalizeWhatsApp({
    object: 'whatsapp_business_account',
    entry: [{
      id: '102290129340398',
      changes: [{
        value: {
          messaging_product: 'whatsapp',
          metadata: {
            display_phone_number: '15550783881',
            phone_number_id: '106540352242922'
          },
          contacts: [{ wa_id: '919999999999', profile: { name: 'Asha' } }],
          message_echoes: [{
            from: '15550783881',
            to: '919999999999',
            id: 'wamid.echo.1',
            timestamp: '1761360100',
            type: 'text',
            text: { body: 'Sent from WhatsApp Business app' }
          }]
        },
        field: 'smb_message_echoes'
      }]
    }]
  });
  assert.equal(result.messages.length, 0);
  assert.equal(result.echoes.length, 1);
  assert.equal(result.echoes[0].channelProfileId, '919999999999');
  assert.equal(result.echoes[0].displayName, 'Asha');
  assert.equal(result.echoes[0].text, 'Sent from WhatsApp Business app');
  assert.equal(result.echoes[0].providerMessageId, 'wamid.echo.1');
  assert.deepEqual(result.phoneNumberIds, ['106540352242922']);
});

test('normalizes WhatsApp coexistence history chunks', () => {
  const result = normalizeWhatsApp({
    object: 'whatsapp_business_account',
    entry: [{
      id: '102290129340398',
      changes: [{
        field: 'history',
        value: {
          messaging_product: 'whatsapp',
          metadata: {
            display_phone_number: '15550783881',
            phone_number_id: '106540352242922'
          },
          history: [{
            metadata: { phase: 0, chunk_order: 1, progress: 100 },
            threads: [{
              id: '919999999999',
              messages: [
                {
                  from: '15550783881',
                  id: 'wamid.history.out',
                  timestamp: '1739230955',
                  type: 'text',
                  text: { body: 'Past business message' },
                  history_context: { status: 'read' }
                },
                {
                  from: '919999999999',
                  id: 'wamid.history.in',
                  timestamp: '1739230970',
                  type: 'text',
                  text: { body: 'Past customer reply' },
                  history_context: { status: 'read' }
                }
              ]
            }]
          }]
        }
      }]
    }]
  });
  assert.equal(result.historyChunks.length, 1);
  assert.equal(result.historyChunks[0].progress, 100);
  assert.equal(result.historyChunks[0].threads[0].messages.length, 2);
  assert.equal(result.historyChunks[0].threads[0].messages[0].direction, 'outbound');
  assert.equal(result.historyChunks[0].threads[0].messages[1].direction, 'inbound');
  assert.equal(result.historyChunks[0].threads[0].messages[1].text, 'Past customer reply');
});

test('normalizes WhatsApp coexistence smb_app_state_sync contacts', () => {
  const result = normalizeWhatsApp({
    object: 'whatsapp_business_account',
    entry: [{
      id: '102290129340398',
      changes: [{
        field: 'smb_app_state_sync',
        value: {
          messaging_product: 'whatsapp',
          metadata: {
            display_phone_number: '15550783881',
            phone_number_id: '106540352242922'
          },
          state_sync: [{
            type: 'contact',
            contact: {
              full_name: 'Pablo Morales',
              first_name: 'Pablo',
              phone_number: '16505551234'
            },
            action: 'add',
            metadata: { timestamp: '1739321024' }
          }, {
            type: 'contact',
            contact: { phone_number: '16505559876' },
            action: 'remove',
            metadata: { timestamp: '1739321100' }
          }]
        }
      }]
    }]
  });
  assert.equal(result.contactSyncs.length, 2);
  assert.equal(result.contactSyncs[0].action, 'add');
  assert.equal(result.contactSyncs[0].fullName, 'Pablo Morales');
  assert.equal(result.contactSyncs[0].phoneNumber, '16505551234');
  assert.equal(result.contactSyncs[1].action, 'remove');
  assert.equal(isWhatsAppPlaceholderContactName('919643014144', '919643014144'), true);
  assert.equal(isWhatsAppPlaceholderContactName('Pablo Morales', '16505551234'), false);
});

test('providerError surfaces Meta template create details beyond Invalid parameter', () => {
  assert.equal(providerError({}, 502), 'HTTP 502');
  assert.equal(
    providerError({
      error: {
        message: '(#100) Invalid parameter',
        code: 100,
        error_subcode: 2388024,
        error_user_title: 'Content in This Language Already Exists',
        error_data: { details: 'Template already exists' }
      }
    }, 400),
    '(#100) Invalid parameter — Content in This Language Already Exists — Template already exists'
  );
  assert.equal(
    providerError({
      error: {
        message: '(#100) Invalid parameter',
        error_data: { details: 'BODY is missing expected field (example)' }
      }
    }, 400),
    '(#100) Invalid parameter — BODY is missing expected field (example)'
  );
});

test('explains Meta unsupported inbound webhooks from Business API peers', () => {
  const result = normalizeWhatsApp({ entry: [{ changes: [{ value: {
    metadata: { phone_number_id: '123456789' },
    contacts: [{ wa_id: '917021512345', profile: { name: 'Biz Peer' } }],
    messages: [{
      id: 'wamid.unsupported',
      from: '917021512345',
      timestamp: '1761976860',
      type: 'unsupported',
      errors: [{
        code: 131051,
        title: 'Message type unknown',
        message: 'Message type unknown',
        error_data: { details: 'Message type is currently not supported.' }
      }]
    }]
  } }] }] });
  assert.equal(result.messages.length, 1);
  assert.equal(result.messages[0].messageType, 'unsupported');
  assert.equal(result.messages[0].channelProfileId, '917021512345');
  assert.match(result.messages[0].text, /Unsupported WhatsApp message/i);
  assert.match(result.messages[0].text, /131051/);
  assert.match(result.messages[0].text, /Business API/i);
  assert.match(result.messages[0].text, /Message type is currently not supported/i);
  assert.equal(result.messages[0].attachment, undefined);
});

test('dashboard applies granular webhooks without flashing or clearing selected history', async () => {
  const appSource = await readFile(new URL('../../assets/app.js', import.meta.url), 'utf8');
  const start = appSource.indexOf('function handleRealtimeEvent(event)');
  const end = appSource.indexOf('async function refreshMessages', start);
  assert.ok(start >= 0 && end > start);
  const handler = appSource.slice(start, end);
  assert.match(handler, /type === "webhook\.received"/);
  assert.match(handler, /if \(!event\.granular\) await reconcileWorkspace\(\)/);
  assert.doesNotMatch(handler, /state\.messages\.delete\(state\.selectedConversationId\)/);
  assert.doesNotMatch(handler, /await loadAll\(\)/);
});

test('message list returns before Meta payment lookups and schedules them with waitUntil', async () => {
  const source = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  const listFn = source.slice(source.indexOf('async function listMessages'), source.indexOf('function messageSenderNameView'));
  assert.match(listFn, /paymentLookupRows:\s*rows/);
  assert.doesNotMatch(listFn, /await reconcileWhatsAppPaymentLookups/);
  assert.doesNotMatch(listFn, /SELECT 1 FROM conversations WHERE conversation_id/);
  const getMessages = source.slice(
    source.indexOf("const messagesMatch = url.pathname.match(/^\\/api\\/conversations\\/([^/]+)\\/messages$/);"),
    source.indexOf("if (messagesMatch && request.method === 'POST')")
  );
  assert.match(getMessages, /ctx\.waitUntil\(/);
  assert.match(getMessages, /reconcileWhatsAppPaymentLookups\(env, workspaceId, listed\.paymentLookupRows\)/);
  assert.match(getMessages, /getConversationReplyWindow\(env, workspaceId, id\)/);
  const reconcile = source.slice(source.indexOf('async function reconcileWhatsAppPaymentLookups'), source.indexOf('function normalizeStoredStatusHistory'));
  assert.match(reconcile, /broadcastMessageStatusChanges\(env, workspaceId, changes\)/);
});

test('chat-open reply window uses a conversation-scoped inbound lookup', async () => {
  const source = await readFile(new URL('../src/index.js', import.meta.url), 'utf8');
  const replyWindow = source.slice(
    source.indexOf('async function getConversationReplyWindow'),
    source.indexOf('export function whatsappReplyWindowState')
  );
  assert.doesNotMatch(replyWindow, /getConversationItem\(/);
  assert.doesNotMatch(replyWindow, /listConversationRouteOptions\(/);
  assert.doesNotMatch(replyWindow, /conversationRouteOptionsByContact\(/);
  assert.match(replyWindow, /m\.conversation_id=c\.conversation_id/);
  assert.match(replyWindow, /whatsappReplyWindowState\(logicalConnectorType\(row\), row\.last_inbound_at/);
});

test('normalizes WhatsApp recipients and classifies retryable provider failures', () => {
  assert.equal(normalizeWhatsAppRecipient('+91 98765-43210'), '919876543210');
  assert.equal(normalizeWhatsAppRecipient('0091 (98765) 43210'), '919876543210');
  assert.throws(() => normalizeWhatsAppRecipient('98765'), /8 to 15 digits/);
  assert.throws(() => normalizeWhatsAppRecipient('not-a-number'), /country code/);
  assert.equal(isRetryableWhatsAppStatus(429), true);
  assert.equal(isRetryableWhatsAppStatus(503), true);
  assert.equal(isRetryableWhatsAppStatus(400), false);
  assert.equal(isRetryableWhatsAppStatus(401), false);
});

test('normalizes a configured generic event list', () => {
  const result = normalizeGeneric({ events: [{ user: { id: '42', name: 'Nia' }, body: 'Hi', messageId: 'm1' }] }, {
    eventsPath: 'events', senderIdPath: 'user.id', senderNamePath: 'user.name', textPath: 'body', messageIdPath: 'messageId'
  });
  assert.deepEqual(result[0], {
    channelProfileId: '42', displayName: 'Nia', text: 'Hi', providerMessageId: 'm1', timestamp: '', messageType: 'text'
  });
  const receiptPayload = { receipts: [{ providerId: 'm1', delivery: 'SEEN', at: '2026-10-25T12:00:00.000Z' }] };
  assert.deepEqual(normalizeGeneric(receiptPayload, {
    eventsPath: 'receipts', senderIdPath: 'user.id', textPath: 'body', messageIdPath: 'providerId', statusPath: 'delivery'
  }), []);
  assert.deepEqual(normalizeGenericStatuses(receiptPayload, {
    statusEventsPath: 'receipts', statusMessageIdPath: 'providerId', statusPath: 'delivery', statusTimestampPath: 'at'
  }), [{ providerMessageId: 'm1', internalMessageId: '', status: 'read', timestamp: '2026-10-25T12:00:00.000Z', error: '' }]);
});

test('normalizes Telegram bot updates', () => {
  const result = normalizeTelegram({ update_id: 7, message: {
    message_id: 44, date: 1761360000, chat: { id: 12345 }, from: { first_name: 'Ravi', last_name: 'K' }, text: 'Need help'
  } });
  assert.equal(result.channelProfileId, '12345');
  assert.equal(result.displayName, 'Ravi K');
  assert.equal(result.text, 'Need help');
  assert.equal(result.providerMessageId, '44');
  assert.equal(result.dedupeKey, 'update:7');
  const sameMessageNumber = normalizeTelegram({ message: {
    message_id: 44, date: 1761360000, chat: { id: 99999 }, from: { first_name: 'Other' }, text: 'Different chat'
  } });
  assert.equal(sameMessageNumber.providerMessageId, '44');
  assert.equal(sameMessageNumber.dedupeKey, 'chat:99999:message:44');
  assert.notEqual(sameMessageNumber.dedupeKey, normalizeTelegram({ message: {
    message_id: 44, chat: { id: 12345 }, text: 'Original chat'
  } }).dedupeKey);
  const photo = normalizeTelegram({ update_id: 8, message: {
    message_id: 45, date: 1761360010, chat: { id: 12345 }, from: { first_name: 'Ravi' }, caption: 'Invoice photo',
    photo: [{ file_id: 'small', file_size: 1200 }, { file_id: 'large', file_size: 9200 }]
  } });
  assert.equal(photo.messageType, 'image');
  assert.deepEqual(photo.attachment, {
    type: 'image', filename: 'image-45.jpeg', mimeType: 'image/jpeg', size: 9200,
    caption: 'Invoice photo', providerFileId: 'large'
  });
  const voice = normalizeTelegram({ message: {
    message_id: 46, chat: { id: 12345 }, voice: { file_id: 'voice-file', file_size: 4000, mime_type: 'audio/ogg' }
  } });
  assert.equal(voice.messageType, 'audio');
  assert.equal(voice.attachment.providerFileId, 'voice-file');

  const reply = normalizeTelegram({ update_id: 9, message: {
    message_id: 47, date: 1761360020, chat: { id: 12345 }, from: { first_name: 'Ravi' }, text: 'Yes',
    reply_to_message: { message_id: 40, from: { id: 777000, is_bot: true, first_name: 'Helixcer' },
      text: 'Can you confirm?' }
  } });
  assert.deepEqual(reply.reply, {
    channelMessageId: '40', direction: 'outbound', text: 'Can you confirm?', messageType: 'text'
  });
});

test('normalizes Instagram messages, attachments, echoes, delivery receipts, and read watermarks', () => {
  const result = normalizeInstagram({ entry: [{ id: '17841400000000000', messaging: [
    { sender: { id: 'customer-1' }, recipient: { id: '17841400000000000' }, timestamp: 1761360000000,
      message: { mid: 'ig-mid-1', text: 'Hello from Instagram' } },
    { sender: { id: 'customer-1' }, recipient: { id: '17841400000000000' }, timestamp: 1761360000500,
      message: { mid: 'ig-mid-2', attachments: [{ type: 'image', payload: { url: 'https://cdn.fbsbx.com/v/ig-sample.jpg' } }] } },
    { sender: { id: '17841400000000000' }, recipient: { id: 'customer-1' }, timestamp: 1761360001000,
      message: { mid: 'ig-echo', text: 'Reply', is_echo: true } },
    { sender: { id: '17841400000000000' }, recipient: { id: 'customer-1' }, timestamp: 1761360001500,
      message: {
        mid: 'ig-echo-media', is_echo: true,
        attachments: [{ type: 'image', payload: { url: 'https://cdn.fbsbx.com/v/ig-outbound.jpg' } }]
      } },
    { sender: { id: 'customer-1' }, recipient: { id: '17841400000000000' }, timestamp: 1761360002000,
      delivery: { mids: ['ig-outbound-1'], watermark: 1761360002000 } },
    { sender: { id: 'customer-1' }, recipient: { id: '17841400000000000' }, timestamp: 1761360003000,
      read: { watermark: 1761360003000 } }
  ] }] });
  assert.equal(result.messages.length, 2);
  assert.equal(result.messages[0].channelProfileId, 'customer-1');
  assert.equal(result.messages[0].providerMessageId, 'ig-mid-1');
  assert.equal(result.messages[0].text, 'Hello from Instagram');
  assert.equal(result.messages[1].messageType, 'image');
  assert.equal(result.messages[1].attachment?.type, 'image');
  assert.equal(result.messages[1].attachment?.externalUrl, 'https://cdn.fbsbx.com/v/ig-sample.jpg');
  assert.equal(result.statuses[0].providerMessageId, 'ig-echo');
  assert.equal(result.statuses[0].status, 'sent');
  assert.equal(result.statuses[1].providerMessageId, 'ig-echo-media');
  assert.equal(result.statuses[1].attachment?.externalUrl, 'https://cdn.fbsbx.com/v/ig-outbound.jpg');
  assert.equal(result.statuses[2].providerMessageId, 'ig-outbound-1');
  assert.deepEqual(result.watermarkStatuses, [
    { channelProfileId: 'customer-1', status: 'read', timestamp: '2025-10-25T02:40:03.000Z' }
  ]);
  assert.deepEqual(result.recipientIds, ['17841400000000000']);
});

test('normalizes Messenger messages, attachments, echoes, and receipts', () => {
  const result = normalizeFacebookMessenger({ object: 'page', entry: [{ id: '109876543210987', messaging: [
    { sender: { id: 'psid-1' }, recipient: { id: '109876543210987' }, timestamp: 1761360000000,
      message: { mid: 'm_mid-1', text: 'Hello from Messenger' } },
    { sender: { id: 'psid-1' }, recipient: { id: '109876543210987' }, timestamp: 1761360000500,
      message: { mid: 'm_mid-2', attachments: [{ type: 'image', payload: { url: 'https://cdn.fbsbx.com/v/sample.jpg' } }] } },
    { sender: { id: '109876543210987' }, recipient: { id: 'psid-1' }, timestamp: 1761360001000,
      message: { mid: 'm_echo', text: 'Reply', is_echo: true } },
    { sender: { id: '109876543210987' }, recipient: { id: 'psid-1' }, timestamp: 1761360001500,
      message: {
        mid: 'm_echo-media', is_echo: true,
        attachments: [{ type: 'image', payload: { url: 'https://cdn.fbsbx.com/v/outbound.jpg' } }]
      } },
    { sender: { id: 'psid-1' }, recipient: { id: '109876543210987' }, timestamp: 1761360002000,
      delivery: { mids: ['m_outbound-1'], watermark: 1761360002000 } },
    { sender: { id: 'psid-1' }, recipient: { id: '109876543210987' }, timestamp: 1761360003000,
      read: { watermark: 1761360003000 } }
  ] }] });
  assert.equal(result.messages.length, 2);
  assert.equal(result.messages[0].channelProfileId, 'psid-1');
  assert.equal(result.messages[0].providerMessageId, 'm_mid-1');
  assert.equal(result.messages[0].text, 'Hello from Messenger');
  assert.equal(result.messages[1].messageType, 'image');
  assert.equal(result.messages[1].attachment?.type, 'image');
  assert.equal(result.messages[1].attachment?.externalUrl, 'https://cdn.fbsbx.com/v/sample.jpg');
  assert.equal(result.statuses[0].providerMessageId, 'm_echo');
  assert.equal(result.statuses[1].providerMessageId, 'm_echo-media');
  assert.equal(result.statuses[1].attachment?.externalUrl, 'https://cdn.fbsbx.com/v/outbound.jpg');
  assert.equal(result.statuses[2].providerMessageId, 'm_outbound-1');
  assert.deepEqual(result.watermarkStatuses, [
    { channelProfileId: 'psid-1', status: 'read', timestamp: '2025-10-25T02:40:03.000Z' }
  ]);
  assert.deepEqual(result.recipientIds, ['109876543210987']);
});

test('builds Messenger profile names from Graph user fields', async () => {
  assert.equal(facebookMessengerProfileNameFromGraph({ name: 'Asha Rao' }), 'Asha Rao');
  assert.equal(facebookMessengerProfileNameFromGraph({ first_name: 'Asha', last_name: 'Rao' }), 'Asha Rao');
  assert.equal(facebookMessengerProfileNameFromGraph({ first_name: 'Asha' }), 'Asha');
  assert.equal(facebookMessengerProfileNameFromGraph({}), '');
  assert.equal(facebookMessengerNameFromMessageGraph({ from: { name: 'Kate ProfitOn', id: '29819418407663697' } }), 'Kate ProfitOn');
  assert.equal(facebookMessengerNameFromMessageGraph({ from: { first_name: 'Kate' } }), 'Kate');
  assert.equal(facebookMessengerNameFromMessageGraph({}), '');
  const name = await fetchFacebookMessengerProfileName(
    { config: { apiVersion: 'v26.0' } },
    { accessToken: 'page-token' },
    '3618960714878059',
    async (input) => {
      const url = new URL(String(input));
      assert.equal(url.origin, 'https://graph.facebook.com');
      assert.equal(url.pathname, '/v26.0/3618960714878059');
      assert.equal(url.searchParams.get('fields'), 'name,first_name,last_name');
      assert.equal(url.searchParams.get('access_token'), 'page-token');
      return new Response(JSON.stringify({ name: 'Nisar Khan', first_name: 'Nisar', last_name: 'Khan' }), {
        status: 200, headers: { 'Content-Type': 'application/json' }
      });
    }
  );
  assert.equal(name, 'Nisar Khan');
});

test('falls back to Messenger message from.name when User Profile API is denied', async () => {
  const calls = [];
  const name = await fetchFacebookMessengerNameFromMessage(
    { config: { apiVersion: 'v26.0' } },
    { accessToken: 'page-token' },
    'm_mid.ABC123',
    async (input) => {
      const url = new URL(String(input));
      calls.push(url.pathname + '?' + url.searchParams.get('fields'));
      assert.equal(url.origin, 'https://graph.facebook.com');
      assert.equal(url.pathname, '/v26.0/m_mid.ABC123');
      assert.equal(url.searchParams.get('fields'), 'from');
      assert.equal(url.searchParams.get('access_token'), 'page-token');
      return new Response(JSON.stringify({
        from: { id: '29819418407663697', name: 'Kate', first_name: 'Kate' }
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  );
  assert.equal(name, 'Kate');
  assert.deepEqual(calls, ['/v26.0/m_mid.ABC123?from']);

  const deniedProfile = await fetchFacebookMessengerProfileName(
    { config: { apiVersion: 'v26.0' } },
    { accessToken: 'page-token' },
    '29819418407663697',
    async () => new Response(JSON.stringify({
      error: { message: 'Unsupported get request', code: 100, type: 'GraphMethodException' }
    }), { status: 400, headers: { 'Content-Type': 'application/json' } })
  );
  assert.equal(deniedProfile, '');
});

test('builds Instagram profile names from Graph user fields', async () => {
  assert.equal(instagramProfileNameFromGraph({ name: 'Meera Iyer' }), 'Meera Iyer');
  assert.equal(instagramProfileNameFromGraph({ username: '@meera.iyer' }), 'meera.iyer');
  assert.equal(instagramProfileNameFromGraph({ name: 'Meera', username: 'meera.iyer' }), 'Meera');
  assert.equal(instagramProfileNameFromGraph({}), '');
  const name = await fetchInstagramProfileName(
    { config: { apiVersion: 'v26.0' } },
    { accessToken: 'instagram-user-token' },
    '7602246256484727',
    async (input, init) => {
      const url = new URL(String(input));
      assert.equal(url.origin, 'https://graph.instagram.com');
      assert.equal(url.pathname, '/v26.0/7602246256484727');
      assert.equal(url.searchParams.get('fields'), 'name,username');
      assert.equal(init.headers.Authorization, 'Bearer instagram-user-token');
      return new Response(JSON.stringify({ name: 'Meera Iyer', username: 'meera.iyer' }), {
        status: 200, headers: { 'Content-Type': 'application/json' }
      });
    }
  );
  assert.equal(name, 'Meera Iyer');
});

test('encrypts channel credentials with workspace and channel binding', async () => {
  const master = 'test-only-master-key-material-'.repeat(2);
  const encrypted = await encryptChannelCredential('provider-secret-value', master, 'ws-one', 'channel-one', 'accessToken');
  assert.match(encrypted, /^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  assert.equal(encrypted.includes('provider-secret-value'), false);
  assert.equal(await decryptChannelCredential(encrypted, master, 'ws-one', 'channel-one', 'accessToken'), 'provider-secret-value');
  await assert.rejects(() => decryptChannelCredential(encrypted, master, 'ws-two', 'channel-one', 'accessToken'));
  await assert.rejects(() => decryptChannelCredential(encrypted, `${master}different`, 'ws-one', 'channel-one', 'accessToken'));
});

test('validates Meta-native template variants without allowing provider envelope overrides', () => {
  const normalized = validateWhatsAppTemplateRequest({
    channelId: 'wa-sales',
    to: '+91 98765 43210',
    contact: { name: 'Asha', company: 'Acme', tags: ['VIP'] },
    clientReference: 'order-1001',
    template: {
      name: 'order_update',
      language: { code: 'en_US' },
      components: [
        { type: 'header', parameters: [{ type: 'image', image: { link: 'https://cdn.example.com/order.jpg' } }] },
        { type: 'body', parameters: [{ type: 'text', text: 'Asha' }, { type: 'currency', currency: { fallback_value: '₹100', code: 'INR', amount_1000: 100000 } }] },
        { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: 'track-1001' }] },
        { type: 'button', sub_type: 'quick_reply', index: '1', parameters: [{ type: 'payload', payload: 'CONFIRM_1001' }] }
      ]
    }
  });
  assert.equal(normalized.to, '919876543210');
  assert.deepEqual(normalized.contact, { displayName: 'Asha', company: 'Acme', tags: ['VIP'] });
  assert.equal(normalized.template.components[0].parameters[0].image.link, 'https://cdn.example.com/order.jpg');
  const provider = buildWhatsAppTemplatePayload(normalized.to, normalized.template, 'message-1');
  assert.equal(provider.messaging_product, 'whatsapp');
  assert.equal(provider.recipient_type, 'individual');
  assert.equal(provider.type, 'template');
  assert.equal(provider.biz_opaque_callback_data, 'message-1');
  assert.equal(provider.template.components[2].sub_type, 'url');
  assert.throws(() => validateWhatsAppTemplateRequest({ ...normalized, messaging_product: 'other' }), /Unsupported request field/);
  assert.throws(() => validateWhatsAppTemplateRequest({ ...normalized, template: { ...normalized.template, name: 'Bad Name' } }), /Template name/);
  assert.throws(() => validateWhatsAppTemplateRequest({
    ...normalized,
    contact: { name: 'Asha', displayName: 'Different' }
  }), /must match/);
  assert.throws(() => validateWhatsAppTemplateRequest({
    ...normalized,
    template: { ...normalized.template, components: [{ type: 'header', parameters: [{ type: 'image', image: { link: 'http://localhost/private' } }] }] }
  }), /public HTTPS URL/);
});

test('maps Helixcer variables into Meta components for numbered and named placeholders', () => {
  assert.deepEqual(buildMetaComponentsFromHelixcerVariables([
    { component: 'header', '1': 'Rahul' },
    { component: 'body', '1': 'ORDR-1', '2': 'In Transit' },
    { component: 'button', index: 0, '1': 'track-abc' }
  ]), [
    { type: 'header', parameters: [{ type: 'text', text: 'Rahul' }] },
    { type: 'body', parameters: [{ type: 'text', text: 'ORDR-1' }, { type: 'text', text: 'In Transit' }] },
    { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: 'track-abc' }] }
  ]);

  const named = validateHelixcerWhatsAppTemplateRequest({
    channelId: 'wa-sales',
    to: '919876543210',
    template: { name: 'named_order_confirmation', language: { code: 'en_US' } },
    variables: [{ component: 'body', customer_name: 'Asha', order_number: 'ORD-1001' }]
  });
  assert.equal(named.template.components.length, 0);
  assert.deepEqual(buildMetaComponentsFromHelixcerVariables(named.variables), [{
    type: 'body',
    parameters: [
      { type: 'text', parameter_name: 'customer_name', text: 'Asha' },
      { type: 'text', parameter_name: 'order_number', text: 'ORD-1001' }
    ]
  }]);
  assert.throws(() => validateHelixcerWhatsAppTemplateRequest({
    channelId: 'wa-sales',
    to: '919876543210',
    template: { name: 'order_update', language: { code: 'en_US' }, components: [] }
  }), /Unsupported template field/);
  assert.throws(() => buildMetaComponentsFromHelixcerVariables([
    { component: 'body', '1': 'A', customer_name: 'Asha' }
  ]), /cannot mix numbered and named/);
  assert.throws(() => buildMetaComponentsFromHelixcerVariables([
    { component: 'body', '2': 'missing-one' }
  ]), /consecutive starting at 1/);

  const namedHeaderButton = {
    variables: [
      { component: 'header', key: 'order_id', kind: 'text', parameterIndex: 0 },
      { component: 'body', key: 'name', kind: 'text', parameterIndex: 0 },
      { component: 'body', key: 'order', kind: 'text', parameterIndex: 1 },
      { component: 'button', buttonIndex: 0, key: 'order_id', kind: 'url', parameterIndex: 0 }
    ]
  };
  assert.deepEqual(buildMetaComponentsFromHelixcerVariables([
    { component: 'header', order_id: '1234' },
    { component: 'body', name: 'nisar', order: '2' },
    { component: 'button', index: 0, order_id: '123' }
  ], namedHeaderButton), [
    { type: 'header', parameters: [{ type: 'text', text: '1234', parameter_name: 'order_id' }] },
    {
      type: 'body',
      parameters: [
        { type: 'text', text: 'nisar', parameter_name: 'name' },
        { type: 'text', text: '2', parameter_name: 'order' }
      ]
    },
    {
      type: 'button',
      sub_type: 'url',
      index: '0',
      parameters: [{ type: 'text', text: '123', parameter_name: 'order_id' }]
    }
  ]);

  // Named Helixcer keys must not attach parameter_name onto a positional {{1}} URL slot.
  assert.deepEqual(buildMetaComponentsFromHelixcerVariables([
    { component: 'button', index: 0, order_id: 'track-abc' }
  ], {
    variables: [{ component: 'button', buttonIndex: 0, key: '1', kind: 'url', parameterIndex: 0 }]
  }), [
    { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: 'track-abc' }] }
  ]);
});

test('infers Helixcer media and button parameter types from the approved template', () => {
  const definition = {
    variables: [
      { component: 'header', key: 'media', kind: 'image', parameterIndex: 0 },
      { component: 'body', key: '1', kind: 'text', parameterIndex: 0 },
      { component: 'button', buttonIndex: 0, key: '1', kind: 'url', parameterIndex: 0 }
    ]
  };
  assert.deepEqual(buildMetaComponentsFromHelixcerVariables([
    { component: 'header', '1': 'https://cdn.example.com/item.jpg' },
    { component: 'body', '1': 'Asha' },
    { component: 'button', index: 0, '1': 'track-1001' }
  ], definition), [
    { type: 'header', parameters: [{ type: 'image', image: { link: 'https://cdn.example.com/item.jpg' } }] },
    { type: 'body', parameters: [{ type: 'text', text: 'Asha' }] },
    { type: 'button', sub_type: 'url', index: '0', parameters: [{ type: 'text', text: 'track-1001' }] }
  ]);

  assert.deepEqual(buildMetaComponentsFromHelixcerVariables([
    { component: 'header', media: 'META_MEDIA_ID', filename: 'INV-1001.pdf' }
  ], {
    variables: [{ component: 'header', key: 'media', kind: 'document', parameterIndex: 0 }]
  }), [
    { type: 'header', parameters: [{ type: 'document', document: { id: 'META_MEDIA_ID', filename: 'INV-1001.pdf' } }] }
  ]);

  assert.deepEqual(buildMetaComponentsFromHelixcerVariables([
    {
      component: 'header',
      '1': 'https://cdn.example.com/invoices/INV-1001.pdf',
      filename: 'INV-1001.pdf'
    }
  ], {
    variables: [{ component: 'header', key: 'media', kind: 'document', parameterIndex: 0 }]
  }), [
    {
      type: 'header',
      parameters: [{
        type: 'document',
        document: {
          link: 'https://cdn.example.com/invoices/INV-1001.pdf',
          filename: 'INV-1001.pdf'
        }
      }]
    }
  ]);
});

test('validates WhatsApp template create requests and builds Meta payloads', () => {
  const input = validateWhatsAppTemplateCreateRequest({
    channelId: 'wa-sales',
    name: 'order_confirmation',
    language: 'en_US',
    category: 'UTILITY',
    parameterFormat: 'positional',
    header: { format: 'TEXT', text: 'Update for {{1}}', example: { '1': 'Asha' } },
    body: { text: 'Hi {{1}}, order {{2}} is ready.', examples: { '1': 'Asha', '2': 'ORD-1001' } },
    footer: { text: 'Helixcer Accounts' },
    buttons: [
      { type: 'URL', text: 'Track', url: 'https://example.com/orders/{{1}}', example: 'ORD-1001' },
      { type: 'PHONE_NUMBER', text: 'Call us', phoneNumber: '+919999999999' },
      { type: 'QUICK_REPLY', text: 'Need help' }
    ]
  });
  assert.equal(input.name, 'order_confirmation');
  assert.deepEqual(input.body.keys, ['1', '2']);
  const payload = buildMetaWhatsAppTemplateCreatePayload(input);
  assert.equal(payload.parameter_format, 'positional');
  assert.equal(payload.components[0].type, 'HEADER');
  assert.deepEqual(payload.components[0].example.header_text, ['Asha']);
  assert.deepEqual(payload.components[1].example.body_text, [['Asha', 'ORD-1001']]);
  assert.equal(payload.components[2].type, 'FOOTER');
  assert.equal(payload.components[3].buttons[0].example[0], 'ORD-1001');
  assert.equal(payload.components[3].buttons[2].type, 'QUICK_REPLY');

  const plain = validateWhatsAppTemplateCreateRequest({
    channelId: 'wa-sales',
    name: 'continue_chat',
    language: 'en',
    category: 'UTILITY',
    parameterFormat: 'positional',
    body: { text: 'Please click *Continue* to re-start the chat session.' },
    buttons: [{ type: 'QUICK_REPLY', text: 'Continue' }]
  });
  const plainPayload = buildMetaWhatsAppTemplateCreatePayload(plain);
  assert.equal(plainPayload.parameter_format, undefined);
  assert.equal(plainPayload.components[0].type, 'BODY');
  assert.equal(plainPayload.components[0].example, undefined);
  assert.equal(plainPayload.components[1].buttons[0].type, 'QUICK_REPLY');

  const named = validateWhatsAppTemplateCreateRequest({
    channelId: 'wa-sales',
    name: 'named_hello',
    language: 'en',
    category: 'MARKETING',
    parameterFormat: 'named',
    body: {
      text: 'Hello {{customer_name}}, welcome to {{store_name}}.',
      examples: { customer_name: 'Asha', store_name: 'Helixcer' }
    }
  });
  assert.deepEqual(buildMetaWhatsAppTemplateCreatePayload(named).components[0].example.body_text_named_params, [
    { param_name: 'customer_name', example: 'Asha' },
    { param_name: 'store_name', example: 'Helixcer' }
  ]);
  assert.equal(buildMetaWhatsAppTemplateCreatePayload(named).parameter_format, 'named');

  const namedHeaderButton = validateWhatsAppTemplateCreateRequest({
    channelId: 'wa-sales',
    name: 'named_order_track',
    language: 'en',
    category: 'UTILITY',
    parameterFormat: 'named',
    header: { format: 'TEXT', text: 'Order {{order_id}}', example: { order_id: '1234' } },
    body: {
      text: 'Hi {{name}}, your order {{order}} is ready.',
      examples: { name: 'nisar', order: '2' }
    },
    // Named trailing button vars are rewritten to Meta's required {{1}}.
    buttons: [
      { type: 'URL', text: 'Track', url: 'https://example.com/orders/{{order_id}}', example: '123' }
    ]
  });
  const namedHeaderButtonPayload = buildMetaWhatsAppTemplateCreatePayload(namedHeaderButton);
  assert.deepEqual(namedHeaderButtonPayload.components[0].example.header_text_named_params, [
    { param_name: 'order_id', example: '1234' }
  ]);
  assert.equal(namedHeaderButtonPayload.components[0].example.header_text, undefined);
  assert.deepEqual(namedHeaderButtonPayload.components[1].example.body_text_named_params, [
    { param_name: 'name', example: 'nisar' },
    { param_name: 'order', example: '2' }
  ]);
  assert.equal(namedHeaderButtonPayload.components[2].buttons[0].url, 'https://example.com/orders/{{1}}');
  assert.equal(namedHeaderButtonPayload.components[2].buttons[0].example[0], '123');
  assert.equal(
    normalizeWhatsAppTemplateButtonUrl('https://helixcer.com/order/%7B%7Border_id%7D%7D'),
    'https://helixcer.com/order/{{1}}'
  );
  assert.equal(
    normalizeWhatsAppTemplateButtonUrl('https://example.com/orders/{{1}}'),
    'https://example.com/orders/{{1}}'
  );

  assert.throws(() => validateWhatsAppTemplateCreateRequest({
    channelId: 'wa-sales', name: 'Bad Name', language: 'en_US', category: 'UTILITY',
    body: { text: 'Hello' }
  }), /lowercase/);
  assert.throws(() => validateWhatsAppTemplateCreateRequest({
    channelId: 'wa-sales', name: 'gap_vars', language: 'en_US', category: 'UTILITY',
    parameterFormat: 'positional',
    body: { text: 'Hello {{1}} and {{3}}.', examples: { '1': 'A', '3': 'B' } }
  }), /consecutive/);

  const mediaInput = validateWhatsAppTemplateCreateRequest({
    channelId: 'wa-sales',
    name: 'promo_image',
    language: 'en_US',
    category: 'MARKETING',
    parameterFormat: 'positional',
    header: { format: 'IMAGE', headerHandle: '4::aW1hZ2UvcG5n:ARZ9oTHzo9igJVD5QgwemUWSkOv3vl4dzdBovSFUy2yz5fFAg' },
    body: { text: 'Hi {{1}}, check this offer.', examples: { '1': 'Asha' } },
    buttons: [
      { type: 'URL', text: 'Shop', url: 'https://example.com/shop' },
      { type: 'URL', text: 'Track', url: 'https://example.com/orders/{{1}}', example: 'ORD-1001' }
    ]
  });
  assert.equal(mediaInput.header.format, 'IMAGE');
  assert.match(mediaInput.header.headerHandle, /^4::/);
  const mediaPayload = buildMetaWhatsAppTemplateCreatePayload(mediaInput);
  assert.equal(mediaPayload.components[0].format, 'IMAGE');
  assert.deepEqual(mediaPayload.components[0].example.header_handle, [mediaInput.header.headerHandle]);
  assert.equal(mediaPayload.components[2].buttons[0].url, 'https://example.com/shop');
  assert.equal(mediaPayload.components[2].buttons[0].example, undefined);
  assert.equal(mediaPayload.components[2].buttons[1].example[0], 'ORD-1001');

  assert.throws(() => validateWhatsAppTemplateCreateRequest({
    channelId: 'wa-sales', name: 'missing_handle', language: 'en_US', category: 'UTILITY',
    header: { format: 'VIDEO' },
    body: { text: 'Hello' }
  }), /sample media/i);

  const updateInput = validateWhatsAppTemplateUpdateRequest({
    channelId: 'wa-sales',
    templateId: '123456789012345',
    name: 'promo_image',
    language: 'en_US',
    category: 'MARKETING',
    parameterFormat: 'positional',
    header: { format: 'IMAGE' },
    body: { text: 'Hi {{1}}, check this offer.', examples: { '1': 'Asha' } }
  });
  assert.equal(updateInput.templateId, '123456789012345');
  assert.equal(updateInput.header.format, 'IMAGE');
  assert.equal(updateInput.header.headerHandle, undefined);
  const updatePayload = buildMetaWhatsAppTemplateUpdatePayload(updateInput);
  assert.equal(updatePayload.name, undefined);
  assert.equal(updatePayload.language, undefined);
  assert.equal(updatePayload.category, 'MARKETING');
  assert.equal(updatePayload.components[0].format, 'IMAGE');
  assert.equal(updatePayload.components[0].example, undefined);
  const updateWithoutCategory = buildMetaWhatsAppTemplateUpdatePayload(updateInput, { includeCategory: false });
  assert.equal(updateWithoutCategory.category, undefined);
  assert.equal(updateWithoutCategory.components[0].format, 'IMAGE');

  assert.throws(() => validateWhatsAppTemplateUpdateRequest({
    channelId: 'wa-sales',
    templateId: '123456789012345',
    name: 'bad_button_order',
    language: 'en_US',
    category: 'UTILITY',
    body: { text: 'Hello {{1}}', examples: { '1': 'Asha' } },
    buttons: [
      { type: 'QUICK_REPLY', text: 'Hi' },
      { type: 'URL', text: 'Shop', url: 'https://example.com/shop' }
    ]
  }), /before Quick reply/i);

  const deleteInput = validateWhatsAppTemplateDeleteRequest({
    channelId: 'wa-sales',
    templateId: '123456789012345',
    name: 'promo_image',
    language: 'en_US'
  });
  assert.deepEqual(deleteInput, {
    channelId: 'wa-sales',
    templateId: '123456789012345',
    name: 'promo_image',
    language: 'en_US'
  });
  assert.throws(() => validateWhatsAppTemplateDeleteRequest({
    channelId: 'wa-sales', name: 'promo_image'
  }), /Template ID/i);
});

test('Meta resumable upload keeps the upload: colon and sanitizes sample filenames', () => {
  const token = 'MTphdHRhY2htZW50OjQ1ZmNiMDBjLTI3YjctNDAzMi05NjAwLTc5N2E3N2FiMDQ5Ng==';
  const sessionId = `upload:${token}`;
  // Match Meta Postman: keep base64 "=" padding literal (not %3D) in the path.
  assert.equal(encodeMetaUploadSessionToken(token), token);
  assert.equal(metaResumableUploadSessionPath(sessionId), `upload:${token}`);
  assert.equal(metaResumableUploadSessionPath(token), `upload:${token}`);
  assert.notEqual(metaResumableUploadSessionPath(sessionId), encodeURIComponent(sessionId));
  assert.match(metaResumableUploadSessionPath(sessionId), /^upload:/);
  assert.doesNotMatch(metaResumableUploadSessionPath(sessionId), /upload%3A/i);
  assert.match(metaResumableUploadSessionPath(sessionId), /==$/);
  assert.doesNotMatch(metaResumableUploadSessionPath(sessionId), /%3D/);
  // Dotted / multi-colon opaque tokens from newer Graph responses must not be rejected.
  // Slash still encodes so it cannot create extra path segments.
  assert.equal(
    metaResumableUploadSessionPath('upload:abc.def:ghi+jkl/mno='),
    'upload:abc.def:ghi+jkl%2Fmno='
  );
  assert.equal(
    metaResumableUploadSessionPath('upload%3A' + encodeURIComponent(token)),
    `upload:${token}`
  );
  // Meta includes ?sig= on session ids — keep it as a query param, not a rejected character.
  const signed = `upload:${token}?sig=ARZqkGCA_uQMxC8nHKI`;
  assert.equal(
    metaResumableUploadSessionPath(signed),
    `upload:${token}?sig=ARZqkGCA_uQMxC8nHKI`
  );
  const signedUrl = metaResumableUploadSessionUrl('v26.0', signed);
  assert.equal(
    signedUrl,
    `https://graph.facebook.com/v26.0/upload:${token}?sig=ARZqkGCA_uQMxC8nHKI`
  );
  assert.doesNotMatch(signedUrl, /upload%3A/i);
  assert.doesNotMatch(signedUrl, /%3D/);
  // Preserve pre-encoded sig values without re-encoding via URLSearchParams.
  const preencodedSig = `upload:${token}?sig=ARZqkGCA%2BuQMxC8nHKI%3D`;
  assert.equal(
    metaResumableUploadSessionUrl('v26.0', preencodedSig),
    `https://graph.facebook.com/v26.0/upload:${token}?sig=ARZqkGCA%2BuQMxC8nHKI%3D`
  );
  assert.equal(
    metaResumableUploadSessionIdFromResponse({ id: sessionId }),
    sessionId
  );
  assert.equal(
    metaResumableUploadSessionIdFromResponse({ data: { upload_session_id: token } }),
    token
  );
  assert.equal(
    metaTemplateSampleFileName('DROPX5026_Invoice Slip for October - 2026.pdf', 'application/pdf'),
    'DROPX5026_Invoice_Slip_for_October_-_2026.pdf'
  );
  assert.equal(metaTemplateSampleFileName('promo shot!!.PNG', 'image/png'), 'promo_shot.png');
});

test('sanitizes Meta template definitions while retaining positional, named, media, and button inputs', () => {
  const template = sanitizeWhatsAppTemplateDefinition({
    id: '123456789', name: 'order_update', language: 'en_US', status: 'APPROVED', category: 'UTILITY',
    ignored_secret: 'must not be copied',
    components: [
      { type: 'HEADER', format: 'IMAGE', example: { header_handle: ['https://secret.example/signed'] } },
      { type: 'BODY', text: 'Hello {{customer_name}},\norder {{2}} is ready.',
        example: { body_text: [['Asha', '1001']], body_text_named_params: [
          { param_name: 'customer_name', example: 'Asha', ignored: 'no' }
        ] } },
      { type: 'BUTTONS', buttons: [
        { type: 'URL', text: 'Track', url: 'https://shop.example/orders/{{1}}', example: ['1001'], extra: 'no' },
        { type: 'QUICK_REPLY', text: 'Thanks' }
      ] }
    ]
  });
  assert.equal(template.templateId, '123456789');
  assert.deepEqual(template.language, { code: 'en_US' });
  assert.equal(template.components[0].format, 'image');
  assert.equal(template.components[1].text, 'Hello {{customer_name}},\norder {{2}} is ready.');
  assert.equal(template.components[1].example.body_text_named_params[0].param_name, 'customer_name');
  assert.deepEqual(template.variables.map(item => [item.component, item.key, item.kind]), [
    ['header', 'media', 'image'], ['body', 'customer_name', 'text'], ['body', '2', 'text'], ['button', '1', 'url']
  ]);
  assert.equal('ignored_secret' in template, false);
  assert.equal('extra' in template.components[2].buttons[0], false);
  assert.equal(sanitizeWhatsAppTemplateDefinition({ name: 'Bad Name', language: 'en_US', status: 'APPROVED' }), null);

  const namedHeader = sanitizeWhatsAppTemplateDefinition({
    id: '987654321', name: 'named_order_track', language: 'en', status: 'APPROVED', category: 'UTILITY',
    components: [
      {
        type: 'HEADER', format: 'TEXT', text: 'Order {{order_id}}',
        example: { header_text_named_params: [{ param_name: 'order_id', example: '1234', ignored: 'no' }] }
      },
      {
        type: 'BODY', text: 'Hi {{name}}, order {{order}}.',
        example: {
          body_text_named_params: [
            { param_name: 'name', example: 'nisar' },
            { param_name: 'order', example: '2' }
          ]
        }
      },
      {
        type: 'BUTTONS',
        buttons: [{ type: 'URL', text: 'Track', url: 'https://shop.example/orders/{{order_id}}', example: ['123'] }]
      }
    ]
  });
  assert.equal(namedHeader.components[0].example.header_text_named_params[0].param_name, 'order_id');
  assert.deepEqual(namedHeader.variables.map(item => [item.component, item.key, item.kind, item.example]), [
    ['header', 'order_id', 'text', '1234'],
    ['body', 'name', 'text', 'nisar'],
    ['body', 'order', 'text', '2'],
    ['button', 'order_id', 'url', '123']
  ]);

  assert.equal(
    decodeWhatsAppTemplateUrlPlaceholders('https://helixcer.com/order/%7B%7Border_id%7D%7D'),
    'https://helixcer.com/order/{{order_id}}'
  );
  const encodedUrlButton = sanitizeWhatsAppTemplateDefinition({
    id: 'encoded-url-btn',
    name: 'encoded_url_btn',
    language: 'en',
    status: 'APPROVED',
    category: 'UTILITY',
    components: [
      { type: 'BODY', text: 'Track your order.' },
      {
        type: 'BUTTONS',
        buttons: [{
          type: 'URL',
          text: 'Track',
          url: 'https://helixcer.com/order/%7B%7Border_id%7D%7D',
          example: ['ORD-1001']
        }]
      }
    ]
  });
  assert.equal(encodedUrlButton.components[1].buttons[0].url, 'https://helixcer.com/order/{{order_id}}');
  assert.deepEqual(encodedUrlButton.variables.map(item => [item.component, item.key, item.kind, item.example]), [
    ['button', 'order_id', 'url', 'ORD-1001']
  ]);
});

test('encrypts outbound template payloads with workspace and message binding', async () => {
  const master = 'test-only-master-key-material-'.repeat(2);
  const value = { template: { name: 'hello_world', language: { code: 'en_US' }, components: [] } };
  const encrypted = await encryptOutboundPayload(value, master, 'ws-one', 'message-one');
  assert.match(encrypted, /^v1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  assert.equal(encrypted.includes('hello_world'), false);
  assert.deepEqual(await decryptOutboundPayload(encrypted, master, 'ws-one', 'message-one'), value);
  await assert.rejects(() => decryptOutboundPayload(encrypted, master, 'ws-two', 'message-one'));
  await assert.rejects(() => decryptOutboundPayload(encrypted, master, 'ws-one', 'message-two'));
});

test('resolves data and secret templates recursively', () => {
  const result = resolveTemplate({ Authorization: 'Bearer {{secret:TOKEN}}', body: '{{message.text}}' },
    { message: { text: 'hello' } }, name => name === 'TOKEN' ? 'abc' : undefined);
  assert.deepEqual(result, { Authorization: 'Bearer abc', body: 'hello' });
});

test('requires HTTPS and an explicit hostname allowlist', () => {
  assert.equal(assertAllowedHttpsEndpoint('https://api.example.com/messages', ['api.example.com']), true);
  assert.throws(() => assertAllowedHttpsEndpoint('http://api.example.com/messages', ['api.example.com']), /HTTPS/);
  assert.throws(() => assertAllowedHttpsEndpoint('https://127.0.0.1/messages', ['127.0.0.1']), /blocked/);
  assert.throws(() => assertAllowedHttpsEndpoint('https://other.example.com/messages', ['api.example.com']), /allowlisted/);
});

test('constant-time comparison handles equal and unequal strings', () => {
  assert.equal(timingSafeEqual('same', 'same'), true);
  assert.equal(timingSafeEqual('same', 'different'), false);
});

test('verifies Meta sha256 webhook signatures', async () => {
  const body = '{"hello":"world"}';
  const secret = 'app-secret';
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  const signature = `sha256=${Buffer.from(digest).toString('hex')}`;
  assert.equal(await verifyMetaSignature(body, signature, secret), true);
  assert.equal(await verifyMetaSignature(`${body}x`, signature, secret), false);
});

test('D1 migrations are valid SQLite, preserve rows, and create identity tables', async () => {
  const initial = await readFile(new URL('../migrations/0001_initial.sql', import.meta.url), 'utf8');
  const identity = await readFile(new URL('../migrations/0002_identity_and_workspaces.sql', import.meta.url), 'utf8');
  const whatsapp = await readFile(new URL('../migrations/0003_whatsapp_channel.sql', import.meta.url), 'utf8');
  const multichannel = await readFile(new URL('../migrations/0004_multichannel_credentials.sql', import.meta.url), 'utf8');
  const templateApi = await readFile(new URL('../migrations/0005_external_template_api.sql', import.meta.url), 'utf8');
  const contactProfiles = await readFile(new URL('../migrations/0006_contact_profiles.sql', import.meta.url), 'utf8');
  const conversationUniqueness = await readFile(new URL('../migrations/0007_conversation_uniqueness.sql', import.meta.url), 'utf8');
  const pushSubscriptions = await readFile(new URL('../migrations/0008_push_subscriptions.sql', import.meta.url), 'utf8');
  const workspaceProfile = await readFile(new URL('../migrations/0009_workspace_profile.sql', import.meta.url), 'utf8');
  const workspaceIdMigration = await readFile(new URL('../migrations/0010_workspace_uuid.sql', import.meta.url), 'utf8');
  const mobilePushDevices = await readFile(new URL('../migrations/0011_mobile_push_devices.sql', import.meta.url), 'utf8');
  const contactIdentities = await readFile(new URL('../migrations/0012_contact_identities.sql', import.meta.url), 'utf8');
  const flatContactPlatformIds = await readFile(new URL('../migrations/0013_flat_contact_platform_ids.sql', import.meta.url), 'utf8');
  const unifiedContactConversations = await readFile(new URL('../migrations/0014_unified_contact_conversations.sql', import.meta.url), 'utf8');
  const agentChannelAccess = await readFile(new URL('../migrations/0017_agent_channel_access.sql', import.meta.url), 'utf8');
  const messengerPageIndex = await readFile(new URL('../migrations/0022_facebook_messenger_page.sql', import.meta.url), 'utf8');
  const workspaceRoles = await readFile(new URL('../migrations/0023_workspace_roles.sql', import.meta.url), 'utf8');
  const database = new DatabaseSync(':memory:');
  database.exec(initial);
  database.exec(`
    INSERT INTO channels (channel_id,name,connector_type,secret_key,created_at,updated_at)
      VALUES ('legacy-channel','Legacy channel','web_chat','LEGACY','2026-01-01','2026-01-01');
    INSERT INTO contacts (contact_id,display_name,created_at,updated_at)
      VALUES ('legacy-contact','Legacy contact','2026-01-01','2026-01-01');
    INSERT INTO channel_identities (identity_id,contact_id,channel_id,channel_profile_id,created_at)
      VALUES ('legacy-identity','legacy-contact','legacy-channel','profile-1','2026-01-01');
    INSERT INTO conversations (conversation_id,contact_id,channel_id,last_message_at,created_at,updated_at)
      VALUES ('legacy-conversation','legacy-contact','legacy-channel','2026-01-01','2026-01-01','2026-01-01');
    INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,direction,status,timestamp)
      VALUES ('legacy-message','legacy-conversation','legacy-contact','legacy-channel','inbound','received','2026-01-01');
    INSERT INTO webhook_events (event_key,channel_id,event_type,received_at)
      VALUES ('legacy-event','legacy-channel','message','2026-01-01');
    INSERT INTO outbox (outbox_id,message_id,next_attempt_at,created_at,updated_at)
      VALUES ('legacy-outbox','legacy-message','2026-01-01','2026-01-01','2026-01-01');
    INSERT INTO agents (agent_id,email,display_name,created_at,updated_at)
      VALUES ('legacy-agent','legacy@example.com','Legacy agent','2026-01-01','2026-01-01');
    INSERT INTO audit_log (audit_id,actor,action,target_type,target_id,timestamp)
      VALUES ('legacy-audit','legacy@example.com','create','contact','legacy-contact','2026-01-01');
  `);
  database.exec(identity);
  database.exec(whatsapp);
  database.exec(multichannel);
  database.exec(templateApi);
  database.exec(contactProfiles);
  database.exec(`
    UPDATE conversations SET status='closed',unread_count=2
      WHERE conversation_id='legacy-conversation';
    INSERT INTO conversations
        (conversation_id,contact_id,channel_id,status,subject,last_message_at,unread_count,created_at,updated_at,workspace_id)
      VALUES ('legacy-conversation-new','legacy-contact','legacy-channel','open','Latest thread','2026-02-01',3,
        '2026-02-01','2026-02-01','ws_default');
    INSERT INTO messages
        (message_id,conversation_id,contact_id,channel_id,direction,status,timestamp,workspace_id)
      VALUES ('legacy-message-new','legacy-conversation-new','legacy-contact','legacy-channel','inbound','received',
        '2026-02-01','ws_default');
  `);
  database.exec(conversationUniqueness);
  database.exec(pushSubscriptions);
  database.exec(workspaceProfile);
  database.exec(`
    INSERT INTO users (user_id,google_sub,email,display_name,email_verified,last_login_at,created_at,updated_at)
      VALUES ('migration-user','migration-sub','migration@example.com','Migration owner',1,'2026-01-01','2026-01-01','2026-01-01');
    INSERT INTO memberships (membership_id,workspace_id,user_id,role,status,created_at,updated_at)
      VALUES ('migration-membership','ws_default','migration-user','owner','active','2026-01-01','2026-01-01');
    INSERT INTO sessions (session_id,token_hash,user_id,workspace_id,expires_at,last_seen_at,created_at)
      VALUES ('migration-session','migration-token','migration-user','ws_default','2027-01-01','2026-01-01','2026-01-01');
    INSERT INTO invitations (invitation_id,workspace_id,email,role,token_hash,status,expires_at,created_at,updated_at)
      VALUES ('migration-invitation','ws_default','invite@example.com','agent','migration-invite-token','pending','2027-01-01','2026-01-01','2026-01-01');
    INSERT INTO push_subscriptions
      (subscription_id,workspace_id,membership_id,device_id,endpoint,p256dh,auth,created_at,updated_at)
      VALUES ('migration-push','ws_default','migration-membership','device','https://push.example/sub','key','auth','2026-01-01','2026-01-01');
    INSERT INTO channel_credentials
      (workspace_id,channel_id,credential_key,encrypted_value,created_at,updated_at)
      VALUES ('ws_default','legacy-channel','accessToken','encrypted-old-aad','2026-01-01','2026-01-01');
    INSERT INTO outbound_payloads (message_id,workspace_id,encrypted_payload,created_at,updated_at)
      VALUES ('legacy-message','ws_default','encrypted-old-aad','2026-01-01','2026-01-01');
    INSERT INTO api_keys
      (api_key_id,workspace_id,name,key_prefix,secret_hash,status,created_at,updated_at)
      VALUES ('migration-key','ws_default','Migration key','hxc_migrate','migration-secret-hash','active','2026-01-01','2026-01-01');
    INSERT INTO external_api_requests
      (request_id,workspace_id,api_key_id,operation,idempotency_key_hash,request_hash,message_id,created_at,expires_at)
      VALUES ('migration-request','ws_default','migration-key','send','migration-idempotency','migration-request-hash','legacy-message','2026-01-01','2027-01-01');
    UPDATE channels SET config_json='{"credentialsVerifiedAt":"2026-01-01","webhookVerifiedAt":"2026-01-01","verifiedProviderId":"provider-1","phoneNumberId":"10001"}'
      WHERE channel_id='legacy-channel';
  `);
  database.exec(workspaceIdMigration);
  database.exec(mobilePushDevices);
  database.exec(contactIdentities);
  database.exec(flatContactPlatformIds);
  database.exec(unifiedContactConversations);
  database.exec(agentChannelAccess);
  database.exec(messengerPageIndex);
  database.exec(workspaceRoles);
  const migratedWorkspaceId = database.prepare("SELECT workspace_id FROM workspaces WHERE slug='default'").get().workspace_id;
  assert.match(migratedWorkspaceId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(database.prepare("SELECT count(*) AS count FROM workspaces WHERE workspace_id='ws_default'").get().count, 0);
  const tables = database.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name);
  for (const name of ['workspaces', 'users', 'memberships', 'sessions', 'oauth_states', 'invitations', 'channels', 'channel_credentials',
    'contacts', 'messages', 'audit_log', 'api_keys', 'outbound_payloads', 'external_api_requests', 'push_subscriptions',
    'mobile_push_devices', 'mobile_auth_challenges', 'contact_identities', 'channel_identity_bindings', 'contact_platform_ids',
    'identity_migration_issues', 'workspace_roles']) {
    assert.ok(tables.includes(name), `missing table ${name}`);
  }
  for (const [table, idColumn, id] of [
    ['channels', 'channel_id', 'legacy-channel'],
    ['contacts', 'contact_id', 'legacy-contact'],
    ['channel_identities', 'identity_id', 'legacy-identity'],
    ['conversations', 'conversation_id', 'legacy-conversation-new'],
    ['messages', 'message_id', 'legacy-message'],
    ['webhook_events', 'event_key', 'legacy-event'],
    ['agents', 'agent_id', 'legacy-agent'],
    ['audit_log', 'audit_id', 'legacy-audit']
  ]) {
    assert.equal(database.prepare(`SELECT workspace_id FROM ${table} WHERE ${idColumn}=?`).get(id).workspace_id, migratedWorkspaceId);
  }
  assert.equal(database.prepare("SELECT actor_email FROM audit_log WHERE audit_id='legacy-audit'").get().actor_email, 'legacy@example.com');
  assert.equal(database.prepare('SELECT count(*) AS count FROM memberships').get().count, 1);
  assert.equal(database.prepare('SELECT name FROM workspaces WHERE workspace_id=?').get(migratedWorkspaceId).name, 'Helixcer Chat');
  assert.deepEqual({ ...database.prepare(`SELECT registered_name,address_line1,address_line2,city,state,postal_code,country,gstin,tax_details
    FROM workspaces WHERE workspace_id=?`).get(migratedWorkspaceId) }, {
    registered_name: '', address_line1: '', address_line2: '', city: '', state: '', postal_code: '', country: '', gstin: '', tax_details: ''
  });
  for (const [table, idColumn, id] of [
    ['memberships', 'membership_id', 'migration-membership'],
    ['sessions', 'session_id', 'migration-session'],
    ['invitations', 'invitation_id', 'migration-invitation'],
    ['push_subscriptions', 'subscription_id', 'migration-push'],
    ['api_keys', 'api_key_id', 'migration-key'],
    ['external_api_requests', 'request_id', 'migration-request']
  ]) {
    assert.equal(database.prepare(`SELECT workspace_id FROM ${table} WHERE ${idColumn}=?`).get(id).workspace_id, migratedWorkspaceId);
  }
  assert.equal(database.prepare('SELECT count(*) AS count FROM channel_credentials').get().count, 0);
  assert.equal(database.prepare('SELECT count(*) AS count FROM outbound_payloads').get().count, 0);
  assert.equal(database.prepare('SELECT count(*) AS count FROM outbox').get().count, 0);
  assert.equal(database.prepare("SELECT status FROM messages WHERE message_id='legacy-message'").get().status, 'failed');
  const migratedChannelConfig = JSON.parse(database.prepare("SELECT config_json FROM channels WHERE channel_id='legacy-channel'").get().config_json);
  assert.equal(migratedChannelConfig.phoneNumberId, '10001');
  assert.equal(migratedChannelConfig.credentialsVerifiedAt, undefined);
  assert.equal(migratedChannelConfig.webhookVerifiedAt, undefined);
  assert.equal(migratedChannelConfig.verifiedProviderId, undefined);
  assert.equal(database.prepare("SELECT COUNT(*) AS count FROM channels WHERE channel_id='wa-main'").get().count, 0);
  assert.equal(database.prepare("SELECT provider_type FROM channels WHERE channel_id='legacy-channel'").get().provider_type, 'web_chat');
  assert.equal(database.prepare("SELECT company FROM contacts WHERE contact_id='legacy-contact'").get().company, '');
  assert.equal(database.prepare("SELECT tags_json FROM contacts WHERE contact_id='legacy-contact'").get().tags_json, '[]');
  const mergedConversation = database.prepare(`SELECT conversation_id,status,unread_count,created_at,last_message_at
    FROM conversations WHERE contact_id='legacy-contact' AND channel_id='legacy-channel'`).get();
  assert.deepEqual({ ...mergedConversation }, {
    conversation_id: 'legacy-conversation-new', status: 'open', unread_count: 5,
    created_at: '2026-01-01', last_message_at: '2026-02-01'
  });
  assert.deepEqual(database.prepare(`SELECT message_id,conversation_id FROM messages
    WHERE contact_id='legacy-contact' ORDER BY message_id`).all().map(row => ({ ...row })), [
    { message_id: 'legacy-message', conversation_id: 'legacy-conversation-new' },
    { message_id: 'legacy-message-new', conversation_id: 'legacy-conversation-new' }
  ]);
  assert.deepEqual(database.prepare('PRAGMA foreign_key_check').all(), []);
  const indexes = new Set(database.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map(row => row.name));
  for (const name of ['idx_channels_workspace', 'idx_conversations_workspace_activity', 'idx_messages_workspace_conversation',
    'idx_outbox_workspace_due', 'idx_channel_credentials_channel', 'idx_channels_workspace_provider',
    'idx_channels_workspace_whatsapp_phone', 'idx_channels_workspace_instagram_account', 'idx_channels_workspace_telegram_bot',
    'idx_channels_workspace_facebook_messenger_page',
    'idx_api_keys_workspace_status', 'idx_outbound_payloads_workspace', 'idx_external_requests_message', 'idx_external_requests_expiry',
    'idx_conversations_workspace_contact_unique', 'idx_messages_workspace_conversation_route',
    'idx_push_subscriptions_workspace', 'idx_push_subscriptions_membership',
    'idx_mobile_push_devices_workspace', 'idx_mobile_push_devices_membership', 'idx_mobile_push_devices_session',
    'idx_sessions_type_expiry', 'idx_mobile_auth_challenges_expiry']) {
    assert.ok(indexes.has(name), `missing index ${name}`);
  }
  database.close();

  const editedDatabase = new DatabaseSync(':memory:');
  editedDatabase.exec(initial);
  editedDatabase.exec(identity);
  editedDatabase.exec(whatsapp);
  editedDatabase.prepare("UPDATE channels SET name='Edited WhatsApp' WHERE channel_id='wa-main'").run();
  editedDatabase.exec(multichannel);
  editedDatabase.exec(templateApi);
  editedDatabase.exec(contactProfiles);
  editedDatabase.exec(conversationUniqueness);
  editedDatabase.exec(pushSubscriptions);
  editedDatabase.exec(workspaceProfile);
  editedDatabase.exec(mobilePushDevices);
  assert.equal(editedDatabase.prepare("SELECT name FROM channels WHERE channel_id='wa-main'").get().name, 'Edited WhatsApp');
  editedDatabase.close();
});

test('health is public with configured CORS and API routes reject missing auth', async () => {
  const env = { ALLOWED_ORIGINS: 'https://chat.helixcer.com', ADMIN_TOKEN: 'secret', RECOVERY_MODE: 'true' };
  const health = await handleRequest(new Request('https://api.example.com/health', {
    headers: { Origin: 'https://chat.helixcer.com' }
  }), env);
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('Access-Control-Allow-Origin'), 'https://chat.helixcer.com');
  const denied = await handleRequest(new Request('https://api.example.com/api/bootstrap'), env);
  assert.equal(denied.status, 401);
  const queryToken = await handleRequest(new Request('https://api.example.com/api/realtime?token=secret'), env);
  assert.equal(queryToken.status, 401);
  const spoofedEmail = await handleRequest(new Request('https://api.example.com/api/bootstrap', {
    headers: { 'X-Agent-Email': 'owner@example.com' }
  }), env);
  assert.equal(spoofedEmail.status, 401);
  const crossSiteSocket = await handleRequest(new Request('https://api.example.com/api/realtime', {
    headers: { Authorization: 'Bearer secret', Origin: 'https://evil.example' }
  }), env);
  assert.equal(crossSiteSocket.status, 403);
});

test('realtime hub revalidates sessions and disconnects changed memberships', async () => {
  const sent = [];
  const closed = [];
  const attachment = {
    sessionId: 'session-1', membershipId: 'membership-1',
    expiresAt: new Date(Date.now() + 60_000).toISOString()
  };
  const socket = {
    deserializeAttachment: () => attachment,
    send: value => sent.push(value),
    close: (code, reason) => closed.push({ code, reason })
  };
  let active = true;
  const env = {
    DB: {
      prepare: () => ({
        bind: () => ({ first: async () => active ? { ok: 1 } : null })
      })
    }
  };
  const hub = new InboxHub({ getWebSockets: () => [socket] }, env);
  await hub.fetch(new Request('https://hub.internal/broadcast', { method: 'POST', body: '{"type":"changed"}' }));
  assert.deepEqual(sent, ['{"type":"changed"}']);
  active = false;
  await hub.webSocketMessage(socket, 'ping');
  assert.equal(closed.at(-1).code, 1008);
  active = true;
  await hub.fetch(new Request('https://hub.internal/disconnect', {
    method: 'POST', body: JSON.stringify({ membershipId: 'membership-1' })
  }));
  assert.equal(closed.at(-1).code, 1008);
});

test('OAuth start limiter enforces per-client and global windows before D1 work', async () => {
  const values = new Map();
  const storageApi = {
    get: async key => values.get(key),
    put: async (key, value) => values.set(key, structuredClone(value))
  };
  const state = {
    storage: { transaction: callback => callback(storageApi) },
    getWebSockets: () => []
  };
  const hub = new InboxHub(state, {
    OAUTH_RATE_LIMIT_WINDOW_SECONDS: '600',
    OAUTH_RATE_LIMIT_PER_CLIENT: '2',
    OAUTH_RATE_LIMIT_GLOBAL: '3'
  });
  const attempt = key => hub.fetch(new Request('https://hub.internal/oauth-rate-limit', {
    method: 'POST', body: key.repeat(64)
  }));
  assert.equal((await attempt('a')).status, 204);
  assert.equal((await attempt('a')).status, 204);
  const perClient = await attempt('a');
  assert.equal(perClient.status, 429);
  assert.ok(Number(perClient.headers.get('Retry-After')) > 0);
  assert.equal((await attempt('b')).status, 204);
  assert.equal((await attempt('c')).status, 429);
});

test('external API limiter enforces per-key and per-workspace windows', async () => {
  const values = new Map();
  const storageApi = {
    get: async key => values.get(key),
    put: async (key, value) => values.set(key, structuredClone(value))
  };
  const hub = new InboxHub({
    storage: { transaction: callback => callback(storageApi) },
    getWebSockets: () => []
  }, {
    EXTERNAL_API_RATE_LIMIT_WINDOW_SECONDS: '60',
    EXTERNAL_API_RATE_LIMIT_PER_KEY: '2',
    EXTERNAL_API_RATE_LIMIT_PER_WORKSPACE: '3'
  });
  const attempt = character => hub.fetch(new Request('https://hub.internal/external-api-rate-limit', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ keyHash: character.repeat(64) })
  }));
  assert.equal((await attempt('a')).status, 204);
  assert.equal((await attempt('a')).status, 204);
  const keyLimited = await attempt('a');
  assert.equal(keyLimited.status, 429);
  assert.ok(Number(keyLimited.headers.get('Retry-After')) > 0);
  assert.equal((await attempt('b')).status, 204);
  assert.equal((await attempt('c')).status, 429);
});

