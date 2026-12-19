import {
  amazonInboundEventFromEmail,
  amazonInSellerEmailDomain,
  amazonInSellerMailbox,
  classifyAmazonSellerEcho,
  extractAmazonEmailMetadata,
  extractEmailLocalPart,
  extractMimeHeader,
  extractPlainTextFromMime,
  findAmazonInSellerRecipient,
  isAmazonIncomingSenderAllowed,
  normalizeAmazonInboundEmail,
  parseAmazonInSellerRecipient,
  verifyAmazonInboundSecret
} from './amazon-email.js';
import { findIndianGstState, isIndiaCountry } from './india-gst-states.js';
import { sendChannelEmail } from './mail.js';
import {
  downloadVoucherMedia,
  loadVoucherMediaForWorkspace,
  uploadVoucherMedia,
  voucherMediaPath
} from './voucher-media.js';
import { applyCampaignActions, campaignDispatchState } from './campaign-controls.js';
import {
  acceptInvitationWithPassword,
  authenticateRequest,
  changePassword,
  createMobileAuthChallenge,
  createGoogleMobileSession,
  createPasswordMobileSession,
  createInvitation,
  finishGoogleOAuthResponse,
  hashToken,
  listTeam,
  loginWithPassword,
  logout,
  mobileAuthConfiguration,
  previewInvitation,
  principalView,
  requestPasswordReset,
  resetPasswordWithToken,
  restrictedChannelIds,
  SESSION_COOKIE,
  startGoogleOAuth,
  updateInvitation,
  updateMembership,
  updateInboxDefaultFilters,
  updateUserProfile,
  validateReturnTo
} from './auth.js';
import {
  buildGoogleBusinessAuthorizeUrl,
  clearGoogleBusinessOAuthCookieHeader,
  exchangeGoogleBusinessCode,
  fetchGoogleBusinessEmail,
  googleBusinessOAuthCookieHeader,
  decodePubSubPushMessage,
  getGoogleBusinessReview,
  googleReviewIdFromChannelProfile,
  listGoogleBusinessLocations,
  listGoogleBusinessReviews,
  normalizeGoogleReviewToInbound,
  parseGoogleBusinessLocationSelection,
  parseGoogleReviewNotification,
  readGoogleBusinessOAuthCookie,
  refreshGoogleBusinessToken,
  updateGoogleBusinessNotificationSetting,
  updateGoogleBusinessReviewReply,
  verifyGoogleBusinessLocation
} from './google-business.js';
import {
  exchangeMetaEmbeddedSignupCode,
  generateWhatsAppTwoStepPin,
  generateWhatsAppVerifyToken,
  metaEmbeddedSignupPublicConfig,
  metaGraphApiVersion,
  metaWhatsAppAppCallbackUri,
  metaWhatsAppAppVerifyToken,
  parseWhatsAppEmbeddedSignupSession,
  registerWhatsAppEmbeddedSignupPhone,
  requireMetaEmbeddedSignupConfig,
  isWhatsAppCoexistenceSignup,
  requestWhatsAppSmbAppData,
  shouldRegisterWhatsAppPhone,
  subscribeWhatsAppEmbeddedSignupWebhooks
} from './meta-embedded-signup.js';
import {
  buildInstagramAuthorizeUrl,
  clearInstagramOAuthCookieHeader,
  exchangeInstagramAuthorizationCode,
  fetchInstagramLoginProfile,
  instagramGraphApiHost,
  instagramLoginPublicConfig,
  instagramMetaAppId,
  instagramMetaAppSecret,
  instagramOAuthCookieHeader,
  metaInstagramAppCallbackUri,
  metaInstagramAppVerifyToken,
  metaInstagramAppWebhookPath,
  readInstagramOAuthCookie,
  requireInstagramLoginConfig,
  subscribeInstagramAccountWebhooks,
  usesSharedInstagramAppWebhook
} from './instagram-login.js';
import {
  buildMessengerAuthorizeUrl,
  clearMessengerOAuthCookieHeader,
  exchangeMessengerAuthorizationCode,
  fetchMessengerLoginProfile,
  messengerLoginPublicConfig,
  messengerMetaAppId,
  messengerMetaAppSecret,
  messengerOAuthCookieHeader,
  metaMessengerAppCallbackUri,
  metaMessengerAppVerifyToken,
  metaMessengerAppWebhookPath,
  readMessengerOAuthCookie,
  requireMessengerLoginConfig,
  subscribeMessengerPageWebhooks,
  usesSharedMessengerAppWebhook
} from './messenger-login.js';
import {
  activePaymentConfigurations,
  buildWhatsAppPaymentInteractive,
  buildWhatsAppPaymentMessagePayload,
  fetchWhatsAppPaymentConfigurations,
  findActivePaymentConfiguration,
  formatCurrencyPreview,
  formatInrPreview,
  extractMetaPaymentDetails,
  isGatewayPaymentProvider,
  lookupWhatsAppPaymentStatus,
  parsePaymentAmountRupees,
  validatePaymentRequestInput
} from './whatsapp-payments.js';
import {
  deleteStoredWhatsAppTemplate,
  findStoredWhatsAppTemplate,
  listStoredWhatsAppPaymentConfigurations,
  listStoredWhatsAppTemplates,
  replaceStoredWhatsAppPaymentConfigurations,
  paymentConfigurationsForWhatsAppChannel,
  replaceStoredWhatsAppTemplates,
  templatesForWhatsAppChannel,
  upsertStoredWhatsAppTemplate,
  whatsAppTemplateSyncedAt
} from './whatsapp-template-store.js';
import {
  WHATSAPP_BUSINESS_VERTICALS,
  WHATSAPP_PROFILE_PICTURE_LIMITS,
  fetchWhatsAppBusinessProfile,
  updateWhatsAppBusinessProfileOnMeta
} from './whatsapp-business-profile.js';
import {
  parseWhatsAppObaStatus,
  publicWhatsAppObaState,
  validateWhatsAppObaRequest,
  whatsAppObaRequestBody
} from './whatsapp-oba.js';
import {
  assertChatAccess,
  attachPrincipalPermissions,
  chatScope,
  createWorkspaceRole,
  deleteWorkspaceRole,
  hasAnyChannelPermission,
  hasPermission,
  listWorkspaceRoles,
  requireAnyPermission,
  requirePermission,
  updateWorkspaceRole
} from './roles.js';
import {
  mobilePushStatus,
  pushConfiguration,
  removeMobilePushDevice,
  removePushSubscription,
  saveMobilePushDevice,
  savePushSubscription,
  sendMembershipNotifications,
  sendWorkspaceMobileConversationRead,
  sendWorkspaceNotifications
} from './push.js';
import {
  addPlatformAdmin,
  assertPlatformAdmin,
  cancelWorkspaceInvitation,
  createClientWorkspace,
  deleteClientWorkspace,
  getClientWorkspace,
  inviteWorkspaceMember,
  listClientWorkspaces,
  listPlatformAdmins,
  platformOverview,
  platformProfile,
  removePlatformAdmin,
  removeWorkspaceMember,
  updateClientWorkspace,
  updateWorkspaceMember
} from './platform.js';
import {
  assignWorkspacePlan,
  assertCustomAutomationPlanAccess,
  createPlan,
  clientPlanView,
  enforceWorkspacePlan,
  listPlans,
  movePlan,
  renewDueAutoRenewals,
  updatePlan
} from './plans.js';
import {
  getBillingConfig,
  listRazorpayPlanMappings,
  updateBillingConfig,
  updateRazorpayPlanMappings
} from './billing-config.js';
import {
  chooseSignupPlan,
  listPublicPlans,
  signupBilling,
  startSignup,
  verifySignup,
  workspaceSignupState
} from './signup.js';
import {
  applyBillingGraceToPlan,
  cancelWorkspaceSubscription,
  confirmWorkspaceSubscription,
  quoteWorkspaceSubscription,
  handleRazorpayBillingWebhook,
  listSubscriptionPayments,
  syncWorkspaceSubscriptionWithRazorpay,
  subscriptionBillingSummary,
  suspendExpiredBillingGrace
} from './razorpay-billing.js';
import {
  listPlatformInvoices,
  listWorkspaceInvoices,
  platformInvoiceDocument,
  workspaceInvoiceDocument
} from './subscription-invoices.js';
import {
  createPlatformNotification,
  deletePlatformNotification,
  listMyNotifications,
  listPlatformNotifications,
  markAllMyNotificationsRead,
  markMyNotificationRead,
  sendPlatformNotification
} from './platform-notifications.js';
import {
  WHATSAPP_OPT_IN,
  applyWhatsAppOptInFromInbound,
  assertWhatsAppMarketingAllowed,
  getMessageOptInSettings,
  normalizeWhatsAppOptInStatus,
  updateMessageOptInSettings,
  WHATSAPP_OPT_OUT
} from './message-opt-in.js';
import {
  INTERAKT_SOURCE,
  extractInteraktCustomer,
  mapInteraktMessage,
  normalizeFieldMapping,
  validateInteraktBatch
} from './imports/interakt.js';
import {
  CAMPAIGN_AUDIENCE_SOURCES,
  CAMPAIGN_MESSAGE_TYPES,
  runCampaignConcurrent,
  applyTextVariables,
  campaignTemplatePreview,
  buildTemplateComponentsFromMappings,
  campaignCountsFromRows,
  campaignFinalStatus,
  preferCampaignRecipientStatus,
  serializeCampaign,
  serializeCampaignRecipient
} from './campaigns.js';

import {
  AUTOMATION_TIMEZONES,
  automationAppliesToChannel,
  automationMappedConfigValue,
  automationFilterValueAtPath,
  buildWhatsAppInteractiveList,
  customAutomationAssigneeLabel,
  customAutomationAssignmentLabel,
  customAutomationSenderLabel,
  customAutomationShouldMuteInboundNotification,
  customAutomationTriggerMatches,
  customAutomationTriggerNode,
  defaultAutomationSettings,
  enabledCustomAutomationsForChannel,
  inboundInteractiveReplyId,
  inboundMessageText,
  interactiveListReplyMatches,
  localDayKey,
  matchAutomationText,
  matchAutomationFilterCondition,
  nextCustomAutomationNodes,
  normalizeAutomationSessionMinutes,
  parseAutomationChannelIds,
  parseCustomAutomations,
  parseTimeToMinutes,
  renderAutomationMessage,
  serializeAutomationSettings,
  shouldSendGreeting,
  shouldSendOutOfOffice
} from './automation.js';
import {
  TEMPLATE_MAPPING_SOURCES,
  serializeWhatsAppTemplateMappingRow,
  templateMappingKey,
  validateWhatsAppTemplateMappingsUpsert
} from './template-mappings.js';

const API_VERSION = '2026-12-19-automation-dynamic-mapping';
const MAX_TEXT_LENGTH = 4096;
const MAX_TEMPLATE_PREVIEW_LENGTH = 16384;
const MAX_RAW_PAYLOAD = 64000;
const MAX_JSON_BODY = 32768;
const MAX_IMPORT_JSON_BODY = 1_500_000;
const MAX_EXTERNAL_JSON_BODY = 131072;
const MAX_CREDENTIAL_LENGTH = 4096;
const WHATSAPP_REPLY_WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_CONVERSATION_LIST_LIMIT = 2000;
const MAX_CONTACT_LIST_LIMIT = 2000;
const BOOTSTRAP_CONVERSATION_LIMIT = 100;
const BOOTSTRAP_CONTACT_LIMIT = 100;
const DEFAULT_CONVERSATION_PAGE_SIZE = 100;
const DEFAULT_CONTACT_PAGE_SIZE = 100;
const MAX_ATTACHMENT_BYTES = 16 * 1024 * 1024;
const MAX_ATTACHMENT_CAPTION_LENGTH = 1024;
const WHATSAPP_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const TELEGRAM_PHOTO_MAX_BYTES = 10 * 1024 * 1024;
const EXTERNAL_API_OPERATION = 'whatsapp.template.send';
const EXTERNAL_API_IDEMPOTENCY_DAYS = 7;
const EXTERNAL_API_MAX_MESSAGE_STATUS_IDS = 100;
const EXTERNAL_API_DEFAULT_SCOPES = Object.freeze([
  'whatsapp:template:send',
  'messages:read',
  'contacts:write'
]);
const LEGACY_WORKSPACE_ID = 'ws_default';
const WHATSAPP_TEMPLATE_CACHE_SECONDS = 5 * 60;
const WHATSAPP_TEMPLATE_CACHE_ORIGIN = 'https://template-cache.helixcer.internal';
const MANAGED_CONNECTORS = new Set(['whatsapp_cloud', 'telegram', 'instagram', 'facebook_messenger', 'google_reviews', 'amazon_in_seller']);
const CONTACT_ID_PLATFORMS = Object.freeze(['whatsapp', 'telegram', 'instagram', 'facebook', 'email', 'google', 'amazon_in_seller']);
const CONTACT_ID_PLATFORM_SET = new Set(CONTACT_ID_PLATFORMS);
// Only these providers expose an address that is portable between connected
// accounts. Instagram/Facebook profile ids are account/app scoped, so an
// identical value observed on another channel is not evidence of one person.
const PORTABLE_IDENTITY_PLATFORMS = new Set(['whatsapp', 'telegram']);
const TEMPLATE_BUTTON_TYPES = new Set(['quick_reply', 'url', 'phone_number', 'copy_code', 'catalog', 'mpm', 'flow', 'otp']);
const CONNECTOR_DEFINITIONS = {
  whatsapp_cloud: {
    label: 'WhatsApp Cloud API', webhookPath: 'whatsapp',
    configFields: ['wabaId', 'phoneNumberId', 'apiVersion', 'authMode', 'businessId', 'coexistence'],
    requiredConfig: ['wabaId', 'phoneNumberId'], requiredCredentials: ['accessToken', 'verifyToken', 'appSecret'],
    capabilities: ['text', 'attachments']
  },
  telegram: {
    label: 'Telegram Bot', webhookPath: 'telegram',
    configFields: [],
    requiredConfig: [], requiredCredentials: ['botToken', 'webhookSecret'],
    capabilities: ['text', 'attachments']
  },
  instagram: {
    label: 'Instagram Messaging', webhookPath: 'instagram',
    configFields: ['instagramAccountId', 'username', 'appId', 'apiVersion', 'authMode'],
    requiredConfig: ['instagramAccountId'], requiredCredentials: ['accessToken', 'verifyToken', 'appSecret'],
    capabilities: ['text', 'attachments']
  },
  facebook_messenger: {
    label: 'Facebook Messenger', webhookPath: 'facebook-messenger',
    configFields: ['pageId', 'pageName', 'appId', 'apiVersion', 'authMode'],
    requiredConfig: ['pageId'], requiredCredentials: ['accessToken', 'verifyToken', 'appSecret'],
    capabilities: ['text', 'attachments']
  },
  google_reviews: {
    label: 'Google Reviews', webhookPath: 'google-reviews',
    configFields: ['accountId', 'locationId', 'accountName', 'locationName'],
    requiredConfig: ['accountId', 'locationId'], requiredCredentials: ['accessToken', 'refreshToken'],
    capabilities: ['reviews', 'text']
  },
  amazon_in_seller: {
    label: 'Amazon India Seller', webhookPath: 'amazon-in-seller',
    configFields: [],
    requiredConfig: [], requiredCredentials: [],
    capabilities: ['text']
  }
};

export default {
  fetch(request, env, ctx) {
    return handleRequest(request, env, ctx);
  },
  async email(message, env, ctx) {
    await handleAmazonInSellerInboundEmail(message, env, ctx);
  },
  scheduled(_event, env, ctx) {
    ctx.waitUntil(Promise.all([
      wakeCampaignRunners(env),
      retryDueMessages(env, { nonCampaignOnly: true }),
      cleanupExpiredAuth(env),
      cleanupExpiredExternalRequests(env),
      syncDueGoogleReviewsChannels(env),
      suspendExpiredBillingGrace(env),
      renewDueAutoRenewals(env),
      expireAutomationSessions(env)
    ]));
  }
};

export class InboxHub {
  constructor(state, env) {
    this.state = state;
    this.env = env;
  }

  async alarm() {
    const campaignId = await this.state.storage.get('campaign-runner');
    if (!campaignId) return;
    // Pre-arm a recovery alarm before doing work; a terminated invocation cannot strand the job.
    await this.state.storage.setAlarm(Date.now() + 30000);
    const next = await runCampaignAlarm(this.env, campaignId);
    if (next) await this.state.storage.setAlarm(Math.max(Date.now() + 1000, next));
    else await this.state.storage.deleteAlarm();
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === 'POST' && url.pathname === '/campaign-wake') {
      const input = await request.json();
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(input.campaignId || '')) return json({ok:false},400);
      await this.state.storage.put('campaign-runner', input.campaignId);
      if (!await this.state.storage.getAlarm()) await this.state.storage.setAlarm(Date.now() + 100);
      return json({ok:true});
    }
    if (request.method === 'POST' && url.pathname === '/external-api-rate-limit') {
      if (!this.state.storage) return json({ ok: false, error: 'Rate limiter unavailable.' }, 503);
      const input = await request.json().catch(() => ({}));
      const keyHash = String(input.keyHash || '');
      if (!/^[a-f0-9]{64}$/.test(keyHash)) return json({ ok: false, error: 'Invalid rate-limit key.' }, 400);
      const windowSeconds = clampInt(this.env.EXTERNAL_API_RATE_LIMIT_WINDOW_SECONDS, 1, 3600, 60);
      const perKeyLimit = clampInt(this.env.EXTERNAL_API_RATE_LIMIT_PER_KEY, 1, 10000, 60);
      const workspaceLimit = clampInt(this.env.EXTERNAL_API_RATE_LIMIT_PER_WORKSPACE, perKeyLimit, 100000, 300);
      const now = Date.now();
      const windowMs = windowSeconds * 1000;
      const windowStart = Math.floor(now / windowMs) * windowMs;
      const result = await this.state.storage.transaction(async storage => {
        const stored = await storage.get('external-api-rate-window');
        const record = stored?.windowStart === windowStart ? stored : { windowStart, total: 0, keys: {} };
        const keyCount = Number(record.keys?.[keyHash] || 0);
        const retryAfter = Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000));
        if (record.total >= workspaceLimit || keyCount >= perKeyLimit) {
          return { allowed: false, retryAfter, remaining: 0, perKeyLimit };
        }
        record.total++;
        record.keys[keyHash] = keyCount + 1;
        await storage.put('external-api-rate-window', record);
        return { allowed: true, retryAfter, remaining: Math.max(0, perKeyLimit - keyCount - 1), perKeyLimit };
      });
      return new Response(null, {
        status: result.allowed ? 204 : 429,
        headers: {
          'Cache-Control': 'no-store',
          'X-RateLimit-Limit': String(result.perKeyLimit),
          'X-RateLimit-Remaining': String(result.remaining),
          ...(result.allowed ? {} : { 'Retry-After': String(result.retryAfter) })
        }
      });
    }
    if (request.method === 'POST' && url.pathname === '/oauth-rate-limit') {
      if (!this.state.storage) return json({ ok: false, error: 'Rate limiter unavailable.' }, 503);
      const clientHash = (await request.text()).trim();
      if (!/^[a-f0-9]{64}$/.test(clientHash)) return json({ ok: false, error: 'Invalid rate-limit key.' }, 400);
      const windowSeconds = clampInt(this.env.OAUTH_RATE_LIMIT_WINDOW_SECONDS, 60, 3600, 600);
      const perClientLimit = clampInt(this.env.OAUTH_RATE_LIMIT_PER_CLIENT, 1, 100, 10);
      const globalLimit = clampInt(this.env.OAUTH_RATE_LIMIT_GLOBAL, perClientLimit, 5000, 500);
      const now = Date.now();
      const windowMs = windowSeconds * 1000;
      const windowStart = Math.floor(now / windowMs) * windowMs;
      const result = await this.state.storage.transaction(async storage => {
        const stored = await storage.get('oauth-rate-window');
        const record = stored?.windowStart === windowStart
          ? stored
          : { windowStart, total: 0, clients: {} };
        const clientCount = Number(record.clients?.[clientHash] || 0);
        const retryAfter = Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000));
        if (record.total >= globalLimit || clientCount >= perClientLimit) return { allowed: false, retryAfter };
        record.total++;
        if (clientCount > 0 || Object.keys(record.clients).length < 512) record.clients[clientHash] = clientCount + 1;
        await storage.put('oauth-rate-window', record);
        return { allowed: true, retryAfter };
      });
      return new Response(null, {
        status: result.allowed ? 204 : 429,
        headers: {
          'Cache-Control': 'no-store',
          ...(result.allowed ? {} : { 'Retry-After': String(result.retryAfter) })
        }
      });
    }
    if (request.method === 'POST' && url.pathname === '/broadcast') {
      const body = await request.text();
      const sockets = this.state.getWebSockets();
      const authorized = await Promise.all(sockets.map((socket) => this.socketAuthorized(socket).catch(() => false)));
      sockets.forEach((socket, index) => {
        try {
          if (authorized[index]) socket.send(body);
          else socket.close(1008, 'Session expired or access changed');
        } catch { /* stale socket */ }
      });
      return new Response(null, { status: 204 });
    }
    if (request.method === 'POST' && url.pathname === '/disconnect') {
      const target = await request.json().catch(() => ({}));
      for (const socket of this.state.getWebSockets()) {
        const attachment = socket.deserializeAttachment?.() || {};
        if ((target.sessionId && attachment.sessionId === target.sessionId) ||
            (target.membershipId && attachment.membershipId === target.membershipId)) {
          try { socket.close(1008, 'Session ended or access changed'); } catch { /* stale socket */ }
        }
      }
      return new Response(null, { status: 204 });
    }
    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return json({ ok: false, error: 'WebSocket upgrade required.' }, 426);
    }
    const attachment = {
      sessionId: request.headers.get('X-Helixcer-Session-Id') || '',
      membershipId: request.headers.get('X-Helixcer-Membership-Id') || '',
      expiresAt: request.headers.get('X-Helixcer-Session-Expires-At') || ''
    };
    if (!attachment.sessionId || !attachment.membershipId || !attachment.expiresAt) {
      return json({ ok: false, error: 'A verified session is required.' }, 401);
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.serializeAttachment?.(attachment);
    this.state.acceptWebSocket(server);
    server.send(JSON.stringify({ type: 'connected', at: new Date().toISOString() }));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(socket, message) {
    if (!await this.socketAuthorized(socket)) {
      try { socket.close(1008, 'Session expired or access changed'); } catch { /* closed */ }
      return;
    }
    if (message === 'ping') socket.send('pong');
  }

  webSocketError(socket) {
    try { socket.close(1011, 'Realtime connection error'); } catch { /* closed */ }
  }

  async socketAuthorized(socket) {
    const attachment = socket.deserializeAttachment?.() || {};
    if (!attachment.sessionId || !attachment.membershipId || !attachment.expiresAt ||
        attachment.expiresAt <= new Date().toISOString()) return false;
    const active = await this.env.DB.prepare(`SELECT 1 FROM sessions s
      JOIN memberships m ON m.membership_id=?2 AND m.user_id=s.user_id AND m.workspace_id=s.workspace_id
      JOIN workspaces w ON w.workspace_id=s.workspace_id AND w.status='active'
      WHERE s.session_id=?1 AND s.revoked_at IS NULL AND s.expires_at>?3 AND m.status='active'`)
      .bind(attachment.sessionId, attachment.membershipId, new Date().toISOString()).first();
    return Boolean(active);
  }
}

export async function handleRequest(request, env, ctx = { waitUntil() {} }) {
  const url = new URL(request.url);
  const cors = corsHeaders(request.headers.get('Origin') || '', env.ALLOWED_ORIGINS || '');
  if (request.method === 'OPTIONS') {
    if (url.pathname.startsWith('/api/v1/')) {
      return json({ status: false, error: { code: 'server_to_server_only', message: 'This API does not accept browser CORS requests.' } }, 405);
    }
    if (!cors['Access-Control-Allow-Origin']) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: cors });
  }
  try {
    if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.startsWith('/downloads/')) {
      return await servePublicDownload(request, env, url.pathname.slice('/downloads/'.length));
    }
    if (request.method === 'GET' && url.pathname === '/health') {
      return withCors(json({ ok: true, service: 'helixcer-chat-api', version: API_VERSION }), cors);
    }
    if (request.method === 'GET' && url.pathname === '/auth/google/start') {
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return limited;
      return await startGoogleOAuth(request, env);
    }
    if (request.method === 'GET' && url.pathname === '/auth/google/callback') return await finishGoogleOAuthResponse(request, env);
    if (request.method === 'GET' && url.pathname === '/auth/google-business/callback') {
      return await finishGoogleBusinessOAuthResponse(request, env);
    }
    if (request.method === 'GET' && (url.pathname === '/auth/instagram/callback'
      || url.pathname === '/auth/meta/callback'
      || url.pathname === '/auth/messenger/callback')) {
      return await finishMetaChannelOAuthResponse(request, env);
    }
    if (request.method === 'GET' && url.pathname === '/auth/mobile/config') {
      return json(mobileAuthConfiguration(env));
    }
    if (request.method === 'POST' && url.pathname === '/auth/mobile/challenge') {
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return limited;
      return json(await createMobileAuthChallenge(env, await readJson(request)), 201);
    }
    if (request.method === 'POST' && url.pathname === '/auth/mobile/google') {
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return limited;
      return json(await createGoogleMobileSession(env, await readJson(request)));
    }
    if (request.method === 'POST' && url.pathname === '/auth/mobile/login') {
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return limited;
      return json(await createPasswordMobileSession(env, await readJson(request)));
    }
    if (request.method === 'POST' && (url.pathname === '/auth/logout' || url.pathname === '/api/logout')) {
      const logoutPrincipal = await authenticateRequest(request, env);
      if (logoutPrincipal?.authType === 'session' && !cors['Access-Control-Allow-Origin']) {
        return json({ ok: false, error: 'Origin not allowed.' }, 403);
      }
      if (!logoutPrincipal && !cors['Access-Control-Allow-Origin']) {
        return json({ ok: false, error: 'Origin not allowed.' }, 403);
      }
      const response = await logout(request, env);
      if (logoutPrincipal?.authType === 'session' || logoutPrincipal?.authType === 'mobile_session') {
        await disconnectRealtime(env, logoutPrincipal.workspace.workspaceId, { sessionId: logoutPrincipal.sessionId });
      }
      return withCors(response, cors);
    }
    if (request.method === 'GET' && url.pathname === '/auth/invite') {
      if (request.headers.get('Origin') && !cors['Access-Control-Allow-Origin']) {
        return json({ ok: false, error: 'Origin not allowed.' }, 403);
      }
      return withCors(json(await previewInvitation(env, url.searchParams.get('token') || url.searchParams.get('invite') || '')), cors);
    }
    if (request.method === 'POST' && url.pathname === '/auth/login') {
      if (!cors['Access-Control-Allow-Origin']) return json({ ok: false, error: 'Origin not allowed.' }, 403);
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      const result = await loginWithPassword(env, await readJson(request));
      if (result?.me?.workspace?.workspaceId) {
        result.me.signup = await workspaceSignupState(env, result.me.workspace.workspaceId);
      }
      return withCors(passwordSessionResponse(result), cors);
    }
    if (request.method === 'POST' && url.pathname === '/auth/forgot-password') {
      if (!cors['Access-Control-Allow-Origin']) return json({ ok: false, error: 'Origin not allowed.' }, 403);
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      return withCors(json(await requestPasswordReset(env, await readJson(request))), cors);
    }
    if (request.method === 'POST' && url.pathname === '/auth/reset-password') {
      if (!cors['Access-Control-Allow-Origin']) return json({ ok: false, error: 'Origin not allowed.' }, 403);
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      const result = await resetPasswordWithToken(env, await readJson(request));
      return withCors(passwordSessionResponse(result), cors);
    }
    if (request.method === 'POST' && url.pathname === '/auth/signup') {
      if (!cors['Access-Control-Allow-Origin']) return json({ ok: false, error: 'Origin not allowed.' }, 403);
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      return withCors(json(await startSignup(env, await readJson(request)), 201), cors);
    }
    if (request.method === 'POST' && url.pathname === '/auth/verify-email') {
      if (!cors['Access-Control-Allow-Origin']) return json({ ok: false, error: 'Origin not allowed.' }, 403);
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      return withCors(json(await verifySignup(env, await readJson(request))), cors);
    }
    if (request.method === 'GET' && url.pathname === '/auth/plans') {
      if (request.headers.get('Origin') && !cors['Access-Control-Allow-Origin']) {
        return json({ ok: false, error: 'Origin not allowed.' }, 403);
      }
      return withCors(json(await listPublicPlans(env)), cors);
    }
    if (request.method === 'POST' && url.pathname === '/auth/accept-invite') {
      if (!cors['Access-Control-Allow-Origin']) return json({ ok: false, error: 'Origin not allowed.' }, 403);
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      const result = await acceptInvitationWithPassword(env, await readJson(request));
      return withCors(passwordSessionResponse(result), cors);
    }
    if (url.pathname === '/webhooks/whatsapp-app') {
      return await handleWhatsAppAppWebhook(request, env, ctx);
    }
    const whatsappMatch = url.pathname.match(/^\/webhooks\/whatsapp\/([^/]+)$/);
    if (whatsappMatch) return await handleWhatsAppWebhook(request, env, decodeURIComponent(whatsappMatch[1]), ctx);
    const telegramMatch = url.pathname.match(/^\/webhooks\/telegram\/([^/]+)$/);
    if (telegramMatch && request.method === 'POST') return await handleTelegramWebhook(request, env, decodeURIComponent(telegramMatch[1]), ctx);
    if (url.pathname === metaInstagramAppWebhookPath()) {
      return await handleInstagramSharedAppWebhook(request, env, ctx);
    }
    const instagramAppMatch = url.pathname.match(/^\/webhooks\/instagram-app\/([^/]+)$/);
    if (instagramAppMatch) return await handleInstagramAppWebhook(request, env, decodeURIComponent(instagramAppMatch[1]), ctx);
    const instagramMatch = url.pathname.match(/^\/webhooks\/instagram\/([^/]+)$/);
    if (instagramMatch) return await handleInstagramWebhook(request, env, decodeURIComponent(instagramMatch[1]), ctx);
    if (url.pathname === metaMessengerAppWebhookPath()) {
      return await handleFacebookMessengerSharedAppWebhook(request, env, ctx);
    }
    const messengerAppMatch = url.pathname.match(/^\/webhooks\/facebook-messenger-app\/([^/]+)$/);
    if (messengerAppMatch) return await handleFacebookMessengerAppWebhook(request, env, decodeURIComponent(messengerAppMatch[1]), ctx);
    const messengerMatch = url.pathname.match(/^\/webhooks\/facebook-messenger\/([^/]+)$/);
    if (messengerMatch) return await handleFacebookMessengerWebhook(request, env, decodeURIComponent(messengerMatch[1]), ctx);
    const genericMatch = url.pathname.match(/^\/webhooks\/generic\/([^/]+)$/);
    if (genericMatch && request.method === 'POST') return await handleGenericWebhook(request, env, decodeURIComponent(genericMatch[1]), ctx);
    if (url.pathname === '/webhooks/google-reviews-pubsub' && request.method === 'POST') {
      return await handleGoogleReviewsPubSubWebhook(request, env, ctx);
    }
    if (url.pathname === '/webhooks/amazon-in-seller/inbound' && request.method === 'POST') {
      return await handleAmazonInSellerInboundHttp(request, env, ctx);
    }
    if (url.pathname === '/webhooks/razorpay/billing' && request.method === 'POST') {
      return json(await handleRazorpayBillingWebhook(env, request));
    }

    if (url.pathname.startsWith('/api/v1/')) return await handleExternalApi(request, env, ctx, url);

    if (!url.pathname.startsWith('/api/')) return withCors(json({ ok: false, error: 'Not found.' }, 404), cors);
    const mutation = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method);
    if (mutation && request.headers.get('Origin') && !cors['Access-Control-Allow-Origin']) {
      return json({ ok: false, error: 'Origin not allowed.' }, 403);
    }
    if (url.pathname === '/api/realtime' && request.headers.get('Origin') && !cors['Access-Control-Allow-Origin']) {
      return json({ ok: false, error: 'Origin not allowed.' }, 403);
    }
    const principal = await attachPrincipalPermissions(env, await authenticateRequest(request, env));
    if (!principal) return withCors(json({ ok: false, error: 'Unauthorized.' }, 401), cors);
    if (mutation && principal.authType === 'session' && !cors['Access-Control-Allow-Origin']) {
      return json({ ok: false, error: 'Origin not allowed.' }, 403);
    }
    const workspaceId = principal.workspace.workspaceId;
    if (!url.pathname.startsWith('/api/platform/')) {
      await enforceWorkspacePlan(env, workspaceId, request.method, url.pathname);
    }
    if (url.pathname.startsWith('/api/platform/')) {
      await assertPlatformAdmin(env, principal);
      if (request.method === 'GET' && url.pathname === '/api/platform/me') {
        return withCors(json(await platformProfile(env, principal)), cors);
      }
      if (request.method === 'GET' && url.pathname === '/api/platform/overview') {
        return withCors(json(await platformOverview(env)), cors);
      }
      if (url.pathname === '/api/platform/clients') {
        if (request.method === 'GET') return withCors(json(await listClientWorkspaces(env, url)), cors);
        if (request.method === 'POST') {
          return withCors(json(await createClientWorkspace(env, principal, request, await readJson(request)), 201), cors);
        }
      }
      const clientMatch = url.pathname.match(/^\/api\/platform\/clients\/([^/]+)$/);
      if (clientMatch) {
        const clientId = decodeURIComponent(clientMatch[1]);
        if (request.method === 'GET') return withCors(json(await getClientWorkspace(env, clientId)), cors);
        if (request.method === 'PATCH') {
          const result = await updateClientWorkspace(env, principal, clientId, await readJson(request));
          if (result.suspended) await disconnectRealtime(env, clientId, {});
          return withCors(json(result), cors);
        }
        if (request.method === 'DELETE') {
          const result = await deleteClientWorkspace(env, principal, clientId, await readJson(request));
          await disconnectRealtime(env, clientId, {});
          return withCors(json(result), cors);
        }
      }
      const memberMatch = url.pathname.match(/^\/api\/platform\/clients\/([^/]+)\/members\/([^/]+)$/);
      if (memberMatch) {
        const clientId = decodeURIComponent(memberMatch[1]);
        const membershipId = decodeURIComponent(memberMatch[2]);
        if (request.method === 'PATCH') {
          const result = await updateWorkspaceMember(env, principal, clientId, membershipId, await readJson(request));
          if (result.item?.status === 'disabled') await disconnectRealtime(env, clientId, { membershipId });
          return withCors(json(result), cors);
        }
        if (request.method === 'DELETE') {
          const result = await removeWorkspaceMember(env, principal, clientId, membershipId);
          await disconnectRealtime(env, clientId, { membershipId });
          return withCors(json(result), cors);
        }
      }
      const invitationsMatch = url.pathname.match(/^\/api\/platform\/clients\/([^/]+)\/invitations$/);
      if (invitationsMatch && request.method === 'POST') {
        const clientId = decodeURIComponent(invitationsMatch[1]);
        return withCors(json(await inviteWorkspaceMember(env, principal, request, clientId, await readJson(request)), 201), cors);
      }
      const invitationMatch = url.pathname.match(/^\/api\/platform\/clients\/([^/]+)\/invitations\/([^/]+)$/);
      if (invitationMatch && request.method === 'DELETE') {
        const clientId = decodeURIComponent(invitationMatch[1]);
        const invitationId = decodeURIComponent(invitationMatch[2]);
        return withCors(json(await cancelWorkspaceInvitation(env, principal, clientId, invitationId)), cors);
      }
      if (url.pathname === '/api/platform/admins') {
        if (request.method === 'GET') return withCors(json(await listPlatformAdmins(env, principal)), cors);
        if (request.method === 'POST') {
          return withCors(json(await addPlatformAdmin(env, principal, request, await readJson(request)), 201), cors);
        }
      }
      const adminMatch = url.pathname.match(/^\/api\/platform\/admins\/([^/]+)$/);
      if (adminMatch && request.method === 'DELETE') {
        return withCors(json(await removePlatformAdmin(env, principal, decodeURIComponent(adminMatch[1]))), cors);
      }
      if (url.pathname === '/api/platform/notifications') {
        if (request.method === 'GET') return withCors(json(await listPlatformNotifications(env)), cors);
        if (request.method === 'POST') {
          const payload = await readJson(request);
          return withCors(json(await createPlatformNotification(env, principal, payload, {
            send: Boolean(payload?.send),
            broadcast
          }), 201), cors);
        }
      }
      const notificationSendMatch = url.pathname.match(/^\/api\/platform\/notifications\/([^/]+)\/send$/);
      if (notificationSendMatch && request.method === 'POST') {
        const notificationId = decodeURIComponent(notificationSendMatch[1]);
        return withCors(json(await sendPlatformNotification(env, notificationId, { broadcast })), cors);
      }
      const notificationMatch = url.pathname.match(/^\/api\/platform\/notifications\/([^/]+)$/);
      if (notificationMatch && request.method === 'DELETE') {
        return withCors(json(await deletePlatformNotification(env, decodeURIComponent(notificationMatch[1]))), cors);
      }
      if (url.pathname === '/api/platform/plans') {
        if (request.method === 'GET') return withCors(json(await listPlans(env)), cors);
        if (request.method === 'POST') {
          return withCors(json(await createPlan(env, await readJson(request)), 201), cors);
        }
      }
      const planMoveMatch = url.pathname.match(/^\/api\/platform\/plans\/([^/]+)\/move$/);
      if (planMoveMatch && request.method === 'POST') {
        return withCors(json(await movePlan(env, decodeURIComponent(planMoveMatch[1]), await readJson(request))), cors);
      }
      const planMatch = url.pathname.match(/^\/api\/platform\/plans\/([^/]+)$/);
      if (planMatch && request.method === 'PATCH') {
        return withCors(json(await updatePlan(env, decodeURIComponent(planMatch[1]), await readJson(request))), cors);
      }
      const clientPlanMatch = url.pathname.match(/^\/api\/platform\/clients\/([^/]+)\/plan$/);
      if (clientPlanMatch && request.method === 'POST') {
        const planPayload = await readJson(request);
        return withCors(json(await assignWorkspacePlan(env, principal, decodeURIComponent(clientPlanMatch[1]), {
          ...planPayload,
          allowAutoRenew: true,
          autoRenew: planPayload?.autoRenew === true
        })), cors);
      }
      if (url.pathname === '/api/platform/billing-config') {
        if (request.method === 'GET') return withCors(json(await getBillingConfig(env)), cors);
        if (request.method === 'PUT') {
          return withCors(json(await updateBillingConfig(env, await readJson(request), principal)), cors);
        }
      }
      if (url.pathname === '/api/platform/razorpay-config') {
        if (request.method === 'GET') return withCors(json(await listRazorpayPlanMappings(env)), cors);
        if (request.method === 'PUT') {
          return withCors(json(await updateRazorpayPlanMappings(env, await readJson(request))), cors);
        }
      }
      if (url.pathname === '/api/platform/bills' && request.method === 'GET') {
        return withCors(json(await listPlatformInvoices(env, url)), cors);
      }
      const platformBillMatch = url.pathname.match(/^\/api\/platform\/bills\/([^/]+)$/);
      if (platformBillMatch && request.method === 'GET') {
        const download = ['1', 'true', 'yes'].includes(String(url.searchParams.get('download') || '').toLowerCase());
        const response = await platformInvoiceDocument(env, decodeURIComponent(platformBillMatch[1]), { download });
        return withCors(response, cors);
      }
      return withCors(json({ ok: false, error: 'API route not found.' }, 404), cors);
    }
    if (url.pathname === '/api/notifications' && request.method === 'GET') {
      return withCors(json(await listMyNotifications(env, principal, url)), cors);
    }
    if (url.pathname === '/api/notifications/read-all' && request.method === 'POST') {
      return withCors(json(await markAllMyNotificationsRead(env, principal)), cors);
    }
    const myNotificationMatch = url.pathname.match(/^\/api\/notifications\/([^/]+)\/read$/);
    if (myNotificationMatch && request.method === 'POST') {
      return withCors(json(await markMyNotificationRead(env, principal, decodeURIComponent(myNotificationMatch[1]))), cors);
    }
    if (url.pathname === '/api/me' && request.method === 'GET') {
      await syncWorkspaceSubscriptionWithRazorpay(env, workspaceId);
      const billing = await subscriptionBillingSummary(env, workspaceId);
      return withCors(json({
        ...principalView(principal),
        plan: applyBillingGraceToPlan(await clientPlanView(env, workspaceId), billing),
        signup: await workspaceSignupState(env, workspaceId)
      }), cors);
    }
    if (url.pathname === '/api/signup/billing' && request.method === 'GET') {
      requirePermission(principal, 'billing.view');
      return withCors(json(await signupBilling(env, workspaceId)), cors);
    }
    if (url.pathname === '/api/signup/invoices' && request.method === 'GET') {
      requirePermission(principal, 'billing.view');
      const paymentsFor = async (subscriptionId) => listSubscriptionPayments(env, subscriptionId);
      return withCors(json(await listWorkspaceInvoices(env, workspaceId, {
        sync: true,
        fetchPayments: paymentsFor
      })), cors);
    }
    const invoiceMatch = url.pathname.match(/^\/api\/signup\/invoices\/([^/]+)$/);
    if (invoiceMatch && request.method === 'GET') {
      requirePermission(principal, 'billing.view');
      const download = ['1', 'true', 'yes'].includes(String(url.searchParams.get('download') || '').toLowerCase());
      const response = await workspaceInvoiceDocument(env, workspaceId, decodeURIComponent(invoiceMatch[1]), { download });
      return withCors(response, cors);
    }
    if (url.pathname === '/api/signup/plan/quote' && request.method === 'POST') {
      requirePermission(principal, 'billing.manage');
      return withCors(json(await quoteWorkspaceSubscription(env, principal, await readJson(request))), cors);
    }
    if (url.pathname === '/api/signup/plan' && request.method === 'POST') {
      requirePermission(principal, 'billing.manage');
      return withCors(json(await chooseSignupPlan(env, principal, await readJson(request))), cors);
    }
    if (url.pathname === '/api/signup/razorpay/confirm' && request.method === 'POST') {
      requirePermission(principal, 'billing.manage');
      return withCors(json(await confirmWorkspaceSubscription(env, principal, await readJson(request))), cors);
    }
    if (url.pathname === '/api/signup/razorpay/cancel' && request.method === 'POST') {
      requirePermission(principal, 'billing.manage');
      return withCors(json(await cancelWorkspaceSubscription(env, principal)), cors);
    }
    if (url.pathname === '/api/me' && request.method === 'PATCH') {
      const updated = await updateUserProfile(env, principal, await readJson(request));
      return withCors(json({ ok: true, ...principalView(updated) }), cors);
    }
    if (url.pathname === '/api/me/inbox-filters' && request.method === 'PUT') {
      const updated = await updateInboxDefaultFilters(env, principal, await readJson(request));
      return withCors(json({ ok: true, ...principalView(updated) }), cors);
    }
    if (url.pathname === '/api/me/password' && request.method === 'POST') {
      return withCors(json(await changePassword(env, principal, await readJson(request))), cors);
    }
    if (url.pathname === '/api/push/config' && request.method === 'GET') {
      if (principal.authType !== 'session') return withCors(json({ ok: false, error: 'A verified browser session is required.' }, 403), cors);
      return withCors(json(pushConfiguration(env)), cors);
    }
    if (url.pathname === '/api/push/subscriptions' && request.method === 'POST') {
      const result = await savePushSubscription(env, principal, await readJson(request), request.headers.get('User-Agent') || '');
      return withCors(json(result, 201), cors);
    }
    if (url.pathname === '/api/push/subscriptions' && request.method === 'DELETE') {
      return withCors(json(await removePushSubscription(env, principal, await readJson(request))), cors);
    }
    if (url.pathname === '/api/push/mobile-config' && request.method === 'GET') {
      if (principal.authType !== 'mobile_session') {
        return withCors(json({ ok: false, error: 'A verified mobile session is required.' }, 403), cors);
      }
      return withCors(json(await mobilePushStatus(env, principal, url.searchParams.get('deviceId') || '')), cors);
    }
    if (url.pathname === '/api/push/mobile-devices' && request.method === 'POST') {
      return withCors(json(await saveMobilePushDevice(env, principal, await readJson(request)), 201), cors);
    }
    if (url.pathname === '/api/push/mobile-devices' && request.method === 'DELETE') {
      return withCors(json(await removeMobilePushDevice(env, principal, await readJson(request))), cors);
    }
    if (url.pathname === '/api/realtime' && request.method === 'GET') {
      if (principal.authType === 'session' && !cors['Access-Control-Allow-Origin']) {
        return json({ ok: false, error: 'Origin not allowed.' }, 403);
      }
      if (principal.authType !== 'session' && principal.authType !== 'mobile_session') {
        return json({ ok: false, error: 'A verified session is required for realtime.' }, 403);
      }
      const headers = new Headers({
        Upgrade: 'websocket',
        'X-Helixcer-Session-Id': principal.sessionId,
        'X-Helixcer-Membership-Id': principal.membership.membershipId,
        'X-Helixcer-Session-Expires-At': principal.sessionExpiresAt
      });
      return inboxHub(env, workspaceId).fetch('https://hub.internal/connect', { headers });
    }
    if (url.pathname === '/api/bootstrap' && request.method === 'GET') {
      const allowedChannels = restrictedChannelIds(principal);
      const assignedOnly = chatScope(principal, 'view') === 'assigned' ? principal : null;
      // First paint loads one page; inbox scroll and contacts pagination fetch more.
      const bootstrapUrl = withSearchParams(url, {
        limit: url.searchParams.get('limit') || String(BOOTSTRAP_CONVERSATION_LIMIT),
        contactLimit: url.searchParams.get('contactLimit') || String(BOOTSTRAP_CONTACT_LIMIT),
        page: url.searchParams.get('page') || '1'
      });
      const [channelsRaw, conversationPage, contactPage, tags, workspace] = await Promise.all([
        listChannels(env, workspaceId, hasAnyChannelPermission(principal)),
        chatScope(principal, 'view') === 'none'
          ? Promise.resolve({ items: [], nextCursor: '' })
          : listConversations(env, workspaceId, bootstrapUrl, {
            allowedChannelIds: allowedChannels,
            assignedOnly
          }),
        hasPermission(principal, 'contacts.view')
          ? listContacts(env, workspaceId, bootstrapUrl)
          : Promise.resolve({ items: [], total: 0, page: 1, pageSize: BOOTSTRAP_CONTACT_LIMIT, nextCursor: '' }),
        listWorkspaceTags(env, workspaceId),
        getWorkspaceProfile(env, workspaceId)
      ]);
      const channels = allowedChannels
        ? channelsRaw.filter(channel => allowedChannels.includes(channel.channelId))
        : channelsRaw;
      const plan = await clientPlanView(env, workspaceId);
      const signup = await workspaceSignupState(env, workspaceId);
      const blocked = plan?.blocked === true;
      return withCors(json({
        appName: env.APP_NAME || 'Helixcer Chat',
        channels: blocked ? [] : channels,
        conversations: blocked ? [] : conversationPage.items,
        conversationNextCursor: blocked ? '' : conversationPage.nextCursor,
        contacts: blocked ? [] : contactPage.items,
        contactTotal: blocked ? 0 : contactPage.total,
        contactPage: blocked ? 1 : contactPage.page,
        contactPageSize: contactPage.pageSize,
        contactNextCursor: blocked ? '' : contactPage.nextCursor,
        tags: blocked ? [] : tags,
        workspace,
        me: { ...principalView(principal), plan, signup },
        whatsappEmbeddedSignup: metaEmbeddedSignupPublicConfig(env),
        instagramLogin: instagramLoginPublicConfig(env),
        messengerLogin: messengerLoginPublicConfig(env),
        connectorTypes: [
          { value: 'whatsapp_cloud', label: 'WhatsApp Cloud API', capabilities: CONNECTOR_DEFINITIONS.whatsapp_cloud.capabilities },
          { value: 'telegram', label: 'Telegram Bot', capabilities: CONNECTOR_DEFINITIONS.telegram.capabilities },
          { value: 'instagram', label: 'Instagram Messaging', capabilities: CONNECTOR_DEFINITIONS.instagram.capabilities },
          { value: 'facebook_messenger', label: 'Facebook Messenger', capabilities: CONNECTOR_DEFINITIONS.facebook_messenger.capabilities },
          { value: 'google_reviews', label: 'Google Reviews', capabilities: CONNECTOR_DEFINITIONS.google_reviews.capabilities },
          { value: 'amazon_in_seller', label: 'Amazon India Seller', capabilities: CONNECTOR_DEFINITIONS.amazon_in_seller.capabilities }
        ]
      }), cors);
    }
    if (url.pathname === '/api/workspace' && request.method === 'GET') {
      return withCors(json({ item: await getWorkspaceProfile(env, workspaceId) }), cors);
    }
    if (url.pathname === '/api/workspace' && request.method === 'PATCH') {
      requirePermission(principal, 'workspace.edit');
      const item = await updateWorkspaceProfile(env, workspaceId, await readJson(request), principal);
      await broadcast(env, workspaceId, { type: 'workspace.updated', workspace: item });
      return withCors(json({ ok: true, item }), cors);
    }
    if (url.pathname === '/api/automation' && request.method === 'GET') {
      requireAnyPermission(principal, ['automation.manage', 'automation.custom']);
      return withCors(json({ item: await getAutomationSettings(env, workspaceId) }), cors);
    }
    if (url.pathname === '/api/automation/api-request' && request.method === 'POST') {
      requirePermission(principal, 'automation.custom');
      const result = await executeCustomAutomationApiRequest(await readJson(request));
      return withCors(json({ ok: true, ...result }), cors);
    }
    if (url.pathname === '/api/automation' && request.method === 'PATCH') {
      const automationPatch = await readJson(request);
      const touchesCustom = automationPatch?.customAutomations !== undefined;
      const touchesBuiltin = isPlainObject(automationPatch)
        && Object.keys(automationPatch).some((key) => key !== 'customAutomations');
      if (touchesCustom) requirePermission(principal, 'automation.custom');
      if (touchesBuiltin || !touchesCustom) requirePermission(principal, 'automation.manage');
      const item = await updateAutomationSettings(env, workspaceId, automationPatch, principal);
      await broadcast(env, workspaceId, { type: 'automation.updated', automation: item });
      return withCors(json({ ok: true, item }), cors);
    }
    if (url.pathname === '/api/channel-data/message-opt-in' && request.method === 'GET') {
      requirePermission(principal, 'channels.optin');
      return withCors(json({ item: await getMessageOptInSettings(env, workspaceId) }), cors);
    }
    if (url.pathname === '/api/channel-data/message-opt-in' && request.method === 'PUT') {
      requirePermission(principal, 'channels.optin');
      const item = await updateMessageOptInSettings(env, workspaceId, await readJson(request), principal);
      await broadcast(env, workspaceId, { type: 'message-opt-in.updated', messageOptIn: item });
      return withCors(json({ ok: true, item }), cors);
    }
    if (url.pathname === '/api/roles' && request.method === 'GET') {
      return withCors(json(await listWorkspaceRoles(env, principal)), cors);
    }
    if (url.pathname === '/api/roles' && request.method === 'POST') {
      const result = await createWorkspaceRole(env, principal, await readJson(request));
      await broadcast(env, workspaceId, { type: 'roles.updated' });
      return withCors(json(result, 201), cors);
    }
    const roleMatch = url.pathname.match(/^\/api\/roles\/([^/]+)$/);
    if (roleMatch && request.method === 'PATCH') {
      const result = await updateWorkspaceRole(env, principal, decodeURIComponent(roleMatch[1]), await readJson(request));
      await broadcast(env, workspaceId, { type: 'roles.updated' });
      for (const membershipId of result.membershipIds || []) {
        await disconnectRealtime(env, workspaceId, { membershipId });
      }
      return withCors(json(result), cors);
    }
    if (roleMatch && request.method === 'DELETE') {
      const result = await deleteWorkspaceRole(env, principal, decodeURIComponent(roleMatch[1]));
      await broadcast(env, workspaceId, { type: 'roles.updated' });
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/channels' && request.method === 'GET') {
      requireAnyPermission(principal, ['channels.manage', 'channels.templates', 'channels.payments', 'channels.optin', 'channels.import']);
      return withCors(json({ items: await listChannels(env, workspaceId, true) }), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-templates' && request.method === 'GET') {
      requirePermission(principal, 'channels.templates');
      return withCors(json(await listWorkspaceWhatsAppTemplates(env, workspaceId, {
        sync: url.searchParams.get('saved') !== '1'
      })), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-templates/sample-media' && request.method === 'POST') {
      requirePermission(principal, 'channels.templates');
      const result = await uploadWorkspaceWhatsAppTemplateSampleMedia(env, workspaceId, request, principal);
      return withCors(json(result, 201), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-templates' && request.method === 'POST') {
      requirePermission(principal, 'channels.templates');
      const result = await createWorkspaceWhatsAppTemplate(env, workspaceId, await readJson(request), principal);
      await audit(env, principal, 'create', 'whatsapp_template', result.item?.templateId || result.item?.name || '', {
        channelId: result.channelId, name: result.item?.name, language: result.item?.language?.code
      });
      return withCors(json(result, 201), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-templates' && request.method === 'PATCH') {
      requirePermission(principal, 'channels.templates');
      const result = await updateWorkspaceWhatsAppTemplate(env, workspaceId, await readJson(request), principal);
      try {
        await audit(env, principal, 'update', 'whatsapp_template', result.item?.templateId || result.item?.name || '', {
          channelId: result.channelId, name: result.item?.name, language: result.item?.language?.code
        });
      } catch (error) {
        console.error('whatsapp_template_update_audit_failed', { error: cleanError(error) });
      }
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-templates' && request.method === 'DELETE') {
      requirePermission(principal, 'channels.templates');
      const result = await deleteWorkspaceWhatsAppTemplate(env, workspaceId, await readJson(request), principal);
      try {
        await audit(env, principal, 'delete', 'whatsapp_template', result.templateId || result.name || '', {
          channelId: result.channelId, name: result.name, language: result.language
        });
      } catch (error) {
        console.error('whatsapp_template_delete_audit_failed', { error: cleanError(error) });
      }
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-template-mappings' && request.method === 'GET') {
      requireAnyPermission(principal, ['channels.templates', 'campaigns.manage', 'campaigns.view', 'chats.reply']);
      return withCors(json(await listWorkspaceWhatsAppTemplateMappings(env, workspaceId)), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-template-mappings' && request.method === 'PUT') {
      requirePermission(principal, 'channels.templates');
      const result = await upsertWorkspaceWhatsAppTemplateMappings(env, workspaceId, await readJson(request), principal);
      try {
        await audit(env, principal, 'update', 'whatsapp_template_mapping', `${result.item.templateName}:${result.item.templateLanguage}`, {
          channelId: result.item.channelId,
          mappingCount: result.item.mappings?.length || 0
        });
      } catch (error) {
        console.error('whatsapp_template_mapping_audit_failed', { error: cleanError(error) });
      }
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-payments' && request.method === 'GET') {
      requirePermission(principal, 'channels.payments');
      const channelId = cleanId(url.searchParams.get('channelId') || '', 'Channel ID');
      return withCors(json(await getWorkspaceWhatsAppPaymentSettings(env, workspaceId, channelId)), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-payments' && request.method === 'PUT') {
      requirePermission(principal, 'channels.payments');
      const result = await updateWorkspaceWhatsAppPaymentSettings(env, workspaceId, await readJson(request), principal);
      try {
        await audit(env, principal, 'update', 'whatsapp_payment_settings', result.channelId, {
          defaultConfigurationName: result.item.defaultConfigurationName,
          defaultProductId: result.item.defaultProductId,
          productCount: result.item.products.length
        });
      } catch (error) {
        console.error('whatsapp_payment_settings_audit_failed', { error: cleanError(error) });
      }
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-payments/configurations' && request.method === 'GET') {
      requirePermission(principal, 'channels.payments');
      const channelId = cleanId(url.searchParams.get('channelId') || '', 'Channel ID');
      return withCors(json(await listWorkspaceWhatsAppPaymentConfigurations(env, workspaceId, channelId)), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-oba/request' && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const result = await requestWorkspaceWhatsAppOba(env, workspaceId, await readJson(request), principal);
      try {
        await audit(env, principal, 'request', 'whatsapp_official_business_account', result.channelId, {});
      } catch (error) {
        console.error('whatsapp_oba_audit_failed', { error: cleanError(error) });
      }
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId: result.channelId });
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-business-profile' && request.method === 'GET') {
      requirePermission(principal, 'channels.manage');
      const channelId = cleanId(url.searchParams.get('channelId') || '', 'Channel ID');
      return withCors(json(await getWorkspaceWhatsAppBusinessProfile(env, workspaceId, channelId, principal)), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-business-profile' && request.method === 'PUT') {
      requirePermission(principal, 'channels.manage');
      const result = await updateWorkspaceWhatsAppBusinessProfile(env, workspaceId, await readJson(request), principal);
      try {
        await audit(env, principal, 'update', 'whatsapp_business_profile', result.channelId, {
          fields: result.updatedFields
        });
      } catch (error) {
        console.error('whatsapp_business_profile_audit_failed', { error: cleanError(error) });
      }
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/channel-data/whatsapp-business-profile/picture' && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const result = await uploadWorkspaceWhatsAppBusinessProfilePicture(env, workspaceId, request, principal);
      try {
        await audit(env, principal, 'update', 'whatsapp_business_profile_picture', result.channelId, {
          mimeType: result.mimeType,
          size: result.size
        });
      } catch (error) {
        console.error('whatsapp_business_profile_picture_audit_failed', { error: cleanError(error) });
      }
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/channel-data/import-chat' && request.method === 'POST') {
      requirePermission(principal, 'channels.import');
      const result = await importChatHistory(env, workspaceId, principal, await readImportJson(request));
      await broadcast(env, workspaceId, { type: 'bootstrap.changed' });
      return withCors(json(result, 201), cors);
    }
    if (url.pathname === '/api/campaigns/actions' && request.method === 'POST') {
      requirePermission(principal, 'campaigns.manage');
      const payload = await readJson(request);
      rejectUnknownKeys(payload, new Set(['campaignIds', 'action']), 'campaign action');
      const result = await applyCampaignActions(env, workspaceId, payload.campaignIds, payload.action, principal, assertPrincipalChannelAccess);
      for (const campaignId of result.affectedIds) {
        const detail = await getCampaignDetail(env, workspaceId, campaignId, principal);
        await broadcast(env, workspaceId, { type: 'campaign.updated', campaignId, campaign: detail.item });
      }
      if (payload.action === 'resume') for (const id of result.affectedIds) ctx.waitUntil(wakeCampaignRunner(env, id));
      await audit(env, principal, payload.action, 'campaign', result.affectedIds.join(','), { campaignIds: result.affectedIds });
      return withCors(json({ ok: true, ...result }), cors);
    }
    if (url.pathname === '/api/campaigns' && request.method === 'GET') {
      requirePermission(principal, 'campaigns.view');
      return withCors(json({ items: await listCampaigns(env, workspaceId, principal) }), cors);
    }
    if (url.pathname === '/api/campaigns' && request.method === 'POST') {
      requirePermission(principal, 'campaigns.manage');
      const result = await createCampaign(env, workspaceId, await readCampaignJson(request), principal);
      await broadcast(env, workspaceId, { type: 'campaign.updated', campaignId: result.campaignId, campaign: result.item });
      if (!result.uploading && !result.scheduled) ctx.waitUntil(wakeCampaignRunner(env, result.campaignId));
      return withCors(json(result, 202), cors);
    }
    const campaignRecipientsMatch = url.pathname.match(/^\/api\/campaigns\/([^/]+)\/recipients$/);
    if (campaignRecipientsMatch && request.method === 'POST') {
      requirePermission(principal,'campaigns.manage');
      const id = cleanId(decodeURIComponent(campaignRecipientsMatch[1]),'Campaign ID');
      const result = await appendCampaignRecipients(env,workspaceId,id,await readCampaignJson(request),principal);
      if (!result.uploading && !result.scheduled) ctx.waitUntil(wakeCampaignRunner(env,id));
      return withCors(json(result),cors);
    }
    const campaignMediaMatch = url.pathname.match(/^\/api\/campaigns\/template-media$/);
    if (campaignMediaMatch && request.method === 'POST') {
      requirePermission(principal, 'campaigns.manage');
      return withCors(json(await uploadCampaignTemplateMedia(env, workspaceId, request, principal), 201), cors);
    }
    const campaignMatch = url.pathname.match(/^\/api\/campaigns\/([^/]+)$/);
    if (campaignMatch && request.method === 'GET') {
      requirePermission(principal, 'campaigns.view');
      const campaignId = decodeURIComponent(campaignMatch[1]);
      return withCors(json(await getCampaignDetail(env, workspaceId, campaignId, principal)), cors);
    }
    if (url.pathname === '/api/channels/oauth/google-reviews/start' && request.method === 'GET') {
      requirePermission(principal, 'channels.manage');
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      return await startGoogleBusinessChannelOAuth(request, env, principal);
    }
    if (url.pathname === '/api/channels/oauth/instagram/config' && request.method === 'GET') {
      requirePermission(principal, 'channels.manage');
      return withCors(json(instagramLoginPublicConfig(env)), cors);
    }
    if (url.pathname === '/api/channels/oauth/instagram/start' && request.method === 'GET') {
      requirePermission(principal, 'channels.manage');
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      return await startInstagramLoginChannelOAuth(request, env, principal);
    }
    if (url.pathname === '/api/channels/oauth/messenger/config' && request.method === 'GET') {
      requirePermission(principal, 'channels.manage');
      return withCors(json(messengerLoginPublicConfig(env)), cors);
    }
    if (url.pathname === '/api/channels/oauth/messenger/start' && request.method === 'GET') {
      requirePermission(principal, 'channels.manage');
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      return await startMessengerLoginChannelOAuth(request, env, principal);
    }
    if (url.pathname === '/api/channels/oauth/google-reviews/pending' && request.method === 'GET') {
      requirePermission(principal, 'channels.manage');
      return withCors(json(await getGoogleBusinessPending(env, principal, url.searchParams.get('token') || '')), cors);
    }
    if (url.pathname === '/api/channels/oauth/google-reviews/confirm' && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const result = await confirmGoogleBusinessChannel(env, principal, await readJson(request));
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId: result.channelId });
      ctx.waitUntil(bootstrapGoogleReviewsChannel(env, workspaceId, result.channelId).catch(() => {}));
      return withCors(json(result, result.created ? 201 : 200), cors);
    }
    if (url.pathname === '/api/channels/meta/embedded-signup/config' && request.method === 'GET') {
      requirePermission(principal, 'channels.manage');
      return withCors(json(metaEmbeddedSignupPublicConfig(env)), cors);
    }
    if (url.pathname === '/api/channels/oauth/whatsapp-embedded/complete' && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const limited = await enforceOAuthRateLimit(request, env);
      if (limited) return withCors(limited, cors);
      const result = await completeWhatsAppEmbeddedSignup(env, principal, await readJson(request), request);
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId: result.channelId });
      return withCors(json(result, result.created ? 201 : 200), cors);
    }
    if (url.pathname === '/api/channels' && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const result = await saveChannel(env, workspaceId, await readJson(request), principal, '');
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId: result.channelId });
      return withCors(json(result, 201), cors);
    }
    const channelMatch = url.pathname.match(/^\/api\/channels\/([^/]+)$/);
    if (channelMatch && request.method === 'PATCH') {
      requirePermission(principal, 'channels.manage');
      const channelId = decodeURIComponent(channelMatch[1]);
      const result = await saveChannel(env, workspaceId, await readJson(request), principal, channelId);
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId });
      return withCors(json(result), cors);
    }
    if (channelMatch && request.method === 'DELETE') {
      requirePermission(principal, 'channels.manage');
      const channelId = decodeURIComponent(channelMatch[1]);
      const result = await deleteChannel(env, workspaceId, channelId, principal);
      await broadcast(env, workspaceId, { type: 'channel.deleted', channelId });
      return withCors(json(result), cors);
    }
    const channelVerifyMatch = url.pathname.match(/^\/api\/channels\/([^/]+)\/verify$/);
    if (channelVerifyMatch && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const channelId = decodeURIComponent(channelVerifyMatch[1]);
      const result = await verifyChannel(env, workspaceId, channelId, request);
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId });
      return withCors(json(result), cors);
    }
    const channelRegisterWebhookMatch = url.pathname.match(/^\/api\/channels\/([^/]+)\/register-webhook$/);
    if (channelRegisterWebhookMatch && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const channelId = decodeURIComponent(channelRegisterWebhookMatch[1]);
      const result = await registerWhatsAppEmbeddedWebhook(env, workspaceId, channelId, request);
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId });
      return withCors(json(result), cors);
    }
    const channelSyncHistoryMatch = url.pathname.match(/^\/api\/channels\/([^/]+)\/sync-coexistence-history$/);
    if (channelSyncHistoryMatch && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const channelId = decodeURIComponent(channelSyncHistoryMatch[1]);
      const result = await startWhatsAppCoexistenceHistorySync(env, workspaceId, channelId);
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId });
      return withCors(json(result), cors);
    }
    const channelCancelSyncMatch = url.pathname.match(/^\/api\/channels\/([^/]+)\/cancel-coexistence-sync$/);
    if (channelCancelSyncMatch && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const channelId = decodeURIComponent(channelCancelSyncMatch[1]);
      const result = await cancelWhatsAppCoexistenceHistorySync(env, workspaceId, channelId);
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId });
      return withCors(json(result), cors);
    }
    const channelSyncReviewsMatch = url.pathname.match(/^\/api\/channels\/([^/]+)\/sync-reviews$/);
    if (channelSyncReviewsMatch && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const channelId = decodeURIComponent(channelSyncReviewsMatch[1]);
      const result = await syncGoogleReviewsChannel(env, workspaceId, channelId, { mode: 'manual' });
      await broadcast(env, workspaceId, { type: 'channel.updated', channelId });
      return withCors(json(result), cors);
    }
    const channelVerifyTokenMatch = url.pathname.match(/^\/api\/channels\/([^/]+)\/verify-token$/);
    if (channelVerifyTokenMatch && request.method === 'GET') {
      requirePermission(principal, 'channels.manage');
      const channelId = decodeURIComponent(channelVerifyTokenMatch[1]);
      return withCors(json(await getChannelVerifyToken(env, workspaceId, channelId, principal)), cors);
    }
    if (url.pathname === '/api/conversations' && request.method === 'GET') {
      if (chatScope(principal, 'view') === 'none') {
        throw httpError(403, 'You do not have permission to access chats.');
      }
      const page = await listConversations(env, workspaceId, url, {
        allowedChannelIds: restrictedChannelIds(principal),
        assignedOnly: chatScope(principal, 'view') === 'assigned' ? principal : null
      });
      return withCors(json({ items: page.items, nextCursor: page.nextCursor }), cors);
    }
    if (url.pathname === '/api/conversations' && request.method === 'POST') {
      const result = await openIdentityConversation(env, workspaceId, await readJson(request), principal);
      await broadcast(env, workspaceId, { type: 'conversation.created', conversationId: result.conversationId });
      return withCors(json(result, 201), cors);
    }
    if (url.pathname === '/api/search/messages' && request.method === 'GET') {
      return withCors(json({
        items: await searchMessages(env, workspaceId, url, {
          allowedChannelIds: restrictedChannelIds(principal)
        })
      }), cors);
    }
    const conversationMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)$/);
    if (conversationMatch && request.method === 'PATCH') {
      const id = decodeURIComponent(conversationMatch[1]);
      await assertConversationChannelAccess(env, workspaceId, id, principal);
      const existing = await getConversation(env, workspaceId, id);
      assertChatAccess(principal, existing, 'view');
      const payload = await readJson(request);
      if (payload.assignedTo !== undefined && !hasPermission(principal, 'chats.assign')) {
        throw httpError(403, 'You do not have permission to assign conversations.');
      }
      const result = await updateConversation(env, workspaceId, id, payload, principal);
      const item = result.item || result;
      await broadcast(env, workspaceId, { type: 'conversation.updated', conversationId: id, conversation: item });
      if (result.statusEvent) {
        await broadcast(env, workspaceId, {
          type: 'message.created',
          conversationId: id,
          messageId: result.statusEvent.messageId,
          message: result.statusEvent
        });
      }
      if (result.assignmentEvent) {
        await broadcast(env, workspaceId, {
          type: 'message.created',
          conversationId: id,
          messageId: result.assignmentEvent.messageId,
          message: result.assignmentEvent,
          assignmentSilent: !result.assignmentNotify
        });
      }
      if (result.assignmentChanged) {
        await broadcast(env, workspaceId, {
          type: 'conversation.assigned',
          conversationId: id,
          conversation: item,
          assignedTo: item.assignedTo || '',
          assignmentSilent: !result.assignmentNotify
        });
      }
      if (result.assignmentNotify) {
        scheduleAssignmentPush(ctx, env, workspaceId, item, result.assignmentNotify);
      }
      if (payload.markRead && Number(item.unreadCount || 0) === 0) {
        scheduleConversationReadPush(ctx, env, workspaceId, item);
      }
      return withCors(json({
        ok: true,
        item,
        ...(result.statusEvent ? { statusEvent: result.statusEvent } : {})
      }), cors);
    }
    if (conversationMatch && request.method === 'DELETE') {
      requirePermission(principal, 'chats.delete');
      const id = decodeURIComponent(conversationMatch[1]);
      const result = await deleteConversation(env, workspaceId, id, principal);
      await broadcast(env, workspaceId, { type: 'conversation.deleted', conversationId: id });
      return withCors(json(result), cors);
    }
    const messagesMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/messages$/);
    if (messagesMatch && request.method === 'GET') {
      const id = decodeURIComponent(messagesMatch[1]);
      await assertConversationChannelAccess(env, workspaceId, id, principal);
      const existing = await getConversation(env, workspaceId, id);
      assertChatAccess(principal, existing, 'view');
      const [listed, replyWindow] = await Promise.all([
        listMessages(env, workspaceId, id, url),
        getConversationReplyWindow(env, workspaceId, id)
      ]);
      // Meta payment lookups must not block chat open — run after the response.
      if (typeof ctx?.waitUntil === 'function' && listed.paymentLookupRows?.length) {
        ctx.waitUntil(
          reconcileWhatsAppPaymentLookups(env, workspaceId, listed.paymentLookupRows).catch(() => {})
        );
      }
      return withCors(json({ items: listed.items, ...replyWindow }), cors);
    }
    if (messagesMatch && request.method === 'POST') {
      const id = decodeURIComponent(messagesMatch[1]);
      const existing = await getConversation(env, workspaceId, id);
      assertChatAccess(principal, existing, 'reply');
      const result = await createOutboundMessage(env, workspaceId, id, await readJson(request), principal);
      await broadcast(env, workspaceId, {
        type: 'message.created', conversationId: id, messageId: result.message.messageId, message: result.message
      });
      await broadcastAssignmentSideEffects(env, workspaceId, id, result.assignment);
      ctx.waitUntil(sendOrQueue(env, result.message.messageId));
      return withCors(json(outboundSendResponse(result), 202), cors);
    }
    const noteMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/notes$/);
    if (noteMatch && request.method === 'POST') {
      const id = decodeURIComponent(noteMatch[1]);
      const existing = await getConversation(env, workspaceId, id);
      assertChatAccess(principal, existing, 'reply');
      const result = await createConversationNote(env, workspaceId, id, await readJson(request), principal);
      await broadcast(env, workspaceId, {
        type: 'message.created', conversationId: id, messageId: result.message.messageId, message: result.message
      });
      return withCors(json(result, 201), cors);
    }
    const messageAttachmentMatch = url.pathname.match(/^\/api\/messages\/([^/]+)\/attachment$/);
    if (messageAttachmentMatch && request.method === 'GET') {
      const messageId = decodeURIComponent(messageAttachmentMatch[1]);
      return withCors(await streamMessageAttachment(env, workspaceId, messageId, request, url, principal), cors);
    }
    const conversationTemplatesMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/templates$/);
    if (conversationTemplatesMatch && request.method === 'GET') {
      const id = decodeURIComponent(conversationTemplatesMatch[1]);
      await assertConversationChannelAccess(env, workspaceId, id, principal);
      return withCors(json({ items: await listConversationTemplates(env, workspaceId, id, {
        forceRefresh: url.searchParams.get('refresh') === '1',
        channelId: url.searchParams.get('channelId') || '',
        identityId: url.searchParams.get('identityId') || ''
      }) }), cors);
    }
    const templateMessageMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/template$/);
    if (templateMessageMatch && request.method === 'POST') {
      const id = decodeURIComponent(templateMessageMatch[1]);
      const existing = await getConversation(env, workspaceId, id);
      assertChatAccess(principal, existing, 'reply');
      const result = await createConversationTemplateMessage(env, workspaceId, id, await readJson(request), principal);
      await broadcast(env, workspaceId, {
        type: 'message.created', conversationId: id, messageId: result.message.messageId, message: result.message
      });
      await broadcastAssignmentSideEffects(env, workspaceId, id, result.assignment);
      ctx.waitUntil(sendOrQueue(env, result.message.messageId));
      return withCors(json(outboundSendResponse(result), 202), cors);
    }
    const paymentConfigsMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/payment-configurations$/);
    if (paymentConfigsMatch && request.method === 'GET') {
      const id = decodeURIComponent(paymentConfigsMatch[1]);
      await assertConversationChannelAccess(env, workspaceId, id, principal);
      return withCors(json(await listConversationPaymentConfigurations(env, workspaceId, id, {
        channelId: url.searchParams.get('channelId') || '',
        identityId: url.searchParams.get('identityId') || ''
      })), cors);
    }
    const paymentRequestMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/payment-request$/);
    if (paymentRequestMatch && request.method === 'POST') {
      const id = decodeURIComponent(paymentRequestMatch[1]);
      const existing = await getConversation(env, workspaceId, id);
      assertChatAccess(principal, existing, 'reply');
      const result = await createConversationPaymentRequest(env, workspaceId, id, await readJson(request), principal);
      await broadcast(env, workspaceId, {
        type: 'message.created', conversationId: id, messageId: result.message.messageId, message: result.message
      });
      await broadcastAssignmentSideEffects(env, workspaceId, id, result.assignment);
      ctx.waitUntil(sendOrQueue(env, result.message.messageId));
      return withCors(json(outboundSendResponse(result), 202), cors);
    }
    const templateMediaMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/template-media$/);
    if (templateMediaMatch && request.method === 'POST') {
      const id = decodeURIComponent(templateMediaMatch[1]);
      await assertConversationChannelAccess(env, workspaceId, id, principal);
      return withCors(json(await uploadConversationTemplateMedia(env, workspaceId, id, request), 201), cors);
    }
    const attachmentMessageMatch = url.pathname.match(/^\/api\/conversations\/([^/]+)\/attachments$/);
    if (attachmentMessageMatch && request.method === 'POST') {
      const id = decodeURIComponent(attachmentMessageMatch[1]);
      const existing = await getConversation(env, workspaceId, id);
      assertChatAccess(principal, existing, 'reply');
      const result = await createConversationAttachmentMessage(env, workspaceId, id, request, principal);
      await broadcast(env, workspaceId, {
        type: 'message.created', conversationId: id, messageId: result.message.messageId, message: result.message
      });
      await broadcastAssignmentSideEffects(env, workspaceId, id, result.assignment);
      if (result.message.status === 'pending') ctx.waitUntil(sendOrQueue(env, result.message.messageId));
      return withCors(json(outboundSendResponse(result), 202), cors);
    }
    if (['/api/contacts/export', '/api/contacts/export.csv'].includes(url.pathname) && request.method === 'GET') {
      requirePermission(principal, 'contacts.view');
      return withCors(await exportContactsCsv(env, workspaceId), cors);
    }
    if (url.pathname === '/api/contacts/merge' && request.method === 'POST') {
      requirePermission(principal, 'contacts.edit');
      const result = await mergeContacts(env, workspaceId, await readJson(request), principal);
      for (const contactId of result.mergedContactIds) {
        await broadcast(env, workspaceId, {
          type: 'contact.deleted',
          contactId,
          conversationIds: result.removedConversationIdsByContact[contactId] || []
        });
      }
      await broadcast(env, workspaceId, {
        type: 'contact.updated',
        contactId: result.contactId,
        conversationId: result.conversationId || undefined
      });
      if (result.conversationId) {
        await broadcast(env, workspaceId, {
          type: 'conversation.updated',
          conversationId: result.conversationId,
          conversation: result.conversation || undefined
        });
      }
      for (const conversationId of result.removedConversationIds) {
        await broadcast(env, workspaceId, { type: 'conversation.deleted', conversationId });
      }
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/contacts' && request.method === 'POST') {
      requirePermission(principal, 'contacts.create');
      const result = await createContact(env, workspaceId, await readJson(request), principal);
      if (result.conversationId) {
        await broadcast(env, workspaceId, { type: 'conversation.created', conversationId: result.conversationId });
      } else {
        await broadcast(env, workspaceId, { type: 'contact.created', contactId: result.contactId });
      }
      return withCors(json(result, 201), cors);
    }
    if (url.pathname === '/api/contacts' && request.method === 'GET') {
      requirePermission(principal, 'contacts.view');
      const page = await listContacts(env, workspaceId, url);
      return withCors(json({
        items: page.items,
        nextCursor: page.nextCursor,
        total: page.total,
        page: page.page,
        pageSize: page.pageSize
      }), cors);
    }
    if (url.pathname === '/api/tags' && request.method === 'GET') {
      return withCors(json({ items: await listWorkspaceTags(env, workspaceId) }), cors);
    }
    const contactIdentityCollectionMatch = url.pathname.match(/^\/api\/contacts\/([^/]+)\/identities$/);
    if (contactIdentityCollectionMatch && request.method === 'POST') {
      requirePermission(principal, 'contacts.edit');
      const contactId = decodeURIComponent(contactIdentityCollectionMatch[1]);
      const result = await createContactIdentity(env, workspaceId, contactId, await readJson(request), principal);
      await broadcast(env, workspaceId, { type: 'contact.updated', contactId });
      return withCors(json(result, 201), cors);
    }
    const contactIdentityMatch = url.pathname.match(/^\/api\/contacts\/([^/]+)\/identities\/([^/]+)$/);
    if (contactIdentityMatch && request.method === 'PATCH') {
      requirePermission(principal, 'contacts.edit');
      const contactId = decodeURIComponent(contactIdentityMatch[1]);
      const identityId = decodeURIComponent(contactIdentityMatch[2]);
      const result = await updateContactIdentity(env, workspaceId, contactId, identityId, await readJson(request), principal);
      await broadcast(env, workspaceId, { type: 'contact.updated', contactId });
      return withCors(json(result), cors);
    }
    if (contactIdentityMatch && request.method === 'DELETE') {
      requirePermission(principal, 'contacts.edit');
      const contactId = decodeURIComponent(contactIdentityMatch[1]);
      const identityId = decodeURIComponent(contactIdentityMatch[2]);
      const result = await deleteContactIdentity(env, workspaceId, contactId, identityId, principal);
      await broadcast(env, workspaceId, { type: 'contact.updated', contactId });
      return withCors(json(result), cors);
    }
    const contactMatch = url.pathname.match(/^\/api\/contacts\/([^/]+)$/);
    if (contactMatch && request.method === 'GET') {
      requirePermission(principal, 'contacts.view');
      const id = decodeURIComponent(contactMatch[1]);
      return withCors(json({ item: await getContactDetail(env, workspaceId, id) }), cors);
    }
    if (contactMatch && request.method === 'PATCH') {
      requirePermission(principal, 'contacts.edit');
      const id = decodeURIComponent(contactMatch[1]);
      const item = await updateContact(env, workspaceId, id, await readJson(request), principal);
      await broadcast(env, workspaceId, { type: 'contact.updated', contactId: id });
      return withCors(json({ ok: true, item }), cors);
    }
    if (contactMatch && request.method === 'DELETE') {
      requirePermission(principal, 'contacts.delete');
      const id = decodeURIComponent(contactMatch[1]);
      const result = await deleteContact(env, workspaceId, id, principal);
      await broadcast(env, workspaceId, { type: 'contact.deleted', contactId: id, conversationIds: result.conversationIds });
      return withCors(json(result), cors);
    }
    if (url.pathname === '/api/demo/seed' && request.method === 'POST') {
      requirePermission(principal, 'channels.manage');
      const result = await seedDemo(env, workspaceId, principal);
      await broadcast(env, workspaceId, { type: 'bootstrap.changed' });
      return withCors(json(result, 201), cors);
    }
    if (url.pathname === '/api/developer/api-keys' && request.method === 'GET') {
      requirePermission(principal, 'developer.manage');
      return withCors(json({ items: await listApiKeys(env, workspaceId) }), cors);
    }
    if (url.pathname === '/api/developer/api-keys' && request.method === 'POST') {
      requirePermission(principal, 'developer.manage');
      return withCors(json(await createApiKey(env, workspaceId, principal, await readJson(request)), 201), cors);
    }
    const apiKeyMatch = url.pathname.match(/^\/api\/developer\/api-keys\/([^/]+)$/);
    if (apiKeyMatch && request.method === 'DELETE') {
      requirePermission(principal, 'developer.manage');
      return withCors(json(await deleteApiKey(env, workspaceId, principal, decodeURIComponent(apiKeyMatch[1]))), cors);
    }
    if (url.pathname === '/api/team' && request.method === 'GET') {
      return withCors(json(await listTeam(env, principal)), cors);
    }
    if (url.pathname === '/api/team/invitations' && request.method === 'POST') {
      const result = await createInvitation(request, env, principal, await readJson(request));
      await broadcast(env, workspaceId, { type: 'team.updated' });
      return withCors(json(result, 201), cors);
    }
    const memberMatch = url.pathname.match(/^\/api\/team\/members\/([^/]+)$/);
    if (memberMatch && request.method === 'PATCH') {
      const result = await updateMembership(env, principal, decodeURIComponent(memberMatch[1]), await readJson(request));
      await broadcast(env, workspaceId, { type: 'team.updated' });
      await disconnectRealtime(env, workspaceId, { membershipId: decodeURIComponent(memberMatch[1]) });
      return withCors(json(result), cors);
    }
    if (memberMatch && request.method === 'DELETE') {
      requirePermission(principal, 'team.manage');
      const membershipId = decodeURIComponent(memberMatch[1]);
      const result = await deleteTeamMember(env, workspaceId, membershipId, principal);
      await broadcast(env, workspaceId, { type: 'team.updated' });
      await disconnectRealtime(env, workspaceId, { membershipId });
      return withCors(json(result), cors);
    }
    const invitationMatch = url.pathname.match(/^\/api\/team\/invitations\/([^/]+)$/);
    if (invitationMatch && request.method === 'PATCH') {
      const result = await updateInvitation(env, principal, decodeURIComponent(invitationMatch[1]), await readJson(request));
      await broadcast(env, workspaceId, { type: 'team.updated' });
      return withCors(json(result), cors);
    }
    return withCors(json({ ok: false, error: 'API route not found.' }, 404), cors);
  } catch (error) {
    const status = Number(error.status) || 500;
    if (status >= 500) console.error('request_failed', { path: url.pathname, status, message: error.message });
    // Keep intentional 502/504 provider messages visible; only hide unexpected 500s.
    const message = status === 500
      ? 'The service could not complete the request.'
      : (error.message || 'The service could not complete the request.');
    return withCors(json({
      ok: false,
      error: message,
      ...(error.code ? { code: String(error.code).slice(0, 80) } : {}),
      ...(error.billing ? { billing: error.billing } : {}),
      ...(error.replyWindowExpiresAt ? { replyWindowExpiresAt: error.replyWindowExpiresAt } : {})
    }, status), cors);
  }
}

async function listApiKeys(env, workspaceId) {
  const result = await env.DB.prepare(`SELECT api_key_id,name,key_prefix,scopes_json,status,
      expires_at,last_used_at,created_at,updated_at,revoked_at
    FROM api_keys WHERE workspace_id=?1 ORDER BY created_at DESC`).bind(workspaceId).all();
  return (result.results || []).map(publicApiKeyView);
}

async function createApiKey(env, workspaceId, principal, payload) {
  const name = cleanRequired(payload?.name, 'API key name', 120);
  let expiresAt = null;
  if (payload?.expiresAt) {
    const expires = new Date(String(payload.expiresAt));
    if (Number.isNaN(expires.valueOf()) || expires <= new Date()) throw httpError(400, 'API key expiry must be a future date.');
    expiresAt = expires.toISOString();
  }
  const apiKeyId = crypto.randomUUID();
  const publicId = base64UrlEncode(crypto.getRandomValues(new Uint8Array(9)));
  const secret = base64UrlEncode(crypto.getRandomValues(new Uint8Array(32)));
  const keyPrefix = `hxc_live_${publicId}`;
  const apiKey = `${keyPrefix}.${secret}`;
  const now = new Date().toISOString();
  await env.DB.prepare(`INSERT INTO api_keys
      (api_key_id,workspace_id,name,key_prefix,secret_hash,scopes_json,allowed_channel_ids_json,status,
       expires_at,created_by_user_id,created_at,updated_at)
    VALUES (?1,?2,?3,?4,?5,?6,?7,'active',?8,?9,?10,?10)`)
    .bind(apiKeyId, workspaceId, name, keyPrefix, await hashText(apiKey),
      JSON.stringify([...EXTERNAL_API_DEFAULT_SCOPES]), '[]',
      expiresAt, principal.user.userId || '', now).run();
  await audit(env, principal, 'create', 'api_key', apiKeyId, { keyPrefix });
  return {
    ok: true,
    apiKey,
    item: publicApiKeyView({
      api_key_id: apiKeyId, name, key_prefix: keyPrefix,
      scopes_json: JSON.stringify([...EXTERNAL_API_DEFAULT_SCOPES]),
      status: 'active', expires_at: expiresAt,
      last_used_at: null, created_at: now, updated_at: now, revoked_at: null
    })
  };
}

async function deleteApiKey(env, workspaceId, principal, apiKeyId) {
  const id = cleanId(apiKeyId, 'API key ID');
  const existing = await env.DB.prepare(`SELECT name,key_prefix,status FROM api_keys
    WHERE api_key_id=?1 AND workspace_id=?2`).bind(id, workspaceId).first();
  if (!existing) throw httpError(404, 'API key not found.');
  const result = await env.DB.prepare('DELETE FROM api_keys WHERE api_key_id=?1 AND workspace_id=?2')
    .bind(id, workspaceId).run();
  if (!result.meta?.changes) throw httpError(404, 'API key not found.');
  await audit(env, principal, 'delete', 'api_key', id, {
    name: existing.name, keyPrefix: existing.key_prefix, previousStatus: existing.status
  });
  return { ok: true, apiKeyId: id, deleted: true };
}

function publicApiKeyView(row) {
  return {
    apiKeyId: row.api_key_id,
    name: row.name,
    keyPrefix: row.key_prefix,
    scopes: safeJsonParse(row.scopes_json, []),
    status: row.status,
    expiresAt: row.expires_at || '',
    lastUsedAt: row.last_used_at || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    revokedAt: row.revoked_at || ''
  };
}

async function deleteTeamMember(env, workspaceId, membershipId, principal) {
  const id = cleanId(membershipId, 'Membership ID');
  const target = await env.DB.prepare(`SELECT m.membership_id,m.user_id,m.role,m.status,u.email,u.display_name
    FROM memberships m JOIN users u ON u.user_id=m.user_id
    WHERE m.membership_id=?1 AND m.workspace_id=?2`).bind(id, workspaceId).first();
  if (!target) throw httpError(404, 'Team member not found.');
  if (principal.membership?.role !== 'owner') {
    const { assertAssignableRole } = await import('./roles.js');
    const targetRole = await assertAssignableRole(env, workspaceId, target.role, { allowOwner: target.role === 'owner' });
    if (targetRole.isElevated || target.role === 'owner') {
      throw httpError(403, 'Administrators can only remove non-elevated team members.');
    }
  }
  if (principal.membership?.membershipId && principal.membership.membershipId === id) {
    throw httpError(409, 'You cannot remove your own workspace membership.');
  }
  if (target.role === 'owner' && target.status === 'active') {
    const owners = await env.DB.prepare(`SELECT COUNT(*) AS count FROM memberships
      WHERE workspace_id=?1 AND role='owner' AND status='active'`).bind(workspaceId).first();
    if (Number(owners?.count || 0) <= 1) throw httpError(409, 'The workspace must retain at least one active owner.');
  }
  const now = new Date().toISOString();
  const deleted = await env.DB.batch([
    env.DB.prepare(`DELETE FROM memberships WHERE membership_id=?1 AND workspace_id=?2 AND (
      role!='owner' OR status!='active' OR
      (SELECT COUNT(*) FROM memberships WHERE workspace_id=?2 AND role='owner' AND status='active')>1
    )`).bind(id, workspaceId),
    env.DB.prepare(`UPDATE conversations SET assigned_to='',updated_at=?3
      WHERE workspace_id=?1 AND lower(assigned_to)=lower(?2)
        AND NOT EXISTS (SELECT 1 FROM memberships WHERE membership_id=?4 AND workspace_id=?1)`)
      .bind(workspaceId, target.email, now, id),
    env.DB.prepare(`UPDATE sessions SET revoked_at=?3
      WHERE user_id=?1 AND workspace_id=?2 AND revoked_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM memberships WHERE membership_id=?4 AND workspace_id=?2)`)
      .bind(target.user_id, workspaceId, now, id),
    env.DB.prepare(`DELETE FROM users WHERE user_id=?1
      AND NOT EXISTS (SELECT 1 FROM memberships WHERE user_id=?1)
      AND NOT EXISTS (SELECT 1 FROM memberships WHERE membership_id=?2 AND workspace_id=?3)`)
      .bind(target.user_id, id, workspaceId)
  ]);
  if (!deleted[0]?.meta?.changes) throw httpError(409, 'The workspace must retain at least one active owner.');
  await audit(env, principal, 'delete', 'membership', id, {
    targetEmail: target.email,
    targetDisplayName: target.display_name,
    previousRole: target.role,
    previousStatus: target.status
  });
  return { ok: true, membershipId: id, userId: target.user_id, deleted: true };
}

async function handleExternalApi(request, env, ctx, url) {
  const requestId = crypto.randomUUID();
  try {
    if (request.headers.get('Origin')) {
      throw apiError(403, 'server_to_server_only', 'This API is for server-to-server requests and does not accept browser Origin headers.');
    }
    if (request.method === 'GET' && url.pathname === voucherMediaPath + '/download') {
      return await downloadVoucherMedia(env, url);
    }
    const apiPrincipal = await authenticateApiKey(request, env);
    await enforceWorkspacePlan(env, apiPrincipal.workspaceId, request.method, url.pathname);
    const rateLimited = await enforceExternalApiRateLimit(env, apiPrincipal, requestId);
    if (rateLimited) return rateLimited;

    if (request.method === 'POST' && url.pathname === voucherMediaPath) {
      requireApiScope(apiPrincipal, 'whatsapp:template:send');
      const result = await uploadVoucherMedia(request, env, url, apiPrincipal.workspaceId, apiError);
      const response = json({ status: true, ...result, requestId }, 201);
      response.headers.set('X-Request-Id', requestId);
      return response;
    }

    if (url.pathname === '/api/v1/whatsapp/template-messages' && request.method === 'POST') {
      requireApiScope(apiPrincipal, 'whatsapp:template:send');
      const response = await createExternalTemplateMessage(request, env, ctx, url, apiPrincipal, requestId, 'meta');
      response.headers.set('X-Request-Id', requestId);
      return response;
    }
    if (url.pathname === '/api/v1/whatsapp/helixcer/template-messages' && request.method === 'POST') {
      requireApiScope(apiPrincipal, 'whatsapp:template:send');
      const response = await createExternalTemplateMessage(request, env, ctx, url, apiPrincipal, requestId, 'helixcer');
      response.headers.set('X-Request-Id', requestId);
      return response;
    }
    if (url.pathname === '/api/v1/whatsapp/templates' && request.method === 'GET') {
      requireApiScope(apiPrincipal, 'whatsapp:template:send');
      const response = await listExternalWhatsAppTemplates(env, url, apiPrincipal, requestId);
      response.headers.set('X-Request-Id', requestId);
      return response;
    }
    const templateMatch = url.pathname.match(/^\/api\/v1\/whatsapp\/templates\/([^/]+)$/);
    if (templateMatch && request.method === 'GET') {
      requireApiScope(apiPrincipal, 'whatsapp:template:send');
      const response = await fetchExternalWhatsAppTemplate(env, url, apiPrincipal, requestId,
        decodeURIComponent(templateMatch[1]));
      response.headers.set('X-Request-Id', requestId);
      return response;
    }
    if (url.pathname === '/api/v1/messages/status' && request.method === 'POST') {
      requireApiScope(apiPrincipal, 'messages:read');
      const response = await getExternalMessageStatuses(request, env, apiPrincipal, requestId, url);
      response.headers.set('X-Request-Id', requestId);
      return response;
    }
    const statusMatch = url.pathname.match(/^\/api\/v1\/messages\/([^/]+)$/);
    if (statusMatch && request.method === 'GET') {
      requireApiScope(apiPrincipal, 'messages:read');
      const item = await getExternalMessageStatus(env, apiPrincipal, decodeURIComponent(statusMatch[1]), url);
      const response = json({ status: true, ...item, requestId });
      response.headers.set('X-Request-Id', requestId);
      return response;
    }
    if (url.pathname === '/api/v1/contacts' && request.method === 'POST') {
      requireApiScope(apiPrincipal, 'contacts:write');
      const response = await createExternalContact(request, env, apiPrincipal, requestId);
      response.headers.set('X-Request-Id', requestId);
      return response;
    }
    if (url.pathname === '/api/v1/connection' && request.method === 'GET') {
      // Any valid workspace API key can resolve its own workspace/channel labels.
      const response = await getExternalConnection(env, url, apiPrincipal, requestId);
      response.headers.set('X-Request-Id', requestId);
      return response;
    }
    throw apiError(404, 'route_not_found', 'API route not found.');
  } catch (error) {
    const status = Number(error?.status) || 500;
    if (status >= 500) console.error('external_api_request_failed', { requestId, path: url.pathname, status, message: cleanError(error) });
    const response = json({
      status: false,
      error: {
        code: error?.code || (status >= 500 ? 'internal_error' : 'invalid_request'),
        message: status >= 500 ? 'The service could not complete the request.' : cleanError(error),
        requestId
      }
    }, status);
    response.headers.set('X-Request-Id', requestId);
    if (error?.retryAfter) response.headers.set('Retry-After', String(error.retryAfter));
    return response;
  }
}

async function authenticateApiKey(request, env) {
  // Tally and other clients sometimes add spaces/newlines around long pasted keys.
  const authorization = String(request.headers.get('Authorization') || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const match = authorization.match(/^Bearer\s+(hxc_live_([A-Za-z0-9_-]{8,32})\.([A-Za-z0-9_-]{32,128}))$/i);
  if (!match) throw apiError(401, 'invalid_api_key', 'A valid Bearer API key is required.');
  const token = match[1];
  const keyPrefix = `hxc_live_${match[2]}`;
  const row = await env.DB.prepare(`SELECT api_key_id,workspace_id,key_prefix,secret_hash,scopes_json,
      status,expires_at
    FROM api_keys WHERE key_prefix=?1 LIMIT 1`).bind(keyPrefix).first();
  const suppliedHash = await hashText(token);
  if (!row || !timingSafeEqual(row.secret_hash || '', suppliedHash) || row.status !== 'active' ||
      (row.expires_at && row.expires_at <= new Date().toISOString())) {
    throw apiError(401, 'invalid_api_key', 'The API key is invalid, expired, or revoked.');
  }
  const workspaceId = String(request.headers.get('X-Workspace-Id') || '').trim();
  if (!workspaceId) {
    throw apiError(400, 'workspace_id_required', 'The X-Workspace-Id header is required.');
  }
  if (workspaceId !== String(row.workspace_id || '')) {
    throw apiError(403, 'workspace_mismatch', 'The workspace ID does not match this API key.');
  }
  await env.DB.prepare('UPDATE api_keys SET last_used_at=?2,updated_at=?2 WHERE api_key_id=?1')
    .bind(row.api_key_id, new Date().toISOString()).run();
  return {
    apiKeyId: row.api_key_id,
    workspaceId: row.workspace_id,
    keyPrefix: row.key_prefix,
    keyHash: suppliedHash,
    scopes: new Set(safeJsonParse(row.scopes_json, []))
  };
}

function requireApiScope(principal, scope) {
  if (!principal.scopes.has(scope)) throw apiError(403, 'insufficient_scope', `The API key requires the ${scope} scope.`);
}

async function getExternalConnection(env, url, principal, requestId) {
  const channelId = cleanId(url.searchParams.get('channelId') || '', 'Channel ID');
  const keyRow = await env.DB.prepare(`SELECT allowed_channel_ids_json FROM api_keys
    WHERE api_key_id=?1 AND workspace_id=?2 LIMIT 1`)
    .bind(principal.apiKeyId, principal.workspaceId).first();
  const allowedChannelIds = safeJsonParse(keyRow?.allowed_channel_ids_json, []);
  if (Array.isArray(allowedChannelIds) && allowedChannelIds.length && !allowedChannelIds.includes(channelId)) {
    throw apiError(403, 'channel_not_allowed', 'This API key cannot access the selected channel.');
  }
  const workspace = await env.DB.prepare(`SELECT workspace_id,name,status FROM workspaces
    WHERE workspace_id=?1 LIMIT 1`).bind(principal.workspaceId).first();
  if (!workspace) throw apiError(404, 'workspace_not_found', 'Workspace not found.');
  if (workspace.status && workspace.status !== 'active') {
    throw apiError(403, 'workspace_inactive', 'This workspace is not active.');
  }
  const channel = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled
    FROM channels WHERE workspace_id=?1 AND channel_id=?2 LIMIT 1`)
    .bind(principal.workspaceId, channelId).first();
  if (!channel) throw apiError(404, 'channel_not_found', 'Channel not found in this workspace.');
  const connectorType = logicalConnectorType(channel);
  return json({
    status: true,
    workspaceId: workspace.workspace_id,
    workspaceName: String(workspace.name || ''),
    channelId: channel.channel_id,
    channelName: String(channel.name || ''),
    connectorType,
    platformLabel: externalPlatformLabel(connectorType),
    enabled: Boolean(channel.enabled),
    requestId
  });
}

function externalPlatformLabel(connectorType) {
  switch (String(connectorType || '')) {
    case 'whatsapp_cloud': return 'WhatsApp';
    case 'telegram': return 'Telegram';
    case 'instagram': return 'Instagram';
    case 'facebook_messenger': return 'Messenger';
    case 'google_reviews': return 'Google Reviews';
    default: return connectorType ? String(connectorType) : 'Channel';
  }
}

function externalContactView(item) {
  return {
    contactId: item.contactId,
    displayName: item.displayName || item.name || '',
    company: item.company || '',
    tags: Array.isArray(item.tags) ? item.tags : [],
    platformIds: {
      whatsapp: item.platformIds?.whatsapp || '',
      telegram: item.platformIds?.telegram || '',
      instagram: item.platformIds?.instagram || '',
      facebook: item.platformIds?.facebook || '',
      email: item.platformIds?.email || '',
      google: item.platformIds?.google || ''
    }
  };
}

async function createExternalContact(request, env, principal, requestId) {
  const payload = await readExternalJson(request);
  if (!isPlainObject(payload)) throw apiError(400, 'invalid_request', 'Request body must be a JSON object.');
  try {
    rejectUnknownKeys(payload, new Set(['name', 'displayName', 'company', 'tags', 'platformIds']), 'request');
  } catch (error) {
    throw apiError(400, 'invalid_request', cleanError(error));
  }
  if (payload.platformIds === undefined) {
    throw apiError(400, 'invalid_request', 'platformIds is required and must include at least one ID.');
  }
  let result;
  try {
    result = await createContact(env, principal.workspaceId, payload, principal);
  } catch (error) {
    const status = Number(error?.status) || 500;
    if (status >= 500) throw error;
    throw apiError(status, error?.code || (status === 409 ? 'conflict' : 'invalid_request'), cleanError(error));
  }
  return json({
    status: true,
    requestId,
    contactId: result.contactId,
    item: externalContactView(result.item)
  }, 201);
}

async function enforceExternalApiRateLimit(env, principal, requestId) {
  if (!env.INBOX_HUB) throw apiError(503, 'rate_limiter_unavailable', 'The API rate limiter is temporarily unavailable.');
  let response;
  try {
    response = await inboxHub(env, principal.workspaceId).fetch('https://hub.internal/external-api-rate-limit', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keyHash: principal.keyHash })
    });
  } catch {
    throw apiError(503, 'rate_limiter_unavailable', 'The API rate limiter is temporarily unavailable.');
  }
  if (response.status === 204) return null;
  if (response.status === 429) {
    const retryAfter = response.headers.get('Retry-After') || '60';
    const limited = json({ status: false, error: {
      code: 'rate_limited', message: 'Too many API requests. Retry after the indicated delay.', requestId
    } }, 429);
    limited.headers.set('X-Request-Id', requestId);
    limited.headers.set('Retry-After', retryAfter);
    limited.headers.set('X-RateLimit-Limit', response.headers.get('X-RateLimit-Limit') || '60');
    limited.headers.set('X-RateLimit-Remaining', '0');
    return limited;
  }
  throw apiError(503, 'rate_limiter_unavailable', 'The API rate limiter is temporarily unavailable.');
}

async function createExternalTemplateMessage(request, env, ctx, url, principal, requestId, format = 'meta') {
  const suppliedIdempotencyKey = request.headers.get('Idempotency-Key');
  if (suppliedIdempotencyKey !== null && !/^[A-Za-z0-9._:-]{8,128}$/.test(suppliedIdempotencyKey)) {
    throw apiError(400, 'invalid_idempotency_key', 'When provided, Idempotency-Key must contain 8 to 128 safe ASCII characters.');
  }
  const idempotencyKey = suppliedIdempotencyKey || `automatic-${crypto.randomUUID()}`;
  const raw = await readExternalJson(request);
  const input = format === 'helixcer'
    ? validateHelixcerWhatsAppTemplateRequest(raw)
    : validateWhatsAppTemplateRequest(raw);
  const requestHash = await hashText(stableStringify(input));
  const idempotencyHash = await hashText(idempotencyKey);
  const existing = await findExternalRequest(env, principal.apiKeyId, idempotencyHash);
  if (existing) {
    if (!timingSafeEqual(existing.request_hash, requestHash)) {
      throw apiError(409, 'idempotency_conflict', 'This Idempotency-Key was already used with a different request.');
    }
    return externalMessageResponse(await getExternalMessageStatus(env, principal, existing.message_id, url), requestId, true, suppliedIdempotencyKey !== null);
  }
  await env.DB.prepare(`DELETE FROM external_api_requests
    WHERE api_key_id=?1 AND operation=?2 AND idempotency_key_hash=?3 AND expires_at<=?4`)
    .bind(principal.apiKeyId, EXTERNAL_API_OPERATION, idempotencyHash, new Date().toISOString()).run();

  const channel = await getChannel(env, input.channelId, 'whatsapp_cloud', principal.workspaceId);
  if (!channel) throw apiError(404, 'channel_not_found', 'WhatsApp channel not found.');
  if (!channel.config?.phoneNumberId) throw apiError(409, 'channel_not_ready', 'The WhatsApp channel is missing its Phone Number ID.');
  const accessToken = await env.DB.prepare(`SELECT 1 FROM channel_credentials
    WHERE workspace_id=?1 AND channel_id=?2 AND credential_key='accessToken'`).bind(principal.workspaceId, channel.channelId).first();
  if (!accessToken) throw apiError(409, 'channel_not_ready', 'The WhatsApp channel is missing its access token.');

  let template = input.template;
  let mediaPreview = null;
  if (format === 'helixcer') {
    let definition = null;
    try {
      definition = await findWhatsAppChannelTemplate(env, channel, input.template.name, input.template.language?.code);
    } catch {
      // Catalogue lookup improves type inference; text-only templates can still send.
    }
    const components = buildMetaComponentsFromHelixcerVariables(input.variables, definition);
    template = validateWhatsAppTemplate({
      name: input.template.name,
      language: input.template.language,
      ...(components.length ? { components } : {})
    });
    mediaPreview = helixcerMediaPreviewFromVariables(input.variables);
  }

  const now = new Date().toISOString();
  const messageId = crypto.randomUUID();
  const externalRequestId = crypto.randomUUID();
  const presentation = await externalTemplateInboxPresentation(env, channel, template, input.previewText, mediaPreview);
  const sender = outboundSenderAttribution(principal);
  const senderName = sender.name;
  const preview = presentation.text;
  const storedPayload = { ...presentation.storedPayload, senderName };
  const encryptedPayload = await encryptOutboundPayload({ template }, env.CHANNEL_CREDENTIALS_KEY,
    principal.workspaceId, messageId);
  // Prepare everything that can fail without writing application state before
  // creating the recipient identity, binding, or conversation. In particular,
  // a missing/invalid encryption key must not leave an orphan route behind.
  const identity = await ensureWhatsAppConversation(env, principal.workspaceId, channel, input.to,
    input.contact?.displayName || '', now);
  try {
    await assertWhatsAppMarketingAllowed(env, principal.workspaceId, identity.contactId, { channel });
  } catch (error) {
    throw apiError(Number(error?.status) || 409, 'whatsapp_opted_out', cleanError(error));
  }
  const expiresAt = new Date(Date.now() + EXTERNAL_API_IDEMPOTENCY_DAYS * 86400000).toISOString();
  const firstRetryAt = new Date(Date.now() + 30000).toISOString();
  const contactUpdates = await externalContactUpdateStatements(env, principal.workspaceId,
    identity, input.contact, now);
  const statements = [
    ...contactUpdates,
    env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
        status,timestamp,payload_json,workspace_id,sender_login,sender_name)
      VALUES (?1,?2,?3,?4,?5,'outbound','template',?6,'pending',?7,?8,?9,?10,?11)`)
      .bind(messageId, identity.conversationId, identity.contactId, channel.channelId, identity.identityId, preview, now,
        JSON.stringify(storedPayload), principal.workspaceId, sender.login, sender.name),
    env.DB.prepare(`INSERT INTO outbound_payloads (message_id,workspace_id,encrypted_payload,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?4)`).bind(messageId, principal.workspaceId, encryptedPayload, now),
    env.DB.prepare(`INSERT INTO outbox (outbox_id,message_id,attempts,max_attempts,next_attempt_at,status,last_error,created_at,updated_at,workspace_id)
      VALUES (?1,?2,0,6,?3,'pending','',?4,?4,?5)`).bind(crypto.randomUUID(), messageId, firstRetryAt, now, principal.workspaceId),
    env.DB.prepare(`INSERT INTO external_api_requests
        (request_id,workspace_id,api_key_id,operation,idempotency_key_hash,request_hash,message_id,client_reference,created_at,expires_at)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)`)
      .bind(externalRequestId, principal.workspaceId, principal.apiKeyId, EXTERNAL_API_OPERATION,
        idempotencyHash, requestHash, messageId, input.clientReference, now, expiresAt),
    // Keep open/closed/pending as-is on Developer API sends; only bump activity.
    env.DB.prepare(`UPDATE conversations SET last_message_at=?3,updated_at=?3
      WHERE conversation_id=?1 AND workspace_id=?2`).bind(identity.conversationId, principal.workspaceId, now)
  ];
  try {
    await env.DB.batch(statements);
    await touchIdentityBinding(env, principal.workspaceId, identity.identityId, channel.channelId,
      'outbound', identity.conversationId, now);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      const winner = await findExternalRequest(env, principal.apiKeyId, idempotencyHash);
      if (winner && timingSafeEqual(winner.request_hash, requestHash)) {
        return externalMessageResponse(await getExternalMessageStatus(env, principal, winner.message_id, url), requestId, true, suppliedIdempotencyKey !== null);
      }
      if (winner) throw apiError(409, 'idempotency_conflict', 'This Idempotency-Key was already used with a different request.');
    }
    throw error;
  }
  await auditApiKey(env, principal, 'send_template', 'message', messageId, {
    channelId: channel.channelId, templateName: input.template.name
  });
  const realtimeAttachment = messageAttachmentView('template', storedPayload, messageId);
  const realtimeMessage = {
    messageId, conversationId: identity.conversationId, channelId: channel.channelId,
    direction: 'outbound', messageType: 'template', text: preview, status: 'pending', timestamp: now,
    channelMessageId: '', error: '', reply: null, senderName,
    template: templateMessageView(storedPayload),
    ...(realtimeAttachment ? { attachment: realtimeAttachment } : {})
  };
  const realtimeConversation = await getConversationItem(env, principal.workspaceId, identity.conversationId);
  await broadcast(env, principal.workspaceId, {
    type: 'message.created', conversationId: identity.conversationId, messageId, message: realtimeMessage,
    conversation: realtimeConversation
  });
  if (input.contact) {
    await broadcast(env, principal.workspaceId, {
      type: 'contact.updated', contactId: identity.contactId
    });
  }
  ctx.waitUntil(sendOrQueue(env, messageId));
  return externalMessageResponse({
    messageId, conversationId: identity.conversationId, contactId: identity.contactId,
    channelId: channel.channelId, messageStatus: 'pending', channelMessageId: '', error: '',
    clientReference: input.clientReference, createdAt: now,
    statusUrl: new URL(`/api/v1/messages/${encodeURIComponent(messageId)}`, url.origin).toString()
  }, requestId, false, suppliedIdempotencyKey !== null);
}

async function findExternalRequest(env, apiKeyId, idempotencyHash) {
  return env.DB.prepare(`SELECT request_hash,message_id FROM external_api_requests
    WHERE api_key_id=?1 AND operation=?2 AND idempotency_key_hash=?3 AND expires_at>?4 LIMIT 1`)
    .bind(apiKeyId, EXTERNAL_API_OPERATION, idempotencyHash, new Date().toISOString()).first();
}

function externalMessageStatusView(row, url) {
  return {
    messageId: row.message_id,
    conversationId: row.conversation_id,
    contactId: row.contact_id,
    channelId: row.channel_id,
    messageStatus: row.status,
    channelMessageId: row.provider_message_id || '',
    error: row.error || '',
    clientReference: row.client_reference || '',
    createdAt: row.timestamp,
    statusUrl: new URL(`/api/v1/messages/${encodeURIComponent(row.message_id)}`, url.origin).toString()
  };
}

function cleanExternalMessageId(value) {
  try {
    return cleanId(value, 'Message ID');
  } catch (error) {
    throw apiError(400, 'invalid_message_id', cleanError(error));
  }
}

async function getExternalMessageStatus(env, principal, messageId, url) {
  const id = cleanExternalMessageId(messageId);
  const row = await env.DB.prepare(`SELECT m.message_id,m.conversation_id,m.contact_id,m.channel_id,m.status,
      m.provider_message_id,m.error,m.timestamp,r.client_reference
    FROM external_api_requests r JOIN messages m ON m.message_id=r.message_id AND m.workspace_id=r.workspace_id
    WHERE r.api_key_id=?1 AND r.workspace_id=?2 AND r.message_id=?3 LIMIT 1`)
    .bind(principal.apiKeyId, principal.workspaceId, id).first();
  if (!row) throw apiError(404, 'message_not_found', 'Message not found.');
  return externalMessageStatusView(row, url);
}

async function getExternalMessageStatuses(request, env, principal, requestId, url) {
  const payload = await readExternalJson(request);
  if (!isPlainObject(payload)) throw apiError(400, 'invalid_request', 'Request body must be a JSON object.');
  try {
    rejectUnknownKeys(payload, new Set(['messageIds']), 'request');
  } catch (error) {
    throw apiError(400, 'invalid_request', cleanError(error));
  }
  if (!Array.isArray(payload.messageIds)) {
    throw apiError(400, 'invalid_request', 'messageIds must be an array of message IDs.');
  }
  if (!payload.messageIds.length) {
    throw apiError(400, 'invalid_request', 'messageIds must include at least one message ID.');
  }
  if (payload.messageIds.length > EXTERNAL_API_MAX_MESSAGE_STATUS_IDS) {
    throw apiError(400, 'invalid_request',
      `messageIds may include at most ${EXTERNAL_API_MAX_MESSAGE_STATUS_IDS} IDs per request.`);
  }
  const orderedIds = [];
  const seen = new Set();
  for (const value of payload.messageIds) {
    const id = cleanExternalMessageId(value);
    if (seen.has(id)) continue;
    seen.add(id);
    orderedIds.push(id);
  }
  const placeholders = orderedIds.map((_, index) => `?${index + 3}`).join(',');
  const result = await env.DB.prepare(`SELECT m.message_id,m.conversation_id,m.contact_id,m.channel_id,m.status,
      m.provider_message_id,m.error,m.timestamp,r.client_reference
    FROM external_api_requests r JOIN messages m ON m.message_id=r.message_id AND m.workspace_id=r.workspace_id
    WHERE r.api_key_id=?1 AND r.workspace_id=?2 AND r.message_id IN (${placeholders})`)
    .bind(principal.apiKeyId, principal.workspaceId, ...orderedIds).all();
  const byId = new Map((result.results || []).map(row => [row.message_id, externalMessageStatusView(row, url)]));
  const items = [];
  const missingMessageIds = [];
  for (const id of orderedIds) {
    const item = byId.get(id);
    if (item) items.push(item);
    else missingMessageIds.push(id);
  }
  return json({ status: true, items, missingMessageIds, requestId });
}

function externalMessageResponse(item, requestId, replayed, includeReplayHeader) {
  const response = json({ status: true, ...item, requestId }, 202);
  if (includeReplayHeader) response.headers.set('Idempotent-Replayed', replayed ? 'true' : 'false');
  return response;
}

async function ensureWhatsAppConversation(env, workspaceId, channel, recipient, displayName, now) {
  let identity = await resolveWhatsAppIdentity(env, workspaceId, channel.channelId, recipient);
  if (identity?.matchedBy === 'alias') {
    identity = await canonicalizeWhatsAppIdentityProfile(env, workspaceId, channel.channelId,
      identity, recipient, now);
  }
  if (identity?.matchedBy === 'alias') {
    try {
      await ensureIdentityBinding(env, workspaceId, identity.contact_id, identity.identity_id, {
        platform: 'whatsapp', profileId: recipient, phoneNumber: recipient,
        displayName: String(displayName || identity.contact_display_name || recipient).slice(0, 120),
        metadata: {}, channelId: channel.channelId, scopedProfileId: recipient
      }, now);
    } catch (error) {
      const winner = await resolveWhatsAppIdentity(env, workspaceId, channel.channelId, recipient);
      if (!winner) throw error;
      identity = winner;
    }
  }
  if (!identity) {
    const candidates = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id
      FROM contact_identities ci
      WHERE ci.workspace_id=?1 AND ci.platform='whatsapp' AND ci.profile_id=?2
      ORDER BY ci.created_at,ci.identity_id`).bind(workspaceId, recipient).all();
    if ((candidates.results || []).length === 1) {
      identity = candidates.results[0];
      try {
        await ensureIdentityBinding(env, workspaceId, identity.contact_id, identity.identity_id, {
          platform: 'whatsapp', profileId: recipient, phoneNumber: recipient,
          displayName: String(displayName || recipient).slice(0, 120), metadata: {},
          channelId: channel.channelId, scopedProfileId: recipient
        }, now);
      } catch (error) {
        const winner = await resolveWhatsAppIdentity(env, workspaceId, channel.channelId, recipient);
        if (!winner) throw error;
        identity = winner;
      }
    }
  }
  if (!identity) {
    const contactId = crypto.randomUUID();
    const name = String(displayName || recipient).slice(0, 120);
    try {
      await env.DB.prepare(`INSERT INTO contacts
          (contact_id,display_name,whatsapp_opt_in,whatsapp_opt_in_updated_at,whatsapp_opt_in_source,created_at,updated_at,workspace_id)
        VALUES (?1,?2,?3,?4,'default',?4,?4,?5)`)
        .bind(contactId, name, WHATSAPP_OPT_IN, now, workspaceId).run();
      const created = await ensureContactIdentity(env, workspaceId, contactId, {
        platform: 'whatsapp', profileId: recipient, phoneNumber: recipient, displayName: name,
        channelId: channel.channelId, scopedProfileId: recipient, isPrimary: true
      }, now);
      identity = { identity_id: created.identityId, contact_id: contactId };
    } catch (error) {
      await env.DB.prepare(`DELETE FROM contacts WHERE workspace_id=?1 AND contact_id=?2
        AND NOT EXISTS (SELECT 1 FROM conversations WHERE workspace_id=?1 AND contact_id=?2)`)
        .bind(workspaceId, contactId).run().catch(() => {});
      identity = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id
        FROM channel_identity_bindings b JOIN contact_identities ci ON ci.identity_id=b.identity_id
        WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.scoped_profile_id=?3 AND b.active=1 LIMIT 1`)
        .bind(workspaceId, channel.channelId, recipient).first();
      if (!identity) throw error;
    }
  }
  if (displayName) {
    await env.DB.batch([
      env.DB.prepare(`UPDATE contacts SET display_name=?3,updated_at=?4 WHERE workspace_id=?1 AND contact_id=?2`)
        .bind(workspaceId, identity.contact_id, String(displayName).slice(0, 120), now),
      env.DB.prepare(`UPDATE contact_identities SET display_name=?3,updated_at=?4
        WHERE workspace_id=?1 AND identity_id=?2`).bind(workspaceId, identity.identity_id, String(displayName).slice(0, 120), now)
    ]);
  }
  // A template send must not open the chat. New chats start closed; existing chats keep their status.
  const conversationId = await ensureIdentityConversation(env, workspaceId, identity.contact_id,
    identity.identity_id, channel.channelId, '', 'closed');
  return { contactId: identity.contact_id, identityId: identity.identity_id, conversationId };
}

export function validateWhatsAppTemplateRequest(payload) {
  if (!isPlainObject(payload)) throw httpError(400, 'Request body must be a JSON object.');
  rejectUnknownKeys(payload, new Set(['channelId', 'to', 'contact', 'template', 'clientReference', 'previewText']), 'request');
  const channelId = cleanId(payload.channelId, 'Channel ID');
  const to = normalizeWhatsAppRecipient(payload.to);
  const contact = validateExternalTemplateContact(payload.contact);
  const clientReference = payload.clientReference === undefined ? '' : cleanOptionalText(payload.clientReference, 'Client reference', 200);
  const previewText = payload.previewText === undefined ? '' : cleanOptionalText(payload.previewText, 'Preview text', MAX_TEXT_LENGTH);
  const template = validateWhatsAppTemplate(payload.template);
  return { channelId, to, contact, template, clientReference, previewText };
}

export function validateHelixcerWhatsAppTemplateRequest(payload) {
  if (!isPlainObject(payload)) throw httpError(400, 'Request body must be a JSON object.');
  rejectUnknownKeys(payload, new Set(['channelId', 'to', 'contact', 'template', 'variables', 'clientReference', 'previewText']), 'request');
  const channelId = cleanId(payload.channelId, 'Channel ID');
  const to = normalizeWhatsAppRecipient(payload.to);
  const contact = validateExternalTemplateContact(payload.contact);
  const clientReference = payload.clientReference === undefined ? '' : cleanOptionalText(payload.clientReference, 'Client reference', 200);
  const previewText = payload.previewText === undefined ? '' : cleanOptionalText(payload.previewText, 'Preview text', MAX_TEXT_LENGTH);
  if (!isPlainObject(payload.template)) throw httpError(400, 'Template must be an object.');
  rejectUnknownKeys(payload.template, new Set(['name', 'language']), 'template');
  const template = validateWhatsAppTemplate({
    name: payload.template.name,
    language: payload.template.language
  });
  const variables = normalizeHelixcerVariableEntries(payload.variables);
  return { channelId, to, contact, template, variables, clientReference, previewText };
}

const HELIXCER_VARIABLE_RESERVED_KEYS = new Set(['component', 'index', 'buttonIndex', 'subType', 'sub_type', 'filename', 'buttons']);
const HELIXCER_BUTTON_SUB_TYPES = new Set(['url', 'quick_reply', 'copy_code']);
const HELIXCER_MEDIA_KINDS = new Set(['image', 'video', 'document']);

function parseHelixcerVariableValues(source, label) {
  const valueKeys = Object.keys(source).filter(key => !HELIXCER_VARIABLE_RESERVED_KEYS.has(key));
  if (!valueKeys.length) throw httpError(400, `${label} must include at least one variable value.`);
  const values = [];
  let hasPositional = false;
  let hasNamed = false;
  for (const key of valueKeys) {
    const rawValue = source[key];
    if (typeof rawValue !== 'string') {
      throw httpError(400, `${label}.${key} must be text.`);
    }
    if (rawValue.length > 2048) throw httpError(400, `${label}.${key} is longer than 2048 characters.`);
    if (/^\d+$/.test(key)) {
      const position = Number(key);
      if (position < 1 || position > 50) throw httpError(400, `${label} has an invalid variable number.`);
      hasPositional = true;
      values.push({ key, position, value: rawValue });
    } else {
      const parameterName = providerIdentifier(key, 100);
      if (!parameterName || !/^[A-Za-z][A-Za-z0-9_]{0,99}$/.test(parameterName)) {
        throw httpError(400, `${label} has an invalid variable name.`);
      }
      hasNamed = true;
      values.push({ key: parameterName, position: null, value: rawValue });
    }
  }
  if (hasPositional && hasNamed) {
    throw httpError(400, `${label} cannot mix numbered and named variables.`);
  }
  if (hasPositional) {
    values.sort((left, right) => left.position - right.position);
    for (let index = 0; index < values.length; index++) {
      if (values[index].position !== index + 1) {
        throw httpError(400, `${label} numbered keys must be consecutive starting at 1.`);
      }
    }
  }
  return values;
}

function normalizeHelixcerNestedButton(rawButton, label, fallbackSubType, defaultIndex) {
  const buttonIndex = rawButton.index === undefined && rawButton.buttonIndex === undefined
    ? defaultIndex
    : Number(rawButton.index ?? rawButton.buttonIndex);
  if (!Number.isInteger(buttonIndex) || buttonIndex < 0 || buttonIndex > 9) {
    throw httpError(400, `${label} button index must be an integer from 0 to 9.`);
  }
  const subType = String(rawButton.subType || rawButton.sub_type || fallbackSubType || '').trim().toLowerCase();
  if (subType && !HELIXCER_BUTTON_SUB_TYPES.has(subType)) {
    throw httpError(400, `${label} button subType must be url, quick_reply, or copy_code.`);
  }
  return {
    component: 'button',
    buttonIndex,
    subType,
    filename: '',
    values: parseHelixcerVariableValues(rawButton, label)
  };
}

function normalizeHelixcerVariableEntries(variables) {
  if (variables === undefined || variables === null) return [];
  if (!Array.isArray(variables) || variables.length > 20) {
    throw httpError(400, 'Variables must be an array with no more than 20 items.');
  }
  return variables.flatMap((entry, entryIndex) => {
    if (!isPlainObject(entry)) throw httpError(400, `variables[${entryIndex}] must be an object.`);
    const component = String(entry.component || '').trim().toLowerCase();
    if (!['header', 'body', 'button'].includes(component)) {
      throw httpError(400, `variables[${entryIndex}].component must be header, body, or button.`);
    }
    if (component !== 'button' && entry.buttons !== undefined) {
      throw httpError(400, `variables[${entryIndex}].buttons is only allowed on button entries.`);
    }
    if (component === 'button' && entry.buttons !== undefined) {
      const outerLabel = `variables[${entryIndex}]`;
      const fallbackSubType = String(entry.subType || entry.sub_type || '').trim().toLowerCase();
      if (fallbackSubType && !HELIXCER_BUTTON_SUB_TYPES.has(fallbackSubType)) {
        throw httpError(400, `${outerLabel} button subType must be url, quick_reply, or copy_code.`);
      }
      if (entry.index !== undefined || entry.buttonIndex !== undefined) {
        throw httpError(400, `${outerLabel} cannot specify both an index and a buttons list.`);
      }
      const directKeys = Object.keys(entry).filter(key => !HELIXCER_VARIABLE_RESERVED_KEYS.has(key));
      if (directKeys.length) {
        throw httpError(400, `${outerLabel} cannot mix direct variable values with a buttons list.`);
      }
      const rawButtons = entry.buttons;
      if (!Array.isArray(rawButtons) || !rawButtons.length || rawButtons.length > 10) {
        throw httpError(400, `${outerLabel}.buttons must be an array of 1 to 10 button objects.`);
      }
      const seenIndexes = new Set();
      return rawButtons.map((rawButton, buttonPosition) => {
        const label = `${outerLabel}.buttons[${buttonPosition}]`;
        if (!isPlainObject(rawButton)) throw httpError(400, `${label} must be an object.`);
        const normalized = normalizeHelixcerNestedButton(rawButton, label, fallbackSubType, buttonPosition);
        if (seenIndexes.has(normalized.buttonIndex)) {
          throw httpError(400, `${outerLabel}.buttons has a duplicate button index.`);
        }
        seenIndexes.add(normalized.buttonIndex);
        return normalized;
      });
    }
    const filename = entry.filename === undefined
      ? ''
      : cleanOptionalText(entry.filename, `variables[${entryIndex}].filename`, 240);
    const buttonIndex = component === 'button'
      ? (entry.index === undefined && entry.buttonIndex === undefined
        ? 0
        : Number(entry.index ?? entry.buttonIndex))
      : null;
    if (component === 'button' && (!Number.isInteger(buttonIndex) || buttonIndex < 0 || buttonIndex > 9)) {
      throw httpError(400, `variables[${entryIndex}] button index must be an integer from 0 to 9.`);
    }
    const subType = String(entry.subType || entry.sub_type || '').trim().toLowerCase();
    if (subType && !HELIXCER_BUTTON_SUB_TYPES.has(subType)) {
      throw httpError(400, `variables[${entryIndex}] button subType must be url, quick_reply, or copy_code.`);
    }
    return [{
      component,
      buttonIndex,
      subType,
      filename,
      values: parseHelixcerVariableValues(entry, `variables[${entryIndex}]`)
    }];
  });
}

export function buildMetaComponentsFromHelixcerVariables(variables, definition = null) {
  const entries = Array.isArray(variables) && variables.length && isPlainObject(variables[0]) && Array.isArray(variables[0]?.values)
    ? variables
    : normalizeHelixcerVariableEntries(variables);
  if (!entries.length) return [];
  const slots = Array.isArray(definition?.variables) ? definition.variables : [];
  const components = [];
  for (let entryIndex = 0; entryIndex < entries.length; entryIndex++) {
    const entry = entries[entryIndex];
    const parameters = entry.values.map((item, valueIndex) => helixcerParameterFromTemplateSlot(
      entry, item, valueIndex, slots, entryIndex
    ));
    if (entry.component === 'button') {
      const inferred = helixcerButtonSubType(entry, slots);
      components.push({
        type: 'button',
        sub_type: inferred,
        index: String(entry.buttonIndex ?? 0),
        parameters
      });
      continue;
    }
    components.push({ type: entry.component, parameters });
  }
  return components;
}

function helixcerButtonSubType(entry, slots) {
  if (entry.subType) return entry.subType;
  const match = slots.find(slot => String(slot?.component || '').toLowerCase() === 'button'
    && Number(slot?.buttonIndex ?? 0) === Number(entry.buttonIndex ?? 0));
  const kind = String(match?.kind || 'url').toLowerCase();
  if (kind === 'quick_reply' || kind === 'copy_code' || kind === 'url') return kind;
  return 'url';
}

function helixcerFindTemplateSlot(slots, entry, key, valueIndex) {
  const component = entry.component;
  const buttonIndex = Number(entry.buttonIndex ?? 0);
  const matches = slots.filter(slot => {
    if (String(slot?.component || '').toLowerCase() !== component) return false;
    if (component === 'button' && Number(slot?.buttonIndex ?? 0) !== buttonIndex) return false;
    return true;
  });
  let slot = matches.find(item => String(item?.key || '') === key);
  if (!slot && component === 'header' && (key === '1' || key === 'media')) {
    slot = matches.find(item => item?.key === 'media' || HELIXCER_MEDIA_KINDS.has(String(item?.kind || '').toLowerCase()));
  }
  if (!slot && /^\d+$/.test(key)) {
    slot = matches.find(item => Number(item?.parameterIndex) === Number(key) - 1)
      || matches[valueIndex];
  }
  // Named caller keys can still fill a single positional {{1}} URL/text slot by position.
  if (!slot && !/^\d+$/.test(key) && matches.length === 1 && /^\d+$/.test(String(matches[0]?.key || ''))) {
    slot = matches[0];
  }
  if (!slot && !/^\d+$/.test(key) && matches.length) {
    slot = matches[valueIndex] || null;
  }
  return slot || null;
}

function helixcerNamedParameterName(slot, itemKey) {
  const slotKey = slot?.key === undefined || slot?.key === null ? '' : String(slot.key);
  // Never attach parameter_name onto a positional {{1}} slot — Meta counts that as missing (#132000).
  if (slotKey && /^\d+$/.test(slotKey)) return null;
  if (slotKey && slotKey !== 'media' && !/^\d+$/.test(slotKey)) return slotKey;
  if (!/^\d+$/.test(itemKey) && itemKey !== 'media') return itemKey;
  return null;
}

function helixcerParameterFromTemplateSlot(entry, item, valueIndex, slots, entryIndex) {
  const slot = helixcerFindTemplateSlot(slots, entry, item.key, valueIndex);
  const kind = String(slot?.kind || 'text').toLowerCase();
  const path = `variables[${entryIndex}].${item.key}`;
  if (HELIXCER_MEDIA_KINDS.has(kind)) {
    return helixcerMediaParameter(kind, item.value, entry.filename, path);
  }
  if (kind === 'url' || kind === 'text' || !slot) {
    const parameter = { type: 'text', text: item.value.slice(0, 1024) };
    const parameterName = helixcerNamedParameterName(slot, item.key);
    if (parameterName) parameter.parameter_name = parameterName;
    return parameter;
  }
  if (kind === 'quick_reply' || entry.subType === 'quick_reply') {
    return { type: 'payload', payload: item.value.slice(0, 1024) };
  }
  if (kind === 'copy_code' || entry.subType === 'copy_code') {
    return { type: 'coupon_code', coupon_code: item.value.slice(0, 256) };
  }
  throw httpError(400, `${path} maps to template kind "${kind}", which needs the Meta template endpoint.`);
}

function helixcerMediaParameter(kind, value, filename, path) {
  const trimmed = String(value || '').trim();
  if (!trimmed) throw httpError(400, `${path} must not be empty for a ${kind} header.`);
  const media = {};
  if (/^https:\/\//i.test(trimmed)) {
    validatePublicHttpsMediaUrl(trimmed, path);
    media.link = new URL(trimmed).toString();
  } else {
    const id = providerIdentifier(trimmed, 256);
    if (!id) throw httpError(400, `${path} must be a public HTTPS URL or Meta media id.`);
    media.id = id;
  }
  // Meta accepts filename on document headers. Image/video use filename for inbox preview only.
  if (kind === 'document' && filename) media.filename = filename;
  return { type: kind, [kind]: media };
}

function helixcerMediaPreviewFromVariables(variables) {
  for (const entry of Array.isArray(variables) ? variables : []) {
    if (String(entry?.component || '').toLowerCase() !== 'header') continue;
    const filename = String(entry?.filename || '').trim();
    if (!filename) continue;
    return { filename: filename.slice(0, 240), mimeType: '', size: 0 };
  }
  return null;
}

function normalizeExternalContactClearableText(value, label, maximum) {
  // Explicit null or "" clears the field. Omitted keys are handled by the caller.
  if (value === null) return '';
  if (typeof value !== 'string') throw httpError(400, `${label} must be text.`);
  const text = value.trim();
  if (text.length > maximum) throw httpError(400, `${label} is too long.`);
  if (/[\u0000-\u001f\u007f]/.test(text)) throw httpError(400, `${label} contains invalid characters.`);
  return text;
}

export function validateExternalTemplateContact(value) {
  if (value === undefined || value === null) return null;
  if (!isPlainObject(value)) throw httpError(400, 'Contact must be an object.');
  rejectUnknownKeys(value, new Set(['displayName', 'name', 'company', 'tags']), 'contact');
  if (!Object.keys(value).length) throw httpError(400, 'Provide at least one contact field.');
  if (value.displayName !== undefined && value.name !== undefined) {
    const left = normalizeExternalContactClearableText(value.displayName, 'Contact name', 120);
    const right = normalizeExternalContactClearableText(value.name, 'Contact name', 120);
    if (left !== right) throw httpError(400, 'Display name and name must match when both are supplied.');
  }
  const contact = {};
  const suppliedName = value.displayName === undefined ? value.name : value.displayName;
  if (suppliedName !== undefined) {
    // Empty string or null clears the stored display name on create/update.
    contact.displayName = normalizeExternalContactClearableText(suppliedName, 'Contact name', 120);
  }
  if (value.company !== undefined) {
    contact.company = normalizeExternalContactClearableText(value.company, 'Company', 160);
  }
  if (value.tags !== undefined) {
    // null or [] clears tags; omitted tags keep the existing list.
    contact.tags = value.tags === null ? [] : validateContactTags(value.tags);
  }
  return contact;
}

async function externalContactUpdateStatements(env, workspaceId, identity, contact, now) {
  if (!contact) return [];
  const existing = await env.DB.prepare(`SELECT display_name,company,tags_json FROM contacts
    WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, identity.contactId).first();
  if (!existing) return [];
  const displayName = contact.displayName !== undefined ? contact.displayName : String(existing.display_name || '');
  const company = contact.company !== undefined ? contact.company : String(existing.company || '');
  const tags = contact.tags !== undefined ? contact.tags : storedContactTags(existing.tags_json);
  const statements = [
    env.DB.prepare(`UPDATE contacts SET display_name=?3,company=?4,tags_json=?5,updated_at=?6
      WHERE contact_id=?1 AND workspace_id=?2`)
      .bind(identity.contactId, workspaceId, displayName, company, JSON.stringify(tags), now)
  ];
  if (contact.displayName !== undefined) {
    statements.push(
      // Match admin contact PATCH: one conversation per contact, so identity
      // labels stay in sync across every channel route for this person.
      env.DB.prepare(`UPDATE channel_identities SET display_name=?3
        WHERE contact_id=?1 AND workspace_id=?2`)
        .bind(identity.contactId, workspaceId, displayName),
      env.DB.prepare(`UPDATE contact_identities SET display_name=?4,updated_at=?5
        WHERE contact_id=?1 AND workspace_id=?2 AND identity_id=?3`)
        .bind(identity.contactId, workspaceId, identity.identityId, displayName, now)
    );
  }
  if (contact.displayName !== undefined || contact.tags !== undefined) {
    // Conversations are unique per contact (not per channel). Filtering by
    // channel_id left inbox subject/tags stale when the thread's last route
    // differed from the template send channelId.
    statements.push(
      env.DB.prepare(`UPDATE conversations SET
          subject=CASE WHEN ?3=1 THEN ?4 ELSE subject END,
          tags_json=CASE WHEN ?5=1 THEN ?6 ELSE tags_json END,
          updated_at=?7
        WHERE workspace_id=?1 AND contact_id=?2`)
        .bind(workspaceId, identity.contactId,
          contact.displayName !== undefined ? 1 : 0, displayName,
          contact.tags !== undefined ? 1 : 0, JSON.stringify(tags), now)
    );
  }
  return statements;
}

async function resolveExternalWhatsAppChannel(env, principal, channelId) {
  const channel = await getChannel(env, channelId, 'whatsapp_cloud', principal.workspaceId);
  if (!channel) throw apiError(404, 'channel_not_found', 'WhatsApp channel not found.');
  if (!channel.config?.phoneNumberId) {
    throw apiError(409, 'channel_not_ready', 'The WhatsApp channel is missing its Phone Number ID.');
  }
  const accessToken = await env.DB.prepare(`SELECT 1 FROM channel_credentials
    WHERE workspace_id=?1 AND channel_id=?2 AND credential_key='accessToken'`)
    .bind(principal.workspaceId, channel.channelId).first();
  if (!accessToken) throw apiError(409, 'channel_not_ready', 'The WhatsApp channel is missing its access token.');
  if (!/^\d{5,40}$/.test(String(channel.config?.wabaId || '').trim())) {
    throw apiError(409, 'channel_not_ready', 'The WhatsApp channel is missing its WhatsApp Business Account ID.');
  }
  return channel;
}

function externalTemplateView(template) {
  return {
    templateId: template.templateId,
    name: template.name,
    language: template.language,
    status: template.status,
    category: template.category,
    components: template.components,
    variables: template.variables
  };
}

async function listExternalWhatsAppTemplates(env, url, principal, requestId) {
  const channelId = cleanId(url.searchParams.get('channelId'), 'Channel ID');
  const channel = await resolveExternalWhatsAppChannel(env, principal, channelId);
  let result;
  try {
    if (url.searchParams.get('refresh') === '1') {
      result = await listWhatsAppChannelTemplates(env, channel, {
        approvedOnly: false,
        includeMetadata: true,
        forceRefresh: true
      });
      await replaceStoredWhatsAppTemplates(env, channel, result.items);
    }
  } catch (error) {
    throw mapExternalTemplateLookupError(error);
  }
  const saved = await listStoredWhatsAppTemplates(env, principal.workspaceId, {
    wabaId: String(channel.config?.wabaId || '').trim()
  });
  const items = saved || result?.items || [];
  await auditApiKey(env, principal, 'list_templates', 'channel', channel.channelId, {
    count: items.length, truncated: Boolean(result?.truncated)
  });
  return json({
    status: true,
    channelId: channel.channelId,
    items: items.map(externalTemplateView),
    truncated: Boolean(result?.truncated),
    requestId
  });
}

async function fetchExternalWhatsAppTemplate(env, url, principal, requestId, templateName) {
  const channelId = cleanId(url.searchParams.get('channelId'), 'Channel ID');
  const name = cleanRequired(templateName, 'Template name', 512);
  if (!/^[a-z0-9_]+$/.test(name)) {
    throw apiError(400, 'invalid_template_name', 'Template name may contain only lowercase letters, numbers, and underscores.');
  }
  let language = '';
  if (url.searchParams.get('language') !== null) {
    language = cleanRequired(url.searchParams.get('language'), 'Template language code', 35);
    if (!/^[A-Za-z]{2,3}(?:_[A-Za-z0-9]{2,8})?$/.test(language)) {
      throw apiError(400, 'invalid_template_language', 'Template language code is invalid.');
    }
  }
  const channel = await resolveExternalWhatsAppChannel(env, principal, channelId);
  const saved = await listStoredWhatsAppTemplates(env, principal.workspaceId, {
    wabaId: String(channel.config?.wabaId || '').trim()
  });
  let items = (saved || []).filter(item => item.name === name && (!language || item.language.code === language));
  if (!items.length) {
    try {
      items = await listWhatsAppTemplatesByName(env, channel, name);
    } catch (error) {
      throw mapExternalTemplateLookupError(error);
    }
    if (language) items = items.filter(item => item.language.code === language);
    for (const item of items) await upsertStoredWhatsAppTemplate(env, channel, item);
  }
  if (!items.length) throw apiError(404, 'template_not_found', 'Template not found for this WhatsApp channel.');
  await auditApiKey(env, principal, 'fetch_template', 'channel', channel.channelId, {
    templateName: name, language, count: items.length
  });
  return json({
    status: true,
    channelId: channel.channelId,
    name,
    ...(language ? { language } : {}),
    items: items.map(externalTemplateView),
    requestId
  });
}

function mapExternalTemplateLookupError(error) {
  const status = Number(error?.status) || 500;
  if (status === 409) return apiError(409, 'channel_not_ready', cleanError(error));
  if (status === 422) return apiError(422, 'provider_rejected', cleanError(error));
  if (status === 502) return apiError(502, 'provider_unavailable', cleanError(error));
  if (status >= 400 && status < 500) return apiError(status, error?.code || 'invalid_request', cleanError(error));
  return error;
}

export function validateWhatsAppTemplate(value) {
  if (!isPlainObject(value)) throw httpError(400, 'Template must be an object.');
  rejectUnknownKeys(value, new Set(['name', 'language', 'components']), 'template');
  const name = cleanRequired(value.name, 'Template name', 512);
  if (!/^[a-z0-9_]+$/.test(name)) throw httpError(400, 'Template name may contain only lowercase letters, numbers, and underscores.');
  if (!isPlainObject(value.language)) throw httpError(400, 'Template language must be an object.');
  rejectUnknownKeys(value.language, new Set(['code', 'policy']), 'template language');
  const code = cleanRequired(value.language.code, 'Template language code', 35);
  if (!/^[A-Za-z]{2,3}(?:_[A-Za-z]{2})?$/.test(code)) throw httpError(400, 'Template language code is invalid.');
  const language = { code };
  if (value.language.policy !== undefined) language.policy = cleanRequired(value.language.policy, 'Template language policy', 40);
  const components = value.components === undefined ? [] : value.components;
  if (!Array.isArray(components) || components.length > 50) throw httpError(400, 'Template components must be an array with no more than 50 items.');
  const state = { nodes: 0 };
  const normalizedComponents = components.map((component, index) => {
    if (!isPlainObject(component)) throw httpError(400, `Template component ${index} must be an object.`);
    const normalized = normalizeBoundedJson(component, state, 0, `template.components[${index}]`);
    const type = String(normalized.type || '').trim().toLowerCase();
    if (!type || type.length > 40 || !/^[a-z_]+$/.test(type)) throw httpError(400, `Template component ${index} has an invalid type.`);
    normalized.type = type;
    return normalized;
  });
  return { name, language, components: normalizedComponents };
}

export function buildWhatsAppTemplatePayload(recipient, template, messageId = '') {
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: normalizeWhatsAppRecipient(recipient),
    type: 'template',
    template: validateWhatsAppTemplate(template)
  };
  if (messageId) payload.biz_opaque_callback_data = String(messageId).slice(0, 512);
  return payload;
}

function normalizeBoundedJson(value, state, depth, path) {
  state.nodes++;
  if (state.nodes > 1500) throw httpError(400, 'Template payload has too many values.');
  if (depth > 12) throw httpError(400, 'Template payload is nested too deeply.');
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw httpError(400, `${path} contains an invalid number.`);
    return value;
  }
  if (typeof value === 'string') {
    if (value.length > 4096) throw httpError(400, `${path} contains text longer than 4096 characters.`);
    return value;
  }
  if (Array.isArray(value)) {
    if (value.length > 100) throw httpError(400, `${path} contains too many items.`);
    return value.map((item, index) => normalizeBoundedJson(item, state, depth + 1, `${path}[${index}]`));
  }
  if (!isPlainObject(value)) throw httpError(400, `${path} contains an unsupported value.`);
  const result = {};
  for (const [key, item] of Object.entries(value)) {
    if (['__proto__', 'prototype', 'constructor'].includes(key)) throw httpError(400, `${path} contains a forbidden key.`);
    if (key.length > 100) throw httpError(400, `${path} contains a key that is too long.`);
    const normalized = normalizeBoundedJson(item, state, depth + 1, `${path}.${key}`);
    if (key === 'link') validatePublicHttpsMediaUrl(normalized, path);
    result[key] = normalized;
  }
  return result;
}

function validatePublicHttpsMediaUrl(value, path) {
  if (typeof value !== 'string' || value.length > 4096) throw httpError(400, `${path}.link must be an HTTPS URL.`);
  let url;
  try { url = new URL(value); } catch { throw httpError(400, `${path}.link must be an HTTPS URL.`); }
  if (url.protocol !== 'https:' || url.username || url.password) throw httpError(400, `${path}.link must be a public HTTPS URL without credentials.`);
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (isPrivateHostname(host)) throw httpError(400, `${path}.link must not use a local or private host.`);
}

function isPrivateHostname(host) {
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host === '0.0.0.0' || host === '::1') return true;
  const match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (match) {
    const octets = match.slice(1).map(Number);
    if (octets.some(value => value > 255)) return true;
    return octets[0] === 0 || octets[0] === 10 || octets[0] === 127 ||
      (octets[0] === 169 && octets[1] === 254) || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
      (octets[0] === 192 && octets[1] === 168);
  }
  return /^(fc|fd|fe8|fe9|fea|feb)/i.test(host);
}

function rejectUnknownKeys(value, allowed, label) {
  const unknown = Object.keys(value).find(key => !allowed.has(key));
  if (unknown) throw httpError(400, `Unsupported ${label} field: ${unknown}.`);
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function cleanOptionalText(value, label, maximum) {
  if (typeof value !== 'string') throw httpError(400, `${label} must be text.`);
  const text = value.trim();
  if (text.length > maximum) throw httpError(400, `${label} is too long.`);
  if (/[\u0000-\u001f\u007f]/.test(text)) throw httpError(400, `${label} contains invalid characters.`);
  return text;
}

function outboundSenderAttribution(principal) {
  if (principal?.apiKeyId) return { login: 'API', name: 'API' };
  const email = String(principal?.user?.email || '').trim().slice(0, 254);
  const displayName = String(principal?.user?.displayName || '').trim().slice(0, 120);
  if (email && email !== 'emergency-recovery') {
    return { login: email, name: displayName || email.slice(0, 120) };
  }
  if (principal?.authType === 'recovery' || displayName === 'Emergency recovery') {
    return { login: 'emergency-recovery', name: displayName || 'Emergency recovery' };
  }
  if (principal?.user || principal?.authType) {
    return { login: email || 'agent', name: displayName || 'Agent' };
  }
  return { login: 'API', name: 'API' };
}

function outboundSenderLabel(principal) {
  return outboundSenderAttribution(principal).name;
}

/** Fixed attribution for history imports (Interakt now; Wati/AiSensy later). */
function importSourceSenderAttribution(source) {
  const normalized = String(source || '').trim().toLowerCase();
  if (normalized === INTERAKT_SOURCE) return { login: 'Interakt', name: 'Interakt' };
  return { login: '', name: '' };
}

function whatsappBusinessAppSenderAttribution() {
  return { login: 'whatsapp_business', name: 'WhatsApp Business' };
}

function cleanPreviewText(value, maximum) {
  if (typeof value !== 'string') throw httpError(400, 'Preview text must be text.');
  const text = value.replace(/\r\n?/g, '\n').replace(/\t/g, ' ').trim();
  if (text.length > maximum) throw httpError(400, 'Preview text is too long.');
  if (/[\u0000-\u0009\u000b-\u001f\u007f]/.test(text)) throw httpError(400, 'Preview text contains invalid characters.');
  return text;
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (isPlainObject(value)) return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  return JSON.stringify(value);
}

async function readExternalJson(request) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().includes('application/json')) {
    throw apiError(415, 'unsupported_media_type', 'Content-Type must be application/json.');
  }
  const raw = await readBoundedText(request, MAX_EXTERNAL_JSON_BODY);
  try { return JSON.parse(raw); } catch { throw apiError(400, 'invalid_json', 'Invalid JSON body.'); }
}

async function auditApiKey(env, principal, action, targetType, targetId, details) {
  await env.DB.prepare(`INSERT INTO audit_log
      (audit_id,actor,action,target_type,target_id,details_json,timestamp,workspace_id,actor_user_id,actor_email)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,'',?2)`)
    .bind(crypto.randomUUID(), `api-key:${principal.keyPrefix}`, action, targetType, targetId,
      JSON.stringify(details || {}), new Date().toISOString(), principal.workspaceId).run();
}

function apiError(status, code, message) {
  const error = httpError(status, message);
  error.code = code;
  return error;
}

async function handleWhatsAppAppWebhook(request, env, ctx) {
  const expected = metaWhatsAppAppVerifyToken(env);
  if (request.method === 'GET') {
    const url = new URL(request.url);
    if (url.searchParams.get('hub.mode') === 'subscribe' && expected
      && timingSafeEqual(url.searchParams.get('hub.verify_token') || '', expected)) {
      return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  const raw = await readBoundedText(request, MAX_RAW_PAYLOAD);
  const appSecret = String(env.META_APP_SECRET || '').trim();
  if (!appSecret) return json({ ok: false, error: 'Webhook secret is not configured.' }, 503);
  if (!await verifyMetaSignature(raw, request.headers.get('X-Hub-Signature-256') || '', appSecret)) {
    return json({ ok: false, error: 'Invalid signature.' }, 401);
  }
  const payload = safeJsonParse(raw, null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  const normalized = normalizeWhatsApp(payload);
  if (!normalized.phoneNumberIds.length) return json({ ok: true, received: 0, routed: 0 });
  let received = 0;
  let routed = 0;
  for (const phoneNumberId of normalized.phoneNumberIds) {
    const channel = await findWhatsAppChannelByPhoneNumberId(env, phoneNumberId);
    if (!channel) continue;
    routed++;
    const channelResponse = await handleWhatsAppWebhook(
      new Request(`https://api.chat.helixcer.com/webhooks/whatsapp/${encodeURIComponent(channel.channelId)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Hub-Signature-256': request.headers.get('X-Hub-Signature-256') || ''
        },
        body: raw
      }),
      env,
      channel.channelId,
      ctx
    );
    if (channelResponse.ok) {
      const body = await channelResponse.json().catch(() => ({}));
      received += Number(body.received || 0);
    }
  }
  return json({ ok: true, received, routed });
}

async function findWhatsAppChannelByPhoneNumberId(env, phoneNumberId) {
  const id = String(phoneNumberId || '').trim();
  if (!/^\d{5,40}$/.test(id)) return null;
  const row = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled,
      capabilities_json,config_json,secret_key,workspace_id
    FROM channels
    WHERE enabled=1 AND provider_type='whatsapp_cloud'
      AND json_extract(config_json,'$.phoneNumberId')=?1
    ORDER BY updated_at DESC
    LIMIT 1`).bind(id).first();
  if (!row) return null;
  return {
    channelId: row.channel_id,
    name: row.name,
    connectorType: logicalConnectorType(row),
    capabilities: safeJsonParse(row.capabilities_json, []),
    config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key,
    workspaceId: row.workspace_id
  };
}

async function handleWhatsAppWebhook(request, env, channelId, ctx) {
  const channel = await getChannel(env, channelId, 'whatsapp_cloud');
  if (!channel) return json({ ok: false, error: 'Unknown or disabled channel.' }, 404);
  const credentials = await readChannelCredentials(env, channel);
  if (request.method === 'GET') {
    const url = new URL(request.url);
    const expected = credentials.verifyToken;
    if (url.searchParams.get('hub.mode') === 'subscribe' && expected && timingSafeEqual(url.searchParams.get('hub.verify_token') || '', expected)) {
      await updateChannelRuntimeConfig(env, channel, { webhookVerifiedAt: new Date().toISOString() });
      await broadcast(env, channel.workspaceId, { type: 'channel.updated', channelId });
      return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  const raw = await readBoundedText(request, MAX_RAW_PAYLOAD);
  const appSecret = credentials.appSecret;
  if (!appSecret) return json({ ok: false, error: 'Webhook secret is not configured.' }, 503);
  if (!await verifyMetaSignature(raw, request.headers.get('X-Hub-Signature-256') || '', appSecret)) {
    return json({ ok: false, error: 'Invalid signature.' }, 401);
  }
  const payload = safeJsonParse(raw, null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  const normalized = normalizeWhatsApp(payload);
  const expectedPhoneNumberId = String(channel.config?.phoneNumberId || '');
  const hasEvents = normalized.messages.length > 0 || normalized.statuses.length > 0
    || normalized.echoes.length > 0 || normalized.historyChunks.length > 0
    || normalized.contactSyncs.length > 0;
  if (hasEvents && (!expectedPhoneNumberId || normalized.phoneNumberIds.length === 0 ||
      normalized.phoneNumberIds.some(id => id !== expectedPhoneNumberId))) {
    return json({ ok: false, error: 'Webhook phone number does not match this channel.' }, 403);
  }
  let received = 0;
  let echoes = 0;
  let historyImported = 0;
  let contactsSynced = 0;
  let latestInbound = null;
  const statusChanges = [];
  // Apply WhatsApp Business address-book names before history/message ingest.
  if (normalized.contactSyncs.length) {
    contactsSynced = await ingestWhatsAppCoexistenceContacts(env, channel, normalized.contactSyncs);
  }
  for (const event of normalized.messages) {
    const stored = await storeLiveInbound(env, channel, event, payload, ctx);
    if (stored) {
      received++;
      latestInbound = stored;
      await broadcastStoredInbound(env, channel, stored);
    }
  }
  for (const event of normalized.echoes) {
    const stored = await storeWhatsAppBusinessAppEcho(env, channel, event, payload);
    if (stored) {
      echoes++;
      await broadcastStoredInbound(env, channel, stored);
    }
  }
  if (normalized.historyChunks.length) {
    historyImported = await ingestWhatsAppCoexistenceHistory(env, channel, normalized.historyChunks, payload);
  }
  for (const status of normalized.statuses) {
    statusChanges.push(...await applyProviderStatus(env, channel.workspaceId, channel.channelId, status, payload));
  }
  const receivedAt = new Date().toISOString();
  await updateChannelRuntimeConfig(env, channel, {
    lastWebhookAt: receivedAt,
    webhookVerifiedAt: channel.config?.webhookVerifiedAt || receivedAt
  });
  await broadcastMessageStatusChanges(env, channel.workspaceId, statusChanges);
  if (received || echoes || historyImported || contactsSynced || normalized.statuses.length) {
    await broadcast(env, channel.workspaceId, {
      type: 'webhook.received', channelId, received, echoes, historyImported, contactsSynced,
      statuses: normalized.statuses.length, granular: true
    });
  }
  return json({
    ok: true, received, echoes, historyImported, contactsSynced, statuses: normalized.statuses.length
  });
}

async function handleGenericWebhook(request, env, channelId, ctx) {
  const channel = await getChannel(env, channelId, 'generic_http');
  if (!channel) return json({ ok: false, error: 'Unknown or disabled channel.' }, 404);
  const expected = env[`${secretPrefix(channel.secretKey)}_WEBHOOK_TOKEN`];
  if (!expected || !timingSafeEqual(request.headers.get('X-Webhook-Token') || '', expected)) return json({ ok: false, error: 'Invalid webhook token.' }, 401);
  const payload = safeJsonParse(await readBoundedText(request, MAX_RAW_PAYLOAD), null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  const mapping = channel.config?.inboundMapping || {};
  const events = normalizeGeneric(payload, mapping);
  const statuses = normalizeGenericStatuses(payload, mapping);
  let received = 0;
  let latestInbound = null;
  for (const event of events) {
    const stored = await storeLiveInbound(env, channel, event, payload, ctx);
    if (stored) {
      received++;
      latestInbound = stored;
      await broadcastStoredInbound(env, channel, stored);
    }
  }
  let updatedStatuses = 0;
  const statusChanges = [];
  for (const status of statuses) {
    const changes = await applyProviderStatus(env, channel.workspaceId, channel.channelId, status, payload);
    updatedStatuses += changes.length;
    statusChanges.push(...changes);
  }
  await broadcastMessageStatusChanges(env, channel.workspaceId, statusChanges);
  if (received || updatedStatuses) {
    await broadcast(env, channel.workspaceId, {
      type: 'webhook.received', channelId, received, statuses: updatedStatuses, granular: true
    });
  }
  return json({ ok: true, received });
}

async function handleTelegramWebhook(request, env, channelId, ctx) {
  const channel = await getChannel(env, channelId, 'telegram');
  if (!channel) return json({ ok: false, error: 'Unknown or disabled channel.' }, 404);
  const credentials = await readChannelCredentials(env, channel);
  const expected = credentials.webhookSecret;
  if (!expected || !timingSafeEqual(request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '', expected)) {
    return json({ ok: false, error: 'Invalid webhook token.' }, 401);
  }
  const payload = safeJsonParse(await readBoundedText(request, MAX_RAW_PAYLOAD), null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  const event = normalizeTelegram(payload);
  const storedInbound = event ? await storeLiveInbound(env, channel, event, payload, ctx) : null;
  const received = storedInbound ? 1 : 0;
  await updateChannelRuntimeConfig(env, channel, { lastWebhookAt: new Date().toISOString() });
  if (storedInbound) await broadcastStoredInbound(env, channel, storedInbound);
  if (received) await broadcast(env, channel.workspaceId, {
    type: 'webhook.received', channelId, received, statuses: 0, granular: true
  });
  return json({ ok: true, received });
}

async function handleInstagramWebhook(request, env, channelId, ctx) {
  const channel = await getChannel(env, channelId, 'instagram');
  if (!channel) return json({ ok: false, error: 'Unknown or disabled channel.' }, 404);
  const credentials = await readChannelCredentials(env, channel);
  if (request.method === 'GET') {
    const url = new URL(request.url);
    const expected = credentials.verifyToken;
    if (url.searchParams.get('hub.mode') === 'subscribe' && expected &&
        timingSafeEqual(url.searchParams.get('hub.verify_token') || '', expected)) {
      await updateChannelRuntimeConfig(env, channel, { webhookVerifiedAt: new Date().toISOString() });
      await broadcast(env, channel.workspaceId, { type: 'channel.updated', channelId });
      return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  const raw = await readBoundedText(request, MAX_RAW_PAYLOAD);
  if (!credentials.appSecret) return json({ ok: false, error: 'Webhook secret is not configured.' }, 503);
  if (!await verifyMetaSignature(raw, request.headers.get('X-Hub-Signature-256') || '', credentials.appSecret)) {
    return json({ ok: false, error: 'Invalid signature.' }, 401);
  }
  const payload = safeJsonParse(raw, null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  const normalized = normalizeInstagram(payload);
  const expectedAccountId = String(channel.config?.instagramAccountId || '');
  const hasEvents = normalized.messages.length || normalized.statuses.length || normalized.watermarkStatuses.length;
  if (hasEvents && (!expectedAccountId || normalized.recipientIds.length === 0 ||
      normalized.recipientIds.some(id => id !== expectedAccountId))) {
    return json({ ok: false, error: 'Webhook Instagram account does not match this channel.' }, 403);
  }
  await enrichInstagramDisplayNames(env, channel, credentials, normalized.messages);
  let received = 0;
  let latestInbound = null;
  for (const event of normalized.messages) {
    const stored = await storeLiveInbound(env, channel, event, payload, ctx);
    if (stored) {
      received++;
      latestInbound = stored;
      await broadcastStoredInbound(env, channel, stored);
    }
  }
  let updatedStatuses = 0;
  const statusChanges = [];
  for (const status of normalized.statuses) {
    const changes = await applyProviderStatus(env, channel.workspaceId, channel.channelId, status, payload);
    updatedStatuses += changes.length;
    statusChanges.push(...changes);
  }
  for (const status of normalized.watermarkStatuses) {
    const changes = await applyProviderWatermarkStatus(env, channel.workspaceId, channel.channelId, status, payload);
    updatedStatuses += changes.length;
    statusChanges.push(...changes);
  }
  await refreshInstagramPlaceholderProfiles(env, channel, credentials,
    instagramCustomerIds(payload, expectedAccountId)).catch(() => {});
  await updateChannelRuntimeConfig(env, channel, { lastWebhookAt: new Date().toISOString() });
  await broadcastMessageStatusChanges(env, channel.workspaceId, statusChanges);
  if (received || updatedStatuses) {
    await broadcast(env, channel.workspaceId, {
      type: 'webhook.received', channelId, received, statuses: updatedStatuses, granular: true
    });
  }
  return json({ ok: true, received });
}

async function handleInstagramSharedAppWebhook(request, env, ctx) {
  const appId = instagramMetaAppId(env);
  const expected = metaInstagramAppVerifyToken(env);
  if (!appId || !expected) {
    return json({ ok: false, error: 'Instagram app webhook is not configured.' }, 503);
  }

  if (request.method === 'GET') {
    const url = new URL(request.url);
    if (url.searchParams.get('hub.mode') === 'subscribe'
      && timingSafeEqual(url.searchParams.get('hub.verify_token') || '', expected)) {
      const channels = await findInstagramAppChannels(env, appId);
      const verifiedAt = new Date().toISOString();
      for (const channel of channels) {
        await updateChannelRuntimeConfig(env, channel, { webhookVerifiedAt: verifiedAt });
        await broadcast(env, channel.workspaceId, { type: 'channel.updated', channelId: channel.channelId });
      }
      return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }

  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  const raw = await readBoundedText(request, MAX_RAW_PAYLOAD);
  const appSecret = instagramMetaAppSecret(env);
  if (!appSecret) return json({ ok: false, error: 'Webhook secret is not configured.' }, 503);
  if (!await verifyMetaSignature(raw, request.headers.get('X-Hub-Signature-256') || '', appSecret)) {
    return json({ ok: false, error: 'Invalid signature.' }, 401);
  }
  const payload = safeJsonParse(raw, null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  return await deliverInstagramAppWebhookPayload(env, ctx, appId, raw, payload, {
    signatureAlreadyVerified: true
  });
}

async function handleInstagramAppWebhook(request, env, requestedAppId, ctx) {
  const appId = cleanMetaIdentifier(requestedAppId, 'Meta App ID');
  const channels = await findInstagramAppChannels(env, appId);
  if (!channels.length) return json({ ok: false, error: 'Unknown Instagram app webhook.' }, 404);

  if (request.method === 'GET') {
    const url = new URL(request.url);
    if (url.searchParams.get('hub.mode') !== 'subscribe') return new Response('Forbidden', { status: 403 });
    const supplied = url.searchParams.get('hub.verify_token') || '';
    const sharedToken = usesSharedInstagramAppWebhook(env, { appId })
      ? metaInstagramAppVerifyToken(env)
      : '';
    const matches = [];
    for (const channel of channels) {
      const credentials = await readChannelCredentials(env, channel);
      const channelToken = credentials.verifyToken || '';
      if ((channelToken && timingSafeEqual(supplied, channelToken))
        || (sharedToken && timingSafeEqual(supplied, sharedToken))) {
        matches.push(channel);
      }
    }
    if (!matches.length) return new Response('Forbidden', { status: 403 });
    const verifiedAt = new Date().toISOString();
    for (const channel of matches) {
      await updateChannelRuntimeConfig(env, channel, { webhookVerifiedAt: verifiedAt });
      await broadcast(env, channel.workspaceId, { type: 'channel.updated', channelId: channel.channelId });
    }
    return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
  }

  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  const raw = await readBoundedText(request, MAX_RAW_PAYLOAD);
  const payload = safeJsonParse(raw, null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  return await deliverInstagramAppWebhookPayload(env, ctx, appId, raw, payload, {
    signatureHeader: request.headers.get('X-Hub-Signature-256') || ''
  });
}

async function deliverInstagramAppWebhookPayload(env, ctx, appId, raw, payload, options = {}) {
  const channels = await findInstagramAppChannels(env, appId);
  if (!channels.length) return json({ ok: false, error: 'Unknown Instagram app webhook.' }, 404);
  const groups = partitionInstagramAppPayload(payload);
  const channelsByAccount = new Map();
  for (const channel of channels) {
    const accountId = String(channel.config?.instagramAccountId || '');
    if (!channelsByAccount.has(accountId)) channelsByAccount.set(accountId, []);
    channelsByAccount.get(accountId).push(channel);
  }
  const routes = [];
  for (const [accountId, groupedPayload] of groups) {
    const matches = channelsByAccount.get(accountId) || [];
    if (!matches.length) throw httpError(404, 'No enabled Instagram connection matches this app webhook.');
    if (matches.length !== 1) throw httpError(409, 'Instagram app webhook routing is ambiguous.');
    routes.push({ accountId, payload: groupedPayload, channel: matches[0] });
  }

  if (!options.signatureAlreadyVerified) {
    const suppliedSignature = options.signatureHeader || '';
    for (const route of routes) {
      const credentials = await readChannelCredentials(env, route.channel);
      if (!credentials.appSecret || !await verifyMetaSignature(raw, suppliedSignature, credentials.appSecret)) {
        return json({ ok: false, error: 'Invalid signature.' }, 401);
      }
    }
  }

  let received = 0;
  const now = new Date().toISOString();
  for (const route of routes) {
    const normalized = normalizeInstagram(route.payload);
    if (normalized.recipientIds.some(id => id !== route.accountId)) {
      throw httpError(400, 'Instagram app webhook account routing is inconsistent.');
    }
    const credentials = await readChannelCredentials(env, route.channel);
    await enrichInstagramDisplayNames(env, route.channel, credentials, normalized.messages);
    let channelReceived = 0;
    let latestInbound = null;
    for (const event of normalized.messages) {
      const stored = await storeLiveInbound(env, route.channel, event, route.payload, ctx);
      if (stored) {
        received++;
        channelReceived++;
        latestInbound = stored;
        await broadcastStoredInbound(env, route.channel, stored);
      }
    }
    let channelStatuses = 0;
    const statusChanges = [];
    for (const status of normalized.statuses) {
      const changes = await applyProviderStatus(env, route.channel.workspaceId, route.channel.channelId, status, route.payload);
      channelStatuses += changes.length;
      statusChanges.push(...changes);
    }
    for (const status of normalized.watermarkStatuses) {
      const changes = await applyProviderWatermarkStatus(env, route.channel.workspaceId, route.channel.channelId, status, route.payload);
      channelStatuses += changes.length;
      statusChanges.push(...changes);
    }
    await refreshInstagramPlaceholderProfiles(env, route.channel, credentials,
      instagramCustomerIds(route.payload, route.accountId)).catch(() => {});
    await updateChannelRuntimeConfig(env, route.channel, {
      lastWebhookAt: now,
      webhookVerifiedAt: route.channel.config?.webhookVerifiedAt || now
    });
    await broadcastMessageStatusChanges(env, route.channel.workspaceId, statusChanges);
    if (channelReceived || channelStatuses) {
      await broadcast(env, route.channel.workspaceId, {
        type: 'webhook.received', channelId: route.channel.channelId, received: channelReceived,
        statuses: channelStatuses, granular: true
      });
    }
  }
  return json({ ok: true, received, channels: routes.length });
}

async function handleFacebookMessengerWebhook(request, env, channelId, ctx) {
  const channel = await getChannel(env, channelId, 'facebook_messenger');
  if (!channel) return json({ ok: false, error: 'Unknown or disabled channel.' }, 404);
  const credentials = await readChannelCredentials(env, channel);
  if (request.method === 'GET') {
    const url = new URL(request.url);
    const expected = credentials.verifyToken;
    if (url.searchParams.get('hub.mode') === 'subscribe' && expected &&
        timingSafeEqual(url.searchParams.get('hub.verify_token') || '', expected)) {
      await updateChannelRuntimeConfig(env, channel, { webhookVerifiedAt: new Date().toISOString() });
      await broadcast(env, channel.workspaceId, { type: 'channel.updated', channelId });
      return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  const raw = await readBoundedText(request, MAX_RAW_PAYLOAD);
  if (!credentials.appSecret) return json({ ok: false, error: 'Webhook secret is not configured.' }, 503);
  if (!await verifyMetaSignature(raw, request.headers.get('X-Hub-Signature-256') || '', credentials.appSecret)) {
    return json({ ok: false, error: 'Invalid signature.' }, 401);
  }
  const payload = safeJsonParse(raw, null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  const normalized = normalizeFacebookMessenger(payload);
  const expectedPageId = String(channel.config?.pageId || '');
  const hasEvents = normalized.messages.length || normalized.statuses.length || normalized.watermarkStatuses.length;
  if (hasEvents && (!expectedPageId || normalized.recipientIds.length === 0 ||
      normalized.recipientIds.some(id => id !== expectedPageId))) {
    return json({ ok: false, error: 'Webhook Facebook Page does not match this channel.' }, 403);
  }
  await enrichFacebookMessengerDisplayNames(env, channel, credentials, normalized.messages);
  let received = 0;
  let latestInbound = null;
  for (const event of normalized.messages) {
    const stored = await storeLiveInbound(env, channel, event, payload, ctx);
    if (stored) {
      received++;
      latestInbound = stored;
      await broadcastStoredInbound(env, channel, stored);
    }
  }
  let updatedStatuses = 0;
  const statusChanges = [];
  for (const status of normalized.statuses) {
    const changes = await applyProviderStatus(env, channel.workspaceId, channel.channelId, status, payload);
    updatedStatuses += changes.length;
    statusChanges.push(...changes);
  }
  for (const status of normalized.watermarkStatuses) {
    const changes = await applyProviderWatermarkStatus(env, channel.workspaceId, channel.channelId, status, payload);
    updatedStatuses += changes.length;
    statusChanges.push(...changes);
  }
  await refreshFacebookMessengerPlaceholderProfiles(env, channel, credentials,
    facebookMessengerCustomerIds(payload, expectedPageId)).catch(() => {});
  await updateChannelRuntimeConfig(env, channel, { lastWebhookAt: new Date().toISOString() });
  await broadcastMessageStatusChanges(env, channel.workspaceId, statusChanges);
  if (received || updatedStatuses) {
    await broadcast(env, channel.workspaceId, {
      type: 'webhook.received', channelId, received, statuses: updatedStatuses, granular: true
    });
  }
  return json({ ok: true, received });
}

async function handleFacebookMessengerSharedAppWebhook(request, env, ctx) {
  const appId = messengerMetaAppId(env);
  const expected = metaMessengerAppVerifyToken(env);
  if (!appId || !expected) {
    return json({ ok: false, error: 'Messenger app webhook is not configured.' }, 503);
  }

  if (request.method === 'GET') {
    const url = new URL(request.url);
    if (url.searchParams.get('hub.mode') === 'subscribe'
      && timingSafeEqual(url.searchParams.get('hub.verify_token') || '', expected)) {
      const channels = await findFacebookMessengerAppChannels(env, appId);
      const verifiedAt = new Date().toISOString();
      for (const channel of channels) {
        await updateChannelRuntimeConfig(env, channel, { webhookVerifiedAt: verifiedAt });
        await broadcast(env, channel.workspaceId, { type: 'channel.updated', channelId: channel.channelId });
      }
      return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
    }
    return new Response('Forbidden', { status: 403 });
  }

  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  const raw = await readBoundedText(request, MAX_RAW_PAYLOAD);
  const appSecret = messengerMetaAppSecret(env);
  if (!appSecret) return json({ ok: false, error: 'Webhook secret is not configured.' }, 503);
  if (!await verifyMetaSignature(raw, request.headers.get('X-Hub-Signature-256') || '', appSecret)) {
    return json({ ok: false, error: 'Invalid signature.' }, 401);
  }
  const payload = safeJsonParse(raw, null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  return await deliverFacebookMessengerAppWebhookPayload(env, ctx, appId, raw, payload, {
    signatureAlreadyVerified: true
  });
}

async function handleFacebookMessengerAppWebhook(request, env, requestedAppId, ctx) {
  const appId = cleanMetaIdentifier(requestedAppId, 'Meta App ID');
  const channels = await findFacebookMessengerAppChannels(env, appId);
  const sharedToken = usesSharedMessengerAppWebhook(env, { appId })
    ? metaMessengerAppVerifyToken(env)
    : '';

  if (request.method === 'GET') {
    const url = new URL(request.url);
    if (url.searchParams.get('hub.mode') !== 'subscribe') return new Response('Forbidden', { status: 403 });
    const supplied = url.searchParams.get('hub.verify_token') || '';
    const matches = [];
    for (const channel of channels) {
      const credentials = await readChannelCredentials(env, channel);
      const channelToken = credentials.verifyToken || '';
      if ((channelToken && timingSafeEqual(supplied, channelToken))
        || (sharedToken && timingSafeEqual(supplied, sharedToken))) {
        matches.push(channel);
      }
    }
    // Helixcer Meta app can verify the shared callback before any Page is linked.
    if (!matches.length && !(sharedToken && timingSafeEqual(supplied, sharedToken))) {
      return new Response('Forbidden', { status: 403 });
    }
    const verifiedAt = new Date().toISOString();
    for (const channel of matches) {
      await updateChannelRuntimeConfig(env, channel, { webhookVerifiedAt: verifiedAt });
      await broadcast(env, channel.workspaceId, { type: 'channel.updated', channelId: channel.channelId });
    }
    return new Response(url.searchParams.get('hub.challenge') || '', { status: 200 });
  }

  if (!channels.length) return json({ ok: false, error: 'Unknown Messenger app webhook.' }, 404);

  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed.' }, 405);
  const raw = await readBoundedText(request, MAX_RAW_PAYLOAD);
  const payload = safeJsonParse(raw, null);
  if (!payload) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  return await deliverFacebookMessengerAppWebhookPayload(env, ctx, appId, raw, payload, {
    signatureHeader: request.headers.get('X-Hub-Signature-256') || ''
  });
}

async function deliverFacebookMessengerAppWebhookPayload(env, ctx, appId, raw, payload, options = {}) {
  const channels = await findFacebookMessengerAppChannels(env, appId);
  if (!channels.length) return json({ ok: false, error: 'Unknown Messenger app webhook.' }, 404);
  const groups = partitionFacebookMessengerAppPayload(payload);
  const channelsByPage = new Map();
  for (const channel of channels) {
    const pageId = String(channel.config?.pageId || '');
    if (!channelsByPage.has(pageId)) channelsByPage.set(pageId, []);
    channelsByPage.get(pageId).push(channel);
  }
  const routes = [];
  for (const [pageId, groupedPayload] of groups) {
    const matches = channelsByPage.get(pageId) || [];
    if (!matches.length) throw httpError(404, 'No enabled Messenger connection matches this app webhook.');
    if (matches.length !== 1) throw httpError(409, 'Messenger app webhook routing is ambiguous.');
    routes.push({ pageId, payload: groupedPayload, channel: matches[0] });
  }

  if (!options.signatureAlreadyVerified) {
    const suppliedSignature = options.signatureHeader || '';
    for (const route of routes) {
      const credentials = await readChannelCredentials(env, route.channel);
      if (!credentials.appSecret || !await verifyMetaSignature(raw, suppliedSignature, credentials.appSecret)) {
        return json({ ok: false, error: 'Invalid signature.' }, 401);
      }
    }
  }

  let received = 0;
  const now = new Date().toISOString();
  for (const route of routes) {
    const normalized = normalizeFacebookMessenger(route.payload);
    if (normalized.recipientIds.some(id => id !== route.pageId)) {
      throw httpError(400, 'Messenger app webhook page routing is inconsistent.');
    }
    const credentials = await readChannelCredentials(env, route.channel);
    await enrichFacebookMessengerDisplayNames(env, route.channel, credentials, normalized.messages);
    let channelReceived = 0;
    let latestInbound = null;
    for (const event of normalized.messages) {
      const stored = await storeLiveInbound(env, route.channel, event, route.payload, ctx);
      if (stored) {
        received++;
        channelReceived++;
        latestInbound = stored;
        await broadcastStoredInbound(env, route.channel, stored);
      }
    }
    let channelStatuses = 0;
    const statusChanges = [];
    for (const status of normalized.statuses) {
      const changes = await applyProviderStatus(env, route.channel.workspaceId, route.channel.channelId, status, route.payload);
      channelStatuses += changes.length;
      statusChanges.push(...changes);
    }
    for (const status of normalized.watermarkStatuses) {
      const changes = await applyProviderWatermarkStatus(env, route.channel.workspaceId, route.channel.channelId, status, route.payload);
      channelStatuses += changes.length;
      statusChanges.push(...changes);
    }
    await refreshFacebookMessengerPlaceholderProfiles(env, route.channel, credentials,
      facebookMessengerCustomerIds(route.payload, route.pageId)).catch(() => {});
    await updateChannelRuntimeConfig(env, route.channel, { lastWebhookAt: now });
    await broadcastMessageStatusChanges(env, route.channel.workspaceId, statusChanges);
    if (channelReceived || channelStatuses) {
      await broadcast(env, route.channel.workspaceId, {
        type: 'webhook.received', channelId: route.channel.channelId, received: channelReceived,
        statuses: channelStatuses, granular: true
      });
    }
  }
  return json({ ok: true, received, channels: routes.length });
}

function scheduleInboundPush(ctx, env, channel, inbound) {
  const delivery = (async () => {
    if (await inboundMutedByCustomAutomation(env, channel, inbound)) return { muted: true };
    // Badge enrichment must never suppress the customer-message alert if the
    // aggregate query is temporarily unavailable.
    const unreadCount = await workspaceUnreadCount(env, channel.workspaceId).catch(() => 0);
    const notification = inboundPushNotification(channel, { ...inbound, unreadCount });
    return sendWorkspaceNotifications(env, channel.workspaceId, notification);
  })().catch(error => console.error('push_delivery_failed', {
    workspaceId: channel.workspaceId,
    channelId: channel.channelId,
    message: cleanError(error)
  }));
  if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(delivery);
}

async function inboundMutedByCustomAutomation(env, channel, inbound) {
  const workspaceId = channel?.workspaceId;
  const conversationId = inbound?.conversationId;
  if (!workspaceId || !conversationId) return false;
  try {
    const settings = await getAutomationSettings(env, workspaceId);
    const customForChannel = enabledCustomAutomationsForChannel(settings, channel?.channelId);
    if (!customForChannel.length) return false;
    let session = await getAutomationConversationSession(env, workspaceId, conversationId);
    if (!session) {
      session = await recoverAutomationSessionFromLastOutbound(env, {
        workspaceId,
        conversationId,
        customForChannel
      });
    }
    // Assigned chats are outside a new automation start, so later customer messages should notify.
    if (!session && await conversationHasAssignee(env, workspaceId, conversationId)) {
      return false;
    }
    return customAutomationShouldMuteInboundNotification({
      automations: customForChannel,
      inboundText: inboundMessageText(inbound),
      session
    });
  } catch (error) {
    console.warn('automation_notification_mute_check_failed', {
      workspaceId,
      conversationId,
      message: cleanError(error)
    });
    return false;
  }
}

function afterInboundStored(ctx, env, channel, inbound) {
  scheduleInboundPush(ctx, env, channel, inbound);
  scheduleAutomationReplies(ctx, env, channel, inbound);
  scheduleWhatsAppOptInPhrase(ctx, env, channel, inbound);
}

async function storeLiveInbound(env, channel, event, rawPayload, ctx = null) {
  const stored = await storeInbound(env, channel, event, rawPayload);
  if (!stored) return stored;
  // Start the reply before mark-read fanout and inbox broadcasts.
  if (ctx) afterInboundStored(ctx, env, channel, stored);
  await markInboundReadForCustomAutomation(env, channel, stored, ctx);
  return stored;
}

/**
 * A chat currently handled by custom automation should not stay unread.
 * Assigned member chats are left unread so the teammate still sees them.
 */
async function customAutomationOwnsInbound(env, channel, inbound) {
  const workspaceId = channel?.workspaceId;
  const conversationId = inbound?.conversationId;
  if (!workspaceId || !conversationId) return false;
  const settings = await getAutomationSettings(env, workspaceId);
  const customForChannel = enabledCustomAutomationsForChannel(settings, channel?.channelId);
  if (!customForChannel.length) return false;
  if (await conversationAssignedToActiveMember(env, workspaceId, conversationId)) return false;

  let session = await getAutomationConversationSession(env, workspaceId, conversationId);
  if (!session) {
    session = await recoverAutomationSessionFromLastOutbound(env, {
      workspaceId,
      conversationId,
      customForChannel
    });
  }
  if (session) {
    const owner = customForChannel.find((item) => String(item?.id || '') === String(session.automation_id || ''));
    return Boolean(owner);
  }

  // A new session starts only on an unassigned chat whose trigger matches.
  if (await conversationHasAssignee(env, workspaceId, conversationId)) return false;
  const inboundText = inboundMessageText(inbound);
  return customForChannel.some((item) => customAutomationTriggerMatches(item, inboundText));
}

async function markInboundReadForCustomAutomation(env, channel, inbound, ctx = null) {
  const workspaceId = channel?.workspaceId;
  const conversationId = inbound?.conversationId;
  if (!workspaceId || !conversationId) return null;
  try {
    if (!await customAutomationOwnsInbound(env, channel, inbound)) return null;
    const current = await env.DB.prepare(`SELECT unread_count FROM conversations
      WHERE conversation_id=?1 AND workspace_id=?2`)
      .bind(conversationId, workspaceId).first();
    if (!current) return null;
    const cleared = Number(current.unread_count || 0) > 0;
    const now = new Date().toISOString();
    if (cleared) {
      await env.DB.prepare(`UPDATE conversations SET unread_count=0, updated_at=?3
        WHERE conversation_id=?1 AND workspace_id=?2`)
        .bind(conversationId, workspaceId, now).run();
      const pushRead = (async () => {
        const unreadCount = await workspaceUnreadCount(env, workspaceId).catch(() => 0);
        await sendWorkspaceMobileConversationRead(env, workspaceId, {
          conversationId,
          unreadCount,
          readAt: now
        });
      })().catch((error) => console.warn('automation_mark_read_push_failed', {
        workspaceId,
        conversationId,
        message: cleanError(error)
      }));
      if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(pushRead);
      else await pushRead;
    }
    const conversation = await getConversationItem(env, workspaceId, conversationId);
    if (conversation && inbound && typeof inbound === 'object') inbound.conversation = conversation;
    return { conversation, cleared };
  } catch (error) {
    console.warn('automation_mark_read_failed', {
      workspaceId,
      conversationId,
      message: cleanError(error)
    });
    return null;
  }
}

function scheduleWhatsAppOptInPhrase(ctx, env, channel, inbound) {
  const work = applyWhatsAppOptInFromInbound(env, channel, inbound)
    .then(async (result) => {
      if (!result?.contactId) return;
      if (result.changed) {
        await broadcast(env, channel.workspaceId, {
          type: 'contact.updated',
          contactId: result.contactId,
          whatsappOptIn: result.whatsappOptIn
        });
      }
      const autoReplyText = String(result.autoReplyText || '').trim();
      const conversationId = String(result.conversationId || inbound?.conversationId || '').trim();
      if (!autoReplyText || !conversationId) return;
      const principal = {
        authType: 'message-opt-in',
        user: { userId: 'message-opt-in', email: '', displayName: 'Message Opt-In' },
        workspace: { workspaceId: channel.workspaceId }
      };
      const created = await createOutboundMessage(
        env,
        channel.workspaceId,
        conversationId,
        { text: autoReplyText },
        principal,
        crypto.randomUUID()
      );
      await broadcast(env, channel.workspaceId, {
        type: 'message.created',
        conversationId,
        messageId: created.message.messageId,
        message: created.message
      });
      await sendOrQueue(env, created.message.messageId);
    })
    .catch((error) => {
      console.error('whatsapp_opt_in_phrase_failed', {
        workspaceId: channel.workspaceId,
        channelId: channel.channelId,
        conversationId: inbound?.conversationId || '',
        message: cleanError(error)
      });
    });
  if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(work);
}

function scheduleAutomationReplies(ctx, env, channel, inbound) {
  const work = maybeRunAutomationReplies(env, channel, inbound).catch((error) => {
    console.error('automation_reply_failed', {
      workspaceId: channel.workspaceId,
      channelId: channel.channelId,
      conversationId: inbound?.conversationId || '',
      message: cleanError(error)
    });
  });
  if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(work);
}


function scheduleAssignmentPush(ctx, env, workspaceId, conversation, notify) {
  const membershipId = String(notify?.membershipId || '').trim();
  if (!membershipId) return;
  const delivery = (async () => {
    const notification = assignmentPushNotification(conversation, notify);
    return sendMembershipNotifications(env, workspaceId, membershipId, notification);
  })().catch(error => console.error('assignment_push_failed', {
    workspaceId,
    conversationId: conversation?.conversationId || '',
    membershipId,
    message: cleanError(error)
  }));
  if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(delivery);
}

export function assignmentPushNotification(conversation = {}, notify = {}) {
  const subject = compactNotificationText(conversation.subject || notify.subject, 120) || 'Conversation';
  const assigneeName = compactNotificationText(notify.assigneeName, 80) || 'you';
  const rawConversationId = String(conversation.conversationId || notify.conversationId || '');
  const conversationId = /^[A-Za-z0-9_-]{1,100}$/.test(rawConversationId) ? rawConversationId : '';
  return {
    title: 'Chat assigned to you',
    body: subject === 'Conversation' ? `A chat was assigned to ${assigneeName}.` : `${subject} was assigned to you.`,
    tag: `helixcer-assign-${conversationId || 'inbox'}`,
    url: conversationId ? `/inbox/${conversationId}` : '/inbox',
    ...(notify.timestamp ? { eventTimestamp: notify.timestamp } : {})
  };
}

function outboundSendResponse(result = {}) {
  const payload = { ok: true, item: result.message };
  if (result.assignment?.conversation) {
    payload.assignment = {
      conversation: result.assignment.conversation,
      ...(result.assignment.eventMessage ? { eventMessage: result.assignment.eventMessage } : {})
    };
  }
  return payload;
}

async function broadcastAssignmentSideEffects(env, workspaceId, conversationId, assignment) {
  if (!assignment?.conversation) return;
  await broadcast(env, workspaceId, {
    type: 'conversation.updated',
    conversationId,
    conversation: assignment.conversation,
    assignmentSilent: true
  });
  await broadcast(env, workspaceId, {
    type: 'conversation.assigned',
    conversationId,
    conversation: assignment.conversation,
    assignedTo: assignment.conversation.assignedTo || '',
    assignmentSilent: true
  });
  if (assignment.eventMessage) {
    await broadcast(env, workspaceId, {
      type: 'message.created',
      conversationId,
      messageId: assignment.eventMessage.messageId,
      message: assignment.eventMessage,
      assignmentSilent: true
    });
  }
}

function scheduleConversationReadPush(ctx, env, workspaceId, conversation) {
  const delivery = (async () => {
    // Re-check after the PATCH response was assembled. A webhook can create a
    // newer unread between updateConversation() and this background task; in
    // that case no clear event may be sent for this conversation.
    const current = await env.DB.prepare(`SELECT unread_count,updated_at FROM conversations
      WHERE workspace_id=?1 AND conversation_id=?2 LIMIT 1`)
      .bind(workspaceId, conversation.conversationId).first();
    if (!current || Number(current.unread_count || 0) > 0) return { skipped: true };
    const unreadCount = await workspaceUnreadCount(env, workspaceId);
    return sendWorkspaceMobileConversationRead(env, workspaceId, {
      conversationId: conversation.conversationId,
      unreadCount,
      readAt: current.updated_at
    });
  })().catch(error => console.error('conversation_read_push_failed', {
    workspaceId,
    conversationId: conversation.conversationId,
    message: cleanError(error)
  }));
  if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(delivery);
}

async function broadcastStoredInbound(env, channel, stored) {
  if (!stored?.message || !stored.conversationId || !stored.messageId) return;
  if (stored.openEvent) {
    await broadcast(env, channel.workspaceId, {
      type: 'message.created',
      conversationId: stored.conversationId,
      messageId: stored.openEvent.messageId,
      message: stored.openEvent,
      conversation: stored.conversation || null,
      source: 'webhook'
    });
  }
  await broadcast(env, channel.workspaceId, {
    type: 'message.created',
    conversationId: stored.conversationId,
    messageId: stored.messageId,
    message: stored.message,
    conversation: stored.conversation || null,
    source: 'webhook'
  });
}

export function inboundPushNotification(channel, inbound = {}) {
  const title = compactNotificationText(inbound.senderName, 120) || 'Customer';
  const preview = compactNotificationText(inbound.preview, 240);
  const syntheticPreview = /^\[(?:WhatsApp|Instagram|Facebook) .+ received\]$/i.test(preview);
  const body = preview && !syntheticPreview ? preview : inboundMessageTypeLabel(inbound.messageType);
  const rawConversationId = String(inbound.conversationId || '');
  const conversationId = /^[A-Za-z0-9_-]{1,100}$/.test(rawConversationId) ? rawConversationId : '';
  const unreadCount = boundedUnreadCount(inbound.unreadCount);
  const conversationUnreadCount = boundedUnreadCount(inbound.conversation?.unreadCount);
  return {
    title,
    body,
    tag: `helixcer-${conversationId || String(channel?.channelId || 'inbox').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 90)}`,
    url: conversationId ? `/inbox/${conversationId}` : '/inbox',
    ...(inbound.message?.timestamp ? { eventTimestamp: inbound.message.timestamp } : {}),
    ...(unreadCount ? { unreadCount } : {}),
    ...(conversationUnreadCount ? { conversationUnreadCount } : {})
  };
}

async function workspaceUnreadCount(env, workspaceId) {
  const row = await env.DB.prepare(`SELECT COALESCE(SUM(CASE WHEN unread_count>0 THEN unread_count ELSE 0 END),0) AS unread_count
    FROM conversations WHERE workspace_id=?1`).bind(workspaceId).first();
  return boundedUnreadCount(row?.unread_count);
}

function boundedUnreadCount(value) {
  const count = Number(value);
  if (!Number.isFinite(count) || count <= 0) return 0;
  return Math.min(9999, Math.floor(count));
}

function compactNotificationText(value, maximumLength) {
  const compact = String(value || '').replace(/\s+/g, ' ').trim();
  return Array.from(compact).slice(0, maximumLength).join('');
}

function inboundMessageTypeLabel(value) {
  const type = String(value || 'message').toLowerCase();
  const labels = {
    image: 'Sent a photo', video: 'Sent a video', audio: 'Sent an audio message', voice: 'Sent a voice message',
    document: 'Sent a document', file: 'Sent a file', sticker: 'Sent a sticker', location: 'Shared a location',
    contact: 'Shared a contact', contacts: 'Shared a contact', reaction: 'Sent a reaction', interactive: 'Sent an interactive message'
  };
  return labels[type] || 'Sent a message';
}

async function findInstagramAppChannels(env, appId) {
  const result = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled,
      capabilities_json,config_json,secret_key,workspace_id
    FROM channels
    WHERE enabled=1 AND provider_type='instagram' AND json_extract(config_json,'$.appId')=?1
    ORDER BY workspace_id,channel_id`).bind(appId).all();
  return (result.results || []).map(row => ({
    channelId: row.channel_id,
    name: row.name,
    connectorType: logicalConnectorType(row),
    capabilities: safeJsonParse(row.capabilities_json, []),
    config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key,
    workspaceId: row.workspace_id
  }));
}

async function findFacebookMessengerAppChannels(env, appId) {
  const result = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled,
      capabilities_json,config_json,secret_key,workspace_id
    FROM channels
    WHERE enabled=1 AND provider_type='facebook_messenger' AND json_extract(config_json,'$.appId')=?1
    ORDER BY workspace_id,channel_id`).bind(appId).all();
  return (result.results || []).map(row => ({
    channelId: row.channel_id,
    name: row.name,
    connectorType: logicalConnectorType(row),
    capabilities: safeJsonParse(row.capabilities_json, []),
    config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key,
    workspaceId: row.workspace_id
  }));
}

function partitionInstagramAppPayload(payload) {
  if (payload?.object && payload.object !== 'instagram') throw httpError(400, 'Unexpected Instagram webhook object.');
  if (!Array.isArray(payload?.entry) || !payload.entry.length) throw httpError(400, 'Instagram webhook has no entries.');
  const groups = new Map();
  const addEntry = (accountId, entry, messaging) => {
    if (!groups.has(accountId)) groups.set(accountId, { ...payload, entry: [] });
    groups.get(accountId).entry.push({ ...entry, id: accountId, messaging });
  };
  for (const entry of payload.entry) {
    const entryId = entry?.id ? cleanMetaIdentifier(entry.id, 'Instagram entry account ID') : '';
    const events = Array.isArray(entry?.messaging) ? entry.messaging : [];
    if (!events.length) {
      if (!entryId) throw httpError(400, 'Instagram webhook entry has no account ID.');
      addEntry(entryId, entry, []);
      continue;
    }
    const eventsByAccount = new Map();
    for (const event of events) {
      const recipientId = event?.recipient?.id ? cleanMetaIdentifier(event.recipient.id, 'Instagram recipient account ID') : '';
      const isEcho = Boolean(event?.message?.is_echo);
      if (!isEcho && entryId && recipientId && entryId !== recipientId) {
        throw httpError(400, 'Instagram webhook entry and recipient accounts do not match.');
      }
      const accountId = entryId || recipientId;
      if (!accountId) throw httpError(400, 'Instagram webhook event has no account ID.');
      if (!eventsByAccount.has(accountId)) eventsByAccount.set(accountId, []);
      eventsByAccount.get(accountId).push(event);
    }
    for (const [accountId, groupedEvents] of eventsByAccount) addEntry(accountId, entry, groupedEvents);
  }
  if (!groups.size) throw httpError(400, 'Instagram webhook could not be routed.');
  return groups;
}

function partitionFacebookMessengerAppPayload(payload) {
  if (payload?.object && payload.object !== 'page') throw httpError(400, 'Unexpected Messenger webhook object.');
  if (!Array.isArray(payload?.entry) || !payload.entry.length) throw httpError(400, 'Messenger webhook has no entries.');
  const groups = new Map();
  const addEntry = (pageId, entry, messaging) => {
    if (!groups.has(pageId)) groups.set(pageId, { ...payload, entry: [] });
    groups.get(pageId).entry.push({ ...entry, id: pageId, messaging });
  };
  for (const entry of payload.entry) {
    const entryId = entry?.id ? cleanMetaIdentifier(entry.id, 'Messenger entry page ID') : '';
    const events = Array.isArray(entry?.messaging) ? entry.messaging : [];
    if (!events.length) {
      if (!entryId) throw httpError(400, 'Messenger webhook entry has no page ID.');
      addEntry(entryId, entry, []);
      continue;
    }
    const eventsByPage = new Map();
    for (const event of events) {
      const recipientId = event?.recipient?.id ? cleanMetaIdentifier(event.recipient.id, 'Messenger recipient page ID') : '';
      const isEcho = Boolean(event?.message?.is_echo);
      if (!isEcho && entryId && recipientId && entryId !== recipientId) {
        throw httpError(400, 'Messenger webhook entry and recipient pages do not match.');
      }
      const pageId = entryId || recipientId;
      if (!pageId) throw httpError(400, 'Messenger webhook event has no page ID.');
      if (!eventsByPage.has(pageId)) eventsByPage.set(pageId, []);
      eventsByPage.get(pageId).push(event);
    }
    for (const [pageId, groupedEvents] of eventsByPage) addEntry(pageId, entry, groupedEvents);
  }
  if (!groups.size) throw httpError(400, 'Messenger webhook could not be routed.');
  return groups;
}

async function getWorkspaceProfile(env, workspaceId) {
  let row;
  try {
    row = await env.DB.prepare(`SELECT workspace_id,name,registered_name,billing_name,phone,address_line1,address_line2,
        city,state,postal_code,country,gstin,tax_details
      FROM workspaces WHERE workspace_id=?1 LIMIT 1`).bind(workspaceId).first();
  } catch (error) {
    if (!/no such column/i.test(String(error?.message || error))) throw error;
    row = await env.DB.prepare(`SELECT workspace_id,name,registered_name,address_line1,address_line2,
        city,state,postal_code,country,gstin,tax_details
      FROM workspaces WHERE workspace_id=?1 LIMIT 1`).bind(workspaceId).first();
  }
  if (!row) throw httpError(404, 'Workspace not found.');
  return workspaceProfileView(row);
}

async function getAutomationSettings(env, workspaceId) {
  try {
    const row = await env.DB.prepare(`SELECT * FROM workspace_automation_settings WHERE workspace_id=?1`)
      .bind(workspaceId).first();
    return serializeAutomationSettings(row, workspaceId);
  } catch (error) {
    if (/no such table/i.test(String(error?.message || error))) return defaultAutomationSettings(workspaceId);
    throw error;
  }
}

async function resolveAutomationChannelIds(env, workspaceId, raw, label) {
  const channelIds = parseAutomationChannelIds(raw);
  if (!channelIds.length) return [];
  if (channelIds.length > 200) throw httpError(400, `${label} can include at most 200 channels.`);
  const placeholders = channelIds.map((_, index) => `?${index + 2}`).join(',');
  const rows = await env.DB.prepare(
    `SELECT channel_id FROM channels WHERE workspace_id=?1 AND channel_id IN (${placeholders})`
  ).bind(workspaceId, ...channelIds).all();
  const found = new Set((rows?.results || []).map((row) => String(row.channel_id || '')));
  const missing = channelIds.filter((id) => !found.has(id));
  if (missing.length) {
    throw httpError(400, `${label} includes unknown channels: ${missing.slice(0, 5).join(', ')}.`);
  }
  return channelIds;
}

async function updateAutomationSettings(env, workspaceId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Automation settings must be an object.');
  rejectUnknownKeys(payload, new Set([
    'greetingEnabled', 'greetingMessage', 'greetingIntervalHours', 'greetingChannelIds',
    'oooEnabled', 'oooMessage', 'oooTimezone', 'oooStartTime', 'oooEndTime', 'oooChannelIds',
    'customAutomations'
  ]), 'automation settings');
  const current = await getAutomationSettings(env, workspaceId);
  const next = { ...current };
  if (payload.greetingEnabled !== undefined) next.greetingEnabled = Boolean(payload.greetingEnabled);
  if (payload.oooEnabled !== undefined) next.oooEnabled = Boolean(payload.oooEnabled);
  if (payload.greetingMessage !== undefined) {
    next.greetingMessage = cleanWorkspaceMultiline(payload.greetingMessage, 'Greeting message', MAX_TEXT_LENGTH);
  }
  if (payload.oooMessage !== undefined) {
    next.oooMessage = cleanWorkspaceMultiline(payload.oooMessage, 'Out of office message', MAX_TEXT_LENGTH);
  }
  if (payload.greetingIntervalHours !== undefined) {
    const hours = Number(payload.greetingIntervalHours);
    if (!Number.isFinite(hours) || hours < 0 || hours > 8760) {
      throw httpError(400, 'Greeting interval must be between 0 and 8760 hours.');
    }
    next.greetingIntervalHours = Math.round(hours * 100) / 100;
  }
  if (payload.oooTimezone !== undefined) {
    const timezone = String(payload.oooTimezone || '').trim();
    if (!AUTOMATION_TIMEZONES.includes(timezone)) {
      throw httpError(400, 'Choose a supported out-of-office timezone.');
    }
    next.oooTimezone = timezone;
  }
  if (payload.oooStartTime !== undefined) {
    if (parseTimeToMinutes(payload.oooStartTime) == null) throw httpError(400, 'Out of office start time is invalid.');
    next.oooStartTime = String(payload.oooStartTime).trim();
  }
  if (payload.oooEndTime !== undefined) {
    if (parseTimeToMinutes(payload.oooEndTime) == null) throw httpError(400, 'Out of office end time is invalid.');
    next.oooEndTime = String(payload.oooEndTime).trim();
  }
  if (payload.greetingChannelIds !== undefined) {
    next.greetingChannelIds = await resolveAutomationChannelIds(
      env, workspaceId, payload.greetingChannelIds, 'Greeting channels'
    );
  }
  if (payload.oooChannelIds !== undefined) {
    next.oooChannelIds = await resolveAutomationChannelIds(
      env, workspaceId, payload.oooChannelIds, 'Out of office channels'
    );
  }
  if (payload.customAutomations !== undefined) {
    requirePermission(principal, 'automation.custom');
    const customAutomations = parseCustomAutomations(payload.customAutomations);
    await assertCustomAutomationPlanAccess(env, workspaceId, customAutomations.length);
    next.customAutomations = customAutomations;
  }
  if (next.greetingEnabled && !next.greetingMessage) {
    throw httpError(400, 'Enter a greeting message before enabling greeting automation.');
  }
  if (next.oooEnabled && !next.oooMessage) {
    throw httpError(400, 'Enter an out of office message before enabling it.');
  }
  if (next.greetingEnabled && !next.greetingChannelIds.length) {
    throw httpError(400, 'Select at least one channel for greeting automation.');
  }
  if (next.oooEnabled && !next.oooChannelIds.length) {
    throw httpError(400, 'Select at least one channel for out of office automation.');
  }
  const now = new Date().toISOString();
  const updatedBy = String(principal?.user?.email || principal?.user?.displayName || '').slice(0, 254);
  const customAutomationsJson = JSON.stringify(next.customAutomations || []);
  try {
    await env.DB.prepare(`INSERT INTO workspace_automation_settings
        (workspace_id,greeting_enabled,greeting_message,greeting_interval_hours,greeting_channel_ids_json,
         ooo_enabled,ooo_message,ooo_timezone,ooo_start_time,ooo_end_time,ooo_channel_ids_json,
         custom_automations_json,updated_at,updated_by)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)
      ON CONFLICT(workspace_id) DO UPDATE SET
        greeting_enabled=excluded.greeting_enabled,
        greeting_message=excluded.greeting_message,
        greeting_interval_hours=excluded.greeting_interval_hours,
        greeting_channel_ids_json=excluded.greeting_channel_ids_json,
        ooo_enabled=excluded.ooo_enabled,
        ooo_message=excluded.ooo_message,
        ooo_timezone=excluded.ooo_timezone,
        ooo_start_time=excluded.ooo_start_time,
        ooo_end_time=excluded.ooo_end_time,
        ooo_channel_ids_json=excluded.ooo_channel_ids_json,
        custom_automations_json=excluded.custom_automations_json,
        updated_at=excluded.updated_at,
        updated_by=excluded.updated_by`)
      .bind(
        workspaceId,
        next.greetingEnabled ? 1 : 0,
        next.greetingMessage,
        next.greetingIntervalHours,
        JSON.stringify(next.greetingChannelIds || []),
        next.oooEnabled ? 1 : 0,
        next.oooMessage,
        next.oooTimezone,
        next.oooStartTime,
        next.oooEndTime,
        JSON.stringify(next.oooChannelIds || []),
        customAutomationsJson,
        now,
        updatedBy
      ).run();
  } catch (error) {
    if (!/no such column/i.test(String(error?.message || error))) throw error;
    if (payload.customAutomations !== undefined) {
      throw httpError(503, 'Custom automation drafts are not available yet. Apply the latest database migration and try again.');
    }
    await env.DB.prepare(`INSERT INTO workspace_automation_settings
        (workspace_id,greeting_enabled,greeting_message,greeting_interval_hours,greeting_channel_ids_json,
         ooo_enabled,ooo_message,ooo_timezone,ooo_start_time,ooo_end_time,ooo_channel_ids_json,
         updated_at,updated_by)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13)
      ON CONFLICT(workspace_id) DO UPDATE SET
        greeting_enabled=excluded.greeting_enabled,
        greeting_message=excluded.greeting_message,
        greeting_interval_hours=excluded.greeting_interval_hours,
        greeting_channel_ids_json=excluded.greeting_channel_ids_json,
        ooo_enabled=excluded.ooo_enabled,
        ooo_message=excluded.ooo_message,
        ooo_timezone=excluded.ooo_timezone,
        ooo_start_time=excluded.ooo_start_time,
        ooo_end_time=excluded.ooo_end_time,
        ooo_channel_ids_json=excluded.ooo_channel_ids_json,
        updated_at=excluded.updated_at,
        updated_by=excluded.updated_by`)
      .bind(
        workspaceId,
        next.greetingEnabled ? 1 : 0,
        next.greetingMessage,
        next.greetingIntervalHours,
        JSON.stringify(next.greetingChannelIds || []),
        next.oooEnabled ? 1 : 0,
        next.oooMessage,
        next.oooTimezone,
        next.oooStartTime,
        next.oooEndTime,
        JSON.stringify(next.oooChannelIds || []),
        now,
        updatedBy
      ).run();
  }
  await audit(env, principal, 'update', 'automation', workspaceId, {
    greetingEnabled: next.greetingEnabled,
    oooEnabled: next.oooEnabled,
    greetingChannelCount: (next.greetingChannelIds || []).length,
    oooChannelCount: (next.oooChannelIds || []).length,
    customAutomationCount: (next.customAutomations || []).length
  });
  return getAutomationSettings(env, workspaceId);
}

async function maybeRunAutomationReplies(env, channel, inbound) {
  const workspaceId = channel?.workspaceId;
  const conversationId = inbound?.conversationId;
  const inboundMessageId = inbound?.messageId || inbound?.message?.messageId || '';
  if (!workspaceId || !conversationId) return;
  const settings = await getAutomationSettings(env, workspaceId);
  const customForChannel = enabledCustomAutomationsForChannel(settings, channel?.channelId);
  if (!settings.greetingEnabled && !settings.oooEnabled && !customForChannel.length) return;
  // Mark read beside the reply. The customer should not wait on inbox fanout.
  const readWork = customForChannel.length
    ? (async () => {
      const marked = await markInboundReadForCustomAutomation(env, channel, inbound);
      if (marked?.cleared && marked.conversation) {
        await broadcast(env, workspaceId, {
          type: 'conversation.updated',
          conversationId,
          conversation: marked.conversation
        });
      }
    })().catch((error) => console.warn('automation_mark_read_broadcast_failed', {
      workspaceId,
      conversationId,
      message: cleanError(error)
    }))
    : null;
  try {

  const previous = await env.DB.prepare(`SELECT MAX(timestamp) AS previous_at FROM messages
    WHERE workspace_id=?1 AND conversation_id=?2 AND direction='inbound'
      AND (?3='' OR message_id<>?3)`).bind(workspaceId, conversationId, inboundMessageId).first();
  const previousInboundAt = previous?.previous_at || '';

  const contact = await env.DB.prepare(`SELECT c.display_name,c.company FROM conversations conv
    JOIN contacts c ON c.contact_id=conv.contact_id AND c.workspace_id=conv.workspace_id
    WHERE conv.workspace_id=?1 AND conv.conversation_id=?2`)
    .bind(workspaceId, conversationId).first();
  const context = {
    contactName: contact?.display_name || inbound?.senderName || '',
    company: contact?.company || '',
    channelName: channel?.name || ''
  };
  const principal = {
    authType: 'automation',
    user: { userId: 'automation', email: '', displayName: 'Automation' },
    workspace: { workspaceId }
  };
  const inboundText = inboundMessageText(inbound);

  const logAutomationSend = async (ruleType, messageId) => {
    const now = new Date().toISOString();
    let dayKey = '';
    try { dayKey = localDayKey(new Date(), settings.oooTimezone); } catch { dayKey = now.slice(0, 10); }
    await env.DB.prepare(`INSERT INTO automation_send_log
      (log_id,workspace_id,conversation_id,rule_type,message_id,sent_at,day_key)
      VALUES (?1,?2,?3,?4,?5,?6,?7)`)
      .bind(crypto.randomUUID(), workspaceId, conversationId, ruleType, messageId, now, dayKey).run();
  };

  const sendAutomation = async (ruleType, template, actor = principal) => {
    const text = renderAutomationMessage(template, context);
    if (!text) return null;
    const created = await createOutboundMessage(env, workspaceId, conversationId, { text }, actor || principal, crypto.randomUUID());
    await sendOrQueue(env, created.message.messageId);
    await broadcast(env, workspaceId, {
      type: 'message.created',
      conversationId,
      messageId: created.message.messageId,
      message: created.message
    });
    await logAutomationSend(ruleType, created.message.messageId);
    return created.message;
  };

  // Active custom-automation sessions own the conversation: only continue/invalid/
  // expired handling runs — no greeting, OOO, or fresh trigger restarts.
  let session = await getAutomationConversationSession(env, workspaceId, conversationId);
  if (!session) {
    session = await recoverAutomationSessionFromLastOutbound(env, {
      workspaceId,
      conversationId,
      customForChannel
    });
  }
  if (session) {
    const expiresAtMs = Date.parse(String(session.expires_at || ''));
    const expired = !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now();
    const owner = customForChannel.find((item) => String(item?.id || '') === String(session.automation_id || ''));
    if (!expired && owner) {
      try {
        await runCustomAutomation(env, {
          workspaceId,
          conversationId,
          channel,
          inbound,
          inboundText,
          context,
          principal: customAutomationPrincipal(workspaceId, owner),
          automation: owner,
          logAutomationSend,
          sendAutomation: (ruleType, template) => sendAutomation(
            ruleType,
            template,
            customAutomationPrincipal(workspaceId, owner)
          ),
          activeSession: session
        });
      } catch (error) {
        console.error('custom_automation_failed', {
          workspaceId,
          conversationId,
          automationId: owner?.id || '',
          message: String(error?.message || error)
        });
      }
      return;
    }
    if (expired) {
      // Backup path when cron has not swept yet: send once, then clear.
      if (owner) {
        const ownerPrincipal = customAutomationPrincipal(workspaceId, owner);
        await sendAutomationSessionExpiredMessage(env, {
          workspaceId,
          conversationId,
          automation: owner,
          sessionId: session.session_id || '',
          context,
          principal: ownerPrincipal,
          sendAutomation: (ruleType, template) => sendAutomation(ruleType, template, ownerPrincipal)
        });
      }
      await clearAutomationConversationSession(env, workspaceId, conversationId);
      await closeConversationAfterAutomationSession(env, workspaceId, conversationId, owner);
      // The expired reply ends this wait. The next customer message can start again.
      return;
    }
  }

  const greetingOnChannel = automationAppliesToChannel(settings.greetingChannelIds, channel?.channelId);
  const oooOnChannel = automationAppliesToChannel(settings.oooChannelIds, channel?.channelId);

  if (greetingOnChannel && shouldSendGreeting({
    enabled: settings.greetingEnabled,
    intervalHours: settings.greetingIntervalHours,
    previousInboundAt
  })) {
    const recentGreeting = await env.DB.prepare(`SELECT log_id FROM automation_send_log
      WHERE workspace_id=?1 AND conversation_id=?2 AND rule_type='greeting'
        AND sent_at>=?3 LIMIT 1`)
      .bind(workspaceId, conversationId, new Date(Date.now() - (settings.greetingIntervalHours * 60 * 60 * 1000)).toISOString())
      .first();
    if (!recentGreeting) await sendAutomation('greeting', settings.greetingMessage);
  }

  if (oooOnChannel && shouldSendOutOfOffice({
    enabled: settings.oooEnabled,
    timezone: settings.oooTimezone,
    startTime: settings.oooStartTime,
    endTime: settings.oooEndTime
  })) {
    let dayKey = '';
    try { dayKey = localDayKey(new Date(), settings.oooTimezone); } catch { dayKey = new Date().toISOString().slice(0, 10); }
    const alreadyToday = await env.DB.prepare(`SELECT log_id FROM automation_send_log
      WHERE workspace_id=?1 AND conversation_id=?2 AND rule_type='ooo' AND day_key=?3 LIMIT 1`)
      .bind(workspaceId, conversationId, dayKey).first();
    if (!alreadyToday) await sendAutomation('ooo', settings.oooMessage);
  }

  // Custom automation starts only on an unassigned chat.
  if (await conversationHasAssignee(env, workspaceId, conversationId)) return;

  for (const automation of customForChannel) {
    try {
      await runCustomAutomation(env, {
        workspaceId,
        conversationId,
        channel,
        inbound,
        inboundText,
        context,
        principal: customAutomationPrincipal(workspaceId, automation),
        automation,
        logAutomationSend,
        sendAutomation: (ruleType, template) => sendAutomation(
          ruleType,
          template,
          customAutomationPrincipal(workspaceId, automation)
        ),
        activeSession: null
      });
    } catch (error) {
      console.error('custom_automation_failed', {
        workspaceId,
        conversationId,
        automationId: automation?.id || '',
        message: String(error?.message || error)
      });
    }
  }
  } finally {
    if (readWork) await readWork;
  }
}

function customAutomationPrincipal(workspaceId, automation) {
  return {
    authType: 'automation',
    user: {
      userId: 'automation',
      email: '',
      displayName: customAutomationSenderLabel(automation)
    },
    workspace: { workspaceId }
  };
}

async function conversationHasAssignee(env, workspaceId, conversationId) {
  const row = await env.DB.prepare(`SELECT assigned_to FROM conversations
    WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(conversationId, workspaceId).first();
  return Boolean(String(row?.assigned_to || '').trim());
}

async function conversationAssignedToActiveMember(env, workspaceId, conversationId) {
  const row = await env.DB.prepare(`SELECT assigned_to FROM conversations
    WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(conversationId, workspaceId).first();
  const assignedTo = String(row?.assigned_to || '').trim();
  if (!assignedTo) return false;
  const member = await env.DB.prepare(`SELECT m.membership_id
    FROM memberships m JOIN users u ON u.user_id=m.user_id
    WHERE m.workspace_id=?1 AND m.status='active'
      AND (lower(u.email)=lower(?2) OR u.user_id=?2)
    LIMIT 1`)
    .bind(workspaceId, assignedTo).first();
  return Boolean(member?.membership_id);
}

function parseAutomationStepOutputs(raw) {
  if (!raw) return {};
  if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function serializeAutomationStepOutputs(outputs) {
  const compact = {};
  Object.entries(outputs && typeof outputs === 'object' ? outputs : {}).forEach(([nodeId, fields]) => {
    if (!nodeId || !fields || typeof fields !== 'object' || Array.isArray(fields)) return;
    const next = {};
    Object.entries(fields).forEach(([key, value]) => {
      if (!key) return;
      next[key] = String(value ?? '').slice(0, 4000);
    });
    compact[nodeId] = next;
  });
  try {
    return JSON.stringify(compact).slice(0, 100000);
  } catch {
    return '';
  }
}

async function getAutomationConversationSession(env, workspaceId, conversationId) {
  try {
    return await env.DB.prepare(`SELECT session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at,step_outputs
      FROM automation_sessions
      WHERE workspace_id=?1 AND conversation_id=?2`)
      .bind(workspaceId, conversationId)
      .first();
  } catch (error) {
    if (/no such column/i.test(String(error?.message || error))) {
      try {
        return await env.DB.prepare(`SELECT session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at
          FROM automation_sessions
          WHERE workspace_id=?1 AND conversation_id=?2`)
          .bind(workspaceId, conversationId)
          .first();
      } catch (fallbackError) {
        console.warn('automation_session_read_failed', {
          workspaceId,
          conversationId,
          message: String(fallbackError?.message || fallbackError)
        });
        return null;
      }
    }
    console.warn('automation_session_read_failed', {
      workspaceId,
      conversationId,
      message: String(error?.message || error)
    });
    return null;
  }
}

/** True when a node has no outgoing edges — end of that router/path branch. */
/**
 * If the sessions table row is missing (e.g. upsert failed or older deploy),
 * rebuild a waiting session from the latest custom automation outbound that is
 * still within that automation's session window — but never after a path already
 * finished or the customer already replied to that wait.
 */
async function recoverAutomationSessionFromLastOutbound(env, {
  workspaceId,
  conversationId,
  customForChannel
}) {
  if (!Array.isArray(customForChannel) || !customForChannel.length) return null;
  try {
    const row = await env.DB.prepare(`SELECT l.rule_type, l.message_id, l.sent_at, m.message_type
      FROM automation_send_log l
      LEFT JOIN messages m ON m.message_id=l.message_id AND m.workspace_id=l.workspace_id
      WHERE l.workspace_id=?1 AND l.conversation_id=?2 AND l.rule_type LIKE 'custom:%'
        AND l.rule_type NOT LIKE 'custom-invalid:%'
        AND l.rule_type NOT LIKE 'custom-expired:%'
        AND l.rule_type NOT LIKE 'custom-finished:%'
      ORDER BY l.sent_at DESC LIMIT 1`)
      .bind(workspaceId, conversationId)
      .first();
    if (!row?.rule_type || !row?.sent_at) return null;
    const rulePrefix = String(row.rule_type || '');
    if (!rulePrefix.startsWith('custom:')) return null;
    const idHint = rulePrefix.slice('custom:'.length);
    const automation = customForChannel.find((item) => {
      const id = String(item?.id || '');
      return id && (id === idHint || id.startsWith(idHint) || idHint.startsWith(id.slice(0, 80)));
    });
    if (!automation) return null;

    // Path already finished for this automation after that outbound — treat as new session.
    const finished = await env.DB.prepare(`SELECT log_id FROM automation_send_log
      WHERE workspace_id=?1 AND conversation_id=?2
        AND rule_type LIKE ?3 AND sent_at>=?4
      LIMIT 1`)
      .bind(
        workspaceId,
        conversationId,
        `custom-finished:${String(automation.id || '').slice(0, 64)}%`,
        String(row.sent_at)
      )
      .first();
    if (finished) return null;

    // Customer already replied after this outbound — the wait was consumed / path moved on.
    const laterInbound = await env.DB.prepare(`SELECT message_id FROM messages
      WHERE workspace_id=?1 AND conversation_id=?2 AND direction='inbound'
        AND timestamp>?3
      LIMIT 1`)
      .bind(workspaceId, conversationId, String(row.sent_at))
      .first();
    if (laterInbound) return null;

    const minutes = normalizeAutomationSessionMinutes(automation.sessionMinutes, 30);
    const sentAtMs = Date.parse(String(row.sent_at));
    if (!Number.isFinite(sentAtMs)) return null;
    const expiresAtMs = sentAtMs + (minutes * 60 * 1000);
    if (expiresAtMs <= Date.now()) return null;

    const messageType = String(row.message_type || '').trim().toLowerCase();
    const nodes = Array.isArray(automation.nodes) ? automation.nodes : [];
    let waitingNode = null;
    if (messageType === 'interactive_list') {
      waitingNode = [...nodes].reverse().find((node) => {
        const stepKey = String(node?.stepKey || node?.step_key || '').trim();
        return stepKey === 'send_interactive_list';
      }) || null;
    } else {
      waitingNode = [...nodes].reverse().find((node) => {
        const stepKey = String(node?.stepKey || node?.step_key || '').trim();
        return stepKey === 'send_reply' || stepKey === 'send_interactive_list';
      }) || null;
    }
    if (!waitingNode?.id) return null;
    const waitingStep = String(waitingNode.stepKey || waitingNode.step_key || '').trim();
    // A send_reply that only continues into immediate actions (assign chat) already
    // finished the handoff — do not reopen a wait session from that outbound.
    if (waitingStep === 'send_reply' && !automationOutboundKeepsSession(automation, waitingNode.id, waitingStep)) {
      return null;
    }

    const recovered = {
      session_id: `recovered:${row.message_id || crypto.randomUUID()}`,
      workspace_id: workspaceId,
      conversation_id: conversationId,
      automation_id: String(automation.id || ''),
      waiting_node_id: String(waitingNode.id),
      expires_at: new Date(expiresAtMs).toISOString(),
      created_at: String(row.sent_at),
      updated_at: String(row.sent_at)
    };
    await upsertAutomationConversationSession(env, {
      workspaceId,
      conversationId,
      automationId: recovered.automation_id,
      waitingNodeId: recovered.waiting_node_id,
      sessionMinutes: Math.max(1, Math.ceil((expiresAtMs - Date.now()) / 60000))
    });
    return recovered;
  } catch (error) {
    console.warn('automation_session_recover_failed', {
      workspaceId,
      conversationId,
      message: String(error?.message || error)
    });
    return null;
  }
}

/** Clear the wait and mark the path finished so the next inbound starts a new session. */
async function finishAutomationConversationSession(env, {
  workspaceId,
  conversationId,
  automationId = '',
  automation = null,
  logAutomationSend = null
}) {
  const autoId = String(automationId || automation?.id || '').trim();
  if (autoId && typeof logAutomationSend === 'function') {
    try {
      // Placeholder message id — finish markers are not outbound messages.
      await logAutomationSend(`custom-finished:${autoId.slice(0, 64)}`, `finished:${crypto.randomUUID()}`);
    } catch (error) {
      console.warn('automation_session_finish_log_failed', {
        workspaceId,
        conversationId,
        automationId: autoId,
        message: String(error?.message || error)
      });
    }
  }
  await clearAutomationConversationSession(env, workspaceId, conversationId);
  const owner = automation || (autoId ? await customAutomationById(env, workspaceId, autoId) : null);
  await closeConversationAfterAutomationSession(env, workspaceId, conversationId, owner);
}

async function customAutomationById(env, workspaceId, automationId) {
  const id = String(automationId || '').trim();
  if (!id) return null;
  try {
    const settings = await getAutomationSettings(env, workspaceId);
    return (settings.customAutomations || []).find((item) => String(item?.id || '') === id) || null;
  } catch (error) {
    console.warn('custom_automation_lookup_failed', {
      workspaceId,
      automationId: id,
      message: String(error?.message || error)
    });
    return null;
  }
}

/**
 * End an automation wait by closing and unassigning the chat, unless Assign chat
 * already handed it to an active member. That handoff stays open with the member.
 */
async function closeConversationAfterAutomationSession(env, workspaceId, conversationId, automation = null) {
  if (await conversationAssignedToActiveMember(env, workspaceId, conversationId)) return null;
  const principal = {
    authType: 'automation',
    user: {
      userId: 'automation',
      email: '',
      displayName: automation ? customAutomationSenderLabel(automation) : 'Automation'
    },
    workspace: { workspaceId }
  };
  try {
    const result = await updateConversation(env, workspaceId, conversationId, { status: 'closed' }, principal);
    const item = result.item;
    await broadcast(env, workspaceId, {
      type: 'conversation.updated',
      conversationId,
      conversation: item
    });
    if (result.statusEvent) {
      await broadcast(env, workspaceId, {
        type: 'message.created',
        conversationId,
        messageId: result.statusEvent.messageId,
        message: result.statusEvent
      });
    }
    if (result.assignmentChanged) {
      await broadcast(env, workspaceId, {
        type: 'conversation.assigned',
        conversationId,
        conversation: item,
        assignedTo: item?.assignedTo || '',
        assignmentSilent: true
      });
    }
    return result;
  } catch (error) {
    console.warn('automation_session_close_failed', {
      workspaceId,
      conversationId,
      message: cleanError(error)
    });
    return null;
  }
}

/**
 * Create or refresh a waiting session. Every call resets expires_at from now
 * (session window restarts on each automation outbound). Existing session_id
 * is kept on update so expire dedupe stays tied to the same wait.
 */
async function upsertAutomationConversationSession(env, {
  workspaceId,
  conversationId,
  automationId,
  waitingNodeId,
  sessionMinutes,
  stepOutputs = null
}) {
  const now = new Date();
  const minutes = normalizeAutomationSessionMinutes(sessionMinutes, 30);
  const expiresAt = new Date(now.getTime() + (minutes * 60 * 1000)).toISOString();
  const nowIso = now.toISOString();
  const sessionId = crypto.randomUUID();
  const outputsJson = stepOutputs == null ? null : serializeAutomationStepOutputs(stepOutputs);
  try {
    if (outputsJson == null) {
      await env.DB.prepare(`INSERT INTO automation_sessions
          (session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?7)
        ON CONFLICT(workspace_id, conversation_id) DO UPDATE SET
          automation_id=excluded.automation_id,
          waiting_node_id=excluded.waiting_node_id,
          expires_at=excluded.expires_at,
          updated_at=excluded.updated_at`)
        .bind(
          sessionId,
          workspaceId,
          conversationId,
          String(automationId || ''),
          String(waitingNodeId || ''),
          expiresAt,
          nowIso
        )
        .run();
      return;
    }
    await env.DB.prepare(`INSERT INTO automation_sessions
        (session_id,workspace_id,conversation_id,automation_id,waiting_node_id,expires_at,created_at,updated_at,step_outputs)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?7,?8)
      ON CONFLICT(workspace_id, conversation_id) DO UPDATE SET
        automation_id=excluded.automation_id,
        waiting_node_id=excluded.waiting_node_id,
        expires_at=excluded.expires_at,
        updated_at=excluded.updated_at,
        step_outputs=excluded.step_outputs`)
      .bind(
        sessionId,
        workspaceId,
        conversationId,
        String(automationId || ''),
        String(waitingNodeId || ''),
        expiresAt,
        nowIso,
        outputsJson
      )
      .run();
  } catch (error) {
    if (outputsJson != null && /no such column/i.test(String(error?.message || error))) {
      await upsertAutomationConversationSession(env, {
        workspaceId,
        conversationId,
        automationId,
        waitingNodeId,
        sessionMinutes
      });
      return;
    }
    console.warn('automation_session_upsert_failed', {
      workspaceId,
      conversationId,
      automationId,
      message: String(error?.message || error)
    });
  }
}

async function clearAutomationConversationSession(env, workspaceId, conversationId) {
  try {
    await env.DB.prepare(`DELETE FROM automation_sessions WHERE workspace_id=?1 AND conversation_id=?2`)
      .bind(workspaceId, conversationId)
      .run();
  } catch (error) {
    console.warn('automation_session_clear_failed', {
      workspaceId,
      conversationId,
      message: String(error?.message || error)
    });
  }
}

function automationSessionExpiredRuleType(automationId, sessionId = '') {
  // Scope dedupe to one waiting session so a later restart can expire again.
  const auto = String(automationId || '').slice(0, 48);
  const sess = String(sessionId || '').slice(0, 48);
  const rule = sess ? `custom-expired:${auto}:${sess}` : `custom-expired:${auto}`;
  return rule.slice(0, 120);
}

function automationStepNeedsCustomerReply(node) {
  const stepKey = String(node?.stepKey || node?.step_key || '').trim();
  const type = String(node?.type || '').trim();
  return type === 'filter'
    || stepKey === 'filter_values'
    || stepKey === 'if_condition'
    || stepKey === 'send_reply'
    || stepKey === 'send_interactive_list';
}

function automationRouterLeadsToCustomerPrompt(automation, nodeId, seen = new Set()) {
  const id = String(nodeId || '');
  if (!id || seen.has(id)) return false;
  seen.add(id);
  for (const node of nextCustomAutomationNodes(automation, id)) {
    if (automationStepNeedsCustomerReply(node)) return true;
    const stepKey = String(node?.stepKey || node?.step_key || '').trim();
    const type = String(node?.type || '').trim();
    if ((type === 'router' || stepKey === 'router')
      && automationRouterLeadsToCustomerPrompt(automation, node.id, seen)) {
      return true;
    }
  }
  return false;
}

/** True when the steps after a reply still need another customer message before they can run. */
function automationContinuationNeedsCustomerReply(automation, nodeId) {
  return nextCustomAutomationNodes(automation, nodeId).some((node) => {
    if (automationStepNeedsCustomerReply(node)) return true;
    const stepKey = String(node?.stepKey || node?.step_key || '').trim();
    const type = String(node?.type || '').trim();
    // A router after a reply still waits when a branch sends another prompt.
    // Assign chat and other immediate actions run in the same turn.
    if (type === 'router' || stepKey === 'router') {
      return automationRouterLeadsToCustomerPrompt(automation, node.id);
    }
    return false;
  });
}

/** True when an outbound step still expects a customer reply to continue the graph. */
function automationOutboundKeepsSession(automation, nodeId, stepKey) {
  const key = String(stepKey || '').trim();
  if (key === 'send_interactive_list') return true;
  if (key === 'send_reply') return automationContinuationNeedsCustomerReply(automation, nodeId);
  return false;
}

async function sendAutomationSessionExpiredMessage(env, {
  workspaceId,
  conversationId,
  automation,
  sessionId = '',
  context = {},
  principal = null,
  sendAutomation = null
}) {
  const automationId = String(automation?.id || '').trim();
  const expiredText = String(automation?.sessionExpiredMessage || '').trim();
  if (!automationId || !expiredText) return false;
  const ruleType = automationSessionExpiredRuleType(automationId, sessionId);
  try {
    const already = await env.DB.prepare(`SELECT log_id FROM automation_send_log
      WHERE workspace_id=?1 AND conversation_id=?2 AND rule_type=?3 LIMIT 1`)
      .bind(workspaceId, conversationId, ruleType)
      .first();
    if (already) return false;
  } catch (error) {
    console.warn('automation_expired_dedupe_failed', {
      workspaceId,
      conversationId,
      automationId,
      sessionId: String(sessionId || ''),
      message: String(error?.message || error)
    });
  }

  if (typeof sendAutomation === 'function') {
    await sendAutomation(ruleType, expiredText);
    return true;
  }

  const text = renderAutomationMessage(expiredText, context);
  if (!text) return false;
  const actor = {
    authType: 'automation',
    user: {
      userId: 'automation',
      email: '',
      displayName: customAutomationSenderLabel(automation)
    },
    workspace: { workspaceId }
  };
  const created = await createOutboundMessage(env, workspaceId, conversationId, { text }, actor, crypto.randomUUID());
  await broadcast(env, workspaceId, {
    type: 'message.created',
    conversationId,
    messageId: created.message.messageId,
    message: created.message
  });
  await sendOrQueue(env, created.message.messageId);
  const now = new Date().toISOString();
  let dayKey = now.slice(0, 10);
  try {
    const settings = await getAutomationSettings(env, workspaceId);
    dayKey = localDayKey(new Date(), settings.oooTimezone);
  } catch { /* keep UTC day */ }
  await env.DB.prepare(`INSERT INTO automation_send_log
    (log_id,workspace_id,conversation_id,rule_type,message_id,sent_at,day_key)
    VALUES (?1,?2,?3,?4,?5,?6,?7)`)
    .bind(crypto.randomUUID(), workspaceId, conversationId, ruleType, created.message.messageId, now, dayKey)
    .run();
  return true;
}

/**
 * Proactively send session-expired replies when the wait window elapses after the
 * last automation outbound — without waiting for the next inbound message.
 * Sessions are only kept while the automation is still waiting for a reply, so
 * finalized flows never get an expired message.
 */
async function expireAutomationSessions(env) {
  const nowIso = new Date().toISOString();
  let rows;
  try {
    rows = await env.DB.prepare(`SELECT s.session_id,s.workspace_id,s.conversation_id,s.automation_id,
        s.waiting_node_id,s.expires_at,c.channel_id,c.contact_id
      FROM automation_sessions s
      JOIN conversations c ON c.conversation_id=s.conversation_id AND c.workspace_id=s.workspace_id
      WHERE s.expires_at<=?1
      ORDER BY s.expires_at ASC
      LIMIT 50`)
      .bind(nowIso)
      .all();
  } catch (error) {
    if (/no such table/i.test(String(error?.message || error))) return { expired: 0 };
    console.warn('automation_session_expire_list_failed', { message: String(error?.message || error) });
    return { expired: 0 };
  }

  const items = rows?.results || [];
  let expired = 0;
  for (const row of items) {
    const workspaceId = String(row.workspace_id || '');
    const conversationId = String(row.conversation_id || '');
    const automationId = String(row.automation_id || '');
    if (!workspaceId || !conversationId) continue;
    try {
      const settings = await getAutomationSettings(env, workspaceId);
      const automation = (settings.customAutomations || [])
        .find((item) => String(item?.id || '') === automationId) || null;
      if (automation) {
        const contact = await env.DB.prepare(`SELECT display_name,company FROM contacts
          WHERE workspace_id=?1 AND contact_id=?2`)
          .bind(workspaceId, String(row.contact_id || ''))
          .first();
        const channel = row.channel_id
          ? await getChannel(env, row.channel_id, '', workspaceId)
          : null;
        const context = {
          contactName: contact?.display_name || '',
          company: contact?.company || '',
          channelName: channel?.name || ''
        };
        await sendAutomationSessionExpiredMessage(env, {
          workspaceId,
          conversationId,
          automation,
          sessionId: row.session_id || '',
          context
        });
      }
      await clearAutomationConversationSession(env, workspaceId, conversationId);
      await closeConversationAfterAutomationSession(env, workspaceId, conversationId, automation);
      expired += 1;
    } catch (error) {
      console.error('automation_session_expire_failed', {
        workspaceId,
        conversationId,
        automationId,
        message: cleanError(error)
      });
      // Still clear so a stuck session does not retry forever.
      try {
        await clearAutomationConversationSession(env, workspaceId, conversationId);
        await closeConversationAfterAutomationSession(env, workspaceId, conversationId, automation);
      } catch { /* ignore */ }
    }
  }
  return { expired };
}

async function assignConversationToCustomAutomation(env, {
  workspaceId,
  conversationId,
  automation,
  principal
}) {
  const assignedTo = customAutomationAssigneeLabel(automation);
  const existing = await env.DB.prepare(`SELECT conversation_id,contact_id,channel_id,identity_id,assigned_to,subject
    FROM conversations WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(conversationId, workspaceId).first();
  if (!existing) return null;
  const previousAssignee = String(existing.assigned_to || '').trim();
  if (previousAssignee.toLowerCase() === assignedTo.toLowerCase()) return null;
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE conversations SET assigned_to=?3, updated_at=?4
    WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(conversationId, workspaceId, assignedTo, now).run();
  const actor = outboundSenderAttribution(principal);
  const assignedToName = customAutomationAssignmentLabel(automation);
  const eventMessage = await insertAssignmentEventMessage(env, workspaceId, existing, {
    assignedTo,
    assignedToName,
    assignedBy: actor.login,
    assignedByName: 'Automation',
    timestamp: now
  });
  const item = await getConversationItem(env, workspaceId, conversationId);
  const updates = [];
  if (item) {
    updates.push(broadcast(env, workspaceId, {
      type: 'conversation.updated',
      conversationId,
      conversation: item
    }));
    updates.push(broadcast(env, workspaceId, {
      type: 'conversation.assigned',
      conversationId,
      conversation: item,
      assignedTo: item.assignedTo || assignedTo,
      assignmentSilent: true
    }));
  }
  if (eventMessage) {
    updates.push(broadcast(env, workspaceId, {
      type: 'message.created',
      conversationId,
      messageId: eventMessage.messageId,
      message: eventMessage,
      assignmentSilent: true
    }));
  }
  // Inbox fanout can finish after the customer reply has already been sent.
  const notifyInbox = updates.length
    ? Promise.all(updates).catch((error) => console.warn('automation_assign_broadcast_failed', {
      workspaceId,
      conversationId,
      message: cleanError(error)
    }))
    : Promise.resolve();
  return { item, eventMessage, previousAssignee, notifyInbox };
}

const AUTOMATION_API_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const AUTOMATION_API_RESPONSE_LIMIT = 64000;
const AUTOMATION_API_RESPONSE_FIELD_LIMIT = 100;
const AUTOMATION_API_TIMEOUT_MS = 15000;
const AUTOMATION_API_BLOCKED_HEADERS = new Set([
  'host', 'content-length', 'connection', 'cookie', 'transfer-encoding'
]);

function automationApiUrl(raw) {
  let parsed;
  try { parsed = new URL(String(raw || '').trim()); } catch {
    throw httpError(400, 'Enter a valid API URL.');
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw httpError(400, 'API URL must use HTTP or HTTPS.');
  }
  if (parsed.username || parsed.password) throw httpError(400, 'API URL must not include credentials.');
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (isPrivateHostname(host)) throw httpError(400, 'API URL must not use a local or private host.');
  return parsed;
}

function automationApiText(raw, context) {
  const text = String(raw || '');
  return context ? renderAutomationMessage(text, context) : text.trim();
}

function automationApiHeaders(raw, context) {
  const text = automationApiText(raw, context);
  if (!text) return {};
  let parsed;
  try { parsed = JSON.parse(text); } catch {
    throw httpError(400, 'Headers must be a JSON object.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw httpError(400, 'Headers must be a JSON object.');
  }
  const entries = Object.entries(parsed);
  if (entries.length > 30) throw httpError(400, 'Too many API headers.');
  const headers = {};
  for (const [key, value] of entries) {
    const name = String(key || '').trim();
    if (!name || name.length > 100) continue;
    const lower = name.toLowerCase();
    if (AUTOMATION_API_BLOCKED_HEADERS.has(lower) || lower.startsWith('cf-')) continue;
    headers[name] = String(value ?? '').slice(0, 2000);
  }
  return headers;
}

function flattenAutomationApiJson(value, fields, path = 'response.json', depth = 0) {
  if (Object.keys(fields).length >= AUTOMATION_API_RESPONSE_FIELD_LIMIT || path.length > 512) return;
  if (value && typeof value === 'object') {
    if (depth >= 20) {
      fields[path] = JSON.stringify(value).slice(0, AUTOMATION_API_RESPONSE_LIMIT);
      return;
    }
    if (Array.isArray(value)) {
      if (!value.length) {
        fields[path] = '[]';
        return;
      }
      for (let index = 0; index < value.length; index += 1) {
        if (Object.keys(fields).length >= AUTOMATION_API_RESPONSE_FIELD_LIMIT) break;
        flattenAutomationApiJson(value[index], fields, `${path}.${index}`, depth + 1);
      }
      return;
    }
    const entries = Object.entries(value);
    if (!entries.length) {
      fields[path] = '{}';
      return;
    }
    for (const [key, item] of entries) {
      if (Object.keys(fields).length >= AUTOMATION_API_RESPONSE_FIELD_LIMIT) break;
      flattenAutomationApiJson(item, fields, `${path}.${key}`, depth + 1);
    }
    return;
  }
  const fieldPath = path === 'response.json' ? `${path}.value` : path;
  fields[fieldPath] = value == null ? 'null' : String(value).slice(0, AUTOMATION_API_RESPONSE_LIMIT);
}

export async function executeCustomAutomationApiRequest(config, context = null) {
  const method = String(config?.method || 'POST').trim().toUpperCase();
  if (!AUTOMATION_API_METHODS.has(method)) throw httpError(400, 'API method is not supported.');
  const target = automationApiUrl(automationApiText(config?.url || '', context));
  const headers = automationApiHeaders(config?.headers || '', context);
  const init = { method, headers, redirect: 'manual' };
  if (method !== 'GET' && method !== 'HEAD') {
    const body = automationApiText(config?.body || '', context);
    if (body) {
      init.body = body;
      if (!Object.keys(headers).some((name) => name.toLowerCase() === 'content-type')) {
        headers['Content-Type'] = 'application/json';
      }
    }
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AUTOMATION_API_TIMEOUT_MS);
  init.signal = controller.signal;
  let response;
  try {
    response = await fetch(target.toString(), init);
  } catch (error) {
    if (error?.name === 'AbortError') throw httpError(504, 'The API request timed out.');
    throw httpError(502, 'The API request could not be completed.');
  } finally {
    clearTimeout(timer);
  }
  const raw = await response.text();
  const body = raw.slice(0, AUTOMATION_API_RESPONSE_LIMIT);
  let jsonText = body;
  const jsonFields = {};
  try {
    const parsed = JSON.parse(raw);
    jsonText = JSON.stringify(parsed).slice(0, AUTOMATION_API_RESPONSE_LIMIT);
    flattenAutomationApiJson(parsed, jsonFields);
  } catch { /* keep the raw body */ }
  return { status: response.status, body, json: jsonText, jsonFields };
}

async function loadAutomationMappingContact(env, workspaceId, conversationId, inbound, context, channel) {
  const fallback = {
    contactId: '',
    contactName: String(context?.contactName || inbound?.senderName || '').trim(),
    company: String(context?.company || '').trim(),
    phone: String(inbound?.channelProfileId || inbound?.message?.channelProfileId || '').trim()
  };
  try {
    const row = await env.DB.prepare(`SELECT c.contact_id,c.display_name,c.company
      FROM conversations conv
      JOIN contacts c ON c.contact_id=conv.contact_id AND c.workspace_id=conv.workspace_id
      WHERE conv.workspace_id=?1 AND conv.conversation_id=?2`)
      .bind(workspaceId, conversationId)
      .first();
    const contactId = String(row?.contact_id || '').trim();
    let phone = fallback.phone;
    if (!phone && contactId) {
      const identity = await env.DB.prepare(`SELECT profile_id FROM contact_identities
        WHERE workspace_id=?1 AND contact_id=?2
        ORDER BY updated_at DESC LIMIT 1`)
        .bind(workspaceId, contactId)
        .first();
      phone = String(identity?.profile_id || '').trim();
    }
    return {
      contactId,
      contactName: String(row?.display_name || fallback.contactName).trim(),
      company: String(row?.company || fallback.company).trim(),
      phone
    };
  } catch {
    return fallback;
  }
}

function incomingAutomationStepOutputs({ inbound, inboundText, replyId, contact, channel }) {
  const listReply = String(
    inbound?.listReplyId
    || inbound?.message?.interactive?.list_reply?.id
    || inbound?.interactive?.list_reply?.id
    || ''
  ).trim();
  const buttonReply = String(
    inbound?.buttonReplyId
    || inbound?.message?.interactive?.button_reply?.id
    || inbound?.interactive?.button_reply?.id
    || ''
  ).trim();
  return {
    message: String(inboundText || '').trim(),
    'contact.name': String(contact?.contactName || '').trim(),
    'contact.phone': String(contact?.phone || '').trim(),
    'contact.id': String(contact?.contactId || '').trim(),
    'channel.id': String(channel?.channelId || '').trim(),
    list_reply: listReply || (replyId && !buttonReply ? String(replyId).trim() : ''),
    button_reply: buttonReply
  };
}

function renderAutomationMappedField(config, key, context) {
  return renderAutomationMessage(automationMappedConfigValue(config, key), context);
}

function resolvedInteractiveListNode(node, context) {
  const config = node?.config && typeof node.config === 'object' ? node.config : {};
  const rows = Array.isArray(config.rows) ? config.rows : [];
  return {
    ...node,
    config: {
      ...config,
      rows: rows.map((row) => ({
        ...row,
        rawTitle: String(row?.title || ''),
        title: renderAutomationMessage(String(row?.title || ''), context) || String(row?.title || ''),
        description: renderAutomationMessage(String(row?.description || ''), context),
        ifValue: renderAutomationMappedField(row, 'ifValue', context)
      }))
    }
  };
}

function selectedInteractiveListRow(node, inboundText, replyId) {
  const rows = Array.isArray(node?.config?.rows) ? node.config.rows : [];
  const needle = String(inboundText || '').trim().toLowerCase();
  const id = String(replyId || '').trim().toLowerCase();
  return rows.find((row) => {
    const rowId = String(row?.id || '').trim().toLowerCase();
    const title = String(row?.title || '').trim().toLowerCase();
    const rawTitle = String(row?.rawTitle || '').trim().toLowerCase();
    return (id && rowId && id === rowId)
      || (needle && title && needle === title)
      || (needle && rawTitle && needle === rawTitle);
  }) || null;
}

function automationFilterHaystack(field, { inbound, inboundText, replyId, waitingNode }) {
  const key = String(field || 'message').trim().toLowerCase();
  if (key === 'list_reply') {
    const selected = selectedInteractiveListRow(waitingNode, inboundText, replyId);
    return String(
      inbound?.listReplyId
      || inbound?.message?.interactive?.list_reply?.id
      || selected?.id
      || replyId
      || inboundText
      || ''
    ).trim();
  }
  if (key === 'button_reply') {
    return String(
      inbound?.buttonReplyId
      || inbound?.message?.interactive?.button_reply?.id
      || replyId
      || inboundText
      || ''
    ).trim();
  }
  return String(inboundText || '').trim();
}

async function runCustomAutomation(env, {
  workspaceId,
  conversationId,
  channel,
  inbound,
  inboundText,
  context,
  principal,
  automation,
  logAutomationSend,
  sendAutomation,
  activeSession = null
}) {
  const assignmentPrincipal = principal;
  const senderPrincipal = customAutomationPrincipal(workspaceId, automation);
  const sendNamedAutomation = typeof sendAutomation === 'function'
    ? (ruleType, template) => sendAutomation(ruleType, template, senderPrincipal)
    : sendAutomation;
  const ruleType = `custom:${String(automation.id || '').slice(0, 80)}`;
  const sessionMinutes = normalizeAutomationSessionMinutes(automation.sessionMinutes, 30);
  const replyId = inboundInteractiveReplyId(inbound);
  let queue = [];
  let continuing = false;
  let assignmentInbox = null;
  const mappingContact = await loadAutomationMappingContact(env, workspaceId, conversationId, inbound, context, channel);
  const stepOutputs = parseAutomationStepOutputs(activeSession?.step_outputs ?? activeSession?.stepOutputs);
  const runtimeContext = {
    contactName: mappingContact.contactName || context?.contactName || '',
    company: mappingContact.company || context?.company || '',
    channelName: context?.channelName || channel?.name || '',
    stepOutputs
  };
  const triggerNode = customAutomationTriggerNode(automation);
  const rememberSession = (waitingNodeId) => upsertAutomationConversationSession(env, {
    workspaceId,
    conversationId,
    automationId: automation.id,
    waitingNodeId,
    sessionMinutes,
    stepOutputs
  });
  try {

  if (activeSession && String(activeSession.automation_id || '') === String(automation.id || '')) {
    continuing = true;
    const waitingNodeId = String(activeSession.waiting_node_id || '');
    const waitingNode = (Array.isArray(automation.nodes) ? automation.nodes : [])
      .find((node) => String(node?.id || '') === waitingNodeId) || null;
    const waitingStep = String(waitingNode?.stepKey || waitingNode?.step_key || '').trim();
    if (triggerNode?.id && !stepOutputs[triggerNode.id]) {
      stepOutputs[triggerNode.id] = incomingAutomationStepOutputs({
        inbound,
        inboundText,
        replyId,
        contact: mappingContact,
        channel
      });
    }
    const resolvedWaitingNode = waitingStep === 'send_interactive_list'
      ? resolvedInteractiveListNode(waitingNode, runtimeContext)
      : waitingNode;
    // Free-text while waiting on an interactive list is always an invalid reply.
    if (waitingStep === 'send_interactive_list'
      && !interactiveListReplyMatches(resolvedWaitingNode, inboundText, replyId)) {
      const invalidText = String(automation.invalidReplyMessage || '').trim();
      if (invalidText && sendAutomation) {
        await sendNamedAutomation(`custom-invalid:${String(automation.id || '').slice(0, 64)}`, invalidText);
        // Invalid outbound still resets the wait window from this message.
        await rememberSession(waitingNodeId);
      }
      return;
    }
    if (waitingStep === 'send_interactive_list') {
      const selected = selectedInteractiveListRow(resolvedWaitingNode, inboundText, replyId);
      stepOutputs[waitingNodeId] = {
        selected_row_id: String(selected?.id || replyId || '').trim(),
        selected_row_title: String(selected?.title || inboundText || '').trim(),
        selected_row_description: String(selected?.description || '').trim()
      };
    } else if (waitingStep === 'send_reply' && waitingNodeId) {
      stepOutputs[waitingNodeId] = { message: String(inboundText || '').trim() };
    }
    queue = nextCustomAutomationNodes(automation, waitingNodeId);
    if (!queue.length) {
      // Valid list selection (or reply) with no further steps ends that router/path.
      // Invalid replies already returned above for interactive lists.
      if (waitingStep === 'send_interactive_list'
        && interactiveListReplyMatches(waitingNode, inboundText, replyId)) {
        await finishAutomationConversationSession(env, {
          workspaceId,
          conversationId,
          automationId: automation.id,
          logAutomationSend
        });
        return;
      }
      if (waitingStep === 'send_reply') {
        const invalidText = String(automation.invalidReplyMessage || '').trim();
        if (invalidText && sendAutomation) {
          await sendNamedAutomation(`custom-invalid:${String(automation.id || '').slice(0, 64)}`, invalidText);
          await rememberSession(waitingNodeId);
        }
        return;
      }
      await finishAutomationConversationSession(env, {
        workspaceId,
        conversationId,
        automationId: automation.id,
        logAutomationSend
      });
      return;
    }
  } else {
    if (!customAutomationTriggerMatches(automation, inboundText)) return;
    const trigger = customAutomationTriggerNode(automation);
    if (!trigger) return;
    const recent = await env.DB.prepare(`SELECT log_id, sent_at FROM automation_send_log
      WHERE workspace_id=?1 AND conversation_id=?2 AND rule_type=?3
        AND sent_at>=?4 LIMIT 1`)
      .bind(workspaceId, conversationId, ruleType, new Date(Date.now() - (30 * 1000)).toISOString())
      .first();
    if (recent) {
      // A finished path can close within this window. The next customer message
      // should start again; only an unfinished duplicate start stays blocked.
      const finished = await env.DB.prepare(`SELECT log_id FROM automation_send_log
        WHERE workspace_id=?1 AND conversation_id=?2
          AND rule_type LIKE ?3 AND sent_at>=?4
        LIMIT 1`)
        .bind(
          workspaceId,
          conversationId,
          `custom-finished:${String(automation.id || '').slice(0, 64)}%`,
          String(recent.sent_at || '')
        )
        .first();
      if (!finished) return;
    }
    // New sessions start only on unassigned chats. Claim the chat for this automation.
    try {
      const assigned = await assignConversationToCustomAutomation(env, {
        workspaceId,
        conversationId,
        automation,
        principal: assignmentPrincipal
      });
      assignmentInbox = assigned?.notifyInbox || null;
    } catch (error) {
      console.warn('custom_automation_assign_failed', {
        workspaceId,
        conversationId,
        automationId: automation.id,
        message: cleanError(error)
      });
    }
    if (trigger.id) {
      stepOutputs[trigger.id] = incomingAutomationStepOutputs({
        inbound,
        inboundText,
        replyId,
        contact: mappingContact,
        channel
      });
    }
    queue = nextCustomAutomationNodes(automation, trigger.id);
  }

  const visited = new Set();
  let progressed = false;
  let pausedForSession = false;

  while (queue.length) {
    const node = queue.shift();
    const nodeId = String(node?.id || '');
    if (!nodeId || visited.has(nodeId)) continue;
    visited.add(nodeId);
    const stepKey = String(node.stepKey || node.step_key || '').trim();
    const type = String(node.type || '').trim();
    const config = node.config && typeof node.config === 'object' ? node.config : {};

    if (type === 'filter' || stepKey === 'filter_values' || stepKey === 'if_condition') {
      const waitingNodeId = String(activeSession?.waiting_node_id || '');
      const waitingNode = (Array.isArray(automation.nodes) ? automation.nodes : [])
        .find((node) => String(node?.id || '') === waitingNodeId) || null;
      const resolvedWaitingNode = waitingNode && String(waitingNode.stepKey || waitingNode.step_key || '') === 'send_interactive_list'
        ? resolvedInteractiveListNode(waitingNode, runtimeContext)
        : waitingNode;
      const conditions = Array.isArray(config.conditions) && config.conditions.length
        ? config.conditions.slice(0, 20)
        : [{
          field: String(config.field || 'message').trim(),
          path: '',
          operator: config.matchMode ?? config.match_mode ?? 'any',
          value: config.matchText ?? '',
          valueSource: config.matchTextSource ?? ''
        }];
      const conditionResults = conditions.map((condition) => {
        const field = String(condition?.field || 'message').trim();
        const token = /^\{\{\s*[^{}.\s]+\.[^{}]+\s*\}\}$/.test(field);
        const rawValue = token
          ? renderAutomationMessage(field, runtimeContext)
          : automationFilterHaystack(field, {
            inbound,
            inboundText,
            replyId,
            waitingNode: resolvedWaitingNode
          });
        const actual = automationFilterValueAtPath(rawValue, condition?.path);
        const expected = renderAutomationMappedField(condition || {}, 'value', runtimeContext);
        return matchAutomationFilterCondition(condition?.operator || 'any', actual, expected);
      });
      const matches = String(config.conditionLogic || '').toLowerCase() === 'any'
        ? conditionResults.some(Boolean)
        : conditionResults.length > 0 && conditionResults.every(Boolean);
      if (!matches) {
        continue;
      }
      stepOutputs[nodeId] = {
        matched: String(conditions[0]?.field || 'message'),
        field: String(conditions[0]?.field || 'message')
      };
      progressed = true;
      const nextNodes = nextCustomAutomationNodes(automation, nodeId);
      if (!nextNodes.length) {
        // Matched filter is a leaf — this router path finished.
        await finishAutomationConversationSession(env, {
          workspaceId,
          conversationId,
          automationId: automation.id,
          logAutomationSend
        });
        break;
      }
      // Depth-first so nested router paths resolve before sibling branches.
      queue.unshift(...nextNodes);
      continue;
    }

    if (type === 'router' || stepKey === 'router') {
      progressed = true;
      const nextNodes = nextCustomAutomationNodes(automation, nodeId);
      if (!nextNodes.length) {
        // Empty router is a dead end — finish the session.
        await finishAutomationConversationSession(env, {
          workspaceId,
          conversationId,
          automationId: automation.id,
          logAutomationSend
        });
        break;
      }
      // Depth-first across nested routers: finish/pause on the first completed
      // path and do not keep walking sibling branches afterward.
      queue.unshift(...nextNodes);
      continue;
    }

    if (stepKey === 'send_reply' || (type === 'action' && stepKey === 'send_reply')) {
      const template = String(automationMappedConfigValue(config, 'message') || '').trim();
      if (!template) continue;
      const text = renderAutomationMessage(template, runtimeContext);
      if (text) stepOutputs[nodeId] = { message: text };
      if (!text) continue;
      const created = await createOutboundMessage(env, workspaceId, conversationId, { text }, senderPrincipal, crypto.randomUUID());
      await sendOrQueue(env, created.message.messageId);
      await broadcast(env, workspaceId, {
        type: 'message.created',
        conversationId,
        messageId: created.message.messageId,
        message: created.message
      });
      await logAutomationSend(ruleType, created.message.messageId);
      progressed = true;
      if (automationOutboundKeepsSession(automation, nodeId, stepKey)) {
        await rememberSession(nodeId);
        pausedForSession = true;
        // Stop sibling router branches once this path is waiting on a customer reply.
        break;
      }
      const nextAfterReply = nextCustomAutomationNodes(automation, nodeId);
      if (!nextAfterReply.length) {
        // Final step of this path (any router depth) — chat session finished.
        await finishAutomationConversationSession(env, {
          workspaceId,
          conversationId,
          automationId: automation.id,
          logAutomationSend
        });
        break;
      }
      // Assign chat and other immediate actions after this reply run now.
      queue.unshift(...nextAfterReply);
      continue;
    }

    if (stepKey === 'send_interactive_list') {
      if (String(channel?.connectorType || '') !== 'whatsapp_cloud') {
        console.warn('custom_automation_list_skipped_non_whatsapp', {
          workspaceId,
          automationId: automation.id,
          connectorType: channel?.connectorType || ''
        });
        continue;
      }
      const renderedConfig = {
        ...config,
        header: renderAutomationMappedField(config, 'header', runtimeContext),
        body: renderAutomationMappedField(config, 'body', runtimeContext),
        footer: renderAutomationMappedField(config, 'footer', runtimeContext),
        buttonLabel: renderAutomationMappedField({
          buttonLabel: config.buttonLabel || config.button_label || 'Options',
          buttonLabelSource: config.buttonLabelSource || config.button_label_source || ''
        }, 'buttonLabel', runtimeContext) || 'Options',
        rows: (Array.isArray(config.rows) ? config.rows : []).map((row) => ({
          ...row,
          title: renderAutomationMessage(String(row?.title || ''), runtimeContext) || String(row?.title || ''),
          description: renderAutomationMessage(String(row?.description || ''), runtimeContext),
          ifValue: renderAutomationMappedField(row, 'ifValue', runtimeContext)
        }))
      };
      const created = await createOutboundInteractiveList(
        env,
        workspaceId,
        conversationId,
        renderedConfig,
        inboundText,
        senderPrincipal
      );
      if (created?.message) {
        await sendOrQueue(env, created.message.messageId);
        await broadcast(env, workspaceId, {
          type: 'message.created',
          conversationId,
          messageId: created.message.messageId,
          message: created.message
        });
        await logAutomationSend(ruleType, created.message.messageId);
        progressed = true;
        // Interactive lists always keep a session while waiting for a selection.
        await rememberSession(nodeId);
        pausedForSession = true;
        break;
      }
      continue;
    }

    if (stepKey === 'api_request') {
      const resolvedApi = {
        ...config,
        url: renderAutomationMappedField(config, 'url', runtimeContext),
        headers: renderAutomationMappedField(config, 'headers', runtimeContext),
        body: renderAutomationMappedField(config, 'body', runtimeContext)
      };
      const apiUrl = String(resolvedApi.url || '').trim();
      if (apiUrl) {
        try {
          const apiResult = await executeCustomAutomationApiRequest(resolvedApi, null);
          stepOutputs[nodeId] = {
            'response.status': String(apiResult?.status ?? ''),
            'response.body': String(apiResult?.body || ''),
            'response.json': String(apiResult?.json || apiResult?.body || ''),
            ...(apiResult?.jsonFields && typeof apiResult.jsonFields === 'object' ? apiResult.jsonFields : {})
          };
        } catch (error) {
          console.warn('custom_automation_api_request_failed', {
            workspaceId,
            conversationId,
            automationId: automation.id,
            message: cleanError(error)
          });
        }
      }
      progressed = true;
      const nextNodes = nextCustomAutomationNodes(automation, nodeId);
      if (!nextNodes.length) {
        await finishAutomationConversationSession(env, {
          workspaceId,
          conversationId,
          automationId: automation.id,
          logAutomationSend
        });
        break;
      }
      queue.push(...nextNodes);
      continue;
    }

    if (stepKey === 'assign_chat') {
      const assignModeRaw = String(config.assignMode || config.assign_mode || '').trim().toLowerCase();
      const assignMode = assignModeRaw === 'role'
        || (!assignModeRaw && String(config.assigneeRole || config.assignee_role || '').trim())
        ? 'role'
        : 'member';
      let assignee = '';
      try {
        if (assignMode === 'role') {
          const roleKey = String(config.assigneeRole || config.assignee_role || '').trim();
          if (roleKey) {
            const picked = await pickAvailableMemberForRole(env, workspaceId, roleKey);
            assignee = String(picked?.email || '').trim();
            if (!assignee) {
              console.warn('custom_automation_assign_role_empty', {
                workspaceId,
                conversationId,
                automationId: automation.id,
                roleKey
              });
            }
          }
        } else {
          assignee = String(config.assignee || '').trim();
        }
        if (assignee) {
          const result = await updateConversation(env, workspaceId, conversationId, {
            assignedTo: assignee
          }, assignmentPrincipal);
          const item = result.item;
          const updates = [broadcast(env, workspaceId, {
            type: 'conversation.updated',
            conversationId,
            conversation: item
          })];
          if (result.assignmentEvent) {
            updates.push(broadcast(env, workspaceId, {
              type: 'message.created',
              conversationId,
              messageId: result.assignmentEvent.messageId,
              message: result.assignmentEvent,
              assignmentSilent: !result.assignmentNotify
            }));
          }
          if (result.assignmentChanged) {
            updates.push(broadcast(env, workspaceId, {
              type: 'conversation.assigned',
              conversationId,
              conversation: item,
              assignedTo: item?.assignedTo || '',
              assignmentSilent: !result.assignmentNotify
            }));
          }
          await Promise.all(updates);
          if (result.assignmentNotify) {
            scheduleAssignmentPush(null, env, workspaceId, item, result.assignmentNotify);
          }
        }
      } catch (error) {
        console.warn('custom_automation_assign_failed', {
          workspaceId,
          conversationId,
          automationId: automation.id,
          assignMode,
          assignee,
          message: cleanError(error)
        });
      }
      progressed = true;
      const nextNodes = nextCustomAutomationNodes(automation, nodeId);
      if (!nextNodes.length) {
        // Assign is the final step on this router path — finish session, ignore siblings.
        await finishAutomationConversationSession(env, {
          workspaceId,
          conversationId,
          automationId: automation.id,
          logAutomationSend
        });
        break;
      }
      queue.push(...nextNodes);
      continue;
    }

    // Unknown / unsupported action types are skipped without stopping the graph walk,
    // unless they are a leaf — then this router path is finished.
    progressed = true;
    {
      const nextNodes = nextCustomAutomationNodes(automation, nodeId);
      if (!nextNodes.length) {
        await finishAutomationConversationSession(env, {
          workspaceId,
          conversationId,
          automationId: automation.id,
          logAutomationSend
        });
        break;
      }
      queue.push(...nextNodes);
    }
  }

  if (pausedForSession) return;

  if (continuing && !progressed) {
    const invalidText = String(automation.invalidReplyMessage || '').trim();
    if (invalidText && sendAutomation) {
      await sendNamedAutomation(`custom-invalid:${String(automation.id || '').slice(0, 64)}`, invalidText);
      const waitingNodeId = String(activeSession?.waiting_node_id || '');
      if (waitingNodeId) {
        await rememberSession(waitingNodeId);
      }
    }
    return;
  }

  // Reached the end of this path (router branch / final non-waiting step).
  if (continuing || progressed) {
    await finishAutomationConversationSession(env, {
      workspaceId,
      conversationId,
      automationId: automation.id,
      logAutomationSend
    });
  }
  } finally {
    if (assignmentInbox) await assignmentInbox;
  }
}

async function createOutboundInteractiveList(env, workspaceId, conversationId, config, inboundText, principal) {
  const built = buildWhatsAppInteractiveList(config, inboundText);
  if (!built) return null;
  await assertConversationChannelAccess(env, workspaceId, conversationId, principal);
  const target = await conversationDeliveryTarget(env, workspaceId, conversationId, {});
  assertPrincipalChannelAccess(principal, target.channel_id);
  if (target.connectorType !== 'whatsapp_cloud') {
    throw httpError(409, 'Interactive lists are available only for WhatsApp conversations.');
  }
  if (!target.enabled) throw httpError(409, 'The WhatsApp channel is disabled.');
  assertFreeformReplyAllowed(target.connectorType, target.last_inbound_at);
  const sender = outboundSenderAttribution(principal);
  const now = new Date().toISOString();
  const messageId = crypto.randomUUID();
  const storedPayload = {
    interactiveList: {
      header: built.header,
      body: built.body,
      footer: built.footer,
      buttonLabel: built.buttonLabel,
      rows: built.rows.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description || ''
      }))
    },
    senderName: sender.name
  };
  const encryptedPayload = await encryptOutboundPayload(
    { interactiveList: storedPayload.interactiveList },
    env.CHANNEL_CREDENTIALS_KEY,
    workspaceId,
    messageId
  );
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
        status,timestamp,payload_json,workspace_id,sender_login,sender_name)
      VALUES (?1,?2,?3,?4,?5,'outbound','interactive_list',?6,'pending',?7,?8,?9,?10,?11)`)
      .bind(
        messageId,
        conversationId,
        target.contact_id,
        target.channel_id,
        target.identity_id,
        built.previewText,
        now,
        JSON.stringify(storedPayload),
        workspaceId,
        sender.login,
        sender.name
      ),
    env.DB.prepare(`INSERT INTO outbound_payloads (message_id,workspace_id,encrypted_payload,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?4)`).bind(messageId, workspaceId, encryptedPayload, now),
    env.DB.prepare(`INSERT INTO outbox (outbox_id,message_id,attempts,max_attempts,next_attempt_at,status,last_error,created_at,updated_at,workspace_id)
      VALUES (?1,?2,0,6,?3,'pending','',?4,?4,?5)`)
      .bind(crypto.randomUUID(), messageId, now, now, workspaceId),
    env.DB.prepare(`UPDATE conversations SET channel_id=?3,identity_id=?4,last_message_at=?5,updated_at=?5
      WHERE conversation_id=?1 AND workspace_id=?2`)
      .bind(conversationId, workspaceId, target.channel_id, target.identity_id, now)
  ]);
  if (target.identity_id) {
    await touchIdentityBinding(env, workspaceId, target.identity_id, target.channel_id, 'outbound', conversationId, now);
  }
  return {
    message: {
      messageId,
      conversationId,
      channelId: target.channel_id,
      contactIdentityId: target.identity_id || '',
      identityId: target.identity_id || '',
      direction: 'outbound',
      messageType: 'interactive_list',
      text: built.previewText,
      status: 'pending',
      timestamp: now,
      senderName: sender.name,
      senderLogin: sender.login,
      interactiveList: interactiveListMessageView(storedPayload),
      connectorType: target.connectorType,
      channelName: target.channel_name || '',
      channelProfileId: target.channel_profile_id || ''
    }
  };
}

function interactiveListMessageView(payload) {
  const value = isPlainObject(payload?.interactiveList) ? payload.interactiveList : null;
  if (!value) return null;
  const rows = Array.isArray(value.rows)
    ? value.rows
      .map((row, index) => ({
        id: String(row?.id || `row_${index + 1}`).slice(0, 200),
        title: String(row?.title || '').slice(0, 24),
        description: String(row?.description || '').slice(0, 72)
      }))
      .filter((row) => row.title)
    : [];
  if (!rows.length) return null;
  return {
    header: String(value.header || '').slice(0, 60),
    body: String(value.body || '').slice(0, 1024),
    footer: String(value.footer || '').slice(0, 60),
    buttonLabel: String(value.buttonLabel || 'Options').slice(0, 20) || 'Options',
    rows
  };
}

function workspaceProfileView(row) {
  return {
    workspaceId: String(row.workspace_id || ''),
    displayName: String(row.name || ''),
    registeredName: String(row.registered_name || ''),
    billingName: String(row.billing_name || ''),
    phone: String(row.phone || ''),
    addressLine1: String(row.address_line1 || ''),
    addressLine2: String(row.address_line2 || ''),
    city: String(row.city || ''),
    state: String(row.state || ''),
    postalCode: String(row.postal_code || ''),
    country: String(row.country || ''),
    gstin: String(row.gstin || ''),
    taxDetails: String(row.tax_details || '')
  };
}

async function updateWorkspaceProfile(env, workspaceId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Workspace profile must be an object.');
  const fields = [
    ['displayName', 'Workspace display name', 120, false],
    ['registeredName', 'Registered company name', 200, true],
    ['billingName', 'Billing contact name', 120, true],
    ['phone', 'Billing phone', 32, true],
    ['addressLine1', 'Address line 1', 240, true],
    ['addressLine2', 'Address line 2', 240, true],
    ['city', 'City', 120, true],
    ['state', 'State or region', 120, true],
    ['postalCode', 'Postal code', 32, true],
    ['country', 'Country', 120, true],
    ['gstin', 'GSTIN', 15, true],
    ['taxDetails', 'Tax details', 2000, true]
  ];
  rejectUnknownKeys(payload, new Set(fields.map(([key]) => key)), 'workspace profile');
  if (!Object.keys(payload).length) throw httpError(400, 'At least one workspace field is required.');
  const values = {};
  for (const [key, label, maximum, optional] of fields) {
    if (payload[key] === undefined) continue;
    values[key] = optional
      ? (key === 'taxDetails' ? cleanWorkspaceMultiline(payload[key], label, maximum) : cleanOptionalText(payload[key], label, maximum))
      : cleanRequiredWorkspaceText(payload[key], label, maximum);
  }
  if (values.gstin) {
    values.gstin = values.gstin.toUpperCase();
    if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(values.gstin)) {
      throw httpError(400, 'GSTIN must be a valid 15-character Indian GST number.');
    }
  }
  if (values.phone) {
    const phone = String(values.phone).replace(/[\s()-]/g, '');
    if (!/^\+?[0-9]{8,15}$/.test(phone)) throw httpError(400, 'Enter a valid billing phone number.');
    values.phone = phone;
  }
  const present = key => Object.prototype.hasOwnProperty.call(values, key);
  if (present('state') || present('country')) {
    const current = await getWorkspaceProfile(env, workspaceId);
    const country = present('country') ? values.country : current.country;
    const stateText = present('state') ? values.state : current.state;
    if (isIndiaCountry(country) && stateText) {
      const indiaState = findIndianGstState(stateText);
      if (!indiaState) throw httpError(400, 'Choose a valid Indian state from the list.');
      if (present('state')) values.state = indiaState.name;
    }
  }
  const now = new Date().toISOString();
  let result;
  try {
    result = await env.DB.prepare(`UPDATE workspaces SET
        name=CASE WHEN ?2=1 THEN ?3 ELSE name END,
        registered_name=CASE WHEN ?4=1 THEN ?5 ELSE registered_name END,
        billing_name=CASE WHEN ?6=1 THEN ?7 ELSE billing_name END,
        phone=CASE WHEN ?8=1 THEN ?9 ELSE phone END,
        address_line1=CASE WHEN ?10=1 THEN ?11 ELSE address_line1 END,
        address_line2=CASE WHEN ?12=1 THEN ?13 ELSE address_line2 END,
        city=CASE WHEN ?14=1 THEN ?15 ELSE city END,
        state=CASE WHEN ?16=1 THEN ?17 ELSE state END,
        postal_code=CASE WHEN ?18=1 THEN ?19 ELSE postal_code END,
        country=CASE WHEN ?20=1 THEN ?21 ELSE country END,
        gstin=CASE WHEN ?22=1 THEN ?23 ELSE gstin END,
        tax_details=CASE WHEN ?24=1 THEN ?25 ELSE tax_details END,
        updated_at=?26
      WHERE workspace_id=?1`)
      .bind(workspaceId,
        present('displayName') ? 1 : 0, values.displayName || '',
        present('registeredName') ? 1 : 0, values.registeredName || '',
        present('billingName') ? 1 : 0, values.billingName || '',
        present('phone') ? 1 : 0, values.phone || '',
        present('addressLine1') ? 1 : 0, values.addressLine1 || '',
        present('addressLine2') ? 1 : 0, values.addressLine2 || '',
        present('city') ? 1 : 0, values.city || '',
        present('state') ? 1 : 0, values.state || '',
        present('postalCode') ? 1 : 0, values.postalCode || '',
        present('country') ? 1 : 0, values.country || '',
        present('gstin') ? 1 : 0, values.gstin || '',
        present('taxDetails') ? 1 : 0, values.taxDetails || '', now).run();
  } catch (error) {
    if (!/no such column/i.test(String(error?.message || error))) throw error;
    result = await env.DB.prepare(`UPDATE workspaces SET
        name=CASE WHEN ?2=1 THEN ?3 ELSE name END,
        registered_name=CASE WHEN ?4=1 THEN ?5 ELSE registered_name END,
        address_line1=CASE WHEN ?6=1 THEN ?7 ELSE address_line1 END,
        address_line2=CASE WHEN ?8=1 THEN ?9 ELSE address_line2 END,
        city=CASE WHEN ?10=1 THEN ?11 ELSE city END,
        state=CASE WHEN ?12=1 THEN ?13 ELSE state END,
        postal_code=CASE WHEN ?14=1 THEN ?15 ELSE postal_code END,
        country=CASE WHEN ?16=1 THEN ?17 ELSE country END,
        gstin=CASE WHEN ?18=1 THEN ?19 ELSE gstin END,
        tax_details=CASE WHEN ?20=1 THEN ?21 ELSE tax_details END,
        updated_at=?22
      WHERE workspace_id=?1`)
      .bind(workspaceId,
        present('displayName') ? 1 : 0, values.displayName || '',
        present('registeredName') ? 1 : 0, values.registeredName || '',
        present('addressLine1') ? 1 : 0, values.addressLine1 || '',
        present('addressLine2') ? 1 : 0, values.addressLine2 || '',
        present('city') ? 1 : 0, values.city || '',
        present('state') ? 1 : 0, values.state || '',
        present('postalCode') ? 1 : 0, values.postalCode || '',
        present('country') ? 1 : 0, values.country || '',
        present('gstin') ? 1 : 0, values.gstin || '',
        present('taxDetails') ? 1 : 0, values.taxDetails || '', now).run();
  }
  if (!result.meta?.changes) throw httpError(404, 'Workspace not found.');
  await audit(env, principal, 'update', 'workspace', workspaceId, { fields: Object.keys(values) });
  return getWorkspaceProfile(env, workspaceId);
}

function cleanRequiredWorkspaceText(value, label, maximum) {
  if (typeof value !== 'string') throw httpError(400, `${label} must be text.`);
  const text = cleanRequired(value, label, maximum);
  if (/[\u0000-\u001f\u007f]/.test(text)) throw httpError(400, `${label} contains invalid characters.`);
  return text;
}

function cleanWorkspaceMultiline(value, label, maximum) {
  if (typeof value !== 'string') throw httpError(400, `${label} must be text.`);
  const text = value.replace(/\r\n?/g, '\n').trim();
  if (text.length > maximum) throw httpError(400, `${label} is too long.`);
  if (/[\u0000-\u0009\u000b-\u001f\u007f]/.test(text)) throw httpError(400, `${label} contains invalid characters.`);
  return text;
}

async function listChannels(env, workspaceId, includeConfiguration = false) {
  const [result, storedCredentials] = await Promise.all([
    env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key
    FROM channels WHERE workspace_id=?1 ORDER BY name COLLATE NOCASE`).bind(workspaceId).all(),
    env.DB.prepare('SELECT channel_id,credential_key FROM channel_credentials WHERE workspace_id=?1').bind(workspaceId).all()
  ]);
  const fieldsByChannel = new Map();
  for (const item of storedCredentials.results || []) {
    if (!fieldsByChannel.has(item.channel_id)) fieldsByChannel.set(item.channel_id, new Set());
    fieldsByChannel.get(item.channel_id).add(item.credential_key);
  }
  return result.results.map(row => {
    const config = safeJsonParse(row.config_json, {});
    const connectorType = logicalConnectorType(row);
    const credentialFields = fieldsByChannel.get(row.channel_id) || new Set();
    return {
      channelId: row.channel_id, name: row.name, connectorType,
      enabled: Boolean(row.enabled), capabilities: safeJsonParse(row.capabilities_json, []),
      health: channelHealth(row, config, credentialFields),
      ...(includeConfiguration ? { config: publicChannelConfig(connectorType, config), setup: channelSetupView(env, row, config, credentialFields) } : {})
    };
  });
}

function channelHealth(row, config = safeJsonParse(row.config_json, {}), credentialFields = new Set()) {
  if (!row.enabled) return 'disconnected';
  const connectorType = logicalConnectorType(row);
  const definition = CONNECTOR_DEFINITIONS[connectorType];
  if (!definition) return 'connected';
  const configured = definition.requiredConfig.every(key => Boolean(config[key])) &&
    definition.requiredCredentials.every(key => credentialFields.has(key));
  if (!configured) return 'setup_required';
  if (!config.credentialsVerifiedAt) return config.webhookVerifiedAt ? 'receiving' : 'configured';
  // Google Reviews uses OAuth + Pub/Sub / scheduled pull (no Meta-style channel webhook).
  if (connectorType === 'google_reviews') return 'connected';
  // Amazon India Seller uses Cloudflare Email Routing to the channel mailbox (no webhook).
  if (connectorType === 'amazon_in_seller') return 'connected';
  if (!config.webhookVerifiedAt) return 'webhook_required';
  return 'connected';
}

function publicGoogleReviewsSync(sync = {}) {
  if (!sync || typeof sync !== 'object' || Array.isArray(sync)) return null;
  return {
    status: String(sync.status || ''),
    imported: Number(sync.imported) || 0,
    updated: Number(sync.updated) || 0,
    lastSyncAt: String(sync.lastSyncAt || ''),
    lastWebhookAt: String(sync.lastWebhookAt || ''),
    notificationsRegisteredAt: String(sync.notificationsRegisteredAt || ''),
    error: String(sync.error || '').slice(0, 240)
  };
}

function channelSetupView(env, row, config = safeJsonParse(row.config_json, {}), credentialFields = new Set()) {
  const connectorType = logicalConnectorType(row);
  const definition = CONNECTOR_DEFINITIONS[connectorType];
  if (!definition) return {};
  const presence = Object.fromEntries(definition.requiredCredentials.map(key => [key, credentialFields.has(key)]));
  const callbackPath = connectorType === 'google_reviews'
    ? '/webhooks/google-reviews-pubsub'
    : connectorType === 'amazon_in_seller'
      ? ''
      : connectorType === 'instagram' && usesSharedInstagramAppWebhook(env, config)
        ? metaInstagramAppWebhookPath()
        : connectorType === 'instagram' && config.appId
          ? `/webhooks/instagram-app/${encodeURIComponent(config.appId)}`
          : connectorType === 'facebook_messenger' && usesSharedMessengerAppWebhook(env, config)
            ? metaMessengerAppWebhookPath()
            : connectorType === 'facebook_messenger' && config.appId
              ? `/webhooks/facebook-messenger-app/${encodeURIComponent(config.appId)}`
              : `/webhooks/${definition.webhookPath}/${encodeURIComponent(row.channel_id)}`;
  const inboundEmail = connectorType === 'amazon_in_seller' ? amazonInSellerMailbox(env, row.channel_id) : '';
  return {
    credentialsPresent: connectorType === 'amazon_in_seller'
      ? Boolean(inboundEmail)
      : (definition.requiredConfig.every(key => Boolean(config[key])) && Object.values(presence).every(Boolean)),
    credentialFields: presence,
    authMode: connectorType === 'google_reviews'
      ? 'google_oauth'
      : connectorType === 'amazon_in_seller'
        ? 'amazon_in_seller_email'
        : (config.authMode || ''),
    coexistence: connectorType === 'whatsapp_cloud' ? Boolean(config.coexistence) : false,
    ...(connectorType === 'whatsapp_cloud' ? publicWhatsAppObaState(config) : {}),
    coexistenceSync: connectorType === 'whatsapp_cloud' ? publicCoexistenceSync(config.coexistenceSync) : null,
    reviewsSync: connectorType === 'google_reviews' ? publicGoogleReviewsSync(config.reviewsSync) : null,
    inboundEmail,
    callbackPath,
    credentialsVerifiedAt: config.credentialsVerifiedAt || '',
    subscribedAppsAt: config.subscribedAppsAt || '',
    webhookVerifiedAt: config.webhookVerifiedAt || '',
    lastWebhookAt: config.lastWebhookAt || '',
    verifiedPhoneNumber: config.verifiedPhoneNumber || '',
    verifiedName: config.verifiedName || '',
    verifiedUsername: config.verifiedUsername || '',
    verifiedProviderId: config.verifiedProviderId || '',
    accountName: config.accountName || '',
    locationName: config.locationName || ''
  };
}

function publicCoexistenceSync(raw = null) {
  if (!isPlainObject(raw)) return null;
  const status = String(raw.status || '').trim();
  if (!['idle', 'running', 'completed', 'cancelled', 'failed'].includes(status)) return null;
  return {
    status,
    progress: Math.max(0, Math.min(100, Number(raw.progress) || 0)),
    imported: Math.max(0, Number(raw.imported) || 0),
    startedAt: String(raw.startedAt || ''),
    updatedAt: String(raw.updatedAt || ''),
    completedAt: String(raw.completedAt || ''),
    cancelledAt: String(raw.cancelledAt || ''),
    error: String(raw.error || '').slice(0, 240),
    historyRequestId: String(raw.historyRequestId || ''),
    contactsRequestId: String(raw.contactsRequestId || '')
  };
}

async function getChannel(env, id, connectorType = '', workspaceId = '') {
  const row = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,workspace_id
    FROM channels WHERE channel_id=?1 AND enabled=1 AND (?2='' OR workspace_id=?2)`).bind(id, workspaceId).first();
  const logicalType = row ? logicalConnectorType(row) : '';
  if (!row || (connectorType && logicalType !== connectorType)) return null;
  return {
    channelId: row.channel_id, name: row.name, connectorType: logicalType,
    capabilities: safeJsonParse(row.capabilities_json, []), config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key, workspaceId: row.workspace_id
  };
}

async function verifyChannel(env, workspaceId, channelId, request) {
  const channel = await getChannel(env, channelId, '', workspaceId);
  if (!channel) throw httpError(404, 'Channel not found.');
  if (channel.connectorType === 'whatsapp_cloud') return verifyWhatsAppChannel(env, channel);
  if (channel.connectorType === 'telegram') return verifyTelegramChannel(env, channel, request);
  if (channel.connectorType === 'instagram') return verifyInstagramChannel(env, channel);
  if (channel.connectorType === 'facebook_messenger') return verifyFacebookMessengerChannel(env, channel);
  if (channel.connectorType === 'google_reviews') return verifyGoogleReviewsChannel(env, channel);
  if (channel.connectorType === 'amazon_in_seller') return verifyAmazonInSellerChannel(env, channel);
  throw httpError(400, 'This connector cannot be verified automatically.');
}

async function verifyAmazonInSellerChannel(env, channel) {
  const inboundEmail = amazonInSellerMailbox(env, channel.channelId);
  const canSend = Boolean((env.EMAIL && typeof env.EMAIL.send === 'function') || env.RESEND_API_KEY);
  if (!canSend) {
    throw httpError(422, 'Email sending is not configured on this server.');
  }
  const now = new Date().toISOString();
  const config = await updateChannelRuntimeConfig(env, channel, {
    authMode: 'amazon_in_seller_email',
    inboundEmail,
    credentialsVerifiedAt: now,
    webhookVerifiedAt: now,
    verifiedProviderId: inboundEmail,
    verifiedName: String(channel.name || inboundEmail)
  });
  return {
    ok: true,
    channelId: channel.channelId,
    health: 'connected',
    inboundEmail,
    verifiedName: config.verifiedName,
    credentialsVerifiedAt: now,
    webhookVerifiedAt: now
  };
}

async function registerWhatsAppEmbeddedWebhook(env, workspaceId, channelId, request, fetchImpl = fetch) {
  const id = cleanId(channelId, 'Channel ID');
  const row = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,workspace_id
    FROM channels WHERE channel_id=?1 AND workspace_id=?2`).bind(id, workspaceId).first();
  if (!row) throw httpError(404, 'Channel not found.');
  const channel = {
    channelId: row.channel_id,
    name: row.name,
    connectorType: logicalConnectorType(row),
    capabilities: safeJsonParse(row.capabilities_json, []),
    config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key,
    workspaceId: row.workspace_id
  };
  if (channel.connectorType === 'instagram') {
    return await registerInstagramAppWebhook(env, channel, request, fetchImpl);
  }
  if (channel.connectorType === 'facebook_messenger') {
    return await registerMessengerAppWebhook(env, channel, request, fetchImpl);
  }
  if (channel.connectorType !== 'whatsapp_cloud') {
    throw httpError(400, 'Webhook registration is only available for WhatsApp, Instagram, and Messenger channels.');
  }
  if (String(channel.config?.authMode || '') !== 'embedded_signup') {
    throw httpError(400, 'Register Webhook is only available for Login with Facebook connections.');
  }
  const credentials = await readChannelCredentials(env, channel);
  const accessToken = credentials.accessToken;
  const verifyToken = credentials.verifyToken;
  const wabaId = String(channel.config?.wabaId || '').trim();
  if (!accessToken || !verifyToken || !wabaId) {
    throw httpError(409, 'Secure WhatsApp credentials have not been fully configured.');
  }
  const requestOrigin = new URL(request.url).origin;
  const callbackUri = `${requestOrigin}/webhooks/whatsapp/${encodeURIComponent(channel.channelId)}`;
  try {
    await subscribeWhatsAppEmbeddedSignupWebhooks({
      env,
      accessToken,
      wabaId,
      callbackUri,
      verifyToken,
      appCallbackUri: metaWhatsAppAppCallbackUri(requestOrigin),
      fetchImpl
    });
  } catch (error) {
    throw httpError(error.status || 422, error.message || 'Meta could not register this WhatsApp webhook.');
  }
  const now = new Date().toISOString();
  // Meta verifies the override callback during subscribe; treat success as webhook-ready.
  const config = await updateChannelRuntimeConfig(env, channel, {
    subscribedAppsAt: now,
    webhookVerifiedAt: channel.config?.webhookVerifiedAt || now
  });
  return {
    ok: true,
    channelId: channel.channelId,
    health: config.webhookVerifiedAt ? 'connected' : 'webhook_required',
    subscribedAppsAt: config.subscribedAppsAt || now,
    webhookVerifiedAt: config.webhookVerifiedAt || ''
  };
}

async function registerInstagramAppWebhook(env, channel, request, fetchImpl = fetch) {
  if (!usesSharedInstagramAppWebhook(env, channel.config)
    && !['instagram_login', 'unified_login'].includes(String(channel.config?.authMode || ''))) {
    throw httpError(400, 'Register Webhook is only available for Login with Instagram connections.');
  }
  const credentials = await readChannelCredentials(env, channel);
  const accessToken = credentials.accessToken;
  const accountId = String(channel.config?.instagramAccountId || '').trim();
  if (!accessToken || !accountId) {
    throw httpError(409, 'Secure Instagram credentials have not been fully configured.');
  }
  try {
    await subscribeInstagramAccountWebhooks({
      env,
      accessToken,
      instagramAccountId: accountId,
      authMode: channel.config?.authMode || 'unified_login',
      apiVersion: channel.config?.apiVersion || '',
      fetchImpl
    });
  } catch (error) {
    throw httpError(error.status || 422, error.message || 'Meta could not register this Instagram webhook.');
  }
  const now = new Date().toISOString();
  const config = await updateChannelRuntimeConfig(env, channel, {
    subscribedAppsAt: now,
    // Account subscribe does not verify the Meta dashboard callback URL; keep prior handshake.
    webhookVerifiedAt: channel.config?.webhookVerifiedAt || ''
  });
  return {
    ok: true,
    channelId: channel.channelId,
    health: config.webhookVerifiedAt ? 'connected' : 'webhook_required',
    subscribedAppsAt: config.subscribedAppsAt || now,
    webhookVerifiedAt: config.webhookVerifiedAt || '',
    appCallbackUri: metaInstagramAppCallbackUri(new URL(request.url).origin)
  };
}

async function registerMessengerAppWebhook(env, channel, request, fetchImpl = fetch) {
  if (String(channel.config?.authMode || '') !== 'facebook_login'
    && !usesSharedMessengerAppWebhook(env, channel.config)) {
    throw httpError(400, 'Register Webhook is only available for Login with Facebook Messenger connections.');
  }
  const credentials = await readChannelCredentials(env, channel);
  const accessToken = credentials.accessToken;
  const pageId = String(channel.config?.pageId || '').trim();
  if (!accessToken || !pageId) {
    throw httpError(409, 'Secure Messenger credentials have not been fully configured.');
  }
  try {
    await subscribeMessengerPageWebhooks({
      env,
      accessToken,
      pageId,
      apiVersion: channel.config?.apiVersion || '',
      fetchImpl
    });
  } catch (error) {
    throw httpError(error.status || 422, error.message || 'Meta could not register this Messenger webhook.');
  }
  const now = new Date().toISOString();
  // Shared app callback is verified once in Meta App Dashboard; Page subscribe is the
  // channel-specific step. Mark webhook-ready when Helixcer owns the shared verify token.
  const sharedReady = usesSharedMessengerAppWebhook(env, channel.config)
    && Boolean(metaMessengerAppVerifyToken(env));
  const config = await updateChannelRuntimeConfig(env, channel, {
    subscribedAppsAt: now,
    webhookVerifiedAt: channel.config?.webhookVerifiedAt || (sharedReady ? now : '')
  });
  return {
    ok: true,
    channelId: channel.channelId,
    health: config.webhookVerifiedAt ? 'connected' : 'webhook_required',
    subscribedAppsAt: config.subscribedAppsAt || now,
    webhookVerifiedAt: config.webhookVerifiedAt || '',
    appCallbackUri: metaMessengerAppCallbackUri(new URL(request.url).origin)
  };
}

async function loadWorkspaceWhatsAppChannel(env, workspaceId, channelId) {
  const id = cleanId(channelId, 'Channel ID');
  const row = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,workspace_id
    FROM channels WHERE channel_id=?1 AND workspace_id=?2`).bind(id, workspaceId).first();
  if (!row) throw httpError(404, 'Channel not found.');
  return {
    channelId: row.channel_id,
    name: row.name,
    connectorType: logicalConnectorType(row),
    capabilities: safeJsonParse(row.capabilities_json, []),
    config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key,
    workspaceId: row.workspace_id
  };
}

async function startWhatsAppCoexistenceHistorySync(env, workspaceId, channelId, fetchImpl = fetch) {
  const channel = await loadWorkspaceWhatsAppChannel(env, workspaceId, channelId);
  if (channel.connectorType !== 'whatsapp_cloud') {
    throw httpError(400, 'History sync is only available for WhatsApp channels.');
  }
  if (String(channel.config?.authMode || '') !== 'embedded_signup' || !channel.config?.coexistence) {
    throw httpError(400, 'History sync is only available for coexistence WhatsApp Business app connections.');
  }
  const current = publicCoexistenceSync(channel.config?.coexistenceSync);
  if (current?.status === 'running') {
    throw httpError(409, 'A coexistence history sync is already running. Cancel it before starting another.');
  }
  const credentials = await readChannelCredentials(env, channel);
  const accessToken = credentials.accessToken;
  const phoneNumberId = String(channel.config?.phoneNumberId || '').trim();
  if (!accessToken || !phoneNumberId) {
    throw httpError(409, 'Secure WhatsApp credentials have not been fully configured.');
  }
  const now = new Date().toISOString();
  let contactsRequestId = '';
  let historyRequestId = '';
  try {
    const contacts = await requestWhatsAppSmbAppData({
      env, accessToken, phoneNumberId, syncType: 'smb_app_state_sync', fetchImpl
    });
    contactsRequestId = contacts.requestId || '';
    const history = await requestWhatsAppSmbAppData({
      env, accessToken, phoneNumberId, syncType: 'history', fetchImpl
    });
    historyRequestId = history.requestId || '';
  } catch (error) {
    await updateChannelRuntimeConfig(env, channel, {
      coexistenceSync: {
        status: 'failed',
        progress: 0,
        imported: Number(current?.imported || 0),
        startedAt: now,
        updatedAt: now,
        completedAt: now,
        cancelledAt: '',
        error: String(error.message || 'Meta could not start coexistence history sync.').slice(0, 240),
        historyRequestId,
        contactsRequestId
      }
    });
    throw httpError(error.status || 422, error.message || 'Meta could not start coexistence history sync.');
  }
  const sync = {
    status: 'running',
    progress: 0,
    imported: 0,
    startedAt: now,
    updatedAt: now,
    completedAt: '',
    cancelledAt: '',
    error: '',
    historyRequestId,
    contactsRequestId
  };
  await updateChannelRuntimeConfig(env, channel, { coexistenceSync: sync });
  return { ok: true, channelId: channel.channelId, coexistence: true, coexistenceSync: publicCoexistenceSync(sync) };
}

async function cancelWhatsAppCoexistenceHistorySync(env, workspaceId, channelId) {
  const channel = await loadWorkspaceWhatsAppChannel(env, workspaceId, channelId);
  if (channel.connectorType !== 'whatsapp_cloud' || !channel.config?.coexistence) {
    throw httpError(400, 'Cancel sync is only available for coexistence WhatsApp connections.');
  }
  const current = publicCoexistenceSync(channel.config?.coexistenceSync);
  if (!current || current.status !== 'running') {
    throw httpError(409, 'No coexistence history sync is running for this channel.');
  }
  const now = new Date().toISOString();
  const sync = {
    ...current,
    status: 'cancelled',
    updatedAt: now,
    cancelledAt: now,
    completedAt: now,
    error: 'Sync cancelled in Helixcer. Later Meta history chunks will be ignored.'
  };
  await updateChannelRuntimeConfig(env, channel, { coexistenceSync: sync });
  return { ok: true, channelId: channel.channelId, coexistenceSync: publicCoexistenceSync(sync) };
}

async function getChannelVerifyToken(env, workspaceId, channelId, principal) {
  const id = cleanId(channelId, 'Channel ID');
  const row = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,config_json,secret_key,workspace_id
    FROM channels WHERE channel_id=?1 AND workspace_id=?2`).bind(id, workspaceId).first();
  if (!row) throw httpError(404, 'Channel not found.');
  const connectorType = logicalConnectorType(row);
  if (!['whatsapp_cloud', 'instagram', 'facebook_messenger'].includes(connectorType)) {
    throw httpError(400, 'This channel does not use a webhook verify token.');
  }
  const channel = {
    channelId: row.channel_id,
    name: row.name,
    connectorType,
    config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key,
    workspaceId: row.workspace_id
  };
  let verifyToken = (await readChannelCredentials(env, channel)).verifyToken || '';
  if (connectorType === 'instagram' && usesSharedInstagramAppWebhook(env, channel.config)) {
    verifyToken = metaInstagramAppVerifyToken(env) || verifyToken;
  }
  if (!verifyToken) throw httpError(404, 'No webhook verify token is saved for this channel.');
  await audit(env, principal, 'read_verify_token', 'channel', id, {});
  return { ok: true, channelId: id, verifyToken };
}

async function verifyWhatsAppChannel(env, channel) {
  const channelId = channel.channelId;
  const credentials = await readChannelCredentials(env, channel);
  const token = credentials.accessToken;
  const wabaId = String(channel.config?.wabaId || '');
  const phoneNumberId = String(channel.config?.phoneNumberId || '');
  const verifyToken = credentials.verifyToken;
  const appSecret = credentials.appSecret;
  if (!token || !wabaId || !phoneNumberId || !verifyToken || !appSecret) {
    throw httpError(409, 'Secure WhatsApp credentials have not been fully configured.');
  }
  assertMetaAppSecret(appSecret, 422);
  const version = metaApiVersion(channel.config?.apiVersion);
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(wabaId)}/phone_numbers`);
  endpoint.searchParams.set('fields', 'id,display_phone_number,verified_name');
  endpoint.searchParams.set('limit', '100');
  const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } });
  const raw = await response.text();
  const data = safeJsonParse(raw, {});
  if (!response.ok) {
    if (isMetaObjectVisibilityError(data)) {
      throw httpError(422, 'The saved access token cannot access this Messaging/WhatsApp Business Account. Assign the token user or System User to this exact WhatsApp account, then regenerate the token with whatsapp_business_management.');
    }
    throw httpError(422, `Meta could not verify this WhatsApp number: ${providerError(data, response.status)}`);
  }
  const phone = Array.isArray(data.data) ? data.data.find(item => String(item?.id || '') === phoneNumberId) : null;
  if (!phone) throw httpError(422, 'The WhatsApp phone number does not belong to the configured WABA.');
  const subscriptionEndpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(wabaId)}/subscribed_apps`);
  const subscriptionResponse = await fetch(subscriptionEndpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  const subscriptionData = safeJsonParse(await subscriptionResponse.text(), {});
  if (!subscriptionResponse.ok || subscriptionData.success === false) {
    throw httpError(422, `Meta could not subscribe this app to the WhatsApp Business Account: ${providerError(subscriptionData, subscriptionResponse.status)}`);
  }
  const now = new Date().toISOString();
  const config = await updateChannelRuntimeConfig(env, channel, {
    apiVersion: version,
    credentialsVerifiedAt: now,
    subscribedAppsAt: now,
    verifiedProviderId: phoneNumberId,
    verifiedPhoneNumber: String(phone.display_phone_number || ''),
    verifiedName: String(phone.verified_name || '')
  });
  const obaStatus = await refreshWhatsAppObaStatusQuietly(env, channel, credentials);
  return {
    ok: true,
    channelId,
    obaStatus,
    health: config.webhookVerifiedAt ? 'connected' : 'webhook_required',
    verifiedPhoneNumber: config.verifiedPhoneNumber,
    verifiedName: config.verifiedName,
    credentialsVerifiedAt: config.credentialsVerifiedAt,
    subscribedToWaba: true,
    subscribedAppsAt: config.subscribedAppsAt,
    webhookVerifiedAt: config.webhookVerifiedAt || ''
  };
}

async function fetchWhatsAppObaStatus(env, channel, credentials) {
  const phoneNumberId = String(channel.config?.phoneNumberId || '');
  if (!credentials.accessToken || !phoneNumberId) {
    throw httpError(409, 'Secure WhatsApp credentials have not been fully configured.');
  }
  const version = metaApiVersion(channel.config?.apiVersion);
  const load = async fields => {
    const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}`);
    endpoint.searchParams.set('fields', fields);
    const response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${credentials.accessToken}` },
      signal: AbortSignal.timeout(6000)
    });
    return { response, data: safeJsonParse(await response.text(), {}) };
  };
  // The request-status object is not exposed to every app, so fall back to the
  // approved flag alone when Meta rejects the richer field list.
  let result = await load('is_official_business_account,official_business_account');
  if (!result.response.ok) result = await load('is_official_business_account');
  if (!result.response.ok) {
    throw httpError(422, `Meta could not check the official business account status: ${providerError(result.data, result.response.status)}`);
  }
  return parseWhatsAppObaStatus(result.data, { requested: Boolean(channel.config?.obaRequestedAt) });
}

async function refreshWhatsAppObaStatus(env, channel, credentials) {
  const status = await fetchWhatsAppObaStatus(env, channel, credentials);
  await updateChannelRuntimeConfig(env, channel, { obaStatus: status, obaCheckedAt: new Date().toISOString() });
  return status;
}

async function refreshWhatsAppObaStatusQuietly(env, channel, credentials = null) {
  try {
    return await refreshWhatsAppObaStatus(env, channel, credentials || await readChannelCredentials(env, channel));
  } catch (error) {
    console.warn('whatsapp_oba_status_check_failed', { channelId: channel.channelId, error: cleanError(error) });
    return String(channel.config?.obaStatus || '');
  }
}

async function requestWorkspaceWhatsAppOba(env, workspaceId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Official business account request must be an object.');
  rejectUnknownKeys(payload, new Set([
    'channelId', 'businessWebsiteUrl', 'primaryCountryOfOperation', 'primaryLanguage',
    'parentBusinessOrBrand', 'additionalSupportingInformation', 'supportingLinks'
  ]), 'official business account request');
  const channel = await loadWorkspaceWhatsAppProfileChannel(env, workspaceId, payload.channelId, principal);
  const credentials = await readChannelCredentials(env, channel);
  const phoneNumberId = String(channel.config?.phoneNumberId || '');
  if (!credentials.accessToken || !phoneNumberId) {
    throw httpError(409, 'The WhatsApp access token is not configured.');
  }
  let request;
  try {
    request = validateWhatsAppObaRequest(payload);
  } catch (error) {
    throw httpError(error.status || 400, error.message);
  }
  const current = await refreshWhatsAppObaStatusQuietly(env, channel, credentials);
  if (current === 'approved') throw httpError(409, 'This WhatsApp number is already an official business account.');
  if (current === 'pending') throw httpError(409, 'An official business account request is already pending review.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/official_business_account`);
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `Bearer ${credentials.accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(whatsAppObaRequestBody(request))
  });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok || data.success === false) {
    throw httpError(422, `Meta could not submit the official business account request: ${providerError(data, response.status)}`);
  }
  const now = new Date().toISOString();
  await updateChannelRuntimeConfig(env, channel, { obaStatus: 'pending', obaRequestedAt: now, obaCheckedAt: now });
  return { ok: true, channelId: channel.channelId, obaStatus: 'pending', obaRequestedAt: now };
}

async function verifyTelegramChannel(env, channel, request) {
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.botToken || !credentials.webhookSecret) {
    throw httpError(409, 'Secure Telegram credentials have not been fully configured.');
  }
  const base = `https://api.telegram.org/bot${credentials.botToken}`;
  const identityResponse = await fetch(`${base}/getMe`);
  const identityData = safeJsonParse(await identityResponse.text(), {});
  if (!identityResponse.ok || identityData.ok === false) {
    throw httpError(422, `Telegram could not verify this bot: ${providerError(identityData, identityResponse.status)}`);
  }
  const now = new Date().toISOString();
  const user = identityData.result || {};
  const botId = String(user.id || '');
  if (!botId) throw httpError(422, 'Telegram did not return a bot identity.');
  await assertUniqueVerifiedProviderId(env, channel.workspaceId, 'telegram', channel.channelId, botId);
  let config = await updateChannelRuntimeConfig(env, channel, {
    credentialsVerifiedAt: now, verifiedProviderId: botId, verifiedName: String(user.first_name || ''),
    verifiedUsername: String(user.username || '')
  });
  const callbackUrl = `${new URL(request.url).origin}/webhooks/telegram/${encodeURIComponent(channel.channelId)}`;
  const webhookResponse = await fetch(`${base}/setWebhook`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: callbackUrl, secret_token: credentials.webhookSecret, allowed_updates: ['message', 'edited_message', 'channel_post'] })
  });
  const webhookData = safeJsonParse(await webhookResponse.text(), {});
  if (!webhookResponse.ok || webhookData.ok === false) {
    throw httpError(422, `Telegram could not set the webhook: ${providerError(webhookData, webhookResponse.status)}`);
  }
  config = await updateChannelRuntimeConfig(env, channel, { webhookVerifiedAt: now });
  return { ok: true, channelId: channel.channelId, health: 'connected', verifiedName: config.verifiedName,
    verifiedUsername: config.verifiedUsername, credentialsVerifiedAt: now, webhookVerifiedAt: now };
}

async function verifyInstagramChannel(env, channel) {
  const credentials = await readChannelCredentials(env, channel);
  const accountId = String(channel.config?.instagramAccountId || '');
  if (!credentials.accessToken || !credentials.verifyToken || !credentials.appSecret || !accountId) {
    throw httpError(409, 'Secure Instagram credentials have not been fully configured.');
  }
  assertMetaAppSecret(credentials.appSecret, 422);
  const version = metaApiVersion(channel.config?.apiVersion);
  const graphHost = instagramGraphApiHost(channel);
  let verifiedUsername = '';
  if (String(channel.config?.authMode || '') === 'unified_login') {
    const endpoint = new URL(`${graphHost}/${encodeURIComponent(version)}/${encodeURIComponent(accountId)}`);
    endpoint.searchParams.set('fields', 'id,username,name');
    const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${credentials.accessToken}` } });
    const data = safeJsonParse(await response.text(), {});
    if (!response.ok) throw httpError(422, `Meta could not verify this Instagram account: ${providerError(data, response.status)}`);
    if (String(data.id || '') !== accountId) throw httpError(422, 'Meta returned a different Instagram account.');
    verifiedUsername = String(data.username || data.name || '');
  } else {
    const endpoint = new URL(`${graphHost}/${encodeURIComponent(version)}/me`);
    endpoint.searchParams.set('fields', 'user_id,username');
    const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${credentials.accessToken}` } });
    const data = safeJsonParse(await response.text(), {});
    if (!response.ok) throw httpError(422, `Meta could not verify this Instagram account: ${providerError(data, response.status)}`);
    if (String(data.user_id || '') !== accountId) throw httpError(422, 'Meta returned a different Instagram account.');
    verifiedUsername = String(data.username || '');
  }
  let subscribedAppsAt = channel.config?.subscribedAppsAt || '';
  try {
    await subscribeInstagramAccountWebhooks({
      env,
      accessToken: credentials.accessToken,
      instagramAccountId: accountId,
      authMode: channel.config?.authMode || 'instagram_login',
      apiVersion: version
    });
    subscribedAppsAt = new Date().toISOString();
  } catch (error) {
    throw httpError(error.status || 422,
      error.message || 'Meta could not subscribe Helixcer to this Instagram account.');
  }
  const now = new Date().toISOString();
  const config = await updateChannelRuntimeConfig(env, channel, {
    apiVersion: version, credentialsVerifiedAt: now, verifiedProviderId: accountId,
    verifiedName: verifiedUsername, verifiedUsername, subscribedAppsAt
  });
  await refreshInstagramPlaceholderProfiles(env, channel, credentials).catch(() => {});
  return { ok: true, channelId: channel.channelId, health: config.webhookVerifiedAt ? 'connected' : 'webhook_required',
    verifiedName: config.verifiedName, verifiedUsername: config.verifiedUsername,
    credentialsVerifiedAt: now, subscribedAppsAt, webhookVerifiedAt: config.webhookVerifiedAt || '' };
}

async function verifyFacebookMessengerChannel(env, channel) {
  const credentials = await readChannelCredentials(env, channel);
  const pageId = String(channel.config?.pageId || '');
  if (!credentials.accessToken || !credentials.verifyToken || !credentials.appSecret || !pageId) {
    throw httpError(409, 'Secure Messenger credentials have not been fully configured.');
  }
  assertMetaAppSecret(credentials.appSecret, 422);
  const version = metaApiVersion(channel.config?.apiVersion);
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}`);
  endpoint.searchParams.set('fields', 'id,name');
  const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${credentials.accessToken}` } });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) throw httpError(422, `Meta could not verify this Facebook Page: ${providerError(data, response.status)}`);
  if (String(data.id || '') !== pageId) throw httpError(422, 'Meta returned a different Facebook Page.');
  try {
    await subscribeMessengerPageWebhooks({
      env,
      accessToken: credentials.accessToken,
      pageId,
      apiVersion: version
    });
  } catch (error) {
    throw httpError(error.status || 422,
      error.message || 'Meta could not subscribe this app to the Facebook Page.');
  }
  const now = new Date().toISOString();
  const sharedReady = usesSharedMessengerAppWebhook(env, channel.config)
    && Boolean(metaMessengerAppVerifyToken(env));
  const config = await updateChannelRuntimeConfig(env, channel, {
    apiVersion: version,
    credentialsVerifiedAt: now,
    subscribedAppsAt: now,
    verifiedProviderId: pageId,
    verifiedName: String(data.name || channel.config?.pageName || ''),
    // Shared Meta App callback is verified once in the dashboard; Page subscribe
    // after Login connects this channel without waiting for another handshake.
    webhookVerifiedAt: channel.config?.webhookVerifiedAt || (sharedReady ? now : '')
  });
  await refreshFacebookMessengerPlaceholderProfiles(env, channel, credentials).catch(() => {});
  return {
    ok: true,
    channelId: channel.channelId,
    health: config.webhookVerifiedAt ? 'connected' : 'webhook_required',
    verifiedName: config.verifiedName,
    credentialsVerifiedAt: now,
    subscribedAppsAt: config.subscribedAppsAt,
    webhookVerifiedAt: config.webhookVerifiedAt || ''
  };
}

async function updateChannelRuntimeConfig(env, channel, patch) {
  const config = { ...(channel.config || {}) };
  for (const [key, value] of Object.entries(patch || {})) {
    if (value === undefined || value === null || value === '') delete config[key];
    else config[key] = value;
  }
  const now = new Date().toISOString();
  try {
    await env.DB.prepare('UPDATE channels SET config_json=?3,updated_at=?4 WHERE channel_id=?1 AND workspace_id=?2')
      .bind(channel.channelId, channel.workspaceId, JSON.stringify(config), now).run();
  } catch (error) {
    if (isUniqueConstraintError(error)) throw httpError(409, 'This provider identity is already connected in the workspace.');
    throw error;
  }
  channel.config = config;
  return config;
}

async function verifyGoogleReviewsChannel(env, channel, fetchImpl = fetch) {
  const accountId = String(channel.config?.accountId || '');
  const locationId = String(channel.config?.locationId || '');
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.refreshToken || !accountId || !locationId) {
    throw httpError(409, 'Connect Google Reviews with Google before verifying this location.');
  }
  let accessToken = credentials.accessToken || '';
  let reviewSummary;
  try {
    if (!accessToken) throw httpError(422, 'Google access token is missing.');
    reviewSummary = await verifyGoogleBusinessLocation(accessToken, accountId, locationId, fetchImpl);
  } catch (firstError) {
    if (Number(firstError?.status) === 400) throw firstError;
    const refreshed = await refreshGoogleBusinessToken(env, credentials.refreshToken, fetchImpl);
    accessToken = refreshed.accessToken;
    await storeChannelCredentials(env, channel, {
      accessToken,
      refreshToken: refreshed.refreshToken || credentials.refreshToken
    });
    reviewSummary = await verifyGoogleBusinessLocation(accessToken, accountId, locationId, fetchImpl);
  }
  const now = new Date().toISOString();
  const config = await updateChannelRuntimeConfig(env, channel, {
    credentialsVerifiedAt: now,
    webhookVerifiedAt: now,
    verifiedProviderId: locationId,
    verifiedName: String(channel.config?.locationName || channel.config?.accountName || locationId)
  });
  return {
    ok: true,
    channelId: channel.channelId,
    health: 'connected',
    verifiedName: config.verifiedName,
    credentialsVerifiedAt: now,
    webhookVerifiedAt: now,
    totalReviewCount: reviewSummary.totalReviewCount,
    averageRating: reviewSummary.averageRating
  };
}

async function googleReviewsAccessToken(env, channel, fetchImpl = fetch) {
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.refreshToken) {
    throw httpError(409, 'Google Reviews refresh token is missing. Reconnect with Google.');
  }
  let accessToken = String(credentials.accessToken || '');
  if (accessToken) return { accessToken, refreshToken: credentials.refreshToken };
  const refreshed = await refreshGoogleBusinessToken(env, credentials.refreshToken, fetchImpl);
  accessToken = refreshed.accessToken;
  await storeChannelCredentials(env, channel, {
    accessToken,
    refreshToken: refreshed.refreshToken || credentials.refreshToken
  });
  return { accessToken, refreshToken: refreshed.refreshToken || credentials.refreshToken };
}

async function withGoogleReviewsAccessToken(env, channel, work, fetchImpl = fetch) {
  let token = await googleReviewsAccessToken(env, channel, fetchImpl);
  try {
    return await work(token.accessToken);
  } catch (error) {
    if (![401, 403, 422].includes(Number(error?.status))) throw error;
    const refreshed = await refreshGoogleBusinessToken(env, token.refreshToken, fetchImpl);
    await storeChannelCredentials(env, channel, {
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken || token.refreshToken
    });
    return work(refreshed.accessToken);
  }
}

async function findGoogleReviewsChannelByLocation(env, accountId, locationId) {
  const account = String(accountId || '').trim();
  const location = String(locationId || '').trim();
  if (!account || !location) return null;
  const row = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,workspace_id
    FROM channels
    WHERE enabled=1 AND provider_type='google_reviews'
      AND json_extract(config_json,'$.accountId')=?1
      AND json_extract(config_json,'$.locationId')=?2
    LIMIT 1`).bind(account, location).first();
  if (!row) return null;
  return {
    channelId: row.channel_id,
    name: row.name,
    connectorType: logicalConnectorType(row),
    capabilities: safeJsonParse(row.capabilities_json, []),
    config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key,
    workspaceId: row.workspace_id
  };
}

function requireGoogleReviewsWebhookAuth(request, env) {
  const expected = String(env.GOOGLE_REVIEWS_WEBHOOK_TOKEN || '').trim();
  if (!expected) return;
  const url = new URL(request.url);
  const provided = String(
    url.searchParams.get('token')
    || request.headers.get('X-Helixcer-Google-Reviews-Token')
    || ''
  ).trim();
  const bearer = String(request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!timingSafeEqual(provided, expected) && !timingSafeEqual(bearer, expected)) {
    throw httpError(401, 'Invalid Google Reviews webhook token.');
  }
}

async function handleGoogleReviewsPubSubWebhook(request, env, ctx) {
  try {
    requireGoogleReviewsWebhookAuth(request, env);
  } catch (error) {
    return json({ ok: false, error: error.message || 'Unauthorized.' }, error.status || 401);
  }
  const raw = await readBoundedText(request, MAX_RAW_PAYLOAD);
  const body = safeJsonParse(raw, null);
  if (!body) return json({ ok: false, error: 'Invalid JSON.' }, 400);
  const push = decodePubSubPushMessage(body);
  if (!push) return json({ ok: false, error: 'Invalid Pub/Sub push envelope.' }, 400);
  // Acknowledge empty keep-alive / probe messages.
  if (!push.data || typeof push.data !== 'object') return json({ ok: true, ignored: true });
  const notice = parseGoogleReviewNotification(push.data);
  if (!['NEW_REVIEW', 'UPDATED_REVIEW'].includes(notice.type)) {
    return json({ ok: true, ignored: true, type: notice.type || '' });
  }
  if (!notice.accountId || !notice.locationId || !notice.reviewName) {
    return json({ ok: false, error: 'Review notification is missing location or review name.' }, 400);
  }
  const channel = await findGoogleReviewsChannelByLocation(env, notice.accountId, notice.locationId);
  if (!channel) return json({ ok: true, unmatched: true });
  try {
    const review = await withGoogleReviewsAccessToken(env, channel, (accessToken) => (
      getGoogleBusinessReview(accessToken, notice.reviewName)
    ));
    const result = await ingestGoogleReview(env, channel, review, {
      rawPayload: { pubsub: body, notice, review },
      quiet: false,
      ctx
    });
    const now = new Date().toISOString();
    await updateChannelRuntimeConfig(env, channel, {
      lastWebhookAt: now,
      webhookVerifiedAt: channel.config?.webhookVerifiedAt || now,
      reviewsSync: {
        ...(channel.config?.reviewsSync || {}),
        lastWebhookAt: now,
        status: 'live',
        error: ''
      }
    });
    await broadcast(env, channel.workspaceId, {
      type: 'webhook.received',
      channelId: channel.channelId,
      received: result.imported ? 1 : 0,
      updated: result.updated ? 1 : 0,
      provider: 'google_reviews'
    });
    return json({
      ok: true,
      channelId: channel.channelId,
      imported: Boolean(result.imported),
      updated: Boolean(result.updated)
    });
  } catch (error) {
    await updateChannelRuntimeConfig(env, channel, {
      reviewsSync: {
        ...(channel.config?.reviewsSync || {}),
        status: 'error',
        error: String(error.message || 'Google Reviews webhook failed.').slice(0, 240)
      }
    }).catch(() => {});
    return json({ ok: false, error: String(error.message || 'Google Reviews webhook failed.').slice(0, 240) },
      Number(error.status) || 500);
  }
}

async function ingestGoogleReview(env, channel, review, { rawPayload = review, quiet = false, ctx = null } = {}) {
  const event = normalizeGoogleReviewToInbound(review);
  const existing = await env.DB.prepare(`SELECT message_id,conversation_id,contact_id,identity_id,text,payload_json,timestamp
    FROM messages
    WHERE workspace_id=?1 AND channel_id=?2 AND provider_message_id=?3
    LIMIT 1`).bind(channel.workspaceId, channel.channelId, event.providerMessageId).first();
  if (!existing) {
    const stored = await storeLiveInbound(env, channel, event, {
      ...(rawPayload && typeof rawPayload === 'object' ? rawPayload : { review }),
      googleReview: event.review
    }, !quiet ? ctx : null);
    if (!stored) return { imported: false, updated: false };
    await broadcastStoredInbound(env, channel, stored);
    return { imported: true, updated: false, stored };
  }

  const nextPayload = truncateJson({
    ...(safeJsonParse(existing.payload_json, {}) || {}),
    googleReview: event.review,
    providerMessageId: event.providerMessageId
  });
  const nextText = String(event.text || '').slice(0, MAX_TEXT_LENGTH);
  const nextTimestamp = normalizeTimestamp(event.timestamp, existing.timestamp || new Date().toISOString());
  const changed = nextText !== String(existing.text || '')
    || nextPayload !== String(existing.payload_json || '')
    || nextTimestamp !== String(existing.timestamp || '');
  if (!changed) return { imported: false, updated: false };

  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE messages
    SET text=?4, payload_json=?5, timestamp=?6, message_type='review'
    WHERE workspace_id=?1 AND channel_id=?2 AND message_id=?3`)
    .bind(channel.workspaceId, channel.channelId, existing.message_id, nextText, nextPayload, nextTimestamp)
    .run();
  await env.DB.prepare(`UPDATE conversations SET last_message_at=?3, updated_at=?4
    WHERE workspace_id=?1 AND conversation_id=?2`)
    .bind(channel.workspaceId, existing.conversation_id, nextTimestamp, now)
    .run();
  const stored = {
    messageId: existing.message_id,
    conversationId: existing.conversation_id,
    senderName: event.displayName,
    preview: nextText,
    messageType: 'review',
    message: {
      messageId: existing.message_id,
      conversationId: existing.conversation_id,
      channelId: channel.channelId,
      contactIdentityId: existing.identity_id,
      identityId: existing.identity_id,
      direction: 'inbound',
      messageType: 'review',
      text: nextText,
      status: 'received',
      timestamp: nextTimestamp,
      channelMessageId: event.providerMessageId,
      error: '',
      senderName: event.displayName,
      connectorType: channel.connectorType,
      channelName: channel.name || '',
      channelProfileId: event.channelProfileId,
      attachment: null,
      reply: null
    },
    conversation: await getConversationItem(env, channel.workspaceId, existing.conversation_id)
  };
  await broadcastStoredInbound(env, channel, stored);
  return { imported: false, updated: true, stored };
}

async function ensureGoogleReviewsNotifications(env, channel, fetchImpl = fetch) {
  const topic = String(env.GOOGLE_BUSINESS_PUBSUB_TOPIC || '').trim();
  if (!topic || !channel) return;
  const reviewsSync = channel.config?.reviewsSync || {};
  if (String(reviewsSync.pubsubTopic || '').trim() === topic && reviewsSync.notificationsRegisteredAt) return;
  const attemptedAt = Date.parse(String(reviewsSync.notificationAttemptedAt || ''));
  if (Number.isFinite(attemptedAt) && Date.now() - attemptedAt < 15 * 60 * 1000) return;
  try {
    await registerGoogleReviewsNotifications(env, channel, fetchImpl);
    if (channel.config?.reviewsSync?.notificationError || channel.config?.reviewsSync?.notificationAttemptedAt) {
      const next = { ...(channel.config.reviewsSync || {}) };
      delete next.notificationError;
      delete next.notificationAttemptedAt;
      await updateChannelRuntimeConfig(env, channel, { reviewsSync: next });
    }
  } catch (error) {
    await updateChannelRuntimeConfig(env, channel, {
      reviewsSync: {
        ...(channel.config?.reviewsSync || {}),
        notificationError: String(error.message || 'Notification registration failed.').slice(0, 240),
        notificationAttemptedAt: new Date().toISOString()
      }
    }).catch(() => {});
  }
}

async function registerGoogleReviewsNotifications(env, channel, fetchImpl = fetch) {
  const topic = String(env.GOOGLE_BUSINESS_PUBSUB_TOPIC || '').trim();
  if (!topic) {
    return { ok: false, skipped: true, reason: 'GOOGLE_BUSINESS_PUBSUB_TOPIC is not configured.' };
  }
  const accountId = String(channel.config?.accountId || '').trim();
  if (!accountId) throw httpError(409, 'Google Business account ID is missing.');
  const setting = await withGoogleReviewsAccessToken(env, channel, (accessToken) => (
    updateGoogleBusinessNotificationSetting(accessToken, accountId, {
      pubsubTopic: topic,
      notificationTypes: ['NEW_REVIEW', 'UPDATED_REVIEW']
    }, fetchImpl)
  ), fetchImpl);
  const now = new Date().toISOString();
  await updateChannelRuntimeConfig(env, channel, {
    reviewsSync: {
      ...(channel.config?.reviewsSync || {}),
      notificationsRegisteredAt: now,
      pubsubTopic: topic,
      status: channel.config?.reviewsSync?.status || 'registered',
      error: ''
    }
  });
  return { ok: true, setting, notificationsRegisteredAt: now };
}

async function syncGoogleReviewsChannel(env, workspaceId, channelId, {
  mode = 'incremental',
  maxPages = 4,
  fetchImpl = fetch,
  ctx = null
} = {}) {
  const id = cleanId(channelId, 'Channel ID');
  const channel = await getChannel(env, id, 'google_reviews', workspaceId);
  if (!channel) throw httpError(404, 'Google Reviews channel not found.');
  const accountId = String(channel.config?.accountId || '').trim();
  const locationId = String(channel.config?.locationId || '').trim();
  if (!accountId || !locationId) throw httpError(409, 'Google Business location is not configured.');

  const quiet = mode !== 'manual';
  let imported = 0;
  let updated = 0;
  let pages = 0;
  let pageToken = '';
  let newestUpdateTime = String(channel.config?.reviewsSync?.newestUpdateTime || '');
  const watermark = mode === 'initial' || mode === 'manual'
    ? ''
    : String(channel.config?.reviewsSync?.newestUpdateTime || '');

  await updateChannelRuntimeConfig(env, channel, {
    reviewsSync: {
      ...(channel.config?.reviewsSync || {}),
      status: 'syncing',
      error: ''
    }
  });

  try {
    do {
      const page = await withGoogleReviewsAccessToken(env, channel, (accessToken) => (
        listGoogleBusinessReviews(accessToken, accountId, locationId, {
          pageSize: 50,
          pageToken,
          orderBy: 'updateTime desc'
        }, fetchImpl)
      ), fetchImpl);
      pages += 1;
      let reachedWatermark = false;
      for (const review of page.reviews) {
        const updateTime = String(review.updateTime || review.createTime || '');
        if (watermark && updateTime && updateTime <= watermark) {
          reachedWatermark = true;
          break;
        }
        if (updateTime && (!newestUpdateTime || updateTime > newestUpdateTime)) newestUpdateTime = updateTime;
        const result = await ingestGoogleReview(env, channel, review, {
          rawPayload: { googleReviewList: true, review },
          quiet,
          ctx
        });
        if (result.imported) imported += 1;
        if (result.updated) updated += 1;
      }
      pageToken = reachedWatermark ? '' : String(page.nextPageToken || '');
    } while (pageToken && pages < maxPages);

    const now = new Date().toISOString();
    const reviewsSync = {
      ...(channel.config?.reviewsSync || {}),
      status: 'idle',
      imported: Number(channel.config?.reviewsSync?.imported || 0) + imported,
      updated: Number(channel.config?.reviewsSync?.updated || 0) + updated,
      lastSyncAt: now,
      newestUpdateTime: newestUpdateTime || channel.config?.reviewsSync?.newestUpdateTime || '',
      error: ''
    };
    await updateChannelRuntimeConfig(env, channel, {
      lastWebhookAt: now,
      webhookVerifiedAt: channel.config?.webhookVerifiedAt || now,
      reviewsSync
    });
    // Existing channels connected while the Pub/Sub topic was unset never registered
    // notifications. Register after the sync write so the stored topic is kept.
    await ensureGoogleReviewsNotifications(env, channel, fetchImpl);
    return {
      ok: true,
      channelId: channel.channelId,
      imported,
      updated,
      pages,
      reviewsSync: publicGoogleReviewsSync(reviewsSync)
    };
  } catch (error) {
    await updateChannelRuntimeConfig(env, channel, {
      reviewsSync: {
        ...(channel.config?.reviewsSync || {}),
        status: 'error',
        error: String(error.message || 'Google Reviews sync failed.').slice(0, 240)
      }
    }).catch(() => {});
    await ensureGoogleReviewsNotifications(env, channel, fetchImpl);
    throw error;
  }
}

async function bootstrapGoogleReviewsChannel(env, workspaceId, channelId) {
  const channel = await getChannel(env, channelId, 'google_reviews', workspaceId);
  if (!channel) return;
  try {
    await registerGoogleReviewsNotifications(env, channel);
  } catch (error) {
    await updateChannelRuntimeConfig(env, channel, {
      reviewsSync: {
        ...(channel.config?.reviewsSync || {}),
        status: 'error',
        error: String(error.message || 'Notification registration failed.').slice(0, 240)
      }
    }).catch(() => {});
  }
  await syncGoogleReviewsChannel(env, workspaceId, channelId, { mode: 'initial', maxPages: 4 });
  await broadcast(env, workspaceId, { type: 'channel.updated', channelId });
}

async function syncDueGoogleReviewsChannels(env) {
  const cutoff = new Date(Date.now() - (15 * 60 * 1000)).toISOString();
  const rows = await env.DB.prepare(`SELECT channel_id,workspace_id,config_json
    FROM channels
    WHERE enabled=1 AND provider_type='google_reviews'
    ORDER BY updated_at ASC
    LIMIT 20`).all();
  let synced = 0;
  for (const row of rows.results || []) {
    const config = safeJsonParse(row.config_json, {});
    const lastSyncAt = String(config?.reviewsSync?.lastSyncAt || '');
    const status = String(config?.reviewsSync?.status || '');
    if (status === 'syncing') continue;
    if (lastSyncAt && lastSyncAt > cutoff) continue;
    try {
      await syncGoogleReviewsChannel(env, row.workspace_id, row.channel_id, {
        mode: lastSyncAt ? 'incremental' : 'initial',
        maxPages: lastSyncAt ? 2 : 4
      });
      synced += 1;
    } catch {
      // Keep polling other channels; failures are stored on reviewsSync.error.
    }
    if (synced >= 3) break;
  }
  return { ok: true, synced };
}

async function startInstagramLoginChannelOAuth(request, env, principal) {
  requireInstagramLoginConfig(env);
  const url = new URL(request.url);
  const returnTo = validateReturnTo(url.searchParams.get('return_to') || url.searchParams.get('returnTo') || '/channels', env);
  const channelName = String(url.searchParams.get('name') || '').trim().slice(0, 80);
  const channelIdRaw = String(url.searchParams.get('channelId') || '').trim();
  let channelId = '';
  if (channelIdRaw) {
    channelId = cleanId(channelIdRaw, 'Channel ID');
    const existing = await env.DB.prepare(`SELECT channel_id,provider_type,name FROM channels
      WHERE channel_id=?1 AND workspace_id=?2`).bind(channelId, principal.workspace.workspaceId).first();
    if (!existing) throw httpError(404, 'Channel not found.');
    if (logicalConnectorType(existing) !== 'instagram') {
      throw httpError(400, 'Only Instagram connections can be linked with Login with Instagram.');
    }
  }
  const previousState = readInstagramOAuthCookie(request);
  if (previousState) {
    await env.DB.prepare('DELETE FROM instagram_login_oauth_states WHERE state_hash=?1')
      .bind(await hashToken(previousState)).run();
  }
  const state = randomOAuthToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
  await env.DB.prepare(`INSERT INTO instagram_login_oauth_states
      (state_hash,workspace_id,user_id,channel_id,channel_name,return_to,expires_at,created_at)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8)`)
    .bind(await hashToken(state), principal.workspace.workspaceId, principal.user.userId,
      channelId || null, channelName, returnTo, expiresAt, now.toISOString()).run();
  const authorizeUrl = buildInstagramAuthorizeUrl({ request, env, state });
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorizeUrl,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': instagramOAuthCookieHeader(state, 10 * 60)
    }
  });
}

async function finishMetaChannelOAuthResponse(request, env, fetchImpl = fetch) {
  // One Meta Valid OAuth Redirect URI serves Instagram + Messenger. Route by the
  // HttpOnly OAuth cookie that matches the returned state (never by path alone).
  const url = new URL(request.url);
  const state = String(url.searchParams.get('state') || '');
  const messengerCookie = readMessengerOAuthCookie(request) || '';
  const instagramCookie = readInstagramOAuthCookie(request) || '';
  if (state && messengerCookie && timingSafeEqual(state, messengerCookie)) {
    return await finishMessengerLoginOAuthResponse(request, env, fetchImpl);
  }
  if (state && instagramCookie && timingSafeEqual(state, instagramCookie)) {
    return await finishInstagramLoginOAuthResponse(request, env, fetchImpl);
  }
  if (messengerCookie && !instagramCookie) {
    return await finishMessengerLoginOAuthResponse(request, env, fetchImpl);
  }
  if (instagramCookie && !messengerCookie) {
    return await finishInstagramLoginOAuthResponse(request, env, fetchImpl);
  }
  // Ambiguous or missing cookies: prefer Instagram for the historical /auth/meta/callback path,
  // Messenger for the dedicated /auth/messenger/callback alias.
  if (url.pathname === '/auth/messenger/callback') {
    return await finishMessengerLoginOAuthResponse(request, env, fetchImpl);
  }
  return await finishInstagramLoginOAuthResponse(request, env, fetchImpl);
}

async function finishInstagramLoginOAuthResponse(request, env, fetchImpl = fetch) {
  try {
    return await finishInstagramLoginOAuth(request, env, fetchImpl);
  } catch (error) {
    const message = String(error?.message || 'Instagram connection failed.');
    const target = googleBusinessFailureTarget(env);
    const headers = new Headers({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': clearInstagramOAuthCookieHeader()
    });
    if (!target) {
      return new Response(`Instagram connection failed: ${message}`, {
        status: Number(error?.status) >= 500 ? 503 : (Number(error?.status) || 400),
        headers: { ...Object.fromEntries(headers), 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
    target.searchParams.set('instagram_error', message.slice(0, 240));
    target.hash = 'channels';
    headers.set('Location', target.toString());
    return new Response(null, { status: 302, headers });
  }
}

async function finishInstagramLoginOAuth(request, env, fetchImpl = fetch) {
  const url = new URL(request.url);
  if (url.searchParams.get('error')) {
    const description = String(url.searchParams.get('error_description') || 'Instagram authorization was cancelled or denied.')
      .replace(/\+/g, ' ')
      .trim();
    throw httpError(401, description || 'Instagram authorization was cancelled or denied.');
  }
  const code = String(url.searchParams.get('code') || '').replace(/#_+$/, '');
  const state = url.searchParams.get('state') || '';
  const cookieState = readInstagramOAuthCookie(request) || '';
  if (!code || !state || !cookieState || !timingSafeEqual(state, cookieState)) {
    throw httpError(400, 'Invalid Instagram OAuth state.');
  }
  const stateHash = await hashToken(state);
  const stored = await env.DB.prepare(`SELECT state_hash,workspace_id,user_id,channel_id,channel_name,return_to,expires_at
    FROM instagram_login_oauth_states WHERE state_hash=?1`).bind(stateHash).first();
  if (!stored || stored.expires_at <= new Date().toISOString()) throw httpError(400, 'Instagram OAuth state expired.');
  await env.DB.prepare('DELETE FROM instagram_login_oauth_states WHERE state_hash=?1').bind(stateHash).run();

  const tokenResult = await exchangeInstagramAuthorizationCode({ request, env, code, fetchImpl });
  const profile = await fetchInstagramLoginProfile(env, tokenResult.accessToken, fetchImpl);

  const workspaceId = stored.workspace_id;
  const forcedChannelId = String(stored.channel_id || '').trim();
  let channelId = forcedChannelId ? cleanId(forcedChannelId, 'Channel ID') : crypto.randomUUID();
  let existing = await env.DB.prepare('SELECT * FROM channels WHERE channel_id=?1 AND workspace_id=?2')
    .bind(channelId, workspaceId).first();
  if (forcedChannelId && !existing) throw httpError(404, 'Channel not found.');
  if (!forcedChannelId) {
    const byAccount = await env.DB.prepare(`SELECT * FROM channels
      WHERE workspace_id=?1 AND provider_type='instagram'
        AND json_extract(config_json,'$.instagramAccountId')=?2`)
      .bind(workspaceId, profile.userId).first();
    if (byAccount) {
      existing = byAccount;
      channelId = byAccount.channel_id;
    }
  }
  if (existing && logicalConnectorType(existing) !== 'instagram') {
    throw httpError(400, 'Only Instagram channels can complete Login with Instagram.');
  }

  const previousConfig = safeJsonParse(existing?.config_json, {});
  const channelName = cleanRequired(
    stored.channel_name || existing?.name || profile.username || 'Instagram',
    'Channel name',
    80
  );
  const apiVersion = metaGraphApiVersion(env, previousConfig.apiVersion || 'v26.0');
  const appId = instagramMetaAppId(env);
  const appSecret = instagramMetaAppSecret(env);
  assertMetaAppSecret(appSecret, 422);
  const now = new Date().toISOString();
  const config = {
    ...previousConfig,
    instagramAccountId: profile.userId,
    username: profile.username || previousConfig.username || '',
    appId,
    apiVersion,
    authMode: 'unified_login',
    credentialsVerifiedAt: now,
    verifiedProviderId: profile.userId,
    verifiedName: profile.username || profile.name || '',
    verifiedUsername: profile.username || ''
  };
  if (profile.clientBusinessId) config.clientBusinessId = profile.clientBusinessId;
  if (!config.username) delete config.username;
  if (!config.verifiedName) delete config.verifiedName;
  if (!config.verifiedUsername) delete config.verifiedUsername;
  await assertUniqueManagedConfig(env, workspaceId, 'instagram', channelId, config);
  const changedIdentity = editableConfigChanges('instagram', previousConfig, config)
    .filter(key => key === 'instagramAccountId' || key === 'appId');
  await assertProviderIdentityConfigMutable(env, workspaceId, existing, 'instagram', changedIdentity);

  const verifyToken = metaInstagramAppVerifyToken(env);
  if (!verifyToken) {
    throw httpError(503, 'META_WEBHOOK_VERIFY_TOKEN is not configured on the Worker.');
  }
  const capabilities = CONNECTOR_DEFINITIONS.instagram.capabilities;
  const enabled = 1;
  let saved;
  try {
    saved = await env.DB.prepare(`INSERT INTO channels
        (channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
      VALUES (?1,?2,'generic_http','instagram',?3,?4,?5,'DATABASE',?6,?6,?7)
      ON CONFLICT(channel_id) DO UPDATE SET name=excluded.name,connector_type=excluded.connector_type,
        provider_type=excluded.provider_type,enabled=excluded.enabled,capabilities_json=excluded.capabilities_json,
        config_json=excluded.config_json,secret_key='DATABASE',updated_at=excluded.updated_at
        WHERE channels.workspace_id=excluded.workspace_id`)
      .bind(channelId, channelName, enabled, JSON.stringify(capabilities), JSON.stringify(config), now, workspaceId).run();
  } catch (error) {
    if (isUniqueConstraintError(error)) throw httpError(409, 'This Instagram account is already connected in the workspace.');
    throw error;
  }
  if (!saved.meta?.changes) throw httpError(409, 'Channel ID is already used by another workspace.');

  await storeChannelCredentials(env, {
    workspaceId,
    channelId,
    connectorType: 'instagram'
  }, {
    accessToken: tokenResult.accessToken,
    verifyToken,
    appSecret
  }, stored.user_id || '');

  let subscribedAppsAt = '';
  try {
    await subscribeInstagramAccountWebhooks({
      env,
      accessToken: tokenResult.accessToken,
      instagramAccountId: profile.userId,
      authMode: 'unified_login',
      apiVersion
    });
    subscribedAppsAt = new Date().toISOString();
    await updateChannelRuntimeConfig(env, {
      workspaceId,
      channelId,
      connectorType: 'instagram',
      config
    }, { subscribedAppsAt });
  } catch {
    // Meta App Dashboard still needs the shared /webhooks/instagram-app callback once;
    // Register Webhook can retry account subscription afterward.
  }

  const actor = await env.DB.prepare('SELECT user_id,email FROM users WHERE user_id=?1')
    .bind(stored.user_id).first();
  const principal = {
    workspace: { workspaceId },
    user: { userId: stored.user_id, email: actor?.email || '' }
  };
  await audit(env, principal, existing ? 'update' : 'create', 'channel', channelId, {
    name: channelName,
    connectorType: 'instagram',
    enabled: true,
    authMode: 'unified_login',
    updatedCredentialFields: ['accessToken', 'verifyToken', 'appSecret'],
    instagramAccountId: profile.userId,
    username: profile.username || '',
    subscribedAppsAt: Boolean(subscribedAppsAt)
  });

  const returnTo = new URL(stored.return_to);
  returnTo.searchParams.set('instagram_connected', '1');
  returnTo.searchParams.set('instagram_channel', channelId);
  if (profile.username) returnTo.searchParams.set('instagram_username', profile.username);
  returnTo.searchParams.delete('instagram_error');
  if (!returnTo.hash) returnTo.hash = 'channels';
  return new Response(null, {
    status: 302,
    headers: {
      Location: returnTo.toString(),
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': clearInstagramOAuthCookieHeader()
    }
  });
}

async function startMessengerLoginChannelOAuth(request, env, principal) {
  requireMessengerLoginConfig(env);
  const url = new URL(request.url);
  const returnTo = validateReturnTo(url.searchParams.get('return_to') || url.searchParams.get('returnTo') || '/channels', env);
  const channelName = String(url.searchParams.get('name') || '').trim().slice(0, 80);
  const channelIdRaw = String(url.searchParams.get('channelId') || '').trim();
  let channelId = '';
  if (channelIdRaw) {
    channelId = cleanId(channelIdRaw, 'Channel ID');
    const existing = await env.DB.prepare(`SELECT channel_id,provider_type,name FROM channels
      WHERE channel_id=?1 AND workspace_id=?2`).bind(channelId, principal.workspace.workspaceId).first();
    if (!existing) throw httpError(404, 'Channel not found.');
    if (logicalConnectorType(existing) !== 'facebook_messenger') {
      throw httpError(400, 'Only Messenger connections can be linked with Login with Facebook.');
    }
  }
  const previousState = readMessengerOAuthCookie(request);
  if (previousState) {
    await env.DB.prepare('DELETE FROM messenger_login_oauth_states WHERE state_hash=?1')
      .bind(await hashToken(previousState)).run();
  }
  const state = randomOAuthToken(32);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
  await env.DB.prepare(`INSERT INTO messenger_login_oauth_states
      (state_hash,workspace_id,user_id,channel_id,channel_name,return_to,expires_at,created_at)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8)`)
    .bind(await hashToken(state), principal.workspace.workspaceId, principal.user.userId,
      channelId || null, channelName, returnTo, expiresAt, now.toISOString()).run();
  const authorizeUrl = buildMessengerAuthorizeUrl({ request, env, state });
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorizeUrl,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': messengerOAuthCookieHeader(state, 10 * 60)
    }
  });
}

async function finishMessengerLoginOAuthResponse(request, env, fetchImpl = fetch) {
  try {
    return await finishMessengerLoginOAuth(request, env, fetchImpl);
  } catch (error) {
    const message = String(error?.message || 'Messenger connection failed.');
    const target = googleBusinessFailureTarget(env);
    const headers = new Headers({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': clearMessengerOAuthCookieHeader()
    });
    if (!target) {
      return new Response(`Messenger connection failed: ${message}`, {
        status: Number(error?.status) >= 500 ? 503 : (Number(error?.status) || 400),
        headers: { ...Object.fromEntries(headers), 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
    target.searchParams.set('messenger_error', message.slice(0, 240));
    target.hash = 'channels';
    headers.set('Location', target.toString());
    return new Response(null, { status: 302, headers });
  }
}

async function finishMessengerLoginOAuth(request, env, fetchImpl = fetch) {
  const url = new URL(request.url);
  if (url.searchParams.get('error')) {
    const description = String(url.searchParams.get('error_description') || 'Facebook authorization was cancelled or denied.')
      .replace(/\+/g, ' ')
      .trim();
    throw httpError(401, description || 'Facebook authorization was cancelled or denied.');
  }
  const code = String(url.searchParams.get('code') || '').replace(/#_+$/, '');
  const state = url.searchParams.get('state') || '';
  const cookieState = readMessengerOAuthCookie(request) || '';
  if (!code || !state || !cookieState || !timingSafeEqual(state, cookieState)) {
    throw httpError(400, 'Invalid Messenger OAuth state.');
  }
  const stateHash = await hashToken(state);
  const stored = await env.DB.prepare(`SELECT state_hash,workspace_id,user_id,channel_id,channel_name,return_to,expires_at
    FROM messenger_login_oauth_states WHERE state_hash=?1`).bind(stateHash).first();
  if (!stored || stored.expires_at <= new Date().toISOString()) throw httpError(400, 'Messenger OAuth state expired.');
  await env.DB.prepare('DELETE FROM messenger_login_oauth_states WHERE state_hash=?1').bind(stateHash).run();

  const tokenResult = await exchangeMessengerAuthorizationCode({ request, env, code, fetchImpl });
  const workspaceId = stored.workspace_id;
  const forcedChannelId = String(stored.channel_id || '').trim();
  let preferredPageId = '';
  if (forcedChannelId) {
    const existingRow = await env.DB.prepare('SELECT config_json FROM channels WHERE channel_id=?1 AND workspace_id=?2')
      .bind(cleanId(forcedChannelId, 'Channel ID'), workspaceId).first();
    preferredPageId = String(safeJsonParse(existingRow?.config_json, {}).pageId || '').trim();
  }
  const profile = await fetchMessengerLoginProfile(env, tokenResult.accessToken, {
    preferredPageId,
    fetchImpl
  });

  let channelId = forcedChannelId ? cleanId(forcedChannelId, 'Channel ID') : crypto.randomUUID();
  let existing = await env.DB.prepare('SELECT * FROM channels WHERE channel_id=?1 AND workspace_id=?2')
    .bind(channelId, workspaceId).first();
  if (forcedChannelId && !existing) throw httpError(404, 'Channel not found.');
  if (!forcedChannelId) {
    const byPage = await env.DB.prepare(`SELECT * FROM channels
      WHERE workspace_id=?1 AND provider_type='facebook_messenger'
        AND json_extract(config_json,'$.pageId')=?2`)
      .bind(workspaceId, profile.pageId).first();
    if (byPage) {
      existing = byPage;
      channelId = byPage.channel_id;
    }
  }
  if (existing && logicalConnectorType(existing) !== 'facebook_messenger') {
    throw httpError(400, 'Only Messenger channels can complete Login with Facebook.');
  }

  const previousConfig = safeJsonParse(existing?.config_json, {});
  const channelName = cleanRequired(
    stored.channel_name || existing?.name || profile.pageName || 'Messenger',
    'Channel name',
    80
  );
  const apiVersion = metaGraphApiVersion(env, previousConfig.apiVersion || 'v26.0');
  const appId = messengerMetaAppId(env);
  const appSecret = messengerMetaAppSecret(env);
  assertMetaAppSecret(appSecret, 422);
  const now = new Date().toISOString();
  const config = {
    ...previousConfig,
    pageId: profile.pageId,
    pageName: profile.pageName || previousConfig.pageName || '',
    appId,
    apiVersion,
    authMode: 'facebook_login',
    credentialsVerifiedAt: now,
    verifiedProviderId: profile.pageId,
    verifiedName: profile.pageName || ''
  };
  if (!config.pageName) delete config.pageName;
  if (!config.verifiedName) delete config.verifiedName;
  await assertUniqueManagedConfig(env, workspaceId, 'facebook_messenger', channelId, config);
  const changedIdentity = editableConfigChanges('facebook_messenger', previousConfig, config)
    .filter(key => key === 'pageId' || key === 'appId');
  await assertProviderIdentityConfigMutable(env, workspaceId, existing, 'facebook_messenger', changedIdentity);

  const verifyToken = metaMessengerAppVerifyToken(env);
  if (!verifyToken) {
    throw httpError(503, 'META_WEBHOOK_VERIFY_TOKEN is not configured on the Worker.');
  }
  const capabilities = CONNECTOR_DEFINITIONS.facebook_messenger.capabilities;
  const enabled = 1;
  let saved;
  try {
    saved = await env.DB.prepare(`INSERT INTO channels
        (channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
      VALUES (?1,?2,'generic_http','facebook_messenger',?3,?4,?5,'DATABASE',?6,?6,?7)
      ON CONFLICT(channel_id) DO UPDATE SET name=excluded.name,connector_type=excluded.connector_type,
        provider_type=excluded.provider_type,enabled=excluded.enabled,capabilities_json=excluded.capabilities_json,
        config_json=excluded.config_json,secret_key='DATABASE',updated_at=excluded.updated_at
        WHERE channels.workspace_id=excluded.workspace_id`)
      .bind(channelId, channelName, enabled, JSON.stringify(capabilities), JSON.stringify(config), now, workspaceId).run();
  } catch (error) {
    if (isUniqueConstraintError(error)) throw httpError(409, 'This Facebook Page is already connected in the workspace.');
    throw error;
  }
  if (!saved.meta?.changes) throw httpError(409, 'Channel ID is already used by another workspace.');

  await storeChannelCredentials(env, {
    workspaceId,
    channelId,
    connectorType: 'facebook_messenger'
  }, {
    accessToken: profile.accessToken,
    verifyToken,
    appSecret
  }, stored.user_id || '');

  let subscribedAppsAt = '';
  try {
    await subscribeMessengerPageWebhooks({
      env,
      accessToken: profile.accessToken,
      pageId: profile.pageId,
      apiVersion
    });
    subscribedAppsAt = new Date().toISOString();
    const sharedReady = usesSharedMessengerAppWebhook(env, config)
      && Boolean(metaMessengerAppVerifyToken(env));
    await updateChannelRuntimeConfig(env, {
      workspaceId,
      channelId,
      connectorType: 'facebook_messenger',
      config
    }, {
      subscribedAppsAt,
      // Shared callback is verified once in Meta; mark ready after Page subscribe.
      webhookVerifiedAt: previousConfig.webhookVerifiedAt || (sharedReady ? subscribedAppsAt : '')
    });
  } catch {
    // Meta App Dashboard still needs the shared Messenger callback once;
    // Register Webhook / Verify connection can retry Page subscription afterward.
  }

  const actor = await env.DB.prepare('SELECT user_id,email FROM users WHERE user_id=?1')
    .bind(stored.user_id).first();
  const principal = {
    workspace: { workspaceId },
    user: { userId: stored.user_id, email: actor?.email || '' }
  };
  await audit(env, principal, existing ? 'update' : 'create', 'channel', channelId, {
    name: channelName,
    connectorType: 'facebook_messenger',
    enabled: true,
    authMode: 'facebook_login',
    updatedCredentialFields: ['accessToken', 'verifyToken', 'appSecret'],
    pageId: profile.pageId,
    pageName: profile.pageName || '',
    subscribedAppsAt: Boolean(subscribedAppsAt)
  });

  const returnTo = new URL(stored.return_to);
  returnTo.searchParams.set('messenger_connected', '1');
  returnTo.searchParams.set('messenger_channel', channelId);
  if (profile.pageName) returnTo.searchParams.set('messenger_page', profile.pageName);
  returnTo.searchParams.delete('messenger_error');
  if (!returnTo.hash) returnTo.hash = 'channels';
  return new Response(null, {
    status: 302,
    headers: {
      Location: returnTo.toString(),
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': clearMessengerOAuthCookieHeader()
    }
  });
}

async function startGoogleBusinessChannelOAuth(request, env, principal) {
  const url = new URL(request.url);
  const returnTo = validateReturnTo(url.searchParams.get('return_to') || url.searchParams.get('returnTo') || '/channels', env);
  const channelName = String(url.searchParams.get('name') || '').trim().slice(0, 80);
  const channelIdRaw = String(url.searchParams.get('channelId') || '').trim();
  let channelId = '';
  if (channelIdRaw) {
    channelId = cleanId(channelIdRaw, 'Channel ID');
    const existing = await env.DB.prepare(`SELECT channel_id,provider_type,name FROM channels
      WHERE channel_id=?1 AND workspace_id=?2`).bind(channelId, principal.workspace.workspaceId).first();
    if (!existing) throw httpError(404, 'Channel not found.');
    if (logicalConnectorType(existing) !== 'google_reviews') {
      throw httpError(400, 'Only Google Reviews connections can be linked with Google Business OAuth.');
    }
  }
  const previousState = readGoogleBusinessOAuthCookie(request);
  if (previousState) {
    await env.DB.prepare('DELETE FROM google_business_oauth_states WHERE state_hash=?1')
      .bind(await hashToken(previousState)).run();
  }
  const state = randomOAuthToken(32);
  const codeVerifier = randomOAuthToken(48);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
  await env.DB.prepare(`INSERT INTO google_business_oauth_states
      (state_hash,code_verifier,workspace_id,user_id,channel_id,channel_name,return_to,expires_at,created_at)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)`)
    .bind(await hashToken(state), codeVerifier, principal.workspace.workspaceId, principal.user.userId,
      channelId || null, channelName, returnTo, expiresAt, now.toISOString()).run();
  const authorizeUrl = await buildGoogleBusinessAuthorizeUrl({ request, env, state, codeVerifier });
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorizeUrl,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': googleBusinessOAuthCookieHeader(state, 10 * 60)
    }
  });
}

async function finishGoogleBusinessOAuthResponse(request, env, fetchImpl = fetch) {
  try {
    return await finishGoogleBusinessOAuth(request, env, fetchImpl);
  } catch (error) {
    const message = String(error?.message || 'Google Business connection failed.');
    const target = googleBusinessFailureTarget(env);
    const headers = new Headers({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': clearGoogleBusinessOAuthCookieHeader()
    });
    if (!target) {
      return new Response(`Google Business connection failed: ${message}`, {
        status: Number(error?.status) >= 500 ? 503 : (Number(error?.status) || 400),
        headers: { ...Object.fromEntries(headers), 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
    target.searchParams.set('google_reviews_error', message.slice(0, 240));
    target.hash = 'channels';
    headers.set('Location', target.toString());
    return new Response(null, { status: 302, headers });
  }
}

async function finishGoogleBusinessOAuth(request, env, fetchImpl = fetch) {
  const url = new URL(request.url);
  if (url.searchParams.get('error')) throw httpError(401, 'Google Business authorization was cancelled or denied.');
  const code = url.searchParams.get('code') || '';
  const state = url.searchParams.get('state') || '';
  const cookieState = readGoogleBusinessOAuthCookie(request) || '';
  if (!code || !state || !cookieState || !timingSafeEqual(state, cookieState)) {
    throw httpError(400, 'Invalid Google Business OAuth state.');
  }
  const stateHash = await hashToken(state);
  const stored = await env.DB.prepare(`SELECT state_hash,code_verifier,workspace_id,user_id,channel_id,channel_name,return_to,expires_at
    FROM google_business_oauth_states WHERE state_hash=?1`).bind(stateHash).first();
  if (!stored || stored.expires_at <= new Date().toISOString()) throw httpError(400, 'Google Business OAuth state expired.');
  await env.DB.prepare('DELETE FROM google_business_oauth_states WHERE state_hash=?1').bind(stateHash).run();

  const tokens = await exchangeGoogleBusinessCode({
    request, env, code, codeVerifier: stored.code_verifier, fetchImpl
  });
  if (!tokens.refreshToken) {
    throw httpError(422, 'Google did not return a refresh token. Remove Helixcer access in your Google Account permissions, then connect again.');
  }
  const locations = await listGoogleBusinessLocations(tokens.accessToken, fetchImpl);
  if (!locations.length) {
    throw httpError(422, 'No Google Business locations were found for this Google account.');
  }
  const googleEmail = await fetchGoogleBusinessEmail(tokens.accessToken, fetchImpl);
  const pendingId = crypto.randomUUID();
  const pendingToken = randomOAuthToken(32);
  const vaultChannelId = `pending:${pendingId}`;
  const encryptedAccessToken = await encryptChannelCredential(tokens.accessToken, env.CHANNEL_CREDENTIALS_KEY,
    stored.workspace_id, vaultChannelId, 'accessToken');
  const encryptedRefreshToken = await encryptChannelCredential(tokens.refreshToken, env.CHANNEL_CREDENTIALS_KEY,
    stored.workspace_id, vaultChannelId, 'refreshToken');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000).toISOString();
  await env.DB.prepare(`INSERT INTO google_business_pending
      (pending_id,pending_token_hash,workspace_id,user_id,channel_id,channel_name,encrypted_access_token,
       encrypted_refresh_token,google_email,locations_json,expires_at,created_at)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)`)
    .bind(pendingId, await hashToken(pendingToken), stored.workspace_id, stored.user_id, stored.channel_id,
      stored.channel_name || '', encryptedAccessToken, encryptedRefreshToken, googleEmail,
      JSON.stringify(locations.slice(0, 200)), expiresAt, now.toISOString()).run();

  const returnTo = new URL(stored.return_to);
  returnTo.searchParams.set('google_reviews_pending', pendingToken);
  returnTo.searchParams.delete('google_reviews_error');
  if (!returnTo.hash) returnTo.hash = 'channels';
  return new Response(null, {
    status: 302,
    headers: {
      Location: returnTo.toString(),
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': clearGoogleBusinessOAuthCookieHeader()
    }
  });
}

async function completeWhatsAppEmbeddedSignup(env, principal, payload, request, fetchImpl = fetch) {
  requireMetaEmbeddedSignupConfig(env);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw httpError(400, 'WhatsApp Embedded Signup payload is invalid.');
  }
  let session;
  try {
    session = parseWhatsAppEmbeddedSignupSession(payload);
  } catch (error) {
    throw httpError(error.status || 400, error.message || 'WhatsApp Embedded Signup payload is invalid.');
  }

  let tokenResult;
  try {
    tokenResult = await exchangeMetaEmbeddedSignupCode(env, session.code, fetchImpl);
  } catch (error) {
    throw httpError(error.status || 422, error.message || 'Meta could not exchange the Embedded Signup code.');
  }

  const workspaceId = principal.workspace.workspaceId;
  const forcedChannelId = String(payload.channelId || '').trim();
  const channelId = forcedChannelId ? cleanId(forcedChannelId, 'Channel ID') : crypto.randomUUID();
  const existing = await env.DB.prepare('SELECT * FROM channels WHERE channel_id=?1 AND workspace_id=?2')
    .bind(channelId, workspaceId).first();
  if (forcedChannelId && !existing) throw httpError(404, 'Channel not found.');
  if (!forcedChannelId && existing) throw httpError(409, 'Channel ID already exists.');
  if (existing && logicalConnectorType(existing) !== 'whatsapp_cloud') {
    throw httpError(400, 'Only WhatsApp channels can complete Login with Facebook.');
  }

  const previousConfig = safeJsonParse(existing?.config_json, {});
  const channelName = cleanRequired(
    payload.name || existing?.name || 'WhatsApp',
    'Channel name',
    80
  );
  const apiVersion = metaGraphApiVersion(env, previousConfig.apiVersion || 'v26.0');
  const now = new Date().toISOString();
  const coexistence = isWhatsAppCoexistenceSignup(session.event);
  const config = {
    ...previousConfig,
    wabaId: session.wabaId,
    phoneNumberId: session.phoneNumberId,
    apiVersion,
    authMode: 'embedded_signup',
    coexistence,
    businessId: session.businessId || previousConfig.businessId || '',
    credentialsVerifiedAt: now,
    subscribedAppsAt: now
  };
  if (!config.businessId) delete config.businessId;
  if (!config.coexistence) delete config.coexistence;
  await assertUniqueManagedConfig(env, workspaceId, 'whatsapp_cloud', channelId, config);
  const changedIdentity = editableConfigChanges('whatsapp_cloud', previousConfig, config)
    .filter(key => key === 'wabaId' || key === 'phoneNumberId');
  await assertProviderIdentityConfigMutable(env, workspaceId, existing, 'whatsapp_cloud', changedIdentity);

  const verifyToken = generateWhatsAppVerifyToken();
  const appSecret = String(env.META_APP_SECRET || '').trim();
  assertMetaAppSecret(appSecret, 422);

  const capabilities = CONNECTOR_DEFINITIONS.whatsapp_cloud.capabilities;
  const enabled = payload.enabled === false ? 0 : 1;
  let saved;
  try {
    saved = await env.DB.prepare(`INSERT INTO channels
        (channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
      VALUES (?1,?2,'whatsapp_cloud','whatsapp_cloud',?3,?4,?5,'DATABASE',?6,?6,?7)
      ON CONFLICT(channel_id) DO UPDATE SET name=excluded.name,connector_type=excluded.connector_type,
        provider_type=excluded.provider_type,enabled=excluded.enabled,capabilities_json=excluded.capabilities_json,
        config_json=excluded.config_json,secret_key='DATABASE',updated_at=excluded.updated_at
        WHERE channels.workspace_id=excluded.workspace_id`)
      .bind(channelId, channelName, enabled, JSON.stringify(capabilities), JSON.stringify(config), now, workspaceId).run();
  } catch (error) {
    if (isUniqueConstraintError(error)) throw httpError(409, 'This WhatsApp phone number is already connected in the workspace.');
    throw error;
  }
  if (!saved.meta?.changes) throw httpError(409, 'Channel ID is already used by another workspace.');

  await storeChannelCredentials(env, {
    workspaceId,
    channelId,
    connectorType: 'whatsapp_cloud'
  }, {
    accessToken: tokenResult.accessToken,
    verifyToken,
    appSecret
  }, principal.user.userId || '');

  const requestOrigin = new URL(request.url).origin;
  const callbackUri = `${requestOrigin}/webhooks/whatsapp/${encodeURIComponent(channelId)}`;
  try {
    await subscribeWhatsAppEmbeddedSignupWebhooks({
      env,
      accessToken: tokenResult.accessToken,
      wabaId: session.wabaId,
      callbackUri,
      verifyToken,
      appCallbackUri: metaWhatsAppAppCallbackUri(requestOrigin),
      fetchImpl
    });
  } catch (error) {
    throw httpError(error.status || 422, error.message || 'Meta could not subscribe Helixcer to this WhatsApp account.');
  }

  let phoneRegistered = false;
  if (shouldRegisterWhatsAppPhone(session.event)) {
    try {
      await registerWhatsAppEmbeddedSignupPhone({
        env,
        accessToken: tokenResult.accessToken,
        phoneNumberId: session.phoneNumberId,
        pin: generateWhatsAppTwoStepPin(),
        fetchImpl
      });
      phoneRegistered = true;
    } catch (error) {
      // Channel + webhooks are already saved; surface registration failure without rolling back.
      throw httpError(error.status || 422, error.message
        || 'WhatsApp was connected, but Meta could not register the phone number for Cloud API.');
    }
  }

  if (enabled === 1) {
    const connected = await getChannel(env, channelId, '', workspaceId);
    if (connected) await refreshWhatsAppObaStatusQuietly(env, connected);
  }

  await audit(env, principal, existing ? 'update' : 'create', 'channel', channelId, {
    name: channelName,
    connectorType: 'whatsapp_cloud',
    enabled: enabled === 1,
    authMode: 'embedded_signup',
    coexistence,
    updatedCredentialFields: ['accessToken', 'verifyToken', 'appSecret'],
    phoneRegistered
  });

  return {
    ok: true,
    created: !existing,
    channelId,
    name: channelName,
    health: 'webhook_required',
    authMode: 'embedded_signup',
    coexistence,
    phoneRegistered,
    wabaId: session.wabaId,
    phoneNumberId: session.phoneNumberId
  };
}

async function getGoogleBusinessPending(env, principal, pendingToken) {
  const pending = await loadGoogleBusinessPending(env, principal, pendingToken);
  return {
    pendingId: pending.pending_id,
    channelId: pending.channel_id || '',
    channelName: pending.channel_name || '',
    googleEmail: pending.google_email || '',
    locations: safeJsonParse(pending.locations_json, []),
    expiresAt: pending.expires_at
  };
}

async function confirmGoogleBusinessChannel(env, principal, payload, fetchImpl = fetch) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw httpError(400, 'Google Reviews confirmation is invalid.');
  const pending = await loadGoogleBusinessPending(env, principal, payload.token || payload.pendingToken || '');
  const { accountId, locationId } = parseGoogleBusinessLocationSelection(payload);
  const locations = safeJsonParse(pending.locations_json, []);
  const selected = locations.find(item => item.accountId === accountId && item.locationId === locationId);
  if (!selected) throw httpError(400, 'Choose one of the Google Business locations returned by Google.');
  const vaultChannelId = `pending:${pending.pending_id}`;
  const accessToken = await decryptChannelCredential(pending.encrypted_access_token, env.CHANNEL_CREDENTIALS_KEY,
    pending.workspace_id, vaultChannelId, 'accessToken');
  const refreshToken = await decryptChannelCredential(pending.encrypted_refresh_token, env.CHANNEL_CREDENTIALS_KEY,
    pending.workspace_id, vaultChannelId, 'refreshToken');
  await verifyGoogleBusinessLocation(accessToken, accountId, locationId, fetchImpl);

  const channelId = pending.channel_id || crypto.randomUUID();
  const channelName = cleanRequired(payload.name || pending.channel_name || selected.locationName || 'Google Reviews', 'Channel name', 80);
  const now = new Date().toISOString();
  const config = {
    accountId,
    locationId,
    accountName: String(selected.accountName || '').slice(0, 160),
    locationName: String(selected.locationName || '').slice(0, 160),
    credentialsVerifiedAt: now,
    webhookVerifiedAt: now,
    verifiedProviderId: locationId,
    verifiedName: String(selected.locationName || locationId).slice(0, 160)
  };
  await assertUniqueManagedConfig(env, pending.workspace_id, 'google_reviews', channelId, config);
  const existing = await env.DB.prepare('SELECT channel_id FROM channels WHERE channel_id=?1 AND workspace_id=?2')
    .bind(channelId, pending.workspace_id).first();
  const capabilities = CONNECTOR_DEFINITIONS.google_reviews.capabilities;
  try {
    const saved = await env.DB.prepare(`INSERT INTO channels
        (channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
      VALUES (?1,?2,'generic_http','google_reviews',1,?3,?4,'DATABASE',?5,?5,?6)
      ON CONFLICT(channel_id) DO UPDATE SET name=excluded.name,connector_type=excluded.connector_type,
        provider_type=excluded.provider_type,enabled=excluded.enabled,capabilities_json=excluded.capabilities_json,
        config_json=excluded.config_json,secret_key='DATABASE',updated_at=excluded.updated_at
        WHERE channels.workspace_id=excluded.workspace_id`)
      .bind(channelId, channelName, JSON.stringify(capabilities), JSON.stringify(config), now, pending.workspace_id).run();
    if (!saved.meta?.changes) throw httpError(409, 'Channel ID is already used by another workspace.');
  } catch (error) {
    if (isUniqueConstraintError(error)) throw httpError(409, 'This Google Business location is already connected in the workspace.');
    throw error;
  }
  await storeChannelCredentials(env, {
    workspaceId: pending.workspace_id,
    channelId,
    connectorType: 'google_reviews'
  }, { accessToken, refreshToken }, principal.user.userId || '');
  await env.DB.prepare('DELETE FROM google_business_pending WHERE pending_id=?1').bind(pending.pending_id).run();
  await audit(env, principal, existing ? 'update' : 'create', 'channel', channelId, {
    name: channelName, connectorType: 'google_reviews', enabled: true, authMode: 'google_oauth',
    updatedCredentialFields: ['accessToken', 'refreshToken']
  });
  return { ok: true, created: !existing, channelId, name: channelName, health: 'connected' };
}

async function loadGoogleBusinessPending(env, principal, pendingToken) {
  const token = String(pendingToken || '').trim();
  if (!token || token.length > 256) throw httpError(400, 'Google Reviews connection token is invalid.');
  const pending = await env.DB.prepare(`SELECT pending_id,pending_token_hash,workspace_id,user_id,channel_id,channel_name,
      encrypted_access_token,encrypted_refresh_token,google_email,locations_json,expires_at
    FROM google_business_pending WHERE pending_token_hash=?1`)
    .bind(await hashToken(token)).first();
  if (!pending || pending.expires_at <= new Date().toISOString()) {
    throw httpError(400, 'This Google Reviews connection expired. Connect with Google again.');
  }
  if (pending.workspace_id !== principal.workspace.workspaceId || pending.user_id !== principal.user.userId) {
    throw httpError(403, 'This Google Reviews connection belongs to another signed-in user.');
  }
  return pending;
}

function googleBusinessFailureTarget(env) {
  const candidates = [env.APP_ORIGIN, ...String(env.ALLOWED_ORIGINS || '').split(',')]
    .map(value => String(value || '').trim()).filter(Boolean);
  for (const candidate of candidates) {
    try {
      const target = new URL(candidate);
      if (target.protocol === 'https:' || target.protocol === 'http:') return target;
    } catch { /* Try the next configured app origin. */ }
  }
  return null;
}

function randomOAuthToken(bytes) {
  const value = new Uint8Array(bytes);
  crypto.getRandomValues(value);
  return base64UrlEncode(value);
}

async function saveChannel(env, workspaceId, payload, principal, forcedChannelId = '') {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw httpError(400, 'Channel payload is invalid.');
  const channelId = cleanId(forcedChannelId || payload.channelId || crypto.randomUUID(), 'Channel ID');
  const existing = await env.DB.prepare('SELECT * FROM channels WHERE channel_id=?1 AND workspace_id=?2')
    .bind(channelId, workspaceId).first();
  if (forcedChannelId && !existing) throw httpError(404, 'Channel not found.');
  if (!forcedChannelId && existing) throw httpError(409, 'Channel ID already exists.');
  const existingType = existing ? logicalConnectorType(existing) : '';
  const connectorType = cleanRequired(payload.connectorType || existingType, 'Connector type', 40);
  if (!MANAGED_CONNECTORS.has(connectorType) && !['generic_http', 'web_chat'].includes(connectorType)) {
    throw httpError(400, 'Unsupported connector type.');
  }
  if (existingType && connectorType !== existingType) throw httpError(400, 'A channel provider cannot be changed after creation.');
  const name = cleanRequired(payload.name || existing?.name, 'Channel name', 80);
  if (!MANAGED_CONNECTORS.has(connectorType)) {
    return saveLegacyChannel(env, workspaceId, payload, principal, existing, channelId, name, connectorType);
  }
  const now = new Date().toISOString();
  const previousConfig = safeJsonParse(existing?.config_json, {});
  const config = mergeChannelConfig(connectorType, previousConfig, payload.config);
  await assertUniqueManagedConfig(env, workspaceId, connectorType, channelId, config);
  const credentialUpdates = validateCredentialPayload(connectorType, payload.credentials);
  const changedConfigFields = editableConfigChanges(connectorType, previousConfig, config);
  await assertProviderIdentityConfigMutable(env, workspaceId, existing, connectorType, changedConfigFields);
  if (Object.keys(credentialUpdates).length) await importChannelCredentialKey(env.CHANNEL_CREDENTIALS_KEY);
  invalidateChannelVerification(connectorType, config, changedConfigFields, Object.keys(credentialUpdates));
  const collision = await env.DB.prepare('SELECT workspace_id FROM channels WHERE channel_id=?1').bind(channelId).first();
  if (collision && collision.workspace_id !== workspaceId) throw httpError(409, 'Channel ID is already used by another workspace.');
  const storageType = ['instagram', 'facebook_messenger', 'google_reviews', 'amazon_in_seller'].includes(connectorType)
    ? 'generic_http'
    : connectorType;
  const capabilities = CONNECTOR_DEFINITIONS[connectorType]?.capabilities || ['text'];
  const enabled = payload.enabled === undefined ? (existing ? Boolean(existing.enabled) : true) : payload.enabled !== false;
  if (connectorType === 'amazon_in_seller') {
    const inboundEmail = amazonInSellerMailbox(env, channelId);
    if (!config.credentialsVerifiedAt) config.credentialsVerifiedAt = now;
    if (!config.webhookVerifiedAt) config.webhookVerifiedAt = now;
    config.authMode = 'amazon_in_seller_email';
    config.inboundEmail = inboundEmail;
    config.verifiedProviderId = inboundEmail;
    config.verifiedName = name;
  }
  let saved;
  try {
    saved = await env.DB.prepare(`INSERT INTO channels
        (channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
      VALUES (?1,?2,?3,?4,?5,?6,?7,'DATABASE',?8,?8,?9)
      ON CONFLICT(channel_id) DO UPDATE SET name=excluded.name,connector_type=excluded.connector_type,
        provider_type=excluded.provider_type,enabled=excluded.enabled,capabilities_json=excluded.capabilities_json,
        config_json=excluded.config_json,secret_key='DATABASE',updated_at=excluded.updated_at
        WHERE channels.workspace_id=excluded.workspace_id`)
      .bind(channelId, name, storageType, connectorType, enabled ? 1 : 0, JSON.stringify(capabilities), JSON.stringify(config), now, workspaceId).run();
  } catch (error) {
    if (isUniqueConstraintError(error)) throw httpError(409, 'This provider identity is already connected in the workspace.');
    throw error;
  }
  if (!saved.meta?.changes) throw httpError(409, 'Channel ID is already used by another workspace.');
  if (Object.keys(credentialUpdates).length) {
    await storeChannelCredentials(env, { workspaceId, channelId, connectorType }, credentialUpdates, principal.user.userId || '');
  }
  await audit(env, principal, existing ? 'update' : 'create', 'channel', channelId, {
    name, connectorType, enabled, updatedCredentialFields: Object.keys(credentialUpdates).sort()
  });
  if (connectorType === 'whatsapp_cloud' && enabled
      && (!existing || changedConfigFields.length || Object.keys(credentialUpdates).length)) {
    const connectedChannel = await getChannel(env, channelId, '', workspaceId);
    if (connectedChannel) await refreshWhatsAppObaStatusQuietly(env, connectedChannel);
  }
  return { ok: true, channelId };
}

async function saveLegacyChannel(env, workspaceId, payload, principal, existing, channelId, name, connectorType) {
  const hasConfig = Object.hasOwn(payload, 'config');
  if (hasConfig && (payload.config === null || typeof payload.config !== 'object' || Array.isArray(payload.config))) {
    throw httpError(400, 'Channel configuration must be an object.');
  }
  const config = hasConfig ? payload.config : safeJsonParse(existing?.config_json, {});
  if (JSON.stringify(config).length > MAX_JSON_BODY) throw httpError(400, 'Channel configuration is too large.');
  if (connectorType === 'generic_http' && config.endpoint) assertAllowedHttpsEndpoint(config.endpoint, config.allowedHosts || []);
  const hasExplicitSecretKey = typeof payload.secretKey === 'string' && payload.secretKey.trim() !== '';
  const requestedPrefix = secretPrefix(cleanRequired(payload.secretKey || existing?.secret_key || `CHANNEL_${channelId}`, 'Secret key', 64));
  const collision = await env.DB.prepare('SELECT workspace_id,secret_key FROM channels WHERE channel_id=?1').bind(channelId).first();
  if (collision && collision.workspace_id !== workspaceId) throw httpError(409, 'Channel ID is already used by another workspace.');
  const prefix = collision && (!hasExplicitSecretKey || secretPrefix(collision.secret_key) === requestedPrefix)
    ? collision.secret_key
    : workspaceSecretPrefix(workspaceId, requestedPrefix);
  const enabled = payload.enabled === undefined ? (existing ? Boolean(existing.enabled) : true) : payload.enabled !== false;
  const now = new Date().toISOString();
  const saved = await env.DB.prepare(`INSERT INTO channels
      (channel_id,name,connector_type,provider_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
    VALUES (?1,?2,?3,?3,?4,?5,?6,?7,?8,?8,?9)
    ON CONFLICT(channel_id) DO UPDATE SET name=excluded.name,connector_type=excluded.connector_type,
      provider_type=excluded.provider_type,enabled=excluded.enabled,capabilities_json=excluded.capabilities_json,
      config_json=excluded.config_json,secret_key=excluded.secret_key,updated_at=excluded.updated_at
      WHERE channels.workspace_id=excluded.workspace_id`)
    .bind(channelId, name, connectorType, enabled ? 1 : 0, JSON.stringify(['text']), JSON.stringify(config), prefix, now, workspaceId).run();
  if (!saved.meta?.changes) throw httpError(409, 'Channel ID is already used by another workspace.');
  await audit(env, principal, existing ? 'update' : 'create', 'channel', channelId, { name, connectorType, enabled });
  return { ok: true, channelId };
}

async function deleteChannel(env, workspaceId, channelId, principal) {
  const id = cleanId(channelId, 'Channel ID');
  const channel = await env.DB.prepare(`SELECT name,connector_type,provider_type FROM channels
    WHERE channel_id=?1 AND workspace_id=?2`).bind(id, workspaceId).first();
  if (!channel) throw httpError(404, 'Channel not found.');
  const counts = await env.DB.prepare(`SELECT
      (SELECT COUNT(*) FROM channel_identity_bindings WHERE channel_id=?1 AND workspace_id=?2) AS identities,
      (SELECT COUNT(*) FROM conversations WHERE channel_id=?1 AND workspace_id=?2) AS conversations,
      (SELECT COUNT(*) FROM messages WHERE channel_id=?1 AND workspace_id=?2) AS messages`)
    .bind(id, workspaceId).first();
  if (Number(counts?.messages || 0) > 0 || Number(counts?.conversations || 0) > 0) {
    throw httpError(409, 'This channel has conversation history. Disable it instead so unified contact threads and message route history remain intact.');
  }
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM external_api_requests WHERE workspace_id=?2 AND message_id IN
      (SELECT message_id FROM messages WHERE channel_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare(`DELETE FROM outbox WHERE workspace_id=?2 AND message_id IN
      (SELECT message_id FROM messages WHERE channel_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare(`DELETE FROM outbound_payloads WHERE workspace_id=?2 AND message_id IN
      (SELECT message_id FROM messages WHERE channel_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare(`DELETE FROM identity_migration_issues WHERE workspace_id=?2 AND conversation_id IN
      (SELECT conversation_id FROM conversations WHERE channel_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare('DELETE FROM messages WHERE channel_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM conversations WHERE channel_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM channel_identities WHERE channel_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM channel_identity_bindings WHERE channel_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM channel_credentials WHERE channel_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM webhook_events WHERE channel_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM channels WHERE channel_id=?1 AND workspace_id=?2').bind(id, workspaceId)
  ]);
  await audit(env, principal, 'delete', 'channel', id, {
    name: channel.name,
    connectorType: logicalConnectorType(channel),
    localOnly: true,
    deletedIdentities: Number(counts?.identities || 0),
    deletedConversations: Number(counts?.conversations || 0),
    deletedMessages: Number(counts?.messages || 0)
  });
  return {
    ok: true, channelId: id, deleted: true, localOnly: true,
    deletedConversations: Number(counts?.conversations || 0),
    deletedMessages: Number(counts?.messages || 0)
  };
}

function logicalConnectorType(row) {
  return String(row?.provider_type || row?.providerType || row?.connector_type || row?.connectorType || '').trim();
}

function publicChannelConfig(connectorType, config = {}) {
  const definition = CONNECTOR_DEFINITIONS[connectorType];
  if (!definition) return {};
  const result = Object.fromEntries(definition.configFields
    .filter(key => config[key] !== undefined && config[key] !== null && config[key] !== '')
    .map(key => [key, config[key]]));
  if (connectorType === 'whatsapp_cloud' && isPlainObject(config.paymentSettings)) {
    result.paymentSettings = normalizeWhatsAppPaymentSettings('', config.paymentSettings);
  }
  return result;
}

function mergeChannelConfig(connectorType, previous = {}, supplied) {
  const definition = CONNECTOR_DEFINITIONS[connectorType];
  if (!definition) throw httpError(400, 'Unsupported connector type.');
  if (supplied !== undefined && (supplied === null || typeof supplied !== 'object' || Array.isArray(supplied))) {
    throw httpError(400, 'Channel configuration must be an object.');
  }
  const config = { ...(previous || {}) };
  if (supplied) {
    const unknown = Object.keys(supplied).filter(key => !definition.configFields.includes(key));
    if (unknown.length) throw httpError(400, `Unsupported channel configuration field: ${unknown[0]}.`);
    for (const key of definition.configFields) {
      if (!Object.hasOwn(supplied, key)) continue;
      const value = normalizeChannelConfigValue(key, supplied[key]);
      if (value) config[key] = value;
      else delete config[key];
    }
  }
  if ((connectorType === 'whatsapp_cloud' || connectorType === 'instagram' || connectorType === 'facebook_messenger') &&
      !config.apiVersion) config.apiVersion = 'v26.0';
  if (connectorType === 'instagram' && !config.authMode) config.authMode = 'instagram_login';
  if (JSON.stringify(publicChannelConfig(connectorType, config)).length > 4096) throw httpError(400, 'Channel configuration is too large.');
  return config;
}

function normalizeChannelConfigValue(key, value) {
  if (value === undefined || value === null) return '';
  if (key === 'coexistence') {
    if (value === true || value === 1 || value === 'true' || value === '1') return true;
    if (value === false || value === 0 || value === 'false' || value === '0' || value === '') return '';
    throw httpError(400, 'Coexistence flag is invalid.');
  }
  if (typeof value !== 'string' && typeof value !== 'number') throw httpError(400, `${key} must be text.`);
  const text = String(value).trim();
  if (!text) return '';
  if (key === 'apiVersion') return metaApiVersion(text);
  if (key === 'username') {
    if (!/^[A-Za-z0-9._]{1,30}$/.test(text)) throw httpError(400, 'Instagram username is invalid.');
    return text;
  }
  if (key === 'pageName') {
    if (text.length > 100 || /[\u0000-\u001f\u007f]/.test(text)) throw httpError(400, 'Facebook Page name is invalid.');
    return text.slice(0, 100);
  }
  if (key === 'authMode') {
    if (text !== 'instagram_login' && text !== 'unified_login'
      && text !== 'embedded_signup' && text !== 'facebook_login') {
      throw httpError(400, 'Authentication mode is invalid.');
    }
    return text;
  }
  if (key === 'accountId' || key === 'locationId') {
    if (!/^[A-Za-z0-9_.-]{1,128}$/.test(text)) throw httpError(400, `${key} is invalid.`);
    return text;
  }
  if (key === 'accountName' || key === 'locationName') {
    if (text.length > 160 || /[\u0000-\u001f\u007f]/.test(text)) throw httpError(400, `${key} is invalid.`);
    return text.slice(0, 160);
  }
  return cleanMetaIdentifier(text, key);
}

function editableConfigChanges(connectorType, before = {}, after = {}) {
  const fields = CONNECTOR_DEFINITIONS[connectorType]?.configFields || [];
  return fields.filter(key => String(before[key] || '') !== String(after[key] || ''));
}

async function assertProviderIdentityConfigMutable(env, workspaceId, existing, connectorType, changedConfigFields = []) {
  if (!existing) return;
  const providerIdentityFields = connectorType === 'whatsapp_cloud'
    ? new Set(['wabaId', 'phoneNumberId'])
    : connectorType === 'instagram'
      ? new Set(['instagramAccountId', 'appId'])
      : connectorType === 'facebook_messenger'
        ? new Set(['pageId', 'appId'])
        : connectorType === 'google_reviews'
          ? new Set(['accountId', 'locationId'])
          : new Set();
  if (!changedConfigFields.some(key => providerIdentityFields.has(key))) return;
  const usage = await env.DB.prepare(`SELECT
      EXISTS(SELECT 1 FROM channel_identity_bindings WHERE workspace_id=?1 AND channel_id=?2) AS has_bindings,
      EXISTS(SELECT 1 FROM channel_identities WHERE workspace_id=?1 AND channel_id=?2) AS has_legacy_identities,
      EXISTS(SELECT 1 FROM conversations WHERE workspace_id=?1 AND channel_id=?2) AS has_conversations,
      EXISTS(SELECT 1 FROM messages WHERE workspace_id=?1 AND channel_id=?2) AS has_messages`)
    .bind(workspaceId, existing.channel_id).first();
  if (Number(usage?.has_bindings || 0) || Number(usage?.has_legacy_identities || 0) ||
      Number(usage?.has_conversations || 0) || Number(usage?.has_messages || 0)) {
    throw httpError(409, 'This provider identity already has contact routes or message history. Add a new channel instead.');
  }
}

function invalidateChannelVerification(connectorType, config, changedConfigFields = [], changedCredentialFields = []) {
  const providerCredentialChanged = connectorType === 'whatsapp_cloud' || connectorType === 'instagram' ||
    connectorType === 'facebook_messenger'
    ? changedCredentialFields.some(key => key !== 'verifyToken')
    : changedCredentialFields.length > 0;
  if (changedConfigFields.length || providerCredentialChanged) {
    for (const key of ['credentialsVerifiedAt', 'subscribedAppsAt', 'verifiedPhoneNumber',
      'verifiedName', 'verifiedUsername', 'verifiedProviderId', 'obaStatus', 'obaCheckedAt',
      'obaRequestedAt']) delete config[key];
  }

  const webhookCredentialChanged = connectorType === 'telegram'
    ? changedCredentialFields.some(key => key === 'botToken' || key === 'webhookSecret')
    : connectorType === 'google_reviews'
      ? false
      : changedCredentialFields.includes('verifyToken');
  if (changedConfigFields.length || webhookCredentialChanged) delete config.webhookVerifiedAt;

  const providerIdentityFields = connectorType === 'whatsapp_cloud'
    ? new Set(['wabaId', 'phoneNumberId'])
    : connectorType === 'instagram'
      ? new Set(['instagramAccountId', 'appId'])
      : connectorType === 'facebook_messenger'
        ? new Set(['pageId', 'appId'])
        : connectorType === 'google_reviews'
          ? new Set(['accountId', 'locationId'])
          : new Set();
  if (changedConfigFields.some(key => providerIdentityFields.has(key))) delete config.lastWebhookAt;
}

async function assertUniqueManagedConfig(env, workspaceId, connectorType, channelId, config) {
  const field = connectorType === 'whatsapp_cloud' ? 'phoneNumberId'
    : connectorType === 'instagram' ? 'instagramAccountId'
      : connectorType === 'facebook_messenger' ? 'pageId'
        : connectorType === 'google_reviews' ? 'locationId' : '';
  const value = field ? String(config[field] || '') : '';
  if (!value) return;
  const jsonPath = field === 'phoneNumberId' ? '$.phoneNumberId'
    : field === 'instagramAccountId' ? '$.instagramAccountId'
      : field === 'locationId' ? '$.locationId'
        : '$.pageId';
  const duplicate = await env.DB.prepare(`SELECT channel_id FROM channels
    WHERE workspace_id=?1 AND channel_id<>?2 AND provider_type=?3
      AND json_extract(config_json,?4)=?5 LIMIT 1`)
    .bind(workspaceId, channelId, connectorType, jsonPath, value).first();
  if (duplicate) {
    const label = connectorType === 'whatsapp_cloud' ? 'WhatsApp phone number'
      : connectorType === 'instagram' ? 'Instagram account'
        : connectorType === 'google_reviews' ? 'Google Business location'
          : 'Facebook Page';
    throw httpError(409, `This ${label} is already connected in the workspace.`);
  }
}

async function assertUniqueVerifiedProviderId(env, workspaceId, connectorType, channelId, providerId) {
  const duplicate = await env.DB.prepare(`SELECT channel_id FROM channels
    WHERE workspace_id=?1 AND channel_id<>?2 AND provider_type=?3
      AND json_extract(config_json,'$.verifiedProviderId')=?4 LIMIT 1`)
    .bind(workspaceId, channelId, connectorType, providerId).first();
  if (duplicate) throw httpError(409, 'This Telegram bot is already connected in the workspace.');
}

function isUniqueConstraintError(error) {
  return /unique constraint/i.test(String(error?.message || error || ''));
}

function validateCredentialPayload(connectorType, supplied) {
  if (supplied === undefined || supplied === null) return {};
  if (typeof supplied !== 'object' || Array.isArray(supplied)) throw httpError(400, 'Credentials must be an object.');
  const allowed = CONNECTOR_DEFINITIONS[connectorType]?.requiredCredentials || [];
  const unknown = Object.keys(supplied).filter(key => !allowed.includes(key));
  if (unknown.length) throw httpError(400, `Unsupported credential field: ${unknown[0]}.`);
  const credentials = {};
  for (const key of allowed) {
    if (!Object.hasOwn(supplied, key)) continue;
    if (typeof supplied[key] !== 'string') throw httpError(400, `${credentialLabel(key)} must be text.`);
    const value = supplied[key].trim();
    if (!value) continue;
    if (value.length > MAX_CREDENTIAL_LENGTH) throw httpError(400, `${credentialLabel(key)} is too long.`);
    if (/[\u0000-\u001f\u007f]/.test(value)) throw httpError(400, `${credentialLabel(key)} contains invalid characters.`);
    if (key === 'accessToken' && value.length < 16) throw httpError(400, 'Access token is too short.');
    if (key === 'refreshToken' && value.length < 16) throw httpError(400, 'Refresh token is too short.');
    if (key === 'appSecret') {
      if (value.length < 16) throw httpError(400, 'App secret is too short.');
      assertMetaAppSecret(value);
    }
    if (key === 'verifyToken' && value.length > 256) throw httpError(400, 'Verify token is too long.');
    if (key === 'botToken' && !/^\d{5,15}:[A-Za-z0-9_-]{20,}$/.test(value)) throw httpError(400, 'Telegram bot token format is invalid.');
    if (key === 'webhookSecret' && !/^[A-Za-z0-9_-]{1,256}$/.test(value)) {
      throw httpError(400, 'Telegram webhook secret may contain only letters, numbers, underscores, and hyphens.');
    }
    credentials[key] = value;
  }
  return credentials;
}

function assertMetaAppSecret(value, status = 400) {
  const secret = String(value || '');
  if ((/^EAA/i.test(secret) && secret.length > 64) || secret.length > 128) {
    throw httpError(status, 'Meta App Secret is invalid. Use App Settings → Basic → App Secret, not an access token or Client Token.');
  }
}

function credentialLabel(key) {
  return ({ accessToken: 'Access token', refreshToken: 'Refresh token', appSecret: 'App secret', verifyToken: 'Verify token',
    botToken: 'Telegram bot token', webhookSecret: 'Telegram webhook secret' })[key] || 'Credential';
}

async function storeChannelCredentials(env, channel, credentials, updatedByUserId = '') {
  const entries = Object.entries(credentials || {});
  if (!entries.length) return;
  const now = new Date().toISOString();
  const statements = [];
  for (const [credentialKey, value] of entries) {
    const encryptedValue = await encryptChannelCredential(value, env.CHANNEL_CREDENTIALS_KEY,
      channel.workspaceId, channel.channelId, credentialKey);
    statements.push(env.DB.prepare(`INSERT INTO channel_credentials
        (workspace_id,channel_id,credential_key,encrypted_value,created_at,updated_at,updated_by_user_id)
      SELECT ?1,?2,?3,?4,?5,?5,?6
      WHERE EXISTS (SELECT 1 FROM channels WHERE channel_id=?2 AND workspace_id=?1)
      ON CONFLICT(workspace_id,channel_id,credential_key) DO UPDATE SET
        encrypted_value=excluded.encrypted_value,updated_at=excluded.updated_at,
        updated_by_user_id=excluded.updated_by_user_id`)
      .bind(channel.workspaceId, channel.channelId, credentialKey, encryptedValue, now, String(updatedByUserId || '').slice(0, 100)));
  }
  const results = await env.DB.batch(statements);
  if (results.some(result => !result.meta?.changes)) throw httpError(409, 'Channel credentials could not be saved.');
}

async function readChannelCredentials(env, channel) {
  const result = await env.DB.prepare(`SELECT credential_key,encrypted_value FROM channel_credentials
    WHERE workspace_id=?1 AND channel_id=?2`).bind(channel.workspaceId, channel.channelId).all();
  if (!result.results?.length) return {};
  const allowed = new Set(CONNECTOR_DEFINITIONS[channel.connectorType]?.requiredCredentials || []);
  const credentials = {};
  try {
    for (const row of result.results) {
      if (!allowed.has(row.credential_key)) continue;
      credentials[row.credential_key] = await decryptChannelCredential(row.encrypted_value,
        env.CHANNEL_CREDENTIALS_KEY, channel.workspaceId, channel.channelId, row.credential_key);
    }
  } catch (error) {
    if (error?.status === 503) throw error;
    throw httpError(503, 'Stored channel credentials could not be decrypted.');
  }
  return credentials;
}

export async function encryptChannelCredential(value, masterSecret, workspaceId, channelId, credentialKey) {
  const plaintext = String(value || '');
  if (!plaintext || plaintext.length > MAX_CREDENTIAL_LENGTH) throw httpError(400, 'Credential value is invalid.');
  const key = await importChannelCredentialKey(masterSecret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const additionalData = channelCredentialAad(workspaceId, channelId, credentialKey);
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData }, key,
    new TextEncoder().encode(plaintext));
  return `v1.${base64UrlEncode(iv)}.${base64UrlEncode(new Uint8Array(encrypted))}`;
}

export async function decryptChannelCredential(packed, masterSecret, workspaceId, channelId, credentialKey) {
  const parts = String(packed || '').split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') throw new Error('Unsupported encrypted credential format.');
  const iv = base64UrlDecode(parts[1]);
  const ciphertext = base64UrlDecode(parts[2]);
  if (iv.length !== 12 || !ciphertext.length) throw new Error('Encrypted credential is invalid.');
  const key = await importChannelCredentialKey(masterSecret);
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv,
    additionalData: channelCredentialAad(workspaceId, channelId, credentialKey) }, key, ciphertext);
  const plaintext = new TextDecoder().decode(decrypted);
  if (!plaintext || plaintext.length > MAX_CREDENTIAL_LENGTH) throw new Error('Decrypted credential is invalid.');
  return plaintext;
}

export async function encryptOutboundPayload(value, masterSecret, workspaceId, messageId) {
  const plaintext = typeof value === 'string' ? value : JSON.stringify(value);
  if (!plaintext || new TextEncoder().encode(plaintext).byteLength > MAX_EXTERNAL_JSON_BODY) {
    throw httpError(400, 'Outbound template payload is invalid or too large.');
  }
  const key = await importChannelCredentialKey(masterSecret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const additionalData = outboundPayloadAad(workspaceId, messageId);
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData }, key,
    new TextEncoder().encode(plaintext));
  return `v1.${base64UrlEncode(iv)}.${base64UrlEncode(new Uint8Array(encrypted))}`;
}

export async function decryptOutboundPayload(packed, masterSecret, workspaceId, messageId) {
  const parts = String(packed || '').split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') throw new Error('Unsupported encrypted outbound payload format.');
  const iv = base64UrlDecode(parts[1]);
  const ciphertext = base64UrlDecode(parts[2]);
  if (iv.length !== 12 || !ciphertext.length) throw new Error('Encrypted outbound payload is invalid.');
  const key = await importChannelCredentialKey(masterSecret);
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv,
    additionalData: outboundPayloadAad(workspaceId, messageId) }, key, ciphertext);
  const plaintext = new TextDecoder().decode(decrypted);
  if (!plaintext || new TextEncoder().encode(plaintext).byteLength > MAX_EXTERNAL_JSON_BODY) {
    throw new Error('Decrypted outbound payload is invalid.');
  }
  return JSON.parse(plaintext);
}

async function importChannelCredentialKey(masterSecret) {
  const bytes = new TextEncoder().encode(String(masterSecret || ''));
  if (bytes.length < 32) throw httpError(503, 'Channel credential encryption is not configured.');
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

function channelCredentialAad(workspaceId, channelId, credentialKey) {
  return new TextEncoder().encode(`helixcer-channel-v1\n${workspaceId}\n${channelId}\n${credentialKey}`);
}

function outboundPayloadAad(workspaceId, messageId) {
  return new TextEncoder().encode(`helixcer-outbound-v1\n${workspaceId}\n${messageId}`);
}

function base64UrlEncode(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(value) {
  const input = String(value || '');
  if (!/^[A-Za-z0-9_-]+$/.test(input)) throw new Error('Encrypted credential encoding is invalid.');
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - input.length % 4) % 4);
  return Uint8Array.from(atob(padded), character => character.charCodeAt(0));
}

async function listConversations(env, workspaceId, url, options = {}) {
  const limit = clampInt(url.searchParams.get('limit'), 1, MAX_CONVERSATION_LIST_LIMIT, DEFAULT_CONVERSATION_PAGE_SIZE);
  const status = url.searchParams.get('status') || '';
  const channelId = url.searchParams.get('channelId') || '';
  const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
  const cursor = url.searchParams.get('cursor') || '';
  const allowedChannelIds = Array.isArray(options.allowedChannelIds) ? options.allowedChannelIds : null;
  const assignedMatchers = options.assignedOnly
    ? [
      options.assignedOnly.user?.email,
      options.assignedOnly.user?.displayName,
      options.assignedOnly.user?.userId
    ].map((value) => String(value || '').trim().toLowerCase()).filter(Boolean)
    : [];
  if (allowedChannelIds && channelId && !allowedChannelIds.includes(channelId)) {
    return { items: [], nextCursor: '' };
  }
  // Search pages must stay lean: correlated last-message / inbound MAX(...)
  // subqueries plus route hydration caused intermittent D1 CPU 500s when q was set.
  // Message-body matches come from /api/search/messages; this path only matches
  // conversation/contact/profile metadata.
  const searching = Boolean(q);
  const selectSql = searching
    ? `SELECT c.conversation_id,c.contact_id,c.channel_id,c.identity_id,c.status,c.assigned_to,
      c.subject,c.last_message_at,c.unread_count,c.tags_json,ch.name AS channel_name,ch.connector_type,ch.provider_type,
      COALESCE(ct.company,'') AS company,
      COALESCE(b.scoped_profile_id,'') AS channel_profile_id,
      '' AS last_message,
      '' AS last_message_type,
      '' AS last_inbound_at
    FROM conversations c JOIN channels ch ON ch.channel_id=c.channel_id
    LEFT JOIN contacts ct ON ct.workspace_id=c.workspace_id AND ct.contact_id=c.contact_id
    LEFT JOIN channel_identity_bindings b ON b.workspace_id=c.workspace_id AND b.identity_id=c.identity_id
      AND b.channel_id=c.channel_id AND b.active=1
    WHERE c.workspace_id=?1 AND ch.workspace_id=?1 AND (?2='' OR c.status=?2)
      AND (?3='' OR c.channel_id=?3)
      AND (
        c.subject LIKE '%'||?4||'%' OR c.conversation_id LIKE '%'||?4||'%'
        OR instr(lower(COALESCE(ct.display_name,'')),lower(?4))>0
        OR instr(lower(COALESCE(ct.company,'')),lower(?4))>0
        OR instr(lower(COALESCE(b.scoped_profile_id,'')),lower(?4))>0
        OR EXISTS (SELECT 1 FROM contact_identities route_identity
          WHERE route_identity.workspace_id=c.workspace_id
            AND route_identity.contact_id=c.contact_id
            AND instr(lower(COALESCE(route_identity.profile_id,'')),lower(?4))>0)
      )
      AND (?5='' OR c.last_message_at<?5)
      AND (?7=0 OR c.channel_id IN (SELECT value FROM json_each(?8)))
      AND (?9=0 OR lower(c.assigned_to) IN (SELECT lower(value) FROM json_each(?10)))
    ORDER BY c.last_message_at DESC LIMIT ?6`
    : `SELECT c.conversation_id,c.contact_id,c.channel_id,c.identity_id,c.status,c.assigned_to,
      c.subject,c.last_message_at,c.unread_count,c.tags_json,ch.name AS channel_name,ch.connector_type,ch.provider_type,
      COALESCE(ct.company,'') AS company,
      COALESCE(b.scoped_profile_id,CASE WHEN c.identity_id='' THEN (SELECT legacy.channel_profile_id FROM channel_identities legacy
        WHERE legacy.workspace_id=c.workspace_id AND legacy.contact_id=c.contact_id AND legacy.channel_id=c.channel_id
        ORDER BY legacy.created_at LIMIT 1) ELSE '' END,'') AS channel_profile_id,
      (SELECT text FROM messages m WHERE m.workspace_id=c.workspace_id AND m.conversation_id=c.conversation_id
        AND m.direction!='internal'
        ORDER BY timestamp DESC,message_id DESC LIMIT 1) AS last_message,
      (SELECT message_type FROM messages m WHERE m.workspace_id=c.workspace_id AND m.conversation_id=c.conversation_id
        AND m.direction!='internal'
        ORDER BY timestamp DESC,message_id DESC LIMIT 1) AS last_message_type,
      (SELECT MAX(timestamp) FROM messages inbound WHERE inbound.workspace_id=c.workspace_id
        AND inbound.conversation_id=c.conversation_id AND inbound.direction='inbound') AS last_inbound_at
    FROM conversations c JOIN channels ch ON ch.channel_id=c.channel_id
    LEFT JOIN contacts ct ON ct.workspace_id=c.workspace_id AND ct.contact_id=c.contact_id
    LEFT JOIN channel_identity_bindings b ON b.workspace_id=c.workspace_id AND b.identity_id=c.identity_id
      AND b.channel_id=c.channel_id AND b.active=1
    WHERE c.workspace_id=?1 AND ch.workspace_id=?1 AND (?2='' OR c.status=?2)
      AND (?3='' OR EXISTS (SELECT 1 FROM messages route_message
        WHERE route_message.workspace_id=c.workspace_id
          AND route_message.conversation_id=c.conversation_id
          AND route_message.channel_id=?3))
      AND (?4='' OR c.subject LIKE '%'||?4||'%' OR c.conversation_id LIKE '%'||?4||'%')
      AND (?5='' OR c.last_message_at<?5)
      AND (?7=0 OR c.channel_id IN (SELECT value FROM json_each(?8)))
      AND (?9=0 OR lower(c.assigned_to) IN (SELECT lower(value) FROM json_each(?10)))
    ORDER BY c.last_message_at DESC LIMIT ?6`;
  const result = await env.DB.prepare(selectSql)
    .bind(workspaceId, status, channelId, q, cursor, limit,
      allowedChannelIds ? 1 : 0, JSON.stringify(allowedChannelIds || []),
      assignedMatchers.length ? 1 : 0, JSON.stringify(assignedMatchers)).all();
  const items = result.results.map(conversationListItem);
  if (searching) {
    const lastRow = result.results[result.results.length - 1];
    return {
      items,
      nextCursor: items.length === limit ? String(lastRow?.last_message_at || '') : ''
    };
  }
  const contactIds = [...new Set(items.map(item => item.contactId).filter(Boolean))];
  const routes = await conversationRouteOptionsByContact(env, workspaceId, { contactIds });
  const mapped = items.map(item => {
    const next = withConversationRoutes(item, routes.get(item.contactId) || []);
    if (!allowedChannelIds) return next;
    return {
      ...next,
      routes: (Array.isArray(next.routes) ? next.routes : [])
        .filter(route => allowedChannelIds.includes(route.channelId))
    };
  });
  const lastRow = result.results[result.results.length - 1];
  return {
    items: mapped,
    nextCursor: mapped.length === limit ? String(lastRow?.last_message_at || '') : ''
  };
}

function assertPrincipalChannelAccess(principal, channelId) {
  const allowed = restrictedChannelIds(principal);
  if (allowed && !allowed.includes(channelId)) {
    throw httpError(403, 'You do not have access to this messaging channel.');
  }
}

async function assertConversationChannelAccess(env, workspaceId, conversationId, principal) {
  const allowed = restrictedChannelIds(principal);
  if (!allowed) return null;
  const row = await env.DB.prepare(`SELECT channel_id FROM conversations
    WHERE conversation_id=?1 AND workspace_id=?2`).bind(conversationId, workspaceId).first();
  if (!row) throw httpError(404, 'Conversation not found.');
  if (!allowed.includes(row.channel_id)) {
    throw httpError(403, 'You do not have access to this conversation.');
  }
  return row.channel_id;
}

/**
 * Search message history for the signed-in workspace. Bootstrap intentionally
 * contains only the latest message for each conversation, so clients use this
 * bounded endpoint when an operator enters an inbox search query.
 */
export async function searchMessages(env, workspaceId, url, options = {}) {
  const query = (url.searchParams.get('q') || '').trim().slice(0, 100);
  if (!query) return [];
  const limit = clampInt(url.searchParams.get('limit'), 1, 100, 50);
  const conversationId = String(url.searchParams.get('conversationId') || '').trim().slice(0, 100);
  // textOnly=1 is used when opening an inbox search hit so we jump to a message
  // that actually contains the query, not a chat that only matched by contact name.
  const textOnly = ['1', 'true', 'yes'].includes(String(url.searchParams.get('textOnly') || '').toLowerCase());
  const allowedChannelIds = Array.isArray(options.allowedChannelIds) ? options.allowedChannelIds : null;
  // textOnly inbox search is the hot path: keep it to messages + conversation/
  // contact/channel joins only (no identity binding fan-out).
  const result = await env.DB.prepare(textOnly
    ? `SELECT m.message_id,m.conversation_id,m.identity_id,m.text,m.message_type,m.direction,m.timestamp,
      c.contact_id,c.status AS conversation_status,c.assigned_to,c.unread_count,
      ct.display_name,ct.company,ch.channel_id,
      COALESCE(NULLIF(m.route_channel_name,''),ch.name) AS channel_name,
      COALESCE(NULLIF(m.route_connector_type,''),NULLIF(ch.provider_type,''),ch.connector_type) AS connector_type,
      '' AS provider_type,
      COALESCE(NULLIF(m.route_channel_profile_id,''),'') AS channel_profile_id
    FROM messages m
    JOIN conversations c ON c.workspace_id=m.workspace_id AND c.conversation_id=m.conversation_id
    JOIN contacts ct ON ct.workspace_id=m.workspace_id AND ct.contact_id=c.contact_id
    JOIN channels ch ON ch.workspace_id=m.workspace_id AND ch.channel_id=m.channel_id
    WHERE m.workspace_id=?1
      AND m.direction!='internal'
      AND (?6='' OR m.conversation_id=?6)
      AND instr(lower(COALESCE(m.text,'')),lower(?2))>0
      AND (?4=0 OR m.channel_id IN (SELECT value FROM json_each(?5)))
    ORDER BY m.timestamp DESC,m.message_id DESC LIMIT ?3`
    : `SELECT m.message_id,m.conversation_id,m.identity_id,m.text,m.message_type,m.direction,m.timestamp,
      c.contact_id,c.status AS conversation_status,c.assigned_to,c.unread_count,
      ct.display_name,ct.company,ch.channel_id,
      COALESCE(NULLIF(m.route_channel_name,''),ch.name) AS channel_name,
      COALESCE(NULLIF(m.route_connector_type,''),NULLIF(ch.provider_type,''),ch.connector_type) AS connector_type,
      '' AS provider_type,
      COALESCE(NULLIF(m.route_channel_profile_id,''),b.scoped_profile_id,ci.profile_id,'') AS channel_profile_id
    FROM messages m
    JOIN conversations c ON c.workspace_id=m.workspace_id AND c.conversation_id=m.conversation_id
    JOIN contacts ct ON ct.workspace_id=m.workspace_id AND ct.contact_id=c.contact_id
    JOIN channels ch ON ch.workspace_id=m.workspace_id AND ch.channel_id=m.channel_id
    LEFT JOIN contact_identities ci ON ci.workspace_id=m.workspace_id AND ci.identity_id=m.identity_id
    LEFT JOIN channel_identity_bindings b ON b.workspace_id=m.workspace_id AND b.identity_id=m.identity_id
      AND b.channel_id=m.channel_id AND b.active=1
    WHERE m.workspace_id=?1
      AND m.direction!='internal'
      AND (?6='' OR m.conversation_id=?6)
      AND (
        instr(lower(COALESCE(m.text,'')),lower(?2))>0
        OR instr(lower(COALESCE(ct.display_name,'')),lower(?2))>0
        OR instr(lower(COALESCE(ct.company,'')),lower(?2))>0
        OR instr(lower(COALESCE(b.scoped_profile_id,ci.profile_id,'')),lower(?2))>0
      )
      AND (?4=0 OR m.channel_id IN (SELECT value FROM json_each(?5)))
    ORDER BY m.timestamp DESC,m.message_id DESC LIMIT ?3`)
    .bind(
      workspaceId,
      query,
      limit,
      allowedChannelIds ? 1 : 0,
      JSON.stringify(allowedChannelIds || []),
      conversationId
    ).all();
  return (result.results || []).map(row => ({
    messageId: row.message_id,
    conversationId: row.conversation_id,
    contactId: row.contact_id,
    contactIdentityId: row.identity_id || '',
    identityId: row.identity_id || '',
    contactName: String(row.display_name || '').slice(0, 120),
    company: String(row.company || '').slice(0, 160),
    channelId: row.channel_id,
    channelName: row.channel_name || '',
    connectorType: logicalConnectorType(row),
    channelProfileId: row.channel_profile_id || '',
    text: row.text || '',
    messageType: row.message_type || 'text',
    direction: row.direction || '',
    timestamp: row.timestamp || '',
    conversationStatus: row.conversation_status || '',
    assignedTo: row.conversation_status === 'closed' ? '' : (row.assigned_to || ''),
    unreadCount: Number(row.unread_count || 0)
  }));
}

function conversationListItem(row) {
  const connectorType = logicalConnectorType(row);
  return {
    conversationId: row.conversation_id, contactId: row.contact_id, channelId: row.channel_id,
    contactIdentityId: row.identity_id || '', identityId: row.identity_id || '',
    channelName: row.channel_name, connectorType, status: row.status, assignedTo: row.status === 'closed' ? '' : row.assigned_to,
    subject: row.subject, company: String(row.company || '').slice(0, 160),
    lastMessageAt: row.last_message_at, unreadCount: Number(row.unread_count || 0),
    tags: safeJsonParse(row.tags_json, []), lastMessage: row.last_message || '',
    lastMessageType: row.last_message_type || '',
    channelProfileId: row.channel_profile_id || '',
    ...whatsappReplyWindowState(connectorType, row.last_inbound_at)
  };
}

async function getConversation(env, workspaceId, conversationId) {
  const row = await env.DB.prepare(`SELECT conversation_id,contact_id,channel_id,identity_id,status,assigned_to,subject
    FROM conversations WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(conversationId, workspaceId).first();
  if (!row) throw httpError(404, 'Conversation not found.');
  return {
    conversationId: row.conversation_id,
    contactId: row.contact_id,
    channelId: row.channel_id,
    identityId: row.identity_id || '',
    status: row.status,
    assignedTo: row.status === 'closed' ? '' : (row.assigned_to || ''),
    subject: row.subject || ''
  };
}

async function getConversationItem(env, workspaceId, conversationId) {
  const row = await env.DB.prepare(`SELECT c.conversation_id,c.contact_id,c.channel_id,c.identity_id,c.status,c.assigned_to,
      c.subject,c.last_message_at,c.unread_count,c.tags_json,ch.name AS channel_name,ch.connector_type,ch.provider_type,
      COALESCE(ct.company,'') AS company,
      COALESCE(b.scoped_profile_id,CASE WHEN c.identity_id='' THEN (SELECT legacy.channel_profile_id FROM channel_identities legacy
        WHERE legacy.workspace_id=c.workspace_id AND legacy.contact_id=c.contact_id AND legacy.channel_id=c.channel_id
        ORDER BY legacy.created_at LIMIT 1) ELSE '' END,'') AS channel_profile_id,
      (SELECT text FROM messages m WHERE m.workspace_id=c.workspace_id AND m.conversation_id=c.conversation_id
        AND m.direction!='internal'
        ORDER BY timestamp DESC,message_id DESC LIMIT 1) AS last_message,
      (SELECT message_type FROM messages m WHERE m.workspace_id=c.workspace_id AND m.conversation_id=c.conversation_id
        AND m.direction!='internal'
        ORDER BY timestamp DESC,message_id DESC LIMIT 1) AS last_message_type,
      (SELECT MAX(timestamp) FROM messages inbound WHERE inbound.workspace_id=c.workspace_id
        AND inbound.conversation_id=c.conversation_id AND inbound.direction='inbound') AS last_inbound_at
    FROM conversations c JOIN channels ch ON ch.channel_id=c.channel_id AND ch.workspace_id=c.workspace_id
    LEFT JOIN contacts ct ON ct.workspace_id=c.workspace_id AND ct.contact_id=c.contact_id
    LEFT JOIN channel_identity_bindings b ON b.workspace_id=c.workspace_id AND b.identity_id=c.identity_id
      AND b.channel_id=c.channel_id AND b.active=1
    WHERE c.workspace_id=?1 AND c.conversation_id=?2 LIMIT 1`).bind(workspaceId, conversationId).first();
  if (!row) return null;
  const item = conversationListItem(row);
  const routes = await listConversationRouteOptions(env, workspaceId, item.contactId);
  return withConversationRoutes(item, routes);
}

async function conversationRouteOptionsByContact(env, workspaceId, options = {}) {
  // Scope to contactIds when provided (inbox pages / single-contact lookups).
  // Unscoped full-workspace scans must not run correlated MAX(timestamp)
  // message subqueries — that path caused /api/bootstrap 500/504 storms.
  const contactIds = Array.isArray(options.contactIds)
    ? [...new Set(options.contactIds.map(id => String(id || '').trim()).filter(Boolean))]
    : null;
  if (contactIds && !contactIds.length) return new Map();
  // Chat-open reply-window checks can reuse binding timestamps. Inbox pages may
  // still opt into message MAX(...) refresh for fresher multi-route windows.
  const refreshFromMessages = Object.prototype.hasOwnProperty.call(options, 'refreshFromMessages')
    ? Boolean(options.refreshFromMessages)
    : Boolean(contactIds);
  const result = await env.DB.prepare(`SELECT ci.contact_id,b.identity_id,b.channel_id,
      b.scoped_profile_id,
      ${refreshFromMessages ? `COALESCE((SELECT MAX(inbound.timestamp) FROM messages inbound
        WHERE inbound.workspace_id=b.workspace_id AND inbound.contact_id=ci.contact_id
          AND inbound.channel_id=b.channel_id AND inbound.identity_id=b.identity_id
          AND inbound.direction='inbound'),b.last_inbound_at)` : 'b.last_inbound_at'} AS last_inbound_at,
      ${refreshFromMessages ? `COALESCE((SELECT MAX(outbound.timestamp) FROM messages outbound
        WHERE outbound.workspace_id=b.workspace_id AND outbound.contact_id=ci.contact_id
          AND outbound.channel_id=b.channel_id AND outbound.identity_id=b.identity_id
          AND outbound.direction='outbound'),b.last_outbound_at)` : 'b.last_outbound_at'} AS last_outbound_at,
      ch.name AS channel_name,ch.connector_type,ch.provider_type,ch.enabled
    FROM channel_identity_bindings b
    JOIN contact_identities ci ON ci.workspace_id=b.workspace_id AND ci.identity_id=b.identity_id
    JOIN channels ch ON ch.workspace_id=b.workspace_id AND ch.channel_id=b.channel_id
    WHERE b.workspace_id=?1 AND b.active=1
      AND (?2=0 OR ci.contact_id IN (SELECT value FROM json_each(?3)))
    ORDER BY ci.contact_id,
      CASE WHEN b.last_inbound_at='' THEN 1 ELSE 0 END,b.last_inbound_at DESC,
      b.last_seen_at DESC,ch.name COLLATE NOCASE,b.channel_id`)
    .bind(workspaceId, contactIds ? 1 : 0, JSON.stringify(contactIds || [])).all();
  const grouped = new Map();
  for (const row of result.results || []) {
    const connectorType = logicalConnectorType(row);
    const replyWindow = whatsappReplyWindowState(connectorType, row.last_inbound_at);
    const option = {
      channelId: row.channel_id,
      identityId: row.identity_id,
      contactIdentityId: row.identity_id,
      connectorType,
      channelName: row.channel_name || '',
      channelProfileId: row.scoped_profile_id || '',
      enabled: Boolean(row.enabled),
      lastInboundAt: row.last_inbound_at || '',
      lastOutboundAt: row.last_outbound_at || '',
      ...replyWindow
    };
    if (!grouped.has(row.contact_id)) grouped.set(row.contact_id, []);
    grouped.get(row.contact_id).push(option);
  }
  if (contactIds) await appendUnboundPlatformRoutes(env, workspaceId, contactIds, grouped);
  return grouped;
}

// Channels a contact can be messaged from when the contact already has an ID on
// the same platform. Google reviews are excluded: the profile ID is one review of
// one location, which can be answered once and only from that location's channel.
const OUTBOUND_ROUTE_CONNECTORS = Object.freeze({
  whatsapp_cloud: 'whatsapp',
  telegram: 'telegram',
  instagram: 'instagram',
  facebook_messenger: 'facebook',
  amazon_in_seller: 'amazon_in_seller'
});

// A contact that has an ID on a platform can be messaged from every other
// enabled channel of that platform in the workspace (e.g. support following up
// after sales) even before that channel has received anything. These routes have
// no inbound history, so platforms with a reply window (WhatsApp, Instagram,
// Messenger) keep free-form text closed until the customer replies; WhatsApp
// still allows approved templates.
async function appendUnboundPlatformRoutes(env, workspaceId, contactIds, grouped) {
  const result = await env.DB.prepare(`SELECT ci.contact_id,ci.identity_id,
      COALESCE((SELECT sb.scoped_profile_id FROM channel_identity_bindings sb
        JOIN channels sbc ON sbc.workspace_id=sb.workspace_id AND sbc.channel_id=sb.channel_id
        WHERE sb.workspace_id=ci.workspace_id AND sb.identity_id=ci.identity_id AND sb.active=1
          AND COALESCE(NULLIF(sbc.provider_type,''),sbc.connector_type)=COALESCE(NULLIF(ch.provider_type,''),ch.connector_type)
        ORDER BY sb.last_seen_at DESC LIMIT 1),ci.profile_id) AS scoped_profile_id,
      ch.channel_id,ch.name AS channel_name,ch.connector_type,ch.provider_type,ch.enabled
    FROM contact_identities ci
    JOIN channels ch ON ch.workspace_id=ci.workspace_id AND ch.enabled=1
      AND COALESCE(NULLIF(ch.provider_type,''),ch.connector_type) IN (SELECT key FROM json_each(?3))
      AND ci.platform=json_extract(?3,'$.'||COALESCE(NULLIF(ch.provider_type,''),ch.connector_type))
    WHERE ci.workspace_id=?1 AND ci.profile_id<>''
      AND ci.contact_id IN (SELECT value FROM json_each(?2))
      AND NOT EXISTS (SELECT 1 FROM channel_identity_bindings own
        WHERE own.workspace_id=ci.workspace_id AND own.identity_id=ci.identity_id
          AND own.channel_id=ch.channel_id AND own.active=1)
      AND NOT EXISTS (SELECT 1 FROM channel_identity_bindings other
        WHERE other.workspace_id=ci.workspace_id AND other.channel_id=ch.channel_id AND other.active=1
          AND other.identity_id<>ci.identity_id AND other.scoped_profile_id=ci.profile_id)
    ORDER BY ci.contact_id,ci.created_at,ch.name COLLATE NOCASE,ch.channel_id`)
    .bind(workspaceId, JSON.stringify(contactIds), JSON.stringify(OUTBOUND_ROUTE_CONNECTORS)).all();
  for (const row of result.results || []) {
    if (!row.scoped_profile_id) continue;
    const connectorType = logicalConnectorType(row);
    const list = grouped.get(row.contact_id) || [];
    if (list.some(route => route.channelId === row.channel_id && route.identityId === row.identity_id)) continue;
    list.push({
      channelId: row.channel_id,
      identityId: row.identity_id,
      contactIdentityId: row.identity_id,
      connectorType,
      channelName: row.channel_name || '',
      channelProfileId: row.scoped_profile_id,
      enabled: true,
      lastInboundAt: '',
      lastOutboundAt: '',
      unbound: true,
      ...whatsappReplyWindowState(connectorType, '')
    });
    grouped.set(row.contact_id, list);
  }
}

async function bindRouteOnDemand(env, workspaceId, conversation, channelId, identityId) {
  if (!channelId) return false;
  const channel = await getChannel(env, channelId, '', workspaceId);
  const platform = channel ? OUTBOUND_ROUTE_CONNECTORS[channel.connectorType] : '';
  if (!platform) return false;
  const identity = await env.DB.prepare(`SELECT identity_id,profile_id,display_name FROM contact_identities
    WHERE workspace_id=?1 AND contact_id=?2 AND platform=?4 AND profile_id<>''
      AND (?3='' OR identity_id=?3)
    ORDER BY created_at LIMIT 1`).bind(workspaceId, conversation.contact_id, identityId, platform).first();
  if (!identity) return false;
  const existing = await env.DB.prepare(`SELECT b.scoped_profile_id FROM channel_identity_bindings b
    JOIN channels c ON c.workspace_id=b.workspace_id AND c.channel_id=b.channel_id
    WHERE b.workspace_id=?1 AND b.identity_id=?2 AND b.active=1
      AND COALESCE(NULLIF(c.provider_type,''),c.connector_type)=?3
    ORDER BY b.last_seen_at DESC LIMIT 1`)
    .bind(workspaceId, identity.identity_id, channel.connectorType).first();
  await ensureIdentityBinding(env, workspaceId, conversation.contact_id, identity.identity_id, {
    platform,
    channelId,
    scopedProfileId: existing?.scoped_profile_id || identity.profile_id,
    metadata: {},
    displayName: identity.display_name || ''
  });
  return true;
}

async function listConversationRouteOptions(env, workspaceId, contactId) {
  const grouped = await conversationRouteOptionsByContact(env, workspaceId, {
    contactIds: contactId ? [contactId] : []
  });
  return grouped.get(contactId) || [];
}

function withConversationRoutes(item, routeOptions) {
  const options = Array.isArray(routeOptions) ? routeOptions : [];
  const newestInboundRoute = routes => routes.reduce((newest, route) => {
    const timestamp = new Date(String(route.lastInboundAt || '')).valueOf();
    if (!Number.isFinite(timestamp)) return newest;
    if (!newest || timestamp > newest.timestamp) return { route, timestamp };
    return newest;
  }, null)?.route || null;
  const defaultRoute = newestInboundRoute(options.filter(route => route.enabled))
    || options.find(route => route.enabled && route.channelId === item.channelId && route.identityId === item.identityId)
    || options.find(route => route.enabled)
    || newestInboundRoute(options)
    || options.find(route => route.channelId === item.channelId && route.identityId === item.identityId)
    || options[0] || null;
  return {
    ...item,
    routeOptions: options,
    defaultChannelId: defaultRoute?.channelId || item.channelId || '',
    defaultIdentityId: defaultRoute?.identityId || item.identityId || '',
    defaultRoute: defaultRoute || null
  };
}

async function getConversationReplyWindow(env, workspaceId, conversationId) {
  // Chat-open only needs this conversation's channel + latest inbound — not the
  // full contact route graph with per-binding MAX(timestamp) scans.
  const row = await env.DB.prepare(`SELECT ch.connector_type, ch.provider_type, ch.enabled,
      (SELECT MAX(m.timestamp) FROM messages m
        WHERE m.workspace_id=c.workspace_id AND m.conversation_id=c.conversation_id
          AND m.direction='inbound') AS last_inbound_at
    FROM conversations c
    JOIN channels ch ON ch.workspace_id=c.workspace_id AND ch.channel_id=c.channel_id
    WHERE c.workspace_id=?1 AND c.conversation_id=?2
    LIMIT 1`).bind(workspaceId, conversationId).first();
  if (!row) throw httpError(404, 'Conversation not found.');
  if (!row.enabled) {
    return {
      freeformAllowed: false,
      replyWindowExpiresAt: '',
      replyWindowReason: 'The selected channel is disabled.'
    };
  }
  return whatsappReplyWindowState(logicalConnectorType(row), row.last_inbound_at || '');
}

export function whatsappReplyWindowState(connectorType, lastInboundAt, now = Date.now()) {
  if (connectorType !== 'whatsapp_cloud' && connectorType !== 'facebook_messenger' &&
      connectorType !== 'instagram') {
    return { freeformAllowed: true, replyWindowExpiresAt: '', replyWindowReason: '' };
  }
  const providerLabel = connectorType === 'facebook_messenger' ? 'Messenger'
    : connectorType === 'instagram' ? 'Instagram' : 'WhatsApp';
  const inboundTime = new Date(String(lastInboundAt || '')).valueOf();
  if (!Number.isFinite(inboundTime)) {
    return {
      freeformAllowed: false,
      replyWindowExpiresAt: '',
      replyWindowReason: connectorType === 'facebook_messenger'
        ? 'No customer message has opened the Messenger 24-hour messaging window.'
        : connectorType === 'instagram'
          ? 'No customer message has opened the Instagram 24-hour messaging window.'
          : 'No customer message has opened the WhatsApp 24-hour service window. Send an approved template.'
    };
  }
  const expiresAt = inboundTime + WHATSAPP_REPLY_WINDOW_MS;
  const freeformAllowed = Number(now) <= expiresAt;
  return {
    freeformAllowed,
    replyWindowExpiresAt: new Date(expiresAt).toISOString(),
    replyWindowReason: freeformAllowed
      ? ''
      : connectorType === 'facebook_messenger' || connectorType === 'instagram'
        ? `The ${providerLabel} 24-hour messaging window has closed.`
        : 'The WhatsApp 24-hour service window has closed. Send an approved template to continue.'
  };
}

function contactListWhereSql(platformBindIndex = 0) {
  const flatPlatforms = CONTACT_ID_PLATFORMS.map(platform => `'${platform}'`).join(',');
  const platformFilter = platformBindIndex
    ? ` AND (
        EXISTS (SELECT 1 FROM contact_platform_ids platform_flat
          WHERE platform_flat.workspace_id=c.workspace_id AND platform_flat.contact_id=c.contact_id
            AND platform_flat.platform=?${platformBindIndex})
        OR EXISTS (SELECT 1 FROM contact_identities platform_identity
          WHERE platform_identity.workspace_id=c.workspace_id AND platform_identity.contact_id=c.contact_id
            AND (
              platform_identity.platform=?${platformBindIndex}
              OR (?${platformBindIndex}='google' AND platform_identity.platform IN (
                'google_reviews','google_business','google-business'
              ))
            ))
      )`
    : '';
  return `c.workspace_id=?1 AND (?2='' OR
      instr(lower(COALESCE(c.display_name,'')),lower(?2))>0 OR
      instr(lower(COALESCE(c.company,'')),lower(?2))>0 OR
      instr(lower(COALESCE(c.tags_json,'')),lower(?2))>0 OR
      EXISTS (SELECT 1 FROM contact_platform_ids flat
        WHERE flat.workspace_id=c.workspace_id AND flat.contact_id=c.contact_id
          AND instr(lower(COALESCE(flat.profile_id,'')),lower(?2))>0) OR
      EXISTS (SELECT 1 FROM contact_identities legacy
        WHERE legacy.workspace_id=c.workspace_id AND legacy.contact_id=c.contact_id
          AND legacy.platform NOT IN (${flatPlatforms})
          AND instr(lower(COALESCE(legacy.profile_id,'')),lower(?2))>0))${platformFilter}`;
}

function parseContactPlatformFilter(url) {
  const raw = String(url.searchParams.get('platform') || '').trim();
  if (!raw) return '';
  let platform;
  try {
    platform = canonicalIdentityPlatform(raw);
  } catch {
    throw httpError(400, 'Contact platform filter is invalid.');
  }
  if (!CONTACT_ID_PLATFORM_SET.has(platform)) {
    throw httpError(400, 'Contact platform filter is not supported.');
  }
  return platform;
}

async function listContacts(env, workspaceId, url) {
  const limit = clampInt(
    url.searchParams.get('contactLimit') || url.searchParams.get('limit'),
    1, MAX_CONTACT_LIST_LIMIT, DEFAULT_CONTACT_PAGE_SIZE
  );
  const q = String(url.searchParams.get('q') || '').trim().slice(0, 100);
  const page = clampInt(url.searchParams.get('page'), 1, 1_000_000, 1);
  const offset = (page - 1) * limit;
  const cursor = String(url.searchParams.get('cursor') || url.searchParams.get('contactCursor') || '').trim();
  const platform = parseContactPlatformFilter(url);
  const platformBindIndex = platform ? 3 : 0;
  const whereSql = contactListWhereSql(platformBindIndex);
  const countBinds = platform ? [workspaceId, q, platform] : [workspaceId, q];
  const countRow = await env.DB.prepare(`SELECT COUNT(*) AS count FROM contacts c WHERE ${whereSql}`)
    .bind(...countBinds).first();
  const total = Number(countRow?.count || 0);
  // Prefer explicit page/offset paging; keep cursor for older clients.
  const result = cursor
    ? await env.DB.prepare(`SELECT c.contact_id,c.display_name,c.company,c.tags_json,c.attributes_json,c.updated_at,
      COALESCE(c.whatsapp_opt_in,'') AS whatsapp_opt_in,
      COALESCE(c.whatsapp_opt_in_updated_at,'') AS whatsapp_opt_in_updated_at,
      COALESCE(c.whatsapp_opt_in_source,'') AS whatsapp_opt_in_source,
      (SELECT MAX(last_message_at) FROM conversations cv
        WHERE cv.workspace_id=c.workspace_id AND cv.contact_id=c.contact_id) AS last_message_at
    FROM contacts c
    WHERE ${whereSql}
      AND COALESCE(
        (SELECT MAX(last_message_at) FROM conversations cv
          WHERE cv.workspace_id=c.workspace_id AND cv.contact_id=c.contact_id),
        c.updated_at) < ?${platform ? 4 : 3}
    ORDER BY COALESCE(last_message_at,c.updated_at) DESC LIMIT ?${platform ? 5 : 4}`)
      .bind(...(platform ? [workspaceId, q, platform, cursor, limit] : [workspaceId, q, cursor, limit])).all()
    : await env.DB.prepare(`SELECT c.contact_id,c.display_name,c.company,c.tags_json,c.attributes_json,c.updated_at,
      COALESCE(c.whatsapp_opt_in,'') AS whatsapp_opt_in,
      COALESCE(c.whatsapp_opt_in_updated_at,'') AS whatsapp_opt_in_updated_at,
      COALESCE(c.whatsapp_opt_in_source,'') AS whatsapp_opt_in_source,
      (SELECT MAX(last_message_at) FROM conversations cv
        WHERE cv.workspace_id=c.workspace_id AND cv.contact_id=c.contact_id) AS last_message_at
    FROM contacts c
    WHERE ${whereSql}
    ORDER BY COALESCE(last_message_at,c.updated_at) DESC LIMIT ?${platform ? 4 : 3} OFFSET ?${platform ? 5 : 4}`)
      .bind(...(platform ? [workspaceId, q, platform, limit, offset] : [workspaceId, q, limit, offset])).all();
  const rows = result.results || [];
  const items = await hydrateContactViews(env, workspaceId, rows);
  const lastRow = rows[rows.length - 1];
  const hasMore = cursor
    ? items.length === limit
    : offset + items.length < total;
  return {
    items,
    total,
    page,
    pageSize: limit,
    nextCursor: hasMore
      ? String(lastRow?.last_message_at || lastRow?.updated_at || '')
      : ''
  };
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

async function exportContactsCsv(env, workspaceId) {
  const result = await env.DB.prepare(`SELECT c.contact_id,c.display_name,c.company,c.tags_json,
      MAX(CASE WHEN flat.platform='whatsapp' THEN flat.profile_id ELSE '' END) AS whatsapp_id,
      MAX(CASE WHEN flat.platform='telegram' THEN flat.profile_id ELSE '' END) AS telegram_id,
      MAX(CASE WHEN flat.platform='instagram' THEN flat.profile_id ELSE '' END) AS instagram_id,
      MAX(CASE WHEN flat.platform='facebook' THEN flat.profile_id ELSE '' END) AS facebook_id,
      MAX(CASE WHEN flat.platform='email' THEN flat.profile_id ELSE '' END) AS email,
      MAX(CASE WHEN flat.platform='google' THEN flat.profile_id ELSE '' END) AS google_id,
      MAX(CASE WHEN flat.platform='amazon_in_seller' THEN flat.profile_id ELSE '' END) AS amazon_in_seller_id
    FROM contacts c
    LEFT JOIN contact_platform_ids flat
      ON flat.workspace_id=c.workspace_id AND flat.contact_id=c.contact_id
    WHERE c.workspace_id=?1
    GROUP BY c.workspace_id,c.contact_id,c.display_name,c.company,c.tags_json
    ORDER BY lower(c.display_name),c.contact_id`).bind(workspaceId).all();
  const headers = [
    'contact_id', 'display_name', 'company', 'tags',
    'whatsapp_id', 'telegram_id', 'instagram_id', 'facebook_id', 'email', 'google_id', 'amazon_in_seller_id'
  ];
  const lines = [headers.join(',')];
  for (const row of result.results || []) {
    lines.push([
      row.contact_id,
      row.display_name,
      row.company,
      storedContactTags(row.tags_json).join(', '),
      row.whatsapp_id,
      row.telegram_id,
      row.instagram_id,
      row.facebook_id,
      row.email,
      row.google_id,
      row.amazon_in_seller_id
    ].map(csvCell).join(','));
  }
  return new Response(`\uFEFF${lines.join('\r\n')}\r\n`, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="helixcer-contacts.csv"',
      'Cache-Control': 'no-store'
    }
  });
}

function canonicalIdentityPlatform(value) {
  const raw = String(value || '').trim().toLowerCase();
  const platform = raw === 'whatsapp_cloud' ? 'whatsapp'
    : (raw === 'facebook_messenger' || raw === 'messenger') ? 'facebook'
      : (raw === 'google_reviews' || raw === 'google_business') ? 'google'
        : (raw === 'amazon_seller' || raw === 'amazon_seller_email' || raw === 'amazon'
          || raw === 'amazon_in' || raw === 'amazon_in_email') ? 'amazon_in_seller'
          : raw;
  if (!/^[a-z][a-z0-9_-]{1,39}$/.test(platform)) throw httpError(400, 'Identity platform is invalid.');
  return platform;
}

function platformForChannel(channel) {
  return canonicalIdentityPlatform(channel?.connectorType || channel?.connector_type || channel?.provider_type || '');
}

function normalizeIdentityProfileValue(platform, value, label = 'Profile ID') {
  const profile = cleanRequired(value, label, 512);
  // Current WhatsApp Cloud routes are phone numbers, but the canonical model
  // also supports future username/opaque identifiers without forcing them
  // through phone normalization.
  if (platform === 'whatsapp' && /^\+?[\d\s().-]+$/.test(profile)) return normalizeWhatsAppRecipient(profile);
  return profile;
}

function validateContactPlatformIds(value, { requireOne = true } = {}) {
  if (!isPlainObject(value)) throw httpError(400, 'Platform IDs must be an object.');
  rejectUnknownKeys(value, CONTACT_ID_PLATFORM_SET, 'platform IDs');
  const result = Object.fromEntries(CONTACT_ID_PLATFORMS.map(platform => [platform, '']));
  for (const platform of CONTACT_ID_PLATFORMS) {
    const raw = value[platform];
    if (raw === undefined || raw === null || String(raw).trim() === '') continue;
    result[platform] = normalizeIdentityProfileValue(platform,
      cleanRequired(raw, `${platform} ID`, platform === 'email' ? 254 : 512), `${platform} ID`);
    if (platform === 'email') result[platform] = result[platform].toLowerCase();
  }
  if (requireOne && !CONTACT_ID_PLATFORMS.some(platform => result[platform])) {
    throw httpError(400, 'Provide at least one platform ID.');
  }
  return result;
}

function platformIdsFromIdentities(identities = []) {
  const result = Object.fromEntries(CONTACT_ID_PLATFORMS.map(platform => [platform, '']));
  for (const identity of identities) {
    const platform = String(identity?.platform || '').toLowerCase();
    if (CONTACT_ID_PLATFORM_SET.has(platform) && !result[platform]) {
      result[platform] = String(identity?.profileId || '');
    }
  }
  return result;
}

function validateContactIdentityInput(value, defaults = {}) {
  if (!isPlainObject(value)) throw httpError(400, 'Contact identity must be an object.');
  rejectUnknownKeys(value, new Set([
    'identityId', 'platform', 'connectorType', 'profileId', 'channelProfileId', 'scopedProfileId',
    'username', 'phoneNumber', 'email', 'displayName', 'metadata', 'isPrimary', 'channelId',
    'bindings', 'routes'
  ]), 'contact identity');
  const identityId = value.identityId === undefined ? '' : cleanId(value.identityId, 'Identity ID');
  const platformSource = value.platform ?? value.connectorType ?? defaults.platform;
  let platform = platformSource ? canonicalIdentityPlatform(platformSource) : '';
  const email = value.email === undefined ? '' : cleanOptionalText(value.email, 'Email', 254).toLowerCase();
  let rawProfileId = value.profileId ?? value.channelProfileId ?? (platform === 'email' ? email : '') ?? '';
  if (!platform && email) platform = 'email';
  if (!platform) throw httpError(400, 'Identity platform is required.');
  rawProfileId = cleanRequired(rawProfileId, 'Profile ID', 512);
  const profileId = normalizeIdentityProfileValue(platform, rawProfileId, 'Profile ID');
  const scopedRaw = value.scopedProfileId ?? value.channelProfileId ?? profileId;
  const scopedProfileId = normalizeIdentityProfileValue(platform, scopedRaw, 'Channel profile ID');
  const username = value.username === undefined ? '' : cleanOptionalText(value.username, 'Username', 200);
  const suppliedPhone = value.phoneNumber === undefined ? '' : cleanOptionalText(value.phoneNumber, 'Phone number', 80);
  const phoneNumber = suppliedPhone && /^\+?[\d\s().-]+$/.test(suppliedPhone)
    ? normalizeWhatsAppRecipient(suppliedPhone)
    : suppliedPhone;
  const displayName = value.displayName === undefined
    ? String(defaults.displayName || '').slice(0, 120)
    : cleanOptionalText(value.displayName, 'Identity display name', 120);
  if (value.metadata !== undefined && !isPlainObject(value.metadata)) {
    throw httpError(400, 'Identity metadata must be an object.');
  }
  const metadata = { ...(isPlainObject(value.metadata) ? value.metadata : {}) };
  if (value.isPrimary !== undefined) metadata.isPrimary = Boolean(value.isPrimary);
  const metadataJson = JSON.stringify(metadata);
  if (metadataJson.length > 10000) throw httpError(400, 'Identity metadata is too large.');
  const channelId = value.channelId === undefined || value.channelId === null || value.channelId === ''
    ? '' : cleanId(value.channelId, 'Channel ID');
  const routeSources = [];
  let routesProvided = false;
  for (const key of ['bindings', 'routes']) {
    if (value[key] === undefined) continue;
    routesProvided = true;
    if (!Array.isArray(value[key]) || value[key].length > 50) {
      throw httpError(400, 'Identity routes must be an array with no more than 50 items.');
    }
    routeSources.push(...value[key]);
  }
  if (channelId) routeSources.push({ channelId, scopedProfileId });
  const routes = [];
  const seenRoutes = new Set();
  const seenRouteChannels = new Set();
  for (const route of routeSources) {
    if (!isPlainObject(route)) throw httpError(400, 'Each identity route must be an object.');
    rejectUnknownKeys(route, new Set(['bindingId', 'channelId', 'scopedProfileId', 'channelProfileId', 'metadata', 'active']), 'identity route');
    if (route.active === false) continue;
    const routeChannelId = cleanId(route.channelId, 'Route channel ID');
    const scopedRawValue = route.scopedProfileId ?? route.channelProfileId ?? profileId;
    const routeProfileId = normalizeIdentityProfileValue(platform, scopedRawValue, 'Route profile ID');
    const key = `${routeChannelId}\n${routeProfileId}`;
    if (seenRoutes.has(key)) continue;
    if (seenRouteChannels.has(routeChannelId)) {
      throw httpError(400, 'An identity can have only one active route per channel.');
    }
    seenRoutes.add(key);
    seenRouteChannels.add(routeChannelId);
    if (route.metadata !== undefined && !isPlainObject(route.metadata)) {
      throw httpError(400, 'Route metadata must be an object.');
    }
    routes.push({ channelId: routeChannelId, scopedProfileId: routeProfileId,
      metadata: isPlainObject(route.metadata) ? route.metadata : {} });
  }
  return { identityId, platform, profileId, scopedProfileId, username, phoneNumber, displayName, metadata,
    channelId, routes, routesProvided };
}

async function prevalidateIdentityRoutes(env, workspaceId, identityId, normalized) {
  for (const route of normalized.routes) {
    const routeOwner = await env.DB.prepare(`SELECT b.identity_id
      FROM channel_identity_bindings b
      WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.scoped_profile_id=?3 AND b.active=1 LIMIT 1`)
      .bind(workspaceId, route.channelId, route.scopedProfileId).first();
    if (routeOwner && routeOwner.identity_id !== identityId) {
      throw httpError(409, 'This channel profile is already assigned to another contact identity.');
    }
    // An unchanged persisted route can be retained while its channel is
    // disabled. Only creating/replacing a route requires an enabled channel.
    if (!routeOwner) {
      const channel = await getChannel(env, route.channelId, '', workspaceId);
      if (!channel) throw httpError(400, 'Unknown or disabled channel.');
      if (platformForChannel(channel) !== normalized.platform) {
        throw httpError(400, 'The selected channel does not match the identity platform.');
      }
    }
    await assertIdentityRouteProfileChangeAllowed(env, workspaceId, identityId,
      route.channelId, route.scopedProfileId);
  }
}

async function assertIdentityRouteProfileChangeAllowed(env, workspaceId, identityId, channelId, scopedProfileId) {
  const previous = await env.DB.prepare(`SELECT scoped_profile_id
    FROM channel_identity_bindings
    WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3
    ORDER BY active DESC,updated_at DESC,created_at DESC LIMIT 1`)
    .bind(workspaceId, identityId, channelId).first();
  if (!previous || previous.scoped_profile_id === scopedProfileId) return;
  if (await identityChannelHasHistory(env, workspaceId, identityId, channelId)) {
    throw httpError(409,
      'This channel route has conversation history. Its Channel Profile ID cannot be changed; add another identity instead.');
  }
}

async function identityChannelHasHistory(env, workspaceId, identityId, channelId) {
  const history = await env.DB.prepare(`SELECT
      EXISTS(SELECT 1 FROM conversations
        WHERE workspace_id=?1 AND channel_id=?3 AND (
          identity_id=?2 OR (identity_id='' AND contact_id=(SELECT contact_id FROM contact_identities
            WHERE workspace_id=?1 AND identity_id=?2 LIMIT 1))) LIMIT 1) AS has_conversation,
      EXISTS(SELECT 1 FROM messages
        WHERE workspace_id=?1 AND channel_id=?3 AND (
          identity_id=?2 OR (identity_id='' AND contact_id=(SELECT contact_id FROM contact_identities
            WHERE workspace_id=?1 AND identity_id=?2 LIMIT 1))) LIMIT 1) AS has_message,
      EXISTS(SELECT 1 FROM channel_identity_bindings
        WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3
          AND last_conversation_id<>'') AS has_bound_conversation`)
    .bind(workspaceId, identityId, channelId).first();
  return Boolean(Number(history?.has_conversation || 0) || Number(history?.has_message || 0) ||
    Number(history?.has_bound_conversation || 0));
}

async function prevalidateIdentityRouteRemovals(env, workspaceId, identityId, normalized) {
  if (!normalized.routesProvided) return [];
  const selected = new Set(normalized.routes.map(route => `${route.channelId}\n${route.scopedProfileId}`));
  const active = await env.DB.prepare(`SELECT binding_id,channel_id,scoped_profile_id
    FROM channel_identity_bindings WHERE workspace_id=?1 AND identity_id=?2 AND active=1`)
    .bind(workspaceId, identityId).all();
  const remove = (active.results || []).filter(route => !selected.has(`${route.channel_id}\n${route.scoped_profile_id}`));
  for (const route of remove) {
    if (await identityChannelHasHistory(env, workspaceId, identityId, route.channel_id)) {
      throw httpError(409,
        'This channel route has conversation history and cannot be removed. Delete its conversations first.');
    }
  }
  return remove;
}

async function prevalidateContactIdentityBatch(env, workspaceId, contactId, values, displayName) {
  if (!Array.isArray(values) || values.length > 50) {
    throw httpError(400, 'Identities must be an array with no more than 50 items.');
  }
  const existingResult = await env.DB.prepare(`SELECT * FROM contact_identities
    WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId).all();
  const existingRows = existingResult.results || [];
  const existingById = new Map(existingRows.map(row => [String(row.identity_id), row]));
  const existingByCanonical = new Map(existingRows.map(row => [`${row.platform}\n${row.profile_id}`, row]));
  const seenTargets = new Set();
  const seenCanonical = new Map();
  const seenRoutes = new Map();
  const seenFlatPlatforms = new Set();
  let primaryCount = 0;

  for (const value of values) {
    if (!isPlainObject(value)) throw httpError(400, 'Each contact identity must be an object.');
    const suppliedIdentityId = value.identityId === undefined || value.identityId === null || value.identityId === ''
      ? '' : cleanId(value.identityId, 'Identity ID');
    let existing = suppliedIdentityId ? existingById.get(suppliedIdentityId) : null;
    if (suppliedIdentityId && !existing) throw httpError(404, 'Contact identity not found.');
    const platformSource = value.platform ?? value.connectorType ?? existing?.platform;
    const profileSource = value.profileId ?? value.channelProfileId ?? existing?.profile_id;
    const preliminary = validateContactIdentityInput({
      ...value,
      ...(suppliedIdentityId ? { identityId: suppliedIdentityId } : {}),
      platform: platformSource,
      profileId: profileSource,
      username: value.username ?? existing?.username ?? '',
      phoneNumber: value.phoneNumber ?? existing?.phone_number ?? '',
      displayName: value.displayName ?? existing?.display_name ?? displayName,
      metadata: value.metadata ?? safeJsonParse(existing?.metadata_json, {})
    }, { displayName });
    const canonicalKey = `${preliminary.platform}\n${preliminary.profileId}`;
    if (CONTACT_ID_PLATFORM_SET.has(preliminary.platform)) {
      if (seenFlatPlatforms.has(preliminary.platform)) {
        throw httpError(409, `A contact can have only one ${preliminary.platform} ID.`);
      }
      seenFlatPlatforms.add(preliminary.platform);
    }
    if (!existing) existing = existingByCanonical.get(canonicalKey) || null;
    const targetKey = existing?.identity_id || suppliedIdentityId || `new:${canonicalKey}`;
    if (seenTargets.has(targetKey)) throw httpError(400, 'The same contact identity was supplied more than once.');
    seenTargets.add(targetKey);
    if (existing && (preliminary.platform !== existing.platform || preliminary.profileId !== existing.profile_id)) {
      throw httpError(400, 'Identity platform and profile ID cannot be changed. Add another identity instead.');
    }
    const canonicalOwner = seenCanonical.get(canonicalKey);
    if (canonicalOwner && canonicalOwner !== targetKey) {
      throw httpError(409, 'The same platform identity was supplied more than once.');
    }
    seenCanonical.set(canonicalKey, targetKey);
    if (preliminary.metadata.isPrimary) primaryCount += 1;
    const validationIdentityId = existing?.identity_id || suppliedIdentityId || crypto.randomUUID();
    await prevalidateIdentityRoutes(env, workspaceId, validationIdentityId, preliminary);
    if (existing) await prevalidateIdentityRouteRemovals(env, workspaceId, existing.identity_id, preliminary);
    for (const route of preliminary.routes) {
      const routeKey = `${route.channelId}\n${route.scopedProfileId}`;
      const routeOwner = seenRoutes.get(routeKey);
      if (routeOwner && routeOwner !== targetKey) {
        throw httpError(409, 'The same channel profile route was supplied for more than one identity.');
      }
      seenRoutes.set(routeKey, targetKey);
    }
  }
  if (primaryCount > 1) throw httpError(400, 'Only one contact identity can be primary.');
}

async function contactIdentityRows(env, workspaceId, contactIds = []) {
  if (!contactIds.length) return [];
  // D1 allows at most 100 bound variables. Contact list pages and bootstrap can
  // hydrate hundreds of contacts, so pass ids through a single json_each(?) param
  // instead of one placeholder per contact.
  const ids = [...new Set(contactIds.map(id => String(id || '').trim()).filter(Boolean))]
    .slice(0, 2000);
  if (!ids.length) return [];
  const result = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,ci.platform,ci.profile_id,ci.username,
      ci.phone_number,ci.display_name,ci.metadata_json,ci.created_at,ci.updated_at,
      b.binding_id,b.channel_id,b.scoped_profile_id,b.metadata_json AS binding_metadata_json,
      b.first_seen_at,b.last_seen_at,b.last_inbound_at,b.last_outbound_at,b.last_conversation_id,
      ch.name AS channel_name,ch.connector_type,ch.provider_type,ch.enabled,
      cv.conversation_id,cv.status AS conversation_status,cv.last_message_at
    FROM contact_identities ci
    LEFT JOIN contact_platform_ids flat
      ON flat.workspace_id=ci.workspace_id AND flat.contact_id=ci.contact_id
      AND flat.platform=ci.platform AND flat.identity_id=ci.identity_id
    LEFT JOIN channel_identity_bindings b
      ON b.workspace_id=ci.workspace_id AND b.identity_id=ci.identity_id AND b.active=1
    LEFT JOIN channels ch ON ch.workspace_id=ci.workspace_id AND ch.channel_id=b.channel_id
    LEFT JOIN conversations cv ON cv.workspace_id=ci.workspace_id AND cv.identity_id=ci.identity_id
      AND cv.channel_id=b.channel_id
    WHERE ci.workspace_id=?1 AND ci.contact_id IN (SELECT value FROM json_each(?2))
      AND (ci.platform NOT IN ('whatsapp','telegram','instagram','facebook','email','google','amazon_in_seller')
        OR flat.identity_id IS NOT NULL)
    ORDER BY ci.created_at,ci.identity_id,b.last_seen_at DESC,b.created_at DESC`)
    .bind(workspaceId, JSON.stringify(ids)).all();
  return result.results || [];
}

async function hydrateContactViews(env, workspaceId, rows) {
  if (!rows.length) return [];
  const identityRows = await contactIdentityRows(env, workspaceId, rows.map(row => row.contact_id));
  const byContact = new Map();
  for (const row of identityRows) {
    if (!byContact.has(row.contact_id)) byContact.set(row.contact_id, new Map());
    const identities = byContact.get(row.contact_id);
    let identity = identities.get(row.identity_id);
    if (!identity) {
      const metadata = safeJsonParse(row.metadata_json, {});
      identity = {
        identityId: row.identity_id,
        platform: row.platform || '',
        profileId: row.profile_id || '',
        username: row.username || '',
        phoneNumber: row.phone_number || '',
        email: row.platform === 'email' ? row.profile_id || '' : '',
        displayName: row.display_name || '',
        metadata: isPlainObject(metadata) ? metadata : {},
        isPrimary: Boolean(metadata?.isPrimary),
        createdAt: row.created_at || '',
        updatedAt: row.updated_at || '',
        bindings: [], routes: []
      };
      identities.set(row.identity_id, identity);
    }
    if (row.binding_id) {
      identity.bindings.push({
        bindingId: row.binding_id,
        channelId: row.channel_id || '',
        channelName: row.channel_name || '',
        connectorType: logicalConnectorType(row),
        channelProfileId: row.scoped_profile_id || row.profile_id || '',
        scopedProfileId: row.scoped_profile_id || '',
        channelEnabled: Boolean(row.enabled),
        conversationId: row.conversation_id || '',
        conversationStatus: row.conversation_status || '',
        lastMessageAt: row.last_message_at || '',
        firstSeenAt: row.first_seen_at || '',
        lastSeenAt: row.last_seen_at || '',
        lastInboundAt: row.last_inbound_at || '',
        lastOutboundAt: row.last_outbound_at || '',
        lastConversationId: row.last_conversation_id || row.conversation_id || '',
        metadata: safeJsonParse(row.binding_metadata_json, {})
      });
    }
  }
  return rows.map(row => {
    const identities = [...(byContact.get(row.contact_id)?.values() || [])];
    if (identities.length && !identities.some(identity => identity.isPrimary)) identities[0].isPrimary = true;
    for (const identity of identities) {
      identity.bindings.sort((a, b) => String(b.lastMessageAt || b.lastSeenAt).localeCompare(String(a.lastMessageAt || a.lastSeenAt)));
      const binding = identity.bindings[0] || {};
      Object.assign(identity, {
        channelId: binding.channelId || '',
        channelName: binding.channelName || '',
        connectorType: binding.connectorType || '',
        channelProfileId: binding.channelProfileId || identity.profileId,
        channelEnabled: Boolean(binding.channelEnabled),
        conversationId: binding.conversationId || '',
        conversationStatus: binding.conversationStatus || '',
        lastMessageAt: binding.lastMessageAt || ''
      });
      identity.routes = identity.bindings;
    }
    identities.sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) ||
      String(b.lastMessageAt || b.updatedAt).localeCompare(String(a.lastMessageAt || a.updatedAt)));
    return contactView(row, identities);
  });
}

async function listWorkspaceTags(env, workspaceId) {
  const result = await env.DB.prepare(`SELECT MIN(trim(CAST(tag.value AS TEXT))) AS tag
    FROM contacts c
    JOIN json_each(CASE
      WHEN json_valid(c.tags_json) THEN CASE
        WHEN json_type(c.tags_json)='array' THEN c.tags_json
        ELSE '[]'
      END
      ELSE '[]'
    END) tag
    WHERE c.workspace_id=?1 AND tag.type='text'
      AND length(trim(CAST(tag.value AS TEXT))) BETWEEN 1 AND 40
    GROUP BY lower(trim(CAST(tag.value AS TEXT)))
    ORDER BY lower(tag),tag
    LIMIT 200`).bind(workspaceId).all();
  return (result.results || []).map(row => String(row.tag || '').trim()).filter(Boolean);
}

async function loadContactRow(env, workspaceId, contactId) {
  return env.DB.prepare(`SELECT c.contact_id,c.display_name,c.company,c.tags_json,c.attributes_json,c.updated_at,
      COALESCE(c.whatsapp_opt_in,'') AS whatsapp_opt_in,
      COALESCE(c.whatsapp_opt_in_updated_at,'') AS whatsapp_opt_in_updated_at,
      COALESCE(c.whatsapp_opt_in_source,'') AS whatsapp_opt_in_source,
      i.identity_id,i.channel_id,i.channel_profile_id,ch.name AS channel_name,ch.connector_type,ch.provider_type,
      cv.status AS conversation_status,cv.last_message_at,
      (SELECT COUNT(*) FROM contact_identities identities
        WHERE identities.workspace_id=c.workspace_id AND identities.contact_id=c.contact_id) AS identity_count,
      (SELECT COUNT(*) FROM conversations conversations
        WHERE conversations.workspace_id=c.workspace_id AND conversations.contact_id=c.contact_id) AS conversation_count,
      (SELECT COUNT(*) FROM messages messages
        JOIN conversations message_conversations
          ON message_conversations.workspace_id=messages.workspace_id
          AND message_conversations.conversation_id=messages.conversation_id
        WHERE messages.workspace_id=c.workspace_id
          AND message_conversations.contact_id=c.contact_id) AS message_count
    FROM contacts c
    LEFT JOIN channel_identities i ON i.identity_id=(SELECT identity_id FROM channel_identities
      WHERE workspace_id=c.workspace_id AND contact_id=c.contact_id ORDER BY created_at LIMIT 1)
    LEFT JOIN channels ch ON ch.workspace_id=c.workspace_id AND ch.channel_id=i.channel_id
    LEFT JOIN conversations cv ON cv.conversation_id=(SELECT conversation_id FROM conversations
      WHERE workspace_id=c.workspace_id AND contact_id=c.contact_id ORDER BY last_message_at DESC LIMIT 1)
    WHERE c.workspace_id=?1 AND c.contact_id=?2`).bind(workspaceId, contactId).first();
}

async function getContactDetail(env, workspaceId, contactId) {
  const row = await loadContactRow(env, workspaceId, cleanId(contactId, 'Contact ID'));
  if (!row) throw httpError(404, 'Contact not found.');
  const items = await hydrateContactViews(env, workspaceId, [row]);
  return items[0];
}

function contactView(row, identities = []) {
  const attributes = safeJsonParse(row.attributes_json, {});
  const displayName = String(row.display_name || '').slice(0, 120);
  const tags = storedContactTags(row.tags_json);
  const preferred = identities.find(identity => identity.isPrimary) || identities[0] || null;
  const preferredBinding = preferred?.bindings?.[0] || null;
  const conversationStatus = preferredBinding?.conversationStatus || row.conversation_status || '';
  return {
    contactId: row.contact_id,
    displayName,
    name: displayName,
    company: String(row.company || '').slice(0, 160),
    tags,
    platformIds: platformIdsFromIdentities(identities),
    identities,
    identityId: preferred?.identityId || row.identity_id || '',
    channelId: preferredBinding?.channelId || row.channel_id || '',
    channelName: preferredBinding?.channelName || row.channel_name || '',
    connectorType: preferredBinding?.connectorType || logicalConnectorType(row),
    channelProfileId: preferredBinding?.channelProfileId || preferred?.profileId || row.channel_profile_id || '',
    email: typeof attributes.email === 'string' ? attributes.email.slice(0, 254) : '',
    phone: typeof attributes.phone === 'string' ? attributes.phone.slice(0, 80) : '',
    whatsappOptIn: normalizeWhatsAppOptInStatus(row.whatsapp_opt_in),
    whatsappOptInUpdatedAt: String(row.whatsapp_opt_in_updated_at || ''),
    whatsappOptInSource: String(row.whatsapp_opt_in_source || ''),
    status: conversationStatus === 'closed' ? 'inactive' : 'active',
    conversationStatus,
    channelEditable: false,
    lastMessageAt: preferredBinding?.lastMessageAt || row.last_message_at || row.updated_at
  };
}

function storedContactTags(value) {
  const tags = safeJsonParse(value, []);
  if (!Array.isArray(tags)) return [];
  return tags.filter(tag => typeof tag === 'string').map(tag => tag.trim()).filter(Boolean).slice(0, 20);
}

function validateContactTags(value) {
  if (!Array.isArray(value)) throw httpError(400, 'Tags must be an array of text values.');
  if (value.length > 20) throw httpError(400, 'A contact may have no more than 20 tags.');
  const tags = [];
  const seen = new Set();
  for (const item of value) {
    if (typeof item !== 'string') throw httpError(400, 'Each tag must be text.');
    const tag = cleanRequired(item, 'Tag', 40);
    const key = tag.toLocaleLowerCase('en-US');
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

async function ensureContactIdentity(env, workspaceId, contactId, input, now = new Date().toISOString()) {
  const contact = await env.DB.prepare(`SELECT contact_id,display_name FROM contacts
    WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId).first();
  if (!contact) throw httpError(404, 'Contact not found.');
  const normalized = validateContactIdentityInput(input, { displayName: contact.display_name });
  let existing = normalized.identityId
    ? await env.DB.prepare(`SELECT * FROM contact_identities
        WHERE workspace_id=?1 AND contact_id=?2 AND identity_id=?3`)
      .bind(workspaceId, contactId, normalized.identityId).first()
    : await env.DB.prepare(`SELECT * FROM contact_identities
        WHERE workspace_id=?1 AND contact_id=?2 AND platform=?3 AND profile_id=?4 LIMIT 1`)
      .bind(workspaceId, contactId, normalized.platform, normalized.profileId).first();
  if (normalized.identityId && !existing) throw httpError(404, 'Contact identity not found.');
  if (normalized.identityId && existing
      && (normalized.platform !== existing.platform || normalized.profileId !== existing.profile_id)) {
    throw httpError(400, 'Identity platform and profile ID cannot be changed. Add another identity instead.');
  }
  const identityId = existing?.identity_id || normalized.identityId || crypto.randomUUID();
  if (CONTACT_ID_PLATFORM_SET.has(normalized.platform)) {
    const flatOwner = await env.DB.prepare(`SELECT identity_id FROM contact_platform_ids
      WHERE workspace_id=?1 AND contact_id=?2 AND platform=?3`)
      .bind(workspaceId, contactId, normalized.platform).first();
    if (flatOwner && flatOwner.identity_id !== identityId) {
      throw httpError(409, `This contact already has a ${normalized.platform} ID.`);
    }
  }
  // Validate every requested route before changing primary flags or inserting
  // anything.  A bad/conflicting later route must not leave a ghost identity
  // or an earlier partial binding behind.
  await prevalidateIdentityRoutes(env, workspaceId, identityId, normalized);
  const statements = [];
  if (!existing) {
    const count = await env.DB.prepare(`SELECT COUNT(*) AS count FROM contact_identities
      WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId).first();
    if (normalized.metadata.isPrimary === undefined && Number(count?.count || 0) === 0) {
      normalized.metadata.isPrimary = true;
    }
    if (normalized.metadata.isPrimary) {
      const others = await env.DB.prepare(`SELECT identity_id,metadata_json FROM contact_identities
        WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId).all();
      for (const other of others.results || []) {
        const metadata = safeJsonParse(other.metadata_json, {});
        if (isPlainObject(metadata) && metadata.isPrimary) {
          delete metadata.isPrimary;
          statements.push(env.DB.prepare(`UPDATE contact_identities SET metadata_json=?4,updated_at=?5
            WHERE workspace_id=?1 AND contact_id=?2 AND identity_id=?3`)
            .bind(workspaceId, contactId, other.identity_id, JSON.stringify(metadata), now));
        }
      }
    }
    statements.push(env.DB.prepare(`INSERT INTO contact_identities
        (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,
         metadata_json,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?10)`)
      .bind(identityId, workspaceId, contactId, normalized.platform, normalized.profileId,
        normalized.username, normalized.phoneNumber, normalized.displayName || contact.display_name,
        JSON.stringify(normalized.metadata), now));
    existing = { identity_id: identityId };
  }
  if (CONTACT_ID_PLATFORM_SET.has(normalized.platform)) {
    statements.push(env.DB.prepare(`INSERT OR IGNORE INTO contact_platform_ids
        (workspace_id,contact_id,platform,profile_id,identity_id,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?5,?6,?6)`)
      .bind(workspaceId, contactId, normalized.platform, normalized.profileId, existing.identity_id, now));
  }
  const bindings = [];
  for (const route of normalized.routes) {
    const mutation = await prepareIdentityBindingMutation(env, workspaceId, contactId, existing.identity_id,
      { ...normalized, ...route, channelId: route.channelId, scopedProfileId: route.scopedProfileId }, now);
    statements.push(...mutation.statements);
    bindings.push(mutation.binding);
  }
  if (statements.length) await env.DB.batch(statements);
  return { identityId: existing.identity_id, binding: bindings[0] || null, bindings, normalized };
}

async function ensureIdentityBinding(env, workspaceId, contactId, identityId, identity, now = new Date().toISOString()) {
  const mutation = await prepareIdentityBindingMutation(env, workspaceId, contactId, identityId, identity, now);
  if (mutation.statements.length) await env.DB.batch(mutation.statements);
  return mutation.binding;
}

async function prepareIdentityBindingMutation(env, workspaceId, contactId, identityId, identity,
  now = new Date().toISOString()) {
  const routeOwner = await env.DB.prepare(`SELECT b.binding_id,b.identity_id,ci.contact_id
    FROM channel_identity_bindings b JOIN contact_identities ci ON ci.identity_id=b.identity_id
    WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.scoped_profile_id=?3 AND b.active=1 LIMIT 1`)
    .bind(workspaceId, identity.channelId, identity.scopedProfileId).first();
  if (routeOwner && routeOwner.identity_id !== identityId) {
    throw httpError(409, 'This channel profile is already assigned to another contact identity.');
  }
  if (routeOwner) {
    return {
      binding: { bindingId: routeOwner.binding_id, channelId: identity.channelId,
        channelProfileId: identity.scopedProfileId },
      statements: [env.DB.prepare(`UPDATE channel_identity_bindings SET metadata_json=?4,last_seen_at=?5,updated_at=?5
        WHERE workspace_id=?1 AND binding_id=?2 AND identity_id=?3`)
        .bind(workspaceId, routeOwner.binding_id, identityId, JSON.stringify(identity.metadata || {}), now)]
    };
  }
  const channel = await getChannel(env, identity.channelId, '', workspaceId);
  if (!channel) throw httpError(400, 'Unknown or disabled channel.');
  if (platformForChannel(channel) !== identity.platform) {
    throw httpError(400, 'The selected channel does not match the identity platform.');
  }
  await assertIdentityRouteProfileChangeAllowed(env, workspaceId, identityId,
    identity.channelId, identity.scopedProfileId);
  let binding = await env.DB.prepare(`SELECT binding_id FROM channel_identity_bindings
    WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3 AND scoped_profile_id=?4
    ORDER BY created_at DESC LIMIT 1`).bind(workspaceId, identityId, identity.channelId, identity.scopedProfileId).first();
  const bindingId = binding?.binding_id || crypto.randomUUID();
  const statements = [
    env.DB.prepare(`UPDATE channel_identity_bindings SET active=0,updated_at=?4
      WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3 AND active=1`)
      .bind(workspaceId, identityId, identity.channelId, now)
  ];
  if (binding) {
    statements.push(env.DB.prepare(`UPDATE channel_identity_bindings SET active=1,metadata_json=?3,last_seen_at=?4,updated_at=?4
      WHERE workspace_id=?1 AND binding_id=?2`)
      .bind(workspaceId, bindingId, JSON.stringify(identity.metadata || {}), now));
  } else {
    statements.push(env.DB.prepare(`INSERT INTO channel_identity_bindings
        (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
         first_seen_at,last_seen_at,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?5,?6,1,?7,?7,?7,?7)`)
      .bind(bindingId, workspaceId, identityId, identity.channelId, identity.scopedProfileId,
        JSON.stringify(identity.metadata || {}), now));
    statements.push(env.DB.prepare(`INSERT OR IGNORE INTO channel_identities
        (identity_id,contact_id,channel_id,channel_profile_id,display_name,metadata_json,created_at,workspace_id)
      VALUES (?1,?2,?3,?4,?5,'{}',?6,?7)`)
      .bind(bindingId, contactId, identity.channelId, identity.scopedProfileId,
        identity.displayName || '', now, workspaceId));
  }
  return {
    binding: { bindingId, channelId: identity.channelId, channelProfileId: identity.scopedProfileId },
    statements
  };
}

async function ensureIdentityConversation(env, workspaceId, contactId, identityId, channelId, assignedTo = '',
  initialStatus = 'open') {
  const route = await env.DB.prepare(`SELECT ci.display_name,ct.display_name AS contact_name,ct.tags_json
    FROM contact_identities ci JOIN contacts ct ON ct.contact_id=ci.contact_id AND ct.workspace_id=ci.workspace_id
    JOIN channel_identity_bindings b ON b.identity_id=ci.identity_id AND b.workspace_id=ci.workspace_id
      AND b.channel_id=?4 AND b.active=1
    WHERE ci.workspace_id=?1 AND ci.contact_id=?2 AND ci.identity_id=?3 LIMIT 1`)
    .bind(workspaceId, contactId, identityId, channelId).first();
  if (!route) throw httpError(409, 'This identity is not routed through the selected channel.');
  let conversation = await env.DB.prepare(`SELECT conversation_id,status FROM conversations
    WHERE workspace_id=?1 AND contact_id=?2 LIMIT 1`)
    .bind(workspaceId, contactId).first();
  if (conversation) {
    // Existing chats keep their open/closed/pending status unchanged.
    await touchIdentityBinding(env, workspaceId, identityId, channelId, '', conversation.conversation_id);
    return conversation.conversation_id;
  }
  const legacy = await env.DB.prepare(`SELECT conversation_id FROM conversations
    WHERE workspace_id=?1 AND contact_id=?2 AND channel_id=?3 AND identity_id='' LIMIT 1`)
    .bind(workspaceId, contactId, channelId).first();
  const now = new Date().toISOString();
  let legacyIsUnambiguous = false;
  if (legacy) {
    const candidates = await env.DB.prepare(`SELECT ci.identity_id
      FROM contact_identities ci
      JOIN channel_identity_bindings b ON b.workspace_id=ci.workspace_id AND b.identity_id=ci.identity_id
      WHERE ci.workspace_id=?1 AND ci.contact_id=?2 AND b.channel_id=?3 AND b.active=1
      ORDER BY ci.identity_id`).bind(workspaceId, contactId, channelId).all();
    const candidateIds = [...new Set((candidates.results || []).map(item => String(item.identity_id || '')).filter(Boolean))];
    legacyIsUnambiguous = candidateIds.length === 1 && candidateIds[0] === identityId;
  }
  if (legacy && legacyIsUnambiguous) {
    try {
      await env.DB.batch([
        env.DB.prepare(`UPDATE conversations SET identity_id=?4,updated_at=?5
          WHERE workspace_id=?1 AND conversation_id=?2 AND contact_id=?3 AND identity_id=''`)
          .bind(workspaceId, legacy.conversation_id, contactId, identityId, now),
        env.DB.prepare(`UPDATE messages SET identity_id=?3
          WHERE workspace_id=?1 AND conversation_id=?2 AND identity_id=''`)
          .bind(workspaceId, legacy.conversation_id, identityId),
        env.DB.prepare(`UPDATE identity_migration_issues SET resolved_at=?3
          WHERE workspace_id=?1 AND conversation_id=?2 AND resolved_at=''`)
          .bind(workspaceId, legacy.conversation_id, now)
      ]);
      await touchIdentityBinding(env, workspaceId, identityId, channelId, '', legacy.conversation_id, now);
      return legacy.conversation_id;
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;
      conversation = await env.DB.prepare(`SELECT conversation_id FROM conversations
        WHERE workspace_id=?1 AND contact_id=?2 LIMIT 1`)
        .bind(workspaceId, contactId).first();
      if (conversation) {
        await touchIdentityBinding(env, workspaceId, identityId, channelId, '', conversation.conversation_id, now);
        return conversation.conversation_id;
      }
      throw error;
    }
  }
  const conversationId = crypto.randomUUID();
  const status = ['open', 'pending', 'closed'].includes(String(initialStatus || ''))
    ? String(initialStatus)
    : 'open';
  try {
    await env.DB.prepare(`INSERT INTO conversations
        (conversation_id,contact_id,channel_id,identity_id,status,assigned_to,subject,last_message_at,
         unread_count,tags_json,created_at,updated_at,workspace_id)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,0,?9,?8,?8,?10)`)
      .bind(conversationId, contactId, channelId, identityId, status, assignedTo,
        route.contact_name || route.display_name || '', now, route.tags_json || '[]', workspaceId).run();
    await touchIdentityBinding(env, workspaceId, identityId, channelId, '', conversationId, now);
    return conversationId;
  } catch (error) {
    if (!isUniqueConstraintError(error)) throw error;
    conversation = await env.DB.prepare(`SELECT conversation_id FROM conversations
      WHERE workspace_id=?1 AND contact_id=?2 LIMIT 1`)
      .bind(workspaceId, contactId).first();
    if (!conversation) throw error;
    await touchIdentityBinding(env, workspaceId, identityId, channelId, '', conversation.conversation_id, now);
    return conversation.conversation_id;
  }
}

async function reconcileLegacyConversationIdentity(env, workspaceId, conversationId) {
  const conversation = await env.DB.prepare(`SELECT c.conversation_id,c.contact_id,c.channel_id,c.identity_id,
      ch.connector_type,ch.provider_type
    FROM conversations c JOIN channels ch ON ch.channel_id=c.channel_id AND ch.workspace_id=c.workspace_id
    WHERE c.workspace_id=?1 AND c.conversation_id=?2`).bind(workspaceId, conversationId).first();
  if (!conversation || conversation.identity_id) return conversation;

  const routes = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id
    FROM channel_identity_bindings b JOIN contact_identities ci ON ci.identity_id=b.identity_id
      AND ci.workspace_id=b.workspace_id
    WHERE b.workspace_id=?1 AND b.channel_id=?2 AND ci.contact_id=?3 AND b.active=1
    ORDER BY b.created_at,b.binding_id`).bind(workspaceId, conversation.channel_id, conversation.contact_id).all();
  let identity = (routes.results || []).length === 1 ? routes.results[0] : null;

  if (!identity && (routes.results || []).length === 0) {
    const legacy = await env.DB.prepare(`SELECT channel_profile_id,display_name,metadata_json,MIN(created_at) AS created_at
      FROM channel_identities
      WHERE workspace_id=?1 AND contact_id=?2 AND channel_id=?3
      GROUP BY channel_profile_id,display_name,metadata_json
      ORDER BY created_at,channel_profile_id`).bind(workspaceId, conversation.contact_id, conversation.channel_id).all();
    const legacyRoutes = legacy.results || [];
    const distinctProfiles = [...new Set(legacyRoutes.map(row => String(row.channel_profile_id || '')))].filter(Boolean);
    if (distinctProfiles.length === 1) {
      const route = legacyRoutes.find(row => String(row.channel_profile_id || '') === distinctProfiles[0]);
      const platform = platformForChannel(conversation);
      const result = await ensureContactIdentity(env, workspaceId, conversation.contact_id, {
        platform,
        profileId: distinctProfiles[0],
        username: '',
        phoneNumber: platform === 'whatsapp' && /^\d{6,20}$/.test(distinctProfiles[0]) ? distinctProfiles[0] : '',
        displayName: String(route?.display_name || '').slice(0, 120),
        metadata: safeJsonParse(route?.metadata_json, {}),
        channelId: conversation.channel_id,
        scopedProfileId: distinctProfiles[0]
      });
      identity = { identity_id: result.identityId, contact_id: conversation.contact_id };
    }
  }

  if (!identity) {
    const now = new Date().toISOString();
    const candidateCount = Number((routes.results || []).length);
    await env.DB.prepare(`INSERT INTO identity_migration_issues
        (issue_id,workspace_id,conversation_id,issue_type,candidate_count,details_json,created_at,resolved_at)
      VALUES (?1,?2,?3,?4,?5,?6,?7,'')
      ON CONFLICT(issue_id) DO UPDATE SET issue_type=excluded.issue_type,
        candidate_count=excluded.candidate_count,details_json=excluded.details_json,resolved_at=''`)
      .bind(`${conversationId}:runtime-identity`, workspaceId, conversationId,
        candidateCount > 1 ? 'ambiguous_identity' : 'missing_identity', candidateCount,
        JSON.stringify({ contactId: conversation.contact_id, channelId: conversation.channel_id }), now).run();
    return conversation;
  }

  await ensureIdentityConversation(env, workspaceId, conversation.contact_id, identity.identity_id,
    conversation.channel_id, '');
  return { ...conversation, identity_id: identity.identity_id };
}

async function touchIdentityBinding(env, workspaceId, identityId, channelId, direction = '', conversationId = '',
  now = new Date().toISOString()) {
  const inbound = direction === 'inbound' ? now : '';
  const outbound = direction === 'outbound' ? now : '';
  await env.DB.prepare(`UPDATE channel_identity_bindings SET
      last_seen_at=?5,
      last_inbound_at=CASE WHEN ?6<>'' THEN ?6 ELSE last_inbound_at END,
      last_outbound_at=CASE WHEN ?7<>'' THEN ?7 ELSE last_outbound_at END,
      last_conversation_id=CASE WHEN ?4<>'' THEN ?4 ELSE last_conversation_id END,
      updated_at=?5
    WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3 AND active=1`)
    .bind(workspaceId, identityId, channelId, conversationId, now, inbound, outbound).run();
}

async function openIdentityConversation(env, workspaceId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Conversation request must be a JSON object.');
  rejectUnknownKeys(payload, new Set(['contactId', 'identityId', 'channelId']), 'conversation request');
  const identityId = cleanId(payload.identityId, 'Identity ID');
  const identity = await env.DB.prepare(`SELECT identity_id,contact_id,platform,profile_id,username,phone_number,
      display_name,metadata_json FROM contact_identities
    WHERE workspace_id=?1 AND identity_id=?2`).bind(workspaceId, identityId).first();
  if (!identity) throw httpError(404, 'Contact identity not found.');
  const contactId = identity.contact_id;
  if (payload.contactId !== undefined && cleanId(payload.contactId, 'Contact ID') !== contactId) {
    throw httpError(409, 'The identity does not belong to the supplied contact.');
  }
  let channelId = payload.channelId === undefined || payload.channelId === null || payload.channelId === ''
    ? '' : cleanId(payload.channelId, 'Channel ID');
  if (!channelId) {
    const routes = await env.DB.prepare(`SELECT channel_id FROM channel_identity_bindings
      WHERE workspace_id=?1 AND identity_id=?2 AND active=1 ORDER BY last_seen_at DESC`).bind(workspaceId, identityId).all();
    if ((routes.results || []).length === 1) channelId = routes.results[0].channel_id;
    else if ((routes.results || []).length > 1) throw httpError(400, 'Select one connected channel for this identity.');
    else throw httpError(409, 'Add a channel route to this identity before starting a conversation.');
  }
  const channel = await getChannel(env, channelId, '', workspaceId);
  if (!channel || platformForChannel(channel) !== identity.platform) {
    throw httpError(400, 'The selected channel is not compatible with this identity.');
  }
  assertPrincipalChannelAccess(principal, channelId);
  await assertChannelReadyForConversation(env, workspaceId, channel);
  const currentBinding = await env.DB.prepare(`SELECT binding_id FROM channel_identity_bindings
    WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3 AND active=1 LIMIT 1`)
    .bind(workspaceId, identityId, channelId).first();
  let routeCreated = false;
  if (!currentBinding) {
    await ensureIdentityBinding(env, workspaceId, contactId, identityId, {
      platform: identity.platform,
      profileId: identity.profile_id,
      channelId,
      scopedProfileId: identity.profile_id,
      displayName: identity.display_name || '',
      metadata: safeJsonParse(identity.metadata_json, {})
    });
    routeCreated = true;
  }
  const conversationId = await ensureIdentityConversation(env, workspaceId, contactId, identityId, channelId,
    principal?.user?.email || '');
  await audit(env, principal, 'open', 'conversation', conversationId, { contactId, identityId, channelId, routeCreated });
  return { ok: true, conversationId, contactId, identityId, channelId,
    item: await getConversationItem(env, workspaceId, conversationId) };
}

async function assertChannelReadyForConversation(env, workspaceId, channel) {
  if (!MANAGED_CONNECTORS.has(channel.connectorType)) return;
  const stored = await env.DB.prepare(`SELECT credential_key FROM channel_credentials
    WHERE workspace_id=?1 AND channel_id=?2`).bind(workspaceId, channel.channelId).all();
  const credentialFields = new Set((stored.results || []).map(row => row.credential_key));
  const health = channelHealth({ enabled: 1, provider_type: channel.connectorType }, channel.config, credentialFields);
  if (health !== 'connected') throw httpError(409, 'Verify the channel and its webhook before starting a conversation.');
}

async function createContactIdentity(env, workspaceId, contactId, payload, principal) {
  const id = cleanId(contactId, 'Contact ID');
  const result = await ensureContactIdentity(env, workspaceId, id, payload);
  await audit(env, principal, 'create', 'contact_identity', result.identityId, {
    contactId: id, platform: result.normalized.platform, channelIds: result.bindings.map(binding => binding.channelId)
  });
  return { ok: true, contactId: id, identityId: result.identityId,
    conversationIds: [], conversationId: '',
    item: await getContactDetail(env, workspaceId, id) };
}

async function updateContactIdentity(env, workspaceId, contactId, identityId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Contact identity update must be a JSON object.');
  const id = cleanId(contactId, 'Contact ID');
  const identity = cleanId(identityId, 'Identity ID');
  const existing = await env.DB.prepare(`SELECT * FROM contact_identities
    WHERE workspace_id=?1 AND contact_id=?2 AND identity_id=?3`).bind(workspaceId, id, identity).first();
  if (!existing) throw httpError(404, 'Contact identity not found.');
  const merged = {
    ...payload,
    identityId: identity,
    platform: payload.platform ?? payload.connectorType ?? existing.platform,
    profileId: payload.profileId ?? payload.channelProfileId ?? existing.profile_id,
    username: payload.username ?? existing.username,
    phoneNumber: payload.phoneNumber ?? existing.phone_number,
    displayName: payload.displayName ?? existing.display_name,
    metadata: payload.metadata ?? safeJsonParse(existing.metadata_json, {})
  };
  const normalized = validateContactIdentityInput(merged, { displayName: existing.display_name });
  if (normalized.platform !== existing.platform || normalized.profileId !== existing.profile_id) {
    throw httpError(400, 'Identity platform and profile ID cannot be changed. Add another identity instead.');
  }
  // Fail the entire request before any editable fields or primary flags change
  // when even one requested route is invalid or already owned elsewhere.
  await prevalidateIdentityRoutes(env, workspaceId, identity, normalized);
  const routesToRemove = await prevalidateIdentityRouteRemovals(env, workspaceId, identity, normalized);
  const now = new Date().toISOString();
  const statements = [];
  if (normalized.metadata.isPrimary) {
    const others = await env.DB.prepare(`SELECT identity_id,metadata_json FROM contact_identities
      WHERE workspace_id=?1 AND contact_id=?2 AND identity_id<>?3`).bind(workspaceId, id, identity).all();
    for (const other of others.results || []) {
      const metadata = safeJsonParse(other.metadata_json, {});
      if (isPlainObject(metadata) && metadata.isPrimary) {
        delete metadata.isPrimary;
        statements.push(env.DB.prepare(`UPDATE contact_identities SET metadata_json=?4,updated_at=?5
          WHERE workspace_id=?1 AND contact_id=?2 AND identity_id=?3`)
          .bind(workspaceId, id, other.identity_id, JSON.stringify(metadata), now));
      }
    }
  }
  statements.push(env.DB.prepare(`UPDATE contact_identities SET username=?4,phone_number=?5,display_name=?6,
      metadata_json=?7,updated_at=?8 WHERE workspace_id=?1 AND contact_id=?2 AND identity_id=?3`)
    .bind(workspaceId, id, identity, normalized.username, normalized.phoneNumber,
      normalized.displayName, JSON.stringify(normalized.metadata), now));
  const bindings = [];
  for (const route of normalized.routes) {
    const mutation = await prepareIdentityBindingMutation(env, workspaceId, id, identity,
      { ...normalized, ...route, channelId: route.channelId, scopedProfileId: route.scopedProfileId }, now);
    statements.push(...mutation.statements);
    bindings.push(mutation.binding);
  }
  if (routesToRemove.length) {
      statements.push(...routesToRemove.map(route => env.DB.prepare(`UPDATE channel_identity_bindings
        SET active=0,updated_at=?3 WHERE workspace_id=?1 AND binding_id=?2`)
        .bind(workspaceId, route.binding_id, now)));
  }
  await env.DB.batch(statements);
  await audit(env, principal, 'update', 'contact_identity', identity,
    { contactId: id, channelIds: bindings.map(binding => binding.channelId) });
  return { ok: true, contactId: id, identityId: identity, item: await getContactDetail(env, workspaceId, id) };
}

async function deleteContactIdentity(env, workspaceId, contactId, identityId, principal) {
  const id = cleanId(contactId, 'Contact ID');
  const identity = cleanId(identityId, 'Identity ID');
  const existing = await env.DB.prepare(`SELECT identity_id,platform,profile_id,
      (SELECT COUNT(*) FROM conversations conversation WHERE conversation.workspace_id=?1 AND (
        conversation.identity_id=?3 OR (conversation.identity_id='' AND conversation.contact_id=?2
          AND EXISTS (SELECT 1 FROM channel_identity_bindings binding
            WHERE binding.workspace_id=?1 AND binding.identity_id=?3
              AND binding.channel_id=conversation.channel_id)))) AS conversation_count,
      (SELECT COUNT(*) FROM messages message WHERE message.workspace_id=?1 AND (
        message.identity_id=?3 OR (message.identity_id='' AND message.contact_id=?2
          AND EXISTS (SELECT 1 FROM channel_identity_bindings binding
            WHERE binding.workspace_id=?1 AND binding.identity_id=?3
              AND binding.channel_id=message.channel_id)))) AS message_count
    FROM contact_identities WHERE workspace_id=?1 AND contact_id=?2 AND identity_id=?3`)
    .bind(workspaceId, id, identity).first();
  if (!existing) throw httpError(404, 'Contact identity not found.');
  if (Number(existing.conversation_count || 0) || Number(existing.message_count || 0)) {
    throw httpError(409, 'Delete this identity’s conversations before deleting the identity.');
  }
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM channel_identities WHERE workspace_id=?1 AND identity_id IN
      (SELECT binding_id FROM channel_identity_bindings WHERE workspace_id=?1 AND identity_id=?2)`)
      .bind(workspaceId, identity),
    env.DB.prepare(`DELETE FROM channel_identity_bindings WHERE workspace_id=?1 AND identity_id=?2`)
      .bind(workspaceId, identity),
    env.DB.prepare(`DELETE FROM contact_identities WHERE workspace_id=?1 AND contact_id=?2 AND identity_id=?3`)
      .bind(workspaceId, id, identity)
  ]);
  await audit(env, principal, 'delete', 'contact_identity', identity,
    { contactId: id, platform: existing.platform, profileId: existing.profile_id });
  return { ok: true, contactId: id, identityId: identity, deleted: true, item: await getContactDetail(env, workspaceId, id) };
}

async function flatIdentityHasHistory(env, workspaceId, contactId, identityId) {
  const result = await env.DB.prepare(`SELECT
      EXISTS(SELECT 1 FROM conversations conversation
        WHERE conversation.workspace_id=?1 AND conversation.contact_id=?2 AND (
          conversation.identity_id=?3 OR (conversation.identity_id='' AND EXISTS (
            SELECT 1 FROM channel_identity_bindings binding
            WHERE binding.workspace_id=?1 AND binding.identity_id=?3
              AND binding.channel_id=conversation.channel_id)))) AS has_conversation,
      EXISTS(SELECT 1 FROM messages message
        WHERE message.workspace_id=?1 AND message.contact_id=?2 AND (
          message.identity_id=?3 OR (message.identity_id='' AND EXISTS (
            SELECT 1 FROM channel_identity_bindings binding
            WHERE binding.workspace_id=?1 AND binding.identity_id=?3
              AND binding.channel_id=message.channel_id)))) AS has_message`)
    .bind(workspaceId, contactId, identityId).first();
  return Boolean(Number(result?.has_conversation || 0) || Number(result?.has_message || 0));
}

async function flatIdentityHasBinding(env, workspaceId, identityId) {
  const result = await env.DB.prepare(`SELECT 1 AS found FROM channel_identity_bindings
    WHERE workspace_id=?1 AND identity_id=?2 LIMIT 1`).bind(workspaceId, identityId).first();
  return Boolean(result?.found);
}

async function prepareContactPlatformIdMutation(env, workspaceId, contactId, platformIds, displayName, now) {
  const supplied = validateContactPlatformIds(platformIds, { requireOne: false });
  const currentResult = await env.DB.prepare(`SELECT flat.platform,flat.profile_id,flat.identity_id,
      identity.created_at,identity.metadata_json
    FROM contact_platform_ids flat
    JOIN contact_identities identity ON identity.workspace_id=flat.workspace_id
      AND identity.identity_id=flat.identity_id
    WHERE flat.workspace_id=?1 AND flat.contact_id=?2`)
    .bind(workspaceId, contactId).all();
  const current = new Map((currentResult.results || []).map(row => [String(row.platform), row]));
  const desired = Object.fromEntries(CONTACT_ID_PLATFORMS.map(platform => [
    platform,
    Object.prototype.hasOwnProperty.call(platformIds, platform)
      ? supplied[platform]
      : String(current.get(platform)?.profile_id || '')
  ]));
  if (!CONTACT_ID_PLATFORMS.some(platform => desired[platform])) {
    throw httpError(400, 'Provide at least one platform ID.');
  }
  const statements = [];
  const identityIds = [];
  for (const platform of CONTACT_ID_PLATFORMS) {
    const profileId = desired[platform];
    const previous = current.get(platform);
    if (previous && previous.profile_id === profileId) {
      identityIds.push(previous.identity_id);
      continue;
    }
    if (previous) {
      if (await flatIdentityHasHistory(env, workspaceId, contactId, previous.identity_id)) {
        const action = profileId ? 'changed' : 'removed';
        throw httpError(409, `The ${platform} ID cannot be ${action} because it has conversation history.`);
      }
      if (await flatIdentityHasBinding(env, workspaceId, previous.identity_id)) {
        const action = profileId ? 'changed' : 'removed';
        throw httpError(409, `The ${platform} ID cannot be ${action} because it is connected to a channel route. Remove the route first.`);
      }
      if (!profileId) {
        statements.push(
          env.DB.prepare(`DELETE FROM channel_identities WHERE workspace_id=?1 AND identity_id IN
            (SELECT binding_id FROM channel_identity_bindings WHERE workspace_id=?1 AND identity_id=?2)`)
            .bind(workspaceId, previous.identity_id),
          env.DB.prepare(`DELETE FROM contact_platform_ids
            WHERE workspace_id=?1 AND contact_id=?2 AND platform=?3`)
            .bind(workspaceId, contactId, platform),
          env.DB.prepare(`DELETE FROM channel_identity_bindings WHERE workspace_id=?1 AND identity_id=?2`)
            .bind(workspaceId, previous.identity_id),
          env.DB.prepare(`DELETE FROM contact_identities
            WHERE workspace_id=?1 AND contact_id=?2 AND identity_id=?3`)
            .bind(workspaceId, contactId, previous.identity_id)
        );
        continue;
      }
      statements.push(
        env.DB.prepare(`UPDATE contact_identities SET profile_id=?4,username='',phone_number='',display_name='',updated_at=?5
          WHERE workspace_id=?1 AND contact_id=?2 AND identity_id=?3`)
          .bind(workspaceId, contactId, previous.identity_id, profileId, now),
        env.DB.prepare(`UPDATE contact_platform_ids SET profile_id=?4,updated_at=?5
          WHERE workspace_id=?1 AND contact_id=?2 AND platform=?3`)
          .bind(workspaceId, contactId, platform, profileId, now)
      );
      identityIds.push(previous.identity_id);
      continue;
    }
    if (!profileId) continue;
    const identityId = crypto.randomUUID();
    const isFirst = identityIds.length === 0 && current.size === 0;
    statements.push(
      env.DB.prepare(`INSERT INTO contact_identities
          (identity_id,workspace_id,contact_id,platform,profile_id,username,phone_number,display_name,
           metadata_json,created_at,updated_at)
        VALUES (?1,?2,?3,?4,?5,'','','',?6,?7,?7)`)
        .bind(identityId, workspaceId, contactId, platform, profileId,
          JSON.stringify(isFirst ? { isPrimary: true } : {}), now),
      env.DB.prepare(`INSERT INTO contact_platform_ids
          (workspace_id,contact_id,platform,profile_id,identity_id,created_at,updated_at)
        VALUES (?1,?2,?3,?4,?5,?6,?6)`)
        .bind(workspaceId, contactId, platform, profileId, identityId, now)
    );
    identityIds.push(identityId);
  }
  return { desired, statements, identityIds };
}

async function updateContact(env, workspaceId, contactId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Contact update must be a JSON object.');
  rejectUnknownKeys(payload, new Set(['displayName', 'name', 'company', 'tags', 'whatsappOptIn', 'channelId', 'channelProfileId', 'platformIds', 'identities']), 'contact');
  if (!Object.keys(payload).length) throw httpError(400, 'Provide at least one contact field to update.');
  if (payload.displayName !== undefined && payload.name !== undefined &&
      String(payload.displayName).trim() !== String(payload.name).trim()) {
    throw httpError(400, 'Display name and name must match when both are supplied.');
  }
  const id = cleanId(contactId, 'Contact ID');
  const existing = await env.DB.prepare(`SELECT contact_id,display_name,company,tags_json,attributes_json,
      COALESCE(whatsapp_opt_in,'') AS whatsapp_opt_in
    FROM contacts WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, id).first();
  if (!existing) throw httpError(404, 'Contact not found.');
  const suppliedName = payload.displayName === undefined ? payload.name : payload.displayName;
  if (suppliedName !== undefined && typeof suppliedName !== 'string') throw httpError(400, 'Display name must be text.');
  const displayName = suppliedName === undefined
    ? existing.display_name
    : cleanRequired(suppliedName, 'Display name', 120);
  const company = payload.company === undefined
    ? String(existing.company || '')
    : cleanOptionalText(payload.company, 'Company', 160);
  const tags = payload.tags === undefined ? storedContactTags(existing.tags_json) : validateContactTags(payload.tags);
  let whatsappOptIn = normalizeWhatsAppOptInStatus(existing.whatsapp_opt_in);
  let whatsappOptInUpdatedAt = '';
  let whatsappOptInSource = '';
  if (payload.whatsappOptIn !== undefined) {
    const nextOptIn = normalizeWhatsAppOptInStatus(payload.whatsappOptIn);
    if (payload.whatsappOptIn !== '' && payload.whatsappOptIn != null && !nextOptIn) {
      throw httpError(400, 'WhatsApp Opt-In must be Opt-In or Opt-Out.');
    }
    whatsappOptIn = nextOptIn;
    if (nextOptIn !== normalizeWhatsAppOptInStatus(existing.whatsapp_opt_in)) {
      whatsappOptInUpdatedAt = new Date().toISOString();
      whatsappOptInSource = 'manual';
    }
  }
  if (payload.platformIds !== undefined && payload.identities !== undefined) {
    throw httpError(400, 'Use platformIds or legacy identities, not both.');
  }
  // Validate the complete identity graph before changing even the base contact
  // fields. This prevents a bad second identity/route from leaving the contact
  // and an earlier identity partially updated.
  if (payload.identities !== undefined) {
    await prevalidateContactIdentityBatch(env, workspaceId, id, payload.identities, displayName);
  }
  // Legacy aliases are validation-only. Validate them against the currently
  // preferred identity before any base or identity write so an invalid alias
  // cannot turn an otherwise combined PATCH into a partial save.
  if (payload.channelId !== undefined || payload.channelProfileId !== undefined) {
    const hydrated = await getContactDetail(env, workspaceId, id);
    const preferred = hydrated.identities.find(identity => identity.isPrimary) || hydrated.identities[0];
    if (!preferred) throw httpError(409, 'Add a contact identity before assigning a channel.');
    if (payload.channelProfileId !== undefined) {
      const supplied = normalizeIdentityProfileValue(preferred.platform, payload.channelProfileId, 'Channel Profile ID');
      if (supplied !== preferred.profileId && supplied !== preferred.channelProfileId) {
        throw httpError(400, 'Channel Profile ID cannot be changed. Add another identity instead.');
      }
    }
    if (payload.channelId !== undefined && cleanId(payload.channelId, 'Channel ID') !== preferred.channelId) {
      throw httpError(400, 'Use a contact identity route to select another connected channel.');
    }
  }
  const now = new Date().toISOString();
  const flatMutation = payload.platformIds === undefined
    ? null
    : await prepareContactPlatformIdMutation(env, workspaceId, id, payload.platformIds, displayName, now);
  const contactUpdate = payload.whatsappOptIn !== undefined
    ? env.DB.prepare(`UPDATE contacts SET display_name=?3,company=?4,tags_json=?5,updated_at=?6,
        whatsapp_opt_in=?7,
        whatsapp_opt_in_updated_at=CASE WHEN ?8!='' THEN ?8 ELSE whatsapp_opt_in_updated_at END,
        whatsapp_opt_in_source=CASE WHEN ?9!='' THEN ?9 ELSE whatsapp_opt_in_source END
      WHERE workspace_id=?1 AND contact_id=?2`)
      .bind(workspaceId, id, displayName, company, JSON.stringify(tags), now,
        whatsappOptIn, whatsappOptInUpdatedAt, whatsappOptInSource)
    : env.DB.prepare(`UPDATE contacts SET display_name=?3,company=?4,tags_json=?5,updated_at=?6
      WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, id, displayName, company, JSON.stringify(tags), now);
  await env.DB.batch([
    contactUpdate,
    env.DB.prepare(`UPDATE channel_identities SET display_name=?3
      WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, id, displayName),
    env.DB.prepare(`UPDATE contact_identities SET display_name=CASE WHEN display_name='' OR display_name=?3 THEN ?4 ELSE display_name END,
      updated_at=?5 WHERE workspace_id=?1 AND contact_id=?2`)
      .bind(workspaceId, id, existing.display_name, displayName, now),
    env.DB.prepare(`UPDATE conversations SET subject=?3,tags_json=?4,updated_at=?5
      WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, id, displayName, JSON.stringify(tags), now),
    ...(flatMutation?.statements || [])
  ]);
  if (payload.identities !== undefined) {
    for (const identity of payload.identities) {
      if (identity?.identityId) {
        await updateContactIdentity(env, workspaceId, id, identity.identityId, identity, principal);
      } else {
        await createContactIdentity(env, workspaceId, id, identity, principal);
      }
    }
  }
  const changedFields = [...new Set(Object.keys(payload).map(key => key === 'name' ? 'displayName' : key))];
  await audit(env, principal, 'update', 'contact', id, {
    fields: changedFields,
    identitiesUpdated: flatMutation?.identityIds?.length || (Array.isArray(payload.identities) ? payload.identities.length : 0)
  });
  return getContactDetail(env, workspaceId, id);
}

function conversationStatusRank(status) {
  if (status === 'open') return 2;
  if (status === 'pending') return 1;
  return 0;
}

function preferConversationStatus(...statuses) {
  let best = 'closed';
  for (const status of statuses) {
    if (conversationStatusRank(status) > conversationStatusRank(best)) best = status;
  }
  return best;
}

async function foldContactIdentityInto(env, workspaceId, keepIdentityId, dropIdentityId, now) {
  if (!keepIdentityId || !dropIdentityId || keepIdentityId === dropIdentityId) return;
  const statements = [
    env.DB.prepare(`UPDATE messages SET identity_id=?3
      WHERE workspace_id=?1 AND identity_id=?2`).bind(workspaceId, dropIdentityId, keepIdentityId),
    env.DB.prepare(`UPDATE conversations SET identity_id=?3
      WHERE workspace_id=?1 AND identity_id=?2`).bind(workspaceId, dropIdentityId, keepIdentityId),
    env.DB.prepare(`DELETE FROM contact_platform_ids WHERE workspace_id=?1 AND identity_id=?2`)
      .bind(workspaceId, dropIdentityId)
  ];
  const dropBindings = await env.DB.prepare(`SELECT binding_id,channel_id,scoped_profile_id,active,
      last_seen_at,last_inbound_at,last_outbound_at,last_conversation_id,metadata_json
    FROM channel_identity_bindings
    WHERE workspace_id=?1 AND identity_id=?2`).bind(workspaceId, dropIdentityId).all();
  for (const binding of dropBindings.results || []) {
    const existing = await env.DB.prepare(`SELECT binding_id,active,last_seen_at,last_inbound_at,last_outbound_at,
        last_conversation_id
      FROM channel_identity_bindings
      WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3 AND scoped_profile_id=?4
      ORDER BY active DESC, last_seen_at DESC LIMIT 1`)
      .bind(workspaceId, keepIdentityId, binding.channel_id, binding.scoped_profile_id).first();
    if (existing) {
      statements.push(
        env.DB.prepare(`UPDATE channel_identity_bindings
          SET last_seen_at=CASE WHEN last_seen_at<?3 THEN ?3 ELSE last_seen_at END,
              last_inbound_at=CASE WHEN ?4='' THEN last_inbound_at
                WHEN last_inbound_at='' OR last_inbound_at<?4 THEN ?4 ELSE last_inbound_at END,
              last_outbound_at=CASE WHEN ?5='' THEN last_outbound_at
                WHEN last_outbound_at='' OR last_outbound_at<?5 THEN ?5 ELSE last_outbound_at END,
              last_conversation_id=CASE WHEN ?6='' THEN last_conversation_id ELSE ?6 END,
              updated_at=?7
          WHERE workspace_id=?1 AND binding_id=?2`)
          .bind(workspaceId, existing.binding_id, binding.last_seen_at || now,
            binding.last_inbound_at || '', binding.last_outbound_at || '',
            binding.last_conversation_id || '', now),
        env.DB.prepare(`DELETE FROM channel_identities WHERE workspace_id=?1 AND identity_id=?2`)
          .bind(workspaceId, binding.binding_id),
        env.DB.prepare(`DELETE FROM channel_identity_bindings WHERE workspace_id=?1 AND binding_id=?2`)
          .bind(workspaceId, binding.binding_id)
      );
      continue;
    }
    const channelConflict = await env.DB.prepare(`SELECT binding_id,identity_id FROM channel_identity_bindings
      WHERE workspace_id=?1 AND channel_id=?2 AND scoped_profile_id=?3 AND active=1 AND identity_id<>?4 LIMIT 1`)
      .bind(workspaceId, binding.channel_id, binding.scoped_profile_id, dropIdentityId).first();
    if (channelConflict && channelConflict.identity_id !== keepIdentityId) {
      throw httpError(409,
        'These contacts cannot be merged because the same channel profile is already assigned to another identity.');
    }
    statements.push(
      env.DB.prepare(`UPDATE channel_identity_bindings SET active=0,updated_at=?4
        WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3 AND active=1 AND binding_id<>?5`)
        .bind(workspaceId, keepIdentityId, binding.channel_id, now, binding.binding_id),
      env.DB.prepare(`UPDATE channel_identity_bindings SET identity_id=?3,active=?4,updated_at=?5
        WHERE workspace_id=?1 AND binding_id=?2`)
        .bind(workspaceId, binding.binding_id, keepIdentityId, Number(binding.active) ? 1 : 0, now)
    );
  }
  statements.push(
    env.DB.prepare(`DELETE FROM channel_identities WHERE workspace_id=?1 AND identity_id IN
      (SELECT binding_id FROM channel_identity_bindings WHERE workspace_id=?1 AND identity_id=?2)`)
      .bind(workspaceId, dropIdentityId),
    env.DB.prepare(`DELETE FROM channel_identity_bindings WHERE workspace_id=?1 AND identity_id=?2`)
      .bind(workspaceId, dropIdentityId),
    env.DB.prepare(`DELETE FROM contact_identities WHERE workspace_id=?1 AND identity_id=?2`)
      .bind(workspaceId, dropIdentityId)
  );
  await env.DB.batch(statements);
}

function assertContactsOnDistinctPlatforms(rows) {
  const contactsByPlatform = new Map();
  for (const row of rows) {
    const platform = String(row.platform || '').trim();
    if (!platform) continue;
    if (!contactsByPlatform.has(platform)) contactsByPlatform.set(platform, new Set());
    contactsByPlatform.get(platform).add(row.contact_id);
  }
  const shared = [...contactsByPlatform].filter(([, ids]) => ids.size > 1).map(([platform]) => platform);
  if (!shared.length) return;
  const names = { whatsapp: 'WhatsApp', amazon_in_seller: 'Amazon India Seller' };
  const labels = shared.map(platform => names[platform]
    || platform.replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase()));
  throw httpError(409,
    `These contacts cannot be merged because more than one of them has a ${labels.join(' / ')} ID. Only contacts with different platform IDs can be merged.`);
}

async function mergeContacts(env, workspaceId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Contact merge must be a JSON object.');
  rejectUnknownKeys(payload, new Set(['contactIds', 'primaryContactId', 'displayName', 'name']), 'contact merge');
  if (!Array.isArray(payload.contactIds) || payload.contactIds.length < 2) {
    throw httpError(400, 'Select at least two contacts to merge.');
  }
  if (payload.contactIds.length > 25) throw httpError(400, 'Merge at most 25 contacts at a time.');
  if (payload.displayName !== undefined && payload.name !== undefined
      && String(payload.displayName).trim() !== String(payload.name).trim()) {
    throw httpError(400, 'Display name and name must match when both are supplied.');
  }
  const contactIds = [...new Set(payload.contactIds.map((value) => cleanId(value, 'Contact ID')))];
  if (contactIds.length < 2) throw httpError(400, 'Select at least two distinct contacts to merge.');
  const placeholders = contactIds.map((_, index) => `?${index + 2}`).join(',');
  const contactsResult = await env.DB.prepare(`SELECT contact_id,display_name,company,tags_json,updated_at,created_at
    FROM contacts WHERE workspace_id=?1 AND contact_id IN (${placeholders})`)
    .bind(workspaceId, ...contactIds).all();
  const contacts = contactsResult.results || [];
  if (contacts.length !== contactIds.length) throw httpError(404, 'One or more contacts were not found.');

  const conversationsResult = await env.DB.prepare(`SELECT conversation_id,contact_id,status,unread_count,
      last_message_at,created_at,updated_at,channel_id,identity_id,subject,assigned_to,tags_json
    FROM conversations WHERE workspace_id=?1 AND contact_id IN (${placeholders})
    ORDER BY last_message_at DESC, updated_at DESC, created_at DESC, conversation_id DESC`)
    .bind(workspaceId, ...contactIds).all();
  const conversations = conversationsResult.results || [];
  const conversationByContact = new Map();
  for (const row of conversations) {
    if (!conversationByContact.has(row.contact_id)) conversationByContact.set(row.contact_id, row);
  }

  let survivorId = payload.primaryContactId === undefined
    ? ''
    : cleanId(payload.primaryContactId, 'Primary contact ID');
  if (survivorId && !contactIds.includes(survivorId)) {
    throw httpError(400, 'Primary contact must be one of the selected contacts.');
  }
  if (!survivorId) {
    const ranked = [...contacts].sort((left, right) => {
      const leftConversation = conversationByContact.get(left.contact_id);
      const rightConversation = conversationByContact.get(right.contact_id);
      const leftActive = leftConversation?.last_message_at || left.updated_at || left.created_at || '';
      const rightActive = rightConversation?.last_message_at || right.updated_at || right.created_at || '';
      if (leftActive !== rightActive) return leftActive < rightActive ? 1 : -1;
      return String(left.contact_id).localeCompare(String(right.contact_id));
    });
    survivorId = ranked[0].contact_id;
  }
  const survivor = contacts.find((row) => row.contact_id === survivorId);
  const loserIds = contactIds.filter((id) => id !== survivorId);
  const now = new Date().toISOString();
  const suppliedName = payload.displayName === undefined ? payload.name : payload.displayName;
  const displayName = suppliedName === undefined
    ? survivor.display_name
    : cleanRequired(suppliedName, 'Display name', 120);
  const company = String(survivor.company || '').trim()
    || contacts.map((row) => String(row.company || '').trim()).find(Boolean)
    || '';
  const mergedTags = validateContactTags([
    ...storedContactTags(survivor.tags_json),
    ...contacts.flatMap((row) => storedContactTags(row.tags_json))
  ]);

  const identitiesResult = await env.DB.prepare(`SELECT identity_id,contact_id,platform,profile_id,metadata_json,
      created_at,updated_at
    FROM contact_identities WHERE workspace_id=?1 AND contact_id IN (${placeholders})
    ORDER BY created_at, identity_id`)
    .bind(workspaceId, ...contactIds).all();
  const identities = identitiesResult.results || [];
  const flatPlatformRows = await env.DB.prepare(`SELECT contact_id,platform FROM contact_platform_ids
    WHERE workspace_id=?1 AND contact_id IN (${placeholders})`)
    .bind(workspaceId, ...contactIds).all();
  assertContactsOnDistinctPlatforms([...identities, ...(flatPlatformRows.results || [])]);
  const survivorIdentityByKey = new Map();
  for (const identity of identities) {
    if (identity.contact_id !== survivorId) continue;
    survivorIdentityByKey.set(`${identity.platform}\0${identity.profile_id}`, identity.identity_id);
  }

  for (const identity of identities) {
    if (identity.contact_id === survivorId) continue;
    const key = `${identity.platform}\0${identity.profile_id}`;
    const existingId = survivorIdentityByKey.get(key);
    if (existingId) {
      await foldContactIdentityInto(env, workspaceId, existingId, identity.identity_id, now);
      continue;
    }
    await env.DB.prepare(`UPDATE contact_identities SET contact_id=?3,updated_at=?4
      WHERE workspace_id=?1 AND identity_id=?2`)
      .bind(workspaceId, identity.identity_id, survivorId, now).run();
    survivorIdentityByKey.set(key, identity.identity_id);
  }

  await env.DB.prepare(`UPDATE channel_identities SET contact_id=?2
    WHERE workspace_id=?1 AND contact_id IN (${loserIds.map((_, index) => `?${index + 3}`).join(',')})`)
    .bind(workspaceId, survivorId, ...loserIds).run();

  // Rebuild flat platform IDs: keep survivor's existing flat IDs, then fill gaps
  // from moved identities. Overlapping platforms stay on the survivor's choice.
  const flatExisting = await env.DB.prepare(`SELECT platform,identity_id,profile_id FROM contact_platform_ids
    WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, survivorId).all();
  const flatPlatforms = new Set((flatExisting.results || []).map((row) => String(row.platform)));
  await env.DB.prepare(`DELETE FROM contact_platform_ids
    WHERE workspace_id=?1 AND contact_id IN (${loserIds.map((_, index) => `?${index + 2}`).join(',')})`)
    .bind(workspaceId, ...loserIds).run();
  const movedIdentities = await env.DB.prepare(`SELECT identity_id,platform,profile_id,created_at,updated_at,metadata_json
    FROM contact_identities WHERE workspace_id=?1 AND contact_id=?2
    ORDER BY CASE WHEN json_extract(metadata_json,'$.isPrimary')=1 THEN 0 ELSE 1 END,
      updated_at DESC, created_at, identity_id`)
    .bind(workspaceId, survivorId).all();
  for (const identity of movedIdentities.results || []) {
    if (!CONTACT_ID_PLATFORM_SET.has(identity.platform) || flatPlatforms.has(identity.platform)) continue;
    await env.DB.prepare(`INSERT OR IGNORE INTO contact_platform_ids
        (workspace_id,contact_id,platform,profile_id,identity_id,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?5,?6,?6)`)
      .bind(workspaceId, survivorId, identity.platform, identity.profile_id, identity.identity_id, now).run();
    flatPlatforms.add(identity.platform);
  }

  const allConversations = await env.DB.prepare(`SELECT conversation_id,contact_id,status,unread_count,
      last_message_at,created_at,updated_at,channel_id,identity_id,subject,assigned_to,tags_json
    FROM conversations WHERE workspace_id=?1 AND contact_id IN (${placeholders})
    ORDER BY last_message_at DESC, updated_at DESC, created_at DESC, conversation_id DESC`)
    .bind(workspaceId, ...contactIds).all();
  const threadRows = allConversations.results || [];
  const removedConversationIds = [];
  const removedConversationIdsByContact = Object.fromEntries(loserIds.map((id) => [id, []]));
  let canonicalConversationId = '';
  let conversationView = null;

  if (threadRows.length) {
    const survivorThread = threadRows.find((row) => row.contact_id === survivorId) || null;
    const canonical = survivorThread || threadRows[0];
    canonicalConversationId = canonical.conversation_id;
    const duplicates = threadRows.filter((row) => row.conversation_id !== canonicalConversationId);
    const unreadTotal = threadRows.reduce((sum, row) => sum + Number(row.unread_count || 0), 0);
    const createdAt = threadRows.reduce((min, row) => (!min || row.created_at < min ? row.created_at : min), '');
    const updatedAt = threadRows.reduce((max, row) => (!max || row.updated_at > max ? row.updated_at : max), now);
    const lastMessageAt = threadRows.reduce((max, row) => (!max || row.last_message_at > max ? row.last_message_at : max),
      canonical.last_message_at || now);
    const status = preferConversationStatus(...threadRows.map((row) => row.status));
    const assignedTo = canonical.assigned_to
      || duplicates.find((row) => row.assigned_to)?.assigned_to
      || '';

    if (canonical.contact_id !== survivorId) {
      await env.DB.prepare(`UPDATE conversations SET contact_id=?3,updated_at=?4
        WHERE workspace_id=?1 AND conversation_id=?2`)
        .bind(workspaceId, canonicalConversationId, survivorId, now).run();
    }

    if (duplicates.length) {
      const duplicateIds = duplicates.map((row) => row.conversation_id);
      const inFrom = (offset) => duplicateIds.map((_, index) => `?${index + offset}`).join(',');
      await env.DB.batch([
        env.DB.prepare(`UPDATE messages SET conversation_id=?2,contact_id=?3
          WHERE workspace_id=?1 AND conversation_id IN (${inFrom(4)})`)
          .bind(workspaceId, canonicalConversationId, survivorId, ...duplicateIds),
        env.DB.prepare(`UPDATE channel_identity_bindings SET last_conversation_id=?2,updated_at=?3
          WHERE workspace_id=?1 AND last_conversation_id IN (${inFrom(4)})`)
          .bind(workspaceId, canonicalConversationId, now, ...duplicateIds),
        env.DB.prepare(`UPDATE identity_migration_issues SET conversation_id=?2
          WHERE workspace_id=?1 AND conversation_id IN (${inFrom(3)})`)
          .bind(workspaceId, canonicalConversationId, ...duplicateIds),
        env.DB.prepare(`UPDATE automation_send_log SET conversation_id=?2
          WHERE workspace_id=?1 AND conversation_id IN (${inFrom(3)})`)
          .bind(workspaceId, canonicalConversationId, ...duplicateIds),
        env.DB.prepare(`UPDATE campaign_recipients SET conversation_id=?2,contact_id=?3,updated_at=?4
          WHERE workspace_id=?1 AND conversation_id IN (${inFrom(5)})`)
          .bind(workspaceId, canonicalConversationId, survivorId, now, ...duplicateIds),
        env.DB.prepare(`DELETE FROM conversations
          WHERE workspace_id=?1 AND conversation_id IN (${inFrom(2)})`)
          .bind(workspaceId, ...duplicateIds)
      ]);
      for (const row of duplicates) {
        removedConversationIds.push(row.conversation_id);
        if (removedConversationIdsByContact[row.contact_id]) {
          removedConversationIdsByContact[row.contact_id].push(row.conversation_id);
        }
      }
    }

    await env.DB.prepare(`UPDATE messages SET contact_id=?3
      WHERE workspace_id=?1 AND conversation_id=?2 AND contact_id<>?3`)
      .bind(workspaceId, canonicalConversationId, survivorId).run();

    const latestRoute = await env.DB.prepare(`SELECT channel_id,identity_id FROM messages
      WHERE workspace_id=?1 AND conversation_id=?2
      ORDER BY timestamp DESC, message_id DESC LIMIT 1`)
      .bind(workspaceId, canonicalConversationId).first();

    await env.DB.prepare(`UPDATE conversations
      SET contact_id=?3, subject=?4, tags_json=?5, status=?6, unread_count=?7,
          created_at=?8, updated_at=?9, last_message_at=?10, assigned_to=?11,
          channel_id=COALESCE(NULLIF(?12,''),channel_id),
          identity_id=COALESCE(NULLIF(?13,''),identity_id)
      WHERE workspace_id=?1 AND conversation_id=?2`)
      .bind(workspaceId, canonicalConversationId, survivorId, displayName, JSON.stringify(mergedTags),
        status, unreadTotal, createdAt || canonical.created_at, updatedAt, lastMessageAt, assignedTo,
        latestRoute?.channel_id || '', latestRoute?.identity_id || '').run();

    conversationView = {
      conversationId: canonicalConversationId,
      contactId: survivorId,
      status,
      unreadCount: unreadTotal,
      lastMessageAt,
      subject: displayName,
      assignedTo
    };
  }

  await env.DB.batch([
    env.DB.prepare(`UPDATE contacts SET display_name=?3,company=?4,tags_json=?5,updated_at=?6
      WHERE workspace_id=?1 AND contact_id=?2`)
      .bind(workspaceId, survivorId, displayName, company, JSON.stringify(mergedTags), now),
    env.DB.prepare(`UPDATE channel_identities SET display_name=?3
      WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, survivorId, displayName),
    env.DB.prepare(`UPDATE contact_identities SET display_name=CASE
        WHEN display_name='' OR display_name=?3 THEN ?4 ELSE display_name END, updated_at=?5
      WHERE workspace_id=?1 AND contact_id=?2`)
      .bind(workspaceId, survivorId, survivor.display_name, displayName, now),
    env.DB.prepare(`UPDATE campaign_recipients SET contact_id=?2,updated_at=?3
      WHERE workspace_id=?1 AND contact_id IN (${loserIds.map((_, index) => `?${index + 4}`).join(',')})`)
      .bind(workspaceId, survivorId, now, ...loserIds),
    env.DB.prepare(`DELETE FROM contacts
      WHERE workspace_id=?1 AND contact_id IN (${loserIds.map((_, index) => `?${index + 2}`).join(',')})`)
      .bind(workspaceId, ...loserIds)
  ]);

  const item = await getContactDetail(env, workspaceId, survivorId);
  const messageCount = await env.DB.prepare(`SELECT COUNT(*) AS count FROM messages
    WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, survivorId).first();
  await audit(env, principal, 'merge', 'contact', survivorId, {
    mergedContactIds: loserIds,
    conversationId: canonicalConversationId || '',
    removedConversationIds,
    messageCount: Number(messageCount?.count || 0)
  });
  return {
    ok: true,
    contactId: survivorId,
    mergedContactIds: loserIds,
    conversationId: canonicalConversationId || '',
    removedConversationIds,
    removedConversationIdsByContact,
    conversation: conversationView,
    item
  };
}

async function deleteContact(env, workspaceId, contactId, principal) {
  const id = cleanId(contactId, 'Contact ID');
  const existing = await env.DB.prepare(`SELECT contact_id,display_name,company,
      (SELECT COUNT(*) FROM contact_identities WHERE workspace_id=?2 AND contact_id=?1) AS identity_count,
      (SELECT COUNT(*) FROM conversations WHERE workspace_id=?2 AND contact_id=?1) AS conversation_count,
      (SELECT COUNT(*) FROM messages WHERE workspace_id=?2 AND contact_id=?1) AS message_count
    FROM contacts WHERE contact_id=?1 AND workspace_id=?2`).bind(id, workspaceId).first();
  if (!existing) throw httpError(404, 'Contact not found.');
  const conversations = await env.DB.prepare(`SELECT conversation_id FROM conversations
    WHERE workspace_id=?1 AND contact_id=?2 ORDER BY created_at`).bind(workspaceId, id).all();
  const conversationIds = (conversations.results || []).map(row => String(row.conversation_id));
  const mediaTargets = await listWhatsAppMediaTargets(env, workspaceId, { contactId: id });
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM external_api_requests WHERE workspace_id=?2 AND message_id IN
      (SELECT message_id FROM messages WHERE contact_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare(`DELETE FROM outbox WHERE workspace_id=?2 AND message_id IN
      (SELECT message_id FROM messages WHERE contact_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare(`DELETE FROM outbound_payloads WHERE workspace_id=?2 AND message_id IN
      (SELECT message_id FROM messages WHERE contact_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare(`DELETE FROM identity_migration_issues WHERE workspace_id=?2 AND conversation_id IN
      (SELECT conversation_id FROM conversations WHERE contact_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare('DELETE FROM messages WHERE contact_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM conversations WHERE contact_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM channel_identities WHERE contact_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare(`DELETE FROM channel_identity_bindings WHERE workspace_id=?2 AND identity_id IN
      (SELECT identity_id FROM contact_identities WHERE contact_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare('DELETE FROM contact_identities WHERE contact_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM contacts WHERE contact_id=?1 AND workspace_id=?2').bind(id, workspaceId)
  ]);
  const mediaCleanup = await deleteWhatsAppMediaTargets(env, mediaTargets);
  await audit(env, principal, 'delete', 'contact', id, {
    displayName: existing.display_name,
    company: existing.company || '',
    deletedIdentities: Number(existing.identity_count || 0),
    deletedConversations: Number(existing.conversation_count || 0),
    deletedMessages: Number(existing.message_count || 0),
    deletedMedia: mediaCleanup.deletedMedia,
    failedMedia: mediaCleanup.failedMedia
  });
  return {
    ok: true, contactId: id, deleted: true, conversationIds,
    deletedConversations: Number(existing.conversation_count || 0),
    deletedMessages: Number(existing.message_count || 0),
    deletedMedia: mediaCleanup.deletedMedia
  };
}

async function listMessages(env, workspaceId, conversationId, url) {
  const limit = clampInt(url.searchParams.get('limit'), 1, 200, 100);
  const before = url.searchParams.get('before') || '';
  // Caller already verified conversation access/existence for the chat-open path.
  const result = await env.DB.prepare(`SELECT m.message_id,m.identity_id,m.direction,m.text,m.message_type,m.status,m.timestamp,
      m.channel_id,m.provider_message_id,m.error,m.payload_json,m.sender_login,m.sender_name,
      COALESCE(NULLIF(m.route_channel_name,''),ch.name) AS channel_name,
      COALESCE(NULLIF(m.route_connector_type,''),NULLIF(ch.provider_type,''),ch.connector_type) AS connector_type,
      '' AS provider_type,
      COALESCE(NULLIF(m.route_channel_profile_id,''),b.scoped_profile_id,ci.profile_id,'') AS channel_profile_id
    FROM messages m
    JOIN channels ch ON ch.workspace_id=m.workspace_id AND ch.channel_id=m.channel_id
    LEFT JOIN contact_identities ci ON ci.workspace_id=m.workspace_id AND ci.identity_id=m.identity_id
    LEFT JOIN channel_identity_bindings b ON b.workspace_id=m.workspace_id
      AND b.identity_id=m.identity_id AND b.channel_id=m.channel_id AND b.active=1
    WHERE m.workspace_id=?1 AND m.conversation_id=?2 AND (?3='' OR m.timestamp<?3)
    ORDER BY m.timestamp DESC,m.message_id DESC LIMIT ?4`)
    .bind(workspaceId, conversationId, before, limit).all();
  const rows = result.results.reverse();
  const items = rows.map(row => {
    const payload = safeJsonParse(row.payload_json, {});
    const template = row.message_type === 'template' ? templateMessageView(payload) : null;
    const paymentRequest = row.message_type === 'payment_request' ? paymentRequestMessageView(payload) : null;
    const interactiveList = row.message_type === 'interactive_list' ? interactiveListMessageView(payload) : null;
    const senderName = messageSenderNameView(row, payload);
    const senderLogin = messageSenderLoginView(row, payload);
    const event = row.direction === 'internal' && isPlainObject(payload)
      ? {
          type: String(payload.event || row.message_type || 'event').slice(0, 40),
          assignedTo: String(payload.assignedTo || '').slice(0, 160),
          assignedToName: String(payload.assignedToName || '').slice(0, 120),
          assignedBy: String(payload.assignedBy || '').slice(0, 254),
          assignedByName: String(payload.assignedByName || '').slice(0, 120),
          actor: String(payload.actor || payload.assignedBy || '').slice(0, 254),
          actorName: String(payload.actorName || payload.assignedByName || payload.assignedToName || '').slice(0, 120)
        }
      : null;
    return {
      messageId: row.message_id,
      direction: row.direction,
      text: row.text,
      messageType: row.message_type,
      contactIdentityId: row.identity_id || '', identityId: row.identity_id || '',
      status: row.status, timestamp: row.timestamp, channelId: row.channel_id,
      connectorType: logicalConnectorType(row), channelName: row.channel_name || '',
      channelProfileId: row.channel_profile_id || '',
      channelMessageId: row.provider_message_id, error: row.error,
      ...(senderName ? { senderName } : {}),
      ...(senderLogin ? { senderLogin } : {}),
      attachment: messageAttachmentView(row.message_type, payload, row.message_id),
      ...(template ? { template } : {}),
      ...(paymentRequest ? { paymentRequest } : {}),
      ...(interactiveList ? { interactiveList } : {}),
      ...(event ? { event } : {}),
      referral: messageReferralView(payload, row.provider_message_id),
      ...((() => {
        const statusHistory = messageStatusHistoryView(payload);
        return statusHistory ? { statusHistory } : {};
      })()),
      reply: messageReplyView(payload)
    };
  });
  await relabelCustomAutomationMessages(env, workspaceId, items);
  // Caller schedules Meta payment lookups with waitUntil so chat open stays fast.
  return { items, paymentLookupRows: rows };
}

function automationIdFromSendRule(ruleType, automations) {
  const rule = String(ruleType || '');
  const ids = (Array.isArray(automations) ? automations : [])
    .map((item) => String(item?.id || '').trim())
    .filter(Boolean)
    .sort((left, right) => right.length - left.length);
  const prefixes = ['custom-invalid:', 'custom-expired:', 'custom:'];
  const prefix = prefixes.find((item) => rule.startsWith(item));
  if (!prefix) return '';
  const rest = rule.slice(prefix.length);
  return ids.find((id) => rest === id || rest.startsWith(`${id}:`) || id.startsWith(rest) || rest.startsWith(id.slice(0, 48))) || '';
}

function assignmentTargetsCustomAutomation(event, automationNames, memberKeys) {
  if (event?.type !== 'assigned') return false;
  const assignedTo = String(event.assignedTo || '').trim();
  const assignedToName = String(event.assignedToName || '').trim();
  if (!assignedTo && !assignedToName) return false;
  // Member assignments store the member email or user id. Automation may be the assigner.
  if (assignedTo && (memberKeys.has(assignedTo.toLowerCase()) || assignedTo.includes('@'))) return false;
  const bareName = assignedToName.toLowerCase().startsWith('automation - ')
    ? assignedToName.slice('automation - '.length).trim()
    : assignedToName;
  return automationNames.has(assignedTo.toLowerCase()) || automationNames.has(bareName.toLowerCase());
}

async function relabelCustomAutomationMessages(env, workspaceId, items) {
  const list = Array.isArray(items) ? items : [];
  const pending = list.filter((item) => (
    item?.direction === 'outbound' && String(item.senderName || '') === 'Automation' && item.messageId
  ));
  const assignments = list.filter((item) => item?.event?.type === 'assigned');
  const lifecycle = list.filter((item) => {
    const type = String(item?.event?.type || '').trim().toLowerCase();
    if (type !== 'closed' && type !== 'opened') return false;
    const actorName = String(item?.event?.actorName || item?.senderName || '').trim();
    const text = String(item?.text || '').trim();
    return /^automation$/i.test(actorName)
      || /^Chat (closed|opened) by Automation\.?$/i.test(text);
  });
  if (!pending.length && !assignments.length && !lifecycle.length) return;
  try {
    const settings = await getAutomationSettings(env, workspaceId);
    const automations = Array.isArray(settings.customAutomations) ? settings.customAutomations : [];
    if (!automations.length) return;
    if (lifecycle.length) {
      const ids = lifecycle.map((item) => String(item.messageId || '')).filter(Boolean);
      const placeholders = ids.map((_, index) => `?${index + 2}`).join(',');
      const rows = ids.length
        ? await env.DB.prepare(`SELECT message_id, conversation_id FROM messages
            WHERE workspace_id=?1 AND message_id IN (${placeholders})`)
          .bind(workspaceId, ...ids)
          .all()
        : { results: [] };
      const conversationByMessage = new Map(
        (rows?.results || []).map((row) => [String(row.message_id || ''), String(row.conversation_id || '')])
      );
      const labelByConversation = new Map();
      for (const item of lifecycle) {
        const conversationId = conversationByMessage.get(String(item.messageId || '')) || '';
        if (!conversationId) continue;
        if (!labelByConversation.has(conversationId)) {
          const log = await env.DB.prepare(`SELECT rule_type FROM automation_send_log
            WHERE workspace_id=?1 AND conversation_id=?2 AND rule_type LIKE 'custom:%'
            ORDER BY sent_at DESC LIMIT 1`)
            .bind(workspaceId, conversationId)
            .first();
          const automationId = automationIdFromSendRule(log?.rule_type, automations);
          const automation = automations.find((entry) => String(entry?.id || '') === automationId)
            || (automations.length === 1 ? automations[0] : null);
          labelByConversation.set(
            conversationId,
            automation ? customAutomationSenderLabel(automation) : ''
          );
        }
        const label = labelByConversation.get(conversationId) || '';
        if (!label || label === 'Automation') continue;
        const action = String(item.event?.type || '').trim().toLowerCase() === 'opened' ? 'opened' : 'closed';
        item.text = `Chat ${action} by ${label}.`;
        item.senderName = label;
        if (item.event) item.event.actorName = label;
      }
    }
    if (assignments.length) {
      const automationNames = new Set(automations.map((item) => customAutomationAssigneeLabel(item).toLowerCase()));
      const members = await env.DB.prepare(`SELECT u.email,u.user_id
        FROM memberships m JOIN users u ON u.user_id=m.user_id
        WHERE m.workspace_id=?1 AND m.status='active'`)
        .bind(workspaceId)
        .all();
      const memberKeys = new Set();
      for (const member of members?.results || []) {
        if (member.email) memberKeys.add(String(member.email).trim().toLowerCase());
        if (member.user_id) memberKeys.add(String(member.user_id).trim().toLowerCase());
      }
      for (const item of assignments) {
        if (!assignmentTargetsCustomAutomation(item.event, automationNames, memberKeys)) continue;
        const sourceName = String(item.event.assignedTo || item.event.assignedToName || '').trim();
        const label = customAutomationAssignmentLabel(
          sourceName.toLowerCase().startsWith('automation - ')
            ? sourceName.slice('automation - '.length)
            : sourceName
        );
        item.event.assignedToName = label;
        item.text = `Chat assigned to ${label}.`;
      }
    }
    if (!pending.length) return;
    const placeholders = pending.map((_, index) => `?${index + 2}`).join(',');
    const logs = await env.DB.prepare(`SELECT message_id, rule_type FROM automation_send_log
      WHERE workspace_id=?1 AND message_id IN (${placeholders})`)
      .bind(workspaceId, ...pending.map((item) => item.messageId))
      .all();
    const labels = new Map();
    for (const row of logs?.results || []) {
      const automationId = automationIdFromSendRule(row.rule_type, automations);
      const automation = automations.find((item) => String(item?.id || '') === automationId);
      if (automation) labels.set(String(row.message_id || ''), customAutomationSenderLabel(automation));
    }
    for (const item of pending) {
      const label = labels.get(item.messageId);
      if (label) item.senderName = label;
    }
  } catch (error) {
    if (/no such table/i.test(String(error?.message || error))) return;
    console.warn('automation_sender_relabel_failed', {
      workspaceId,
      message: String(error?.message || error)
    });
  }
}

function messageSenderNameView(row, payload) {
  if (!['outbound', 'internal'].includes(row?.direction)) return '';
  const fromColumn = String(row?.sender_name || '').trim();
  if (fromColumn) return fromColumn.slice(0, 120);
  if (row?.direction === 'internal' && isPlainObject(payload)) {
    const assignedByName = String(payload.assignedByName || '').trim();
    if (assignedByName) return assignedByName.slice(0, 120);
  }
  const fromPayload = String(payload?.senderName || '').trim();
  return fromPayload ? fromPayload.slice(0, 120) : '';
}

function messageSenderLoginView(row, payload) {
  if (!['outbound', 'internal'].includes(row?.direction)) return '';
  const fromColumn = String(row?.sender_login || '').trim();
  if (fromColumn) return fromColumn.slice(0, 254);
  if (row?.direction === 'internal' && isPlainObject(payload)) {
    const assignedBy = String(payload.assignedBy || '').trim();
    if (assignedBy) return assignedBy.slice(0, 254);
  }
  const name = messageSenderNameView(row, payload);
  if (name === 'API') return 'API';
  if (name === 'Interakt') return 'Interakt';
  return '';
}

function messageStatusHistoryView(payload) {
  const history = isPlainObject(payload?.statusHistory) ? payload.statusHistory : null;
  if (!history) return null;
  const next = {};
  for (const key of ['sentAt', 'deliveredAt', 'readAt', 'failedAt', 'updatedAt']) {
    const value = String(history[key] || '').trim();
    if (value) next[key] = value.slice(0, 64);
  }
  return Object.keys(next).length ? next : null;
}

function messageReplyView(payload) {
  const reply = isPlainObject(payload?.reply) ? payload.reply : null;
  if (!reply) return null;
  const messageId = /^[A-Za-z0-9_-]{1,100}$/.test(String(reply.messageId || '')) ? String(reply.messageId) : '';
  const channelMessageId = String(reply.channelMessageId || '').trim().slice(0, 512);
  if (!messageId && !channelMessageId) return null;
  const messageType = String(reply.messageType || 'text').slice(0, 40);
  const attachment = isPlainObject(reply.attachment) ? {
    type: String(reply.attachment.type || '').slice(0, 40),
    filename: safeAttachmentFilename(reply.attachment.filename || '')
  } : null;
  return {
    messageId,
    channelMessageId,
    direction: ['inbound', 'outbound'].includes(reply.direction) ? reply.direction : '',
    text: String(reply.text || '').slice(0, 1000),
    messageType,
    ...(attachment?.type ? { attachment } : {})
  };
}

function legacyWhatsAppWebhookReferral(payload, providerMessageId = '') {
  if (!isPlainObject(payload) || !Array.isArray(payload.entry)) return null;
  const targetId = String(providerMessageId || '').trim();
  let totalMessages = 0;
  let fallback = null;
  for (const entry of payload.entry) {
    for (const change of entry?.changes || []) {
      for (const message of change?.value?.messages || []) {
        totalMessages += 1;
        const referral = whatsappInboundReferral(message);
        if (!referral) continue;
        if (targetId && String(message?.id || '').trim() === targetId) return referral;
        if (!fallback) fallback = referral;
      }
    }
  }
  return !targetId && totalMessages === 1 ? fallback : null;
}

export function messageReferralView(payload, providerMessageId = '') {
  const referral = isPlainObject(payload?.referral)
    ? payload.referral
    : legacyWhatsAppWebhookReferral(payload, providerMessageId);
  if (!referral) return null;
  const url = (value) => {
    try {
      const parsed = new URL(String(value || ''));
      return parsed.protocol === 'https:' ? parsed.toString() : '';
    } catch {
      return '';
    }
  };
  const view = {
    sourceType: String(referral.sourceType || 'ad').toLocaleLowerCase() === 'post' ? 'post' : 'ad',
    sourceId: String(referral.sourceId || '').trim().slice(0, 120),
    sourceUrl: url(referral.sourceUrl),
    headline: String(referral.headline || '').trim().slice(0, 240),
    body: String(referral.body || '').trim().slice(0, 1000),
    mediaType: String(referral.mediaType || 'image').toLocaleLowerCase() === 'video' ? 'video' : 'image',
    imageUrl: url(referral.imageUrl),
    videoUrl: url(referral.videoUrl),
    thumbnailUrl: url(referral.thumbnailUrl),
    ctwaClid: String(referral.ctwaClid || '').trim().slice(0, 512),
    welcomeMessage: String(referral.welcomeMessage || '').trim().slice(0, 1000)
  };
  return [view.headline, view.body, view.sourceId, view.imageUrl, view.videoUrl, view.thumbnailUrl]
    .some(Boolean) ? view : null;
}

function paymentRequestMessageView(payload) {
  const value = isPlainObject(payload?.paymentRequest) ? payload.paymentRequest : null;
  if (!value) return null;
  const configurationName = providerText(value.configurationName, 60);
  const referenceId = providerText(value.referenceId, 35);
  const amountValue = Number(value.amountValue);
  const quantity = Math.max(1, Math.floor(Number(value.quantity) || 1));
  const taxValue = Math.max(0, Math.floor(Number(value.taxValue) || 0));
  const currency = providerText(value.currency, 8) || 'INR';
  const totalValue = Number.isFinite(Number(value.totalValue))
    ? Math.floor(Number(value.totalValue))
    : (Math.floor(amountValue) * quantity) + taxValue;
  if (!configurationName || !referenceId || !Number.isFinite(amountValue) || amountValue <= 0) return null;
  const itemName = providerText(value.itemName, 60) || 'Service Charge';
  const amountLabel = formatCurrencyPreview(totalValue, currency);
  const bodyText = providerMultilineText(value.bodyText, 1024)
    || `Please pay ${amountLabel} for ${itemName}.`;
  const paymentId = providerText(value.paymentId, 120);
  const paymentMethod = providerText(value.paymentMethod, 40).toLowerCase();
  const gatewayOrderId = providerText(value.gatewayOrderId, 120);
  const gatewayType = providerText(value.gatewayType, 40).toLowerCase();
  const paidAt = providerText(value.paidAt, 64);
  return {
    configurationName,
    referenceId,
    amountValue: Math.floor(amountValue),
    quantity,
    taxValue,
    totalValue,
    amountLabel,
    itemName,
    bodyText,
    providerType: providerText(value.providerType, 40),
    currency,
    ...(String(value.paymentStatus || '').toLowerCase() === 'paid' ? { status: 'paid' } : {}),
    ...(paymentId ? { paymentId } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
    ...(gatewayOrderId ? { gatewayOrderId } : {}),
    ...(gatewayType ? { gatewayType } : {}),
    ...(paidAt ? { paidAt } : {})
  };
}

function templateMessageView(payload) {
  const value = isPlainObject(payload?.template) ? payload.template : null;
  if (!value) return null;
  const name = providerText(value.name, 512);
  const languageCode = providerText(isPlainObject(value.language) ? value.language.code : value.language, 35);
  if (!/^[a-z0-9_]+$/.test(name) || !/^[A-Za-z]{2,3}(?:_[A-Za-z0-9]{2,8})?$/.test(languageCode)) return null;
  const templateId = providerIdentifier(value.templateId || value.id, 128);
  const category = providerEnum(value.category, 40);
  const buttons = (Array.isArray(value.buttons) ? value.buttons : []).slice(0, 10).flatMap(button => {
    if (!isPlainObject(button)) return [];
    const type = String(button.type || '').toLowerCase();
    const text = providerText(button.text, 100);
    if (!(TEMPLATE_BUTTON_TYPES.has(type) && text)) return [];
    const item = { type, text };
    // Keep resolved Visit Website links so inbox agents can open them.
    if (type === 'url') {
      const url = providerText(button.url, 2048);
      if (url && /^https:\/\//i.test(url) && !/\{\{/.test(url)) item.url = url;
    }
    return [item];
  });
  return {
    name,
    language: { code: languageCode },
    ...(templateId ? { templateId } : {}),
    ...(category ? { category } : {}),
    ...(buttons.length ? { buttons } : {})
  };
}

async function updateConversation(env, workspaceId, id, payload, principal) {
  const existing = await env.DB.prepare('SELECT * FROM conversations WHERE conversation_id=?1 AND workspace_id=?2').bind(id, workspaceId).first();
  if (!existing) throw httpError(404, 'Conversation not found.');
  const hasStatusPatch = payload.status !== undefined && payload.status !== null;
  const status = payload.status ?? existing.status;
  if (!['open', 'pending', 'closed'].includes(status)) throw httpError(400, 'Invalid conversation status.');
  // A closed chat stays unassigned, including chats closed before this rule.
  const closingChat = status === 'closed';
  const hasAssigneePatch = payload.assignedTo !== undefined || closingChat;
  const previousAssignee = String(existing.assigned_to || '').trim();
  const previousStatus = String(existing.status || '');
  let assignedTo = closingChat
    ? ''
    : (payload.assignedTo === undefined ? existing.assigned_to : String(payload.assignedTo).trim().slice(0, 160));
  let assigneeMember = null;
  if (!closingChat && payload.assignedTo !== undefined && assignedTo) {
    assigneeMember = await env.DB.prepare(`SELECT u.email,u.display_name,u.user_id,m.membership_id
      FROM memberships m JOIN users u ON u.user_id=m.user_id
      WHERE m.workspace_id=?1 AND m.status='active' AND (lower(u.email)=lower(?2) OR u.user_id=?2)`)
      .bind(workspaceId, assignedTo).first();
    if (!assigneeMember) throw httpError(400, 'Assignee is not an active workspace member.');
    assignedTo = assigneeMember.email;
  }
  const markRead = Boolean(payload.markRead);
  // Clear only the unread messages that existed when this request began. An
  // inbound webhook can increment the counter between the SELECT above and
  // this UPDATE; setting the counter to zero would silently mark that newer
  // message as read before any client had displayed it.
  const knownUnreadCount = Math.max(0, Number(existing.unread_count) || 0);
  const fallbackUnreadCount = markRead ? 0 : existing.unread_count;
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE conversations SET
      status=CASE WHEN ?3=1 THEN ?4 ELSE status END,
      assigned_to=CASE WHEN ?5=1 THEN ?6 ELSE assigned_to END,
      unread_count=CASE WHEN ?7=1 THEN
        CASE WHEN unread_count>?8 THEN unread_count-?8 ELSE 0 END
        ELSE unread_count END,updated_at=?9
    WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(id, workspaceId, hasStatusPatch ? 1 : 0, status, hasAssigneePatch ? 1 : 0, assignedTo,
      markRead ? 1 : 0, knownUnreadCount, now).run();
  await audit(env, principal, 'update', 'conversation', id, { status, assignedTo, markRead });
  const item = await getConversationItem(env, workspaceId, id) ||
    { conversationId: id, status, assignedTo, unreadCount: fallbackUnreadCount, updatedAt: now };
  const actor = outboundSenderAttribution(principal);
  let statusEvent = null;
  const statusChanged = hasStatusPatch && status !== previousStatus;
  if (statusChanged && status === 'closed') {
    statusEvent = await insertLifecycleEventMessage(env, workspaceId, existing, {
      action: 'closed',
      actorLogin: actor.login,
      actorName: actor.name,
      timestamp: now
    });
  } else if (statusChanged && status === 'open' && previousStatus !== 'open') {
    statusEvent = await insertLifecycleEventMessage(env, workspaceId, existing, {
      action: 'opened',
      actorLogin: actor.login,
      actorName: actor.name,
      timestamp: now
    });
  }
  const assignmentChanged = hasAssigneePatch
    && String(assignedTo || '').trim().toLowerCase() !== previousAssignee.toLowerCase();
  let assignmentEvent = null;
  let assignmentNotify = null;
  if (assignmentChanged && String(assignedTo || '').trim()) {
    const assigneeName = String(assigneeMember?.display_name || assignedTo).trim().slice(0, 120) || assignedTo;
    assignmentEvent = await insertAssignmentEventMessage(env, workspaceId, existing, {
      assignedTo,
      assignedToName: assigneeName,
      assignedBy: actor.login,
      assignedByName: actor.name,
      timestamp: now
    });
    const actorEmail = String(principal?.user?.email || '').trim().toLowerCase();
    const actorUserId = String(principal?.user?.userId || '').trim();
    const isSelfAssign = (actorEmail && actorEmail === String(assignedTo).toLowerCase())
      || (actorUserId && actorUserId === String(assigneeMember?.user_id || ''));
    if (!isSelfAssign && assigneeMember?.membership_id) {
      assignmentNotify = {
        membershipId: assigneeMember.membership_id,
        assigneeName,
        subject: item.subject || existing.subject || '',
        conversationId: id,
        timestamp: now
      };
    }
  }
  return { item, assignmentEvent, assignmentNotify, assignmentChanged, statusEvent, statusChanged };
}

function earlierEventTimestamp(value) {
  const ms = Date.parse(String(value || ''));
  if (!Number.isFinite(ms)) return String(value || new Date().toISOString());
  return new Date(ms - 1).toISOString();
}

async function insertInternalEventMessage(env, workspaceId, conversation, details = {}) {
  const text = String(details.text || '').trim().slice(0, 1000);
  if (!text) throw httpError(500, 'Internal event text is required.');
  const now = String(details.timestamp || new Date().toISOString());
  const messageId = crypto.randomUUID();
  const channelId = String(conversation.channel_id || conversation.channelId || '');
  const contactId = String(conversation.contact_id || conversation.contactId || '');
  const identityId = String(conversation.identity_id || conversation.identityId || '');
  if (!channelId || !contactId) throw httpError(500, 'Conversation is missing channel details for the timeline event.');
  const actorLogin = String(details.actorLogin || '').slice(0, 254);
  const actorName = String(details.actorName || '').slice(0, 120);
  const eventType = String(details.event || 'event').slice(0, 40);
  const payload = {
    event: eventType,
    type: eventType,
    actor: actorLogin,
    actorName,
    ...(isPlainObject(details.payload) ? details.payload : {})
  };
  await env.DB.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,status,timestamp,payload_json,workspace_id,sender_login,sender_name)
    VALUES (?1,?2,?3,?4,?5,'internal','event',?6,'recorded',?7,?8,?9,?10,?11)`)
    .bind(messageId, conversation.conversation_id || conversation.conversationId, contactId, channelId, identityId,
      text, now, JSON.stringify(payload), workspaceId, actorLogin, actorName).run();
  return {
    messageId,
    conversationId: conversation.conversation_id || conversation.conversationId,
    channelId,
    contactIdentityId: identityId,
    identityId,
    direction: 'internal',
    messageType: 'event',
    text,
    status: 'recorded',
    timestamp: now,
    senderName: actorName,
    senderLogin: actorLogin,
    event: payload
  };
}

async function insertInternalNoteMessage(env, workspaceId, conversation, details = {}) {
  const text = String(details.text || '').trim().slice(0, 4000);
  if (!text) throw httpError(400, 'Note text is required.');
  const now = String(details.timestamp || new Date().toISOString());
  const messageId = crypto.randomUUID();
  const channelId = String(conversation.channel_id || conversation.channelId || '');
  const contactId = String(conversation.contact_id || conversation.contactId || '');
  const identityId = String(conversation.identity_id || conversation.identityId || '');
  if (!channelId || !contactId) throw httpError(500, 'Conversation is missing channel details for the note.');
  const actorLogin = String(details.actorLogin || '').slice(0, 254);
  const actorName = String(details.actorName || actorLogin || 'teammate').trim().slice(0, 120) || 'teammate';
  const payload = {
    event: 'note',
    type: 'note',
    actor: actorLogin,
    actorName
  };
  await env.DB.prepare(`INSERT INTO messages
      (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,status,timestamp,payload_json,workspace_id,sender_login,sender_name)
    VALUES (?1,?2,?3,?4,?5,'internal','note',?6,'recorded',?7,?8,?9,?10,?11)`)
    .bind(messageId, conversation.conversation_id || conversation.conversationId, contactId, channelId, identityId,
      text, now, JSON.stringify(payload), workspaceId, actorLogin, actorName).run();
  return {
    messageId,
    conversationId: conversation.conversation_id || conversation.conversationId,
    channelId,
    contactIdentityId: identityId,
    identityId,
    direction: 'internal',
    messageType: 'note',
    text,
    status: 'recorded',
    timestamp: now,
    senderName: actorName,
    senderLogin: actorLogin,
    event: payload
  };
}

async function createConversationNote(env, workspaceId, conversationId, payload = {}, principal = null) {
  const conversation = await env.DB.prepare(`SELECT conversation_id,contact_id,channel_id,identity_id
    FROM conversations WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(conversationId, workspaceId).first();
  if (!conversation) throw httpError(404, 'Conversation not found.');
  const unknown = Object.keys(payload || {}).filter((key) => !['text', 'note', 'body'].includes(key));
  if (unknown.length) throw httpError(400, `Unknown note fields: ${unknown.join(', ')}`);
  const text = String(payload.text || payload.note || payload.body || '');
  const actor = outboundSenderAttribution(principal);
  const message = await insertInternalNoteMessage(env, workspaceId, conversation, {
    text,
    actorLogin: actor.login,
    actorName: actor.name
  });
  return { ok: true, message };
}

async function insertLifecycleEventMessage(env, workspaceId, conversation, details = {}) {
  const action = details.action === 'closed' ? 'closed' : 'opened';
  const actorName = String(details.actorName || details.actorLogin || 'teammate').trim().slice(0, 120) || 'teammate';
  const text = action === 'closed'
    ? `Chat closed by ${actorName}.`
    : `Chat opened by ${actorName}.`;
  return insertInternalEventMessage(env, workspaceId, conversation, {
    event: action,
    text,
    actorLogin: details.actorLogin || '',
    actorName,
    timestamp: details.timestamp,
    payload: {
      actor: String(details.actorLogin || '').slice(0, 254),
      actorName
    }
  });
}

async function insertAssignmentEventMessage(env, workspaceId, conversation, details = {}) {
  const assignedToName = String(details.assignedToName || details.assignedTo || ' teammate').trim().slice(0, 120) || 'teammate';
  const assignedBy = String(details.assignedBy || '').slice(0, 254);
  const assignedByName = String(details.assignedByName || '').slice(0, 120);
  return insertInternalEventMessage(env, workspaceId, conversation, {
    event: 'assigned',
    text: `Chat assigned to ${assignedToName}.`,
    actorLogin: assignedBy,
    actorName: assignedByName,
    timestamp: details.timestamp,
    payload: {
      assignedTo: String(details.assignedTo || '').slice(0, 160),
      assignedToName,
      assignedBy,
      assignedByName
    }
  });
}

async function claimUnassignedConversationOnReply(env, workspaceId, conversationId, principal) {
  const existing = await env.DB.prepare(`SELECT conversation_id,contact_id,channel_id,identity_id,assigned_to,subject
    FROM conversations WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(conversationId, workspaceId).first();
  if (!existing || String(existing.assigned_to || '').trim()) return null;
  const actor = outboundSenderAttribution(principal);
  const email = String(principal?.user?.email || '').trim();
  if (!email || email === 'emergency-recovery' || actor.login === 'API') return null;
  const member = await env.DB.prepare(`SELECT u.email,u.display_name,m.membership_id FROM memberships m
    JOIN users u ON u.user_id=m.user_id
    WHERE m.workspace_id=?1 AND m.status='active' AND lower(u.email)=lower(?2) LIMIT 1`)
    .bind(workspaceId, email).first();
  if (!member?.email) return null;
  const now = new Date().toISOString();
  const claimed = await env.DB.prepare(`UPDATE conversations SET assigned_to=?3,updated_at=?4
    WHERE conversation_id=?1 AND workspace_id=?2 AND TRIM(COALESCE(assigned_to,''))=''`)
    .bind(conversationId, workspaceId, member.email, now).run();
  if (!Number(claimed?.meta?.changes || 0)) return null;
  const eventMessage = await insertAssignmentEventMessage(env, workspaceId, existing, {
    assignedTo: member.email,
    assignedToName: String(member.display_name || member.email).trim().slice(0, 120) || member.email,
    assignedBy: actor.login,
    assignedByName: actor.name,
    timestamp: now
  });
  const conversation = await getConversationItem(env, workspaceId, conversationId);
  return {
    conversation: conversation || {
      conversationId,
      assignedTo: member.email,
      subject: existing.subject || '',
      updatedAt: now
    },
    eventMessage,
    // Self-claim never notifies the assignee.
    notify: null
  };
}

async function listWhatsAppMediaTargets(env, workspaceId, { conversationId = '', contactId = '' } = {}) {
  const conversation = String(conversationId || '').trim();
  const contact = String(contactId || '').trim();
  if (!conversation && !contact) return [];
  const rows = conversation
    ? await env.DB.prepare(`SELECT m.payload_json,m.channel_id,c.connector_type,c.provider_type,c.config_json,
          c.secret_key,c.workspace_id
        FROM messages m
        JOIN channels c ON c.channel_id=m.channel_id AND c.workspace_id=m.workspace_id
        WHERE m.workspace_id=?1 AND m.conversation_id=?2`).bind(workspaceId, conversation).all()
    : await env.DB.prepare(`SELECT m.payload_json,m.channel_id,c.connector_type,c.provider_type,c.config_json,
          c.secret_key,c.workspace_id
        FROM messages m
        JOIN channels c ON c.channel_id=m.channel_id AND c.workspace_id=m.workspace_id
        WHERE m.workspace_id=?1 AND m.contact_id=?2`).bind(workspaceId, contact).all();
  const targets = [];
  const seen = new Set();
  for (const row of rows.results || []) {
    if (logicalConnectorType(row) !== 'whatsapp_cloud') continue;
    const mediaId = String(safeJsonParse(row.payload_json, {})?.attachment?.providerMediaId || '').trim();
    if (!mediaId || seen.has(`${row.channel_id}:${mediaId}`)) continue;
    seen.add(`${row.channel_id}:${mediaId}`);
    targets.push({
      mediaId,
      channel: {
        channelId: row.channel_id,
        connectorType: 'whatsapp_cloud',
        config: safeJsonParse(row.config_json, {}),
        secretKey: row.secret_key,
        workspaceId: row.workspace_id
      }
    });
  }
  return targets;
}

async function deleteWhatsAppMediaTargets(env, targets) {
  const items = Array.isArray(targets) ? targets : [];
  if (!items.length) return { deletedMedia: 0, failedMedia: 0 };
  const credentialsByChannel = new Map();
  let deletedMedia = 0;
  let failedMedia = 0;
  for (const target of items) {
    const channelId = String(target?.channel?.channelId || '');
    const mediaId = String(target?.mediaId || '').trim();
    if (!channelId || !mediaId || !/^[A-Za-z0-9_-]{1,128}$/.test(mediaId)) {
      failedMedia += 1;
      continue;
    }
    try {
      let credentials = credentialsByChannel.get(channelId);
      if (!credentials) {
        credentials = await readChannelCredentials(env, target.channel);
        credentialsByChannel.set(channelId, credentials);
      }
      const token = String(credentials.accessToken || '');
      if (!token) {
        failedMedia += 1;
        continue;
      }
      const version = metaApiVersion(target.channel.config?.apiVersion);
      const response = await fetch(
        `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(mediaId)}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }
      );
      // 404/410 means the media is already gone, which still frees reusable storage.
      if (response.ok || response.status === 404 || response.status === 410) deletedMedia += 1;
      else failedMedia += 1;
    } catch (error) {
      failedMedia += 1;
      console.error('whatsapp_media_delete_failed', {
        channelId, mediaId, error: cleanError(error)
      });
    }
  }
  return { deletedMedia, failedMedia };
}

async function deleteConversation(env, workspaceId, conversationId, principal) {
  const id = cleanId(conversationId, 'Conversation ID');
  const existing = await env.DB.prepare(`SELECT conversation_id,contact_id,channel_id,subject,status,
      (SELECT COUNT(*) FROM messages WHERE workspace_id=?2 AND conversation_id=?1) AS message_count
    FROM conversations WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(id, workspaceId).first();
  if (!existing) throw httpError(404, 'Conversation not found.');
  const mediaTargets = await listWhatsAppMediaTargets(env, workspaceId, { conversationId: id });
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM external_api_requests WHERE workspace_id=?2 AND message_id IN
      (SELECT message_id FROM messages WHERE conversation_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare(`DELETE FROM outbox WHERE workspace_id=?2 AND message_id IN
      (SELECT message_id FROM messages WHERE conversation_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare(`DELETE FROM outbound_payloads WHERE workspace_id=?2 AND message_id IN
      (SELECT message_id FROM messages WHERE conversation_id=?1 AND workspace_id=?2)`).bind(id, workspaceId),
    env.DB.prepare('DELETE FROM identity_migration_issues WHERE conversation_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM messages WHERE conversation_id=?1 AND workspace_id=?2').bind(id, workspaceId),
    env.DB.prepare('DELETE FROM conversations WHERE conversation_id=?1 AND workspace_id=?2').bind(id, workspaceId)
  ]);
  const mediaCleanup = await deleteWhatsAppMediaTargets(env, mediaTargets);
  await audit(env, principal, 'delete', 'conversation', id, {
    contactId: existing.contact_id,
    channelId: existing.channel_id,
    subject: existing.subject,
    previousStatus: existing.status,
    deletedMessages: Number(existing.message_count || 0),
    deletedMedia: mediaCleanup.deletedMedia,
    failedMedia: mediaCleanup.failedMedia
  });
  return {
    ok: true, conversationId: id, contactId: existing.contact_id, deleted: true,
    deletedMessages: Number(existing.message_count || 0),
    deletedMedia: mediaCleanup.deletedMedia
  };
}

async function createContact(env, workspaceId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Contact must be a JSON object.');
  rejectUnknownKeys(payload, new Set(['displayName', 'name', 'company', 'tags', 'whatsappOptIn', 'channelId', 'channelProfileId', 'platformIds', 'identities']), 'contact');
  if (payload.displayName !== undefined && payload.name !== undefined &&
      String(payload.displayName).trim() !== String(payload.name).trim()) {
    throw httpError(400, 'Display name and name must match when both are supplied.');
  }
  const suppliedName = payload.displayName === undefined ? payload.name : payload.displayName;
  if (typeof suppliedName !== 'string') throw httpError(400, 'Display name must be text.');
  const displayName = cleanRequired(suppliedName, 'Display name', 120);
  const company = payload.company === undefined ? '' : cleanOptionalText(payload.company, 'Company', 160);
  const tags = payload.tags === undefined ? [] : validateContactTags(payload.tags);
  let whatsappOptIn = WHATSAPP_OPT_IN;
  let whatsappOptInSource = 'default';
  if (payload.whatsappOptIn !== undefined) {
    const nextOptIn = normalizeWhatsAppOptInStatus(payload.whatsappOptIn);
    if (payload.whatsappOptIn !== '' && payload.whatsappOptIn != null && !nextOptIn) {
      throw httpError(400, 'WhatsApp Opt-In must be Opt-In, Opt-Out, or empty.');
    }
    whatsappOptIn = nextOptIn || WHATSAPP_OPT_IN;
    whatsappOptInSource = nextOptIn ? 'manual' : 'default';
  }
  if (payload.platformIds !== undefined &&
      (payload.identities !== undefined || payload.channelId !== undefined || payload.channelProfileId !== undefined)) {
    throw httpError(400, 'Use platformIds or legacy identity/channel fields, not both.');
  }
  if (payload.identities !== undefined && (!Array.isArray(payload.identities) || payload.identities.length > 50)) {
    throw httpError(400, 'Identities must be an array with no more than 50 items.');
  }
  const now = new Date().toISOString();
  const contactId = crypto.randomUUID();
  const legacyConversationRequested = payload.channelId !== undefined || payload.channelProfileId !== undefined;
  const identityInputs = Array.isArray(payload.identities) ? [...payload.identities] : [];
  if (payload.channelId !== undefined || payload.channelProfileId !== undefined) {
    const channelId = cleanId(payload.channelId, 'Channel ID');
    const channel = await getChannel(env, channelId, '', workspaceId);
    if (!channel) throw httpError(400, 'Unknown or disabled channel.');
    assertPrincipalChannelAccess(principal, channelId);
    await assertChannelReadyForConversation(env, workspaceId, channel);
    identityInputs.push({
      platform: platformForChannel(channel),
      connectorType: channel.connectorType,
      channelId,
      channelProfileId: cleanRequired(payload.channelProfileId, 'Channel Profile ID', 512),
      displayName,
      isPrimary: !identityInputs.length
    });
  }
  const flatMutation = payload.platformIds === undefined
    ? null
    : await prepareContactPlatformIdMutation(env, workspaceId, contactId, payload.platformIds, displayName, now);
  try {
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO contacts
          (contact_id,display_name,company,tags_json,whatsapp_opt_in,whatsapp_opt_in_updated_at,whatsapp_opt_in_source,created_at,updated_at,workspace_id)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?6,?6,?8)`)
        .bind(contactId, displayName, company, JSON.stringify(tags), whatsappOptIn, now, whatsappOptInSource, workspaceId),
      ...(flatMutation?.statements || [])
    ]);
  } catch (error) {
    if (isUniqueConstraintError(error)) throw httpError(409, 'Contact ID already exists.');
    throw error;
  }
  const conversationIds = [];
  const identityIds = [...(flatMutation?.identityIds || [])];
  try {
    for (const identityInput of identityInputs) {
      const result = await ensureContactIdentity(env, workspaceId, contactId, identityInput, now);
      identityIds.push(result.identityId);
      for (const binding of (legacyConversationRequested ? result.bindings.slice(0, 1) : [])) {
        conversationIds.push(await ensureIdentityConversation(env, workspaceId, contactId, result.identityId,
          binding.channelId, principal?.user?.email || ''));
      }
    }
  } catch (error) {
    await env.DB.batch([
      env.DB.prepare(`DELETE FROM conversations WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId),
      env.DB.prepare(`DELETE FROM channel_identities WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId),
      env.DB.prepare(`DELETE FROM channel_identity_bindings WHERE workspace_id=?1 AND identity_id IN
        (SELECT identity_id FROM contact_identities WHERE workspace_id=?1 AND contact_id=?2)`).bind(workspaceId, contactId),
      env.DB.prepare(`DELETE FROM contact_identities WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId),
      env.DB.prepare(`DELETE FROM contacts WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId)
    ]);
    throw error;
  }
  await audit(env, principal, 'create', 'contact', contactId,
    { identityIds, conversationIds, channelIndependent: identityIds.length === 0 });
  return { ok: true, contactId, identityIds, conversationIds,
    conversationId: conversationIds[0] || '', item: await getContactDetail(env, workspaceId, contactId) };
}

async function createOutboundMessage(env, workspaceId, conversationId, payload, principal, campaignMessageId = '') {
  if (!isPlainObject(payload)) throw httpError(400, 'Message payload must be an object.');
  rejectUnknownKeys(payload, new Set(['text', 'replyToMessageId', 'channelId', 'identityId', 'contactIdentityId']), 'message request');
  const sender = outboundSenderAttribution(principal);
  const senderName = sender.name;
  const text = cleanRequired(payload.text, 'Message text', MAX_TEXT_LENGTH);
  await assertConversationChannelAccess(env, workspaceId, conversationId, principal);
  const row = await conversationDeliveryTarget(env, workspaceId, conversationId, payload);
  assertPrincipalChannelAccess(principal, row.channel_id);
  if (!row.enabled) throw httpError(409, 'The selected channel is disabled.');
  const connectorType = row.connectorType;
  assertFreeformReplyAllowed(connectorType, row.last_inbound_at);
  if (connectorType === 'google_reviews') {
    await assertGoogleReviewSingleReplyAllowed(env, workspaceId, conversationId, row.channel_id);
  }
  const reply = await resolveReplyTarget(env, workspaceId, conversationId, row.channel_id,
    connectorType, payload.replyToMessageId);
  const now = new Date().toISOString();
  const messageId = campaignMessageId || crypto.randomUUID();
  const storedPayload = {
    senderName,
    ...(reply ? { reply } : {})
  };
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,status,timestamp,payload_json,workspace_id,sender_login,sender_name)
      VALUES (?1,?2,?3,?4,?5,'outbound','text',?6,'pending',?7,?8,?9,?10,?11)`).bind(messageId, conversationId, row.contact_id,
        row.channel_id, row.identity_id || '', text, now, JSON.stringify(storedPayload), workspaceId, sender.login, sender.name),
    env.DB.prepare(`UPDATE conversations SET channel_id=?3,identity_id=?4,last_message_at=?5,updated_at=?5
      WHERE conversation_id=?1 AND workspace_id=?2`).bind(conversationId, workspaceId, row.channel_id, row.identity_id, now)
  ]);
  if (row.identity_id) await touchIdentityBinding(env, workspaceId, row.identity_id, row.channel_id, 'outbound', conversationId, now);
  await audit(env, principal, 'send_message', 'conversation', conversationId, {
    channelId: row.channel_id, messageId, senderName, ...(reply ? { replyToMessageId: reply.messageId } : {})
  });
  // Campaign delivery is not a manual reply: preserve the chat's status and assignee.
  const assignment = campaignMessageId ? null
    : await claimUnassignedConversationOnReply(env, workspaceId, conversationId, principal);
  return { message: {
    messageId, conversationId, channelId: row.channel_id, contactIdentityId: row.identity_id || '',
    identityId: row.identity_id || '', direction: 'outbound', messageType: 'text',
    text, status: 'pending', timestamp: now, reply: reply || null, senderName, senderLogin: sender.login,
    connectorType, channelName: row.channel_name || '', channelProfileId: row.channel_profile_id || ''
  }, assignment };
}

async function resolveReplyTarget(env, workspaceId, conversationId, channelId, connectorType, replyToMessageId) {
  if (replyToMessageId === undefined || replyToMessageId === null || String(replyToMessageId).trim() === '') return null;
  if (!['whatsapp_cloud', 'telegram'].includes(connectorType)) {
    throw httpError(409, 'Replying to a specific message is available only for WhatsApp and Telegram conversations.');
  }
  const messageId = String(replyToMessageId).trim();
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(messageId)) throw httpError(400, 'Reply message ID is invalid.');
  const row = await env.DB.prepare(`SELECT message_id,provider_message_id,direction,text,message_type,payload_json
    FROM messages WHERE message_id=?1 AND workspace_id=?2 AND conversation_id=?3 AND channel_id=?4`)
    .bind(messageId, workspaceId, conversationId, channelId).first();
  if (!row) throw httpError(404, 'The message being replied to was not found in this conversation.');
  const channelMessageId = String(row.provider_message_id || '').trim();
  if (!channelMessageId) throw httpError(409, 'This message cannot be replied to until the channel confirms it.');
  if (connectorType === 'telegram' && !/^\d{1,20}$/.test(channelMessageId)) {
    throw httpError(409, 'This older Telegram message does not have a reply-compatible channel message ID.');
  }
  return replyMetadataFromRow(row);
}

function replyMetadataFromRow(row) {
  const payload = safeJsonParse(row.payload_json, {});
  const attachment = messageAttachmentView(row.message_type, payload, '');
  return {
    messageId: String(row.message_id || ''),
    channelMessageId: String(row.provider_message_id || ''),
    direction: ['inbound', 'outbound'].includes(row.direction) ? row.direction : '',
    text: String(row.text || '').slice(0, 1000),
    messageType: String(row.message_type || 'text').slice(0, 40),
    ...(attachment?.type ? { attachment: { type: attachment.type, filename: attachment.filename || '' } } : {})
  };
}

function assertFreeformReplyAllowed(connectorType, lastInboundAt) {
  const state = whatsappReplyWindowState(connectorType, lastInboundAt);
  if (!state.freeformAllowed) {
    const error = httpError(409, state.replyWindowReason);
    error.code = 'whatsapp_reply_window_closed';
    error.replyWindowExpiresAt = state.replyWindowExpiresAt;
    throw error;
  }
  return state;
}

async function assertGoogleReviewSingleReplyAllowed(env, workspaceId, conversationId, channelId) {
  const existingOutbound = await env.DB.prepare(`SELECT message_id,status FROM messages
    WHERE workspace_id=?1 AND conversation_id=?2 AND channel_id=?3
      AND direction='outbound'
      AND status IN ('submitted','sent','delivered','read')
    ORDER BY timestamp DESC,message_id DESC LIMIT 1`)
    .bind(workspaceId, conversationId, channelId).first();
  if (existingOutbound) {
    const error = httpError(409, 'Only one reply can be sent for a Google review.');
    error.code = 'google_review_reply_exists';
    throw error;
  }

  const inboundReview = await env.DB.prepare(`SELECT payload_json FROM messages
    WHERE workspace_id=?1 AND conversation_id=?2 AND channel_id=?3
      AND direction='inbound' AND message_type='review'
    ORDER BY timestamp DESC,message_id DESC LIMIT 1`)
    .bind(workspaceId, conversationId, channelId).first();
  const payload = safeJsonParse(inboundReview?.payload_json, {});
  const replyComment = String(
    payload?.googleReview?.reply?.comment
    || payload?.reviewReply?.comment
    || ''
  ).trim();
  if (replyComment) {
    const error = httpError(409, 'Only one reply can be sent for a Google review.');
    error.code = 'google_review_reply_exists';
    throw error;
  }
}

async function conversationDeliveryTarget(env, workspaceId, conversationId, selection = {}) {
  const conversation = await env.DB.prepare(`SELECT contact_id,channel_id,identity_id
    FROM conversations WHERE conversation_id=?1 AND workspace_id=?2`)
    .bind(conversationId, workspaceId).first();
  if (!conversation) throw httpError(404, 'Conversation not found.');
  if (!conversation.identity_id) {
    await reconcileLegacyConversationIdentity(env, workspaceId, conversationId);
  }

  let channelId = String(selection.channelId || '').trim();
  let identityId = String(selection.identityId || selection.contactIdentityId || '').trim();
  const replyToMessageId = String(selection.replyToMessageId || '').trim();
  if (replyToMessageId) {
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(replyToMessageId)) throw httpError(400, 'Reply message ID is invalid.');
    const original = await env.DB.prepare(`SELECT channel_id,identity_id FROM messages
      WHERE workspace_id=?1 AND conversation_id=?2 AND message_id=?3`)
      .bind(workspaceId, conversationId, replyToMessageId).first();
    if (!original) throw httpError(404, 'The message being replied to was not found in this conversation.');
    // A provider reply must use the exact account/profile route of the original
    // message.  Ignore a stale client-side route selection rather than sending
    // the reply through the wrong account.
    channelId = String(original.channel_id || '');
    identityId = String(original.identity_id || '');
  }

  if (!channelId) {
    const latestInbound = await env.DB.prepare(`SELECT channel_id,identity_id FROM messages
      WHERE workspace_id=?1 AND conversation_id=?2 AND direction='inbound'
      ORDER BY timestamp DESC,message_id DESC LIMIT 1`)
      .bind(workspaceId, conversationId).first();
    const latestMessage = latestInbound || await env.DB.prepare(`SELECT channel_id,identity_id FROM messages
      WHERE workspace_id=?1 AND conversation_id=?2
      ORDER BY timestamp DESC,message_id DESC LIMIT 1`)
      .bind(workspaceId, conversationId).first();
    channelId = String(latestMessage?.channel_id || conversation.channel_id || '');
    identityId = String(latestMessage?.identity_id || conversation.identity_id || '');
  }

  const loadRoute = () => env.DB.prepare(`SELECT c.contact_id,b.channel_id,b.identity_id,b.scoped_profile_id AS channel_profile_id,
      ch.name AS channel_name,ch.connector_type,ch.provider_type,ch.config_json,ch.secret_key,ch.enabled,
      (SELECT MAX(timestamp) FROM messages inbound WHERE inbound.workspace_id=c.workspace_id
        AND inbound.conversation_id=c.conversation_id AND inbound.direction='inbound'
        AND inbound.channel_id=b.channel_id AND inbound.identity_id=b.identity_id) AS last_inbound_at
    FROM conversations c
    JOIN contact_identities ci ON ci.workspace_id=c.workspace_id AND ci.contact_id=c.contact_id
    JOIN channel_identity_bindings b ON b.workspace_id=ci.workspace_id AND b.identity_id=ci.identity_id AND b.active=1
    JOIN channels ch ON ch.workspace_id=b.workspace_id AND ch.channel_id=b.channel_id
    WHERE c.workspace_id=?1 AND c.conversation_id=?2 AND b.channel_id=?3
      AND (?4='' OR b.identity_id=?4)
    ORDER BY CASE WHEN b.identity_id=?4 THEN 0 ELSE 1 END,b.last_inbound_at DESC,b.last_seen_at DESC
    LIMIT 1`).bind(workspaceId, conversationId, channelId, identityId).first();
  let row = await loadRoute();
  if (!row && await bindRouteOnDemand(env, workspaceId, conversation, channelId, identityId)) {
    row = await loadRoute();
  }
  if (!row || !row.channel_profile_id) throw httpError(409, 'The selected channel route is not available for this contact.');
  return {
    ...row,
    connectorType: logicalConnectorType(row),
    channel: {
      channelId: row.channel_id,
      workspaceId,
      connectorType: logicalConnectorType(row),
      config: safeJsonParse(row.config_json, {}),
      secretKey: row.secret_key
    }
  };
}

async function listConversationTemplates(env, workspaceId, conversationId,
  { channelId = '', identityId = '' } = {}) {
  const target = await conversationDeliveryTarget(env, workspaceId, conversationId, { channelId, identityId });
  if (target.connectorType !== 'whatsapp_cloud') {
    throw httpError(409, 'Templates are available only for WhatsApp conversations.');
  }
  if (!target.enabled) throw httpError(409, 'The WhatsApp channel is disabled.');
  const wabaId = String(target.channel.config?.wabaId || '').trim();
  if (!/^\d{5,40}$/.test(wabaId)) throw httpError(409, 'The WhatsApp Business Account ID is not configured.');
  const syncedAt = await whatsAppTemplateSyncedAt(env, workspaceId, wabaId);
  const saved = await listStoredWhatsAppTemplates(env, workspaceId, { wabaId, approvedOnly: true });
  if (syncedAt && saved) return templatesForWhatsAppChannel(saved, target.channel);
  if (saved === null) {
    const live = await listWhatsAppChannelTemplates(env, target.channel, { approvedOnly: true });
    return templatesForWhatsAppChannel(live, target.channel, { allowUntagged: true });
  }
  const live = await listWhatsAppChannelTemplates(env, target.channel, {
    approvedOnly: false, includeMetadata: true, forceRefresh: true
  });
  await replaceStoredWhatsAppTemplates(env, target.channel, live.items);
  const stored = await listStoredWhatsAppTemplates(env, workspaceId, { wabaId, approvedOnly: true });
  const approved = stored || live.items.filter(item => item.status === 'APPROVED');
  return templatesForWhatsAppChannel(approved, target.channel, { allowUntagged: !stored });
}

function whatsAppChannelsByWaba(channels) {
  const groups = new Map();
  for (const channel of channels) {
    const wabaId = String(channel.config?.wabaId || '').trim();
    if (!wabaId) continue;
    const list = groups.get(wabaId) || [];
    list.push(channel);
    groups.set(wabaId, list);
  }
  return groups;
}

function presentStoredWhatsAppTemplate(template, group) {
  const primary = group.find(channel => channel.channelEnabled) || group[0];
  const channels = group.map(channel => ({
    channelId: channel.channelId,
    channelName: channel.channelName,
    phoneNumberId: String(channel.config?.phoneNumberId || ''),
    phoneNumber: String(channel.config?.verifiedPhoneNumber || ''),
    channelEnabled: channel.channelEnabled,
    providerDisplayName: channel.providerDisplayName
  }));
  return {
    ...template,
    channelId: primary?.channelId || '',
    channelIds: channels.map(channel => channel.channelId),
    channelName: channels.map(channel => channel.channelName).filter(Boolean).join(', '),
    channelEnabled: channels.some(channel => channel.channelEnabled),
    providerDisplayName: primary?.providerDisplayName || '',
    channels
  };
}

async function listWorkspaceWhatsAppTemplates(env, workspaceId, { sync = false } = {}) {
  const result = await env.DB.prepare(`SELECT channel_id,name,connector_type,provider_type,enabled,config_json,secret_key,workspace_id
    FROM channels WHERE workspace_id=?1 ORDER BY name COLLATE NOCASE,channel_id`)
    .bind(workspaceId).all();
  const channels = (result.results || []).filter(row => logicalConnectorType(row) === 'whatsapp_cloud').map(row => {
    const config = safeJsonParse(row.config_json, {});
    return {
      channelId: row.channel_id,
      channelName: row.name,
      channelEnabled: Boolean(row.enabled),
      providerDisplayName: providerText(config.verifiedName || config.verifiedPhoneNumber, 160),
      connectorType: 'whatsapp_cloud',
      config,
      secretKey: row.secret_key,
      workspaceId: row.workspace_id
    };
  });
  const items = [];
  const errors = [];
  const truncatedChannels = [];
  const unsaved = [];
  const wabaGroups = [...whatsAppChannelsByWaba(channels).values()];
  if (sync) {
    const channelResults = await Promise.all(wabaGroups.map(async group => {
      let lastError = null;
      for (const channel of group) {
        try {
          const templateResult = await listWhatsAppChannelTemplates(env, channel, {
            approvedOnly: false, includeMetadata: true, forceRefresh: true
          });
          const stored = await replaceStoredWhatsAppTemplates(env, channel, templateResult.items);
          return { channel, templateResult, stored };
        } catch (error) {
          lastError = error;
        }
      }
      return { channel: group[0], error: lastError };
    }));
    for (const result of channelResults) {
      const { channel } = result;
      if (result.error) {
        errors.push({
          channelId: channel.channelId,
          channelName: channel.channelName,
          channelEnabled: channel.channelEnabled,
          error: cleanError(result.error)
        });
        continue;
      }
      if (result.templateResult.truncated) {
        truncatedChannels.push({
          channelId: channel.channelId,
          channelName: channel.channelName,
          channelEnabled: channel.channelEnabled,
          limit: result.templateResult.limit
        });
      }
      if (!result.stored) {
        for (const template of result.templateResult.items) {
          unsaved.push({
            ...template,
            channelId: channel.channelId,
            channelName: channel.channelName,
            channelEnabled: channel.channelEnabled,
            providerDisplayName: channel.providerDisplayName
          });
        }
      }
    }
  }
  const saved = await listStoredWhatsAppTemplates(env, workspaceId);
  if (saved) {
    const byWaba = whatsAppChannelsByWaba(channels);
    for (const template of saved) {
      const group = byWaba.get(template.wabaId);
      if (!group?.length) continue;
      const shared = presentStoredWhatsAppTemplate(template, group);
      for (const channel of group) {
        items.push({
          ...shared,
          channelId: channel.channelId,
          channelName: channel.channelName,
          channelEnabled: channel.channelEnabled,
          providerDisplayName: channel.providerDisplayName
        });
      }
    }
  } else if (unsaved.length) {
    items.push(...unsaved);
  } else {
    const channelResults = await Promise.all(channels.map(async channel => {
      try {
        return { channel, templateResult: await listWhatsAppChannelTemplates(env, channel, {
          approvedOnly: false, includeMetadata: true, forceRefresh: false
        }) };
      } catch (error) {
        return { channel, error };
      }
    }));
    for (const result of channelResults) {
      if (result.error) {
        errors.push({
          channelId: result.channel.channelId,
          channelName: result.channel.channelName,
          channelEnabled: result.channel.channelEnabled,
          error: cleanError(result.error)
        });
        continue;
      }
      for (const template of result.templateResult.items) {
        items.push({
          ...template,
          channelId: result.channel.channelId,
          channelName: result.channel.channelName,
          channelEnabled: result.channel.channelEnabled,
          providerDisplayName: result.channel.providerDisplayName
        });
      }
    }
  }
  items.sort((left, right) => left.name.localeCompare(right.name) ||
    left.language.code.localeCompare(right.language.code) ||
    left.channelName.localeCompare(right.channelName));
  const uniqueOptions = values => [...new Set(values.filter(Boolean))].sort((left, right) => left.localeCompare(right));
  return {
    items,
    errors,
    truncatedChannels,
    filterOptions: {
      channels: channels.map(channel => ({
        value: channel.channelId,
        label: channel.channelName,
        channelEnabled: channel.channelEnabled,
        providerDisplayName: channel.providerDisplayName
      })),
      categories: uniqueOptions(items.map(item => item.category)),
      statuses: uniqueOptions(items.map(item => item.status)),
      languages: uniqueOptions(items.map(item => item.language.code))
    }
  };
}

async function listWhatsAppChannelTemplates(env, channel, {
  approvedOnly = true,
  includeMetadata = false,
  forceRefresh = false
} = {}) {
  const templateLabel = approvedOnly ? 'approved WhatsApp templates' : 'WhatsApp templates';
  const wabaId = String(channel.config?.wabaId || '').trim();
  if (!/^\d{5,40}$/.test(wabaId)) throw httpError(409, 'The WhatsApp Business Account ID is not configured.');
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.accessToken) throw httpError(409, 'The WhatsApp access token is not configured.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const cacheRequest = whatsAppTemplateCacheRequest(channel, wabaId, version, approvedOnly, includeMetadata);
  if (!forceRefresh) {
    const cached = await readWhatsAppTemplateCache(cacheRequest, includeMetadata);
    if (cached.hit) return cached.value;
  }
  const items = [];
  const seen = new Set();
  const maximumPages = approvedOnly ? 3 : 10;
  const maximumItems = maximumPages * 100;
  let after = '';
  let moreAvailable = false;
  for (let page = 0; page < maximumPages && items.length < maximumItems; page++) {
    const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(wabaId)}/message_templates`);
    endpoint.searchParams.set('fields', 'id,name,language,status,category,components');
    if (approvedOnly) endpoint.searchParams.set('status', 'APPROVED');
    endpoint.searchParams.set('limit', '100');
    if (after) endpoint.searchParams.set('after', after);
    let response;
    try {
      response = await fetch(endpoint, { headers: { Authorization: `Bearer ${credentials.accessToken}` } });
    } catch {
      throw httpError(502, `Meta could not load ${templateLabel}.`);
    }
    const data = safeJsonParse(await response.text(), {});
    if (!response.ok) {
      const detail = redactProviderSecret(providerError(data, response.status), credentials.accessToken);
      throw httpError(422, `Meta could not load ${templateLabel}: ${detail}`);
    }
    if (!Array.isArray(data.data)) {
      throw httpError(502, 'Meta returned an invalid WhatsApp template response.');
    }
    let discardedCurrentPage = false;
    for (const value of data.data) {
      if (items.length >= maximumItems) {
        discardedCurrentPage = true;
        break;
      }
      const template = sanitizeWhatsAppTemplateDefinition(value);
      if (!template || (approvedOnly && template.status !== 'APPROVED')) continue;
      const key = `${template.name}\n${template.language.code}`;
      if (seen.has(key)) continue;
      seen.add(key);
      items.push(template);
    }
    const next = typeof data.paging?.cursors?.after === 'string'
      ? data.paging.cursors.after.trim().slice(0, 1024)
      : '';
    const hasNext = (typeof data.paging?.next === 'string' && Boolean(data.paging.next.trim())) || data.data.length === 100;
    moreAvailable = discardedCurrentPage || (hasNext && Boolean(next) && next !== after);
    if (!moreAvailable) break;
    after = next;
  }
  items.sort((left, right) => left.name.localeCompare(right.name) ||
    left.language.code.localeCompare(right.language.code));
  const result = includeMetadata ? { items, truncated: moreAvailable, limit: maximumItems } : items;
  await writeWhatsAppTemplateCache(cacheRequest, result);
  return result;
}

export function whatsAppTemplateCacheRequest(channel, wabaId, version, approvedOnly, includeMetadata) {
  const workspaceId = String(channel?.workspaceId || '').slice(0, 100);
  const channelId = String(channel?.channelId || '').slice(0, 100);
  const url = new URL('/whatsapp/templates', WHATSAPP_TEMPLATE_CACHE_ORIGIN);
  url.searchParams.set('workspace', workspaceId);
  url.searchParams.set('channel', channelId);
  url.searchParams.set('waba', String(wabaId || '').slice(0, 40));
  url.searchParams.set('version', String(version || '').slice(0, 20));
  url.searchParams.set('approved', approvedOnly ? '1' : '0');
  url.searchParams.set('metadata', includeMetadata ? '1' : '0');
  return new Request(url.toString(), { method: 'GET' });
}

function defaultTemplateCache() {
  const cache = globalThis.caches?.default;
  return cache && typeof cache.match === 'function' && typeof cache.put === 'function' ? cache : null;
}

async function readWhatsAppTemplateCache(request, includeMetadata) {
  const cache = defaultTemplateCache();
  if (!cache) return { hit: false, value: null };
  try {
    const response = await cache.match(request);
    if (!response?.ok) return { hit: false, value: null };
    const payload = safeJsonParse(await response.text(), null);
    const value = payload?.value;
    const valid = includeMetadata
      ? isPlainObject(value) && Array.isArray(value.items) && typeof value.truncated === 'boolean'
      : Array.isArray(value);
    return valid ? { hit: true, value } : { hit: false, value: null };
  } catch {
    return { hit: false, value: null };
  }
}

async function writeWhatsAppTemplateCache(request, value) {
  const cache = defaultTemplateCache();
  if (!cache) return;
  try {
    await cache.put(request, new Response(JSON.stringify({ value }), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': `public, max-age=${WHATSAPP_TEMPLATE_CACHE_SECONDS}`
      }
    }));
  } catch {
    // Cache availability must never prevent the live Meta response from returning.
  }
}

async function listWhatsAppTemplatesByName(env, channel, name) {
  const wabaId = String(channel.config?.wabaId || '').trim();
  if (!/^\d{5,40}$/.test(wabaId)) throw httpError(409, 'The WhatsApp Business Account ID is not configured.');
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.accessToken) throw httpError(409, 'The WhatsApp access token is not configured.');
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(metaApiVersion(channel.config?.apiVersion))}/${encodeURIComponent(wabaId)}/message_templates`);
  endpoint.searchParams.set('fields', 'id,name,language,status,category,components');
  endpoint.searchParams.set('name', name);
  endpoint.searchParams.set('limit', '100');
  let response;
  try {
    response = await fetch(endpoint, { headers: { Authorization: `Bearer ${credentials.accessToken}` } });
  } catch {
    throw httpError(502, 'Meta could not load the WhatsApp template.');
  }
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const detail = redactProviderSecret(providerError(data, response.status), credentials.accessToken);
    throw httpError(422, `Meta could not load the WhatsApp template: ${detail}`);
  }
  if (!Array.isArray(data.data)) throw httpError(502, 'Meta returned an invalid WhatsApp template response.');
  const items = [];
  const seen = new Set();
  for (const value of data.data) {
    const template = sanitizeWhatsAppTemplateDefinition(value);
    if (!template || template.name !== name) continue;
    const key = `${template.name}\n${template.language.code}\n${template.status}`;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(template);
  }
  items.sort((left, right) => left.language.code.localeCompare(right.language.code) ||
    left.status.localeCompare(right.status));
  return items;
}

async function findWhatsAppChannelTemplate(env, channel, name, languageCode) {
  const saved = await findStoredWhatsAppTemplate(env, channel, name, languageCode);
  if (saved?.status === 'APPROVED') return saved;
  const items = await listWhatsAppTemplatesByName(env, channel, name);
  const match = items.find(template => template.status === 'APPROVED' && template.language.code === languageCode) || null;
  if (match) await upsertStoredWhatsAppTemplate(env, channel, match);
  return match;
}

const WHATSAPP_TEMPLATE_CREATE_CATEGORIES = new Set(['MARKETING', 'UTILITY']);
const WHATSAPP_TEMPLATE_CREATE_BUTTON_TYPES = new Set(['QUICK_REPLY', 'URL', 'PHONE_NUMBER']);
const WHATSAPP_TEMPLATE_CREATE_MEDIA_HEADER_FORMATS = new Set(['IMAGE', 'VIDEO', 'DOCUMENT']);
const WHATSAPP_TEMPLATE_SAMPLE_MEDIA_LIMITS = Object.freeze({
  IMAGE: { maxBytes: WHATSAPP_IMAGE_MAX_BYTES, mimeTypes: new Set(['image/jpeg', 'image/jpg', 'image/png']) },
  VIDEO: { maxBytes: MAX_ATTACHMENT_BYTES, mimeTypes: new Set(['video/mp4']) },
  DOCUMENT: { maxBytes: MAX_ATTACHMENT_BYTES, mimeTypes: new Set(['application/pdf']) }
});

function parseWhatsAppTemplateWriteRequest(payload, { requireTemplateId = false, allowMissingMediaSample = false } = {}) {
  if (!isPlainObject(payload)) throw httpError(400, 'Request body must be a JSON object.');
  rejectUnknownKeys(payload, new Set([
    'channelId', 'templateId', 'name', 'language', 'category', 'parameterFormat',
    'header', 'body', 'footer', 'buttons'
  ]), 'request');
  const channelId = cleanId(payload.channelId, 'Channel ID');
  const templateId = requireTemplateId
    ? providerIdentifier(payload.templateId ?? payload.id, 128)
    : providerIdentifier(payload.templateId ?? payload.id, 128) || '';
  if (requireTemplateId && !templateId) throw httpError(400, 'Template ID is required.');
  const name = cleanRequired(payload.name, 'Template name', 512).toLowerCase();
  if (!/^[a-z0-9_]+$/.test(name)) {
    throw httpError(400, 'Template name may only use lowercase letters, numbers, and underscores.');
  }
  const language = cleanRequired(payload.language, 'Language', 35);
  if (!/^[A-Za-z]{2,3}(?:_[A-Za-z0-9]{2,8})?$/.test(language)) {
    throw httpError(400, 'Enter a valid WhatsApp language code such as en_US.');
  }
  const category = String(payload.category || '').trim().toUpperCase();
  if (!WHATSAPP_TEMPLATE_CREATE_CATEGORIES.has(category)) {
    throw httpError(400, 'Category must be MARKETING or UTILITY.');
  }
  const parameterFormat = String(payload.parameterFormat || 'positional').trim().toLowerCase();
  if (!['positional', 'named'].includes(parameterFormat)) {
    throw httpError(400, 'Parameter format must be positional or named.');
  }
  if (!isPlainObject(payload.body)) throw httpError(400, 'Body must be an object.');
  rejectUnknownKeys(payload.body, new Set(['text', 'examples']), 'body');
  const bodyText = cleanWorkspaceMultiline(payload.body.text, 'Body text', 1024);
  if (!bodyText) throw httpError(400, 'Body text is required.');
  const bodyKeys = templatePlaceholders(bodyText);
  assertTemplatePlaceholderFormat(bodyKeys, parameterFormat, 'Body');
  const bodyExamples = normalizeTemplateCreateExamples(payload.body.examples, bodyKeys, 'Body');

  let header = null;
  if (payload.header !== undefined && payload.header !== null) {
    if (!isPlainObject(payload.header)) throw httpError(400, 'Header must be an object.');
    rejectUnknownKeys(payload.header, new Set([
      'format', 'text', 'example', 'examples', 'headerHandle', 'header_handle'
    ]), 'header');
    const format = String(payload.header.format || 'NONE').trim().toUpperCase();
    if (!['NONE', 'TEXT', ...WHATSAPP_TEMPLATE_CREATE_MEDIA_HEADER_FORMATS].includes(format)) {
      throw httpError(400, 'Header format must be NONE, TEXT, IMAGE, VIDEO, or DOCUMENT.');
    }
    if (format === 'TEXT') {
      const text = cleanRequired(payload.header.text, 'Header text', 60);
      if (/[\u0000-\u001f\u007f]/.test(text)) throw httpError(400, 'Header text contains invalid characters.');
      const headerKeys = templatePlaceholders(text);
      if (headerKeys.length > 1) throw httpError(400, 'A text header may include at most one variable.');
      assertTemplatePlaceholderFormat(headerKeys, parameterFormat, 'Header');
      const examples = normalizeTemplateCreateExamples(
        payload.header.example === undefined ? payload.header.examples : payload.header.example,
        headerKeys, 'Header');
      header = { format: 'TEXT', text, examples, keys: headerKeys };
    } else if (WHATSAPP_TEMPLATE_CREATE_MEDIA_HEADER_FORMATS.has(format)) {
      const rawHandle = payload.header.headerHandle ?? payload.header.header_handle
        ?? (isPlainObject(payload.header.example) ? payload.header.example.header_handle : null)
        ?? (isPlainObject(payload.header.examples) ? payload.header.examples.header_handle : null);
      if (rawHandle === undefined || rawHandle === null || String(rawHandle).trim() === '') {
        if (!allowMissingMediaSample) {
          cleanWhatsAppTemplateHeaderHandle(rawHandle, 'Header sample media handle');
        }
        header = { format };
      } else {
        header = {
          format,
          headerHandle: cleanWhatsAppTemplateHeaderHandle(rawHandle, 'Header sample media handle')
        };
      }
    }
  }

  let footerText = '';
  if (payload.footer !== undefined && payload.footer !== null) {
    if (!isPlainObject(payload.footer)) throw httpError(400, 'Footer must be an object.');
    rejectUnknownKeys(payload.footer, new Set(['text']), 'footer');
    footerText = payload.footer.text === undefined || payload.footer.text === ''
      ? ''
      : cleanOptionalText(payload.footer.text, 'Footer text', 60);
    if (footerText && templatePlaceholders(footerText).length) {
      throw httpError(400, 'Footer text cannot include variables.');
    }
  }

  const buttons = [];
  if (payload.buttons !== undefined && payload.buttons !== null) {
    if (!Array.isArray(payload.buttons) || payload.buttons.length > 10) {
      throw httpError(400, 'Buttons must be an array with no more than 10 items.');
    }
    let quickReplyCount = 0;
    let urlCount = 0;
    let phoneCount = 0;
    for (let index = 0; index < payload.buttons.length; index++) {
      const entry = payload.buttons[index];
      if (!isPlainObject(entry)) throw httpError(400, `buttons[${index}] must be an object.`);
      rejectUnknownKeys(entry, new Set(['type', 'text', 'url', 'phoneNumber', 'phone_number', 'example']), `buttons[${index}]`);
      const type = String(entry.type || '').trim().toUpperCase();
      if (!WHATSAPP_TEMPLATE_CREATE_BUTTON_TYPES.has(type)) {
        throw httpError(400, `buttons[${index}].type must be QUICK_REPLY, URL, or PHONE_NUMBER.`);
      }
      const text = cleanRequired(entry.text, `buttons[${index}].text`, 25);
      const button = { type, text };
      if (type === 'QUICK_REPLY') {
        quickReplyCount += 1;
        if (quickReplyCount > 10) throw httpError(400, 'A template may include no more than 10 quick-reply buttons.');
      }
      if (type === 'URL') {
        urlCount += 1;
        if (urlCount > 2) throw httpError(400, 'A template may include no more than 2 URL buttons.');
        const url = normalizeWhatsAppTemplateButtonUrl(cleanRequired(entry.url, `buttons[${index}].url`, 2000));
        if (!/^https:\/\//i.test(url)) throw httpError(400, `buttons[${index}].url must start with https://.`);
        const urlKeys = templatePlaceholders(url);
        if (urlKeys.length > 1) throw httpError(400, `buttons[${index}].url may include at most one variable.`);
        if (urlKeys.length && !/\{\{\s*1\s*\}\}$/.test(url)) {
          throw httpError(400, `buttons[${index}].url must end with {{1}}. Meta does not support named variables on Visit website buttons.`);
        }
        // URL buttons are always positional {{1}}, even when the template body/header uses named params.
        assertTemplatePlaceholderFormat(urlKeys, 'positional', `buttons[${index}].url`);
        button.url = url;
        if (urlKeys.length) {
          const example = cleanRequired(
            Array.isArray(entry.example) ? entry.example[0] : entry.example,
            `buttons[${index}].example`, 2000);
          button.example = [example];
        }
      }
      if (type === 'PHONE_NUMBER') {
        phoneCount += 1;
        if (phoneCount > 1) throw httpError(400, 'A template may include only one phone-number button.');
        const phoneNumber = cleanRequired(entry.phoneNumber ?? entry.phone_number, `buttons[${index}].phoneNumber`, 20);
        if (!/^\+?[1-9]\d{6,14}$/.test(phoneNumber.replace(/[\s()-]/g, ''))) {
          throw httpError(400, `buttons[${index}].phoneNumber must be a valid phone number with country code.`);
        }
        button.phone_number = phoneNumber.replace(/[\s()-]/g, '');
      }
      buttons.push(button);
    }
    // Meta requires call-to-action buttons (URL / phone) before quick replies.
    let seenQuickReply = false;
    for (const button of buttons) {
      if (button.type === 'QUICK_REPLY') {
        seenQuickReply = true;
        continue;
      }
      if (seenQuickReply && (button.type === 'URL' || button.type === 'PHONE_NUMBER')) {
        throw httpError(400, 'Put Visit website and Call phone buttons before Quick reply buttons. Meta rejects the reverse order.');
      }
    }
  }

  return {
    channelId,
    templateId,
    name,
    language,
    category,
    parameterFormat,
    header,
    body: { text: bodyText, examples: bodyExamples, keys: bodyKeys },
    footerText,
    buttons
  };
}

export function validateWhatsAppTemplateCreateRequest(payload) {
  return parseWhatsAppTemplateWriteRequest(payload, {
    requireTemplateId: false,
    allowMissingMediaSample: false
  });
}

export function validateWhatsAppTemplateUpdateRequest(payload) {
  return parseWhatsAppTemplateWriteRequest(payload, {
    requireTemplateId: true,
    allowMissingMediaSample: true
  });
}

export function validateWhatsAppTemplateDeleteRequest(payload) {
  if (!isPlainObject(payload)) throw httpError(400, 'Request body must be a JSON object.');
  rejectUnknownKeys(payload, new Set(['channelId', 'templateId', 'name', 'language']), 'request');
  const channelId = cleanId(payload.channelId, 'Channel ID');
  const name = cleanRequired(payload.name, 'Template name', 512).toLowerCase();
  if (!/^[a-z0-9_]+$/.test(name)) {
    throw httpError(400, 'Template name may only use lowercase letters, numbers, and underscores.');
  }
  const templateId = providerIdentifier(payload.templateId, 128);
  if (!templateId) throw httpError(400, 'Template ID is required.');
  const language = payload.language === undefined || payload.language === null || payload.language === ''
    ? ''
    : cleanRequired(payload.language, 'Language', 35);
  if (language && !/^[A-Za-z]{2,3}(?:_[A-Za-z0-9]{2,8})?$/.test(language)) {
    throw httpError(400, 'Enter a valid WhatsApp language code such as en_US.');
  }
  return { channelId, templateId, name, language };
}

function assertTemplatePlaceholderFormat(keys, parameterFormat, label) {
  if (!keys.length) return;
  const named = keys.filter(key => !/^\d+$/.test(key));
  const positional = keys.filter(key => /^\d+$/.test(key));
  if (named.length && positional.length) {
    throw httpError(400, `${label} cannot mix numbered and named variables.`);
  }
  if (parameterFormat === 'positional') {
    if (named.length) throw httpError(400, `${label} must use numbered variables such as {{1}} when parameter format is positional.`);
    for (let index = 0; index < positional.length; index++) {
      if (Number(positional[index]) !== index + 1) {
        throw httpError(400, `${label} numbered variables must be consecutive starting at {{1}}.`);
      }
    }
  } else if (positional.length) {
    throw httpError(400, `${label} must use named variables when parameter format is named.`);
  }
}

function normalizeTemplateCreateExamples(value, keys, label) {
  if (!keys.length) return [];
  if (Array.isArray(value)) {
    if (value.length < keys.length) throw httpError(400, `${label} needs an example for every variable.`);
    return keys.map((key, index) => cleanRequired(value[index], `${label} example for {{${key}}}`, 1024));
  }
  if (isPlainObject(value)) {
    return keys.map(key => cleanRequired(value[key], `${label} example for {{${key}}}`, 1024));
  }
  if (keys.length === 1 && (typeof value === 'string' || typeof value === 'number')) {
    return [cleanRequired(value, `${label} example for {{${keys[0]}}}`, 1024)];
  }
  throw httpError(400, `${label} needs example values for every variable.`);
}

function cleanWhatsAppTemplateHeaderHandle(value, label) {
  const handle = Array.isArray(value) ? value[0] : value;
  const cleaned = cleanRequired(handle, label, 4096);
  if (!/^[A-Za-z0-9:_.=+/-]{8,4096}$/.test(cleaned)) {
    throw httpError(400, `${label} is invalid. Upload a sample media file first.`);
  }
  return cleaned;
}

export function buildMetaWhatsAppTemplateComponents(input) {
  const components = [];
  if (input.header?.format === 'TEXT') {
    const component = { type: 'HEADER', format: 'TEXT', text: input.header.text };
    const headerKeys = Array.isArray(input.header.keys) ? input.header.keys : [];
    if (headerKeys.length && input.header.examples?.length) {
      component.example = input.parameterFormat === 'named'
        ? {
          header_text_named_params: headerKeys.map((key, index) => ({
            param_name: key,
            example: input.header.examples[index]
          }))
        }
        : { header_text: input.header.examples };
    }
    components.push(component);
  } else if (WHATSAPP_TEMPLATE_CREATE_MEDIA_HEADER_FORMATS.has(input.header?.format)) {
    const component = { type: 'HEADER', format: input.header.format };
    if (input.header.headerHandle) component.example = { header_handle: [input.header.headerHandle] };
    components.push(component);
  }
  const body = { type: 'BODY', text: input.body.text };
  if (input.body.keys.length) {
    body.example = input.parameterFormat === 'named'
      ? {
        body_text_named_params: input.body.keys.map((key, index) => ({
          param_name: key,
          example: input.body.examples[index]
        }))
      }
      : { body_text: [input.body.examples] };
  }
  components.push(body);
  if (input.footerText) components.push({ type: 'FOOTER', text: input.footerText });
  if (input.buttons.length) {
    components.push({
      type: 'BUTTONS',
      buttons: input.buttons.map(button => {
        const item = { type: button.type, text: button.text };
        if (button.url) item.url = button.url;
        if (button.phone_number) item.phone_number = button.phone_number;
        if (button.example) item.example = button.example;
        return item;
      })
    });
  }
  return components;
}

function whatsappTemplateCreateHasPlaceholders(input) {
  if (input?.body?.keys?.length) return true;
  if (Array.isArray(input?.header?.examples) && input.header.examples.length) return true;
  return (input?.buttons || []).some((button) => Array.isArray(button.example) && button.example.length);
}

export function buildMetaWhatsAppTemplateCreatePayload(input) {
  const payload = {
    name: input.name,
    language: input.language,
    category: input.category,
    components: buildMetaWhatsAppTemplateComponents(input)
  };
  // Meta defaults to positional. Only send parameter_format when the template
  // actually uses placeholders (or the caller explicitly chose named).
  if (input.parameterFormat === 'named' || whatsappTemplateCreateHasPlaceholders(input)) {
    payload.parameter_format = input.parameterFormat;
  }
  return payload;
}

export function buildMetaWhatsAppTemplateUpdatePayload(input, { includeCategory = true } = {}) {
  const payload = {
    components: buildMetaWhatsAppTemplateComponents(input)
  };
  if (includeCategory && input.category) payload.category = input.category;
  return payload;
}

async function bustWhatsAppTemplateCache(channel) {
  const wabaId = String(channel.config?.wabaId || '').trim();
  if (!wabaId) return;
  const version = metaApiVersion(channel.config?.apiVersion);
  for (const approvedOnly of [true, false]) {
    for (const includeMetadata of [true, false]) {
      const request = whatsAppTemplateCacheRequest(channel, wabaId, version, approvedOnly, includeMetadata);
      const cache = defaultTemplateCache();
      if (!cache) continue;
      try {
        await cache.put(request, new Response(JSON.stringify({ value: null }), {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'max-age=0'
          }
        }));
      } catch {
        // Cache busting is best-effort.
      }
    }
  }
}

async function resolveMetaAppIdForWhatsAppToken(credentials, apiVersion) {
  const version = metaApiVersion(apiVersion);
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/debug_token`);
  endpoint.searchParams.set('input_token', credentials.accessToken);
  endpoint.searchParams.set('access_token', credentials.accessToken);
  let response;
  try {
    response = await fetch(endpoint);
  } catch {
    throw httpError(502, 'Meta could not validate the WhatsApp access token for media uploads.');
  }
  const data = safeJsonParse(await response.text(), {});
  const appId = String(data?.data?.app_id || '').trim();
  if (!/^\d{5,40}$/.test(appId)) {
    throw httpError(409, 'Could not resolve the Meta App ID for media header uploads. Confirm the WhatsApp access token belongs to your Meta app.');
  }
  return appId;
}

export function encodeMetaUploadSessionToken(token) {
  // Meta Postman examples keep base64 padding (=) and + literal in the path.
  // encodeURIComponent() turns = into %3D and can make step-2 upload return HTTP 400.
  // Still percent-encode characters that would split the path (/, ?, #, %, whitespace).
  return String(token || '').replace(/[^A-Za-z0-9._~!$&'()*+,;=:@-]/g, (ch) => encodeURIComponent(ch));
}

export function metaResumableUploadSessionParts(sessionId) {
  let id = String(sessionId || '').trim();
  if (!id) throw httpError(502, 'Meta did not return an upload session id.');
  // Some Graph responses already escape the upload: prefix as upload%3A.
  if (/^upload%3a/i.test(id)) {
    try { id = decodeURIComponent(id); } catch { /* keep original */ }
  }
  // Graph returns ids like upload:<token>?sig=<signature>. The upload: prefix must stay
  // literal in the path; ?sig= is a query parameter, not part of the path segment.
  const raw = /^upload:/i.test(id) ? id.slice(id.indexOf(':') + 1) : id;
  const queryIndex = raw.indexOf('?');
  const token = (queryIndex >= 0 ? raw.slice(0, queryIndex) : raw).trim();
  const query = queryIndex >= 0 ? raw.slice(queryIndex + 1) : '';
  if (!token || /[\s\u0000-\u001f\u007f#]/.test(token)) {
    const preview = token.replace(/[\s\u0000-\u001f\u007f]+/g, '').slice(0, 16);
    throw httpError(502, preview
      ? `Meta returned an invalid upload session id (${preview}…).`
      : 'Meta returned an invalid upload session id.');
  }
  return { token, query };
}

export function metaResumableUploadSessionPath(sessionId) {
  const { token, query } = metaResumableUploadSessionParts(sessionId);
  const encoded = encodeMetaUploadSessionToken(token);
  return query ? `upload:${encoded}?${query}` : `upload:${encoded}`;
}

export function metaResumableUploadSessionUrl(apiVersion, sessionId) {
  const version = metaApiVersion(apiVersion);
  const { token, query } = metaResumableUploadSessionParts(sessionId);
  // Build as a string so we do not re-encode Meta's ?sig= through URLSearchParams.
  const base = `https://graph.facebook.com/${version}/upload:${encodeMetaUploadSessionToken(token)}`;
  return query ? `${base}?${query}` : base;
}

export function metaResumableUploadSessionIdFromResponse(payload) {
  if (!isPlainObject(payload)) return '';
  const candidates = [
    payload.id,
    payload.upload_session_id,
    payload.session_id,
    isPlainObject(payload.data) ? payload.data.id : '',
    isPlainObject(payload.data) ? payload.data.upload_session_id : ''
  ];
  for (const candidate of candidates) {
    const value = String(candidate || '').trim();
    if (value) return value;
  }
  return '';
}

export function metaTemplateSampleFileName(filename, mimeType) {
  const type = String(mimeType || '').toLowerCase().split(';', 1)[0].trim();
  const extension = type === 'application/pdf' ? 'pdf'
    : type === 'video/mp4' ? 'mp4'
      : type === 'image/png' ? 'png'
        : 'jpg';
  const base = String(filename || 'sample')
    .replace(/\.[A-Za-z0-9]{1,8}$/, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'sample';
  return `${base}.${extension}`;
}

async function uploadMetaResumableTemplateSample(credentials, apiVersion, appId, file, mimeType, filename) {
  const version = metaApiVersion(apiVersion);
  let bytes;
  try {
    bytes = file instanceof ArrayBuffer ? file : await file.arrayBuffer();
  } catch (error) {
    throw httpError(400, `Could not read the sample media file: ${cleanError(error) || 'invalid upload data.'}`);
  }
  const size = Number(bytes?.byteLength || file?.size || 0);
  if (!Number.isFinite(size) || size <= 0) throw httpError(400, 'The sample media file is empty.');
  const safeName = metaTemplateSampleFileName(filename, mimeType);
  const sessionEndpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(appId)}/uploads`);
  sessionEndpoint.searchParams.set('file_name', safeName);
  sessionEndpoint.searchParams.set('file_length', String(size));
  sessionEndpoint.searchParams.set('file_type', mimeType);
  sessionEndpoint.searchParams.set('access_token', credentials.accessToken);
  const sessionSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(45000)
    : undefined;
  let sessionResponse;
  try {
    sessionResponse = await fetch(sessionEndpoint, {
      method: 'POST',
      headers: { Authorization: `OAuth ${credentials.accessToken}` },
      signal: sessionSignal
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw httpError(504, 'Meta timed out while starting the template media upload. Try again in a moment.');
    }
    throw httpError(502, 'Meta could not start the template media upload session.');
  }
  const sessionData = safeJsonParse(await sessionResponse.text(), {});
  const sessionId = metaResumableUploadSessionIdFromResponse(sessionData);
  if (!sessionResponse.ok || !sessionId) {
    const detail = redactProviderSecret(providerError(sessionData, sessionResponse.status), credentials.accessToken);
    throw httpError(422, `Meta could not start the template media upload: ${detail}`);
  }
  let uploadUrl;
  try {
    uploadUrl = metaResumableUploadSessionUrl(version, sessionId);
  } catch (error) {
    if (Number(error?.status) === 502) {
      // Avoid providerError() on HTTP 200 success bodies — it falls back to "HTTP 200".
      throw httpError(502, error.message || 'Meta returned an invalid upload session id.');
    }
    throw error;
  }
  const uploadSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(90000)
    : undefined;
  let uploadResponse;
  let uploadText = '';
  try {
    // Meta's resumable upload step expects raw bytes (--data-binary), not a typed
    // Blob/Content-Type. Sending application/pdf here has produced HTTP 400 with an empty body.
    uploadResponse = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `OAuth ${credentials.accessToken}`,
        file_offset: '0'
      },
      body: bytes,
      signal: uploadSignal
    });
    uploadText = await uploadResponse.text();
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw httpError(504, 'Meta timed out while storing the template sample media. Try a smaller sample file, then submit again.');
    }
    throw httpError(502, 'Meta could not accept the template sample media upload.');
  }
  const uploadData = safeJsonParse(uploadText, {});
  const headerHandle = String(uploadData?.h || '').trim();
  if (!uploadResponse.ok || !headerHandle) {
    let detail = redactProviderSecret(providerError(uploadData, uploadResponse.status), credentials.accessToken);
    if (!detail || /^HTTP \d+$/i.test(detail)) {
      const snippet = String(uploadText || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 160);
      detail = snippet
        ? `HTTP ${uploadResponse.status} — ${snippet}`
        : `HTTP ${uploadResponse.status}`;
      detail = redactProviderSecret(detail, credentials.accessToken);
    }
    throw httpError(422, `Meta could not store the template sample media: ${detail}`);
  }
  return headerHandle;
}

function validateWhatsAppTemplateSampleMediaFile(file, format) {
  const limits = WHATSAPP_TEMPLATE_SAMPLE_MEDIA_LIMITS[format];
  if (!limits) throw httpError(400, 'Sample media format must be IMAGE, VIDEO, or DOCUMENT.');
  if (!file || typeof file !== 'object' || typeof file.arrayBuffer !== 'function') {
    throw httpError(400, 'A sample media file is required.');
  }
  const mimeType = String(file.type || '').toLowerCase().split(';', 1)[0].trim();
  if (!limits.mimeTypes.has(mimeType)) {
    throw httpError(415, format === 'IMAGE'
      ? 'Image headers require a JPEG or PNG sample.'
      : format === 'VIDEO'
        ? 'Video headers require an MP4 sample.'
        : 'Document headers require a PDF sample.');
  }
  const size = Number(file.size || 0);
  if (!Number.isFinite(size) || size <= 0) throw httpError(400, 'The sample media file is empty.');
  if (size > limits.maxBytes) {
    throw httpError(413, `Sample ${format.toLowerCase()} media may not exceed ${Math.round(limits.maxBytes / (1024 * 1024))} MB.`);
  }
  const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  const rawName = String(file.name || `sample.${normalizedMime.split('/')[1] || 'bin'}`)
    .replace(/[\u0000-\u001f\u007f\\/]+/g, ' ').trim();
  const filename = metaTemplateSampleFileName(rawName || 'sample', normalizedMime);
  return { mimeType: normalizedMime, size, filename };
}

async function uploadWorkspaceWhatsAppTemplateSampleMedia(env, workspaceId, request, principal) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('multipart/form-data;')) {
    throw httpError(415, 'Content-Type must be multipart/form-data.');
  }
  const declaredLength = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_ATTACHMENT_BYTES + 1024 * 1024) {
    throw httpError(413, 'Template sample media request is too large.');
  }
  let form;
  try { form = await request.formData(); } catch { throw httpError(400, 'Multipart template sample media is invalid.'); }
  const channelId = cleanId(form.get('channelId'), 'Channel ID');
  assertPrincipalChannelAccess(principal, channelId);
  const format = String(form.get('format') || '').trim().toUpperCase();
  if (!WHATSAPP_TEMPLATE_CREATE_MEDIA_HEADER_FORMATS.has(format)) {
    throw httpError(400, 'Sample media format must be IMAGE, VIDEO, or DOCUMENT.');
  }
  const channel = await getChannel(env, channelId, 'whatsapp_cloud', workspaceId);
  if (!channel) throw httpError(404, 'WhatsApp channel not found or is disabled.');
  await assertChannelReadyForConversation(env, workspaceId, channel);
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.accessToken) throw httpError(409, 'The WhatsApp access token is not configured.');
  const file = form.get('file');
  const attachment = validateWhatsAppTemplateSampleMediaFile(file, format);
  const appId = await resolveMetaAppIdForWhatsAppToken(credentials, channel.config?.apiVersion);
  const headerHandle = await uploadMetaResumableTemplateSample(
    credentials, channel.config?.apiVersion, appId, file, attachment.mimeType, attachment.filename);
  return {
    ok: true,
    channelId,
    format,
    headerHandle,
    filename: attachment.filename,
    mimeType: attachment.mimeType,
    size: attachment.size
  };
}

async function createWorkspaceWhatsAppTemplate(env, workspaceId, payload, principal) {
  const input = validateWhatsAppTemplateCreateRequest(payload);
  assertPrincipalChannelAccess(principal, input.channelId);
  const channel = await getChannel(env, input.channelId, 'whatsapp_cloud', workspaceId);
  if (!channel) throw httpError(404, 'WhatsApp channel not found or is disabled.');
  await assertChannelReadyForConversation(env, workspaceId, channel);
  const wabaId = String(channel.config?.wabaId || '').trim();
  if (!/^\d{5,40}$/.test(wabaId)) throw httpError(409, 'The WhatsApp Business Account ID is not configured.');
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.accessToken) throw httpError(409, 'The WhatsApp access token is not configured.');
  // Meta returns a generic "(#100) Invalid parameter" for duplicate name+language.
  // Prefetch by name so we can fail with a clear conflict before create.
  try {
    const existing = await listWhatsAppTemplatesByName(env, channel, input.name);
    const conflict = existing.find((template) =>
      String(template.language?.code || template.language || '').toLowerCase() === input.language.toLowerCase()
    );
    if (conflict) {
      throw httpError(
        409,
        `A WhatsApp template named "${input.name}" already exists for language ${input.language} (${conflict.status || 'EXISTING'}). Use a different name or language, or edit the existing template.`
      );
    }
  } catch (error) {
    if (Number(error?.status) === 409) throw error;
    // Listing is best-effort; fall through and let Meta validate the create.
  }
  const metaPayload = buildMetaWhatsAppTemplateCreatePayload(input);
  const version = metaApiVersion(channel.config?.apiVersion);
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(wabaId)}/message_templates`);
  const createSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(60000)
    : undefined;
  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${credentials.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(metaPayload),
      signal: createSignal
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw httpError(504, 'Meta timed out while creating the WhatsApp template. Check Templates in a minute before submitting again.');
    }
    throw httpError(502, 'Meta could not create the WhatsApp template.');
  }
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const detail = redactProviderSecret(providerError(data, response.status), credentials.accessToken);
    throw httpError(422, `Meta could not create the WhatsApp template: ${detail}`);
  }
  await bustWhatsAppTemplateCache(channel);
  const status = providerEnum(data.status, 40) || 'PENDING';
  const templateId = providerIdentifier(data.id, 128) || `${input.name}:${input.language}`;
  const item = sanitizeWhatsAppTemplateDefinition({
    id: templateId,
    name: input.name,
    language: input.language,
    status,
    category: input.category,
    components: metaPayload.components
  }) || {
    templateId,
    id: templateId,
    name: input.name,
    language: { code: input.language },
    status,
    category: input.category,
    components: metaPayload.components,
    variables: []
  };
  await upsertStoredWhatsAppTemplate(env, channel, item);
  return {
    ok: true,
    channelId: channel.channelId,
    item: {
      ...item,
      channelId: channel.channelId,
      channelName: channel.name || '',
      channelEnabled: true,
      providerDisplayName: providerText(channel.config?.verifiedName || channel.config?.verifiedPhoneNumber, 160)
    }
  };
}

async function postMetaWhatsAppTemplateUpdate(credentials, version, templateId, metaPayload) {
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(templateId)}`);
  const updateSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(60000)
    : undefined;
  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${credentials.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(metaPayload),
      signal: updateSignal
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw httpError(504, 'Meta timed out while updating the WhatsApp template. Refresh Templates before editing again.');
    }
    throw httpError(502, 'Meta could not update the WhatsApp template.');
  }
  const data = safeJsonParse(await response.text(), {});
  return { response, data };
}

function metaTemplateUpdateCategoryConflict(detail) {
  return /categor(y|ies)|utility guidelines|cannot update the category|can't update the category|not allowed to change/i.test(String(detail || ''));
}

async function updateWorkspaceWhatsAppTemplate(env, workspaceId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Request body must be a JSON object.');
  const includeCategory = payload.includeCategory !== false;
  const { includeCategory: _ignoredIncludeCategory, ...templatePayload } = payload;
  const input = validateWhatsAppTemplateUpdateRequest(templatePayload);
  assertPrincipalChannelAccess(principal, input.channelId);
  const channel = await getChannel(env, input.channelId, 'whatsapp_cloud', workspaceId);
  if (!channel) throw httpError(404, 'WhatsApp channel not found or is disabled.');
  await assertChannelReadyForConversation(env, workspaceId, channel);
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.accessToken) throw httpError(409, 'The WhatsApp access token is not configured.');
  let metaPayload = buildMetaWhatsAppTemplateUpdatePayload(input, { includeCategory });
  const version = metaApiVersion(channel.config?.apiVersion);
  let { response, data } = await postMetaWhatsAppTemplateUpdate(credentials, version, input.templateId, metaPayload);
  if (!response.ok && includeCategory) {
    const detail = redactProviderSecret(providerError(data, response.status), credentials.accessToken);
    if (metaTemplateUpdateCategoryConflict(detail)) {
      // Approved templates often reject category changes; retry with components only.
      metaPayload = buildMetaWhatsAppTemplateUpdatePayload(input, { includeCategory: false });
      ({ response, data } = await postMetaWhatsAppTemplateUpdate(credentials, version, input.templateId, metaPayload));
    }
  }
  if (!response.ok) {
    const detail = redactProviderSecret(providerError(data, response.status), credentials.accessToken);
    throw httpError(422, `Meta could not update the WhatsApp template: ${detail}`);
  }
  try {
    await bustWhatsAppTemplateCache(channel);
  } catch (error) {
    console.error('whatsapp_template_cache_bust_failed', { channelId: channel.channelId, error: cleanError(error) });
  }
  const status = providerEnum(data.status, 40) || 'PENDING';
  const category = providerEnum(data.category, 40) || input.category;
  const item = sanitizeWhatsAppTemplateDefinition({
    id: input.templateId,
    name: input.name || providerText(data.name, 512),
    language: input.language,
    status,
    category,
    components: metaPayload.components
  }) || {
    templateId: input.templateId,
    id: input.templateId,
    name: input.name,
    language: { code: input.language },
    status,
    category,
    components: metaPayload.components,
    variables: []
  };
  await upsertStoredWhatsAppTemplate(env, channel, item);
  return {
    ok: true,
    channelId: channel.channelId,
    item: {
      ...item,
      channelId: channel.channelId,
      channelName: channel.name || '',
      channelEnabled: true,
      providerDisplayName: providerText(channel.config?.verifiedName || channel.config?.verifiedPhoneNumber, 160)
    }
  };
}

async function deleteWorkspaceWhatsAppTemplate(env, workspaceId, payload, principal) {
  const input = validateWhatsAppTemplateDeleteRequest(payload);
  assertPrincipalChannelAccess(principal, input.channelId);
  const channel = await getChannel(env, input.channelId, 'whatsapp_cloud', workspaceId);
  if (!channel) throw httpError(404, 'WhatsApp channel not found or is disabled.');
  await assertChannelReadyForConversation(env, workspaceId, channel);
  const wabaId = String(channel.config?.wabaId || '').trim();
  if (!/^\d{5,40}$/.test(wabaId)) throw httpError(409, 'The WhatsApp Business Account ID is not configured.');
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.accessToken) throw httpError(409, 'The WhatsApp access token is not configured.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(wabaId)}/message_templates`);
  endpoint.searchParams.set('name', input.name);
  endpoint.searchParams.set('hsm_id', input.templateId);
  const deleteSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
    ? AbortSignal.timeout(60000)
    : undefined;
  let response;
  try {
    response = await fetch(endpoint, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${credentials.accessToken}` },
      signal: deleteSignal
    });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw httpError(504, 'Meta timed out while deleting the WhatsApp template. Refresh Templates before trying again.');
    }
    throw httpError(502, 'Meta could not delete the WhatsApp template.');
  }
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const detail = redactProviderSecret(providerError(data, response.status), credentials.accessToken);
    throw httpError(422, `Meta could not delete the WhatsApp template: ${detail}`);
  }
  await bustWhatsAppTemplateCache(channel);
  await deleteStoredWhatsAppTemplate(env, channel, {
    templateId: input.templateId,
    name: input.name,
    language: input.language || ''
  });
  return {
    ok: true,
    channelId: channel.channelId,
    templateId: input.templateId,
    name: input.name,
    language: input.language || ''
  };
}

async function listWorkspaceWhatsAppTemplateMappings(env, workspaceId) {
  try {
    const result = await env.DB.prepare(`SELECT workspace_id,channel_id,template_name,template_language,
        mappings_json,updated_at,updated_by
      FROM workspace_whatsapp_template_mappings
      WHERE workspace_id=?1
      ORDER BY template_name ASC, template_language ASC`)
      .bind(workspaceId).all();
    const items = (result?.results || []).map((row) => serializeWhatsAppTemplateMappingRow(row));
    return { items, sources: TEMPLATE_MAPPING_SOURCES };
  } catch (error) {
    if (/no such table/i.test(String(error?.message || error))) {
      return { items: [], sources: TEMPLATE_MAPPING_SOURCES };
    }
    throw error;
  }
}

async function upsertWorkspaceWhatsAppTemplateMappings(env, workspaceId, payload, principal) {
  const input = validateWhatsAppTemplateMappingsUpsert(payload);
  assertPrincipalChannelAccess(principal, input.channelId);
  const channel = await getChannel(env, input.channelId, 'whatsapp_cloud', workspaceId);
  if (!channel) throw httpError(404, 'WhatsApp channel not found or is disabled.');
  const now = new Date().toISOString();
  const updatedBy = String(principal?.user?.email || principal?.user?.displayName || '').slice(0, 254);
  try {
    await env.DB.prepare(`INSERT INTO workspace_whatsapp_template_mappings
        (workspace_id,channel_id,template_name,template_language,mappings_json,updated_at,updated_by)
      VALUES (?1,?2,?3,?4,?5,?6,?7)
      ON CONFLICT(workspace_id,channel_id,template_name,template_language) DO UPDATE SET
        mappings_json=excluded.mappings_json,
        updated_at=excluded.updated_at,
        updated_by=excluded.updated_by`)
      .bind(
        workspaceId,
        input.channelId,
        input.templateName,
        input.templateLanguage,
        JSON.stringify(input.mappings),
        now,
        updatedBy
      ).run();
  } catch (error) {
    if (/no such table/i.test(String(error?.message || error))) {
      throw httpError(503, 'Template mapping storage is not ready yet. Apply migration 0030 and retry.');
    }
    throw error;
  }
  return {
    item: {
      channelId: input.channelId,
      templateName: input.templateName,
      templateLanguage: input.templateLanguage,
      mappings: input.mappings,
      updatedAt: now,
      updatedBy,
      key: templateMappingKey(input.channelId, input.templateName, input.templateLanguage)
    },
    sources: TEMPLATE_MAPPING_SOURCES
  };
}

export function sanitizeWhatsAppTemplateDefinition(value) {
  if (!isPlainObject(value)) return null;
  const name = providerText(value.name, 512);
  if (!/^[a-z0-9_]+$/.test(name)) return null;
  const rawLanguage = isPlainObject(value.language) ? value.language.code : value.language;
  const languageCode = providerText(rawLanguage, 35);
  if (!/^[A-Za-z]{2,3}(?:_[A-Za-z0-9]{2,8})?$/.test(languageCode)) return null;
  const status = providerEnum(value.status, 40);
  if (!status) return null;
  const category = providerEnum(value.category, 40);
  const templateId = providerIdentifier(value.id, 128) || `${name}:${languageCode}`;
  const components = [];
  const variables = [];
  const rawComponents = Array.isArray(value.components) ? value.components.slice(0, 50) : [];
  for (let componentIndex = 0; componentIndex < rawComponents.length; componentIndex++) {
    const component = sanitizeWhatsAppTemplateComponent(rawComponents[componentIndex], componentIndex);
    if (!component) continue;
    components.push(component.definition);
    variables.push(...component.variables);
  }
  return {
    templateId,
    id: templateId,
    name,
    language: { code: languageCode },
    status,
    category,
    components,
    variables
  };
}

function sanitizeWhatsAppTemplateComponent(value, componentIndex) {
  if (!isPlainObject(value)) return null;
  const type = providerEnum(value.type, 30).toLowerCase();
  if (!['header', 'body', 'footer', 'buttons'].includes(type)) return null;
  const definition = { type };
  const variables = [];
  const format = providerEnum(value.format, 30).toLowerCase();
  if (type === 'header' && ['text', 'image', 'video', 'document', 'location'].includes(format)) {
    definition.format = format;
  }
  const text = providerMultilineText(value.text, type === 'body' ? 4096 : 1024);
  if (text) definition.text = text;
  const example = sanitizeWhatsAppTemplateExample(value.example);
  if (Object.keys(example).length) definition.example = example;
  if (type === 'header' && definition.format && definition.format !== 'text') {
    variables.push({ component: 'header', componentIndex, parameterIndex: 0,
      key: 'media', kind: definition.format, example: '' });
  }
  const examples = type === 'header'
    ? (example.header_text || [])
    : (Array.isArray(example.body_text?.[0]) ? example.body_text[0] : []);
  const namedExampleParams = type === 'header'
    ? example.header_text_named_params
    : type === 'body'
      ? example.body_text_named_params
      : null;
  for (const [parameterIndex, key] of templatePlaceholders(text).entries()) {
    let exampleValue = examples[parameterIndex] || '';
    if (!exampleValue && Array.isArray(namedExampleParams)) {
      const named = namedExampleParams.find(item => item?.param_name === key);
      if (named?.example) exampleValue = named.example;
    }
    variables.push({ component: type, componentIndex, parameterIndex, key,
      kind: 'text', example: exampleValue });
  }
  if (type === 'body' && Array.isArray(example.body_text_named_params)) {
    for (const named of example.body_text_named_params) {
      if (variables.some(variable => variable.key === named.param_name)) continue;
      variables.push({ component: 'body', componentIndex, parameterIndex: variables.length,
        key: named.param_name, kind: 'text', example: named.example });
    }
  }
  if (type === 'header' && Array.isArray(example.header_text_named_params)) {
    for (const named of example.header_text_named_params) {
      if (variables.some(variable => variable.key === named.param_name)) continue;
      variables.push({ component: 'header', componentIndex, parameterIndex: variables.length,
        key: named.param_name, kind: 'text', example: named.example });
    }
  }
  if (type === 'buttons') {
    definition.buttons = [];
    const rawButtons = Array.isArray(value.buttons) ? value.buttons.slice(0, 10) : [];
    for (let buttonIndex = 0; buttonIndex < rawButtons.length; buttonIndex++) {
      const button = sanitizeWhatsAppTemplateButton(rawButtons[buttonIndex]);
      if (!button) continue;
      definition.buttons.push(button);
      if (button.type === 'url') {
        for (const [buttonParameterIndex, key] of templatePlaceholders(button.url || '').entries()) {
          variables.push({ component: 'button', componentIndex, buttonIndex,
            parameterIndex: buttonParameterIndex, key, kind: 'url', example: button.example?.[buttonParameterIndex] || '' });
        }
      }
    }
  }
  return { definition, variables };
}

/** Meta / URL serializers sometimes return {{var}} as %7B%7Bvar%7D%7D. Restore placeholders. */
export function decodeWhatsAppTemplateUrlPlaceholders(value) {
  return String(value || '')
    .replace(/%7B%7B/gi, '{{')
    .replace(/%7D%7D/gi, '}}');
}

/**
 * Meta Visit website buttons only accept a trailing numbered variable {{1}}.
 * Rewrite a single trailing {{name}} / {{n}} placeholder to {{1}} before create/update.
 */
export function normalizeWhatsAppTemplateButtonUrl(value) {
  const decoded = decodeWhatsAppTemplateUrlPlaceholders(value).trim();
  if (!decoded) return decoded;
  const keys = templatePlaceholders(decoded);
  if (!keys.length) return decoded;
  if (keys.length === 1 && /\{\{\s*[A-Za-z0-9_]+\s*\}\}$/.test(decoded)) {
    return decoded.replace(/\{\{\s*[A-Za-z0-9_]+\s*\}\}$/, '{{1}}');
  }
  return decoded;
}

function sanitizeWhatsAppTemplateButton(value) {
  if (!isPlainObject(value)) return null;
  const type = providerEnum(value.type, 40).toLowerCase();
  if (!TEMPLATE_BUTTON_TYPES.has(type)) return null;
  const button = { type };
  const text = providerText(value.text, 100);
  if (text) button.text = text;
  const url = decodeWhatsAppTemplateUrlPlaceholders(providerText(value.url, 2048));
  if (url && /^https:\/\//i.test(url)) button.url = url;
  const phoneNumber = providerText(value.phone_number, 40);
  if (phoneNumber) button.phoneNumber = phoneNumber;
  const example = Array.isArray(value.example)
    ? value.example.slice(0, 10).map(item => providerText(item, 2048)).filter(Boolean)
    : [];
  if (example.length) button.example = example;
  return button;
}

function sanitizeWhatsAppTemplateNamedParams(value, maximum = 50) {
  if (!Array.isArray(value)) return [];
  return value.slice(0, maximum).flatMap(item => {
    if (!isPlainObject(item)) return [];
    const paramName = providerIdentifier(item.param_name, 100);
    if (!paramName) return [];
    return [{ param_name: paramName, example: providerText(item.example, 1024) }];
  });
}

function sanitizeWhatsAppTemplateExample(value) {
  if (!isPlainObject(value)) return {};
  const result = {};
  if (Array.isArray(value.header_text)) {
    result.header_text = value.header_text.slice(0, 20).map(item => providerText(item, 1024));
  }
  if (Array.isArray(value.body_text)) {
    result.body_text = value.body_text.slice(0, 10).map(row => Array.isArray(row)
      ? row.slice(0, 50).map(item => providerText(item, 1024))
      : []);
  }
  const headerNamed = sanitizeWhatsAppTemplateNamedParams(value.header_text_named_params, 20);
  if (headerNamed.length) result.header_text_named_params = headerNamed;
  const bodyNamed = sanitizeWhatsAppTemplateNamedParams(value.body_text_named_params, 50);
  if (bodyNamed.length) result.body_text_named_params = bodyNamed;
  return result;
}

function templatePlaceholders(value) {
  const result = [];
  const seen = new Set();
  for (const match of String(value || '').matchAll(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g)) {
    const key = match[1];
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(key);
  }
  return result;
}

function providerText(value, maximum) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, maximum);
}

function providerMultilineText(value, maximum) {
  if (typeof value !== 'string' && typeof value !== 'number') return '';
  return String(value).replace(/\r\n?/g, '\n').replace(/\t/g, ' ')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').trim().slice(0, maximum);
}

function providerIdentifier(value, maximum) {
  const text = providerText(value, maximum);
  return /^[A-Za-z0-9_.:-]+$/.test(text) ? text : '';
}

function providerEnum(value, maximum) {
  const text = providerText(value, maximum).toUpperCase();
  return /^[A-Z][A-Z0-9_]*$/.test(text) ? text : '';
}

function redactProviderSecret(message, secret) {
  const value = String(message || '');
  const needle = String(secret || '');
  return needle ? value.split(needle).join('[redacted]') : value;
}

async function externalTemplateInboxPresentation(env, channel, template, explicitPreview, mediaPreview = null,
  maximumTextLength = MAX_TEXT_LENGTH) {
  const attachment = templateMediaAttachment(template, mediaPreview);
  let definition = null;
  if (channel.config?.wabaId) {
    try {
      definition = await findWhatsAppChannelTemplate(env, channel, template.name, template.language?.code);
    } catch {
      // Template discovery only improves the local inbox presentation. A
      // catalogue permission/outage must not prevent a valid provider send.
    }
  }
  const rendered = definition ? renderWhatsAppTemplatePresentation(definition, template) : { text: '', buttons: [] };
  const languageCode = String(template.language?.code || '');
  const text = explicitPreview || rendered.text || `Template: ${template.name} (${languageCode})`;
  const templateView = {
    name: template.name,
    language: template.language,
    ...(definition?.templateId ? { templateId: definition.templateId } : {}),
    ...(definition?.category ? { category: definition.category } : {}),
    ...(rendered.buttons.length ? { buttons: rendered.buttons } : {})
  };
  return {
    text: providerMultilineText(text, maximumTextLength),
    storedPayload: { template: templateView, ...(attachment ? { attachment } : {}) }
  };
}

export function renderWhatsAppTemplatePreview(definition, template) {
  return renderWhatsAppTemplatePresentation(definition, template).text;
}

function renderWhatsAppTemplatePresentation(definition, template) {
  if (!isPlainObject(definition) || !isPlainObject(template)) return { text: '', buttons: [] };
  const requestComponents = Array.isArray(template.components) ? template.components : [];
  const componentParameters = (type, buttonIndex = null) => {
    const match = requestComponents.find(component => {
      if (!isPlainObject(component) || String(component.type || '').toLowerCase() !== type) return false;
      return type !== 'button' || Number(component.index) === Number(buttonIndex);
    });
    return Array.isArray(match?.parameters) ? match.parameters : [];
  };
  const parts = [];
  const buttons = [];
  for (const component of Array.isArray(definition.components) ? definition.components : []) {
    if (!isPlainObject(component)) continue;
    const type = String(component.type || '').toLowerCase();
    if (type === 'header') {
      const parameters = componentParameters('header');
      if (String(component.format || '').toLowerCase() === 'location') {
        const location = parameters.find(parameter => String(parameter?.type || '').toLowerCase() === 'location')?.location;
        const locationText = whatsappTemplateLocationPreview(location);
        if (locationText) parts.push(`Location: ${locationText}`);
      } else if (component.text) {
        parts.push(replaceWhatsAppTemplatePreviewVariables(component.text, parameters));
      }
    } else if (type === 'body' && component.text) {
      parts.push(replaceWhatsAppTemplatePreviewVariables(component.text, componentParameters('body')));
    } else if (type === 'footer' && component.text) {
      parts.push(String(component.text));
    } else if (type === 'buttons') {
      const componentButtons = Array.isArray(component.buttons) ? component.buttons : [];
      for (let buttonIndex = 0; buttonIndex < componentButtons.length; buttonIndex++) {
        const button = componentButtons[buttonIndex];
        const label = providerText(button?.text || button?.type, 100);
        const buttonType = String(button?.type || '').toLowerCase();
        if (!(label && TEMPLATE_BUTTON_TYPES.has(buttonType))) continue;
        const item = { type: buttonType, text: label };
        // Persist resolved Visit Website URLs so agents can open them in the inbox.
        if (buttonType === 'url') {
          const url = resolvedWhatsAppTemplateButtonUrl(button, componentParameters('button', buttonIndex));
          if (url) item.url = url;
        }
        buttons.push(item);
      }
    }
  }
  if (buttons.length) parts.push(`Actions: ${buttons.map(button => button.text).join(', ')}`);
  return {
    text: providerMultilineText(parts.filter(Boolean).join('\n'), MAX_TEXT_LENGTH),
    buttons
  };
}

function replaceWhatsAppTemplatePreviewVariables(text, parameters) {
  const items = Array.isArray(parameters) ? parameters : [];
  const values = items.map(whatsappTemplateParameterPreview);
  const named = new Map();
  for (let index = 0; index < items.length; index++) {
    const name = providerIdentifier(items[index]?.parameter_name, 100);
    if (name) named.set(name, values[index]);
  }
  let fallbackIndex = 0;
  return String(text || '').replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (match, rawKey) => {
    const key = String(rawKey || '').trim();
    let value = named.get(key);
    if (value === undefined && /^\d+$/.test(key)) value = values[Number(key) - 1];
    if (value === undefined) value = values[fallbackIndex++];
    return value === undefined || value === '' ? match : value;
  });
}

function resolvedWhatsAppTemplateButtonUrl(button, parameters) {
  const rawUrl = providerText(button?.url, 2048);
  if (!rawUrl) return '';
  const resolved = replaceWhatsAppTemplatePreviewVariables(rawUrl, parameters);
  if (!/^https:\/\//i.test(resolved) || /\{\{/.test(resolved)) return '';
  return providerText(resolved, 2048);
}

function whatsappTemplateParameterPreview(parameter) {
  if (!isPlainObject(parameter)) return '';
  const type = String(parameter.type || '').toLowerCase();
  if (type === 'text') return providerMultilineText(parameter.text, 1024);
  if (type === 'currency' && isPlainObject(parameter.currency)) {
    const fallback = providerText(parameter.currency.fallback_value, 256);
    if (fallback) return fallback;
    const code = providerText(parameter.currency.code, 12);
    const amount = Number(parameter.currency.amount_1000);
    return [code, Number.isFinite(amount) ? String(amount / 1000) : ''].filter(Boolean).join(' ');
  }
  if (type === 'date_time' && isPlainObject(parameter.date_time)) {
    return providerText(parameter.date_time.fallback_value, 256);
  }
  if (type === 'coupon_code') return providerText(parameter.coupon_code, 256);
  if (type === 'payload') return providerText(parameter.payload, 256);
  return '';
}

function whatsappTemplateLocationPreview(location) {
  if (!isPlainObject(location)) return '';
  const name = providerText(location.name, 256);
  const address = providerText(location.address, 512);
  if (name || address) return [name, address].filter(Boolean).join(' · ');
  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude) ? `${latitude}, ${longitude}` : '';
}

async function createConversationTemplateMessage(env, workspaceId, conversationId, payload, principal, campaignMessageId = '') {
  if (!isPlainObject(payload)) throw httpError(400, 'Template payload must be an object.');
  rejectUnknownKeys(payload, new Set(['name', 'language', 'components', 'previewText', 'mediaPreview',
    'channelId', 'identityId', 'contactIdentityId']), 'template request');
  await assertConversationChannelAccess(env, workspaceId, conversationId, principal);
  const target = await conversationDeliveryTarget(env, workspaceId, conversationId, payload);
  assertPrincipalChannelAccess(principal, target.channel_id);
  if (target.connectorType !== 'whatsapp_cloud') throw httpError(409, 'Templates are available only for WhatsApp conversations.');
  if (!target.enabled) throw httpError(409, 'The WhatsApp channel is disabled.');
  const template = validateWhatsAppTemplate({
    name: payload.name,
    language: payload.language,
    ...(payload.components === undefined ? {} : { components: payload.components })
  });
  const requestedPreview = payload.previewText === undefined
    ? ''
    : cleanPreviewText(payload.previewText, MAX_TEMPLATE_PREVIEW_LENGTH);
  const mediaPreview = validateTemplateMediaPreview(payload.mediaPreview);
  const requestedAttachment = templateMediaAttachment(template, mediaPreview);
  if (mediaPreview && !requestedAttachment) throw httpError(400, 'Media preview metadata requires a template media header.');
  const presentation = await externalTemplateInboxPresentation(env, target.channel, template, requestedPreview,
    mediaPreview, MAX_TEMPLATE_PREVIEW_LENGTH);
  const sender = outboundSenderAttribution(principal);
  const senderName = sender.name;
  const previewText = presentation.text;
  const now = new Date().toISOString();
  const messageId = campaignMessageId || crypto.randomUUID();
  const storedPayload = { ...presentation.storedPayload, senderName };
  const encryptedPayload = await encryptOutboundPayload({ template }, env.CHANNEL_CREDENTIALS_KEY, workspaceId, messageId);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
        status,timestamp,payload_json,workspace_id,sender_login,sender_name)
      VALUES (?1,?2,?3,?4,?5,'outbound','template',?6,'pending',?7,?8,?9,?10,?11)`)
      .bind(messageId, conversationId, target.contact_id, target.channel_id, target.identity_id, previewText, now,
        JSON.stringify(storedPayload), workspaceId, sender.login, sender.name),
    env.DB.prepare(`INSERT INTO outbound_payloads (message_id,workspace_id,encrypted_payload,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?4)`).bind(messageId, workspaceId, encryptedPayload, now),
    env.DB.prepare(`INSERT INTO outbox (outbox_id,message_id,attempts,max_attempts,next_attempt_at,status,last_error,created_at,updated_at,workspace_id)
      VALUES (?1,?2,0,6,?3,'pending','',?4,?4,?5)`)
      .bind(crypto.randomUUID(), messageId, now, now, workspaceId),
    env.DB.prepare(`UPDATE conversations SET channel_id=?3,identity_id=?4,last_message_at=?5,updated_at=?5
      WHERE conversation_id=?1 AND workspace_id=?2`)
      .bind(conversationId, workspaceId, target.channel_id, target.identity_id, now)
  ]);
  await touchIdentityBinding(env, workspaceId, target.identity_id, target.channel_id, 'outbound', conversationId, now);
  await audit(env, principal, 'send_template', 'conversation', conversationId, {
    channelId: target.channel_id, messageId, templateName: template.name, senderName
  });
  // Campaign delivery is not a manual reply: preserve the chat's status and assignee.
  const assignment = campaignMessageId ? null
    : await claimUnassignedConversationOnReply(env, workspaceId, conversationId, principal);
  return { message: {
    messageId, conversationId, channelId: target.channel_id, contactIdentityId: target.identity_id,
    identityId: target.identity_id, direction: 'outbound', messageType: 'template',
    text: previewText, status: 'pending', timestamp: now, senderName,
    template: templateMessageView(storedPayload),
    attachment: messageAttachmentView('template', storedPayload, messageId),
    connectorType: target.connectorType, channelName: target.channel_name || '',
    channelProfileId: target.channel_profile_id || ''
  }, assignment };
}

async function listConversationPaymentConfigurations(env, workspaceId, conversationId, options = {}) {
  const target = await conversationDeliveryTarget(env, workspaceId, conversationId, {
    channelId: options.channelId || '',
    identityId: options.identityId || ''
  });
  if (target.connectorType !== 'whatsapp_cloud') {
    throw httpError(409, 'Payment configurations are available only for WhatsApp conversations.');
  }
  if (!target.enabled) throw httpError(409, 'The WhatsApp channel is disabled.');
  const wabaId = String(target.channel.config?.wabaId || '').trim();
  if (!/^\d{5,40}$/.test(wabaId)) throw httpError(409, 'The WhatsApp Business Account ID is not configured.');
  let rows = await listStoredWhatsAppPaymentConfigurations(env, workspaceId, wabaId);
  let fromStore = Array.isArray(rows) && rows.length > 0;
  if (!fromStore) {
    const credentials = await readChannelCredentials(env, target.channel);
    try {
      rows = await fetchWhatsAppPaymentConfigurations(env, target.channel, credentials);
    } catch (error) {
      throw httpError(error.status || 422, error.message || 'Meta could not list payment configurations.');
    }
    await replaceStoredWhatsAppPaymentConfigurations(env, target.channel, rows);
    const stored = await listStoredWhatsAppPaymentConfigurations(env, workspaceId, wabaId);
    if (Array.isArray(stored)) {
      rows = stored;
      fromStore = stored.length > 0;
    }
  }
  const scoped = paymentConfigurationsForWhatsAppChannel(rows, target.channel, { allowUntagged: !fromStore });
  const active = activePaymentConfigurations(scoped);
  return {
    channelId: target.channel_id,
    wabaId,
    items: active.map((row) => ({
      configurationName: row.configurationName,
      providerType: row.providerType || row.providerName,
      providerName: row.providerName || row.providerType,
      status: row.status,
      merchantVpa: row.merchantVpa || '',
      wabaId: row.wabaId || wabaId,
      channelId: target.channel_id,
      phoneNumberId: target.channel.config?.phoneNumberId || ''
    })),
    allCount: scoped.length,
    activeCount: active.length
  };
}

function cleanOptionalTextish(value, label, maximum) {
  if (value == null) return '';
  return cleanOptionalText(String(value), label, maximum);
}

function defaultWhatsAppPaymentMessageTemplate() {
  return 'Please pay {{payment.total}} for {{payment.item_name}}.';
}

function normalizeWhatsAppPaymentMessageTemplate(template, fallback = '') {
  const text = cleanOptionalTextish(template, 'Message template', 1024) || fallback;
  return text
    .replace(/\{\{\s*payment\.amount_(?:formatted|inr)\s*\}\}/gi, '{{payment.amount}}')
    .replace(/\{\{\s*payment\.tax_(?:formatted|inr)\s*\}\}/gi, '{{payment.tax}}')
    .replace(/\{\{\s*payment\.total_(?:formatted|inr)\s*\}\}/gi, '{{payment.total}}');
}

function defaultWhatsAppPaymentSettings(channelId = '') {
  return {
    channelId,
    defaultConfigurationName: '',
    currency: 'INR',
    messageTemplate: defaultWhatsAppPaymentMessageTemplate(),
    defaultProductId: '',
    products: []
  };
}

function sanitizeWhatsAppPaymentProduct(raw = {}, index = 0) {
  if (!isPlainObject(raw)) throw httpError(400, `Product ${index + 1} is invalid.`);
  const id = cleanOptionalTextish(raw.id || '', `Product ${index + 1} ID`, 64)
    || `product_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const label = cleanOptionalTextish(raw.label, `Product ${index + 1} label`, 60);
  if (!label) throw httpError(400, `Product ${index + 1} label is required.`);
  const amount = cleanOptionalTextish(raw.amount, `Product ${index + 1} amount`, 32);
  const quantityText = cleanOptionalTextish(raw.quantity, `Product ${index + 1} quantity`, 16);
  const tax = cleanOptionalTextish(raw.tax, `Product ${index + 1} tax`, 32);
  const quantity = quantityText ? Number(quantityText) : 1;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    throw httpError(400, `Product ${index + 1} quantity must be between 1 and 100.`);
  }
  try {
    parsePaymentAmountRupees(amount || '0', { allowZero: true, label: `Product ${index + 1} amount` });
    parsePaymentAmountRupees(tax || '0', { allowZero: true, label: `Product ${index + 1} tax` });
  } catch (error) {
    throw httpError(error.status || 400, error.message || `Product ${index + 1} is invalid.`);
  }
  return {
    id,
    label,
    amount: amount || '0.00',
    quantity,
    tax: tax || '0.00'
  };
}

function normalizeWhatsAppPaymentSettings(channelId = '', raw = {}) {
  const base = defaultWhatsAppPaymentSettings(channelId);
  if (!isPlainObject(raw)) return base;
  const productsRaw = Array.isArray(raw.products) ? raw.products.slice(0, 100) : [];
  const products = productsRaw.map((item, index) => sanitizeWhatsAppPaymentProduct(item, index));
  const defaultProductId = cleanOptionalTextish(raw.defaultProductId, 'Default product ID', 64);
  const selectedDefault = defaultProductId && products.some((item) => item.id === defaultProductId)
    ? defaultProductId
    : (products[0]?.id || '');
  return {
    channelId,
    defaultConfigurationName: cleanOptionalTextish(raw.defaultConfigurationName, 'Default payment configuration', 60),
    currency: ['INR', 'BRL'].includes(String(raw.currency || '').trim().toUpperCase())
      ? String(raw.currency || '').trim().toUpperCase()
      : 'INR',
    messageTemplate: normalizeWhatsAppPaymentMessageTemplate(raw.messageTemplate, defaultWhatsAppPaymentMessageTemplate()),
    defaultProductId: selectedDefault,
    products
  };
}

async function loadWorkspaceWhatsAppPaymentChannel(env, workspaceId, channelId) {
  const channel = await getChannel(env, channelId, '', workspaceId);
  if (!channel || channel.workspaceId !== workspaceId) throw httpError(404, 'Channel not found.');
  if (channel.connectorType !== 'whatsapp_cloud') throw httpError(409, 'Payment settings are available only for WhatsApp channels.');
  return channel;
}

async function loadWorkspaceWhatsAppProfileChannel(env, workspaceId, channelId, principal) {
  const id = cleanId(channelId, 'Channel ID');
  assertPrincipalChannelAccess(principal, id);
  const channel = await getChannel(env, id, '', workspaceId);
  if (!channel || channel.workspaceId !== workspaceId) throw httpError(404, 'Channel not found.');
  if (channel.connectorType !== 'whatsapp_cloud') {
    throw httpError(409, 'Business profile is available only for WhatsApp channels.');
  }
  return channel;
}

async function getWorkspaceWhatsAppBusinessProfile(env, workspaceId, channelId, principal) {
  const channel = await loadWorkspaceWhatsAppProfileChannel(env, workspaceId, channelId, principal);
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.accessToken) throw httpError(409, 'The WhatsApp access token is not configured.');
  let item;
  try {
    item = await fetchWhatsAppBusinessProfile(env, channel, credentials);
  } catch (error) {
    throw httpError(error.status || 422, error.message || 'Meta could not load the WhatsApp business profile.');
  }
  return {
    channelId: channel.channelId,
    item,
    verticals: WHATSAPP_BUSINESS_VERTICALS
  };
}

async function updateWorkspaceWhatsAppBusinessProfile(env, workspaceId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'WhatsApp business profile payload must be an object.');
  rejectUnknownKeys(payload, new Set([
    'channelId', 'description', 'address', 'email', 'website', 'websites', 'vertical',
    'profilePictureHandle', 'profile_picture_handle'
  ]), 'WhatsApp business profile');
  const channelId = cleanId(payload.channelId, 'Channel ID');
  const channel = await loadWorkspaceWhatsAppProfileChannel(env, workspaceId, channelId, principal);
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.accessToken) throw httpError(409, 'The WhatsApp access token is not configured.');
  try {
    await updateWhatsAppBusinessProfileOnMeta(env, channel, credentials, payload);
  } catch (error) {
    throw httpError(error.status || 422, error.message || 'Meta could not update the WhatsApp business profile.');
  }
  let item;
  try {
    item = await fetchWhatsAppBusinessProfile(env, channel, credentials);
  } catch {
    item = null;
  }
  const updatedFields = ['description', 'address', 'email', 'website', 'websites', 'vertical', 'profilePictureHandle', 'profile_picture_handle']
    .filter((key) => Object.prototype.hasOwnProperty.call(payload, key));
  return {
    ok: true,
    channelId,
    item,
    updatedFields,
    verticals: WHATSAPP_BUSINESS_VERTICALS
  };
}

function validateWhatsAppBusinessProfilePictureFile(file) {
  if (!file || typeof file !== 'object' || typeof file.arrayBuffer !== 'function') {
    throw httpError(400, 'A profile picture file is required.');
  }
  const mimeType = String(file.type || '').toLowerCase().split(';', 1)[0].trim();
  if (!WHATSAPP_PROFILE_PICTURE_LIMITS.mimeTypes.has(mimeType)) {
    throw httpError(415, 'Profile pictures must be JPEG or PNG.');
  }
  const size = Number(file.size || 0);
  if (!Number.isFinite(size) || size <= 0) throw httpError(400, 'The profile picture file is empty.');
  if (size > WHATSAPP_PROFILE_PICTURE_LIMITS.maxBytes) {
    throw httpError(413, 'Profile pictures may not exceed 5 MB.');
  }
  const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;
  const rawName = String(file.name || `profile.${normalizedMime.split('/')[1] || 'bin'}`)
    .replace(/[\u0000-\u001f\u007f\\/]+/g, ' ').trim();
  const filename = metaTemplateSampleFileName(rawName || 'profile', normalizedMime);
  return { mimeType: normalizedMime, size, filename };
}

async function uploadWorkspaceWhatsAppBusinessProfilePicture(env, workspaceId, request, principal) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('multipart/form-data;')) {
    throw httpError(415, 'Content-Type must be multipart/form-data.');
  }
  const declaredLength = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declaredLength) && declaredLength > WHATSAPP_PROFILE_PICTURE_LIMITS.maxBytes + 1024 * 1024) {
    throw httpError(413, 'Profile picture request is too large.');
  }
  let form;
  try { form = await request.formData(); } catch { throw httpError(400, 'Multipart profile picture upload is invalid.'); }
  const channelId = cleanId(form.get('channelId'), 'Channel ID');
  const channel = await loadWorkspaceWhatsAppProfileChannel(env, workspaceId, channelId, principal);
  const credentials = await readChannelCredentials(env, channel);
  if (!credentials.accessToken) throw httpError(409, 'The WhatsApp access token is not configured.');
  const file = form.get('file');
  const attachment = validateWhatsAppBusinessProfilePictureFile(file);
  const appId = await resolveMetaAppIdForWhatsAppToken(credentials, channel.config?.apiVersion);
  const profilePictureHandle = await uploadMetaResumableTemplateSample(
    credentials, channel.config?.apiVersion, appId, file, attachment.mimeType, attachment.filename);
  try {
    await updateWhatsAppBusinessProfileOnMeta(env, channel, credentials, { profilePictureHandle });
  } catch (error) {
    throw httpError(error.status || 422, error.message || 'Meta could not update the WhatsApp profile picture.');
  }
  let item;
  try {
    item = await fetchWhatsAppBusinessProfile(env, channel, credentials);
  } catch {
    item = null;
  }
  return {
    ok: true,
    channelId,
    profilePictureHandle,
    mimeType: attachment.mimeType,
    size: attachment.size,
    filename: attachment.filename,
    item
  };
}

async function getWorkspaceWhatsAppPaymentSettings(env, workspaceId, channelId) {
  const channel = await loadWorkspaceWhatsAppPaymentChannel(env, workspaceId, channelId);
  return {
    channelId: channel.channelId,
    item: normalizeWhatsAppPaymentSettings(channel.channelId, channel.config?.paymentSettings || {})
  };
}

async function listWorkspaceWhatsAppPaymentConfigurations(env, workspaceId, channelId) {
  const channel = await loadWorkspaceWhatsAppPaymentChannel(env, workspaceId, channelId);
  const credentials = await readChannelCredentials(env, channel);
  let rows;
  try {
    rows = await fetchWhatsAppPaymentConfigurations(env, channel, credentials);
  } catch (error) {
    throw httpError(error.status || 422, error.message || 'Meta could not list payment configurations.');
  }
  await replaceStoredWhatsAppPaymentConfigurations(env, channel, rows);
  const active = activePaymentConfigurations(rows);
  return {
    channelId: channel.channelId,
    items: active.map((row) => ({
      configurationName: row.configurationName,
      providerType: row.providerType || row.providerName,
      providerName: row.providerName || row.providerType,
      status: row.status,
      merchantVpa: row.merchantVpa || '',
      wabaId: channel.config?.wabaId || '',
      phoneNumberId: channel.config?.phoneNumberId || ''
    })),
    allCount: rows.length,
    activeCount: active.length
  };
}

async function updateWorkspaceWhatsAppPaymentSettings(env, workspaceId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'WhatsApp payment settings payload must be an object.');
  rejectUnknownKeys(payload, new Set(['channelId', 'defaultConfigurationName', 'currency', 'messageTemplate', 'defaultProductId', 'products']), 'WhatsApp payment settings');
  const channelId = cleanId(payload.channelId, 'Channel ID');
  const channel = await loadWorkspaceWhatsAppPaymentChannel(env, workspaceId, channelId);
  const next = normalizeWhatsAppPaymentSettings(channelId, payload);
  const config = await updateChannelRuntimeConfig(env, channel, {
    paymentSettings: next
  });
  return {
    ok: true,
    channelId,
    item: normalizeWhatsAppPaymentSettings(channelId, config.paymentSettings || next)
  };
}

async function resolveActiveWhatsAppPaymentConfiguration(env, channel, configurationName) {
  let rows = paymentConfigurationsForWhatsAppChannel(
    await listStoredWhatsAppPaymentConfigurations(env, channel.workspaceId, String(channel.config?.wabaId || '').trim()),
    channel
  );
  let match = findActivePaymentConfiguration(rows || [], configurationName);
  if (!match) {
    const credentials = await readChannelCredentials(env, channel);
    try {
      rows = await fetchWhatsAppPaymentConfigurations(env, channel, credentials);
    } catch (error) {
      throw httpError(error.status || 422, error.message || 'Meta could not list payment configurations.');
    }
    await replaceStoredWhatsAppPaymentConfigurations(env, channel, rows);
    rows = paymentConfigurationsForWhatsAppChannel(rows, channel, { allowUntagged: true });
    match = findActivePaymentConfiguration(rows, configurationName);
  }
  if (!match) {
    const activeNames = activePaymentConfigurations(rows).map((row) => row.configurationName).filter(Boolean);
    const wanted = String(configurationName || '').trim() || '(empty)';
    throw httpError(
      422,
      activeNames.length
        ? `Payment configuration "${wanted}" is not Active on this WhatsApp Business Account. Active configs: ${activeNames.join(', ')}.`
        : `Payment configuration "${wanted}" is not Active on this WhatsApp Business Account.`
    );
  }
  return match;
}

async function createConversationPaymentRequest(env, workspaceId, conversationId, payload, principal) {
  if (!isPlainObject(payload)) throw httpError(400, 'Payment request payload must be an object.');
  rejectUnknownKeys(payload, new Set([
    'configurationName', 'providerType', 'providerName', 'amount', 'amountValue',
    'quantity', 'tax', 'taxValue', 'currency', 'itemName', 'bodyText', 'referenceId', 'goodsType',
    'countryOfOrigin', 'importerName', 'importerAddress', 'channelId', 'identityId',
    'contactIdentityId'
  ]), 'payment request');
  await assertConversationChannelAccess(env, workspaceId, conversationId, principal);
  const target = await conversationDeliveryTarget(env, workspaceId, conversationId, payload);
  assertPrincipalChannelAccess(principal, target.channel_id);
  if (target.connectorType !== 'whatsapp_cloud') {
    throw httpError(409, 'Payment requests are available only for WhatsApp conversations.');
  }
  if (!target.enabled) throw httpError(409, 'The WhatsApp channel is disabled.');
  let request;
  try {
    request = validatePaymentRequestInput(payload);
  } catch (error) {
    throw httpError(error.status || 400, error.message || 'Payment request is invalid.');
  }
  // Resolve against live Meta Active configs so multi-VPA setups always send an exact
  // configuration_name WhatsApp can charge against (send can succeed while checkout fails otherwise).
  const matchedConfig = await resolveActiveWhatsAppPaymentConfiguration(env, target.channel, request.configurationName);
  request = {
    ...request,
    configurationName: matchedConfig.configurationName,
    providerType: matchedConfig.providerType || matchedConfig.providerName || request.providerType
  };
  const sender = outboundSenderAttribution(principal);
  const previewText = `Payment request · ${formatCurrencyPreview(request.totalValue, request.currency)} · ${request.itemName}`;
  const now = new Date().toISOString();
  const messageId = crypto.randomUUID();
  const storedPayload = {
    paymentRequest: {
      configurationName: request.configurationName,
      providerType: request.providerType,
      amountValue: request.amountValue,
      quantity: request.quantity,
      taxValue: request.taxValue,
      subtotalValue: request.subtotalValue,
      totalValue: request.totalValue,
      currency: request.currency,
      itemName: request.itemName,
      bodyText: request.bodyText,
      referenceId: request.referenceId,
      goodsType: request.goodsType,
      countryOfOrigin: request.countryOfOrigin,
      importerName: request.importerName,
      importerAddress: request.importerAddress
    },
    senderName: sender.name
  };
  const encryptedPayload = await encryptOutboundPayload(
    { paymentRequest: storedPayload.paymentRequest },
    env.CHANNEL_CREDENTIALS_KEY,
    workspaceId,
    messageId
  );
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
        status,timestamp,payload_json,workspace_id,sender_login,sender_name)
      VALUES (?1,?2,?3,?4,?5,'outbound','payment_request',?6,'pending',?7,?8,?9,?10,?11)`)
      .bind(messageId, conversationId, target.contact_id, target.channel_id, target.identity_id, previewText, now,
        JSON.stringify(storedPayload), workspaceId, sender.login, sender.name),
    env.DB.prepare(`INSERT INTO outbound_payloads (message_id,workspace_id,encrypted_payload,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?4)`).bind(messageId, workspaceId, encryptedPayload, now),
    env.DB.prepare(`INSERT INTO outbox (outbox_id,message_id,attempts,max_attempts,next_attempt_at,status,last_error,created_at,updated_at,workspace_id)
      VALUES (?1,?2,0,6,?3,'pending','',?4,?4,?5)`)
      .bind(crypto.randomUUID(), messageId, now, now, workspaceId),
    env.DB.prepare(`UPDATE conversations SET channel_id=?3,identity_id=?4,last_message_at=?5,updated_at=?5
      WHERE conversation_id=?1 AND workspace_id=?2`)
      .bind(conversationId, workspaceId, target.channel_id, target.identity_id, now)
  ]);
  await touchIdentityBinding(env, workspaceId, target.identity_id, target.channel_id, 'outbound', conversationId, now);
  await audit(env, principal, 'send_payment_request', 'conversation', conversationId, {
    channelId: target.channel_id,
    messageId,
    configurationName: request.configurationName,
    referenceId: request.referenceId,
    amountValue: request.amountValue,
    senderName: sender.name
  });
  const assignment = await claimUnassignedConversationOnReply(env, workspaceId, conversationId, principal);
  return {
    message: {
      messageId,
      conversationId,
      channelId: target.channel_id,
      contactIdentityId: target.identity_id,
      identityId: target.identity_id,
      direction: 'outbound',
      messageType: 'payment_request',
      text: previewText,
      status: 'pending',
      timestamp: now,
      senderName: sender.name,
      paymentRequest: paymentRequestMessageView(storedPayload),
      connectorType: target.connectorType,
      channelName: target.channel_name || '',
      channelProfileId: target.channel_profile_id || ''
    },
    assignment
  };
}

function validateTemplateMediaPreview(value) {
  if (value === undefined || value === null) return null;
  if (!isPlainObject(value)) throw httpError(400, 'Template media preview must be an object.');
  rejectUnknownKeys(value, new Set(['filename', 'mimeType', 'size']), 'template media preview');
  const filename = value.filename === undefined ? '' : cleanOptionalText(value.filename, 'Template media filename', 240);
  const mimeType = value.mimeType === undefined ? '' : cleanOptionalText(value.mimeType, 'Template media MIME type', 160).toLowerCase();
  if (mimeType && !/^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/i.test(mimeType)) {
    throw httpError(400, 'Template media MIME type is invalid.');
  }
  const size = value.size === undefined ? 0 : Number(value.size);
  if (!Number.isFinite(size) || size < 0 || size > MAX_ATTACHMENT_BYTES) throw httpError(400, 'Template media size is invalid.');
  return { filename, mimeType, size: Math.floor(size) };
}

function templateMediaAttachment(template, preview) {
  for (const component of Array.isArray(template?.components) ? template.components : []) {
    if (String(component?.type || '').toLowerCase() !== 'header') continue;
    for (const parameter of Array.isArray(component.parameters) ? component.parameters : []) {
      const type = String(parameter?.type || '').toLowerCase();
      if (!['image', 'video', 'document'].includes(type)) continue;
      const media = parameter?.[type];
      if (!isPlainObject(media)) continue;
      const providerMediaId = String(media.id || '').trim();
      let externalUrl = '';
      if (!providerMediaId && media.link) {
        validatePublicHttpsMediaUrl(media.link, `template ${type}`);
        externalUrl = new URL(String(media.link)).toString();
      }
      if (!providerMediaId && !externalUrl) continue;
      let filename = preview?.filename || '';
      if (!filename && externalUrl) {
        try { filename = decodeURIComponent(new URL(externalUrl).pathname.split('/').filter(Boolean).at(-1) || ''); } catch {}
      }
      return {
        type,
        filename: safeAttachmentFilename(filename || `${type}-template-media`),
        mimeType: preview?.mimeType || '',
        size: Number(preview?.size || 0),
        caption: '',
        ...(providerMediaId ? { providerMediaId } : { externalUrl })
      };
    }
  }
  return null;
}

async function createConversationAttachmentMessage(env, workspaceId, conversationId, request, principal) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('multipart/form-data;')) throw httpError(415, 'Content-Type must be multipart/form-data.');
  const declaredLength = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_ATTACHMENT_BYTES + 1024 * 1024) {
    throw httpError(413, 'Attachment request is too large.');
  }
  let form;
  try { form = await request.formData(); } catch { throw httpError(400, 'Multipart attachment data is invalid.'); }
  await assertConversationChannelAccess(env, workspaceId, conversationId, principal);
  const target = await conversationDeliveryTarget(env, workspaceId, conversationId, {
    channelId: form.get('channelId'), identityId: form.get('identityId') || form.get('contactIdentityId'),
    replyToMessageId: form.get('replyToMessageId')
  });
  assertPrincipalChannelAccess(principal, target.channel_id);
  if (!['whatsapp_cloud', 'telegram', 'facebook_messenger', 'instagram'].includes(target.connectorType)) {
    throw httpError(409, 'Attachments are currently available for WhatsApp, Telegram, Messenger, and Instagram conversations.');
  }
  if (!target.enabled) throw httpError(409, 'The channel is disabled.');
  assertFreeformReplyAllowed(target.connectorType, target.last_inbound_at);
  const file = form.get('file');
  if (!file || typeof file !== 'object' || typeof file.arrayBuffer !== 'function') throw httpError(400, 'A file field is required.');
  const attachment = validateWhatsAppAttachment(file, form.get('caption'), target.connectorType);
  if (target.connectorType === 'whatsapp_cloud' && attachment.type === 'audio' && attachment.caption) {
    throw httpError(400, 'WhatsApp audio messages do not support captions. Remove the text or send it as a separate message.');
  }
  const sender = outboundSenderAttribution(principal);
  const senderName = sender.name;
  const reply = await resolveReplyTarget(env, workspaceId, conversationId, target.channel_id,
    target.connectorType, form.get('replyToMessageId'));
  const now = new Date().toISOString();
  const messageId = crypto.randomUUID();
  const preview = attachment.caption || `[${attachment.type}: ${attachment.filename}]`;
  const attachmentPayload = (safeAttachment) => ({
    attachment: safeAttachment, senderName, ...(reply ? { reply } : {})
  });
  if (target.connectorType === 'telegram' || target.connectorType === 'facebook_messenger' ||
      target.connectorType === 'instagram') {
    let safeAttachment = { ...attachment };
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
          provider_message_id,status,timestamp,payload_json,workspace_id,sender_login,sender_name)
        VALUES (?1,?2,?3,?4,?5,'outbound',?6,?7,'','pending',?8,?9,?10,?11,?12)`)
        .bind(messageId, conversationId, target.contact_id, target.channel_id, target.identity_id, attachment.type, preview, now,
          JSON.stringify(attachmentPayload(safeAttachment)), workspaceId, sender.login, sender.name),
      env.DB.prepare(`UPDATE conversations SET channel_id=?3,identity_id=?4,last_message_at=?5,updated_at=?5
        WHERE conversation_id=?1 AND workspace_id=?2`)
        .bind(conversationId, workspaceId, target.channel_id, target.identity_id, now)
    ]);
    await touchIdentityBinding(env, workspaceId, target.identity_id, target.channel_id, 'outbound', conversationId, now);
    let sent;
    try {
      if (target.connectorType === 'telegram') {
        sent = await sendTelegramMedia(env, target.channel, target.channel_profile_id, file, attachment,
          reply?.channelMessageId || '');
        safeAttachment = { ...attachment, providerFileId: sent.providerFileId };
      } else if (target.connectorType === 'instagram' || target.connectorType === 'facebook_messenger') {
        // Meta Send API returns message/attachment ids, not a CDN URL. Keep a
        // durable Helixcer-side preview (inline bytes for modest images, Cache
        // API otherwise) and enrich later from echo webhook media URLs.
        const previewBytes = await file.arrayBuffer();
        const uploadFile = new File([previewBytes], attachment.filename, {
          type: attachment.mimeType || file.type || 'application/octet-stream'
        });
        sent = target.connectorType === 'instagram'
          ? await sendInstagramMedia(env, target.channel, target.channel_profile_id, uploadFile, attachment)
          : await sendFacebookMessengerMedia(env, target.channel, target.channel_profile_id, uploadFile, attachment);
        const previewCached = await cacheOutboundAttachmentPreview(workspaceId, messageId, previewBytes, attachment);
        const previewBase64 = inlineAttachmentPreviewBase64(previewBytes, attachment);
        safeAttachment = {
          ...attachment,
          ...(sent.providerAttachmentId ? { providerAttachmentId: sent.providerAttachmentId } : {}),
          ...(previewCached ? { previewCache: true } : {}),
          ...(previewBase64 ? { previewBase64 } : {})
        };
      } else {
        throw nonRetryableError('Unsupported attachment connector.');
      }
      await persistTelegramAttachmentSuccess(env, workspaceId, messageId, sent, safeAttachment, reply, senderName);
    } catch (error) {
      const failure = cleanError(error);
      let failurePersisted = false;
      try {
        await env.DB.prepare(`UPDATE messages SET status='failed',error=?2 WHERE message_id=?1 AND workspace_id=?3`)
          .bind(messageId, failure, workspaceId).run();
        failurePersisted = true;
      } catch (persistenceError) {
        console.error('attachment_failure_persist_failed', {
          messageId, workspaceId, connectorType: target.connectorType, error: cleanError(persistenceError)
        });
      }
      if (!failurePersisted) throw error;
      await auditAttachmentBestEffort(env, principal, conversationId, {
        channelId: target.channel_id, messageId, type: attachment.type, mimeType: attachment.mimeType,
        size: attachment.size, status: 'failed', senderName
      });
      const failedAssignment = await claimUnassignedConversationOnReply(env, workspaceId, conversationId, principal);
      return { message: {
        messageId, conversationId, channelId: target.channel_id, direction: 'outbound', messageType: attachment.type,
        text: preview, status: 'failed', error: failure, timestamp: now, channelMessageId: '', senderName,
        attachment: messageAttachmentView(attachment.type, attachmentPayload(safeAttachment), messageId), reply: reply || null,
        connectorType: target.connectorType, channelName: target.channel_name || '', channelProfileId: target.channel_profile_id || ''
      }, assignment: failedAssignment };
    }
    await auditAttachmentBestEffort(env, principal, conversationId, {
      channelId: target.channel_id, messageId, type: attachment.type, mimeType: attachment.mimeType, size: attachment.size,
      senderName
    });
    const sentAssignment = await claimUnassignedConversationOnReply(env, workspaceId, conversationId, principal);
    return { message: {
      messageId, conversationId, channelId: target.channel_id, direction: 'outbound', messageType: attachment.type,
      text: preview, status: sent.status, timestamp: now, channelMessageId: sent.providerMessageId, senderName,
      attachment: messageAttachmentView(attachment.type, attachmentPayload(safeAttachment), messageId), reply: reply || null,
      connectorType: target.connectorType, channelName: target.channel_name || '', channelProfileId: target.channel_profile_id || ''
    }, assignment: sentAssignment };
  }

  const providerMediaId = await uploadWhatsAppMedia(env, target.channel, file, attachment);
  const encryptedPayload = await encryptOutboundPayload({ media: { ...attachment, id: providerMediaId } },
    env.CHANNEL_CREDENTIALS_KEY, workspaceId, messageId);
  const safeAttachment = { ...attachment, providerMediaId };
  const statements = [env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
      provider_message_id,status,timestamp,payload_json,workspace_id,sender_login,sender_name)
    VALUES (?1,?2,?3,?4,?5,'outbound',?6,?7,'','pending',?8,?9,?10,?11,?12)`)
    .bind(messageId, conversationId, target.contact_id, target.channel_id, target.identity_id, attachment.type, preview,
      now, JSON.stringify(attachmentPayload(safeAttachment)), workspaceId, sender.login, sender.name),
    env.DB.prepare(`INSERT INTO outbound_payloads (message_id,workspace_id,encrypted_payload,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?4)`).bind(messageId, workspaceId, encryptedPayload, now),
    env.DB.prepare(`INSERT INTO outbox (outbox_id,message_id,attempts,max_attempts,next_attempt_at,status,last_error,created_at,updated_at,workspace_id)
      VALUES (?1,?2,0,6,?3,'pending','',?4,?4,?5)`)
      .bind(crypto.randomUUID(), messageId, now, now, workspaceId),
    env.DB.prepare(`UPDATE conversations SET channel_id=?3,identity_id=?4,last_message_at=?5,updated_at=?5
      WHERE conversation_id=?1 AND workspace_id=?2`)
      .bind(conversationId, workspaceId, target.channel_id, target.identity_id, now)
  ];
  await env.DB.batch(statements);
  await touchIdentityBinding(env, workspaceId, target.identity_id, target.channel_id, 'outbound', conversationId, now);
  await auditAttachmentBestEffort(env, principal, conversationId, {
    channelId: target.channel_id, messageId, type: attachment.type, mimeType: attachment.mimeType, size: attachment.size,
    senderName
  });
  const assignment = await claimUnassignedConversationOnReply(env, workspaceId, conversationId, principal);
  return { message: {
    messageId, conversationId, channelId: target.channel_id, direction: 'outbound', messageType: attachment.type,
    text: preview, status: 'pending', timestamp: now, channelMessageId: '', senderName,
    attachment: messageAttachmentView(attachment.type, attachmentPayload(safeAttachment), messageId), reply: reply || null,
    connectorType: target.connectorType, channelName: target.channel_name || '', channelProfileId: target.channel_profile_id || ''
  }, assignment };
}

async function persistTelegramAttachmentSuccess(env, workspaceId, messageId, sent, attachment, reply = null, senderName = '') {
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await env.DB.prepare(`UPDATE messages SET provider_message_id=?2,status=?3,payload_json=?4,error=''
        WHERE message_id=?1 AND workspace_id=?5`).bind(messageId, sent.providerMessageId, sent.status,
          JSON.stringify({
            attachment,
            ...(senderName ? { senderName } : {}),
            ...(reply ? { reply } : {})
          }), workspaceId).run();
      return true;
    } catch (error) {
      lastError = error;
    }
  }
  console.error('telegram_attachment_success_persist_failed', {
    messageId, workspaceId, error: cleanError(lastError)
  });
  return false;
}

async function auditAttachmentBestEffort(env, principal, conversationId, details) {
  try {
    await audit(env, principal, 'send_attachment', 'conversation', conversationId, details);
  } catch (error) {
    console.error('attachment_audit_failed', {
      conversationId, messageId: details?.messageId || '', error: cleanError(error)
    });
  }
}

function validateWhatsAppAttachment(file, captionValue, connectorType = 'whatsapp_cloud') {
  const mimeType = String(file.type || '').toLowerCase().split(';', 1)[0].trim();
  const types = new Map([
    ['image/jpeg', 'image'], ['image/png', 'image'], ['image/webp', 'image'],
    ['video/mp4', 'video'], ['video/3gpp', 'video'],
    ['audio/aac', 'audio'], ['audio/amr', 'audio'], ['audio/mpeg', 'audio'],
    ['audio/mp4', 'audio'], ['audio/ogg', 'audio'],
    ['application/pdf', 'document'], ['text/plain', 'document'], ['text/csv', 'document'],
    ['application/msword', 'document'],
    ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'document'],
    ['application/vnd.ms-excel', 'document'],
    ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'document'],
    ['application/vnd.ms-powerpoint', 'document'],
    ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'document']
  ]);
  const type = types.get(mimeType);
  if (!type) throw httpError(415, 'This file type is not supported for chat attachments.');
  if (connectorType === 'whatsapp_cloud' && mimeType === 'image/webp') {
    throw httpError(415, 'WhatsApp image attachments must be JPEG or PNG.');
  }
  const size = Number(file.size || 0);
  if (!Number.isFinite(size) || size <= 0) throw httpError(400, 'The attachment is empty.');
  const maximum = connectorType === 'whatsapp_cloud' && type === 'image'
    ? WHATSAPP_IMAGE_MAX_BYTES : MAX_ATTACHMENT_BYTES;
  if (size > maximum) {
    const provider = connectorType === 'telegram' ? 'Telegram'
      : connectorType === 'facebook_messenger' ? 'Messenger'
        : connectorType === 'instagram' ? 'Instagram' : 'WhatsApp';
    throw httpError(413, `${provider} ${type} attachments may not exceed ${Math.round(maximum / (1024 * 1024))} MB.`);
  }
  const rawName = String(file.name || `attachment.${mimeType.split('/')[1] || 'bin'}`)
    .replace(/[\u0000-\u001f\u007f\\/]+/g, ' ').trim();
  const filename = (rawName || 'attachment').slice(0, 240);
  const caption = captionValue === null || captionValue === undefined || String(captionValue).trim() === ''
    ? ''
    : cleanOptionalText(String(captionValue), 'Caption', MAX_ATTACHMENT_CAPTION_LENGTH);
  return { type, mimeType, size, filename, caption };
}

async function uploadWhatsAppMedia(env, channel, file, attachment) {
  const credentials = await readChannelCredentials(env, channel);
  const token = credentials.accessToken;
  const phoneNumberId = channel.config?.phoneNumberId;
  if (!token || !phoneNumberId) throw httpError(409, 'WhatsApp credentials are not configured.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const body = new FormData();
  body.set('messaging_product', 'whatsapp');
  body.set('type', attachment.mimeType);
  body.set('file', file, attachment.filename);
  const response = await fetch(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/media`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}` }, body
  });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok || !data.id) {
    throw httpError(422, `WhatsApp could not accept this attachment: ${providerError(data, response.status)}`);
  }
  return String(data.id);
}

async function uploadConversationTemplateMedia(env, workspaceId, conversationId, request) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('multipart/form-data;')) throw httpError(415, 'Content-Type must be multipart/form-data.');
  const declaredLength = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_ATTACHMENT_BYTES + 1024 * 1024) {
    throw httpError(413, 'Template media request is too large.');
  }
  let form;
  try { form = await request.formData(); } catch { throw httpError(400, 'Multipart template media is invalid.'); }
  const target = await conversationDeliveryTarget(env, workspaceId, conversationId, {
    channelId: form.get('channelId'), identityId: form.get('identityId') || form.get('contactIdentityId')
  });
  if (target.connectorType !== 'whatsapp_cloud') throw httpError(409, 'Template media is available only for WhatsApp conversations.');
  if (!target.enabled) throw httpError(409, 'The WhatsApp channel is disabled.');
  const file = form.get('file');
  if (!file || typeof file !== 'object' || typeof file.arrayBuffer !== 'function') throw httpError(400, 'A file field is required.');
  const expectedType = String(form.get('type') || '').toLowerCase();
  if (!['image', 'video', 'document'].includes(expectedType)) throw httpError(400, 'Template media type must be image, video, or document.');
  const attachment = validateWhatsAppAttachment(file, '');
  if (attachment.type !== expectedType) throw httpError(415, `The selected file is not valid ${expectedType} media.`);
  const mediaId = await uploadWhatsAppMedia(env, target.channel, file, attachment);
  return {
    ok: true, mediaId, type: attachment.type, filename: attachment.filename,
    mimeType: attachment.mimeType, size: attachment.size
  };
}

const INLINE_ATTACHMENT_PREVIEW_MAX_BYTES = 512 * 1024;

function attachmentPreviewCacheRequest(workspaceId, messageId) {
  return new Request(
    `https://attachment-preview.helixcer.internal/${encodeURIComponent(workspaceId)}/${encodeURIComponent(messageId)}`
  );
}

function inlineAttachmentPreviewBase64(bytes, attachment) {
  try {
    if (String(attachment?.type || '') !== 'image') return '';
    const body = bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : null;
    if (!body || !body.byteLength || body.byteLength > INLINE_ATTACHMENT_PREVIEW_MAX_BYTES) return '';
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < body.length; i += chunk) {
      binary += String.fromCharCode(...body.subarray(i, i + chunk));
    }
    return btoa(binary);
  } catch (error) {
    console.error('attachment_inline_preview_failed', { error: cleanError(error) });
    return '';
  }
}

function responseFromAttachmentPreviewBase64(attachment) {
  const encoded = String(attachment?.previewBase64 || '');
  if (!encoded || encoded.length > INLINE_ATTACHMENT_PREVIEW_MAX_BYTES * 2) return null;
  try {
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Response(bytes, {
      status: 200,
      headers: {
        'Content-Type': String(attachment?.mimeType || 'application/octet-stream'),
        'Content-Length': String(bytes.byteLength)
      }
    });
  } catch {
    return null;
  }
}

async function cacheOutboundAttachmentPreview(workspaceId, messageId, bytes, attachment) {
  try {
    const body = bytes instanceof ArrayBuffer ? bytes : await new Response(bytes).arrayBuffer();
    if (!body || !body.byteLength) return false;
    const response = new Response(body, {
      headers: {
        'Content-Type': String(attachment?.mimeType || 'application/octet-stream'),
        'Content-Length': String(body.byteLength),
        'Cache-Control': 'private, max-age=2592000',
        'X-Attachment-Filename': safeAttachmentFilename(attachment?.filename || 'attachment')
      }
    });
    await caches.default.put(attachmentPreviewCacheRequest(workspaceId, messageId), response);
    return true;
  } catch (error) {
    console.error('attachment_preview_cache_failed', {
      messageId, workspaceId, error: cleanError(error)
    });
    return false;
  }
}

async function streamMessageAttachment(env, workspaceId, messageId, request, url, principal = null) {
  const row = await env.DB.prepare(`SELECT m.message_id,m.message_type,m.payload_json,m.channel_id,c.connector_type,c.provider_type,
      c.config_json,c.secret_key,c.workspace_id
    FROM messages m JOIN channels c ON c.channel_id=m.channel_id AND c.workspace_id=m.workspace_id
    WHERE m.message_id=?1 AND m.workspace_id=?2`).bind(messageId, workspaceId).first();
  if (!row) throw httpError(404, 'Attachment not found.');
  if (principal) assertPrincipalChannelAccess(principal, row.channel_id);
  const attachment = safeJsonParse(row.payload_json, {})?.attachment;
  const attachmentType = String(row.message_type || '') === 'template'
    ? String(attachment?.type || '') : String(row.message_type || '');
  if (!attachment || !['image', 'video', 'audio', 'document'].includes(attachmentType)) {
    throw httpError(404, 'Attachment not found.');
  }
  const channel = {
    channelId: row.channel_id,
    connectorType: logicalConnectorType(row),
    config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key,
    workspaceId: row.workspace_id
  };
  let providerResponse;
  const range = request.headers.get('Range') || '';
  if (channel.connectorType === 'whatsapp_cloud') {
    const mediaId = String(attachment.providerMediaId || '');
    if (mediaId) {
      const credentials = await readChannelCredentials(env, channel);
      if (!credentials.accessToken) throw httpError(409, 'WhatsApp credentials are not configured.');
      const version = metaApiVersion(channel.config?.apiVersion);
      const infoResponse = await fetch(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(mediaId)}`, {
        headers: { Authorization: `Bearer ${credentials.accessToken}` }
      });
      const info = safeJsonParse(await infoResponse.text(), {});
      if (!infoResponse.ok || !info.url) throw httpError(502, `WhatsApp media is unavailable: ${providerError(info, infoResponse.status)}`);
      const mediaUrl = new URL(String(info.url));
      if (mediaUrl.protocol !== 'https:' || !isMetaMediaHost(mediaUrl.hostname)) throw httpError(502, 'WhatsApp returned an invalid media location.');
      providerResponse = await fetch(mediaUrl, { headers: {
        Authorization: `Bearer ${credentials.accessToken}`, ...(range ? { Range: range } : {})
      } });
    } else {
      // Template header documents often store a public HTTPS link instead of a
      // Meta media id. Fetch server-side so the inbox PDF preview is same-origin
      // (browser fetch of third-party CDNs fails CORS with "Failed to fetch").
      const externalUrl = safeStoredExternalMediaUrl(attachment.externalUrl);
      if (!externalUrl) throw httpError(410, 'This WhatsApp attachment is no longer available.');
      providerResponse = await fetchExternalAttachmentMedia(env, workspaceId, externalUrl, {
        range,
        accept: attachmentType === 'document' ? 'application/pdf,*/*' : '*/*',
        userAgent: request.headers.get('User-Agent') || 'Mozilla/5.0'
      });
    }
  } else if (channel.connectorType === 'telegram') {
    const fileId = String(attachment.providerFileId || '');
    if (!fileId) throw httpError(410, 'This Telegram attachment is no longer available.');
    const credentials = await readChannelCredentials(env, channel);
    if (!credentials.botToken) throw httpError(409, 'Telegram credentials are not configured.');
    const infoResponse = await fetch(`https://api.telegram.org/bot${credentials.botToken}/getFile?file_id=${encodeURIComponent(fileId)}`);
    const info = safeJsonParse(await infoResponse.text(), {});
    if (!infoResponse.ok || info.ok === false || !info.result?.file_path) {
      throw httpError(502, `Telegram media is unavailable: ${providerError(info, infoResponse.status)}`);
    }
    const filePath = String(info.result.file_path);
    if (!/^[A-Za-z0-9_./-]{1,500}$/.test(filePath) || filePath.includes('..')) throw httpError(502, 'Telegram returned an invalid media location.');
    providerResponse = await fetch(`https://api.telegram.org/file/bot${credentials.botToken}/${filePath}`, {
      headers: range ? { Range: range } : {}
    });
  } else if (channel.connectorType === 'facebook_messenger' || channel.connectorType === 'instagram') {
    // Prefer Helixcer-held bytes first. Meta CDN URLs from echoes are a fallback
    // and are fetched server-side because browser hotlinks often break for Messenger.
    if (attachment.previewCache) {
      const cached = await caches.default.match(attachmentPreviewCacheRequest(workspaceId, messageId));
      if (cached?.body) providerResponse = cached;
    }
    if (!providerResponse) {
      const inline = responseFromAttachmentPreviewBase64(attachment);
      if (inline?.body) providerResponse = inline;
    }
    if (!providerResponse) {
      const externalUrl = safeStoredExternalMediaUrl(attachment.externalUrl);
      if (!externalUrl) throw httpError(410, 'This attachment preview is no longer available.');
      // Meta's messaging CDN can return a 200 HTML login/interstitial page
      // to a headerless Worker fetch, even while the signed media URL works
      // in a browser. Preserve the requesting browser's user-agent only;
      // never forward its cookies or Helixcer authorization to Meta.
      providerResponse = await fetchExternalAttachmentMedia(env, workspaceId, externalUrl, {
        range,
        accept: attachmentType === 'image' ? 'image/*' : '*/*',
        userAgent: request.headers.get('User-Agent') || 'Mozilla/5.0'
      });
    }
  } else {
    throw httpError(409, 'This provider does not expose protected attachment previews.');
  }
  if (!providerResponse.ok || !providerResponse.body) throw httpError(502, 'The provider could not return this attachment.');
  const providerMime = String(providerResponse.headers.get('Content-Type') || '').toLowerCase().split(';', 1)[0].trim();
  if (providerMime === 'text/html' || providerMime === 'application/xhtml+xml') {
    throw httpError(502, 'The media provider returned a web page instead of the attachment. Please retry the preview.');
  }
  const filename = safeAttachmentFilename(attachment.filename || `${attachmentType}-attachment`);
  const requestedDownload = url.searchParams.get('download') === '1';
  let mimeType = safeInlineAttachmentMime(attachmentType, attachment.mimeType, providerResponse.headers.get('Content-Type'));
  if (!mimeType && attachmentType === 'document' && /\.pdf$/i.test(filename)) mimeType = 'application/pdf';
  // Serve PDFs inline so authenticated preview fetch + blob viewers get a PDF type.
  const inline = !requestedDownload && Boolean(mimeType);
  const headers = new Headers({
    'Content-Type': mimeType || 'application/octet-stream',
    'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${filename}"`,
    'Cache-Control': 'private, max-age=300',
    'Content-Security-Policy': "default-src 'none'; sandbox",
    'X-Content-Type-Options': 'nosniff'
  });
  const length = providerResponse.headers.get('Content-Length');
  if (length) headers.set('Content-Length', length);
  for (const name of ['Accept-Ranges', 'Content-Range']) {
    const value = providerResponse.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(providerResponse.body, { status: providerResponse.status, headers });
}

function isMetaMediaHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  return host === 'lookaside.fbsbx.com' || host.endsWith('.fbcdn.net') || host === 'facebook.com' || host.endsWith('.facebook.com');
}

async function fetchExternalAttachmentMedia(env, workspaceId, externalUrl, {
  range = '',
  accept = '*/*',
  userAgent = 'Mozilla/5.0'
} = {}) {
  // TallyPrime invoice PDFs use signed Helixcer voucher-media URLs. Workers cannot
  // reliably self-fetch api.chat.helixcer.com, which produced inbox preview 502s.
  // Read the PDF from R2 for the owning workspace instead.
  const voucher = await loadVoucherMediaForWorkspace(env, workspaceId, externalUrl);
  if (voucher) return voucher;
  return fetch(externalUrl, {
    headers: {
      ...(range ? { Range: range } : {}),
      Accept: accept,
      'User-Agent': userAgent
    },
    redirect: 'follow',
    referrerPolicy: 'no-referrer'
  });
}

function safeInlineAttachmentMime(messageType, storedMime, providerMime) {
  const candidate = String(storedMime || providerMime || '').toLowerCase().split(';', 1)[0].trim();
  const allowed = {
    image: new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
    video: new Set(['video/mp4', 'video/3gpp', 'video/webm']),
    audio: new Set(['audio/aac', 'audio/amr', 'audio/mpeg', 'audio/mp4', 'audio/ogg']),
    document: new Set(['application/pdf'])
  };
  return allowed[String(messageType || '')]?.has(candidate) ? candidate : '';
}

function safeAttachmentFilename(value) {
  return String(value || 'attachment').replace(/[^\x20-\x7e]+/g, '_').replace(/["\\/]+/g, '_').trim().slice(0, 180) || 'attachment';
}

function messageAttachmentView(messageType, payload, messageId = '') {
  const value = payload?.attachment;
  if (!value || typeof value !== 'object') return null;
  const isTemplate = String(messageType || '') === 'template';
  const type = isTemplate ? String(value.type || '') : String(messageType || '');
  if (!['image', 'video', 'audio', 'document'].includes(type)) return null;
  const externalUrl = safeStoredExternalMediaUrl(value.externalUrl);
  const previewCache = value.previewCache === true;
  const hasInlinePreview = Boolean(String(value.previewBase64 || '').trim());
  const available = Boolean(
    value.providerMediaId || value.providerFileId || externalUrl || previewCache || hasInlinePreview
  );
  // Always proxy through Helixcer when we have a message id — including template
  // header media with public HTTPS links — so PDF preview can fetch same-origin
  // with the session cookie. Direct CDN links break browser fetch (CORS).
  const useProxy = Boolean(messageId) && available && (
    value.providerMediaId || value.providerFileId || previewCache || hasInlinePreview || Boolean(externalUrl)
  );
  return {
    type,
    filename: String(value.filename || ''),
    mimeType: String(value.mimeType || ''),
    size: Number(value.size || 0),
    caption: String(value.caption || ''),
    available,
    external: Boolean(externalUrl) && !useProxy,
    url: useProxy
      ? `/api/messages/${encodeURIComponent(messageId)}/attachment`
      : (externalUrl || (available && messageId ? `/api/messages/${encodeURIComponent(messageId)}/attachment` : ''))
  };
}

function safeStoredExternalMediaUrl(value) {
  if (!value) return '';
  try {
    validatePublicHttpsMediaUrl(value, 'stored template media');
    return new URL(String(value)).toString();
  } catch { return ''; }
}

async function sendOrQueue(env, messageId) {
  if (['paused', 'cancelled'].includes(await campaignDispatchState(env, messageId))) return;
  const queued = await env.DB.prepare('SELECT outbox_id,status FROM outbox WHERE message_id=?1').bind(messageId).first();
  if (queued) {
    const claimed = await env.DB.prepare("UPDATE outbox SET status='processing',updated_at=?2 WHERE message_id=?1 AND status='pending'")
      .bind(messageId, new Date().toISOString()).run();
    if (!claimed.meta?.changes) return;
  }
  const beforeSend = await env.DB.prepare('SELECT workspace_id,status FROM messages WHERE message_id=?1').bind(messageId).first();
  if (beforeSend && isTerminalProviderStatus(beforeSend.status)) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM outbox WHERE message_id=?1').bind(messageId),
      env.DB.prepare('DELETE FROM outbound_payloads WHERE message_id=?1').bind(messageId)
    ]);
    return;
  }
  try {
    await markMessageSent(env, messageId, await dispatchOutbound(env, messageId));
  } catch (error) {
    const message = await env.DB.prepare(`SELECT workspace_id,conversation_id,status,provider_message_id
      FROM messages WHERE message_id=?1`).bind(messageId).first();
    if (!message) throw error;
    if (isTerminalProviderStatus(message.status)) {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM outbox WHERE message_id=?1').bind(messageId),
        env.DB.prepare('DELETE FROM outbound_payloads WHERE message_id=?1').bind(messageId)
      ]);
      return;
    }
    if (error?.retryable === false) {
      await env.DB.batch([
        env.DB.prepare("UPDATE messages SET status='failed',error=?2 WHERE message_id=?1").bind(messageId, cleanError(error)),
        env.DB.prepare('DELETE FROM outbox WHERE message_id=?1').bind(messageId),
        env.DB.prepare('DELETE FROM outbound_payloads WHERE message_id=?1').bind(messageId)
      ]);
      await broadcastMessageStatusChanges(env, message.workspace_id, [{
        messageId, conversationId: message.conversation_id, status: 'failed', error: cleanError(error),
        channelMessageId: String(message.provider_message_id || '')
      }]);
      return;
    }
    const now = new Date();
    const next = new Date(now.getTime() + 30000).toISOString();
    await env.DB.batch([
      env.DB.prepare("UPDATE messages SET status='retrying',error=?2 WHERE message_id=?1").bind(messageId, cleanError(error)),
      env.DB.prepare(`INSERT INTO outbox (outbox_id,message_id,attempts,next_attempt_at,last_error,created_at,updated_at,workspace_id)
        VALUES (?1,?2,0,?3,?4,?5,?5,?6)
        ON CONFLICT(message_id) DO UPDATE SET status='pending',next_attempt_at=excluded.next_attempt_at,
          last_error=excluded.last_error,updated_at=excluded.updated_at`)
        .bind(crypto.randomUUID(), messageId, next, cleanError(error), now.toISOString(), message.workspace_id)
    ]);
    await broadcastMessageStatusChanges(env, message.workspace_id, [{
      messageId, conversationId: message.conversation_id, status: 'retrying', error: cleanError(error),
      channelMessageId: String(message.provider_message_id || '')
    }]);
  }
}

async function dispatchOutbound(env, messageId) {
  const campaignState = await campaignDispatchState(env, messageId);
  if (campaignState === 'paused' || campaignState === 'cancelled') {
    throw Object.assign(new Error('Campaign is ' + campaignState), { campaignHeld: true, campaignState });
  }
  const row = await env.DB.prepare(`SELECT m.*,c.name AS channel_name,c.config_json,c.connector_type,c.provider_type,c.secret_key,c.enabled,
      COALESCE(b.scoped_profile_id,'') AS channel_profile_id,
      COALESCE(NULLIF(m.identity_id,''),NULLIF(cv.identity_id,''),'') AS delivery_identity_id,cv.contact_id
      FROM messages m JOIN channels c ON c.channel_id=m.channel_id
      AND c.workspace_id=m.workspace_id JOIN conversations cv ON cv.conversation_id=m.conversation_id AND cv.workspace_id=m.workspace_id
      LEFT JOIN channel_identity_bindings b ON b.workspace_id=m.workspace_id
        AND b.identity_id=COALESCE(NULLIF(m.identity_id,''),NULLIF(cv.identity_id,''),'')
        AND b.channel_id=m.channel_id AND b.active=1
      WHERE m.message_id=?1`).bind(messageId).first();
  if (!row) throw new Error('Outbound message not found.');
  // Ambiguous legacy conversations intentionally keep an empty identity_id.
  // Never guess a destination from the first legacy channel_identity: queued
  // or retried messages must fail closed until migration resolves the identity.
  if (!row.delivery_identity_id) throw nonRetryableError('Outbound identity is unresolved.');
  if (!row.channel_profile_id) throw nonRetryableError('Outbound channel route is unavailable.');
  if (!row.enabled) throw new Error('Channel is disabled.');
  const channel = {
    channelId: row.channel_id,
    name: row.channel_name || '',
    workspaceId: row.workspace_id,
    connectorType: logicalConnectorType(row),
    config: safeJsonParse(row.config_json, {}),
    secretKey: row.secret_key
  };
  assertManagedOutboundVerified(channel);
  const messagePayload = safeJsonParse(row.payload_json, {});
  const replyChannelMessageId = String(messagePayload?.reply?.channelMessageId || '');
  let result;
  if (channel.connectorType === 'whatsapp_cloud' && row.message_type === 'template') {
    const stored = await env.DB.prepare(`SELECT encrypted_payload FROM outbound_payloads
      WHERE message_id=?1 AND workspace_id=?2`).bind(messageId, row.workspace_id).first();
    if (!stored?.encrypted_payload) throw nonRetryableError('The encrypted template payload is unavailable.');
    let outbound;
    try {
      outbound = await decryptOutboundPayload(stored.encrypted_payload, env.CHANNEL_CREDENTIALS_KEY, row.workspace_id, messageId);
    } catch {
      throw nonRetryableError('The encrypted template payload could not be decrypted.');
    }
    result = await sendWhatsAppTemplate(env, channel, row.channel_profile_id, outbound.template, messageId);
  } else if (channel.connectorType === 'whatsapp_cloud' && row.message_type === 'payment_request') {
    const stored = await env.DB.prepare(`SELECT encrypted_payload FROM outbound_payloads
      WHERE message_id=?1 AND workspace_id=?2`).bind(messageId, row.workspace_id).first();
    if (!stored?.encrypted_payload) throw nonRetryableError('The encrypted payment request payload is unavailable.');
    let outbound;
    try {
      outbound = await decryptOutboundPayload(stored.encrypted_payload, env.CHANNEL_CREDENTIALS_KEY, row.workspace_id, messageId);
    } catch {
      throw nonRetryableError('The encrypted payment request payload could not be decrypted.');
    }
    result = await sendWhatsAppPaymentRequest(env, channel, row.channel_profile_id, outbound.paymentRequest, messageId);
  } else if (channel.connectorType === 'whatsapp_cloud' && row.message_type === 'interactive_list') {
    const stored = await env.DB.prepare(`SELECT encrypted_payload FROM outbound_payloads
      WHERE message_id=?1 AND workspace_id=?2`).bind(messageId, row.workspace_id).first();
    if (!stored?.encrypted_payload) throw nonRetryableError('The encrypted interactive list payload is unavailable.');
    let outbound;
    try {
      outbound = await decryptOutboundPayload(stored.encrypted_payload, env.CHANNEL_CREDENTIALS_KEY, row.workspace_id, messageId);
    } catch {
      throw nonRetryableError('The encrypted interactive list payload could not be decrypted.');
    }
    result = await sendWhatsAppInteractiveList(env, channel, row.channel_profile_id, outbound.interactiveList, messageId);
  } else if (channel.connectorType === 'whatsapp_cloud' && ['image', 'video', 'audio', 'document'].includes(row.message_type)) {
    const stored = await env.DB.prepare(`SELECT encrypted_payload FROM outbound_payloads
      WHERE message_id=?1 AND workspace_id=?2`).bind(messageId, row.workspace_id).first();
    if (!stored?.encrypted_payload) throw nonRetryableError('The encrypted attachment payload is unavailable.');
    let outbound;
    try {
      outbound = await decryptOutboundPayload(stored.encrypted_payload, env.CHANNEL_CREDENTIALS_KEY, row.workspace_id, messageId);
    } catch {
      throw nonRetryableError('The encrypted attachment payload could not be decrypted.');
    }
    result = await sendWhatsAppMedia(env, channel, row.channel_profile_id, outbound.media, messageId, replyChannelMessageId);
  } else if (channel.connectorType === 'whatsapp_cloud') {
    result = await sendWhatsApp(env, channel, row.channel_profile_id, row.text, replyChannelMessageId, messageId);
  } else if (channel.connectorType === 'telegram') {
    result = await sendTelegram(env, channel, row.channel_profile_id, row.text, replyChannelMessageId);
  } else if (channel.connectorType === 'instagram') result = await sendInstagram(env, channel, row.channel_profile_id, row.text);
  else if (channel.connectorType === 'facebook_messenger') {
    result = await sendFacebookMessenger(env, channel, row.channel_profile_id, row.text);
  }
  else if (channel.connectorType === 'google_reviews') {
    if (row.message_type && row.message_type !== 'text') {
      throw nonRetryableError('Google Reviews only supports text replies.');
    }
    const priorReply = await env.DB.prepare(`SELECT message_id FROM messages
      WHERE workspace_id=?1 AND conversation_id=?2 AND channel_id=?3
        AND direction='outbound' AND message_id<>?4
        AND status IN ('submitted','sent','delivered','read')
      LIMIT 1`)
      .bind(row.workspace_id, row.conversation_id, row.channel_id, messageId).first();
    if (priorReply) {
      throw nonRetryableError('Only one reply can be sent for a Google review.');
    }
    result = await sendGoogleReviewReply(env, channel, row.channel_profile_id, row.text);
  }
  else if (channel.connectorType === 'amazon_in_seller') {
    if (row.message_type && row.message_type !== 'text') {
      throw nonRetryableError('Amazon India Seller only supports text replies.');
    }
    result = await sendAmazonInSellerEmail(env, channel, row);
  }
  else if (channel.connectorType === 'generic_http') result = await sendGeneric(env, channel, row);
  else if (channel.connectorType === 'web_chat') result = { status: 'sent', providerMessageId: row.message_id, httpStatus: 200 };
  else throw new Error(`Outbound connector ${channel.connectorType} is not implemented yet.`);
  return { ...result, workspaceId: row.workspace_id };
}

function assertManagedOutboundVerified(channel) {
  if (!MANAGED_CONNECTORS.has(channel.connectorType)) return;
  const config = channel.config || {};
  const verifiedAt = String(config.credentialsVerifiedAt || '').trim();
  const verifiedProviderId = String(
    config.verifiedProviderId
    || (channel.connectorType === 'amazon_in_seller' ? config.inboundEmail : '')
    || ''
  ).trim();
  if (!verifiedAt || !verifiedProviderId) {
    throw nonRetryableError('Channel credentials must be verified before sending messages.');
  }
  const configuredProviderId = channel.connectorType === 'whatsapp_cloud'
    ? String(config.phoneNumberId || '').trim()
    : channel.connectorType === 'instagram'
      ? String(config.instagramAccountId || '').trim()
      : channel.connectorType === 'facebook_messenger'
        ? String(config.pageId || '').trim()
        : channel.connectorType === 'google_reviews'
          ? String(config.locationId || '').trim()
          : '';
  if (configuredProviderId && configuredProviderId !== verifiedProviderId) {
    throw nonRetryableError('The verified provider identity does not match the channel configuration.');
  }
}

async function sendAmazonInSellerEmail(env, channel, row) {
  const recipient = extractEmailLocalPart(row.channel_profile_id);
  if (!recipient || !recipient.includes('@')) {
    throw nonRetryableError('Buyer email address is invalid for Amazon India Seller.');
  }
  const bodyText = String(row.text || '').trim();
  if (!bodyText) {
    throw nonRetryableError('Message text is required to reply via Amazon India Seller.');
  }
  const fromAddress = amazonInSellerMailbox(env, channel.channelId);
  const domain = amazonInSellerEmailDomain(env);

  const lastInbound = await env.DB.prepare(`SELECT payload_json, provider_message_id FROM messages
    WHERE workspace_id=?1 AND conversation_id=?2 AND channel_id=?3 AND direction='inbound'
    ORDER BY rowid DESC LIMIT 1`)
    .bind(row.workspace_id, row.conversation_id, row.channel_id).first();
  const inboundPayload = safeJsonParse(lastInbound?.payload_json, {});
  const originalSubject = String(inboundPayload?.subject || '').replace(/[\r\n]+/g, ' ').trim();
  const subject = originalSubject
    ? (/^re:/i.test(originalSubject) ? originalSubject : `Re: ${originalSubject}`)
    : `Message from ${String(channel.name || 'Seller').trim() || 'Seller'}`;

  const rawReplyMsgId = String(inboundPayload?.messageId || lastInbound?.provider_message_id || '')
    .replace(/[\r\n]+/g, '')
    .trim();
  const replyMessageId = rawReplyMsgId
    ? (rawReplyMsgId.startsWith('<') && rawReplyMsgId.endsWith('>') ? rawReplyMsgId : `<${rawReplyMsgId.replace(/^<+|>+$/g, '')}>`)
    : '';
  const headers = replyMessageId
    ? { 'In-Reply-To': replyMessageId, References: replyMessageId }
    : null;

  try {
    const delivered = await sendChannelEmail(env, {
      from: fromAddress,
      fromName: String(channel.name || '').trim(),
      to: recipient,
      replyTo: fromAddress,
      subject,
      text: bodyText,
      headers
    });
    return {
      status: 'sent',
      providerMessageId: String(delivered?.messageId || row.message_id || ''),
      httpStatus: 200
    };
  } catch (error) {
    const detail = String(error?.message || error || '').trim();
    const code = String(error?.code || '').trim();
    if (
      code === 'email_not_configured'
      || /E_SENDER_NOT_VERIFIED|E_DESTINATION_NOT_VERIFIED|E_RECIPIENT_NOT_ALLOWED|sender.*not.*verif|domain.*not.*(?:verif|enabled|onboard)|not authorized to send|not a verified address|destination address is not|recipient.*not.*verif/i.test(`${code} ${detail}`)
    ) {
      throw nonRetryableError(
        `Email sending is not enabled for ${domain} in Cloudflare. Enable Email Sending for ${domain} in Cloudflare Dashboard (Email -> Email Service -> Email Sending), then send a new message.`
      );
    }
    const err = new Error(`Amazon India Seller email send failed: ${detail.slice(0, 300) || 'Unknown error'}`);
    err.retryable = /429|5\d\d|E_RATE_LIMIT|E_TEMPORARY|timeout|temporar/i.test(`${code} ${detail}`);
    throw err;
  }
}

async function sendWhatsApp(env, channel, recipient, text, replyChannelMessageId = '', messageId = '') {
  const credentials = await readChannelCredentials(env, channel);
  const token = credentials.accessToken;
  const phoneNumberId = channel.config?.phoneNumberId;
  if (!token || !phoneNumberId) throw nonRetryableError('WhatsApp credentials are not configured.');
  const normalizedRecipient = normalizeWhatsAppRecipient(recipient);
  const version = metaApiVersion(channel.config?.apiVersion);
  const body = {
    messaging_product: 'whatsapp', recipient_type: 'individual', to: normalizedRecipient,
    type: 'text', text: { preview_url: false, body: text },
    ...(replyChannelMessageId ? { context: { message_id: String(replyChannelMessageId) } } : {}),
    ...(messageId ? { biz_opaque_callback_data: String(messageId).slice(0, 512) } : {})
  };
  const response = await fetch(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const raw = await response.text();
  const data = safeJsonParse(raw, {});
  if (!response.ok) {
    const code = data?.error?.code ? ` (${data.error.code})` : '';
    const providerMessage = String(data?.error?.message || `HTTP ${response.status}`).slice(0, 300);
    const error = new Error(`WhatsApp API${code}: ${providerMessage}`);
    error.retryable = isRetryableWhatsAppStatus(response.status);
    throw error;
  }
  return { status: 'submitted', providerMessageId: data.messages?.[0]?.id || '', httpStatus: response.status };
}

async function sendWhatsAppTemplate(env, channel, recipient, template, messageId) {
  const credentials = await readChannelCredentials(env, channel);
  const token = credentials.accessToken;
  const phoneNumberId = channel.config?.phoneNumberId;
  if (!token || !phoneNumberId) throw nonRetryableError('WhatsApp credentials are not configured.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const body = buildWhatsAppTemplatePayload(recipient, template, messageId);
  const response = await fetch(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const code = data?.error?.code ? ` (${data.error.code})` : '';
    const providerMessage = String(data?.error?.message || `HTTP ${response.status}`).slice(0, 300);
    const error = new Error(`WhatsApp API${code}: ${providerMessage}`);
    error.retryable = isRetryableWhatsAppStatus(response.status);
    throw error;
  }
  return { status: 'submitted', providerMessageId: data.messages?.[0]?.id || '', httpStatus: response.status };
}

async function sendWhatsAppPaymentRequest(env, channel, recipient, paymentRequest, messageId) {
  const credentials = await readChannelCredentials(env, channel);
  const token = credentials.accessToken;
  const phoneNumberId = channel.config?.phoneNumberId;
  if (!token || !phoneNumberId) throw nonRetryableError('WhatsApp credentials are not configured.');
  let request = validatePaymentRequestInput(paymentRequest);
  const matchedConfig = findActivePaymentConfiguration(
    await fetchWhatsAppPaymentConfigurations(env, channel, credentials),
    request.configurationName
  );
  if (!matchedConfig) {
    throw nonRetryableError(`Payment configuration "${request.configurationName}" is not Active on this WhatsApp Business Account.`);
  }
  request = {
    ...request,
    configurationName: matchedConfig.configurationName,
    providerType: matchedConfig.providerType || matchedConfig.providerName || request.providerType
  };
  const interactive = buildWhatsAppPaymentInteractive(request);
  const version = metaApiVersion(channel.config?.apiVersion);
  const body = buildWhatsAppPaymentMessagePayload(
    normalizeWhatsAppRecipient(recipient),
    interactive,
    messageId
  );
  const response = await fetch(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const code = data?.error?.code ? ` (${data.error.code})` : '';
    const providerMessage = String(data?.error?.message || `HTTP ${response.status}`).slice(0, 300);
    const error = new Error(`WhatsApp API${code}: ${providerMessage}`);
    error.retryable = isRetryableWhatsAppStatus(response.status);
    throw error;
  }
  return { status: 'submitted', providerMessageId: data.messages?.[0]?.id || '', httpStatus: response.status };
}

async function sendWhatsAppInteractiveList(env, channel, recipient, interactiveList, messageId) {
  const credentials = await readChannelCredentials(env, channel);
  const token = credentials.accessToken;
  const phoneNumberId = channel.config?.phoneNumberId;
  if (!token || !phoneNumberId) throw nonRetryableError('WhatsApp credentials are not configured.');
  // Rows were already filtered when the outbound message was created; do not re-apply ifMode here.
  const built = buildWhatsAppInteractiveList({
    ...(interactiveList || {}),
    rows: Array.isArray(interactiveList?.rows)
      ? interactiveList.rows.map((row) => ({ ...row, ifMode: 'any', ifValue: '' }))
      : []
  }, '');
  if (!built?.interactive) throw nonRetryableError('The interactive list payload is invalid.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const body = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: normalizeWhatsAppRecipient(recipient),
    type: 'interactive',
    interactive: built.interactive,
    ...(messageId ? { biz_opaque_callback_data: String(messageId).slice(0, 512) } : {})
  };
  const response = await fetch(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const code = data?.error?.code ? ` (${data.error.code})` : '';
    const providerMessage = String(data?.error?.message || `HTTP ${response.status}`).slice(0, 300);
    const error = new Error(`WhatsApp API${code}: ${providerMessage}`);
    error.retryable = isRetryableWhatsAppStatus(response.status);
    throw error;
  }
  return { status: 'submitted', providerMessageId: data.messages?.[0]?.id || '', httpStatus: response.status };
}

async function sendWhatsAppMedia(env, channel, recipient, media, messageId, replyChannelMessageId = '') {
  const credentials = await readChannelCredentials(env, channel);
  const token = credentials.accessToken;
  const phoneNumberId = channel.config?.phoneNumberId;
  if (!token || !phoneNumberId) throw nonRetryableError('WhatsApp credentials are not configured.');
  const type = String(media?.type || '');
  if (!['image', 'video', 'audio', 'document'].includes(type) || !media?.id) {
    throw nonRetryableError('The WhatsApp attachment payload is invalid.');
  }
  const item = { id: String(media.id) };
  if (type !== 'audio' && media.caption) item.caption = String(media.caption).slice(0, MAX_ATTACHMENT_CAPTION_LENGTH);
  if (type === 'document' && media.filename) item.filename = String(media.filename).slice(0, 240);
  const version = metaApiVersion(channel.config?.apiVersion);
  const body = {
    messaging_product: 'whatsapp', recipient_type: 'individual',
    to: normalizeWhatsAppRecipient(recipient), type, [type]: item,
    biz_opaque_callback_data: String(messageId).slice(0, 512),
    ...(replyChannelMessageId ? { context: { message_id: String(replyChannelMessageId) } } : {})
  };
  const response = await fetch(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(phoneNumberId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const code = data?.error?.code ? ` (${data.error.code})` : '';
    const providerMessage = String(data?.error?.message || `HTTP ${response.status}`).slice(0, 300);
    const error = new Error(`WhatsApp API${code}: ${providerMessage}`);
    error.retryable = isRetryableWhatsAppStatus(response.status);
    throw error;
  }
  return {
    status: 'submitted', providerMessageId: data.messages?.[0]?.id || '', httpStatus: response.status,
    attachment: {
      type, filename: String(media.filename || ''), mimeType: String(media.mimeType || ''),
      size: Number(media.size || 0), caption: String(media.caption || ''), providerMediaId: String(media.id)
    }
  };
}

async function sendGeneric(env, channel, row) {
  const cfg = channel.config || {};
  assertAllowedHttpsEndpoint(cfg.endpoint, cfg.allowedHosts || []);
  const method = String(cfg.method || 'POST').toUpperCase();
  if (!['POST', 'PUT', 'PATCH'].includes(method)) throw new Error('Generic connector method is not allowed.');
  const context = {
    recipient: { channelProfileId: row.channel_profile_id }, message: { messageId: row.message_id, text: row.text },
    conversation: { conversationId: row.conversation_id, contactId: row.contact_id }, channel: { channelId: row.channel_id }
  };
  const prefix = secretPrefix(channel.secretKey);
  const resolver = name => env[`${prefix}_${secretPrefix(name)}`];
  const headers = resolveTemplate(cfg.headers || { 'Content-Type': 'application/json' }, context, resolver);
  const body = resolveTemplate(cfg.bodyTemplate || { to: '{{recipient.channelProfileId}}', text: '{{message.text}}' }, context, resolver);
  const response = await fetch(cfg.endpoint, { method, headers, body: JSON.stringify(body), redirect: 'manual' });
  if (response.status >= 300 && response.status < 400) throw new Error('Provider redirects are not allowed for generic connectors.');
  const raw = await response.text();
  const data = safeJsonParse(raw, {});
  if (!response.ok) throw new Error(`Provider API HTTP ${response.status}: ${raw.slice(0, 500)}`);
  const mapping = cfg.responseMapping || {};
  return {
    status: mapping.status ? getPath(data, mapping.status) || 'submitted' : 'submitted',
    providerMessageId: mapping.providerMessageId ? getPath(data, mapping.providerMessageId) || '' : '',
    httpStatus: response.status
  };
}

async function sendTelegram(env, channel, chatId, text, replyChannelMessageId = '') {
  const credentials = await readChannelCredentials(env, channel);
  const token = credentials.botToken;
  if (!token) throw nonRetryableError('Telegram bot token is not configured.');
  const body = { chat_id: chatId, text };
  if (replyChannelMessageId) body.reply_parameters = { message_id: Number(replyChannelMessageId) };
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const raw = await response.text();
  const data = safeJsonParse(raw, {});
  if (!response.ok || data.ok === false) {
    const error = new Error(`Telegram API: ${providerError(data, response.status)}`);
    error.retryable = isRetryableProviderStatus(response.status);
    throw error;
  }
  return { status: 'sent', providerMessageId: String(data.result?.message_id || ''), httpStatus: response.status };
}

async function sendTelegramMedia(env, channel, chatId, file, attachment, replyChannelMessageId = '') {
  const credentials = await readChannelCredentials(env, channel);
  const token = credentials.botToken;
  if (!token) throw nonRetryableError('Telegram bot token is not configured.');
  const telegramPhoto = attachment.type === 'image' &&
    ['image/jpeg', 'image/png'].includes(attachment.mimeType) && attachment.size <= TELEGRAM_PHOTO_MAX_BYTES;
  const voice = attachment.type === 'audio' && attachment.mimeType === 'audio/ogg';
  const method = telegramPhoto ? 'sendPhoto'
    : attachment.type === 'video' ? 'sendVideo'
      : voice ? 'sendVoice' : attachment.type === 'audio' ? 'sendAudio' : 'sendDocument';
  const field = telegramPhoto ? 'photo'
    : attachment.type === 'video' ? 'video' : voice ? 'voice' : attachment.type === 'audio' ? 'audio' : 'document';
  const body = new FormData();
  body.set('chat_id', String(chatId));
  if (replyChannelMessageId) body.set('reply_parameters', JSON.stringify({ message_id: Number(replyChannelMessageId) }));
  body.set(field, file, attachment.filename);
  if (attachment.caption) body.set('caption', attachment.caption);
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', body });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok || data.ok === false) {
    const error = new Error(`Telegram API: ${providerError(data, response.status)}`);
    error.retryable = isRetryableProviderStatus(response.status);
    throw error;
  }
  const sent = data.result || {};
  const providerFileId = telegramPhoto
    ? String(sent.photo?.at?.(-1)?.file_id || '')
    : String((voice ? sent.voice : sent[attachment.type])?.file_id || sent.document?.file_id || '');
  return {
    status: 'sent', providerMessageId: String(sent.message_id || ''), providerFileId,
    httpStatus: response.status
  };
}

async function sendInstagram(env, channel, recipient, text) {
  const credentials = await readChannelCredentials(env, channel);
  const accountId = String(channel.config?.instagramAccountId || '');
  if (!credentials.accessToken || !accountId) throw nonRetryableError('Instagram credentials are not configured.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const graphHost = instagramGraphApiHost(channel);
  const response = await fetch(`${graphHost}/${encodeURIComponent(version)}/${encodeURIComponent(accountId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${credentials.accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient: { id: String(recipient) }, message: { text } })
  });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const error = new Error(`Instagram API: ${providerError(data, response.status)}`);
    error.retryable = isRetryableProviderStatus(response.status);
    throw error;
  }
  return {
    status: 'submitted',
    providerMessageId: String(data.message_id || data.id || ''),
    httpStatus: response.status
  };
}

async function sendGoogleReviewReply(env, channel, channelProfileId, text) {
  const accountId = String(channel.config?.accountId || '').trim();
  const locationId = String(channel.config?.locationId || '').trim();
  const reviewId = googleReviewIdFromChannelProfile(channelProfileId);
  const comment = String(text || '').trim();
  if (!accountId || !locationId) {
    throw nonRetryableError('Google Reviews location is not configured.');
  }
  if (!reviewId) throw nonRetryableError('Google review ID is missing for this conversation.');
  if (!comment) throw nonRetryableError('Google review reply text is required.');
  try {
    const reply = await withGoogleReviewsAccessToken(env, channel, (accessToken) => (
      updateGoogleBusinessReviewReply(accessToken, accountId, locationId, reviewId, comment)
    ));
    return {
      status: 'sent',
      providerMessageId: `review-reply:${reviewId}`,
      httpStatus: reply.httpStatus || 200
    };
  } catch (error) {
    const status = Number(error?.status) || 0;
    if (status === 400 || status === 401 || status === 403 || status === 404 || status === 409) {
      throw nonRetryableError(error.message || 'Google review reply failed.');
    }
    const retryable = Object.assign(
      new Error(error.message || 'Google review reply failed.'),
      { retryable: true, status: status || 502 }
    );
    throw retryable;
  }
}

async function sendInstagramMedia(env, channel, recipient, file, attachment) {
  const credentials = await readChannelCredentials(env, channel);
  const accountId = String(channel.config?.instagramAccountId || '');
  if (!credentials.accessToken || !accountId) throw nonRetryableError('Instagram credentials are not configured.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const type = attachment.type === 'document' ? 'file' : attachment.type;
  if (!['image', 'video', 'audio', 'file'].includes(type)) {
    throw nonRetryableError('This attachment type is not supported for Instagram.');
  }
  const body = new FormData();
  body.set('recipient', JSON.stringify({ id: String(recipient) }));
  body.set('message', JSON.stringify({
    attachment: {
      type,
      payload: { is_reusable: true }
    }
  }));
  body.set('filedata', file, attachment.filename);
  const graphHost = instagramGraphApiHost(channel);
  const response = await fetch(
    `${graphHost}/${encodeURIComponent(version)}/${encodeURIComponent(accountId)}/messages`,
    { method: 'POST', headers: { Authorization: `Bearer ${credentials.accessToken}` }, body }
  );
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const error = new Error(`Instagram API: ${providerError(data, response.status)}`);
    error.retryable = isRetryableProviderStatus(response.status);
    throw error;
  }
  return {
    status: 'submitted',
    providerMessageId: String(data.message_id || data.id || ''),
    providerAttachmentId: String(data.attachment_id || ''),
    httpStatus: response.status
  };
}

async function sendFacebookMessenger(env, channel, recipient, text) {
  const credentials = await readChannelCredentials(env, channel);
  const pageId = String(channel.config?.pageId || '');
  if (!credentials.accessToken || !pageId) throw nonRetryableError('Messenger credentials are not configured.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const response = await fetch(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${credentials.accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      recipient: { id: String(recipient) },
      messaging_type: 'RESPONSE',
      message: { text }
    })
  });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const error = new Error(`Messenger API: ${providerError(data, response.status)}`);
    error.retryable = isRetryableProviderStatus(response.status);
    throw error;
  }
  return {
    status: 'submitted',
    providerMessageId: String(data.message_id || data.id || ''),
    httpStatus: response.status
  };
}

async function sendFacebookMessengerMedia(env, channel, recipient, file, attachment) {
  const credentials = await readChannelCredentials(env, channel);
  const pageId = String(channel.config?.pageId || '');
  if (!credentials.accessToken || !pageId) throw nonRetryableError('Messenger credentials are not configured.');
  const version = metaApiVersion(channel.config?.apiVersion);
  const type = attachment.type === 'document' ? 'file' : attachment.type;
  if (!['image', 'video', 'audio', 'file'].includes(type)) {
    throw nonRetryableError('This attachment type is not supported for Messenger.');
  }
  const body = new FormData();
  body.set('recipient', JSON.stringify({ id: String(recipient) }));
  body.set('messaging_type', 'RESPONSE');
  const message = {
    attachment: {
      type,
      payload: { is_reusable: true }
    }
  };
  if (attachment.caption && type !== 'audio') {
    // Messenger Send API does not attach captions to media the same way WhatsApp does;
    // keep caption only in Helixcer inbox metadata.
  }
  body.set('message', JSON.stringify(message));
  body.set('filedata', file, attachment.filename);
  const response = await fetch(
    `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(pageId)}/messages`,
    { method: 'POST', headers: { Authorization: `Bearer ${credentials.accessToken}` }, body }
  );
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    const error = new Error(`Messenger API: ${providerError(data, response.status)}`);
    error.retryable = isRetryableProviderStatus(response.status);
    throw error;
  }
  return {
    status: 'submitted',
    providerMessageId: String(data.message_id || data.id || ''),
    providerAttachmentId: String(data.attachment_id || ''),
    httpStatus: response.status
  };
}

async function markMessageSent(env, messageId, result) {
  // Keep the original payload_json (senderName, reply, template, attachment).
  // Provider send results only update status / provider_message_id — never wipe
  // outbound attribution by replacing the stored presentation payload.
  const deliveryStatus = result.status || 'submitted';
  await env.DB.batch([
    env.DB.prepare(`UPDATE messages SET
        status=CASE WHEN status IN ('sent','delivered','read','failed') THEN status ELSE ?2 END,
        provider_message_id=CASE WHEN provider_message_id='' THEN ?3 ELSE provider_message_id END,
        error=CASE WHEN status='failed' THEN error ELSE '' END
      WHERE message_id=?1`)
      .bind(messageId, deliveryStatus, result.providerMessageId || ''),
    env.DB.prepare('DELETE FROM outbox WHERE message_id=?1').bind(messageId),
    env.DB.prepare('DELETE FROM outbound_payloads WHERE message_id=?1').bind(messageId)
  ]);
  const stored = await env.DB.prepare(`SELECT conversation_id,status,error,provider_message_id,payload_json
    FROM messages WHERE message_id=?1`).bind(messageId).first();
  const statusHistory = await persistMessageStatusHistory(env, stored, deliveryStatus, new Date().toISOString());
  await broadcastMessageStatusChanges(env, result.workspaceId, [{
    messageId, conversationId: stored?.conversation_id,
    status: stored?.status || deliveryStatus, error: stored?.error || '',
    channelMessageId: String(stored?.provider_message_id || result.providerMessageId || ''),
    ...(statusHistory ? { statusHistory } : {})
  }]);
}

async function retryDueMessages(env, { campaignId = '', nonCampaignOnly = false } = {}) {
  const now = new Date().toISOString();
  const staleBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  await env.DB.prepare(`UPDATE outbox SET status='pending',next_attempt_at=?1,updated_at=?1
    WHERE status='processing' AND updated_at<=?2`).bind(now, staleBefore).run();
  const due = await env.DB.prepare(`SELECT outbox_id,message_id,attempts,max_attempts,workspace_id FROM outbox
    WHERE status='pending' AND next_attempt_at<=?1
      AND NOT EXISTS (SELECT 1 FROM campaign_recipients r JOIN campaigns c
        ON c.workspace_id=r.workspace_id AND c.campaign_id=r.campaign_id
        WHERE r.message_id=outbox.message_id AND c.status='paused')
      AND (?2='' OR EXISTS (SELECT 1 FROM campaign_recipients r WHERE r.message_id=outbox.message_id AND r.campaign_id=?2))
      AND (?3=0 OR NOT EXISTS (SELECT 1 FROM campaign_recipients r WHERE r.message_id=outbox.message_id))
    ORDER BY next_attempt_at LIMIT 25`).bind(now, campaignId, nonCampaignOnly ? 1 : 0).all();
  await runCampaignConcurrent(due.results, 3, async (job) => {
    const campaignState = await campaignDispatchState(env, job.message_id);
    if (campaignState === 'paused') return;
    if (campaignState === 'cancelled') {
      await env.DB.prepare('DELETE FROM outbox WHERE message_id=?1').bind(job.message_id).run();
      return;
    }
    const claimed = await env.DB.prepare("UPDATE outbox SET status='processing',updated_at=?2 WHERE outbox_id=?1 AND status='pending'")
      .bind(job.outbox_id, now).run();
    if (!claimed.meta?.changes) return;
    const beforeSend = await env.DB.prepare('SELECT status FROM messages WHERE message_id=?1').bind(job.message_id).first();
    if (beforeSend && isTerminalProviderStatus(beforeSend.status)) {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM outbox WHERE message_id=?1').bind(job.message_id),
        env.DB.prepare('DELETE FROM outbound_payloads WHERE message_id=?1').bind(job.message_id)
      ]);
      return;
    }
    try {
      await markMessageSent(env, job.message_id, await dispatchOutbound(env, job.message_id));
    } catch (error) {
      if (error.campaignHeld) {
        await env.DB.prepare("UPDATE outbox SET status='pending',next_attempt_at=?2 WHERE message_id=?1")
          .bind(job.message_id, new Date(Date.now() + 60000).toISOString()).run();
        return;
      }
      const latest = await env.DB.prepare(`SELECT conversation_id,status,provider_message_id
        FROM messages WHERE message_id=?1`).bind(job.message_id).first();
      if (latest && isTerminalProviderStatus(latest.status)) {
        await env.DB.batch([
          env.DB.prepare('DELETE FROM outbox WHERE message_id=?1').bind(job.message_id),
          env.DB.prepare('DELETE FROM outbound_payloads WHERE message_id=?1').bind(job.message_id)
        ]);
        return;
      }
      const attempts = Number(job.attempts) + 1;
      const exhausted = error?.retryable === false || attempts >= Number(job.max_attempts);
      const delaySeconds = Math.min(3600, 30 * (2 ** Math.min(attempts, 7)));
      const next = new Date(Date.now() + delaySeconds * 1000).toISOString();
      const statements = [
        env.DB.prepare('UPDATE outbox SET status=?2,attempts=?3,next_attempt_at=?4,last_error=?5,updated_at=?6 WHERE outbox_id=?1')
          .bind(job.outbox_id, exhausted ? 'failed' : 'pending', attempts, next, cleanError(error), now),
        env.DB.prepare('UPDATE messages SET status=?2,error=?3 WHERE message_id=?1')
          .bind(job.message_id, exhausted ? 'failed' : 'retrying', cleanError(error))
      ];
      if (exhausted) statements.push(env.DB.prepare('DELETE FROM outbound_payloads WHERE message_id=?1').bind(job.message_id));
      await env.DB.batch(statements);
      await broadcastMessageStatusChanges(env, job.workspace_id, [{
        messageId: job.message_id, conversationId: latest?.conversation_id,
        status: exhausted ? 'failed' : 'retrying', error: cleanError(error),
        channelMessageId: String(latest?.provider_message_id || '')
      }]);
    }
  });
}

async function storeAmazonSellerEchoOutbound(env, channel, { buyerDisplayName, text, messageId, date, rawPayload }) {
  const name = String(buyerDisplayName || '').trim();
  if (!name || !String(text || '').trim()) return null;
  const identity = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name
    FROM contact_identities ci
    JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
    WHERE ci.workspace_id=?1 AND ci.platform='amazon_in_seller'
      AND ci.profile_id LIKE '%@marketplace.amazon.in'
      AND (LOWER(c.display_name)=LOWER(?2) OR LOWER(ci.display_name)=LOWER(?2))
    ORDER BY ci.updated_at DESC, ci.identity_id LIMIT 1`)
    .bind(channel.workspaceId, name).first();
  if (!identity) return null;

  const conversation = await env.DB.prepare(`SELECT conversation_id FROM conversations
    WHERE workspace_id=?1 AND contact_id=?2 AND channel_id=?3
    ORDER BY updated_at DESC, last_message_at DESC LIMIT 1`)
    .bind(channel.workspaceId, identity.contact_id, channel.channelId).first();
  if (!conversation) return null;

  const providerEventKey = String(messageId || await hashText(JSON.stringify(rawPayload || {})));
  const eventKey = `${channel.workspaceId}:${channel.channelId}:message:${providerEventKey}`;
  const dedupe = await env.DB.prepare(`INSERT OR IGNORE INTO webhook_events (event_key,channel_id,event_type,received_at,workspace_id)
    VALUES (?1,?2,'message',?3,?4)`).bind(eventKey, channel.channelId, new Date().toISOString(), channel.workspaceId).run();
  if (!dedupe.meta?.changes) return null;

  const now = new Date().toISOString();
  const timestamp = normalizeTimestamp(date, now);
  const storedMessageId = crypto.randomUUID();
  try {
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
        provider_message_id,status,timestamp,payload_json,workspace_id) VALUES (?1,?2,?3,?4,?5,'outbound','text',?6,?7,'sent',?8,?9,?10)`)
        .bind(storedMessageId, conversation.conversation_id, identity.contact_id, channel.channelId, identity.identity_id,
          String(text).slice(0, MAX_TEXT_LENGTH), String(messageId || ''), timestamp, truncateJson(rawPayload), channel.workspaceId),
      env.DB.prepare(`UPDATE conversations SET last_message_at=?3,updated_at=?4
        WHERE conversation_id=?1 AND workspace_id=?2`)
        .bind(conversation.conversation_id, channel.workspaceId, timestamp, now)
    ]);
  } catch (error) {
    await env.DB.prepare('DELETE FROM webhook_events WHERE event_key=?1').bind(eventKey).run();
    throw error;
  }
  await touchIdentityBinding(env, channel.workspaceId, identity.identity_id, channel.channelId,
    'outbound', conversation.conversation_id, timestamp).catch(() => {});
  const conversationItem = await getConversationItem(env, channel.workspaceId, conversation.conversation_id);
  const message = {
    messageId: storedMessageId, conversationId: conversation.conversation_id, channelId: channel.channelId,
    contactIdentityId: identity.identity_id, identityId: identity.identity_id,
    direction: 'outbound', messageType: 'text', text: String(text).slice(0, MAX_TEXT_LENGTH),
    status: 'sent', timestamp,
    channelMessageId: String(messageId || ''), error: '',
    senderName: String(identity.contact_display_name || name).slice(0, 120) || name,
    connectorType: channel.connectorType, channelName: channel.name || '',
    channelProfileId: 'amazon_seller_echo'
  };
  await broadcast(env, channel.workspaceId, {
    type: 'message.created',
    conversationId: conversation.conversation_id,
    messageId: storedMessageId,
    message,
    conversation: conversationItem
  }).catch(() => {});
  return { messageId: storedMessageId, conversationId: conversation.conversation_id };
}

// Returns true when the email was fully handled (synced echo or dropped system notification).
async function handleAmazonSellerEcho(env, channel, { headerFrom, replyTo, envelopeFrom, subject, text, messageId, date, rawPayload, ctx }) {
  const echo = classifyAmazonSellerEcho({ headerFrom, replyTo, envelopeFrom, subject });
  if (!echo.isSellerEcho && !echo.isSystemNotification) return false;
  if (echo.isSellerEcho) {
    const synced = await storeAmazonSellerEchoOutbound(env, channel, {
      buyerDisplayName: echo.buyerDisplayName,
      text,
      messageId,
      date,
      rawPayload
    });
    console.log('amazon_in_seller_seller_echo_sync', {
      channelId: channel.channelId,
      workspaceId: channel.workspaceId,
      buyerDisplayName: echo.buyerDisplayName,
      synced: Boolean(synced),
      conversationId: synced?.conversationId || ''
    });
  } else {
    console.log('amazon_in_seller_system_notification_dropped', {
      channelId: channel.channelId,
      workspaceId: channel.workspaceId,
      subject
    });
  }
  await updateChannelRuntimeConfig(env, channel, { lastWebhookAt: date || new Date().toISOString() });
  return true;
}

async function handleAmazonInSellerInboundHttp(request, env, ctx) {
  const check = verifyAmazonInboundSecret({ headers: request.headers, url: request.url, env });
  if (!check.configured) {
    return json({ ok: false, error: 'Amazon inbound email webhook is not configured.' }, 503);
  }
  if (!check.ok) {
    return json({ ok: false, error: 'Unauthorized.' }, 401);
  }
  const contentType = String(request.headers.get('content-type') || '').toLowerCase();
  let payload = {};
  try {
    if (contentType.includes('application/x-www-form-urlencoded')) {
      payload = Object.fromEntries(new URLSearchParams(await request.text()).entries());
    } else if (contentType.includes('multipart/form-data')) {
      const form = await request.formData();
      payload = Object.fromEntries(form.entries());
    } else if (contentType.includes('application/json')) {
      payload = await request.json().catch(() => ({}));
    } else {
      const raw = await request.text();
      try {
        payload = JSON.parse(raw);
      } catch {
        payload = Object.fromEntries(new URLSearchParams(raw).entries());
      }
    }
  } catch {
    return json({ ok: false, error: 'Invalid email payload.' }, 400);
  }
  if (!payload || typeof payload !== 'object') {
    return json({ ok: false, error: 'Invalid email payload.' }, 400);
  }
  const normalized = normalizeAmazonInboundEmail(payload);
  const parsed = findAmazonInSellerRecipient(normalized.to, env);
  if (!parsed) {
    return json({ ok: false, error: 'This email address is not configured to receive mail' }, 422);
  }
  const channel = await getChannel(env, parsed.channelId);
  if (!channel || channel.connectorType !== 'amazon_in_seller') {
    return json({ ok: false, error: 'Unknown email address' }, 404);
  }
  const echoed = await handleAmazonSellerEcho(env, channel, {
    headerFrom: normalized.headerFrom || normalized.from,
    replyTo: normalized.replyTo || '',
    envelopeFrom: normalized.envelopeFrom || '',
    subject: normalized.subject,
    text: normalized.text,
    messageId: normalized.messageId,
    date: normalized.date,
    rawPayload: {
      source: 'amazon_in_seller_seller_echo',
      from: normalized.from,
      to: parsed.address,
      subject: normalized.subject,
      messageId: normalized.messageId
    },
    ctx
  });
  if (echoed) {
    return json({ ok: true, stored: false, channelId: channel.channelId });
  }
  if (!isAmazonIncomingSenderAllowed({
    headerFrom: normalized.headerFrom || normalized.from,
    replyTo: normalized.replyTo || '',
    envelopeFrom: normalized.envelopeFrom || ''
  }, env)) {
    return json({ ok: false, error: 'You are not allowed to send email to this email id' }, 422);
  }
  const event = amazonInboundEventFromEmail({
    from: normalized.from,
    to: parsed.address,
    subject: normalized.subject,
    text: normalized.text,
    messageId: normalized.messageId,
    date: normalized.date,
    orderId: normalized.orderId,
    asin: normalized.asin
  });
  const stored = await storeLiveInbound(env, channel, event, {
    source: 'amazon_in_seller_email_http',
    provider: normalized.provider,
    from: normalized.from,
    to: parsed.address,
    subject: normalized.subject,
    messageId: normalized.messageId
  }, ctx);
  await updateChannelRuntimeConfig(env, channel, { lastWebhookAt: event.timestamp || new Date().toISOString() });
  console.log('amazon_in_seller_email_http_received', {
    channelId: channel.channelId,
    workspaceId: channel.workspaceId,
    provider: normalized.provider,
    from: normalized.from,
    stored: Boolean(stored)
  });
  return json({ ok: true, stored: Boolean(stored), channelId: channel.channelId });
}

async function handleAmazonInSellerInboundEmail(message, env, ctx) {
  const recipient = String(message?.to || '').trim().toLowerCase();
  const parsed = parseAmazonInSellerRecipient(recipient, env);
  if (!parsed) {
    message.setReject('This email address is not configured to receive mail');
    return;
  }
  const channel = await getChannel(env, parsed.channelId);
  if (!channel || channel.connectorType !== 'amazon_in_seller') {
    message.setReject('Unknown email address');
    return;
  }
  const rawBuffer = await new Response(message.raw).arrayBuffer();
  const rawMime = new TextDecoder().decode(rawBuffer);
  const headerFrom = message.headers?.get?.('from') || extractMimeHeader(rawMime, 'from') || '';
  const replyTo = message.headers?.get?.('reply-to') || extractMimeHeader(rawMime, 'reply-to') || '';
  const subject = message.headers?.get?.('subject') || extractMimeHeader(rawMime, 'subject') || '';
  const messageId = message.headers?.get?.('message-id') || extractMimeHeader(rawMime, 'message-id') || '';
  const date = message.headers?.get?.('date') || extractMimeHeader(rawMime, 'date') || '';
  const text = extractPlainTextFromMime(rawMime);
  const metadata = extractAmazonEmailMetadata(rawMime);
  const echoed = await handleAmazonSellerEcho(env, channel, {
    headerFrom,
    replyTo,
    envelopeFrom: message.from,
    subject,
    text,
    messageId,
    date,
    rawPayload: {
      source: 'amazon_in_seller_seller_echo',
      from: extractEmailLocalPart(headerFrom) || headerFrom,
      headerFrom,
      replyTo,
      envelopeFrom: message.from,
      to: recipient,
      subject,
      messageId
    },
    ctx
  });
  if (echoed) return;
  if (!isAmazonIncomingSenderAllowed({ headerFrom, replyTo, envelopeFrom: message.from }, env)) {
    message.setReject('You are not allowed to send email to this email id');
    return;
  }
  const event = amazonInboundEventFromEmail({
    from: message.from,
    headerFrom,
    replyTo,
    to: recipient,
    subject,
    text,
    messageId,
    date,
    orderId: metadata.orderId,
    asin: metadata.asin
  });
  // Buyer relay addresses are stored on the amazon_in_seller identity platform.
  const stored = await storeLiveInbound(env, channel, event, {
    source: 'amazon_in_seller_email',
    from: event.channelProfileId,
    headerFrom,
    replyTo,
    envelopeFrom: message.from,
    to: recipient,
    subject,
    messageId,
    ...(metadata.orderId ? { orderId: metadata.orderId } : {}),
    ...(metadata.asin ? { asin: metadata.asin } : {})
  }, ctx);
  await updateChannelRuntimeConfig(env, channel, { lastWebhookAt: event.timestamp || new Date().toISOString() });
  console.log('amazon_in_seller_email_received', {
    channelId: channel.channelId,
    workspaceId: channel.workspaceId,
    from: event.channelProfileId,
    displayName: event.displayName,
    envelopeFrom: message.from,
    stored: Boolean(stored)
  });
}

async function storeInbound(env, channel, event, rawPayload) {
  if (!event.channelProfileId || (!event.text && !event.providerMessageId)) return false;
  const providerEventKey = String(event.dedupeKey || event.providerMessageId || await hashText(JSON.stringify(event)));
  const eventKey = `${channel.workspaceId}:${channel.channelId}:message:${providerEventKey}`;
  const dedupe = await env.DB.prepare(`INSERT OR IGNORE INTO webhook_events (event_key,channel_id,event_type,received_at,workspace_id)
    VALUES (?1,?2,'message',?3,?4)`).bind(eventKey, channel.channelId, new Date().toISOString(), channel.workspaceId).run();
  if (!dedupe.meta?.changes) return false;
  try {
  const now = new Date().toISOString();
  const timestamp = normalizeTimestamp(event.timestamp, now);
  const profileId = String(event.channelProfileId);
  const platform = platformForChannel(channel);
  let identity = null;
  if (platform === 'whatsapp') {
    identity = await resolveWhatsAppIdentity(env, channel.workspaceId, channel.channelId, profileId);
    if (identity?.matchedBy === 'alias') {
      identity = await canonicalizeWhatsAppIdentityProfile(env, channel.workspaceId, channel.channelId,
        identity, profileId, now);
    }
  } else {
    identity = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name
      FROM channel_identity_bindings b
      JOIN contact_identities ci ON ci.identity_id=b.identity_id AND ci.workspace_id=b.workspace_id
      JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
      WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.scoped_profile_id=?3 AND b.active=1 LIMIT 1`)
      .bind(channel.workspaceId, channel.channelId, String(event.channelProfileId)).first();
  }
  if (!identity) {
    const candidates = PORTABLE_IDENTITY_PLATFORMS.has(platform)
      ? await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name
          FROM contact_identities ci JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
          WHERE ci.workspace_id=?1 AND ci.platform=?2 AND ci.profile_id=?3
          ORDER BY ci.created_at,ci.identity_id`).bind(channel.workspaceId, platform, profileId).all()
      : { results: [] };
    if ((candidates.results || []).length === 1) {
      identity = candidates.results[0];
      try {
        await ensureIdentityBinding(env, channel.workspaceId, identity.contact_id, identity.identity_id, {
          platform, profileId, scopedProfileId: profileId, username: '',
          phoneNumber: platform === 'whatsapp' && /^\d{6,20}$/.test(profileId) ? profileId : '',
          displayName: String(event.displayName || identity.contact_display_name || profileId).slice(0, 120),
          metadata: {}, channelId: channel.channelId
        }, now);
      } catch (error) {
        const winner = platform === 'whatsapp'
          ? await resolveWhatsAppIdentity(env, channel.workspaceId, channel.channelId, profileId)
          : await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name
              FROM channel_identity_bindings b JOIN contact_identities ci ON ci.identity_id=b.identity_id
              JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
              WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.scoped_profile_id=?3 AND b.active=1 LIMIT 1`)
            .bind(channel.workspaceId, channel.channelId, profileId).first();
        if (!winner) throw error;
        identity = winner;
      }
    } else {
      const contactId = crypto.randomUUID();
      const name = String(event.displayName || event.channelProfileId).slice(0, 120);
      try {
        await env.DB.prepare(`INSERT INTO contacts
            (contact_id,display_name,whatsapp_opt_in,whatsapp_opt_in_updated_at,whatsapp_opt_in_source,created_at,updated_at,workspace_id)
          VALUES (?1,?2,?3,?4,'default',?4,?4,?5)`)
          .bind(contactId, name, WHATSAPP_OPT_IN, now, channel.workspaceId).run();
        const created = await ensureContactIdentity(env, channel.workspaceId, contactId, {
          platform, profileId, channelId: channel.channelId, scopedProfileId: profileId,
          phoneNumber: platform === 'whatsapp' && /^\d{6,20}$/.test(profileId) ? profileId : '',
          displayName: name, isPrimary: true
        }, now);
        identity = { identity_id: created.identityId, contact_id: contactId, contact_display_name: name };
      } catch (error) {
        await env.DB.prepare(`DELETE FROM contacts WHERE workspace_id=?1 AND contact_id=?2
          AND NOT EXISTS (SELECT 1 FROM conversations WHERE workspace_id=?1 AND contact_id=?2)`)
          .bind(channel.workspaceId, contactId).run().catch(() => {});
        const winner = platform === 'whatsapp'
          ? await resolveWhatsAppIdentity(env, channel.workspaceId, channel.channelId, profileId)
          : await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name
              FROM channel_identity_bindings b JOIN contact_identities ci ON ci.identity_id=b.identity_id
              JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
              WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.scoped_profile_id=?3 AND b.active=1 LIMIT 1`)
            .bind(channel.workspaceId, channel.channelId, profileId).first();
        if (!winner) throw error;
        identity = winner;
      }
    }
  }
  if (platform === 'whatsapp' && identity?.identity_id) {
    const activeRoute = await env.DB.prepare(`SELECT binding_id,scoped_profile_id FROM channel_identity_bindings
      WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3 AND active=1 LIMIT 1`)
      .bind(channel.workspaceId, identity.identity_id, channel.channelId).first();
    if (!activeRoute || (identity.matchedBy === 'alias'
        && String(activeRoute.scoped_profile_id || '') !== profileId
        && whatsappProfileIdsEquivalent(activeRoute.scoped_profile_id, profileId))) {
      try {
        await ensureIdentityBinding(env, channel.workspaceId, identity.contact_id, identity.identity_id, {
          platform, profileId, scopedProfileId: profileId, username: '',
          phoneNumber: /^\d{6,20}$/.test(profileId) ? profileId : '',
          displayName: String(event.displayName || identity.contact_display_name || profileId).slice(0, 120),
          metadata: {}, channelId: channel.channelId
        }, now);
      } catch {
        // In-place canonicalize above is enough when history blocks a route replace.
      }
    }
  }
  identity = await upgradeInboundContactDisplayName(env, channel.workspaceId, identity, profileId,
    event.displayName, now);
  const priorConversation = await env.DB.prepare(`SELECT conversation_id,status,channel_id,contact_id,identity_id
    FROM conversations WHERE workspace_id=?1 AND contact_id=?2 LIMIT 1`)
    .bind(channel.workspaceId, identity.contact_id).first();
  const shouldRecordOpenEvent = !priorConversation || String(priorConversation.status || '') !== 'open';
  const conversationId = await ensureIdentityConversation(env, channel.workspaceId, identity.contact_id,
    identity.identity_id, channel.channelId, '');
  const conversation = {
    conversation_id: conversationId,
    channel_id: channel.channelId,
    contact_id: identity.contact_id,
    identity_id: identity.identity_id
  };
  const messageId = crypto.randomUUID();
  const reply = await resolveInboundReply(env, channel.workspaceId, conversation.conversation_id,
    channel.channelId, event.reply);
  const storedPayload = event.attachment || reply || event.referral
    ? {
        ...(event.attachment ? { attachment: event.attachment } : {}),
        ...(reply ? { reply } : {}),
        ...(event.referral ? { referral: messageReferralView({ referral: event.referral }) } : {}),
        providerMessageId: String(event.providerMessageId || '')
      }
    : rawPayload;
  const senderName = String(identity.contact_display_name || event.displayName || event.channelProfileId);
  let openEvent = null;
  if (shouldRecordOpenEvent) {
    openEvent = await insertLifecycleEventMessage(env, channel.workspaceId, conversation, {
      action: 'opened',
      actorLogin: 'customer',
      actorName: senderName.slice(0, 120) || 'customer',
      timestamp: earlierEventTimestamp(timestamp)
    });
  }
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
      provider_message_id,status,timestamp,payload_json,workspace_id) VALUES (?1,?2,?3,?4,?5,'inbound',?6,?7,?8,'received',?9,?10,?11)`)
      .bind(messageId, conversation.conversation_id, identity.contact_id, channel.channelId, identity.identity_id,
        String(event.messageType || 'text').slice(0, 40), String(event.text || '').slice(0, MAX_TEXT_LENGTH),
        String(event.providerMessageId || ''), timestamp, truncateJson(storedPayload), channel.workspaceId),
    env.DB.prepare(`UPDATE conversations SET status='open',channel_id=?3,identity_id=?4,
        last_message_at=?5,unread_count=unread_count+1,updated_at=?6
      WHERE conversation_id=?1 AND workspace_id=?2`)
      .bind(conversation.conversation_id, channel.workspaceId, channel.channelId, identity.identity_id, timestamp, now)
  ]);
  await touchIdentityBinding(env, channel.workspaceId, identity.identity_id, channel.channelId,
    'inbound', conversation.conversation_id, timestamp);
  const messageType = String(event.messageType || 'text').slice(0, 40);
  const text = String(event.text || '').slice(0, MAX_TEXT_LENGTH);
  const message = {
    messageId, conversationId: conversation.conversation_id, channelId: channel.channelId,
    contactIdentityId: identity.identity_id, identityId: identity.identity_id,
    direction: 'inbound', messageType, text, status: 'received', timestamp,
    channelMessageId: String(event.providerMessageId || ''), error: '', senderName,
    connectorType: channel.connectorType, channelName: channel.name || '', channelProfileId: profileId,
    attachment: messageAttachmentView(messageType, storedPayload, messageId),
    reply: messageReplyView(storedPayload),
    referral: messageReferralView(storedPayload)
  };
  const conversationItem = await getConversationItem(env, channel.workspaceId, conversation.conversation_id);
  return {
    messageId,
    conversationId: conversation.conversation_id,
    senderName,
    preview: text,
    messageType,
    message,
    conversation: conversationItem,
    ...(openEvent ? { openEvent } : {})
  };
  } catch (error) {
    // Let a provider retry process the event if storage failed after claiming its dedupe key.
    await env.DB.prepare('DELETE FROM webhook_events WHERE event_key=?1').bind(eventKey).run();
    throw error;
  }
}

export function isWhatsAppPlaceholderContactName(name, phoneDigits = '') {
  const text = String(name || '').trim();
  if (!text) return true;
  const digits = whatsappPhoneDigits(text);
  if (digits && phoneDigits && whatsappProfileIdsEquivalent(digits, phoneDigits)) return true;
  if (/^\+?[\d\s().-]{8,22}$/.test(text) && digits.length >= 8) return true;
  return false;
}

async function ingestWhatsAppCoexistenceContacts(env, channel, contactSyncs) {
  if (!Array.isArray(contactSyncs) || !contactSyncs.length) return 0;
  let changed = 0;
  const now = new Date().toISOString();
  for (const item of contactSyncs) {
    if (item.action === 'remove') continue;
    const phone = String(item.phoneNumber || '').replace(/\D/g, '');
    if (!/^[1-9]\d{7,14}$/.test(phone)) continue;
    const displayName = String(item.fullName || item.firstName || '').trim().slice(0, 120);
    if (!displayName || isWhatsAppPlaceholderContactName(displayName, phone)) continue;

    let identity = await resolveWhatsAppIdentity(env, channel.workspaceId, channel.channelId, phone);
    if (identity?.matchedBy === 'alias') {
      identity = await canonicalizeWhatsAppIdentityProfile(env, channel.workspaceId, channel.channelId,
        identity, phone, now);
    }
    if (!identity) {
      const contactId = crypto.randomUUID();
      try {
        await env.DB.prepare(`INSERT INTO contacts
            (contact_id,display_name,whatsapp_opt_in,whatsapp_opt_in_updated_at,whatsapp_opt_in_source,created_at,updated_at,workspace_id)
          VALUES (?1,?2,?3,?4,'default',?4,?4,?5)`)
          .bind(contactId, displayName, WHATSAPP_OPT_IN, now, channel.workspaceId).run();
        const created = await ensureContactIdentity(env, channel.workspaceId, contactId, {
          platform: 'whatsapp',
          profileId: phone,
          phoneNumber: phone,
          displayName,
          channelId: channel.channelId,
          scopedProfileId: phone,
          isPrimary: true
        }, now);
        identity = { identity_id: created.identityId, contact_id: contactId, contact_display_name: displayName };
        changed += 1;
        await broadcast(env, channel.workspaceId, { type: 'contact.created', contactId });
      } catch (error) {
        await env.DB.prepare(`DELETE FROM contacts WHERE workspace_id=?1 AND contact_id=?2
          AND NOT EXISTS (SELECT 1 FROM conversations WHERE workspace_id=?1 AND contact_id=?2)`)
          .bind(channel.workspaceId, contactId).run().catch(() => {});
        identity = await resolveWhatsAppIdentity(env, channel.workspaceId, channel.channelId, phone);
        if (!identity) throw error;
      }
    }

    const currentName = String(identity.contact_display_name || '').trim();
    const shouldRename = isWhatsAppPlaceholderContactName(currentName, phone)
      || currentName === phone
      || !currentName;
    if (shouldRename && currentName !== displayName) {
      await env.DB.batch([
        env.DB.prepare(`UPDATE contacts SET display_name=?3,updated_at=?4
          WHERE workspace_id=?1 AND contact_id=?2`)
          .bind(channel.workspaceId, identity.contact_id, displayName, now),
        env.DB.prepare(`UPDATE contact_identities SET display_name=?3,updated_at=?4
          WHERE workspace_id=?1 AND identity_id=?2`)
          .bind(channel.workspaceId, identity.identity_id, displayName, now),
        env.DB.prepare(`UPDATE channel_identities SET display_name=?3
          WHERE workspace_id=?1 AND contact_id=?2`)
          .bind(channel.workspaceId, identity.contact_id, displayName),
        env.DB.prepare(`UPDATE conversations SET subject=?3,updated_at=?4
          WHERE workspace_id=?1 AND contact_id=?2`)
          .bind(channel.workspaceId, identity.contact_id, displayName, now)
      ]);
      changed += 1;
      await broadcast(env, channel.workspaceId, { type: 'contact.updated', contactId: identity.contact_id });
    }

    try {
      await ensureIdentityBinding(env, channel.workspaceId, identity.contact_id, identity.identity_id, {
        platform: 'whatsapp',
        profileId: phone,
        phoneNumber: phone,
        displayName: shouldRename ? displayName : (currentName || displayName),
        metadata: {},
        channelId: channel.channelId,
        scopedProfileId: phone
      }, now);
    } catch {
      // Binding may already exist for this scoped profile.
    }
  }
  return changed;
}

async function ingestWhatsAppCoexistenceHistory(env, channel, historyChunks, rawPayload) {
  if (!Array.isArray(historyChunks) || !historyChunks.length) return 0;
  const current = publicCoexistenceSync(channel.config?.coexistenceSync) || {
    status: 'running', progress: 0, imported: 0, startedAt: new Date().toISOString(),
    updatedAt: '', completedAt: '', cancelledAt: '', error: '', historyRequestId: '', contactsRequestId: ''
  };
  if (current.status === 'cancelled') return 0;

  let imported = Number(current.imported || 0);
  let progress = Number(current.progress || 0);
  let failedMessage = '';
  for (const chunk of historyChunks) {
    if (chunk.errors?.length) {
      const declined = chunk.errors.find(item => Number(item.code) === 2593109);
      failedMessage = declined
        ? 'The business declined sharing WhatsApp chat history with Helixcer.'
        : (chunk.errors[0].message || `History sync failed (code ${chunk.errors[0].code || 'unknown'}).`);
      continue;
    }
    for (const thread of chunk.threads || []) {
      for (const event of thread.messages || []) {
        if (!event.providerMessageId || !event.channelProfileId) continue;
        const stored = event.direction === 'outbound'
          ? await storeWhatsAppBusinessAppEcho(env, channel, event, rawPayload)
          : await storeInbound(env, channel, event, rawPayload);
        if (stored) imported += 1;
      }
    }
    if (Number.isFinite(chunk.progress)) progress = Math.max(progress, Math.min(100, Number(chunk.progress)));
  }

  const now = new Date().toISOString();
  let status = current.status === 'running' ? 'running' : current.status;
  if (failedMessage) status = 'failed';
  else if (progress >= 100) status = 'completed';
  const sync = {
    ...current,
    status,
    progress: status === 'completed' ? 100 : progress,
    imported,
    updatedAt: now,
    completedAt: status === 'completed' || status === 'failed' ? now : '',
    error: failedMessage
  };
  await updateChannelRuntimeConfig(env, channel, { coexistenceSync: sync });
  await broadcast(env, channel.workspaceId, { type: 'channel.updated', channelId: channel.channelId });
  return imported - Number(current.imported || 0);
}

async function storeWhatsAppBusinessAppEcho(env, channel, event, rawPayload) {
  if (!event.channelProfileId || !event.providerMessageId) return false;
  const providerEventKey = String(event.providerMessageId);
  const eventKey = `${channel.workspaceId}:${channel.channelId}:echo:${providerEventKey}`;
  const dedupe = await env.DB.prepare(`INSERT OR IGNORE INTO webhook_events (event_key,channel_id,event_type,received_at,workspace_id)
    VALUES (?1,?2,'echo',?3,?4)`).bind(eventKey, channel.channelId, new Date().toISOString(), channel.workspaceId).run();
  if (!dedupe.meta?.changes) return false;
  try {
    // If Helixcer already sent this wamid, keep the original outbound row.
    const existing = await env.DB.prepare(`SELECT message_id FROM messages
      WHERE workspace_id=?1 AND channel_id=?2 AND provider_message_id=?3 LIMIT 1`)
      .bind(channel.workspaceId, channel.channelId, providerEventKey).first();
    if (existing) return false;

    const now = new Date().toISOString();
    const timestamp = normalizeTimestamp(event.timestamp, now);
    const profileId = String(event.channelProfileId);
    let identity = await resolveWhatsAppIdentity(env, channel.workspaceId, channel.channelId, profileId);
    if (identity?.matchedBy === 'alias') {
      identity = await canonicalizeWhatsAppIdentityProfile(env, channel.workspaceId, channel.channelId,
        identity, profileId, now);
    }
    if (!identity) {
      const candidates = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name
          FROM contact_identities ci JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
          WHERE ci.workspace_id=?1 AND ci.platform='whatsapp' AND ci.profile_id=?2
          ORDER BY ci.created_at,ci.identity_id`).bind(channel.workspaceId, profileId).all();
      if ((candidates.results || []).length === 1) {
        identity = candidates.results[0];
        try {
          await ensureIdentityBinding(env, channel.workspaceId, identity.contact_id, identity.identity_id, {
            platform: 'whatsapp', profileId, scopedProfileId: profileId, username: '',
            phoneNumber: /^\d{6,20}$/.test(profileId) ? profileId : '',
            displayName: String(event.displayName || identity.contact_display_name || profileId).slice(0, 120),
            metadata: {}, channelId: channel.channelId
          }, now);
        } catch (error) {
          const winner = await resolveWhatsAppIdentity(env, channel.workspaceId, channel.channelId, profileId);
          if (!winner) throw error;
          identity = winner;
        }
      } else {
        const contactId = crypto.randomUUID();
        const name = String(event.displayName || profileId).slice(0, 120);
        try {
          await env.DB.prepare(`INSERT INTO contacts
              (contact_id,display_name,whatsapp_opt_in,whatsapp_opt_in_updated_at,whatsapp_opt_in_source,created_at,updated_at,workspace_id)
            VALUES (?1,?2,?3,?4,'default',?4,?4,?5)`)
            .bind(contactId, name, WHATSAPP_OPT_IN, now, channel.workspaceId).run();
          const created = await ensureContactIdentity(env, channel.workspaceId, contactId, {
            platform: 'whatsapp', profileId, channelId: channel.channelId, scopedProfileId: profileId,
            phoneNumber: /^\d{6,20}$/.test(profileId) ? profileId : '',
            displayName: name, isPrimary: true
          }, now);
          identity = { identity_id: created.identityId, contact_id: contactId, contact_display_name: name };
        } catch (error) {
          await env.DB.prepare(`DELETE FROM contacts WHERE workspace_id=?1 AND contact_id=?2
            AND NOT EXISTS (SELECT 1 FROM conversations WHERE workspace_id=?1 AND contact_id=?2)`)
            .bind(channel.workspaceId, contactId).run().catch(() => {});
          const winner = await resolveWhatsAppIdentity(env, channel.workspaceId, channel.channelId, profileId);
          if (!winner) throw error;
          identity = winner;
        }
      }
    }

    identity = await upgradeInboundContactDisplayName(env, channel.workspaceId, identity, profileId,
      event.displayName, now);
    const conversationId = await ensureIdentityConversation(env, channel.workspaceId, identity.contact_id,
      identity.identity_id, channel.channelId, '');
    const messageId = crypto.randomUUID();
    const reply = await resolveInboundReply(env, channel.workspaceId, conversationId,
      channel.channelId, event.reply);
    const sender = whatsappBusinessAppSenderAttribution();
    const storedPayload = {
      source: 'whatsapp_business_app',
      senderName: sender.name,
      providerMessageId: String(event.providerMessageId || ''),
      ...(event.attachment ? { attachment: event.attachment } : {}),
      ...(reply ? { reply } : {})
    };
    const messageType = String(event.messageType || 'text').slice(0, 40);
    const text = String(event.text || '').slice(0, MAX_TEXT_LENGTH);
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
        provider_message_id,status,timestamp,payload_json,workspace_id,sender_login,sender_name)
        VALUES (?1,?2,?3,?4,?5,'outbound',?6,?7,?8,'sent',?9,?10,?11,?12,?13)`)
        .bind(messageId, conversationId, identity.contact_id, channel.channelId, identity.identity_id,
          messageType, text, String(event.providerMessageId || ''), timestamp, truncateJson(storedPayload),
          channel.workspaceId, sender.login, sender.name),
      env.DB.prepare(`UPDATE conversations SET channel_id=?3,identity_id=?4,last_message_at=?5,updated_at=?6
        WHERE conversation_id=?1 AND workspace_id=?2`)
        .bind(conversationId, channel.workspaceId, channel.channelId, identity.identity_id, timestamp, now)
    ]);
    await touchIdentityBinding(env, channel.workspaceId, identity.identity_id, channel.channelId,
      'outbound', conversationId, timestamp);
    const conversationItem = await getConversationItem(env, channel.workspaceId, conversationId);
    return {
      messageId,
      conversationId,
      senderName: sender.name,
      preview: text,
      messageType,
      message: {
        messageId, conversationId, channelId: channel.channelId,
        contactIdentityId: identity.identity_id, identityId: identity.identity_id,
        direction: 'outbound', messageType, text, status: 'sent', timestamp,
        channelMessageId: String(event.providerMessageId || ''), error: '', senderName: sender.name,
        connectorType: channel.connectorType, channelName: channel.name || '', channelProfileId: profileId,
        attachment: messageAttachmentView(messageType, storedPayload, messageId),
        reply: messageReplyView(storedPayload)
      },
      conversation: conversationItem
    };
  } catch (error) {
    await env.DB.prepare('DELETE FROM webhook_events WHERE event_key=?1').bind(eventKey).run();
    throw error;
  }
}

async function resolveInboundReply(env, workspaceId, conversationId, channelId, providerReply) {
  const channelMessageId = String(providerReply?.channelMessageId || '').trim();
  if (!channelMessageId) return null;
  const row = await env.DB.prepare(`SELECT message_id,provider_message_id,direction,text,message_type,payload_json
    FROM messages WHERE workspace_id=?1 AND conversation_id=?2 AND channel_id=?3 AND provider_message_id=?4
    ORDER BY timestamp DESC LIMIT 1`).bind(workspaceId, conversationId, channelId, channelMessageId).first();
  if (row) return replyMetadataFromRow(row);
  return messageReplyView({ reply: providerReply });
}

async function enrichOutboundAttachmentFromProviderEcho(env, row, attachment) {
  const externalUrl = safeStoredExternalMediaUrl(attachment?.externalUrl);
  if (!row?.message_id || !externalUrl) return null;
  const payload = safeJsonParse(row.payload_json, {});
  const existing = payload.attachment && typeof payload.attachment === 'object' ? payload.attachment : null;
  if (!existing) return null;
  if (safeStoredExternalMediaUrl(existing.externalUrl) === externalUrl) {
    return messageAttachmentView(row.message_type || existing.type, payload, row.message_id);
  }
  const nextPayload = {
    ...payload,
    attachment: {
      ...existing,
      externalUrl,
      ...(attachment.type && !existing.type ? { type: attachment.type } : {}),
      ...(attachment.filename && !existing.filename ? { filename: attachment.filename } : {}),
      ...(attachment.mimeType && !existing.mimeType ? { mimeType: attachment.mimeType } : {})
    }
  };
  await env.DB.prepare('UPDATE messages SET payload_json=?2 WHERE message_id=?1')
    .bind(row.message_id, JSON.stringify(nextPayload)).run();
  return messageAttachmentView(row.message_type || nextPayload.attachment.type, nextPayload, row.message_id);
}

async function findMessagesForProviderStatus(env, workspaceId, channelId, {
  providerMessageId = '',
  internalMessageId = '',
  paymentReferenceId = '',
  channelProfileId = ''
} = {}) {
  if (providerMessageId || internalMessageId) {
    const byId = await env.DB.prepare(`SELECT message_id,conversation_id,status,error,provider_message_id,payload_json,message_type
      FROM messages
      WHERE workspace_id=?1 AND channel_id=?2
        AND ((?3<>'' AND provider_message_id=?3) OR (?4<>'' AND message_id=?4))`)
      .bind(workspaceId, channelId, providerMessageId, internalMessageId).all();
    if ((byId.results || []).length) return byId.results;
  }
  // Meta payment statuses carry payment.reference_id from the order_details message.
  const referenceId = String(paymentReferenceId || '').trim().slice(0, 35);
  if (!referenceId) return [];
  const byReference = await env.DB.prepare(`SELECT m.message_id,m.conversation_id,m.status,m.error,m.provider_message_id,m.payload_json,m.message_type,
      COALESCE(NULLIF(m.route_channel_profile_id,''),b.scoped_profile_id,ci.profile_id,'') AS matched_profile_id
    FROM messages m
    LEFT JOIN conversations cv ON cv.workspace_id=m.workspace_id AND cv.conversation_id=m.conversation_id
    LEFT JOIN contact_identities ci ON ci.workspace_id=m.workspace_id
      AND ci.identity_id=COALESCE(NULLIF(m.identity_id,''),NULLIF(cv.identity_id,''),'')
    LEFT JOIN channel_identity_bindings b ON b.workspace_id=m.workspace_id
      AND b.identity_id=COALESCE(NULLIF(m.identity_id,''),NULLIF(cv.identity_id,''),'')
      AND b.channel_id=m.channel_id AND b.active=1
    WHERE m.workspace_id=?1 AND m.channel_id=?2 AND m.message_type='payment_request'
      AND json_extract(m.payload_json, '$.paymentRequest.referenceId')=?3
    ORDER BY m.timestamp DESC, m.message_id DESC LIMIT 20`)
    .bind(workspaceId, channelId, referenceId).all();
  let rows = byReference.results || [];
  // Scope Paid updates to the webhook customer (Meta statuses[].recipient_id).
  const recipient = whatsappPhoneDigits(channelProfileId);
  if (recipient) {
    rows = rows.filter((row) => whatsappProfileIdsEquivalent(row.matched_profile_id, recipient));
  }
  return rows.slice(0, 5).map((row) => ({
    message_id: row.message_id,
    conversation_id: row.conversation_id,
    status: row.status,
    error: row.error,
    provider_message_id: row.provider_message_id,
    payload_json: row.payload_json,
    message_type: row.message_type
  }));
}

async function applyProviderStatus(env, workspaceId, channelId, event, rawPayload) {
  const providerMessageId = String(event.providerMessageId || '');
  const internalMessageId = /^[A-Za-z0-9_-]{1,100}$/.test(String(event.internalMessageId || ''))
    ? String(event.internalMessageId) : '';
  const status = normalizeDeliveryStatus(event.status);
  // Meta PG payment webhooks use statuses[].type="payment" and status="captured"
  // (also documented as "success" in some examples). That is not a delivery state
  // and must not replace sent/delivered/read.
  const payment = event.payment?.status === 'paid' ? event.payment : null;
  const paymentReferenceId = String(payment?.referenceId || '').trim();
  const channelProfileId = whatsappPhoneDigits(event.channelProfileId || '');
  if ((!providerMessageId && !internalMessageId && !paymentReferenceId) || (!status && !payment)) return [];
  const paymentKey = payment
    ? `:pay:paid:${paymentReferenceId || providerMessageId || internalMessageId}:${channelProfileId || 'any'}`
    : '';
  const key = `${workspaceId}:${channelId}:status:${providerMessageId || internalMessageId || paymentReferenceId}:${status}:${event.timestamp || ''}${paymentKey}`;
  const dedupe = await env.DB.prepare(`INSERT OR IGNORE INTO webhook_events (event_key,channel_id,event_type,received_at,workspace_id)
    VALUES (?1,?2,'status',?3,?4)`).bind(key, channelId, new Date().toISOString(), workspaceId).run();
  if (!dedupe.meta?.changes) return [];
  try {
    // Status webhooks must not replace payload_json. Overwriting with the raw
    // provider receipt wiped outbound senderName (and other presentation fields)
    // so listMessages lost attribution after refresh. Timestamps are merged into
    // payload_json.statusHistory via persistMessageStatusHistory instead.
    let deliveryUpdated = !status;
    if (status) {
      const updated = await env.DB.prepare(`UPDATE messages SET
          status=CASE
            WHEN status='failed' THEN status
            WHEN ?4='failed' THEN 'failed'
            WHEN status='read' THEN status
            WHEN status='delivered' AND ?4='sent' THEN status
            ELSE ?4
          END,
          error=CASE
            WHEN status='failed' THEN error
            WHEN ?4='failed' THEN ?5
            WHEN status='read' THEN error
            WHEN status='delivered' AND ?4='sent' THEN error
            ELSE ?5
          END,
          provider_message_id=CASE WHEN provider_message_id='' AND ?3<>'' THEN ?3 ELSE provider_message_id END
        WHERE workspace_id=?1 AND channel_id=?2
          AND ((?3<>'' AND provider_message_id=?3) OR (?6<>'' AND message_id=?6))`)
        .bind(workspaceId, channelId, providerMessageId, status,
          String(event.error || '').slice(0, 500), internalMessageId).run();
      deliveryUpdated = Boolean(updated.meta?.changes);
    }
    const at = normalizeTimestamp(event.timestamp, new Date().toISOString());
    const changed = await findMessagesForProviderStatus(env, workspaceId, channelId, {
      providerMessageId,
      internalMessageId,
      paymentReferenceId,
      // Payment statuses also carry Meta recipient_id as channelProfileId.
      ...(payment ? { channelProfileId } : {})
    });
    if (!changed.length) {
      await env.DB.prepare('DELETE FROM webhook_events WHERE event_key=?1').bind(key).run();
      return [];
    }
    if (!deliveryUpdated && !payment) {
      await env.DB.prepare('DELETE FROM webhook_events WHERE event_key=?1').bind(key).run();
      return [];
    }
    const results = [];
    for (const row of changed) {
      const statusHistory = status && deliveryUpdated
        ? await persistMessageStatusHistory(env, row, status, at)
        : messageStatusHistoryView(safeJsonParse(row.payload_json, {}));
      if (payment) {
        // Mark Helixcer Paid only. Do not POST a WhatsApp order-status update;
        // that surfaces as a customer-visible "Status: Order processing…" bubble.
        await persistMessagePayment(env, row, payment, at);
      }
      let attachmentView = null;
      if (event.attachment?.externalUrl) {
        const fresh = statusHistory
          ? await env.DB.prepare(`SELECT message_id,conversation_id,status,error,provider_message_id,payload_json,message_type
              FROM messages WHERE message_id=?1`).bind(row.message_id).first()
          : row;
        attachmentView = await enrichOutboundAttachmentFromProviderEcho(env, fresh || row, event.attachment);
      }
      results.push({
        ...realtimeMessageStatus({ ...row, statusHistory }),
        ...(attachmentView ? { attachment: attachmentView } : {})
      });
    }
    return results;
  } catch (error) {
    await env.DB.prepare('DELETE FROM webhook_events WHERE event_key=?1').bind(key).run();
    throw error;
  }
}

async function applyProviderWatermarkStatus(env, workspaceId, channelId, event, rawPayload) {
  const channelProfileId = String(event.channelProfileId || '');
  const status = normalizeDeliveryStatus(event.status);
  const timestamp = normalizeTimestamp(event.timestamp, '');
  if (!channelProfileId || !timestamp || !['delivered', 'read'].includes(status)) return [];
  const key = `${workspaceId}:${channelId}:watermark:${channelProfileId}:${status}:${timestamp}`;
  const dedupe = await env.DB.prepare(`INSERT OR IGNORE INTO webhook_events (event_key,channel_id,event_type,received_at,workspace_id)
    VALUES (?1,?2,'status',?3,?4)`).bind(key, channelId, new Date().toISOString(), workspaceId).run();
  if (!dedupe.meta?.changes) return [];
  try {
    const updated = await env.DB.prepare(`UPDATE messages SET
        status=CASE
          WHEN status='failed' THEN status
          WHEN status='read' THEN status
          WHEN status='delivered' AND ?5='delivered' THEN status
          ELSE ?5
        END,
        error=CASE WHEN status='failed' THEN error ELSE '' END
      WHERE workspace_id=?1 AND channel_id=?2 AND direction='outbound' AND timestamp<=?4
        AND provider_message_id<>'' AND status IN ('submitted','sent','delivered','read')
        AND COALESCE(NULLIF(identity_id,''),(SELECT NULLIF(c.identity_id,'') FROM conversations c
          WHERE c.workspace_id=messages.workspace_id AND c.conversation_id=messages.conversation_id),'')
          IN (SELECT identity_id FROM channel_identity_bindings
          WHERE workspace_id=?1 AND channel_id=?2 AND scoped_profile_id=?3)`)
      .bind(workspaceId, channelId, channelProfileId, timestamp, status).run();
    if (!updated.meta?.changes) return [];
    const changed = await env.DB.prepare(`SELECT m.message_id,m.conversation_id,m.status,m.error,m.provider_message_id,m.payload_json FROM messages m
      WHERE m.workspace_id=?1 AND m.channel_id=?2 AND m.direction='outbound' AND m.timestamp<=?4
        AND m.provider_message_id<>'' AND m.status IN ('submitted','sent','delivered','read')
        AND COALESCE(NULLIF(m.identity_id,''),(SELECT NULLIF(c.identity_id,'') FROM conversations c
          WHERE c.workspace_id=m.workspace_id AND c.conversation_id=m.conversation_id),'')
          IN (SELECT identity_id FROM channel_identity_bindings
          WHERE workspace_id=?1 AND channel_id=?2 AND scoped_profile_id=?3)`)
      .bind(workspaceId, channelId, channelProfileId, timestamp).all();
    const results = [];
    for (const row of changed.results || []) {
      const statusHistory = await persistMessageStatusHistory(env, row, status, timestamp);
      results.push(realtimeMessageStatus({ ...row, statusHistory }));
    }
    return results;
  } catch (error) {
    await env.DB.prepare('DELETE FROM webhook_events WHERE event_key=?1').bind(key).run();
    throw error;
  }
}

function realtimeMessageStatus(row) {
  const payload = safeJsonParse(row.payload_json, {});
  const statusHistory = isPlainObject(row.statusHistory)
    ? messageStatusHistoryView({ statusHistory: row.statusHistory })
    : messageStatusHistoryView(payload);
  const paymentRequest = String(row.message_type || '') === 'payment_request'
    ? paymentRequestMessageView(payload)
    : null;
  return {
    messageId: String(row.message_id || ''),
    conversationId: String(row.conversation_id || ''),
    status: String(row.status || ''),
    error: String(row.error || ''),
    channelMessageId: String(row.provider_message_id || row.channelMessageId || ''),
    ...(statusHistory ? { statusHistory } : {}),
    ...(paymentRequest ? { paymentRequest } : {})
  };
}

function statusHistoryFieldForStatus(status) {
  const normalized = String(status || '').trim().toLowerCase();
  if (normalized === 'failed' || normalized === 'error') return 'failedAt';
  if (normalized === 'read' || normalized === 'seen') return 'readAt';
  if (normalized === 'delivered') return 'deliveredAt';
  if (['sent', 'submitted', 'accepted'].includes(normalized)) return 'sentAt';
  return '';
}

function mergeStatusHistoryPayload(payload, status, at) {
  const field = statusHistoryFieldForStatus(status);
  const when = String(at || '').trim().slice(0, 64);
  if (!field || !when) {
    return {
      payload: isPlainObject(payload) ? payload : {},
      history: messageStatusHistoryView(payload),
      changed: false
    };
  }
  const nextPayload = isPlainObject(payload) ? { ...payload } : {};
  const current = isPlainObject(nextPayload.statusHistory) ? { ...nextPayload.statusHistory } : {};
  let changed = false;
  if (!String(current[field] || '').trim()) {
    current[field] = when;
    changed = true;
  }
  if (String(current.updatedAt || '').trim() !== when) {
    current.updatedAt = when;
    changed = true;
  }
  if (changed) nextPayload.statusHistory = current;
  return { payload: nextPayload, history: messageStatusHistoryView(nextPayload), changed };
}

function paymentDetailFields(payment = {}) {
  const paymentId = String(payment.paymentId || '').trim().slice(0, 120);
  const paymentMethod = String(payment.paymentMethod || '').trim().toLowerCase().slice(0, 40);
  const gatewayOrderId = String(payment.gatewayOrderId || '').trim().slice(0, 120);
  const gatewayType = String(payment.gatewayType || '').trim().toLowerCase().slice(0, 40);
  return {
    ...(paymentId ? { paymentId } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
    ...(gatewayOrderId ? { gatewayOrderId } : {}),
    ...(gatewayType ? { gatewayType } : {})
  };
}

async function persistMessagePayment(env, row, payment, at) {
  if (payment?.status !== 'paid' || !row?.message_id) return null;
  const existingPayload = safeJsonParse(row.payload_json, {});
  const request = isPlainObject(existingPayload.paymentRequest) ? existingPayload.paymentRequest : null;
  if (!request) return null;
  const details = paymentDetailFields(payment);
  const alreadyPaid = String(request.paymentStatus || '').toLowerCase() === 'paid';
  const missingDetail = Object.keys(details).some((key) => !String(request[key] || '').trim());
  if (alreadyPaid && !missingDetail) {
    return paymentRequestMessageView(existingPayload);
  }
  const nextPayload = {
    ...existingPayload,
    paymentRequest: {
      ...request,
      ...details,
      paymentStatus: 'paid',
      paidAt: String(request.paidAt || at || '').slice(0, 64)
    }
  };
  const json = JSON.stringify(nextPayload);
  await env.DB.prepare('UPDATE messages SET payload_json=?2 WHERE message_id=?1')
    .bind(row.message_id, json).run();
  row.payload_json = json;
  row.message_type = row.message_type || 'payment_request';
  return paymentRequestMessageView(nextPayload);
}

async function persistMessageStatusHistory(env, row, status, at) {
  if (!row?.message_id) return null;
  const existingPayload = safeJsonParse(row.payload_json, {});
  const { payload, history, changed } = mergeStatusHistoryPayload(existingPayload, status, at);
  if (!changed || !history) return messageStatusHistoryView(existingPayload);
  // Merge only statusHistory keys; never replace the full presentation payload.
  const json = JSON.stringify(payload);
  await env.DB.prepare('UPDATE messages SET payload_json=?2 WHERE message_id=?1')
    .bind(row.message_id, json).run();
  row.payload_json = json;
  return history;
}

function whatsappPaymentCapture(status) {
  // Meta PG deep-integration docs: statuses[].type = "payment",
  // statuses[].status = captured | pending, with payment.reference_id.
  // Nested payment.transaction carries id / pg_transaction_id / method.type.
  // Some examples also use outer status "success"; accept both paid signals.
  const type = String(status?.type || '').toLowerCase();
  const payment = isPlainObject(status?.payment) ? status.payment : null;
  if (type !== 'payment' || !payment) return null;
  const raw = String(status?.status || '').trim().toLowerCase();
  if (raw !== 'captured' && raw !== 'success') return null;
  const referenceId = String(payment.reference_id || '').trim().slice(0, 35);
  return {
    status: 'paid',
    ...(referenceId ? { referenceId } : {}),
    ...extractMetaPaymentDetails(payment)
  };
}

const PAYMENT_LOOKUP_MIN_INTERVAL_MS = 60_000;
const PAYMENT_LOOKUP_MAX_PER_LIST = 3;

function paymentRequestNeedsLookup(request) {
  if (!request) return false;
  if (!isGatewayPaymentProvider(request.providerType)) return false;
  const paid = String(request.paymentStatus || '').toLowerCase() === 'paid';
  if (!paid) return true;
  // Enrich already-paid cards that are missing Meta payment id / method.
  return !String(request.paymentId || '').trim() || !String(request.paymentMethod || '').trim();
}

async function reconcileWhatsAppPaymentLookups(env, workspaceId, rows) {
  const candidates = [];
  for (const row of rows || []) {
    if (String(row?.message_type || '') !== 'payment_request') continue;
    const payload = safeJsonParse(row.payload_json, {});
    const request = isPlainObject(payload.paymentRequest) ? payload.paymentRequest : null;
    if (!paymentRequestNeedsLookup(request)) continue;
    const configurationName = String(request.configurationName || '').trim();
    const referenceId = String(request.referenceId || '').trim();
    if (!configurationName || !referenceId) continue;
    const lastLookup = Date.parse(String(request.paymentLookupAt || ''));
    if (Number.isFinite(lastLookup) && (Date.now() - lastLookup) < PAYMENT_LOOKUP_MIN_INTERVAL_MS) continue;
    candidates.push({ row, payload, request, configurationName, referenceId });
    if (candidates.length >= PAYMENT_LOOKUP_MAX_PER_LIST) break;
  }
  if (!candidates.length) return;

  const channelCache = new Map();
  const changes = [];
  for (const candidate of candidates) {
    const channelId = String(candidate.row.channel_id || '');
    if (!channelId) continue;
    let channelCtx = channelCache.get(channelId);
    if (!channelCtx) {
      // getChannel already filters enabled=1; it does not expose an enabled flag.
      const channel = await getChannel(env, channelId, 'whatsapp_cloud', workspaceId).catch(() => null);
      if (!channel) {
        channelCache.set(channelId, null);
        continue;
      }
      const credentials = await readChannelCredentials(env, channel).catch(() => null);
      channelCtx = credentials?.accessToken && channel.config?.phoneNumberId
        ? { channel, credentials }
        : null;
      channelCache.set(channelId, channelCtx);
    }
    if (!channelCtx) continue;

    const lookedUpAt = new Date().toISOString();
    const beforePayment = paymentRequestMessageView(candidate.payload);
    const lookup = await lookupWhatsAppPaymentStatus(
      env,
      channelCtx.channel,
      channelCtx.credentials,
      {
        configurationName: candidate.configurationName,
        referenceId: candidate.referenceId
      }
    ).catch(() => null);

    if (lookup?.status === 'captured') {
      await persistMessagePayment(env, candidate.row, {
        status: 'paid',
        referenceId: lookup.referenceId || candidate.referenceId,
        paymentId: lookup.paymentId,
        paymentMethod: lookup.paymentMethod,
        gatewayOrderId: lookup.gatewayOrderId,
        gatewayType: lookup.gatewayType
      }, lookedUpAt);
      const afterPayment = paymentRequestMessageView(safeJsonParse(candidate.row.payload_json, {}));
      if (JSON.stringify(beforePayment) !== JSON.stringify(afterPayment)) {
        changes.push(realtimeMessageStatus(candidate.row));
      }
      continue;
    }

    const nextPayload = {
      ...candidate.payload,
      paymentRequest: {
        ...candidate.request,
        paymentLookupAt: lookedUpAt
      }
    };
    const json = JSON.stringify(nextPayload);
    await env.DB.prepare('UPDATE messages SET payload_json=?2 WHERE message_id=?1')
      .bind(candidate.row.message_id, json).run();
    candidate.row.payload_json = json;
  }
  if (changes.length) await broadcastMessageStatusChanges(env, workspaceId, changes);
}

/** Normalize Interakt/live statusHistory timestamps into the shared payload shape. */
function normalizeStoredStatusHistory(history) {
  if (!isPlainObject(history)) return null;
  const next = {};
  for (const key of ['sentAt', 'deliveredAt', 'readAt', 'failedAt', 'updatedAt']) {
    const value = normalizeTimestamp(history[key], '');
    if (value) next[key] = value;
  }
  return Object.keys(next).length ? next : null;
}

/**
 * Fill missing statusHistory keys from an import source (Interakt) without
 * overwriting times already recorded by live WhatsApp webhooks.
 */
function mergeImportedStatusHistory(existingPayload, incomingHistory) {
  const incoming = normalizeStoredStatusHistory(incomingHistory);
  const current = isPlainObject(existingPayload?.statusHistory)
    ? { ...existingPayload.statusHistory }
    : {};
  if (!incoming) {
    const history = messageStatusHistoryView({ statusHistory: current });
    return { history, changed: false, merged: history || null };
  }
  let changed = false;
  for (const [key, value] of Object.entries(incoming)) {
    if (!String(current[key] || '').trim()) {
      current[key] = value;
      changed = true;
    }
  }
  const history = messageStatusHistoryView({ statusHistory: current });
  return { history, changed, merged: history || null };
}

async function broadcastMessageStatusChanges(env, workspaceId, changes) {
  const unique = new Map();
  for (const change of changes || []) {
    if (!change?.messageId || !change?.conversationId || !change?.status) continue;
    unique.set(change.messageId, change);
  }
  for (const change of unique.values()) {
    await broadcast(env, workspaceId, {
      type: 'message.updated',
      messageId: change.messageId,
      conversationId: change.conversationId,
      status: change.status,
      channelMessageId: String(change.channelMessageId || ''),
      message: change
    });
    await syncCampaignRecipientStatus(env, workspaceId, change.messageId, change.status, change.error || '');
  }
}

async function seedDemo(env, workspaceId, principal) {
  const now = new Date().toISOString();
  const channelId = workspaceId === 'ws_default' ? 'demo-web' : `demo-web-${workspaceId}`;
  const contactId = crypto.randomUUID();
  const identityId = crypto.randomUUID();
  const bindingId = crypto.randomUUID();
  const conversationId = crypto.randomUUID();
  const profileId = `demo-${contactId}`;
  await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO channels (channel_id,name,connector_type,enabled,capabilities_json,config_json,secret_key,created_at,updated_at,workspace_id)
      VALUES (?1,'Website chat','web_chat',1,'["text"]','{}','DEMO_WEB',?2,?2,?3)`).bind(channelId, now, workspaceId),
    env.DB.prepare(`INSERT INTO contacts
        (contact_id,display_name,whatsapp_opt_in,whatsapp_opt_in_updated_at,whatsapp_opt_in_source,created_at,updated_at,workspace_id)
      VALUES (?1,?2,?3,?4,'default',?4,?4,?5)`).bind(contactId, 'Demo customer', WHATSAPP_OPT_IN, now, workspaceId),
    env.DB.prepare(`INSERT INTO contact_identities
        (identity_id,workspace_id,contact_id,platform,profile_id,display_name,metadata_json,created_at,updated_at)
      VALUES (?1,?2,?3,'web_chat',?4,'Demo customer','{"isPrimary":true}',?5,?5)`)
      .bind(identityId, workspaceId, contactId, profileId, now),
    env.DB.prepare(`INSERT INTO channel_identity_bindings
        (binding_id,workspace_id,identity_id,channel_id,scoped_profile_id,metadata_json,active,
         first_seen_at,last_seen_at,last_inbound_at,last_conversation_id,created_at,updated_at)
      VALUES (?1,?2,?3,?4,?5,'{}',1,?6,?6,?6,?7,?6,?6)`)
      .bind(bindingId, workspaceId, identityId, channelId, profileId, now, conversationId),
    env.DB.prepare(`INSERT INTO channel_identities (identity_id,contact_id,channel_id,channel_profile_id,display_name,created_at,workspace_id)
      VALUES (?1,?2,?3,?4,?5,?6,?7)`).bind(bindingId, contactId, channelId, profileId, 'Demo customer', now, workspaceId),
    env.DB.prepare(`INSERT INTO conversations (conversation_id,contact_id,channel_id,identity_id,status,subject,last_message_at,unread_count,created_at,updated_at,workspace_id)
      VALUES (?1,?2,?3,?4,'open','Demo customer',?5,1,?5,?5,?6)`).bind(conversationId, contactId, channelId, identityId, now, workspaceId),
    env.DB.prepare(`INSERT INTO messages (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,status,timestamp,workspace_id)
      VALUES (?1,?2,?3,?4,?5,'inbound','text','Hello! This is a demo conversation.','received',?6,?7)`)
      .bind(crypto.randomUUID(), conversationId, contactId, channelId, identityId, now, workspaceId)
  ]);
  await audit(env, principal, 'seed', 'conversation', conversationId, { channelId });
  return { ok: true, channelId, contactId, conversationId };
}

async function listCampaigns(env, workspaceId, principal) {
  const allowed = restrictedChannelIds(principal);
  const rows = await env.DB.prepare(`SELECT c.*, ch.name AS channel_name, ch.connector_type, ch.provider_type
    FROM campaigns c
    LEFT JOIN channels ch ON ch.workspace_id=c.workspace_id AND ch.channel_id=c.channel_id
    WHERE c.workspace_id=?1
    ORDER BY c.created_at DESC
    LIMIT 100`).bind(workspaceId).all();
  return (rows.results || [])
    .filter((row) => !allowed || allowed.includes(row.channel_id))
    .map((row) => serializeCampaign(row));
}

async function getCampaignDetail(env, workspaceId, campaignId, principal, { pendingLimit = 0 } = {}) {
  const id = cleanId(campaignId, 'Campaign ID');
  const row = await env.DB.prepare(`SELECT c.*, ch.name AS channel_name, ch.connector_type, ch.provider_type
    FROM campaigns c
    LEFT JOIN channels ch ON ch.workspace_id=c.workspace_id AND ch.channel_id=c.channel_id
    WHERE c.workspace_id=?1 AND c.campaign_id=?2`).bind(workspaceId, id).first();
  if (!row) throw httpError(404, 'Campaign not found.');
  assertPrincipalChannelAccess(principal, row.channel_id);
  const recipients = await env.DB.prepare(`SELECT r.*, m.status AS message_status, m.text AS message_text, m.timestamp AS message_timestamp
    FROM campaign_recipients r
    LEFT JOIN messages m ON m.workspace_id=r.workspace_id AND m.message_id=r.message_id
    WHERE r.workspace_id=?1 AND r.campaign_id=?2
      ${pendingLimit ? "AND r.status='pending' AND r.message_id=''" : ''}
    ORDER BY r.created_at, r.recipient_id ${pendingLimit ? 'LIMIT ' + Math.max(1, Math.min(50, Number(pendingLimit) || 10)) : ''}`).bind(workspaceId, id).all();
  const items = (recipients.results || []).map((item) => {
    const messageStatus = String(item.message_status || '');
    const status = messageStatus
      ? preferCampaignRecipientStatus(item.status, messageStatus)
      : item.status;
    return serializeCampaignRecipient({ ...item, status });
  });
  const counts = pendingLimit ? null : campaignCountsFromRows(items);
  return { item: serializeCampaign(row, counts), recipients: items };
}

function parseCampaignScheduledAt(value) {
  if (value === undefined || value === null || value === '') return '';
  const raw = String(value).trim();
  if (!raw || raw.length > 64) throw httpError(400, 'Schedule time is invalid.');
  const when = new Date(raw);
  if (Number.isNaN(when.getTime())) throw httpError(400, 'Schedule time is invalid.');
  const iso = when.toISOString();
  const min = Date.now() + 30 * 1000;
  if (when.getTime() < min) throw httpError(400, 'Schedule time must be at least 30 seconds from now.');
  const max = Date.now() + 366 * 24 * 60 * 60 * 1000;
  if (when.getTime() > max) throw httpError(400, 'Schedule time must be within one year.');
  return iso;
}

function campaignIncludeOptOutFromMapping(fieldMapping) {
  const details = isPlainObject(fieldMapping?.__campaignDetails) ? fieldMapping.__campaignDetails : {};
  return details.includeOptOutContacts === true;
}

async function isExistingWhatsAppOptOutProfile(env, workspaceId, profileId) {
  const raw = String(profileId || '').trim();
  if (!raw) return false;
  const digits = raw.replace(/\D/g, '');
  try {
    const row = await env.DB.prepare(`
      SELECT c.whatsapp_opt_in
      FROM contact_identities ci
      JOIN contacts c ON c.workspace_id=ci.workspace_id AND c.contact_id=ci.contact_id
      WHERE ci.workspace_id=?1
        AND ci.platform='whatsapp'
        AND (ci.profile_id=?2 OR (?3!='' AND ci.profile_id=?3))
      LIMIT 1
    `).bind(workspaceId, raw, digits).first();
    return normalizeWhatsAppOptInStatus(row?.whatsapp_opt_in) === WHATSAPP_OPT_OUT;
  } catch (error) {
    if (/no such column|no such table/i.test(String(error?.message || error))) return false;
    throw error;
  }
}

function validateCampaignPayload(payload) {
  if (!isPlainObject(payload)) throw httpError(400, 'Campaign must be a JSON object.');
  rejectUnknownKeys(payload, new Set([
    'name', 'channelId', 'audienceSource', 'recipients', 'fieldMapping',
    'messageType', 'template', 'variableMappings', 'text', 'textVariables', 'previewText', 'mediaPreview',
    'uploading', 'scheduledAt', 'includeOptOutContacts'
  ]), 'campaign');
  const name = cleanRequired(payload.name, 'Campaign name', 120);
  const channelId = cleanId(payload.channelId, 'Channel ID');
  const audienceSource = String(payload.audienceSource || 'contacts').trim();
  if (!CAMPAIGN_AUDIENCE_SOURCES.includes(audienceSource)) {
    throw httpError(400, 'Audience source must be contacts or upload.');
  }
  const messageType = String(payload.messageType || '').trim();
  if (!CAMPAIGN_MESSAGE_TYPES.includes(messageType)) {
    throw httpError(400, 'Message type must be template or text.');
  }
  if (!Array.isArray(payload.recipients) || !payload.recipients.length) {
    throw httpError(400, 'Select at least one recipient.');
  }
  const fieldMapping = payload.fieldMapping === undefined ? {} : payload.fieldMapping;
  if (!isPlainObject(fieldMapping)) throw httpError(400, 'Field mapping must be an object.');
  const includeOptOutContacts = payload.includeOptOutContacts === true
    || campaignIncludeOptOutFromMapping(fieldMapping);
  const nextFieldMapping = {
    ...fieldMapping,
    __campaignDetails: {
      ...(isPlainObject(fieldMapping.__campaignDetails) ? fieldMapping.__campaignDetails : {}),
      includeOptOutContacts
    }
  };
  const variableMappings = payload.variableMappings === undefined ? [] : payload.variableMappings;
  if (!Array.isArray(variableMappings) || variableMappings.length > 100) {
    throw httpError(400, 'Variable mappings must be an array with no more than 100 items.');
  }
  const textVariables = payload.textVariables === undefined ? [] : payload.textVariables;
  if (!Array.isArray(textVariables) || textVariables.length > 100) {
    throw httpError(400, 'Text variables must be an array with no more than 100 items.');
  }
  let template = null;
  let text = '';
  if (messageType === 'template') {
    if (!isPlainObject(payload.template)) throw httpError(400, 'WhatsApp campaigns require a template.');
    template = {
      name: cleanRequired(payload.template.name, 'Template name', 512),
      language: {
        code: cleanRequired(payload.template.language?.code || payload.template.language, 'Template language', 35)
      }
    };
  } else {
    text = cleanRequired(payload.text, 'Message text', MAX_TEXT_LENGTH);
  }
  const previewText = payload.previewText === undefined
    ? ''
    : cleanOptionalText(payload.previewText, 'Preview text', MAX_TEMPLATE_PREVIEW_LENGTH);
  const mediaPreview = payload.mediaPreview === undefined ? null : validateTemplateMediaPreview(payload.mediaPreview);
  const scheduledAt = parseCampaignScheduledAt(payload.scheduledAt);
  return {
    uploading: payload.uploading === true,
    name,
    channelId,
    audienceSource,
    includeOptOutContacts,
    messageType,
    recipients: payload.recipients,
    fieldMapping: nextFieldMapping,
    variableMappings,
    textVariables,
    template,
    text,
    previewText,
    mediaPreview,
    scheduledAt
  };
}

async function prepareCampaignRecipientRows(env, workspaceId, input) {
  const recipientRows = [];
  const includeOptOutContacts = input.includeOptOutContacts === true
    || campaignIncludeOptOutFromMapping(input.fieldMapping);
  for (const [index, raw] of input.recipients.entries()) {
    if (!isPlainObject(raw)) throw httpError(400, `Recipient ${index + 1} must be an object.`);
    if (input.audienceSource === 'contacts') {
      rejectUnknownKeys(raw, new Set(['contactId']), `recipient ${index + 1}`);
      const contactId = cleanId(raw.contactId, 'Contact ID');
      let contact;
      try {
        contact = await env.DB.prepare(`SELECT contact_id,display_name,company,tags_json,whatsapp_opt_in FROM contacts
          WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId).first();
      } catch (error) {
        if (/no such column/i.test(String(error?.message || error))) {
          contact = await env.DB.prepare(`SELECT contact_id,display_name,company,tags_json FROM contacts
            WHERE workspace_id=?1 AND contact_id=?2`).bind(workspaceId, contactId).first();
        } else {
          throw error;
        }
      }
      if (!contact) throw httpError(404, `Contact not found for recipient ${index + 1}.`);
      if (!includeOptOutContacts
        && normalizeWhatsAppOptInStatus(contact.whatsapp_opt_in) === WHATSAPP_OPT_OUT) {
        throw httpError(409, `Contact ${contact.display_name || contactId} has opted out of WhatsApp campaigns.`);
      }
      recipientRows.push({
        recipientId: crypto.randomUUID(),
        contactId,
        displayName: contact.display_name || '',
        profileId: '',
        rowJson: '{}'
      });
    } else {
      rejectUnknownKeys(raw, new Set(['row', 'displayName', 'profileId', 'company', 'tags']), `recipient ${index + 1}`);
      const row = isPlainObject(raw.row) ? raw.row : {};
      const mapped = mapUploadRecipient(row, input.fieldMapping, index);
      // Bulk upload always excludes contacts that already opted out.
      if (await isExistingWhatsAppOptOutProfile(env, workspaceId, mapped.profileId)) {
        continue;
      }
      recipientRows.push({
        recipientId: crypto.randomUUID(),
        contactId: '',
        displayName: mapped.displayName,
        profileId: mapped.profileId,
        rowJson: JSON.stringify({
          ...row,
          __mapped: {
            displayName: mapped.displayName,
            profileId: mapped.profileId,
            company: mapped.company,
            tags: mapped.tags
          }
        })
      });
    }
  }

  return recipientRows;
}

async function createCampaign(env, workspaceId, payload, principal) {
  const input = validateCampaignPayload(payload);
  const channel = await getChannel(env, input.channelId, '', workspaceId);
  if (!channel) throw httpError(400, 'Unknown or disabled channel.');
  assertPrincipalChannelAccess(principal, channel.channelId);
  await assertChannelReadyForConversation(env, workspaceId, channel);
  const connectorType = logicalConnectorType(channel);
  if (input.messageType === 'template' && connectorType !== 'whatsapp_cloud') {
    throw httpError(409, 'Template campaigns are available only for WhatsApp channels.');
  }
  if (input.messageType === 'text' && connectorType === 'whatsapp_cloud') {
    throw httpError(409, 'WhatsApp campaigns must use an approved template.');
  }

  const now = new Date().toISOString();
  const campaignId = crypto.randomUUID();
  const recipientRows = await prepareCampaignRecipientRows(env, workspaceId, input);
  if (!recipientRows.length && !input.uploading) {
    throw httpError(400, input.audienceSource === 'upload'
      ? 'No recipients left after excluding opted-out contacts.'
      : 'Select at least one recipient.');
  }
  const scheduledAt = input.scheduledAt || '';
  const campaignStatus = scheduledAt ? 'scheduled' : 'queued';
  const jobState = input.uploading ? 'uploading' : (scheduledAt ? 'scheduled' : 'active');

  const counts = campaignCountsFromRows(recipientRows.map(() => ({ status: 'pending' })));
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO campaigns
        (campaign_id,workspace_id,name,channel_id,audience_source,message_type,template_name,template_language,
         message_body,variable_mapping_json,field_mapping_json,status,total_count,pending_count,sent_count,
         delivered_count,read_count,failed_count,created_by,created_at,updated_at,completed_at,scheduled_at)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?16,?12,?13,0,0,0,0,?14,?15,?15,'',?17)`)
      .bind(
        campaignId, workspaceId, input.name, channel.channelId, input.audienceSource, input.messageType,
        input.template?.name || '', input.template?.language?.code || '', input.text || '',
        JSON.stringify({
          variableMappings: input.variableMappings,
          textVariables: input.textVariables,
          previewText: input.previewText,
          mediaPreview: input.mediaPreview
        }),
        JSON.stringify(input.fieldMapping || {}),
        counts.totalCount, counts.pendingCount,
        principal?.user?.email || principal?.user?.displayName || '', now,
        campaignStatus, scheduledAt
      ),
    env.DB.prepare("INSERT INTO campaign_jobs (campaign_id,workspace_id,principal_json,state,lease_until,created_at) VALUES (?1,?2,?3,?5,'',?4)")
      .bind(campaignId, workspaceId, JSON.stringify({ user: { userId: principal?.user?.userId, email: principal?.user?.email, displayName: principal?.user?.displayName }, membership: principal?.membership, workspace: principal?.workspace, permissions: principal?.permissions, authType: principal?.authType }), now, jobState),
    ...recipientRows.map((recipient) => env.DB.prepare(`INSERT INTO campaign_recipients
        (recipient_id,campaign_id,workspace_id,contact_id,conversation_id,message_id,display_name,profile_id,
         row_json,status,error,created_at,updated_at)
      VALUES (?1,?2,?3,?4,'','',?5,?6,?7,'pending','',?8,?8)`)
      .bind(
        recipient.recipientId, campaignId, workspaceId, recipient.contactId,
        recipient.displayName, recipient.profileId, recipient.rowJson, now
      ))
  ]);
  await audit(env, principal, 'create', 'campaign', campaignId, {
    channelId: channel.channelId, totalCount: counts.totalCount, messageType: input.messageType,
    scheduledAt: scheduledAt || undefined
  });
  const item = (await getCampaignDetail(env, workspaceId, campaignId, principal)).item;
  return { ok: true, campaignId, item, uploading: input.uploading, scheduled: Boolean(scheduledAt) };
}

function mapUploadRecipient(row, fieldMapping, index) {
  if (!isPlainObject(fieldMapping)) throw httpError(400, 'Upload campaigns require a field mapping.');
  const readMapped = (key) => {
    const header = String(fieldMapping[key] || '').trim();
    if (!header || header === '__skip') return '';
    return String(row?.[header] ?? '').trim();
  };
  const profileId = readMapped('profileId');
  if (!profileId) throw httpError(400, `Recipient ${index + 1} is missing a messaging ID / phone value.`);
  const displayName = readMapped('displayName') || profileId;
  const company = readMapped('company');
  const tagsRaw = readMapped('tags');
  const tags = tagsRaw
    ? tagsRaw.split(/[,;|]/).map((item) => item.trim()).filter(Boolean).slice(0, 20)
    : [];
  return { displayName: displayName.slice(0, 120), profileId: profileId.slice(0, 512), company: company.slice(0, 160), tags };
}

async function uploadCampaignTemplateMedia(env, workspaceId, request, principal) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().startsWith('multipart/form-data;')) {
    throw httpError(415, 'Content-Type must be multipart/form-data.');
  }
  let form;
  try { form = await request.formData(); } catch { throw httpError(400, 'Multipart media data is invalid.'); }
  const channelId = cleanId(form.get('channelId'), 'Channel ID');
  const channel = await getChannel(env, channelId, 'whatsapp_cloud', workspaceId);
  if (!channel) throw httpError(404, 'WhatsApp channel not found.');
  assertPrincipalChannelAccess(principal, channelId);
  const file = form.get('file');
  if (!file || typeof file !== 'object' || typeof file.arrayBuffer !== 'function') {
    throw httpError(400, 'A file field is required.');
  }
  const mediaType = String(form.get('type') || '').toLowerCase();
  const attachment = validateWhatsAppAttachment(file, '', 'whatsapp_cloud');
  if (mediaType && mediaType !== attachment.type) {
    throw httpError(400, `Expected a ${mediaType} file for this template header.`);
  }
  const mediaId = await uploadWhatsAppMedia(env, channel, file, attachment);
  return {
    ok: true,
    mediaId,
    filename: attachment.filename,
    mimeType: attachment.mimeType,
    size: attachment.size,
    type: attachment.type
  };
}

async function queueCampaignRecipientMessage(env, workspaceId, campaignId, recipient, messageId, conversationId) {
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare(`INSERT OR IGNORE INTO outbox
      (outbox_id,message_id,attempts,max_attempts,next_attempt_at,status,last_error,created_at,updated_at,workspace_id)
      SELECT ?1,?2,0,6,?3,'pending','',?3,?3,?4 FROM messages
      WHERE workspace_id=?4 AND message_id=?2 AND status IN ('pending','queued','retrying')
        AND EXISTS (SELECT 1 FROM campaigns WHERE workspace_id=?4 AND campaign_id=?5 AND status IN ('queued','sending'))`)
      .bind(crypto.randomUUID(), messageId, now, workspaceId, campaignId),
    env.DB.prepare(`UPDATE campaign_recipients SET message_id=?4,conversation_id=?5,
      status=CASE WHEN EXISTS (SELECT 1 FROM campaigns WHERE workspace_id=?1 AND campaign_id=?2 AND status='cancelled') THEN 'cancelled'
        ELSE COALESCE((SELECT CASE WHEN status IN ('sent','delivered','read','failed') THEN status ELSE 'queued' END
        FROM messages WHERE workspace_id=?1 AND message_id=?4),'queued') END,updated_at=?6
      WHERE workspace_id=?1 AND campaign_id=?2 AND recipient_id=?3`)
      .bind(workspaceId, campaignId, recipient.recipientId, messageId, conversationId, now)
  ]);
}

async function readCampaignJson(request) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().includes('application/json')) throw httpError(415, 'Content-Type must be application/json.');
  try { return JSON.parse(await readBoundedText(request, 256 * 1024)); }
  catch (error) { if (error.status) throw error; throw httpError(400, 'Invalid JSON body.'); }
}

async function wakeCampaignRunner(env, campaignId) {
  const runner = env.INBOX_HUB.get(env.INBOX_HUB.idFromName('campaign-runner:' + campaignId));
  const response = await runner.fetch('https://hub.internal/campaign-wake', {method:'POST',body:JSON.stringify({campaignId})});
  if (!response.ok) throw new Error('Campaign runner could not be scheduled.');
}

async function promoteDueScheduledCampaigns(env) {
  const now = new Date().toISOString();
  const due = await env.DB.prepare(`SELECT workspace_id,campaign_id FROM campaigns
    WHERE status='scheduled' AND scheduled_at<>'' AND scheduled_at<=?1
    ORDER BY scheduled_at ASC LIMIT 50`).bind(now).all();
  const promoted = [];
  for (const row of due.results || []) {
    const changed = await env.DB.prepare(`UPDATE campaigns SET status='queued',updated_at=?3
      WHERE workspace_id=?1 AND campaign_id=?2 AND status='scheduled' AND scheduled_at<>'' AND scheduled_at<=?3`)
      .bind(row.workspace_id, row.campaign_id, now).run();
    if (!changed.meta?.changes) continue;
    await env.DB.prepare(`UPDATE campaign_jobs SET state='active'
      WHERE workspace_id=?1 AND campaign_id=?2 AND state IN ('scheduled','done')`)
      .bind(row.workspace_id, row.campaign_id).run();
    promoted.push(row.campaign_id);
  }
  return promoted;
}

async function wakeCampaignRunners(env) {
  const promoted = await promoteDueScheduledCampaigns(env);
  const jobs = await env.DB.prepare(`SELECT j.campaign_id FROM campaign_jobs j JOIN campaigns c
    ON c.workspace_id=j.workspace_id AND c.campaign_id=j.campaign_id
    WHERE j.state IN ('active','done') AND c.status IN ('queued','sending')
      AND (j.state='active' OR EXISTS (SELECT 1 FROM outbox o JOIN campaign_recipients r ON r.message_id=o.message_id
        WHERE r.campaign_id=j.campaign_id AND r.workspace_id=j.workspace_id AND o.status IN ('pending','processing')))
    ORDER BY j.created_at LIMIT 50`).all();
  const campaignIds = [...new Set([...(promoted || []), ...((jobs.results || []).map((job) => job.campaign_id))])];
  await runCampaignConcurrent(campaignIds.map((campaignId) => ({ campaign_id: campaignId })), 3, (job) => wakeCampaignRunner(env, job.campaign_id));
}

async function runCampaignAlarm(env, campaignId) {
  const job = await env.DB.prepare(`SELECT j.*,c.status AS campaign_status FROM campaign_jobs j JOIN campaigns c
    ON c.workspace_id=j.workspace_id AND c.campaign_id=j.campaign_id WHERE j.campaign_id=?1`).bind(campaignId).first();
  if (!job || !['active','done'].includes(job.state) || !['queued','sending'].includes(job.campaign_status)) return 0;
  const now = new Date().toISOString();
  if (job.lease_until > now) return Date.parse(job.lease_until) + 1000;
  const lease = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  const claim = await env.DB.prepare(`UPDATE campaign_jobs SET lease_until=?2 WHERE campaign_id=?1
    AND state IN ('active','done') AND lease_until<=?3`).bind(campaignId,lease,now).run();
  if (!claim.meta?.changes) return Date.now() + 2000;
  try {
    const principal = safeJsonParse(job.principal_json, {});
    if (job.state === 'active') await processCampaign(env,job.workspace_id,campaignId,principal,10);
    // Sending follows preparation immediately, eliminating the extra cron-cycle wait.
    await retryDueMessages(env,{campaignId});
    const remaining = await env.DB.prepare(`SELECT COUNT(*) AS total FROM campaign_recipients
      WHERE workspace_id=?1 AND campaign_id=?2 AND status='pending' AND message_id=''`).bind(job.workspace_id,campaignId).first();
    await env.DB.prepare(`UPDATE campaign_jobs SET state=CASE WHEN state IN ('active','done') THEN ?3 ELSE state END,
      lease_until='' WHERE campaign_id=?1 AND lease_until=?2`).bind(campaignId,lease,Number(remaining?.total) ? 'active':'done').run();
    const campaign = await finalizeCampaign(env,job.workspace_id,campaignId,principal);
    if (!['queued','sending'].includes(campaign.status)) return 0;
    if (Number(remaining?.total)) return Date.now() + 1000;
    const outbox = await env.DB.prepare(`SELECT MIN(CASE WHEN o.status='processing' THEN ?3 ELSE o.next_attempt_at END) AS due
      FROM outbox o JOIN campaign_recipients r ON r.message_id=o.message_id AND r.workspace_id=o.workspace_id
      WHERE r.workspace_id=?1 AND r.campaign_id=?2 AND o.status IN ('pending','processing')`)
      .bind(job.workspace_id,campaignId,new Date(Date.now()+5*60*1000).toISOString()).first();
    return outbox?.due ? Math.max(Date.now()+1000,Date.parse(outbox.due)) : 0;
  } catch (error) {
    console.error('campaign_runner_retry',{campaignId,error:cleanError(error)});
    await env.DB.prepare("UPDATE campaign_jobs SET lease_until='' WHERE campaign_id=?1 AND lease_until=?2").bind(campaignId,lease).run();
    return Date.now() + 10000;
  }
}

async function appendCampaignRecipients(env, workspaceId, campaignId, payload, principal) {
  rejectUnknownKeys(payload,new Set(['chunkId','recipients','finalize']),'campaign upload');
  const chunkId = cleanId(payload.chunkId,'Chunk ID');
  const requestHash = await hashText(JSON.stringify(payload));
  const existing = await env.DB.prepare('SELECT request_hash FROM campaign_upload_chunks WHERE workspace_id=?1 AND campaign_id=?2 AND chunk_id=?3')
    .bind(workspaceId,campaignId,chunkId).first();
  const campaign = await env.DB.prepare('SELECT * FROM campaigns WHERE workspace_id=?1 AND campaign_id=?2').bind(workspaceId,campaignId).first();
  if (!campaign) throw httpError(404,'Campaign not found.');
  assertPrincipalChannelAccess(principal,campaign.channel_id);
  if (existing) {
    if (existing.request_hash !== requestHash) throw httpError(409,'This upload chunk was already used with different content.');
    return {ok:true,campaignId,item:serializeCampaign(campaign),uploading:payload.finalize !== true};
  }
  const job = await env.DB.prepare('SELECT state FROM campaign_jobs WHERE workspace_id=?1 AND campaign_id=?2').bind(workspaceId,campaignId).first();
  if (job?.state !== 'uploading' || !['queued','scheduled'].includes(campaign.status)) throw httpError(409,'This campaign is no longer accepting recipients.');
  if (!Array.isArray(payload.recipients)) throw httpError(400,'Recipients must be an array.');
  const fieldMapping = safeJsonParse(campaign.field_mapping_json,{});
  const rows = await prepareCampaignRecipientRows(env,workspaceId,{
    audienceSource:campaign.audience_source,
    fieldMapping,
    includeOptOutContacts:campaignIncludeOptOutFromMapping(fieldMapping),
    recipients:payload.recipients
  });
  const now = new Date().toISOString();
  const statements = [env.DB.prepare(`INSERT OR IGNORE INTO campaign_upload_chunks (workspace_id,campaign_id,chunk_id,request_hash,created_at)
    VALUES (?1,?2,?3,?4,?5)`).bind(workspaceId,campaignId,chunkId,requestHash,now)];
  for (let index=0; index<rows.length;index++) {
    const row=rows[index]; const id=await hashText(campaignId+':'+chunkId+':'+index);
    statements.push(env.DB.prepare(`INSERT OR IGNORE INTO campaign_recipients
      (recipient_id,campaign_id,workspace_id,contact_id,conversation_id,message_id,display_name,profile_id,row_json,status,error,created_at,updated_at)
      SELECT ?1,?2,?3,?4,'','',?5,?6,?7,'pending','',?8,?8
      WHERE EXISTS (SELECT 1 FROM campaign_jobs WHERE campaign_id=?2 AND workspace_id=?3 AND state='uploading')`)
      .bind(id,campaignId,workspaceId,row.contactId,row.displayName,row.profileId,row.rowJson,now));
  }
  statements.push(env.DB.prepare(`UPDATE campaigns SET total_count=(SELECT COUNT(*) FROM campaign_recipients WHERE campaign_id=?2 AND workspace_id=?1),
    pending_count=(SELECT COUNT(*) FROM campaign_recipients WHERE campaign_id=?2 AND workspace_id=?1 AND status='pending'),updated_at=?3
    WHERE workspace_id=?1 AND campaign_id=?2 AND status IN ('queued','scheduled')`).bind(workspaceId,campaignId,now));
  if (payload.finalize === true) {
    const nextJobState = campaign.status === 'scheduled' ? 'scheduled' : 'active';
    statements.push(env.DB.prepare(`UPDATE campaign_jobs SET state=?4 WHERE workspace_id=?1 AND campaign_id=?2 AND state='uploading'
      AND EXISTS (SELECT 1 FROM campaigns WHERE campaign_id=?2 AND workspace_id=?1 AND status IN ('queued','scheduled'))`)
      .bind(workspaceId, campaignId, now, nextJobState));
  }
  await env.DB.batch(statements);
  const item = serializeCampaign(await env.DB.prepare('SELECT * FROM campaigns WHERE workspace_id=?1 AND campaign_id=?2').bind(workspaceId,campaignId).first());
  return {ok:true,campaignId,uploading:payload.finalize !== true,item,scheduled:item.status === 'scheduled'};
}

async function runCampaignQueue(env) {
  const now = new Date().toISOString();
  // Only jobs explicitly registered by new campaign creation are eligible.
  const due = await env.DB.prepare(`SELECT * FROM campaign_jobs
    WHERE state='active' AND lease_until<=?1 ORDER BY created_at LIMIT 5`).bind(now).all();
  for (const job of due.results || []) {
    const lease = new Date(Date.now() + 20 * 60 * 1000).toISOString();
    const claimed = await env.DB.prepare(`UPDATE campaign_jobs SET lease_until=?2
      WHERE campaign_id=?1 AND state='active' AND lease_until<=?3`).bind(job.campaign_id, lease, now).run();
    if (!claimed.meta?.changes) continue;
    try {
      const campaign = await env.DB.prepare('SELECT status FROM campaigns WHERE workspace_id=?1 AND campaign_id=?2')
        .bind(job.workspace_id, job.campaign_id).first();
      if (!campaign || ['cancelled', 'completed', 'completed_with_errors', 'failed'].includes(campaign.status)) {
        await env.DB.prepare("UPDATE campaign_jobs SET state='done',lease_until='' WHERE campaign_id=?1 AND lease_until=?2")
          .bind(job.campaign_id, lease).run();
        continue;
      }
      await processCampaign(env, job.workspace_id, job.campaign_id, safeJsonParse(job.principal_json, {}), 10);
      const remaining = await env.DB.prepare(`SELECT COUNT(*) AS total FROM campaign_recipients
        WHERE workspace_id=?1 AND campaign_id=?2 AND status='pending' AND message_id=''`)
        .bind(job.workspace_id, job.campaign_id).first();
      await env.DB.prepare("UPDATE campaign_jobs SET state=CASE WHEN state='active' THEN ?3 ELSE state END,lease_until=?4 WHERE campaign_id=?1 AND lease_until=?2")
        .bind(job.campaign_id, lease, Number(remaining?.total) ? 'active' : 'done', '').run();
    } catch (error) {
      // Persist progress and release the lease for next minute's retry.
      console.error('campaign_queue_retry', { campaignId: job.campaign_id, error: cleanError(error) });
      await env.DB.prepare("UPDATE campaign_jobs SET lease_until='' WHERE campaign_id=?1 AND lease_until=?2")
        .bind(job.campaign_id, lease).run();
    }
  }
}

async function processCampaign(env, workspaceId, campaignId, principal, batchSize = 10) {
  const detail = await getCampaignDetail(env, workspaceId, campaignId, principal, {pendingLimit:batchSize});
  const campaign = detail.item;
  if (['paused', 'cancelled', 'scheduled'].includes(campaign.status)) return campaign;
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE campaigns SET status='sending',updated_at=?3
    WHERE workspace_id=?1 AND campaign_id=?2 AND status IN ('queued','sending')`).bind(workspaceId, campaignId, now).run();
  await broadcast(env, workspaceId, { type: 'campaign.updated', campaignId, campaign: { ...campaign, status: 'sending' } });

  const channel = await getChannel(env, campaign.channelId, '', workspaceId);
  if (!channel) {
    await failRemainingCampaignRecipients(env, workspaceId, campaignId, 'Channel is no longer available.');
    return finalizeCampaign(env, workspaceId, campaignId, principal);
  }
  const platform = platformForChannel(channel);
  const mappingPayload = campaign.variableMapping || {};
  const variableMappings = Array.isArray(mappingPayload.variableMappings) ? mappingPayload.variableMappings : [];
  const textVariables = Array.isArray(mappingPayload.textVariables) ? mappingPayload.textVariables : [];
  const previewTextBase = String(mappingPayload.previewText || '');
  const mediaPreview = mappingPayload.mediaPreview || null;
  let workspaceName = '';
  try {
    const workspaceRow = await env.DB.prepare('SELECT name FROM workspaces WHERE workspace_id=?1 LIMIT 1')
      .bind(workspaceId).first();
    workspaceName = String(workspaceRow?.name || '').trim();
  } catch { /* ignore missing workspace name */ }
  const sharedVariableContext = {
    channel: { name: channel.name || channel.displayName || '', channelName: channel.name || '' },
    workspace: { name: workspaceName, displayName: workspaceName },
    agent: {
      displayName: principal?.user?.displayName || principal?.user?.name || '',
      email: principal?.user?.email || ''
    }
  };

  const pending = detail.recipients.filter(item => !item.messageId && item.status === 'pending').slice(0, batchSize);
  await runCampaignConcurrent(pending, 3, async (recipient) => {
    const control = await env.DB.prepare('SELECT status FROM campaigns WHERE workspace_id=?1 AND campaign_id=?2').bind(workspaceId, campaignId).first();
    if (!control || ['paused', 'cancelled'].includes(control.status)) return;
    try {
      const existing = await env.DB.prepare('SELECT message_id,conversation_id FROM messages WHERE workspace_id=?1 AND message_id=?2')
        .bind(workspaceId, recipient.recipientId).first();
      if (existing) {
        await queueCampaignRecipientMessage(env, workspaceId, campaignId, recipient, existing.message_id, existing.conversation_id);
        return;
      }
      const prepared = await prepareCampaignRecipientTarget(env, workspaceId, channel, platform, campaign, recipient, principal);
      const includeOptOut = campaign.audienceSource === 'contacts'
        && campaignIncludeOptOutFromMapping(campaign.fieldMapping);
      // Upload audiences always honor opt-out; contact audiences may include when opted in via campaign setting.
      if (!includeOptOut) {
        await assertWhatsAppMarketingAllowed(env, workspaceId, prepared.contactId, { channel });
      }
      const context = {
        contact: prepared.contact,
        row: recipient.row || {},
        profileId: prepared.profileId,
        ...sharedVariableContext
      };
      let sendResult;
      if (campaign.messageType === 'template') {
        const components = buildTemplateComponentsFromMappings(variableMappings, context);
        const template = validateWhatsAppTemplate({
          name: campaign.templateName,
          language: { code: campaign.templateLanguage },
          ...(components.length ? { components } : {})
        });
        const previewText = campaignTemplatePreview(previewTextBase, campaign.templateName);
        sendResult = await createConversationTemplateMessage(env, workspaceId, prepared.conversationId, {
          name: template.name,
          language: template.language,
          components: template.components,
          previewText,
          ...(mediaPreview ? { mediaPreview } : {}),
          channelId: channel.channelId,
          identityId: prepared.identityId
        }, principal, recipient.recipientId);
      } else {
        const text = applyTextVariables(campaign.messageBody, textVariables, context);
        if (!String(text || '').trim()) throw httpError(400, 'Resolved message text is empty.');
        sendResult = await createOutboundMessage(env, workspaceId, prepared.conversationId, {
          text,
          channelId: channel.channelId,
          identityId: prepared.identityId
        }, principal, recipient.recipientId);
      }
      const message = sendResult.message;
      await queueCampaignRecipientMessage(env, workspaceId, campaignId, recipient, message.messageId, prepared.conversationId);
      await env.DB.prepare('UPDATE campaign_recipients SET contact_id=?4,display_name=?5,profile_id=?6 WHERE workspace_id=?1 AND campaign_id=?2 AND recipient_id=?3')
        .bind(workspaceId, campaignId, recipient.recipientId, prepared.contactId, prepared.contact.displayName || recipient.displayName || '', prepared.profileId).run();
      await broadcast(env, workspaceId, {
        type: 'message.created',
        conversationId: prepared.conversationId,
        messageId: message.messageId,
        message,
        conversation: await getConversationItem(env, workspaceId, prepared.conversationId)
      });
    } catch (error) {
      // A crash after message persistence must recover that message, never create another.
      const persisted = await env.DB.prepare('SELECT message_id FROM messages WHERE workspace_id=?1 AND message_id=?2')
        .bind(workspaceId, recipient.recipientId).first();
      if (persisted) throw error;
      const updatedAt = new Date().toISOString();
      await env.DB.prepare(`UPDATE campaign_recipients
          SET status='failed',error=?4,updated_at=?5
        WHERE workspace_id=?1 AND campaign_id=?2 AND recipient_id=?3`)
        .bind(workspaceId, campaignId, recipient.recipientId, cleanError(error), updatedAt).run();
    }
  });
  return finalizeCampaign(env, workspaceId, campaignId, principal);
}

async function prepareCampaignRecipientTarget(env, workspaceId, channel, platform, campaign, recipient, principal) {
  const now = new Date().toISOString();
  if (campaign.audienceSource === 'contacts') {
    const contactId = cleanId(recipient.contactId, 'Contact ID');
    const contact = await getContactDetail(env, workspaceId, contactId);
    const identity = pickCampaignIdentity(contact, platform, channel.channelId);
    if (!identity) throw httpError(409, 'This contact has no matching identity for the selected channel.');
    let binding = (identity.bindings || []).find((item) => item.channelId === channel.channelId && item.active !== false);
    if (!binding) {
      await ensureIdentityBinding(env, workspaceId, contactId, identity.identityId, {
        platform,
        profileId: identity.profileId,
        channelId: channel.channelId,
        scopedProfileId: identity.profileId,
        displayName: contact.displayName || identity.displayName || '',
        metadata: {}
      }, now);
    }
    const conversationId = await ensureIdentityConversation(env, workspaceId, contactId, identity.identityId,
      channel.channelId, principal?.user?.email || '', 'closed');
    return {
      contactId,
      identityId: identity.identityId,
      conversationId,
      profileId: identity.profileId || '',
      contact: {
        displayName: contact.displayName || '',
        company: contact.company || '',
        tags: contact.tags || [],
        profileId: identity.profileId || ''
      }
    };
  }

  const mapped = recipient.row?.__mapped || mapUploadRecipient(recipient.row || {}, campaign.fieldMapping, 0);
  let profileId = normalizeIdentityProfileValue(platform, mapped.profileId || recipient.profileId, 'Messaging ID');
  if (platform === 'whatsapp') {
    try {
      profileId = expandWhatsAppRecipientForBusiness(profileId, channel.config?.verifiedPhoneNumber || '');
    } catch {
      // keep normalized profileId when business phone is unavailable/invalid
    }
  }
  const displayName = String(mapped.displayName || recipient.displayName || profileId).slice(0, 120);
  const company = String(mapped.company || '').slice(0, 160);
  const tags = Array.isArray(mapped.tags) ? mapped.tags : [];

  let identity = platform === 'whatsapp'
    ? await resolveWhatsAppIdentity(env, workspaceId, channel.channelId, profileId)
    : await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,ci.display_name,c.display_name AS contact_name,
        c.company,c.tags_json
      FROM contact_identities ci
      JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
      WHERE ci.workspace_id=?1 AND ci.platform=?2 AND ci.profile_id=?3
      ORDER BY ci.created_at,ci.identity_id LIMIT 1`).bind(workspaceId, platform, profileId).first();
  if (platform === 'whatsapp' && identity?.matchedBy === 'alias') {
    identity = await canonicalizeWhatsAppIdentityProfile(env, workspaceId, channel.channelId,
      identity, profileId, now);
  }

  let contactId;
  let identityId;
  if (identity) {
    contactId = identity.contact_id;
    identityId = identity.identity_id;
    const activeRoute = await env.DB.prepare(`SELECT scoped_profile_id FROM channel_identity_bindings
      WHERE workspace_id=?1 AND identity_id=?2 AND channel_id=?3 AND active=1 LIMIT 1`)
      .bind(workspaceId, identityId, channel.channelId).first();
    const routeProfileId = platform === 'whatsapp'
      && activeRoute?.scoped_profile_id
      && whatsappProfileIdsEquivalent(activeRoute.scoped_profile_id, profileId)
      ? String(activeRoute.scoped_profile_id)
      : profileId;
    await ensureIdentityBinding(env, workspaceId, contactId, identityId, {
      platform, profileId: routeProfileId, channelId: channel.channelId, scopedProfileId: routeProfileId,
      displayName, metadata: {}
    }, now);
    profileId = routeProfileId;
  } else {
    contactId = crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO contacts
        (contact_id,display_name,company,tags_json,whatsapp_opt_in,whatsapp_opt_in_updated_at,whatsapp_opt_in_source,created_at,updated_at,workspace_id)
      VALUES (?1,?2,?3,?4,?5,?6,'default',?6,?6,?7)`)
      .bind(contactId, displayName, company, JSON.stringify(tags), WHATSAPP_OPT_IN, now, workspaceId).run();
    const created = await ensureContactIdentity(env, workspaceId, contactId, {
      platform, profileId, channelId: channel.channelId, scopedProfileId: profileId,
      phoneNumber: platform === 'whatsapp' ? profileId : '',
      displayName, isPrimary: true
    }, now);
    identityId = created.identityId;
    await broadcast(env, workspaceId, {
      type: 'contact.created',
      contactId,
      contact: await getContactDetail(env, workspaceId, contactId)
    });
  }

  // New chats from campaign uploads stay closed; existing chats keep their status.
  const conversationId = await ensureIdentityConversation(env, workspaceId, contactId, identityId,
    channel.channelId, '', 'closed');
  const contact = await getContactDetail(env, workspaceId, contactId);
  return {
    contactId,
    identityId,
    conversationId,
    profileId,
    contact: {
      displayName: contact.displayName || displayName,
      company: contact.company || company,
      tags: contact.tags || tags,
      profileId
    }
  };
}

function pickCampaignIdentity(contact, platform, channelId) {
  const identities = Array.isArray(contact?.identities) ? contact.identities : [];
  const matching = identities.filter((identity) => String(identity.platform || '') === platform);
  if (!matching.length) return null;
  const bound = matching.find((identity) => (identity.bindings || [])
    .some((binding) => binding.channelId === channelId));
  return bound || matching[0];
}

async function failRemainingCampaignRecipients(env, workspaceId, campaignId, error) {
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE campaign_recipients SET status='failed',error=?4,updated_at=?3
    WHERE workspace_id=?1 AND campaign_id=?2 AND status IN ('pending','queued')`)
    .bind(workspaceId, campaignId, now, String(error || 'Campaign failed').slice(0, 500)).run();
}

async function finalizeCampaign(env, workspaceId, campaignId, principal) {
  const row = await env.DB.prepare('SELECT * FROM campaigns WHERE workspace_id=?1 AND campaign_id=?2').bind(workspaceId,campaignId).first();
  if (!row) throw httpError(404,'Campaign not found.');
  assertPrincipalChannelAccess(principal,row.channel_id);
  const totals = await env.DB.prepare(`SELECT COUNT(*) AS totalCount,
    COALESCE(SUM(status IN ('pending','queued')),0) AS pendingCount,
    COALESCE(SUM(status IN ('sent','submitted','delivered','read')),0) AS sentCount,
    COALESCE(SUM(status IN ('delivered','read')),0) AS deliveredCount,
    COALESCE(SUM(status='read'),0) AS readCount,COALESCE(SUM(status='failed'),0) AS failedCount
    FROM campaign_recipients WHERE workspace_id=?1 AND campaign_id=?2`).bind(workspaceId,campaignId).first();
  const counts = totals;
  const status = campaignFinalStatus(counts);
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE campaigns SET
      status=CASE WHEN status IN ('paused','cancelled') THEN status ELSE ?3 END,total_count=?4,pending_count=?5,sent_count=?6,delivered_count=?7,read_count=?8,failed_count=?9,
      updated_at=?10,completed_at=CASE WHEN ?3 IN ('completed','completed_with_errors','failed','cancelled') THEN ?10 ELSE completed_at END
    WHERE workspace_id=?1 AND campaign_id=?2`)
    .bind(
      workspaceId, campaignId, status,
      counts.totalCount, counts.pendingCount, counts.sentCount, counts.deliveredCount, counts.readCount, counts.failedCount,
      now
    ).run();
  const item = serializeCampaign({...row,status:['paused','cancelled'].includes(row.status)?row.status:status,updated_at:now},counts);
  await broadcast(env, workspaceId, { type: 'campaign.updated', campaignId, campaign: item });
  return item;
}

async function syncCampaignRecipientStatus(env, workspaceId, messageId, status, error = '') {
  if (!messageId) return null;
  let recipient;
  try {
    recipient = await env.DB.prepare(`SELECT recipient_id,campaign_id,status FROM campaign_recipients
      WHERE workspace_id=?1 AND message_id=?2 LIMIT 1`).bind(workspaceId, messageId).first();
  } catch (queryError) {
    // Campaign tables are added by migration 0021; older test DBs and mid-deploy
    // workspaces should still deliver message status updates normally.
    if (/no such table:\s*campaign_recipients/i.test(String(queryError?.message || queryError))) return null;
    throw queryError;
  }
  if (!recipient) return null;
  const nextStatus = preferCampaignRecipientStatus(recipient.status, status);
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE campaign_recipients SET status=?4,error=?5,updated_at=?6
    WHERE workspace_id=?1 AND recipient_id=?2 AND campaign_id=?3`)
    .bind(
      workspaceId, recipient.recipient_id, recipient.campaign_id, nextStatus,
      nextStatus === 'failed' ? String(error || '').slice(0, 500) : '',
      now
    ).run();
  const counts = await env.DB.prepare(`SELECT COUNT(*) AS totalCount,
    COALESCE(SUM(status IN ('pending','queued')),0) AS pendingCount,
    COALESCE(SUM(status IN ('sent','submitted','delivered','read')),0) AS sentCount,
    COALESCE(SUM(status IN ('delivered','read')),0) AS deliveredCount,
    COALESCE(SUM(status='read'),0) AS readCount,COALESCE(SUM(status='failed'),0) AS failedCount
    FROM campaign_recipients WHERE workspace_id=?1 AND campaign_id=?2`).bind(workspaceId,recipient.campaign_id).first();
  const finalStatus = campaignFinalStatus(counts);
  await env.DB.prepare(`UPDATE campaigns SET
      status=CASE
        WHEN status IN ('paused','cancelled') THEN status
        WHEN status IN ('queued','sending') AND ?3 IN ('completed','completed_with_errors','failed') THEN ?3
        WHEN status IN ('queued','sending') THEN status
        ELSE ?3
      END,
      total_count=?4,pending_count=?5,sent_count=?6,delivered_count=?7,read_count=?8,failed_count=?9,
      updated_at=?10,
      completed_at=CASE
        WHEN ?3 IN ('completed','completed_with_errors','failed') AND completed_at='' THEN ?10
        ELSE completed_at
      END
    WHERE workspace_id=?1 AND campaign_id=?2`)
    .bind(
      workspaceId, recipient.campaign_id, finalStatus,
      counts.totalCount, counts.pendingCount, counts.sentCount, counts.deliveredCount, counts.readCount, counts.failedCount,
      now
    ).run();
  const campaign = await env.DB.prepare(`SELECT c.*, ch.name AS channel_name, ch.connector_type, ch.provider_type
    FROM campaigns c
    LEFT JOIN channels ch ON ch.workspace_id=c.workspace_id AND ch.channel_id=c.channel_id
    WHERE c.workspace_id=?1 AND c.campaign_id=?2`)
    .bind(workspaceId, recipient.campaign_id).first();
  if (campaign) {
    await broadcast(env, workspaceId, {
      type: 'campaign.updated',
      campaignId: recipient.campaign_id,
      campaign: serializeCampaign(campaign, counts)
    });
  }
  return recipient.campaign_id;
}

async function importChatHistory(env, workspaceId, principal, payload) {
  if (!isPlainObject(payload)) throw httpError(400, 'Import payload must be a JSON object.');
  rejectUnknownKeys(payload, new Set(['source', 'channelId', 'conversations', 'fieldMapping']), 'import request');
  const source = String(payload.source || '').trim().toLowerCase();
  if (source !== INTERAKT_SOURCE) {
    throw httpError(400, 'Unsupported import source. Choose Interakt for now.');
  }
  const fieldMapping = normalizeFieldMapping(payload.fieldMapping);
  if (!fieldMapping.phone) throw httpError(400, 'Map a phone field before importing.');
  const channelId = cleanId(payload.channelId, 'Channel ID');
  const channel = await getChannel(env, channelId, '', workspaceId);
  if (!channel) throw httpError(404, 'Channel not found.');
  if (channel.connectorType !== 'whatsapp_cloud') {
    throw httpError(400, 'Interakt imports require a WhatsApp Cloud channel.');
  }
  assertPrincipalChannelAccess(principal, channelId);
  await assertChannelReadyForConversation(env, workspaceId, channel);
  const conversations = validateInteraktBatch(payload.conversations);
  const summary = {
    source: INTERAKT_SOURCE,
    channelId,
    fieldMapping,
    contactsCreated: 0,
    contactsReused: 0,
    conversationsCreated: 0,
    conversationsReused: 0,
    messagesImported: 0,
    messagesUpdated: 0,
    messagesSkipped: 0,
    failed: []
  };
  for (const conversation of conversations) {
    try {
      const result = await importInteraktConversation(env, workspaceId, channel, conversation, fieldMapping);
      summary.contactsCreated += result.contactsCreated;
      summary.contactsReused += result.contactsReused;
      summary.conversationsCreated += result.conversationsCreated;
      summary.conversationsReused += result.conversationsReused;
      summary.messagesImported += result.messagesImported;
      summary.messagesUpdated += result.messagesUpdated;
      summary.messagesSkipped += result.messagesSkipped;
    } catch (error) {
      const customer = extractInteraktCustomer(conversation, fieldMapping);
      summary.failed.push({
        externalId: customer.externalId || '',
        phone: customer.phone || '',
        error: cleanError(error)
      });
      if (summary.failed.length >= 25) break;
    }
  }
  await audit(env, principal, 'import_chat', 'channel', channelId, {
    source: INTERAKT_SOURCE,
    conversations: conversations.length,
    fieldMapping,
    messagesImported: summary.messagesImported,
    messagesUpdated: summary.messagesUpdated,
    messagesSkipped: summary.messagesSkipped,
    failed: summary.failed.length
  });
  return { ok: true, ...summary };
}

async function findExistingInteraktMessage(env, workspaceId, channelId, mapped) {
  if (mapped.providerMessageId) {
    const byProvider = await env.DB.prepare(`SELECT message_id, message_type, text, payload_json, error, status,
        provider_message_id, sender_login, sender_name
      FROM messages
      WHERE workspace_id=?1 AND channel_id=?2 AND provider_message_id=?3
      LIMIT 1`)
      .bind(workspaceId, channelId, mapped.providerMessageId).first();
    if (byProvider) return byProvider;
  }
  if (mapped.externalId) {
    // Secondary key for older rows / missing channel ids: Interakt message UUID in payload.
    return env.DB.prepare(`SELECT message_id, message_type, text, payload_json, error, status,
        provider_message_id, sender_login, sender_name
      FROM messages
      WHERE workspace_id=?1 AND channel_id=?2
        AND json_extract(payload_json, '$.source') = ?3
        AND json_extract(payload_json, '$.externalId') = ?4
      LIMIT 1`)
      .bind(workspaceId, channelId, INTERAKT_SOURCE, mapped.externalId).first();
  }
  return null;
}

async function importInteraktConversation(env, workspaceId, channel, conversation, fieldMapping) {
  const customer = extractInteraktCustomer(conversation, fieldMapping);
  if (!customer.phone) throw httpError(400, 'Conversation is missing a WhatsApp phone number.');
  let profileId;
  try {
    profileId = normalizeWhatsAppRecipient(customer.phone);
  } catch (error) {
    throw httpError(400, error.message || 'Invalid WhatsApp phone number.');
  }
  const displayName = String(customer.displayName || profileId).slice(0, 120);
  const company = String(customer.company || '').slice(0, 160);
  const tags = Array.isArray(customer.tags) ? customer.tags.slice(0, 20) : [];
  const now = new Date().toISOString();
  const result = {
    contactsCreated: 0, contactsReused: 0,
    conversationsCreated: 0, conversationsReused: 0,
    messagesImported: 0, messagesUpdated: 0, messagesSkipped: 0
  };

  let identity = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name,
      c.company AS contact_company,c.tags_json AS contact_tags_json
    FROM channel_identity_bindings b
    JOIN contact_identities ci ON ci.identity_id=b.identity_id AND ci.workspace_id=b.workspace_id
    JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
    WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.scoped_profile_id=?3 AND b.active=1 LIMIT 1`)
    .bind(workspaceId, channel.channelId, profileId).first();
  if (!identity) {
    identity = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name,
        c.company AS contact_company,c.tags_json AS contact_tags_json
      FROM contact_identities ci
      JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
      WHERE ci.workspace_id=?1 AND ci.platform='whatsapp' AND ci.profile_id=?2
      ORDER BY ci.created_at,ci.identity_id LIMIT 1`).bind(workspaceId, profileId).first();
    if (identity) {
      await ensureIdentityBinding(env, workspaceId, identity.contact_id, identity.identity_id, {
        platform: 'whatsapp', profileId, scopedProfileId: profileId, channelId: channel.channelId,
        phoneNumber: profileId, displayName: identity.contact_display_name || displayName, metadata: {}
      }, now);
      result.contactsReused += 1;
    }
  } else {
    result.contactsReused += 1;
  }
  if (!identity) {
    const contactId = crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO contacts
        (contact_id,display_name,company,tags_json,whatsapp_opt_in,whatsapp_opt_in_updated_at,whatsapp_opt_in_source,created_at,updated_at,workspace_id)
      VALUES (?1,?2,?3,?4,?5,?6,'default',?6,?6,?7)`)
      .bind(contactId, displayName, company, JSON.stringify(tags), WHATSAPP_OPT_IN, now, workspaceId).run();
    const created = await ensureContactIdentity(env, workspaceId, contactId, {
      platform: 'whatsapp', profileId, channelId: channel.channelId, scopedProfileId: profileId,
      phoneNumber: profileId, displayName, isPrimary: true
    }, now);
    identity = { identity_id: created.identityId, contact_id: contactId, contact_display_name: displayName };
    result.contactsCreated += 1;
  } else {
    const nextName = (displayName && displayName !== profileId
      && (!identity.contact_display_name || identity.contact_display_name === profileId))
      ? displayName : (identity.contact_display_name || displayName);
    const nextCompany = company && !String(identity.contact_company || '').trim()
      ? company : String(identity.contact_company || '');
    const existingTags = storedContactTags(identity.contact_tags_json);
    const nextTags = tags.length && !existingTags.length ? tags : existingTags;
    await env.DB.prepare(`UPDATE contacts SET display_name=?3,company=?4,tags_json=?5,updated_at=?6
      WHERE workspace_id=?1 AND contact_id=?2`)
      .bind(workspaceId, identity.contact_id, nextName, nextCompany, JSON.stringify(nextTags), now).run();
  }

  const existingConversation = await env.DB.prepare(`SELECT conversation_id FROM conversations
    WHERE workspace_id=?1 AND contact_id=?2 LIMIT 1`)
    .bind(workspaceId, identity.contact_id).first();
  const conversationId = await ensureIdentityConversation(env, workspaceId, identity.contact_id,
    identity.identity_id, channel.channelId, '');
  if (existingConversation) result.conversationsReused += 1;
  else result.conversationsCreated += 1;

  const messages = Array.isArray(conversation?.messages) ? conversation.messages : [];
  if (messages.length > 500) throw httpError(400, 'Send at most 500 messages per conversation batch.');
  let latestTimestamp = '';
  const pendingStatements = [];
  const flush = async () => {
    if (!pendingStatements.length) return;
    await env.DB.batch(pendingStatements.splice(0, pendingStatements.length));
  };

  for (const rawMessage of messages) {
    const mapped = mapInteraktMessage(rawMessage);
    if (!mapped.providerMessageId && !mapped.text && !mapped.mediaUrl) {
      result.messagesSkipped += 1;
      continue;
    }
    const timestamp = normalizeTimestamp(mapped.timestamp, now);
    if (!latestTimestamp || timestamp > latestTimestamp) latestTimestamp = timestamp;
    const attachmentType = ['image', 'video', 'audio', 'document'].includes(mapped.attachmentType)
      ? mapped.attachmentType
      : (['image', 'video', 'audio', 'document'].includes(mapped.messageType) ? mapped.messageType : '');
    const importSender = mapped.direction === 'outbound'
      ? importSourceSenderAttribution(INTERAKT_SOURCE)
      : { login: '', name: '' };
    const importedStatusHistory = normalizeStoredStatusHistory(mapped.statusHistory);
    const payload = {
      source: INTERAKT_SOURCE,
      externalId: mapped.externalId,
      contentType: mapped.contentType,
      ...(importSender.name ? { senderName: importSender.name } : {}),
      ...(mapped.template ? { template: mapped.template } : {}),
      ...(mapped.replyTo ? { reply: { channelMessageId: mapped.replyTo } } : {}),
      ...(importedStatusHistory ? { statusHistory: importedStatusHistory } : {}),
      ...(mapped.mediaUrl && attachmentType ? {
        attachment: {
          type: attachmentType,
          filename: mapped.mediaFileName || '',
          externalUrl: mapped.mediaUrl
        }
      } : {})
    };
    const text = String(mapped.text || '').slice(0, MAX_TEXT_LENGTH);
    const existing = await findExistingInteraktMessage(env, workspaceId, channel.channelId, mapped);
    if (existing) {
      // Same Interakt/WhatsApp message already stored — never insert a second copy.
      // Refresh template body / attachment / failure reason when the re-import improves them.
      const existingParsed = safeJsonParse(existing.payload_json, {});
      const existingPayload = String(existing.payload_json || '');
      const refreshAttachment = Boolean(payload.attachment)
        && !/"attachment"\s*:/.test(existingPayload);
      const shouldRefreshTemplate = mapped.messageType === 'template'
        && (existing.message_type === 'template' || existingPayload.includes('"interakt"'))
        && text
        && (text !== String(existing.text || '') || refreshAttachment);
      const errorText = String(mapped.error || '').slice(0, 500);
      const shouldRefreshError = Boolean(errorText)
        && errorText !== String(existing.error || '');
      const shouldRefreshProviderId = Boolean(mapped.providerMessageId)
        && mapped.providerMessageId !== String(existing.provider_message_id || '');
      const statusHistoryMerge = mergeImportedStatusHistory(existingParsed, mapped.statusHistory);
      const shouldRefreshStatusHistory = statusHistoryMerge.changed;
      const shouldRefreshSender = Boolean(importSender.login && importSender.name)
        && (String(existing.sender_login || '').trim() !== importSender.login
          || String(existing.sender_name || '').trim() !== importSender.name);
      if (shouldRefreshTemplate || shouldRefreshError || shouldRefreshProviderId
        || shouldRefreshStatusHistory || shouldRefreshSender) {
        const nextPayload = { ...payload };
        if (statusHistoryMerge.merged) nextPayload.statusHistory = statusHistoryMerge.merged;
        else delete nextPayload.statusHistory;
        // Keep non-import presentation keys (e.g. live attachment metadata) when present.
        if (isPlainObject(existingParsed.attachment) && !nextPayload.attachment) {
          nextPayload.attachment = existingParsed.attachment;
        }
        if (isPlainObject(existingParsed.reply) && !nextPayload.reply) {
          nextPayload.reply = existingParsed.reply;
        }
        pendingStatements.push(env.DB.prepare(`UPDATE messages
            SET message_type=?2, text=?3, payload_json=?4, status=?5, error=?6,
                provider_message_id=CASE
                  WHEN ?8<>'' THEN ?8
                  ELSE provider_message_id
                END,
                sender_login=CASE WHEN ?9<>'' THEN ?9 ELSE sender_login END,
                sender_name=CASE WHEN ?10<>'' THEN ?10 ELSE sender_name END
          WHERE workspace_id=?7 AND message_id=?1`)
          .bind(
            existing.message_id, mapped.messageType, text, truncateJson(nextPayload), mapped.status,
            errorText, workspaceId, mapped.providerMessageId || '',
            importSender.login, importSender.name
          ));
        result.messagesUpdated += 1;
        if (pendingStatements.length >= 40) await flush();
        continue;
      }
      result.messagesSkipped += 1;
      continue;
    }
    const messageId = crypto.randomUUID();
    pendingStatements.push(env.DB.prepare(`INSERT INTO messages
        (message_id,conversation_id,contact_id,channel_id,identity_id,direction,message_type,text,
         provider_message_id,status,error,timestamp,payload_json,workspace_id,sender_login,sender_name)
      VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16)`)
      .bind(
        messageId, conversationId, identity.contact_id, channel.channelId, identity.identity_id,
        mapped.direction, mapped.messageType, text,
        mapped.providerMessageId, mapped.status, String(mapped.error || '').slice(0, 500),
        timestamp, truncateJson(payload), workspaceId, importSender.login, importSender.name
      ));
    result.messagesImported += 1;
    if (pendingStatements.length >= 40) await flush();
  }
  await flush();

  if (latestTimestamp || customer.status) {
    await env.DB.prepare(`UPDATE conversations SET
        status=CASE WHEN ?4<>'' THEN ?4 ELSE status END,
        channel_id=?3,identity_id=?5,
        last_message_at=CASE
          WHEN ?6<>'' AND (last_message_at='' OR last_message_at < ?6) THEN ?6
          ELSE last_message_at
        END,
        unread_count=0,updated_at=?7
      WHERE conversation_id=?1 AND workspace_id=?2`)
      .bind(conversationId, workspaceId, channel.channelId, customer.status || '',
        identity.identity_id, latestTimestamp, now).run();
  }
  if (latestTimestamp) {
    await touchIdentityBinding(env, workspaceId, identity.identity_id, channel.channelId,
      '', conversationId, latestTimestamp);
  }
  return result;
}

export function normalizeWhatsApp(payload) {
  const messages = [];
  const echoes = [];
  const historyChunks = [];
  const contactSyncs = [];
  const statuses = [];
  const phoneNumberIds = new Set();
  for (const entry of payload?.entry || []) {
    for (const change of entry?.changes || []) {
      const value = change?.value || {};
      if (value.metadata?.phone_number_id) phoneNumberIds.add(String(value.metadata.phone_number_id));
      const contacts = value.contacts || [];
      const businessPhone = String(value.metadata?.display_phone_number || '').replace(/\D+/g, '');
      for (const sync of value.state_sync || []) {
        if (String(sync?.type || '').toLowerCase() !== 'contact') continue;
        const contact = sync?.contact || {};
        const phoneNumber = String(contact.phone_number || '').replace(/\D/g, '');
        contactSyncs.push({
          action: String(sync?.action || '').toLowerCase() === 'remove' ? 'remove' : 'add',
          phoneNumber,
          fullName: String(contact.full_name || '').trim(),
          firstName: String(contact.first_name || '').trim(),
          username: String(contact.username || '').trim(),
          userId: String(contact.user_id || '').trim(),
          timestamp: sync?.metadata?.timestamp
            ? new Date(Number(sync.metadata.timestamp) * 1000).toISOString()
            : ''
        });
      }
      for (const message of value.messages || []) {
        const contact = contacts.find(item => String(item.wa_id) === String(message.from)) || {};
        const text = whatsappInboundText(message);
        const attachment = whatsappInboundAttachment(message);
        const reply = whatsappInboundReply(message);
        const referral = whatsappInboundReferral(message);
        messages.push({
          channelProfileId: String(message.from || ''), displayName: contact.profile?.name || String(message.from || ''),
          text, providerMessageId: String(message.id || ''),
          timestamp: message.timestamp ? new Date(Number(message.timestamp) * 1000).toISOString() : '',
          messageType: attachment?.type || String(message.type || 'text'),
          ...(attachment ? { attachment } : {}),
          ...(reply ? { reply } : {}),
          ...(referral ? { referral } : {})
        });
      }
      // Coexistence: WhatsApp Business app → customer messages arrive as smb_message_echoes.
      for (const echo of value.message_echoes || []) {
        const echoType = String(echo?.type || '').toLowerCase();
        if (echoType === 'edit' || echoType === 'revoke') continue;
        const customerId = String(echo?.to || '').trim();
        const contact = contacts.find(item => String(item.wa_id) === customerId)
          || contacts.find(item => String(item.user_id || '') === String(echo?.to_user_id || ''))
          || {};
        const text = whatsappInboundText(echo);
        const attachment = whatsappInboundAttachment(echo);
        const reply = whatsappInboundReply(echo);
        echoes.push({
          channelProfileId: customerId,
          displayName: contact.profile?.name || contact.profile?.username || customerId,
          text,
          providerMessageId: String(echo.id || ''),
          timestamp: echo.timestamp ? new Date(Number(echo.timestamp) * 1000).toISOString() : '',
          messageType: attachment?.type || String(echo.type || 'text'),
          ...(attachment ? { attachment } : {}),
          ...(reply ? { reply } : {})
        });
      }
      for (const chunk of value.history || []) {
        const errors = Array.isArray(chunk?.errors) ? chunk.errors : [];
        const meta = chunk?.metadata || {};
        const threads = [];
        for (const thread of chunk?.threads || []) {
          const customerId = String(thread?.id || thread?.context?.wa_id || '').trim();
          const displayName = String(thread?.context?.username || customerId || '').trim();
          const threadMessages = [];
          for (const message of thread?.messages || []) {
            const messageType = String(message?.type || '').toLowerCase();
            if (messageType === 'edit' || messageType === 'revoke') continue;
            const from = String(message?.from || '').replace(/\D+/g, '');
            const to = String(message?.to || '').replace(/\D+/g, '');
            const customerDigits = customerId.replace(/\D+/g, '');
            const outbound = Boolean(to)
              || (businessPhone && from && from === businessPhone)
              || (customerDigits && from && from !== customerDigits);
            if (!customerId && !outbound) continue;
            const attachment = messageType === 'media_placeholder' ? null : whatsappInboundAttachment(message);
            const text = messageType === 'media_placeholder'
              ? '[WhatsApp media from chat history]'
              : whatsappInboundText(message);
            const reply = whatsappInboundReply(message);
            const referral = whatsappInboundReferral(message);
            threadMessages.push({
              direction: outbound ? 'outbound' : 'inbound',
              channelProfileId: customerId,
              displayName: displayName || customerId,
              text,
              providerMessageId: String(message.id || ''),
              timestamp: message.timestamp ? new Date(Number(message.timestamp) * 1000).toISOString() : '',
              messageType: attachment?.type || (messageType === 'media_placeholder' ? 'document' : String(message.type || 'text')),
              historyStatus: String(message?.history_context?.status || '').toLowerCase(),
              ...(attachment ? { attachment } : {}),
              ...(reply ? { reply } : {}),
              ...(referral ? { referral } : {})
            });
          }
          if (customerId && threadMessages.length) {
            threads.push({ customerId, displayName, messages: threadMessages });
          }
        }
        historyChunks.push({
          phase: Number(meta.phase),
          chunkOrder: Number(meta.chunk_order),
          progress: Number(meta.progress),
          errors: errors.map(item => ({
            code: Number(item?.code || 0),
            message: String(item?.message || item?.title || '').slice(0, 240)
          })).filter(item => item.code || item.message),
          threads
        });
      }
      for (const status of value.statuses || []) {
        const payment = whatsappPaymentCapture(status);
        const recipient = whatsappPhoneDigits(status.recipient_id || '');
        statuses.push({
          providerMessageId: String(status.id || ''), status: String(status.status || ''),
          timestamp: status.timestamp ? new Date(Number(status.timestamp) * 1000).toISOString() : '',
          error: status.errors?.[0]?.title || status.errors?.[0]?.message || '',
          internalMessageId: String(status.biz_opaque_callback_data || ''),
          ...(recipient ? { channelProfileId: recipient } : {}),
          ...(payment ? { payment } : {})
        });
      }
    }
  }
  return {
    messages: messages.filter(item => item.channelProfileId),
    echoes: echoes.filter(item => item.channelProfileId && item.providerMessageId),
    historyChunks,
    contactSyncs: contactSyncs.filter(item => item.phoneNumber || item.userId || item.action === 'remove'),
    statuses: statuses.filter(item => item.providerMessageId || item.internalMessageId),
    phoneNumberIds: [...phoneNumberIds]
  };
}

function whatsappInboundText(message) {
  const type = String(message?.type || 'message').toLowerCase();
  if (type === 'unsupported') return whatsappInboundUnsupportedText(message);
  const direct = message?.text?.body || message?.button?.text ||
    message?.interactive?.button_reply?.title || message?.interactive?.list_reply?.title;
  if (direct) return String(direct);
  const caption = message?.image?.caption || message?.video?.caption || message?.document?.caption;
  if (caption) return String(caption);
  // Media cards already describe their file type and name. Keeping a generated
  // "[WhatsApp image received]" line duplicates that UI and is especially noisy
  // in conversation previews. An attachment without a customer caption should
  // therefore remain textless, just like Telegram media.
  if (['image', 'video', 'audio', 'document', 'sticker'].includes(type)) {
    return '';
  }
  return `[WhatsApp ${type.replace(/_/g, ' ')} received]`;
}

function whatsappInboundUnsupportedText(message) {
  // Meta Cloud API webhook type "unsupported" (commonly error 131051) means the
  // original content was not delivered. Frequent causes: another WhatsApp Business
  // API / Cloud API number messaged this number, or the customer sent a type Cloud
  // API cannot receive (polls, some native contact cards, etc.).
  const primary = Array.isArray(message?.errors) ? message.errors[0] : null;
  const code = Number(primary?.code || 0);
  const detail = String(primary?.error_data?.details || primary?.title || primary?.message || '').trim();
  const codeLabel = code ? ` Meta error ${code}.` : '';
  const detailLabel = detail && !/^message type unknown$/i.test(detail) ? ` ${detail}` : '';
  return `Unsupported WhatsApp message — original content was not delivered.${codeLabel}${detailLabel} This often happens when another WhatsApp Business API number messages this Cloud API number.`;
}

function whatsappInboundAttachment(message) {
  const providerType = String(message?.type || '').toLowerCase();
  const type = providerType === 'sticker' ? 'image' : providerType;
  if (!['image', 'video', 'audio', 'document'].includes(type)) return null;
  const media = message?.[providerType];
  if (!media?.id) return null;
  const mimeType = String(media.mime_type || '');
  const extension = mimeType.split('/')[1]?.split(';')[0] || 'bin';
  return {
    type,
    filename: String(media.filename || `${type}-${String(message.id || 'attachment').slice(-12)}.${extension}`).slice(0, 240),
    mimeType: mimeType.slice(0, 160),
    size: Number(media.file_size || 0),
    caption: String(media.caption || message?.caption || '').slice(0, MAX_ATTACHMENT_CAPTION_LENGTH),
    providerMediaId: String(media.id)
  };
}

function whatsappInboundReply(message) {
  const channelMessageId = String(message?.context?.id || '').trim();
  return channelMessageId ? { channelMessageId } : null;
}

function whatsappInboundReferral(message) {
  const referral = isPlainObject(message?.referral) ? message.referral : null;
  if (!referral) return null;
  const value = {
    sourceType: String(referral.source_type || '').toLocaleLowerCase() === 'post' ? 'post' : 'ad',
    sourceId: providerText(referral.source_id, 120),
    sourceUrl: providerText(referral.source_url, 2048),
    headline: providerText(referral.headline, 240),
    body: providerMultilineText(referral.body, 1000),
    mediaType: String(referral.media_type || '').toLocaleLowerCase() === 'video' ? 'video' : 'image',
    imageUrl: providerText(referral.image_url, 2048),
    videoUrl: providerText(referral.video_url, 2048),
    thumbnailUrl: providerText(referral.thumbnail_url, 2048),
    ctwaClid: providerText(referral.ctwa_clid, 512),
    welcomeMessage: providerText(isPlainObject(referral.welcome_message) ? referral.welcome_message.text : '', 1000)
  };
  return [value.headline, value.body, value.sourceId, value.imageUrl, value.videoUrl, value.thumbnailUrl]
    .some(Boolean) ? value : null;
}

export {
  INTERAKT_SOURCE,
  CONTACT_TARGET_FIELDS,
  defaultInteraktFieldMapping,
  discoverInteraktContactFields,
  extractInteraktCustomer,
  mapInteraktMessage,
  normalizeFieldMapping
} from './imports/interakt.js';

/**
 * Pick an active teammate for a role with the fewest open/pending chats.
 * Ties break by display name, then email.
 */
async function pickAvailableMemberForRole(env, workspaceId, roleKey) {
  const role = String(roleKey || '').trim();
  if (!role) return null;
  const row = await env.DB.prepare(`SELECT u.email,u.display_name,m.membership_id,
      (SELECT COUNT(*) FROM conversations c
        WHERE c.workspace_id=m.workspace_id
          AND lower(c.assigned_to)=lower(u.email)
          AND c.status IN ('open','pending')) AS open_count
    FROM memberships m
    JOIN users u ON u.user_id=m.user_id
    WHERE m.workspace_id=?1 AND m.status='active' AND m.role=?2
    ORDER BY open_count ASC, lower(u.display_name) ASC, lower(u.email) ASC
    LIMIT 1`)
    .bind(workspaceId, role)
    .first();
  if (!row?.email) return null;
  return {
    email: String(row.email || ''),
    displayName: String(row.display_name || ''),
    membershipId: String(row.membership_id || ''),
    openCount: Number(row.open_count) || 0
  };
}

export {
  outboundSenderAttribution,
  outboundSenderLabel,
  runCustomAutomation,
  maybeRunAutomationReplies,
  storeLiveInbound,
  expireAutomationSessions,
  automationOutboundKeepsSession,
  pickAvailableMemberForRole
};

export function normalizeWhatsAppRecipient(value) {
  const input = String(value || '').trim();
  if (!input || !/^[+\d\s().-]+$/.test(input)) {
    const error = httpError(400, 'Enter a WhatsApp number with country code.');
    error.retryable = false;
    throw error;
  }
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    const error = httpError(400, 'Enter a valid WhatsApp number with country code (8 to 15 digits).');
    error.retryable = false;
    throw error;
  }
  return digits;
}

export function whatsappPhoneDigits(value) {
  return String(value || '').replace(/\D/g, '');
}

/** True when two WhatsApp profile ids are the same number with/without a 1–3 digit country code. */
export function whatsappProfileIdsEquivalent(left, right) {
  const a = whatsappPhoneDigits(left);
  const b = whatsappPhoneDigits(right);
  if (!a || !b || !/^[1-9]\d{7,14}$/.test(a) || !/^[1-9]\d{7,14}$/.test(b)) return false;
  if (a === b) return true;
  const [longer, shorter] = a.length >= b.length ? [a, b] : [b, a];
  if (shorter.length < 8) return false;
  const ccLen = longer.length - shorter.length;
  return ccLen >= 1 && ccLen <= 3 && longer.endsWith(shorter);
}

/**
 * Prefer the contact that already has campaign/outbound history when Excel used a
 * local number and WhatsApp webhooks later arrive with the country-coded wa_id.
 */
function preferWhatsAppIdentityMatch(matches = []) {
  if (!matches.length) return null;
  if (matches.length === 1) return matches[0];
  const score = (row) => (Number(row.campaign_count || 0) > 0 ? 1000 : 0)
    + (Number(row.outbound_count || 0) > 0 ? 100 : 0)
    + (row.matched_exact ? 10 : 0);
  return [...matches].sort((left, right) => {
    const diff = score(right) - score(left);
    if (diff) return diff;
    return String(left.contact_created_at || '').localeCompare(String(right.contact_created_at || ''))
      || String(left.identity_id || '').localeCompare(String(right.identity_id || ''));
  })[0];
}

async function listWhatsAppBindingMatches(env, workspaceId, channelId, profileId) {
  const digits = whatsappPhoneDigits(profileId);
  if (!digits) return [];
  const suffix = digits.length >= 10 ? digits.slice(-10) : digits.slice(-Math.min(8, digits.length));
  const rows = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name,
      b.scoped_profile_id,ci.profile_id,b.binding_id,c.created_at AS contact_created_at,
      (SELECT COUNT(*) FROM messages m
        WHERE m.workspace_id=ci.workspace_id AND m.contact_id=ci.contact_id AND m.direction='outbound') AS outbound_count,
      (SELECT COUNT(*) FROM campaign_recipients r
        WHERE r.workspace_id=ci.workspace_id AND r.contact_id=ci.contact_id) AS campaign_count
    FROM channel_identity_bindings b
    JOIN contact_identities ci ON ci.identity_id=b.identity_id AND ci.workspace_id=b.workspace_id
    JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
    WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.active=1
      AND (b.scoped_profile_id=?3 OR b.scoped_profile_id LIKE ?4)
    ORDER BY c.created_at,ci.identity_id LIMIT 40`)
    .bind(workspaceId, channelId, digits, `%${suffix}`).all();
  return (rows.results || [])
    .filter((row) => String(row.scoped_profile_id || '') === digits
      || whatsappProfileIdsEquivalent(row.scoped_profile_id || row.profile_id, digits))
    .map((row) => ({
      ...row,
      matched_exact: String(row.scoped_profile_id || '') === digits
    }));
}

async function listWhatsAppIdentityMatches(env, workspaceId, profileId) {
  const digits = whatsappPhoneDigits(profileId);
  if (!digits) return [];
  const suffix = digits.length >= 10 ? digits.slice(-10) : digits.slice(-Math.min(8, digits.length));
  const rows = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name,
      ci.profile_id,c.created_at AS contact_created_at,
      (SELECT COUNT(*) FROM messages m
        WHERE m.workspace_id=ci.workspace_id AND m.contact_id=ci.contact_id AND m.direction='outbound') AS outbound_count,
      (SELECT COUNT(*) FROM campaign_recipients r
        WHERE r.workspace_id=ci.workspace_id AND r.contact_id=ci.contact_id) AS campaign_count
    FROM contact_identities ci
    JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
    WHERE ci.workspace_id=?1 AND ci.platform='whatsapp'
      AND (ci.profile_id=?2 OR ci.profile_id LIKE ?3)
    ORDER BY c.created_at,ci.identity_id LIMIT 40`)
    .bind(workspaceId, digits, `%${suffix}`).all();
  return (rows.results || [])
    .filter((row) => String(row.profile_id || '') === digits
      || whatsappProfileIdsEquivalent(row.profile_id, digits))
    .map((row) => ({
      ...row,
      scoped_profile_id: row.profile_id,
      matched_exact: String(row.profile_id || '') === digits
    }));
}

async function resolveWhatsAppIdentity(env, workspaceId, channelId, profileId) {
  const bindingMatch = preferWhatsAppIdentityMatch(
    await listWhatsAppBindingMatches(env, workspaceId, channelId, profileId));
  if (bindingMatch) {
    return { ...bindingMatch, matchedBy: bindingMatch.matched_exact ? 'exact' : 'alias' };
  }
  const identityMatch = preferWhatsAppIdentityMatch(
    await listWhatsAppIdentityMatches(env, workspaceId, profileId));
  if (!identityMatch) return null;
  return { ...identityMatch, matchedBy: identityMatch.matched_exact ? 'exact' : 'alias' };
}

async function canonicalizeWhatsAppIdentityProfile(env, workspaceId, channelId, identity, canonicalProfileId, now) {
  if (!identity?.identity_id || !identity?.contact_id) return identity;
  const canonical = whatsappPhoneDigits(canonicalProfileId);
  const current = whatsappPhoneDigits(identity.scoped_profile_id || identity.profile_id || '');
  if (!canonical || !current || canonical === current) return identity;
  if (!whatsappProfileIdsEquivalent(current, canonical)) return identity;
  // Keep the longer (country-coded) form WhatsApp returns on webhooks.
  if (canonical.length < current.length) return identity;
  const conflict = await env.DB.prepare(`SELECT binding_id,identity_id FROM channel_identity_bindings
    WHERE workspace_id=?1 AND channel_id=?2 AND scoped_profile_id=?3 AND active=1 LIMIT 1`)
    .bind(workspaceId, channelId, canonical).first();
  if (conflict && conflict.identity_id !== identity.identity_id) return identity;
  try {
    await env.DB.batch([
      env.DB.prepare(`UPDATE channel_identity_bindings SET scoped_profile_id=?4,updated_at=?5
        WHERE workspace_id=?1 AND channel_id=?2 AND identity_id=?3 AND active=1`)
        .bind(workspaceId, channelId, identity.identity_id, canonical, now),
      env.DB.prepare(`UPDATE contact_identities SET profile_id=?3,phone_number=?3,updated_at=?4
        WHERE workspace_id=?1 AND identity_id=?2`)
        .bind(workspaceId, identity.identity_id, canonical, now),
      env.DB.prepare(`UPDATE contact_platform_ids SET profile_id=?4,updated_at=?5
        WHERE workspace_id=?1 AND contact_id=?2 AND platform='whatsapp' AND identity_id=?3`)
        .bind(workspaceId, identity.contact_id, identity.identity_id, canonical, now)
    ]);
  } catch {
    return identity;
  }
  return { ...identity, scoped_profile_id: canonical, profile_id: canonical };
}

/** When Excel omits the country code, store the form Meta will deliver (business CC + national). */
export function expandWhatsAppRecipientForBusiness(recipient, businessPhone) {
  const digits = normalizeWhatsAppRecipient(recipient);
  const business = whatsappPhoneDigits(businessPhone);
  if (!business) return digits;
  let countryCode = '';
  for (const len of [1, 2, 3]) {
    const rest = business.length - len;
    if (rest >= 8 && rest <= 10 && /^[1-9]\d*$/.test(business.slice(0, len))) {
      countryCode = business.slice(0, len);
      break;
    }
  }
  if (!countryCode) return digits;
  if (digits.startsWith(countryCode) && digits.length > countryCode.length) return digits;
  if (digits.length !== business.length - countryCode.length) return digits;
  const expanded = `${countryCode}${digits}`;
  return /^[1-9]\d{7,14}$/.test(expanded) ? expanded : digits;
}

export function isRetryableWhatsAppStatus(status) {
  const code = Number(status);
  return code === 408 || code === 429 || code >= 500;
}

export function normalizeGeneric(payload, mapping = {}) {
  const rawEvents = mapping.eventsPath ? getPath(payload, mapping.eventsPath) : [payload];
  const events = Array.isArray(rawEvents) ? rawEvents : rawEvents ? [rawEvents] : [];
  return events.map(event => {
    const text = getPath(event, mapping.textPath || 'text') || '';
    const receiptStatus = normalizeDeliveryStatus(getPath(event, mapping.statusPath || 'status'));
    if (receiptStatus && !text) return null;
    return {
      channelProfileId: getPath(event, mapping.senderIdPath || 'from'),
      displayName: getPath(event, mapping.senderNamePath || 'senderName') || '',
      text,
      providerMessageId: getPath(event, mapping.messageIdPath || 'id') || '',
      timestamp: getPath(event, mapping.timestampPath || 'timestamp') || '',
      messageType: getPath(event, mapping.messageTypePath || 'type') || 'text'
    };
  }).filter(item => item?.channelProfileId);
}

export function normalizeGenericStatuses(payload, mapping = {}) {
  const rawEvents = mapping.statusEventsPath
    ? getPath(payload, mapping.statusEventsPath)
    : mapping.eventsPath ? getPath(payload, mapping.eventsPath) : [payload];
  const events = Array.isArray(rawEvents) ? rawEvents : rawEvents ? [rawEvents] : [];
  return events.map(event => ({
    providerMessageId: getPath(event, mapping.statusMessageIdPath || mapping.messageIdPath || 'id') || '',
    internalMessageId: getPath(event, mapping.internalMessageIdPath || 'messageId') || '',
    status: normalizeDeliveryStatus(getPath(event, mapping.statusPath || 'status')),
    timestamp: getPath(event, mapping.statusTimestampPath || mapping.timestampPath || 'timestamp') || '',
    error: getPath(event, mapping.statusErrorPath || 'error') || ''
  })).filter(item => item.status && (item.providerMessageId || item.internalMessageId));
}

export function normalizeTelegram(payload) {
  const message = payload?.message || payload?.edited_message || payload?.channel_post || null;
  if (!message?.chat?.id) return null;
  const name = [message.from?.first_name, message.from?.last_name].filter(Boolean).join(' ') || message.chat.title || String(message.chat.id);
  const attachment = telegramInboundAttachment(message);
  const reply = telegramInboundReply(message.reply_to_message);
  return {
    channelProfileId: String(message.chat.id), displayName: name,
    text: message.text || message.caption || '',
    providerMessageId: String(message.message_id || ''),
    dedupeKey: payload.update_id !== undefined && payload.update_id !== null
      ? `update:${payload.update_id}` : `chat:${message.chat.id}:message:${message.message_id || ''}`,
    timestamp: message.date ? new Date(Number(message.date) * 1000).toISOString() : '',
    messageType: message.text ? 'text' : attachment?.type || 'message',
    ...(attachment ? { attachment } : {}),
    ...(reply ? { reply } : {})
  };
}

function telegramInboundReply(message) {
  if (!message?.message_id) return null;
  const attachment = telegramInboundAttachment(message);
  return {
    channelMessageId: String(message.message_id),
    direction: message.from?.is_bot ? 'outbound' : 'inbound',
    text: String(message.text || message.caption || '').slice(0, 1000),
    messageType: message.text ? 'text' : attachment?.type || 'message',
    ...(attachment?.type ? { attachment: { type: attachment.type, filename: attachment.filename || '' } } : {})
  };
}

function telegramInboundAttachment(message) {
  let media = null;
  let type = '';
  if (Array.isArray(message?.photo) && message.photo.length) {
    media = message.photo.reduce((largest, item) => Number(item.file_size || 0) >= Number(largest?.file_size || 0) ? item : largest, null);
    type = 'image';
  } else if (message?.video) {
    media = message.video; type = 'video';
  } else if (message?.audio || message?.voice) {
    media = message.audio || message.voice; type = 'audio';
  } else if (message?.document) {
    media = message.document; type = 'document';
  } else if (message?.animation) {
    media = message.animation; type = 'video';
  } else if (message?.video_note) {
    media = message.video_note; type = 'video';
  } else if (message?.sticker) {
    media = message.sticker;
    type = String(media.mime_type || '').toLowerCase() === 'video/webm' ? 'video' : 'image';
  }
  if (!media?.file_id || !type) return null;
  const mimeType = String(media.mime_type || (type === 'image' ? 'image/jpeg' : ''));
  const extension = mimeType.split('/')[1]?.split(';')[0] || 'bin';
  return {
    type,
    filename: String(media.file_name || `${type}-${String(message.message_id || 'attachment')}.${extension}`).slice(0, 240),
    mimeType: mimeType.slice(0, 160),
    size: Number(media.file_size || 0),
    caption: String(message.caption || '').slice(0, MAX_ATTACHMENT_CAPTION_LENGTH),
    providerFileId: String(media.file_id)
  };
}

export function normalizeInstagram(payload) {
  const messages = [];
  const statuses = [];
  const watermarkStatuses = [];
  const recipientIds = new Set();
  for (const entry of payload?.entry || []) {
    for (const event of entry?.messaging || []) {
      const senderId = String(event?.sender?.id || '');
      const recipientId = String(event?.recipient?.id || entry?.id || '');
      const message = event?.message || null;
      const postback = event?.postback || null;
      const timestamp = providerEpochTimestamp(event?.timestamp);
      if (message?.is_echo) {
        const accountId = String(entry?.id || event?.sender?.id || '');
        if (accountId) recipientIds.add(accountId);
        if (message.mid) {
          const attachment = messengerInboundAttachment(message);
          statuses.push({
            providerMessageId: String(message.mid),
            status: 'sent',
            timestamp,
            ...(attachment ? { attachment } : {})
          });
        }
        continue;
      }
      if (event?.delivery) {
        if (recipientId) recipientIds.add(recipientId);
        const deliveryTimestamp = providerEpochTimestamp(event.delivery.watermark) || timestamp;
        const messageIds = Array.isArray(event.delivery.mids) ? event.delivery.mids : [];
        for (const messageId of messageIds) {
          if (messageId) statuses.push({ providerMessageId: String(messageId), status: 'delivered', timestamp: deliveryTimestamp });
        }
        if (!messageIds.length && senderId && deliveryTimestamp) {
          watermarkStatuses.push({ channelProfileId: senderId, status: 'delivered', timestamp: deliveryTimestamp });
        }
        continue;
      }
      if (event?.read) {
        if (recipientId) recipientIds.add(recipientId);
        const readTimestamp = providerEpochTimestamp(event.read.watermark) || timestamp;
        if (event.read.mid) statuses.push({ providerMessageId: String(event.read.mid), status: 'read', timestamp: readTimestamp });
        else if (senderId && readTimestamp) watermarkStatuses.push({ channelProfileId: senderId, status: 'read', timestamp: readTimestamp });
        continue;
      }
      if (!senderId || (!message && !postback)) continue;
      if (recipientId) recipientIds.add(recipientId);
      const attachment = messengerInboundAttachment(message);
      const text = String(message?.text || postback?.title || postback?.payload ||
        (attachment ? `[Instagram ${attachment.type} received]`
          : `[Instagram ${String(message?.attachments?.[0]?.type || 'message').replace(/_/g, ' ')} received]`));
      messages.push({
        channelProfileId: senderId,
        // Instagram webhooks omit profile names; enrichInstagramDisplayNames fills this.
        displayName: senderId,
        text,
        providerMessageId: String(message?.mid || postback?.mid || `${entry?.id || recipientId}:${event?.timestamp || ''}:${senderId}`),
        timestamp,
        messageType: attachment?.type || (message?.text || postback ? 'text' : String(message?.attachments?.[0]?.type || 'message')),
        ...(attachment ? { attachment } : {})
      });
    }
  }
  return { messages, statuses, watermarkStatuses, recipientIds: [...recipientIds] };
}

export function instagramProfileNameFromGraph(data) {
  const name = String(data?.name || '').trim();
  if (name) return name.slice(0, 120);
  const username = String(data?.username || '').trim().replace(/^@+/, '');
  return username.slice(0, 120);
}

export async function fetchInstagramProfileName(channel, credentials, igsid, fetchImpl = fetch) {
  const profileId = String(igsid || '').trim();
  const token = String(credentials?.accessToken || '');
  if (!profileId || !token) return '';
  const version = metaApiVersion(channel?.config?.apiVersion);
  const graphHost = instagramGraphApiHost(channel);
  const endpoint = new URL(`${graphHost}/${encodeURIComponent(version)}/${encodeURIComponent(profileId)}`);
  endpoint.searchParams.set('fields', 'name,username');
  const response = await fetchImpl(endpoint, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) return '';
  return instagramProfileNameFromGraph(data);
}

async function enrichInstagramDisplayNames(env, channel, credentials, messages, fetchImpl = fetch) {
  if (!Array.isArray(messages) || !messages.length) return messages;
  const cache = new Map();
  for (const event of messages) {
    const igsid = String(event?.channelProfileId || '').trim();
    if (!igsid) continue;
    const current = String(event.displayName || '').trim();
    if (current && current !== igsid) continue;
    if (!cache.has(igsid)) {
      const name = await fetchInstagramProfileName(channel, credentials, igsid, fetchImpl).catch(() => '');
      cache.set(igsid, name);
    }
    const resolved = cache.get(igsid);
    if (resolved) event.displayName = resolved;
  }
  return messages;
}

function instagramCustomerIds(payload, accountId) {
  const account = String(accountId || '');
  const ids = new Set();
  for (const entry of payload?.entry || []) {
    for (const event of entry?.messaging || []) {
      const senderId = String(event?.sender?.id || '');
      if (senderId && senderId !== account) ids.add(senderId);
    }
  }
  return [...ids];
}

async function refreshInstagramPlaceholderProfiles(env, channel, credentials, profileIds = null, fetchImpl = fetch) {
  const workspaceId = channel.workspaceId;
  const channelId = channel.channelId;
  let rows;
  if (Array.isArray(profileIds) && profileIds.length) {
    const unique = [...new Set(profileIds.map(id => String(id || '').trim()).filter(Boolean))].slice(0, 50);
    rows = [];
    for (const igsid of unique) {
      const row = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name,
          b.scoped_profile_id AS profile_id
        FROM channel_identity_bindings b
        JOIN contact_identities ci ON ci.identity_id=b.identity_id AND ci.workspace_id=b.workspace_id
        JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
        WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.scoped_profile_id=?3 AND b.active=1
        LIMIT 1`).bind(workspaceId, channelId, igsid).first();
      if (row) rows.push(row);
    }
  } else {
    const result = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name,
        b.scoped_profile_id AS profile_id
      FROM channel_identity_bindings b
      JOIN contact_identities ci ON ci.identity_id=b.identity_id AND ci.workspace_id=b.workspace_id
      JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
      WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.active=1
        AND (c.display_name='' OR c.display_name=b.scoped_profile_id)
      ORDER BY c.updated_at DESC LIMIT 50`).bind(workspaceId, channelId).all();
    rows = result.results || [];
  }
  const now = new Date().toISOString();
  for (const row of rows) {
    const profileId = String(row.profile_id || '');
    const current = String(row.contact_display_name || '');
    if (!profileId || (current && current !== profileId)) continue;
    const name = await fetchInstagramProfileName(channel, credentials, profileId, fetchImpl).catch(() => '');
    if (!name) continue;
    await upgradeInboundContactDisplayName(env, workspaceId, {
      identity_id: row.identity_id,
      contact_id: row.contact_id,
      contact_display_name: current
    }, profileId, name, now);
  }
}

export function normalizeFacebookMessenger(payload) {
  const messages = [];
  const statuses = [];
  const watermarkStatuses = [];
  const recipientIds = new Set();
  for (const entry of payload?.entry || []) {
    for (const event of entry?.messaging || []) {
      const senderId = String(event?.sender?.id || '');
      const recipientId = String(event?.recipient?.id || entry?.id || '');
      const message = event?.message || null;
      const postback = event?.postback || null;
      const timestamp = providerEpochTimestamp(event?.timestamp);
      if (message?.is_echo) {
        const pageId = String(entry?.id || event?.sender?.id || '');
        if (pageId) recipientIds.add(pageId);
        if (message.mid) {
          const attachment = messengerInboundAttachment(message);
          statuses.push({
            providerMessageId: String(message.mid),
            status: 'sent',
            timestamp,
            ...(attachment ? { attachment } : {})
          });
        }
        continue;
      }
      if (event?.delivery) {
        if (recipientId) recipientIds.add(recipientId);
        const deliveryTimestamp = providerEpochTimestamp(event.delivery.watermark) || timestamp;
        const messageIds = Array.isArray(event.delivery.mids) ? event.delivery.mids : [];
        for (const messageId of messageIds) {
          if (messageId) statuses.push({ providerMessageId: String(messageId), status: 'delivered', timestamp: deliveryTimestamp });
        }
        if (!messageIds.length && senderId && deliveryTimestamp) {
          watermarkStatuses.push({ channelProfileId: senderId, status: 'delivered', timestamp: deliveryTimestamp });
        }
        continue;
      }
      if (event?.read) {
        if (recipientId) recipientIds.add(recipientId);
        const readTimestamp = providerEpochTimestamp(event.read.watermark) || timestamp;
        if (event.read.mid) statuses.push({ providerMessageId: String(event.read.mid), status: 'read', timestamp: readTimestamp });
        else if (senderId && readTimestamp) watermarkStatuses.push({ channelProfileId: senderId, status: 'read', timestamp: readTimestamp });
        continue;
      }
      if (!senderId || (!message && !postback)) continue;
      if (recipientId) recipientIds.add(recipientId);
      const attachment = messengerInboundAttachment(message);
      const text = String(message?.text || postback?.title || postback?.payload ||
        (attachment ? `[Facebook ${attachment.type} received]`
          : `[Facebook ${String(message?.attachments?.[0]?.type || 'message').replace(/_/g, ' ')} received]`));
      messages.push({
        channelProfileId: senderId,
        // Messenger webhooks omit profile names; enrichFacebookMessengerDisplayNames fills this.
        displayName: senderId,
        text,
        providerMessageId: String(message?.mid || postback?.mid || `${entry?.id || recipientId}:${event?.timestamp || ''}:${senderId}`),
        timestamp,
        messageType: attachment?.type || (message?.text || postback ? 'text' : String(message?.attachments?.[0]?.type || 'message')),
        ...(attachment ? { attachment } : {})
      });
    }
  }
  return { messages, statuses, watermarkStatuses, recipientIds: [...recipientIds] };
}

export function facebookMessengerProfileNameFromGraph(data) {
  const name = String(data?.name || '').trim();
  if (name) return name.slice(0, 120);
  const composed = [data?.first_name, data?.last_name].map(part => String(part || '').trim()).filter(Boolean).join(' ');
  return composed.slice(0, 120);
}

export function facebookMessengerNameFromMessageGraph(data) {
  if (!data?.from || typeof data.from !== 'object') return '';
  return facebookMessengerProfileNameFromGraph(data.from);
}

function facebookMessengerGraphMessageId(value) {
  const mid = String(value || '').trim();
  if (!mid || mid.length > 256) return '';
  // Synthetic normalize fallbacks look like "pageId:timestamp:psid".
  if (mid.includes(':') && !/^m[_./]/i.test(mid)) return '';
  return mid;
}

export async function fetchFacebookMessengerProfileName(channel, credentials, psid, fetchImpl = fetch) {
  const profileId = String(psid || '').trim();
  const token = String(credentials?.accessToken || '');
  if (!profileId || !token) return '';
  const version = metaApiVersion(channel?.config?.apiVersion);
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(profileId)}`);
  endpoint.searchParams.set('fields', 'name,first_name,last_name');
  // Page tokens are conventionally passed as access_token (Meta User Profile API docs).
  endpoint.searchParams.set('access_token', token);
  const response = await fetchImpl(endpoint);
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    console.warn('facebook_messenger_profile_lookup_failed', {
      psid: profileId,
      status: response.status,
      code: data?.error?.code || null,
      message: String(data?.error?.message || '').slice(0, 240)
    });
    return '';
  }
  return facebookMessengerProfileNameFromGraph(data);
}

export async function fetchFacebookMessengerNameFromMessage(channel, credentials, messageId, fetchImpl = fetch) {
  const mid = facebookMessengerGraphMessageId(messageId);
  const token = String(credentials?.accessToken || '');
  if (!mid || !token) return '';
  const version = metaApiVersion(channel?.config?.apiVersion);
  const endpoint = new URL(`https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(mid)}`);
  endpoint.searchParams.set('fields', 'from');
  endpoint.searchParams.set('access_token', token);
  const response = await fetchImpl(endpoint);
  const data = safeJsonParse(await response.text(), {});
  if (!response.ok) {
    console.warn('facebook_messenger_message_from_lookup_failed', {
      mid,
      status: response.status,
      code: data?.error?.code || null,
      message: String(data?.error?.message || '').slice(0, 240)
    });
    return '';
  }
  return facebookMessengerNameFromMessageGraph(data);
}

async function resolveFacebookMessengerDisplayName(channel, credentials, psid, messageId = '', fetchImpl = fetch) {
  const profileId = String(psid || '').trim();
  if (!profileId) return '';
  const fromProfile = await fetchFacebookMessengerProfileName(channel, credentials, profileId, fetchImpl).catch(() => '');
  if (fromProfile) return fromProfile;
  // User Profile API often needs Advanced Access for Business Asset User Profile Access.
  // Message `from` still returns the sender name with a Page token when profile reads fail.
  return fetchFacebookMessengerNameFromMessage(channel, credentials, messageId, fetchImpl).catch(() => '');
}

async function enrichFacebookMessengerDisplayNames(env, channel, credentials, messages, fetchImpl = fetch) {
  if (!Array.isArray(messages) || !messages.length) return messages;
  const cache = new Map();
  for (const event of messages) {
    const psid = String(event?.channelProfileId || '').trim();
    if (!psid) continue;
    const current = String(event.displayName || '').trim();
    if (current && current !== psid) continue;
    if (!cache.has(psid) || !cache.get(psid)) {
      const name = await resolveFacebookMessengerDisplayName(
        channel, credentials, psid, event?.providerMessageId, fetchImpl
      );
      if (name || !cache.has(psid)) cache.set(psid, name);
    }
    const resolved = cache.get(psid);
    if (resolved) event.displayName = resolved;
  }
  return messages;
}

async function upgradeInboundContactDisplayName(env, workspaceId, identity, profileId, displayName, now) {
  const name = String(displayName || '').trim().slice(0, 120);
  if (!identity?.contact_id || !identity?.identity_id || !name || name === String(profileId || '')) {
    return identity;
  }
  const current = String(identity.contact_display_name || '').trim();
  if (current && current !== String(profileId || '')) return identity;
  await env.DB.batch([
    env.DB.prepare(`UPDATE contacts SET display_name=?3,updated_at=?4
      WHERE workspace_id=?1 AND contact_id=?2`)
      .bind(workspaceId, identity.contact_id, name, now),
    env.DB.prepare(`UPDATE contact_identities SET display_name=?3,updated_at=?4
      WHERE workspace_id=?1 AND identity_id=?2`)
      .bind(workspaceId, identity.identity_id, name, now),
    env.DB.prepare(`UPDATE conversations SET subject=?3,updated_at=?4
      WHERE workspace_id=?1 AND contact_id=?2
        AND (subject='' OR subject=?5)`)
      .bind(workspaceId, identity.contact_id, name, now, String(profileId || ''))
  ]);
  return { ...identity, contact_display_name: name };
}

function facebookMessengerCustomerIds(payload, pageId) {
  const page = String(pageId || '');
  const ids = new Set();
  for (const entry of payload?.entry || []) {
    for (const event of entry?.messaging || []) {
      const senderId = String(event?.sender?.id || '');
      if (senderId && senderId !== page) ids.add(senderId);
    }
  }
  return [...ids];
}

async function refreshFacebookMessengerPlaceholderProfiles(env, channel, credentials, profileIds = null, fetchImpl = fetch) {
  const workspaceId = channel.workspaceId;
  const channelId = channel.channelId;
  let rows;
  if (Array.isArray(profileIds) && profileIds.length) {
    const unique = [...new Set(profileIds.map(id => String(id || '').trim()).filter(Boolean))].slice(0, 50);
    rows = [];
    for (const psid of unique) {
      const row = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name,
          b.scoped_profile_id AS profile_id
        FROM channel_identity_bindings b
        JOIN contact_identities ci ON ci.identity_id=b.identity_id AND ci.workspace_id=b.workspace_id
        JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
        WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.scoped_profile_id=?3 AND b.active=1
        LIMIT 1`).bind(workspaceId, channelId, psid).first();
      if (row) rows.push(row);
    }
  } else {
    const result = await env.DB.prepare(`SELECT ci.identity_id,ci.contact_id,c.display_name AS contact_display_name,
        b.scoped_profile_id AS profile_id
      FROM channel_identity_bindings b
      JOIN contact_identities ci ON ci.identity_id=b.identity_id AND ci.workspace_id=b.workspace_id
      JOIN contacts c ON c.contact_id=ci.contact_id AND c.workspace_id=ci.workspace_id
      WHERE b.workspace_id=?1 AND b.channel_id=?2 AND b.active=1
        AND (c.display_name='' OR c.display_name=b.scoped_profile_id)
      ORDER BY c.updated_at DESC LIMIT 50`).bind(workspaceId, channelId).all();
    rows = result.results || [];
  }
  const now = new Date().toISOString();
  for (const row of rows) {
    const profileId = String(row.profile_id || '');
    const current = String(row.contact_display_name || '');
    if (!profileId || (current && current !== profileId)) continue;
    const latestInbound = await env.DB.prepare(`SELECT m.provider_message_id
      FROM messages m
      JOIN conversations c ON c.conversation_id=m.conversation_id AND c.workspace_id=m.workspace_id
      WHERE m.workspace_id=?1 AND m.channel_id=?2 AND m.direction='inbound'
        AND m.provider_message_id<>''
        AND c.contact_id=?3 AND c.identity_id=?4
      ORDER BY m.timestamp DESC LIMIT 1`)
      .bind(workspaceId, channelId, row.contact_id, row.identity_id).first().catch(() => null);
    const name = await resolveFacebookMessengerDisplayName(
      channel,
      credentials,
      profileId,
      latestInbound?.provider_message_id || '',
      fetchImpl
    );
    if (!name) continue;
    await upgradeInboundContactDisplayName(env, workspaceId, {
      identity_id: row.identity_id,
      contact_id: row.contact_id,
      contact_display_name: current
    }, profileId, name, now);
  }
}

function messengerInboundAttachment(message) {
  const first = Array.isArray(message?.attachments) ? message.attachments[0] : null;
  if (!first || typeof first !== 'object') return null;
  const rawType = String(first.type || '').toLowerCase();
  const type = rawType === 'file' ? 'document' : rawType === 'sticker' ? 'image' : rawType;
  if (!['image', 'video', 'audio', 'document'].includes(type)) return null;
  const url = String(first.payload?.url || '').trim();
  let externalUrl = '';
  if (url) {
    try {
      validatePublicHttpsMediaUrl(url, 'messenger attachment');
      externalUrl = new URL(url).toString();
    } catch {
      externalUrl = '';
    }
  }
  const extension = type === 'image' ? 'jpg' : type === 'video' ? 'mp4' : type === 'audio' ? 'mp3' : 'bin';
  return {
    type,
    filename: String(first.payload?.title || `${type}-${String(message?.mid || 'attachment').slice(-12)}.${extension}`).slice(0, 240),
    mimeType: '',
    size: 0,
    caption: String(message?.text || '').slice(0, MAX_ATTACHMENT_CAPTION_LENGTH),
    ...(externalUrl ? { externalUrl } : {})
  };
}

function providerEpochTimestamp(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return '';
  const milliseconds = numeric < 100000000000 ? numeric * 1000 : numeric;
  const date = new Date(milliseconds);
  return Number.isNaN(date.valueOf()) ? '' : date.toISOString();
}

export function resolveTemplate(value, context, secretResolver = () => undefined) {
  if (Array.isArray(value)) return value.map(item => resolveTemplate(item, context, secretResolver));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, resolveTemplate(item, context, secretResolver)]));
  }
  if (typeof value !== 'string') return value;
  return value.replace(/\{\{([^}]+)\}\}/g, (_match, expression) => {
    const expr = expression.trim();
    if (expr.startsWith('secret:')) {
      const name = expr.slice(7).trim();
      const secret = secretResolver(name);
      if (secret === undefined || secret === null) throw new Error(`Missing connector secret: ${name}`);
      return String(secret);
    }
    const result = getPath(context, expr);
    return result === undefined || result === null ? '' : String(result);
  });
}

export function assertAllowedHttpsEndpoint(endpoint, allowedHosts) {
  let url;
  try { url = new URL(String(endpoint)); } catch { throw new Error('Connector endpoint is invalid.'); }
  if (url.protocol !== 'https:') throw new Error('Connector endpoint must use HTTPS.');
  const host = url.hostname.toLowerCase();
  const blocked = host === 'localhost' || host === '0.0.0.0' || host === '127.0.0.1' || host === '169.254.169.254' || host.endsWith('.local');
  if (blocked) throw new Error('Connector endpoint host is blocked.');
  const allow = Array.isArray(allowedHosts) ? allowedHosts.map(item => String(item).toLowerCase()) : [];
  if (!allow.includes(host)) throw new Error('Connector endpoint host is not allowlisted.');
  return true;
}

export async function verifyMetaSignature(rawBody, supplied, appSecret) {
  if (!supplied.startsWith('sha256=') || !appSecret) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(appSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expected = `sha256=${[...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('')}`;
  return timingSafeEqual(supplied, expected);
}

export function timingSafeEqual(left, right) {
  const a = new TextEncoder().encode(String(left));
  const b = new TextEncoder().encode(String(right));
  let mismatch = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let index = 0; index < length; index++) mismatch |= (a[index % (a.length || 1)] || 0) ^ (b[index % (b.length || 1)] || 0);
  return mismatch === 0;
}

async function audit(env, principal, action, targetType, targetId, details) {
  if (principal?.apiKeyId) {
    return auditApiKey(env, principal, action, targetType, targetId, details);
  }
  await env.DB.prepare(`INSERT INTO audit_log
      (audit_id,actor,action,target_type,target_id,details_json,timestamp,workspace_id,actor_user_id,actor_email)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?2)`)
    .bind(crypto.randomUUID(), principal.user.email, action, targetType, targetId,
      JSON.stringify(details || {}), new Date().toISOString(), principal.workspace.workspaceId, principal.user.userId || '').run();
}

async function broadcast(env, workspaceId, event) {
  if (!env.INBOX_HUB || !workspaceId) return;
  const body = JSON.stringify({ ...event, at: new Date().toISOString() });
  const deliveries = [inboxHub(env, workspaceId).fetch('https://hub.internal/broadcast', {
    method: 'POST', body
  })];
  if (workspaceId !== LEGACY_WORKSPACE_ID) {
    deliveries.push(inboxHub(env, LEGACY_WORKSPACE_ID).fetch('https://hub.internal/broadcast', {
      method: 'POST', body
    }).catch(() => {}));
  }
  await Promise.all(deliveries);
}

async function disconnectRealtime(env, workspaceId, target) {
  if (!env.INBOX_HUB || !workspaceId) return;
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(target || {})
  };
  await inboxHub(env, workspaceId).fetch('https://hub.internal/disconnect', init);
  if (workspaceId !== LEGACY_WORKSPACE_ID) {
    await inboxHub(env, LEGACY_WORKSPACE_ID).fetch('https://hub.internal/disconnect', init).catch(() => {});
  }
}

async function enforceOAuthRateLimit(request, env) {
  if (!env.INBOX_HUB) return json({ ok: false, error: 'Sign-in is temporarily unavailable.' }, 503);
  const address = request.headers.get('CF-Connecting-IP') || 'unknown';
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(address));
  const clientHash = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  try {
    const limiter = env.INBOX_HUB.get(env.INBOX_HUB.idFromName('system:oauth-rate-limit'));
    const response = await limiter.fetch('https://hub.internal/oauth-rate-limit', { method: 'POST', body: clientHash });
    if (response.status === 204) return null;
    if (response.status === 429) {
      return new Response(JSON.stringify({ ok: false, error: 'Too many sign-in attempts. Please try again shortly.' }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'Retry-After': response.headers.get('Retry-After') || '60'
        }
      });
    }
  } catch (error) {
    console.error('oauth_rate_limit_failed', { message: error.message });
  }
  return json({ ok: false, error: 'Sign-in is temporarily unavailable.' }, 503);
}

function inboxHub(env, workspaceId) {
  return env.INBOX_HUB.get(env.INBOX_HUB.idFromName(`workspace:${workspaceId}`));
}

function corsHeaders(origin, configured) {
  const allowed = configured.split(',').map(item => item.trim()).filter(Boolean);
  const permitted = Boolean(origin && allowed.includes(origin));
  return {
    ...(permitted ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin' } : {}),
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Admin-Token, X-Workspace-Id',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400'
  };
}

async function cleanupExpiredAuth(env) {
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM oauth_states WHERE expires_at<=?1').bind(now),
    env.DB.prepare('DELETE FROM google_business_oauth_states WHERE expires_at<=?1').bind(now),
    env.DB.prepare('DELETE FROM google_business_pending WHERE expires_at<=?1').bind(now),
    env.DB.prepare('DELETE FROM instagram_login_oauth_states WHERE expires_at<=?1').bind(now),
    env.DB.prepare('DELETE FROM mobile_auth_challenges WHERE expires_at<=?1 OR consumed_at IS NOT NULL').bind(now),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at<=?1 OR revoked_at IS NOT NULL').bind(now),
    env.DB.prepare('DELETE FROM password_reset_tokens WHERE expires_at<=?1 OR consumed_at IS NOT NULL').bind(now),
    env.DB.prepare("UPDATE invitations SET status='expired',updated_at=?1 WHERE status='pending' AND expires_at<=?1").bind(now)
  ]);
}

function passwordSessionResponse(result) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  headers.append('Set-Cookie', cookieHeaderForSession(result.token, result.maxAge));
  return new Response(JSON.stringify({
    ok: true,
    me: result.me,
    expiresAt: result.expiresAt
  }), { status: 200, headers });
}

function cookieHeaderForSession(token, maxAge) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

async function cleanupExpiredExternalRequests(env) {
  await env.DB.prepare('DELETE FROM external_api_requests WHERE expires_at<=?1')
    .bind(new Date().toISOString()).run();
}

async function servePublicDownload(request, env, rawKey) {
  if (!env.PUBLIC_DOWNLOADS) return json({ ok: false, error: 'Downloads are unavailable.' }, 503);
  let objectKey = '';
  try { objectKey = decodeURIComponent(String(rawKey || '')); }
  catch { return json({ ok: false, error: 'Not found.' }, 404); }
  objectKey = objectKey.replace(/^\/+/, '').replace(/\/+/g, '/');
  if (!objectKey
    || objectKey.includes('\\')
    || objectKey.split('/').some((part) => !part || part === '.' || part === '..')
    || !/^[A-Za-z0-9._/-]+$/.test(objectKey)
    || objectKey.length > 500) {
    return json({ ok: false, error: 'Not found.' }, 404);
  }
  const object = request.method === 'HEAD'
    ? await env.PUBLIC_DOWNLOADS.head(objectKey)
    : await env.PUBLIC_DOWNLOADS.get(objectKey, {
      onlyIf: request.headers,
      range: request.headers
    });
  if (object === null) return json({ ok: false, error: 'Not found.' }, 404);
  const headers = new Headers();
  object.writeHttpMetadata?.(headers);
  if (object.httpEtag) headers.set('etag', object.httpEtag);
  if (Number.isFinite(object.size)) headers.set('Content-Length', String(object.size));
  const filename = safeAttachmentFilename(objectKey.split('/').pop() || 'download');
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/octet-stream');
  headers.set('Content-Disposition', `attachment; filename="${filename}"`);
  headers.set('Cache-Control', 'public, max-age=3600');
  headers.set('X-Content-Type-Options', 'nosniff');
  if (object.range) {
    const { offset, length } = object.range;
    if (Number.isFinite(offset) && Number.isFinite(length) && Number.isFinite(object.size)) {
      headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${object.size}`);
    }
    headers.set('Accept-Ranges', 'bytes');
  }
  if (request.method === 'HEAD') return new Response(null, { status: 200, headers });
  if (!('body' in object)) return new Response(undefined, { status: 412, headers });
  return new Response(object.body, { status: object.range ? 206 : 200, headers });
}

function withCors(response, headers) {
  const copy = new Response(response.body, response);
  for (const [key, value] of Object.entries(headers)) copy.headers.set(key, value);
  return copy;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

async function readJson(request) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().includes('application/json')) throw httpError(415, 'Content-Type must be application/json.');
  const raw = await readBoundedText(request, MAX_JSON_BODY);
  try { return JSON.parse(raw); } catch { throw httpError(400, 'Invalid JSON body.'); }
}

async function readImportJson(request) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().includes('application/json')) {
    throw httpError(415, 'Content-Type must be application/json.');
  }
  const raw = await readBoundedText(request, MAX_IMPORT_JSON_BODY);
  try { return JSON.parse(raw); } catch { throw httpError(400, 'Invalid JSON body.'); }
}

async function readBoundedText(request, maximumBytes) {
  const declared = Number(request.headers.get('Content-Length'));
  if (Number.isFinite(declared) && declared > maximumBytes) throw httpError(413, 'Request body is too large.');
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maximumBytes) {
      await reader.cancel().catch(() => {});
      throw httpError(413, 'Request body is too large.');
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function safeJsonParse(value, fallback) {
  try { return value ? JSON.parse(value) : fallback; } catch { return fallback; }
}

function getPath(object, path) {
  return String(path || '').split('.').filter(Boolean).reduce((value, key) => value == null ? undefined : value[key], object);
}

function cleanRequired(value, label, maximum) {
  const text = String(value || '').trim();
  if (!text) throw httpError(400, `${label} is required.`);
  if (text.length > maximum) throw httpError(400, `${label} is too long.`);
  return text;
}

function cleanId(value, label) {
  const id = cleanRequired(value, label, 100);
  if (!/^[A-Za-z0-9_-]+$/.test(id)) throw httpError(400, `${label} may contain only letters, numbers, underscores, and hyphens.`);
  return id;
}

function cleanMetaIdentifier(value, label) {
  const id = String(value || '').trim();
  if (!/^\d{4,40}$/.test(id)) throw httpError(400, `${label} must be a numeric Meta identifier.`);
  return id;
}

function clampInt(value, min, max, fallback) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
}

function withSearchParams(url, overrides = {}) {
  const next = new URL(url);
  for (const [key, value] of Object.entries(overrides || {})) {
    if (value == null || value === '') next.searchParams.delete(key);
    else next.searchParams.set(key, String(value));
  }
  return next;
}

function secretPrefix(value) {
  return String(value || '').toUpperCase().replace(/[^A-Z0-9_]/g, '_').replace(/^_+|_+$/g, '');
}

function workspaceSecretPrefix(_workspaceId, value) {
  return secretPrefix(value);
}

function normalizeTimestamp(value, fallback) {
  if (!value) return fallback;
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? fallback : date.toISOString();
}

function truncateJson(value) {
  const raw = JSON.stringify(value || {});
  return raw.length > MAX_RAW_PAYLOAD ? JSON.stringify({ truncated: true, preview: raw.slice(0, MAX_RAW_PAYLOAD) }) : raw;
}

function cleanError(error) {
  return String(error?.message || error || 'Unknown provider error').slice(0, 500);
}

export function providerError(data, status) {
  const err = data?.error && typeof data.error === 'object' ? data.error : null;
  const message = String(err?.message || data?.description || data?.error_description || '').trim();
  const details = String(err?.error_data?.details || '').trim();
  const userMsg = String(err?.error_user_msg || '').trim();
  const userTitle = String(err?.error_user_title || '').trim();
  // Meta often returns a generic "(#100) Invalid parameter" and puts the real
  // reason in error_user_* / error_data.details (duplicate name, missing example, etc.).
  const extras = [];
  for (const part of [userTitle, userMsg, details]) {
    if (!part) continue;
    const lower = part.toLowerCase();
    if (message && message.toLowerCase().includes(lower)) continue;
    if (extras.some((existing) => {
      const existingLower = existing.toLowerCase();
      return existingLower === lower || existingLower.includes(lower) || lower.includes(existingLower);
    })) continue;
    extras.push(part);
  }
  const combined = [message || (extras.length ? extras.shift() : `HTTP ${status}`), ...extras]
    .filter(Boolean)
    .join(' — ');
  return combined.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 320);
}

function isMetaObjectVisibilityError(data) {
  const message = String(data?.error?.message || '');
  const code = Number(data?.error?.code);
  return (code === 100 || code === 803) &&
    /unsupported get request|cannot be loaded due to missing permissions|object with id .+ does not exist|does not support this operation/i.test(message);
}

function metaApiVersion(value) {
  const version = String(value || 'v26.0').trim();
  if (!/^v\d{1,2}\.\d{1,2}$/.test(version)) throw httpError(400, 'Meta API version is invalid.');
  return version;
}

function isRetryableProviderStatus(status) {
  const code = Number(status);
  return code === 408 || code === 425 || code === 429 || code >= 500;
}

function normalizeDeliveryStatus(value) {
  const status = String(value || '').trim().toLowerCase();
  if (status === 'seen') return 'read';
  if (status === 'accepted' || status === 'submitted') return 'sent';
  return ['sent', 'delivered', 'read', 'failed'].includes(status) ? status : '';
}

function isTerminalProviderStatus(status) {
  return ['sent', 'delivered', 'read', 'failed'].includes(String(status || '').toLowerCase());
}

function nonRetryableError(message) {
  const error = new Error(message);
  error.retryable = false;
  return error;
}

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function hashText(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
