(() => {
  "use strict";

  const RECOVERY_TOKEN_KEY = "helixcer_recovery_token";
  const NOTIFICATION_PREFERENCE_KEY = "helixcer_browser_notifications";
  const PUSH_DEVICE_KEY = "helixcer_push_device_id";
  const SERVICE_WORKER_URL = "/sw.js?v=20261110-reply-highlight-duration";
  const PROVIDER_SETUP_CHOOSERS = new Set(["whatsapp_cloud", "instagram", "facebook_messenger"]);
  const CAMPAIGN_CONTACT_PAGE_SIZE = 100;
  const CAMPAIGN_CATALOGUE_PAGE_SIZE = 200;
  const DEFAULT_WORKSPACE = "Helixcer workspace";
  const SAVED_SECRET_MASK = "••••••••••••••••";
  const WHATSAPP_REPLY_WINDOW_MS = 24 * 60 * 60 * 1000;

  const $ = (id) => document.getElementById(id);
  const CONVERSATION_PAGE_SIZE = 100;
  const CONTACT_PAGE_SIZE = 100;

  const state = {
    route: "inbox",
    filters: new Set(["open"]),
    search: "",
    contactSearch: "",
    contactListFilters: {companies: new Set(), tags: new Set(), platforms: new Set(), channels: new Set()},
    contactListCatalogue: null,
    contactListCatalogueApi: null,
    contactListCatalogueAt: 0,
    contactListCataloguePromise: null,
    conversationNextCursor: "",
    conversationsLoadingMore: false,
    conversationsSearching: false,
    conversationsLoadError: "",
    conversationSearchRequestId: 0,
    conversationSearchActive: false,
    // conversationId → { messageId, timestamp } for text matches in the active query.
    searchMessageHits: new Map(),
    conversationObserverPaused: false,
    // When set by a direct #inbox/<id> visit, the left list shows only this chat
    // with filters cleared. In-app navigation clears it.
    inboxFocusConversationId: null,
    inboxSelectMode: false,
    selectedConversationIds: new Set(),
    contactSelectMode: false,
    selectedContactIds: new Set(),
    bulkActionBusy: false,
    contactPage: 1,
    contactTotal: 0,
    contactPageSize: CONTACT_PAGE_SIZE,
    contactNextCursor: "",
    contactsLoadingMore: false,
    contactsLoadError: "",
    contactSearchRequestId: 0,
    conversationListObserver: null,
    channels: [],
    contacts: [],
    workspaceTags: [],
    conversations: [],
    messages: new Map(),
    pendingAttachments: new Map(),
    templatesByConversation: new Map(),
    templateConversationId: null,
    paymentAutoBodyText: "",
    paymentChannelSettings: null,
    paymentChannelSettingsChannelId: "",
    paymentChannelSettingsLoading: false,
    paymentChannelSettingsError: "",
    paymentChannelConfigurations: [],
    paymentChannelConfigurationsChannelId: "",
    whatsappTemplates: [],
    whatsappTemplateErrors: [],
    whatsappTemplateTruncatedChannels: [],
    whatsappTemplateFilterOptions: {},
    whatsappTemplatesLoaded: false,
    whatsappTemplatesLoading: false,
    whatsappTemplatesError: "",
    whatsappTemplateEditor: null,
    whatsappTemplateMappings: new Map(),
    whatsappTemplateMappingSources: [],
    whatsappTemplateMappingsLoaded: false,
    whatsappTemplateMappingsLoading: false,
    mapTemplatesKey: "",
    whatsappTemplateSearch: "",
    whatsappTemplateFilters: {
      channel: new Set(), category: new Set(), status: new Set(), language: new Set(),
    },
    importChat: {
      source: "interakt",
      fileName: "",
      conversations: [],
      conversationCount: 0,
      messageCount: 0,
      availableFields: [],
      sourceAssignments: {},
      fieldMapping: { name: "", phone: "", company: "", tags: "" },
      importing: false,
      abortController: null,
      lastSummary: null,
    },
    campaigns: {
      historySearch: "",
      selectedIds: new Set(),
      bulkBusy: false,
      mode: "history",
      items: [],
      loading: false,
      expandedId: "",
      recipientsByCampaign: new Map(),
      historyPage: 1,
      historyPageSize: 20,
      historyFilters: {
        platforms: new Set(),
        channels: new Set(),
        createdFrom: "",
        createdTo: "",
      },
      historyFilterQueries: {
        platforms: "",
        channels: "",
      },
      recipientPage: 1,
      recipientPageSize: 20,
      audienceSource: "contacts",
      uploadMode: "file",
      uploadHeaders: [],
      uploadRows: [],
      fieldMapping: { displayName: "", profileId: "", company: "", tags: "" },
      selectedContactIds: new Set(),
      audienceContactIds: new Set(),
      contactFilter: "",
      contactFilters: {
        channels: new Set(),
        platforms: new Set(),
        companies: new Set(),
        tags: new Set(),
      },
      contactFilterQueries: {
        channels: "",
        platforms: "",
        companies: "",
        tags: "",
      },
      contactPage: 1,
      contactCandidates: [],
      catalogue: [],
      catalogueLoaded: false,
      catalogueLoading: false,
      catalogueError: "",
      catalogueExpectedTotal: 0,
      catalogueLoadedCount: 0,
      channelMenuOpen: false,
      channelSearch: "",
      templates: [],
      templateKey: "",
      variableMappings: [],
      textVariables: [],
      submitting: false,
      audienceInputSyncing: false,
      audienceSearch: "",
    },
    pendingConversationId: null,
    unreadMarker: null,
    newMessagesBelow: { conversationId: "", count: 0 },
    replyingTo: null,
    composerRoutes: new Map(),
    composerDrafts: new Map(),
    recentVerifyTokens: new Map(),
    providerSetupMode: "",
    whatsappEmbeddedSignup: { available: false },
    whatsappEmbeddedSignupPending: null,
    instagramLogin: { available: false },
    messengerLogin: { available: false },
    selectedConversationId: null,
    selectedContactId: null,
    contactCreateIdentityDrafts: [],
    contactEditIdentityDrafts: [],
    contactRouteMenu: null,
    contactPlatformMenu: null,
    messageStatusMenu: null,
    expandedChannelIds: new Set(),
    detailsOpen: false,
    currentUser: null,
    workspace: { name: DEFAULT_WORKSPACE, workspaceId: "default", slug: "helixcer" },
    workspaceProfile: null,
    workspaceProfileLoaded: false,
    automationSettings: null,
    automationSettingsLoaded: false,
    automationSettingsLoading: false,
    workspaceProfileLoading: false,
    team: { members: [], invitations: [] },
    roles: { items: [], catalog: [], selectedKey: "", draft: null, dirty: false, loading: false, saving: false },
    apiKeys: [],
    authStatus: "checking",
    pendingResetToken: "",
    pendingInviteToken: "",
    api: null,
    disconnectRealtime: null,
    realtimeConnectedOnce: false,
    realtimeRevision: 0,
    conversationRevisions: new Map(),
    reconcilePromise: null,
    notificationsEnabled: localStorage.getItem(NOTIFICATION_PREFERENCE_KEY) === "true",
    serviceWorkerRegistration: null,
    pushConfig: null,
    pushSubscriptionReady: false,
    pushSyncPromise: null,
    pushActionPending: false,
    pushRetryTimer: 0,
    pushPaused: false,
    pushConfigError: false,
    lastNotificationAt: new Map(),
    platformNotifications: [],
    platformNotificationUnread: 0,
    platformNotificationsOpen: false,
    platformNotificationsLoading: false,
    confirmationResolve: null,
    confirmationKeepOpen: false,
    confirmationBusy: false,
    confirmationLabel: "Delete",
    loading: true,
  };
  let whatsappReplyCountdownTimer = null;
  let whatsappReplyCountdownKey = "";

  const channelStyles = {
    whatsapp_cloud: { label: "WhatsApp", short: "WA", color: "#168f66", soft: "#e7f6ef" },
    whatsapp: { label: "WhatsApp", short: "WA", color: "#168f66", soft: "#e7f6ef" },
    telegram: { label: "Telegram", short: "TG", color: "#2d8bc0", soft: "#e8f4fa" },
    telegram_bot: { label: "Telegram", short: "TG", color: "#2d8bc0", soft: "#e8f4fa" },
    webchat: { label: "Web chat", short: "WB", color: "#9a4f37", soft: "#faeee9" },
    web_chat: { label: "Web chat", short: "WB", color: "#9a4f37", soft: "#faeee9" },
    email: { label: "Email", short: "EM", color: "#7b5ba9", soft: "#f0ebf8" },
    gmail: { label: "Gmail", short: "GM", color: "#c44d3b", soft: "#faece9" },
    instagram: { label: "Instagram", short: "IG", color: "#e1306c", soft: "#fceef4" },
    instagram_messaging: { label: "Instagram", short: "IG", color: "#e1306c", soft: "#fceef4" },
    facebook: { label: "Facebook", short: "FB", color: "#2768b2", soft: "#eaf2fb" },
    facebook_messenger: { label: "Facebook", short: "FB", color: "#2768b2", soft: "#eaf2fb" },
    messenger: { label: "Facebook", short: "FB", color: "#2768b2", soft: "#eaf2fb" },
    google_reviews: { label: "Google Reviews", short: "GR", color: "#4285f4", soft: "#e8f0fe" },
    google: { label: "Google Reviews", short: "GR", color: "#4285f4", soft: "#e8f0fe" },
    generic: { label: "Custom", short: "API", color: "#5e6c69", soft: "#edf0ef" },
  };

  const providerLogoPaths = {
    whatsapp_cloud: "./assets/provider-whatsapp.svg",
    whatsapp: "./assets/provider-whatsapp.svg",
    telegram: "./assets/provider-telegram.svg",
    telegram_bot: "./assets/provider-telegram.svg",
    instagram: "./assets/provider-instagram.svg",
    instagram_messaging: "./assets/provider-instagram.svg",
    facebook_messenger: "./assets/provider-facebook.svg",
    facebook: "./assets/provider-facebook.svg",
    messenger: "./assets/provider-facebook.svg",
    google_reviews: "./assets/provider-google.svg",
    google: "./assets/provider-google.svg",
  };

  function whatsAppManagerUrl(channel) {
    const businessId = String(channel?.config?.businessId || channel?.setup?.businessId || "").trim();
    const assetId = String(channel?.config?.wabaId || channel?.setup?.wabaId || "").trim();
    const url = new URL("https://business.facebook.com/latest/whatsapp_manager/phone_numbers/");
    if (businessId) url.searchParams.set("business_id", businessId);
    url.searchParams.set("tab", "phone-numbers");
    url.searchParams.set("nav_ref", "whatsapp_manager");
    if (assetId) url.searchParams.set("asset_id", assetId);
    return url.toString();
  }

  function channelProviderSetupUrl(channel, profile) {
    if (channel?.connectorType === "whatsapp_cloud") return whatsAppManagerUrl(channel);
    return profile?.setupUrl || "#";
  }

  const providerProfiles = {
    whatsapp_cloud: {
      label: "WhatsApp", noun: "WhatsApp number", placeholder: "919876543210",
      help: "Include the country code. Spaces, +, brackets and hyphens are accepted.",
      description: "Send and receive WhatsApp Cloud API conversations.",
      setupUrl: "https://business.facebook.com/latest/whatsapp_manager/phone_numbers/", setupLabel: "Open Meta",
    },
    telegram: {
      label: "Telegram", noun: "Telegram chat ID", placeholder: "123456789",
      help: "Use the numeric Telegram chat ID for an existing customer conversation.",
      description: "Route Telegram Bot API messages into the shared inbox.",
      setupUrl: "https://t.me/BotFather", setupLabel: "Open BotFather",
    },
    instagram: {
      label: "Instagram", noun: "Instagram-scoped user ID", placeholder: "17890000000000001",
      help: "Use the Instagram-scoped ID supplied by the messaging webhook.",
      description: "Manage Instagram Business or Creator account messages from the inbox.",
      setupUrl: "https://developers.facebook.com/apps/", setupLabel: "Open Meta",
    },
    facebook_messenger: {
      label: "Messenger", noun: "Page-scoped user ID", placeholder: "1234567890123456",
      help: "Use the Page-scoped ID (PSID) supplied by the Messenger webhook.",
      description: "Send and receive Facebook Messenger conversations for a Page.",
      setupUrl: "https://developers.facebook.com/apps/", setupLabel: "Open Meta",
    },
    google_reviews: {
      label: "Google Reviews", noun: "Google Business location", placeholder: "",
      help: "Connect with Google, then choose the Business Profile location.",
      description: "Pull Google Business Profile reviews through Google sign-in. No API keys to paste.",
      setupUrl: "https://business.google.com/", setupLabel: "Open Business Profile",
    },
  };

  const identityPlatforms = {
    whatsapp: { label: "WhatsApp", profileLabel: "WhatsApp ID", profilePlaceholder: "Phone number or WhatsApp username" },
    telegram: { label: "Telegram", profileLabel: "Telegram ID", profilePlaceholder: "Telegram profile ID or username" },
    instagram: { label: "Instagram", profileLabel: "Instagram ID", profilePlaceholder: "Instagram profile ID or username" },
    facebook: { label: "Facebook", profileLabel: "Facebook ID", profilePlaceholder: "Facebook profile ID or username" },
    email: { label: "Email", profileLabel: "Email Address", profilePlaceholder: "name@example.com" },
    google: { label: "Google", profileLabel: "Google Review ID", profilePlaceholder: "review:AbCdEf..." },
  };

  const avatarPalettes = [
    ["#e9e1f6", "#674e93"],
    ["#e2f1ed", "#356f5e"],
    ["#f7e6de", "#974d36"],
    ["#e4edf7", "#3d6691"],
    ["#f3ead7", "#8c672e"],
  ];

  const ROLE_PERMISSION_CATALOG = [
    {
      key: "chats",
      label: "Inbox",
      fields: [
        { key: "view", label: "View conversations", type: "scope", options: [
          { value: "all", label: "All conversations" },
          { value: "assigned", label: "Assigned to me only" },
          { value: "none", label: "No access" },
        ]},
        { key: "reply", label: "Reply to conversations", type: "scope", options: [
          { value: "all", label: "Reply to all" },
          { value: "assigned", label: "Reply to assigned only" },
          { value: "none", label: "Cannot reply" },
        ]},
        { key: "assign", label: "Assign conversations", type: "boolean" },
        { key: "delete", label: "Delete conversations", type: "boolean" },
      ],
    },
    {
      key: "contacts",
      label: "Contacts",
      fields: [
        { key: "view", label: "View contacts", type: "boolean" },
        { key: "create", label: "Add contacts", type: "boolean" },
        { key: "edit", label: "Edit contacts", type: "boolean" },
        { key: "delete", label: "Delete contacts", type: "boolean" },
      ],
    },
    {
      key: "campaigns",
      label: "Campaigns",
      fields: [
        { key: "view", label: "View campaigns", type: "boolean" },
        { key: "manage", label: "Create and manage campaigns", type: "boolean" },
      ],
    },
    {
      key: "channels",
      label: "Channels",
      fields: [
        { key: "manage", label: "Manage channels", type: "boolean" },
        { key: "templates", label: "Manage WhatsApp templates", type: "boolean" },
        { key: "payments", label: "Manage WhatsApp payments", type: "boolean" },
        { key: "import", label: "Import chat history", type: "boolean" },
      ],
    },
    {
      key: "integrations",
      label: "Integration",
      fields: [{ key: "manage", label: "View and manage integrations", type: "boolean" }],
    },
    {
      key: "developer",
      label: "Developer API",
      fields: [{ key: "manage", label: "Manage developer API keys", type: "boolean" }],
    },
    {
      key: "team",
      label: "Team",
      fields: [{ key: "manage", label: "Invite and manage team members", type: "boolean" }],
    },
    {
      key: "roles",
      label: "Roles",
      fields: [{ key: "manage", label: "Create and edit roles and permissions", type: "boolean" }],
    },
    {
      key: "workspace",
      label: "Workspace",
      fields: [
        { key: "view", label: "View workspace profile", type: "boolean" },
        { key: "edit", label: "Edit workspace profile", type: "boolean" },
      ],
    },
    {
      key: "automation",
      label: "Automation",
      fields: [{ key: "manage", label: "Manage greeting and out of office", type: "boolean" }],
    },
    {
      key: "settings",
      label: "Settings",
      fields: [{ key: "view", label: "Access settings", type: "boolean" }],
    },
    {
      key: "support",
      label: "Support",
      fields: [{ key: "view", label: "Access support", type: "boolean" }],
    },
  ];

  function defaultRolePermissions(roleKey = "agent") {
    if (roleKey === "owner" || roleKey === "admin") {
      return {
        chats: { view: "all", reply: "all", assign: true, delete: true },
        contacts: { view: true, create: true, edit: true, delete: true },
        campaigns: { view: true, manage: true },
        channels: { manage: true, templates: true, payments: true, import: true },
        integrations: { manage: true },
        developer: { manage: true },
        team: { manage: true },
        roles: { manage: true },
        workspace: { view: true, edit: true },
        automation: { manage: true },
        settings: { view: true },
        support: { view: true },
      };
    }
    return {
      chats: { view: "all", reply: "all", assign: true, delete: false },
      contacts: { view: true, create: true, edit: true, delete: false },
      campaigns: { view: true, manage: true },
      channels: { manage: false, templates: false, payments: false, import: false },
      integrations: { manage: false },
      developer: { manage: false },
      team: { manage: false },
      roles: { manage: false },
      workspace: { view: true, edit: false },
      automation: { manage: false },
      settings: { view: true },
      support: { view: true },
    };
  }

  function normalizeRolePermissions(raw, roleKey = "agent") {
    const defaults = defaultRolePermissions(roleKey);
    const source = raw && typeof raw === "object" ? raw : {};
    const chats = source.chats && typeof source.chats === "object" ? source.chats : {};
    const contacts = source.contacts && typeof source.contacts === "object" ? source.contacts : {};
    const campaigns = source.campaigns && typeof source.campaigns === "object" ? source.campaigns : {};
    const channels = source.channels && typeof source.channels === "object" ? source.channels : {};
    const integrations = source.integrations && typeof source.integrations === "object" ? source.integrations : null;
    const developer = source.developer && typeof source.developer === "object" ? source.developer : {};
    const team = source.team && typeof source.team === "object" ? source.team : {};
    const roles = source.roles && typeof source.roles === "object" ? source.roles : {};
    const workspace = source.workspace && typeof source.workspace === "object" ? source.workspace : {};
    const automation = source.automation && typeof source.automation === "object" ? source.automation : null;
    const settings = source.settings && typeof source.settings === "object" ? source.settings : null;
    const support = source.support && typeof source.support === "object" ? source.support : null;
    const scopes = new Set(["all", "assigned", "none"]);
    const view = scopes.has(chats.view) ? chats.view : defaults.chats.view;
    let reply = scopes.has(chats.reply) ? chats.reply : defaults.chats.reply;
    if (view === "none") reply = "none";
    else if (view === "assigned" && reply === "all") reply = "assigned";
    const asBool = (value, fallback) => (typeof value === "boolean" ? value : Boolean(fallback));
    const channelManage = asBool(channels.manage, defaults.channels.manage);
    const workspaceEdit = asBool(workspace.edit, defaults.workspace.edit);
    const workspaceView = Object.prototype.hasOwnProperty.call(workspace, "view")
      ? asBool(workspace.view, defaults.workspace.view)
      : true;
    return {
      chats: {
        view,
        reply,
        assign: view === "none" ? false : asBool(chats.assign, defaults.chats.assign),
        delete: view === "none" ? false : asBool(chats.delete, defaults.chats.delete),
      },
      contacts: {
        view: asBool(contacts.view, defaults.contacts.view),
        create: asBool(contacts.create, defaults.contacts.create),
        edit: asBool(contacts.edit, defaults.contacts.edit),
        delete: asBool(contacts.delete, defaults.contacts.delete),
      },
      campaigns: {
        view: asBool(campaigns.view, defaults.campaigns.view),
        manage: asBool(campaigns.manage, defaults.campaigns.manage),
      },
      channels: {
        manage: channelManage,
        templates: Object.prototype.hasOwnProperty.call(channels, "templates")
          ? asBool(channels.templates, defaults.channels.templates)
          : channelManage,
        payments: Object.prototype.hasOwnProperty.call(channels, "payments")
          ? asBool(channels.payments, defaults.channels.payments)
          : channelManage,
        import: Object.prototype.hasOwnProperty.call(channels, "import")
          ? asBool(channels.import, defaults.channels.import)
          : channelManage,
      },
      integrations: {
        manage: integrations
          ? asBool(integrations.manage, defaults.integrations.manage)
          : defaults.integrations.manage,
      },
      developer: { manage: asBool(developer.manage, defaults.developer.manage) },
      team: { manage: asBool(team.manage, defaults.team.manage) },
      roles: { manage: asBool(roles.manage, defaults.roles.manage) },
      workspace: {
        view: workspaceView || workspaceEdit,
        edit: workspaceEdit,
      },
      automation: {
        manage: automation
          ? asBool(automation.manage, defaults.automation.manage)
          : workspaceEdit,
      },
      settings: {
        view: settings ? asBool(settings.view, defaults.settings.view) : defaults.settings.view,
      },
      support: {
        view: support ? asBool(support.view, defaults.support.view) : defaults.support.view,
      },
    };
  }

  function demoRolesSeed() {
    const now = new Date().toISOString();
    return [
      {
        roleId: "role-owner", roleKey: "owner", name: "Owner",
        description: "Full control of the workspace. Permissions cannot be reduced.",
        isSystem: true, isLocked: true, sortOrder: 1, memberCount: 1,
        permissions: defaultRolePermissions("owner"), createdAt: now, updatedAt: now,
      },
      {
        roleId: "role-admin", roleKey: "admin", name: "Admin",
        description: "Manage team, channels, developer access, and customer conversations.",
        isSystem: true, isLocked: false, sortOrder: 2, memberCount: 1,
        permissions: defaultRolePermissions("admin"), createdAt: now, updatedAt: now,
      },
      {
        roleId: "role-agent", roleKey: "agent", name: "Agent",
        description: "Handle assigned customer chats and contacts without admin settings.",
        isSystem: true, isLocked: false, sortOrder: 3, memberCount: 1,
        permissions: defaultRolePermissions("agent"), createdAt: now, updatedAt: now,
      },
    ];
  }

  const demoSeed = () => {
    const now = Date.now();
    const ago = (minutes) => new Date(now - minutes * 60_000).toISOString();
    const workspaceProfile = {
      workspaceId: "e29d8006-c4de-4cbe-9b17-ec550ba9c6f9", displayName: "Helixcer workspace", registeredName: "Helixcer Technologies",
      addressLine1: "", addressLine2: "", city: "", state: "", postalCode: "", country: "India",
      gstin: "", taxDetails: "",
    };
    return {
      appName: "Helixcer Chat",
      me: {
        authenticated: true,
        user: {
          userId: "demo-owner", email: "owner@helixcer.example", displayName: "Nisar", avatarUrl: "",
          phone: "", addressLine1: "", addressLine2: "", city: "", state: "", postalCode: "", country: "",
        },
        workspace: { ...workspaceProfile, name: workspaceProfile.displayName, slug: "helixcer" },
        membership: { membershipId: "demo-membership-owner", role: "owner", status: "active" },
        permissions: defaultRolePermissions("owner"),
      },
      workspaceProfile,
      roles: demoRolesSeed(),
      team: {
        members: [
          { membershipId: "demo-membership-owner", userId: "demo-owner", email: "owner@helixcer.example", displayName: "Nisar", avatarUrl: "", role: "owner", status: "active", createdAt: ago(43200) },
          { membershipId: "demo-membership-admin", userId: "demo-admin", email: "admin@helixcer.example", displayName: "Asha Rao", avatarUrl: "", role: "admin", status: "active", createdAt: ago(20160) },
          { membershipId: "demo-membership-agent", userId: "demo-agent", email: "agent@helixcer.example", displayName: "Kiran Shah", avatarUrl: "", role: "agent", status: "active", createdAt: ago(10080) },
        ],
        invitations: [
          { invitationId: "demo-invite", email: "new.agent@helixcer.example", role: "agent", status: "pending", expiresAt: ago(-10080), createdAt: ago(40) },
        ],
      },
      apiKeys: [
        { apiKeyId: "demo-api-key", name: "Order notifications", keyPrefix: "hxc_live_demo…", scopes: ["whatsapp:template:send", "messages:read", "contacts:write"], status: "active", createdAt: ago(1440), lastUsedAt: ago(8), expiresAt: "" },
      ],
      channels: [
        { channelId: "wa-sales", name: "Sales WhatsApp", connectorType: "whatsapp_cloud", enabled: true, health: "connected", config: { wabaId: "123456789012345", phoneNumberId: "123456789012346", paymentSettings: { defaultConfigurationName: "Federal_3250_UPI", currency: "INR", messageTemplate: "Hi {{contact.name}}, please pay {{payment.total}} for {{payment.item_name}}. Order {{payment.order_id}}.", defaultProductId: "service_charge", products: [{ id: "service_charge", label: "Service Charge", amount: "100.00", quantity: 1, tax: "0.00" }, { id: "consultation", label: "Consultation", amount: "250.00", quantity: 1, tax: "18.00" }] } }, setup: { credentialsPresent: true, credentialsVerifiedAt: ago(120), webhookVerifiedAt: ago(118), lastWebhookAt: ago(3), verifiedName: "Helixcer Sales", verifiedPhoneNumber: "+91 98765 43210" } },
        { channelId: "wa-service", name: "Service WhatsApp", connectorType: "whatsapp_cloud", enabled: true, health: "connected", config: { wabaId: "123456789012347", phoneNumberId: "123456789012348", paymentSettings: { defaultConfigurationName: "Federal_3250_UPI", currency: "INR", messageTemplate: "Please pay {{payment.total}} for {{payment.item_name}}.", defaultProductId: "repair", products: [{ id: "repair", label: "Repair Service", amount: "420.00", quantity: 1, tax: "0.00" }] } }, setup: { credentialsPresent: true, credentialsVerifiedAt: ago(95), webhookVerifiedAt: ago(94), lastWebhookAt: ago(11), verifiedName: "Helixcer Service", verifiedPhoneNumber: "+91 91234 56780" } },
        { channelId: "telegram-support", name: "Support Bot", connectorType: "telegram", enabled: true, health: "connected", config: {}, setup: { credentialsPresent: true, credentialsVerifiedAt: ago(160), webhookVerifiedAt: ago(158), lastWebhookAt: ago(18), verifiedName: "helixcer_support_bot" } },
        { channelId: "instagram-main", name: "Helixcer Instagram", connectorType: "instagram", enabled: true, health: "connected", config: { instagramAccountId: "17841400000000000", appId: "123456789012345", username: "helixcer", authMode: "unified_login" }, setup: { credentialsPresent: true, credentialsVerifiedAt: ago(200), webhookVerifiedAt: ago(198), subscribedAppsAt: ago(198), lastWebhookAt: ago(57), verifiedName: "helixcer", verifiedUsername: "helixcer", verifiedProviderId: "17841400000000000", authMode: "unified_login", callbackPath: "/webhooks/instagram-app" } },
        { channelId: "messenger-main", name: "Helixcer Messenger", connectorType: "facebook_messenger", enabled: true, health: "connected", config: { pageId: "109876543210987", appId: "123456789012345", pageName: "Helixcer", apiVersion: "v26.0" }, setup: { credentialsPresent: true, credentialsVerifiedAt: ago(190), webhookVerifiedAt: ago(188), lastWebhookAt: ago(42), verifiedName: "Helixcer" } },
      ],
      contacts: [
        { contactId: "ct-ananya", displayName: "Ananya Sharma", company: "Northwind Retail", channelId: "wa-sales", channelProfileId: "+91 98••• 1402", phone: "+91 98••• 1402", email: "ananya@example.com", tags: ["Priority", "Returning"] },
        { contactId: "ct-david", displayName: "David Miller", company: "", channelId: "telegram-support", channelProfileId: "@davidm", phone: "—", email: "david@example.com", tags: ["New lead"] },
        { contactId: "ct-meera", displayName: "Meera Iyer", company: "Acme Studio", channelId: "instagram-main", channelProfileId: "17890000000000001", phone: "—", email: "meera@example.com", tags: ["Instagram"] },
        { contactId: "ct-ravi", displayName: "Ravi Menon", company: "", channelId: "wa-sales", channelProfileId: "+91 97••• 7780", phone: "+91 97••• 7780", email: "ravi@example.com", tags: ["Billing"] },
        { contactId: "ct-lina", displayName: "Lina George", company: "", channelId: "telegram-support", channelProfileId: "@linag", phone: "—", email: "lina@example.com", tags: ["Resolved"] },
      ],
      conversations: [
        { conversationId: "cv-ananya", contactId: "ct-ananya", subject: "Ananya Sharma", channelId: "wa-sales", status: "open", assignedTo: "Nisar", priority: "high", unreadCount: 2, lastMessage: "Could you confirm when my order will arrive?", lastMessageAt: ago(3) },
        { conversationId: "cv-david", contactId: "ct-david", subject: "David Miller", channelId: "telegram-support", status: "open", assignedTo: "Unassigned", unreadCount: 1, lastMessage: "I need help choosing the right plan.", lastMessageAt: ago(18) },
        { conversationId: "cv-meera", contactId: "ct-meera", subject: "Meera Iyer", channelId: "instagram-main", status: "pending", assignedTo: "Nisar", unreadCount: 0, lastMessage: "Thank you, that answers my question.", lastMessageAt: ago(57) },
        { conversationId: "cv-ravi", contactId: "ct-ravi", subject: "Ravi Menon", channelId: "wa-sales", status: "open", assignedTo: "Nisar", unreadCount: 0, lastMessage: "The invoice amount looks different.", lastMessageAt: ago(145) },
        { conversationId: "cv-lina", contactId: "ct-lina", subject: "Lina George", channelId: "telegram-support", status: "closed", assignedTo: "Nisar", unreadCount: 0, lastMessage: "Perfect, everything works now!", lastMessageAt: ago(1450) },
      ],
      messages: {
        "cv-ananya": [
          { messageId: "msg-a1", channelMessageId: "wa-demo-a1", direction: "inbound", text: "Hi! I placed an order yesterday and wanted to check the delivery date.", timestamp: ago(31), status: "received", senderName: "Ananya" },
          { messageId: "msg-a2", channelMessageId: "wa-demo-a2", direction: "outbound", text: "Hello Ananya — happy to help. Could you share the last four digits of your order number?", timestamp: ago(27), status: "delivered", senderName: "Nisar" },
          { messageId: "msg-a3", channelMessageId: "wa-demo-a3", direction: "inbound", text: "It ends in 4821.", timestamp: ago(7), status: "received", senderName: "Ananya" },
          { messageId: "msg-a4", channelMessageId: "wa-demo-a4", direction: "inbound", text: "Could you confirm when my order will arrive?", timestamp: ago(3), status: "received", senderName: "Ananya", reply: { messageId: "msg-a2", channelMessageId: "wa-demo-a2", direction: "outbound", text: "Hello Ananya — happy to help. Could you share the last four digits of your order number?", messageType: "text" } },
        ],
        "cv-david": [
          { messageId: "msg-d1", channelMessageId: "101", direction: "inbound", text: "Hello, I found you through your website.", timestamp: ago(24), status: "received", senderName: "David" },
          { messageId: "msg-d2", channelMessageId: "102", direction: "inbound", text: "I need help choosing the right plan.", timestamp: ago(18), status: "received", senderName: "David" },
        ],
        "cv-meera": [
          { messageId: "msg-m1", direction: "inbound", text: "Does the starter package include onboarding?", timestamp: ago(75), status: "received", senderName: "Meera" },
          { messageId: "msg-m2", direction: "outbound", text: "Yes, it includes a guided setup call and our onboarding checklist.", timestamp: ago(65), status: "read", senderName: "Nisar" },
          { messageId: "msg-m3", direction: "inbound", text: "Thank you, that answers my question.", timestamp: ago(57), status: "received", senderName: "Meera" },
        ],
        "cv-ravi": [
          { messageId: "msg-r1", direction: "inbound", text: "The invoice amount looks different from the quotation. Can you check?", timestamp: ago(145), status: "received", senderName: "Ravi" },
        ],
        "cv-lina": [
          { messageId: "msg-l1", direction: "outbound", text: "I have reset the connection. Please try once more.", timestamp: ago(1460), status: "read", senderName: "Nisar" },
          { messageId: "msg-l2", direction: "inbound", text: "Perfect, everything works now!", timestamp: ago(1450), status: "received", senderName: "Lina" },
        ],
      },
    };
  };

  function clone(value) {
    return typeof structuredClone === "function"
      ? structuredClone(value)
      : JSON.parse(JSON.stringify(value));
  }

  class DemoApi {
    constructor() {
      this.data = demoSeed();
      this.listener = null;
      this.verifyTokens = new Map([
        ["wa-sales", "demo_whatsapp_verify_token"],
        ["instagram-main", "demo_instagram_verify_token"],
        ["messenger-main", "demo_messenger_verify_token"],
      ]);
      // Pad the demo catalogue so inbox scroll and contacts pagination
      // are exercisable without a live workspace.
      const now = Date.now();
      const agoMinutes = (minutes) => new Date(now - minutes * 60_000).toISOString();
      const channels = this.data.channels;
      for (let index = this.data.contacts.length; index < CONTACT_PAGE_SIZE * 3 + 5; index += 1) {
        const n = index + 1;
        const channel = channels[index % channels.length];
        const contactId = `ct-demo-${n}`;
        this.data.contacts.push({
          contactId,
          displayName: `Demo Contact ${n}`,
          company: n % 3 === 0 ? `Company ${n}` : "",
          channelId: channel.channelId,
          channelProfileId: `demo-${n}`,
          phone: n % 2 === 0 ? `+91 90000 ${String(n).padStart(4, "0")}` : "—",
          email: `demo${n}@example.com`,
          tags: n % 4 === 0 ? ["Imported"] : ["Demo"],
          lastMessageAt: agoMinutes(n * 7),
          identities: [{
            identityId: `identity-demo-${n}`,
            platform: connectorPlatform(channel.connectorType),
            profileId: `demo-${n}`,
            isPrimary: true,
            bindings: [{ channelId: channel.channelId, channelName: channel.name }],
          }],
        });
        // Give every 5th demo contact a second messaging platform so campaign
        // pickers can show one row per platform ID.
        if (n % 5 === 0) {
          const extraChannel = channels[(index + 1) % channels.length];
          const extraPlatform = connectorPlatform(extraChannel.connectorType);
          const primaryPlatform = connectorPlatform(channel.connectorType);
          if (extraPlatform && extraPlatform !== primaryPlatform) {
            this.data.contacts[this.data.contacts.length - 1].identities.push({
              identityId: `identity-demo-${n}-extra`,
              platform: extraPlatform,
              profileId: `demo-${n}-${extraPlatform}`,
              isPrimary: false,
              bindings: [{ channelId: extraChannel.channelId, channelName: extraChannel.name }],
            });
          }
        }
      }
      for (let index = this.data.conversations.length; index < CONVERSATION_PAGE_SIZE + 40; index += 1) {
        const n = index + 1;
        const contact = this.data.contacts[Math.min(index, this.data.contacts.length - 1)];
        const channel = channels[index % channels.length];
        const conversationId = `cv-demo-${n}`;
        this.data.conversations.push({
          conversationId,
          contactId: contact.contactId,
          subject: contact.displayName,
          channelId: channel.channelId,
          status: n % 11 === 0 ? "closed" : "open",
          assignedTo: n % 5 === 0 ? "Unassigned" : "Nisar",
          unreadCount: n % 7 === 0 ? 1 : 0,
          lastMessage: `Demo thread message ${n}`,
          lastMessageAt: agoMinutes(n * 9),
        });
        this.data.messages[conversationId] = [{
          messageId: `msg-demo-${n}`,
          direction: "inbound",
          text: `Demo thread message ${n}`,
          timestamp: agoMinutes(n * 9),
          status: "received",
          senderName: contact.displayName,
        }];
      }
    }

    async bootstrap() {
      await smallDelay();
      const conversations = clone(this.data.conversations)
        .sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
      const contacts = clone(this.data.contacts);
      const conversationPage = conversations.slice(0, CONVERSATION_PAGE_SIZE);
      const contactPage = contacts.slice(0, CONTACT_PAGE_SIZE);
      const tagMap = new Map();
      contacts.forEach((contact) => {
        (contact.tags || []).forEach((tag) => {
          const label = String(tag || "").trim();
          if (!label) return;
          const key = label.toLocaleLowerCase("en-US");
          if (!tagMap.has(key)) tagMap.set(key, label);
        });
      });
      return {
        appName: this.data.appName,
        me: this.data.me,
        channels: clone(this.data.channels),
        contacts: contactPage,
        contactTotal: contacts.length,
        contactPage: 1,
        contactPageSize: CONTACT_PAGE_SIZE,
        contactNextCursor: contacts.length > contactPage.length
          ? String(contactPage[contactPage.length - 1]?.lastMessageAt || contactPage[contactPage.length - 1]?.updatedAt || contactPage.length)
          : "",
        conversations: conversationPage,
        conversationNextCursor: conversations.length > conversationPage.length
          ? String(conversationPage[conversationPage.length - 1]?.lastMessageAt || "")
          : "",
        tags: [...tagMap.values()].sort((a, b) => a.localeCompare(b, "en-US", { sensitivity: "base" })),
      };
    }

    async listConversations({ cursor = "", limit = CONVERSATION_PAGE_SIZE, q = "", status = "" } = {}) {
      await smallDelay(80);
      let items = clone(this.data.conversations)
        .sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
      if (status) items = items.filter((item) => item.status === status);
      if (q) {
        const needle = String(q).toLocaleLowerCase();
        items = items.filter((item) => {
          const haystack = `${item.subject || ""} ${item.lastMessage || ""} ${item.conversationId || ""}`;
          if (haystack.toLocaleLowerCase().includes(needle)) return true;
          const messages = this.data.messages[item.conversationId] || [];
          return messages.some((message) => String(message.text || "").toLocaleLowerCase().includes(needle));
        });
      }
      if (cursor) items = items.filter((item) => String(item.lastMessageAt || "") < String(cursor));
      const page = items.slice(0, limit);
      return {
        items: page,
        nextCursor: items.length > limit ? String(page[page.length - 1]?.lastMessageAt || "") : "",
      };
    }

    async listContacts({ cursor = "", limit = CONTACT_PAGE_SIZE, q = "", page = 1 } = {}) {
      await smallDelay(80);
      let items = clone(this.data.contacts);
      if (q) {
        const needle = String(q).toLocaleLowerCase();
        items = items.filter((item) => `${item.displayName || ""} ${item.company || ""} ${(item.tags || []).join(" ")}`
          .toLocaleLowerCase().includes(needle));
      }
      const sortKey = (item) => String(item.lastMessageAt || item.updatedAt || "");
      items.sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
      const total = items.length;
      if (cursor) {
        items = items.filter((item) => sortKey(item) < String(cursor));
        const pageItems = items.slice(0, limit);
        return {
          items: pageItems,
          total,
          page: Math.max(1, Number(page) || 1),
          pageSize: limit,
          nextCursor: items.length > limit ? sortKey(pageItems[pageItems.length - 1]) : "",
        };
      }
      const safePage = Math.max(1, Number(page) || 1);
      const offset = (safePage - 1) * limit;
      const pageItems = items.slice(offset, offset + limit);
      return {
        items: pageItems,
        total,
        page: safePage,
        pageSize: limit,
        nextCursor: offset + pageItems.length < total ? sortKey(pageItems[pageItems.length - 1]) : "",
      };
    }

    async me() {
      await smallDelay(120);
      return clone(this.data.me);
    }

    async updateProfile(payload) {
      await smallDelay(140);
      const displayName = String(payload.displayName || "").trim();
      if (!displayName) throw new Error("Name is required.");
      const phone = String(payload.phone || "").trim();
      if (phone && !/^\+?[0-9()\s.-]{6,32}$/.test(phone)) {
        throw new Error("Enter a phone number with country code, for example +91 98765 43210.");
      }
      this.data.me.user = {
        ...this.data.me.user,
        displayName,
        phone,
        addressLine1: String(payload.addressLine1 || "").trim(),
        addressLine2: String(payload.addressLine2 || "").trim(),
        city: String(payload.city || "").trim(),
        state: String(payload.state || "").trim(),
        postalCode: String(payload.postalCode || "").trim(),
        country: String(payload.country || "").trim(),
      };
      const member = this.data.team.members.find((entry) => entry.userId === this.data.me.user.userId);
      if (member) member.displayName = displayName;
      return { ok: true, ...clone(this.data.me) };
    }

    async getWorkspace() {
      await smallDelay(100);
      return { item: clone(this.data.workspaceProfile) };
    }

    async updateWorkspace(payload) {
      await smallDelay(140);
      this.data.workspaceProfile = { ...this.data.workspaceProfile, ...payload };
      this.data.me.workspace = {
        ...this.data.me.workspace,
        ...this.data.workspaceProfile,
        name: this.data.workspaceProfile.displayName,
      };
      return { ok: true, item: clone(this.data.workspaceProfile) };
    }

    async getAutomation() {
      await smallDelay(80);
      if (!this.data.automationSettings) {
        this.data.automationSettings = {
          greetingEnabled: false,
          greetingMessage: "Hi {{name}}, thanks for reaching out. How can we help?",
          greetingIntervalHours: 24,
          greetingChannelIds: [],
          oooEnabled: false,
          oooMessage: "Hi {{name}}, we are currently away and will reply soon.",
          oooTimezone: "Asia/Kolkata",
          oooStartTime: "18:00",
          oooEndTime: "09:00",
          oooChannelIds: [],
        };
      }
      return { item: clone(this.data.automationSettings) };
    }

    async updateAutomation(payload) {
      await smallDelay(120);
      this.data.automationSettings = {
        ...(this.data.automationSettings || {}),
        ...payload,
        greetingChannelIds: normalizeAllowedChannelIds(payload?.greetingChannelIds),
        oooChannelIds: normalizeAllowedChannelIds(payload?.oooChannelIds),
      };
      return { ok: true, item: clone(this.data.automationSettings) };
    }

    async logout() {
      await smallDelay(80);
      return { ok: true };
    }

    async getTeam() {
      await smallDelay(140);
      return clone(this.data.team);
    }

    async getRoles() {
      await smallDelay(120);
      return { items: clone(this.data.roles), catalog: ROLE_PERMISSION_CATALOG };
    }

    async createRole(payload) {
      await smallDelay(140);
      const name = String(payload.name || "").trim();
      if (!name) throw new Error("Role name is required.");
      const roleKey = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "role";
      if (this.data.roles.some((role) => role.roleKey === roleKey)) throw new Error("A role with that name already exists.");
      const now = new Date().toISOString();
      const item = {
        roleId: `role-${Date.now().toString(36)}`,
        roleKey,
        name,
        description: String(payload.description || "").trim(),
        isSystem: false,
        isLocked: false,
        sortOrder: this.data.roles.length + 1,
        memberCount: 0,
        permissions: normalizeRolePermissions(payload.permissions, roleKey),
        createdAt: now,
        updatedAt: now,
      };
      this.data.roles.push(item);
      return { ok: true, item: clone(item) };
    }

    async updateRole(roleKey, payload) {
      await smallDelay(140);
      const item = this.data.roles.find((role) => role.roleKey === roleKey);
      if (!item) throw new Error("Role not found.");
      if (item.isLocked || item.roleKey === "owner") throw new Error("The owner role permissions cannot be changed.");
      const previousPermissions = JSON.stringify(normalizeRolePermissions(item.permissions, item.roleKey));
      if (payload.name !== undefined) item.name = String(payload.name || "").trim() || item.name;
      if (payload.description !== undefined) item.description = String(payload.description || "").trim();
      if (payload.permissions !== undefined) item.permissions = normalizeRolePermissions(payload.permissions, item.roleKey);
      item.updatedAt = new Date().toISOString();
      const permissionsChanged = previousPermissions !== JSON.stringify(item.permissions);
      const membershipIds = permissionsChanged
        ? this.data.team.members
          .filter((member) => member.role === roleKey && member.status !== "disabled")
          .map((member) => member.membershipId)
          .filter(Boolean)
        : [];
      return {
        ok: true,
        permissionsChanged,
        signedOutCount: membershipIds.length,
        membershipIds,
        item: clone(item),
      };
    }

    async deleteRole(roleKey) {
      await smallDelay(100);
      const index = this.data.roles.findIndex((role) => role.roleKey === roleKey);
      if (index < 0) throw new Error("Role not found.");
      const item = this.data.roles[index];
      if (item.isSystem) throw new Error("System roles cannot be deleted.");
      if (this.data.team.members.some((member) => member.role === roleKey)) {
        throw new Error("Reassign members before deleting this role.");
      }
      this.data.roles.splice(index, 1);
      return { ok: true, roleKey };
    }

    async getApiKeys() {
      await smallDelay(100);
      return { items: clone(this.data.apiKeys) };
    }

    async createApiKey(payload) {
      await smallDelay(120);
      const suffix = Date.now().toString(36);
      const item = {
        apiKeyId: `key-${suffix}`,
        name: payload.name,
        keyPrefix: `hxc_live_${suffix.slice(-8)}…`,
        scopes: ["whatsapp:template:send", "messages:read", "contacts:write"],
        status: "active",
        createdAt: new Date().toISOString(),
        lastUsedAt: "",
        expiresAt: payload.expiresAt || "",
      };
      this.data.apiKeys.unshift(item);
      return { ok: true, item: clone(item), apiKey: `hxc_live_${suffix}.demo-secret-${crypto.randomUUID().replaceAll("-", "")}` };
    }

    async deleteApiKey(apiKeyId) {
      await smallDelay(100);
      const index = this.data.apiKeys.findIndex((entry) => entry.apiKeyId === apiKeyId);
      if (index < 0) throw new Error("API key not found.");
      const [item] = this.data.apiKeys.splice(index, 1);
      return { ok: true, deleted: true, item: clone(item) };
    }

    async inviteMember(payload) {
      const suffix = Date.now().toString(36);
      const invitation = {
        invitationId: `invite-${suffix}`,
        email: payload.email,
        role: payload.role,
        status: "pending",
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 86400_000).toISOString(),
        allowedChannelIds: ["agent"].includes(payload.role) || (payload.role !== "admin" && payload.role !== "owner")
          ? asItems(payload.allowedChannelIds).map(String)
          : [],
      };
      this.data.team.invitations.unshift(invitation);
      return { ok: true, invitation: clone(invitation), inviteUrl: `${location.origin}${location.pathname}?invite=${suffix}` };
    }

    async updateMember(membershipId, patch) {
      const item = this.data.team.members.find((member) => member.membershipId === membershipId);
      if (!item) throw new Error("Member not found");
      Object.assign(item, patch);
      return { ok: true, item: clone(item) };
    }

    async deleteMember(membershipId) {
      await smallDelay(100);
      const index = this.data.team.members.findIndex((member) => member.membershipId === membershipId);
      if (index < 0) throw new Error("Member not found");
      const member = this.data.team.members[index];
      if (member.membershipId === this.data.me.membership.membershipId) throw new Error("You cannot delete your own workspace membership.");
      const ownerCount = this.data.team.members.filter((item) => item.role === "owner" && item.status === "active").length;
      if (member.role === "owner" && ownerCount <= 1) throw new Error("The workspace must keep at least one active owner.");
      this.data.team.members.splice(index, 1);
      return { ok: true, deleted: true, item: clone(member) };
    }

    async cancelInvitation(invitationId) {
      const item = this.data.team.invitations.find((invitation) => invitation.invitationId === invitationId);
      if (!item) throw new Error("Invitation not found");
      item.status = "cancelled";
      return { ok: true, item: clone(item) };
    }

    async getMessages(conversationId, { before = "", limit = 100 } = {}) {
      await smallDelay(100);
      let items = clone(this.data.messages[conversationId] || [])
        .sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0));
      if (before) items = items.filter((item) => String(item.timestamp || "") < String(before));
      if (before) items = items.slice(Math.max(0, items.length - limit));
      else items = items.slice(Math.max(0, items.length - limit));
      return { items };
    }

    async searchMessages({ q = "", limit = 50, conversationId = "", textOnly = false } = {}) {
      await smallDelay(60);
      const needle = String(q || "").trim().toLocaleLowerCase();
      if (!needle) return { items: [] };
      const items = [];
      Object.entries(this.data.messages || {}).forEach(([id, messages]) => {
        if (conversationId && id !== conversationId) return;
        const conversation = (this.data.conversations || []).find((item) => item.conversationId === id);
        const contact = (this.data.contacts || []).find((item) => item.contactId === conversation?.contactId);
        (messages || []).forEach((message) => {
          const textHit = String(message.text || "").toLocaleLowerCase().includes(needle)
            || String(message.attachment?.caption || "").toLocaleLowerCase().includes(needle);
          const metaHit = !textOnly && (
            String(conversation?.subject || "").toLocaleLowerCase().includes(needle)
            || String(contact?.displayName || "").toLocaleLowerCase().includes(needle)
            || String(contact?.company || "").toLocaleLowerCase().includes(needle)
          );
          if (!textHit && !metaHit) return;
          if (textOnly && !textHit) return;
          items.push({
            messageId: message.messageId,
            conversationId: id,
            contactId: conversation?.contactId || "",
            text: message.text || "",
            messageType: message.messageType || "text",
            direction: message.direction || "",
            timestamp: message.timestamp || "",
            contactName: contact?.displayName || conversation?.subject || "",
          });
        });
      });
      items.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
      return { items: items.slice(0, Math.max(1, Number(limit) || 50)) };
    }

    async addNote(conversationId, text) {
      await smallDelay(80);
      const noteText = String(text || "").trim();
      if (!noteText) throw new Error("Note text is required.");
      const senderName = String(this.data.me?.displayName || this.data.me?.email || "You").trim() || "You";
      const senderLogin = String(this.data.me?.email || "").trim();
      const item = {
        messageId: `demo-note-${Date.now()}`,
        direction: "internal",
        messageType: "note",
        text: noteText,
        timestamp: new Date().toISOString(),
        status: "recorded",
        senderName,
        senderLogin,
        event: { type: "note", actor: senderLogin, actorName: senderName },
      };
      this.data.messages[conversationId] ||= [];
      this.data.messages[conversationId].push(item);
      return { ok: true, message: clone(item) };
    }

    async sendMessage(conversationId, text, replyToMessageId = "", route = {}) {
      const replyTarget = (this.data.messages[conversationId] || []).find((message) => message.messageId === replyToMessageId);
      const senderName = String(this.data.me?.displayName || this.data.me?.email || "You").trim() || "You";
      const item = {
        messageId: `demo-${Date.now()}`,
        channelMessageId: `demo-channel-${Date.now()}`,
        direction: "outbound",
        messageType: "text",
        text,
        timestamp: new Date().toISOString(),
        status: "sent",
        senderName,
        channelId: String(route.channelId || ""),
        identityId: String(route.identityId || ""),
        connectorType: String(route.connectorType || ""),
        channelName: String(route.channelName || ""),
        channelProfileId: String(route.channelProfileId || ""),
        reply: replyTarget ? {
          messageId: replyTarget.messageId,
          channelMessageId: replyTarget.channelMessageId || "",
          direction: replyTarget.direction,
          text: replyTarget.text || "",
          messageType: replyTarget.messageType || "text",
          ...(replyTarget.attachment ? { attachment: { type: replyTarget.attachment.type, filename: replyTarget.attachment.filename || "" } } : {}),
        } : null,
      };
      this.data.messages[conversationId] ||= [];
      this.data.messages[conversationId].push(item);
      const conversation = this.data.conversations.find((entry) => entry.conversationId === conversationId);
      let assignment = null;
      if (conversation) {
        conversation.lastMessage = text;
        conversation.lastMessageType = item.messageType;
        conversation.lastMessageAt = item.timestamp;
        if (!String(conversation.assignedTo || "").trim()) {
          const assigneeEmail = String(this.data.me?.email || "").trim();
          const assigneeName = String(this.data.me?.displayName || assigneeEmail || "You").trim() || "You";
          if (assigneeEmail) {
            conversation.assignedTo = assigneeEmail;
            const eventMessage = {
              messageId: `demo-assign-${Date.now()}`,
              direction: "internal",
              messageType: "event",
              text: `Chat assigned to ${assigneeName}.`,
              timestamp: item.timestamp,
              status: "recorded",
              senderName: assigneeName,
              senderLogin: assigneeEmail,
              event: {
                type: "assigned",
                assignedTo: assigneeEmail,
                assignedToName: assigneeName,
                assignedBy: assigneeEmail,
                assignedByName: assigneeName,
              },
            };
            this.data.messages[conversationId].push(eventMessage);
            assignment = { conversation: clone(conversation), eventMessage: clone(eventMessage) };
          }
        }
      }
      await smallDelay(160);
      return { ok: true, item: clone(item), ...(assignment ? { assignment } : {}) };
    }

    async sendTemplate(conversationId, payload, route = {}) {
      const templateName = payload?.name || "template";
      const response = await this.sendMessage(conversationId, payload.previewText || `[Template: ${templateName}]`, "", route);
      response.item.messageType = "template";
      const stored = (this.data.messages[conversationId] || []).find((message) => message.messageId === response.item.messageId);
      if (stored) stored.messageType = "template";
      const conversation = this.data.conversations.find((entry) => entry.conversationId === conversationId);
      if (conversation) conversation.lastMessageType = "template";
      return response;
    }

    async uploadTemplateMedia(_conversationId, formData) {
      const file = formData.get("file");
      await smallDelay(120);
      return { ok: true, mediaId: `demo-media-${Date.now()}`, filename: file?.name || "media" };
    }

    async getTemplates() {
      await smallDelay(140);
      return { items: clone([
        { templateId: "demo-order", name: "order_confirmation", language: { code: "en_US" }, status: "APPROVED", category: "UTILITY", components: [
          { type: "HEADER", format: "IMAGE" },
          { type: "BODY", text: "Hi {{customer_name}}, your order {{2}} is confirmed." },
          { type: "BUTTONS", buttons: [{ type: "URL", text: "View order", url: "https://example.com/orders/{{1}}" }] },
        ] },
        { templateId: "demo-welcome", name: "welcome_message", language: { code: "en_US" }, status: "APPROVED", category: "MARKETING", components: [
          { type: "BODY", text: "Welcome *{{1}}*. We are happy to help." },
          { type: "BUTTONS", buttons: [{ type: "QUICK_REPLY", text: "Continue" }] },
        ] },
      ]) };
    }

    async uploadWhatsAppTemplateSampleMedia(formData) {
      await smallDelay(120);
      const file = formData.get("file");
      const format = String(formData.get("format") || "IMAGE").toUpperCase();
      if (!file) throw Object.assign(new Error("A sample media file is required."), { status: 400 });
      return {
        ok: true,
        channelId: String(formData.get("channelId") || "wa-sales"),
        format,
        headerHandle: `demo-handle-${format.toLowerCase()}-${Date.now()}`,
        filename: file.name || "sample",
        mimeType: file.type || "application/octet-stream",
        size: Number(file.size || 0),
      };
    }

    async createWhatsAppTemplate(payload) {
      await smallDelay(160);
      const name = String(payload?.name || "").trim().toLowerCase();
      const language = String(payload?.language || "en_US").trim();
      const channelId = String(payload?.channelId || "wa-sales");
      const channel = (this.data.channels || []).find((item) => item.channelId === channelId)
        || { channelId, name: "Sales WhatsApp", setup: { verifiedName: "Helixcer Sales" } };
      if (!/^[a-z0-9_]+$/.test(name)) throw Object.assign(new Error("Template name may only use lowercase letters, numbers, and underscores."), { status: 400 });
      if (!payload?.body?.text) throw Object.assign(new Error("Body text is required."), { status: 400 });
      const mediaFormats = new Set(["IMAGE", "VIDEO", "DOCUMENT"]);
      const headerFormat = String(payload.header?.format || "NONE").toUpperCase();
      if (mediaFormats.has(headerFormat) && !payload.header?.headerHandle) {
        throw Object.assign(new Error("Upload a sample media file for the media header."), { status: 400 });
      }
      return {
        ok: true,
        channelId,
        item: {
          templateId: `demo-${name}-${language}`,
          id: `demo-${name}-${language}`,
          name,
          language: { code: language },
          status: "PENDING",
          category: String(payload.category || "UTILITY").toUpperCase(),
          components: [
            headerFormat === "TEXT" ? { type: "HEADER", format: "TEXT", text: payload.header.text }
              : mediaFormats.has(headerFormat) ? { type: "HEADER", format: headerFormat } : null,
            { type: "BODY", text: payload.body.text },
            payload.footer?.text ? { type: "FOOTER", text: payload.footer.text } : null,
            Array.isArray(payload.buttons) && payload.buttons.length
              ? { type: "BUTTONS", buttons: payload.buttons.map((button) => ({
                type: button.type,
                text: button.text,
                url: button.url,
                phoneNumber: button.phoneNumber || button.phone_number,
              })) }
              : null,
          ].filter(Boolean),
          variables: [],
          channelId,
          channelName: channel.name,
          channelEnabled: true,
          providerDisplayName: channel.setup?.verifiedName || channel.name,
        },
      };
    }

    async updateWhatsAppTemplate(payload) {
      await smallDelay(160);
      const templateId = String(payload?.templateId || "").trim();
      const name = String(payload?.name || "").trim().toLowerCase();
      const language = String(payload?.language || "en_US").trim();
      const channelId = String(payload?.channelId || "wa-sales");
      if (!templateId) throw Object.assign(new Error("Template ID is required."), { status: 400 });
      if (!payload?.body?.text) throw Object.assign(new Error("Body text is required."), { status: 400 });
      const channel = (this.data.channels || []).find((item) => item.channelId === channelId)
        || { channelId, name: "Sales WhatsApp", setup: { verifiedName: "Helixcer Sales" } };
      const headerFormat = String(payload.header?.format || "NONE").toUpperCase();
      const mediaFormats = new Set(["IMAGE", "VIDEO", "DOCUMENT"]);
      return {
        ok: true,
        channelId,
        item: {
          templateId,
          id: templateId,
          name,
          language: { code: language },
          status: "PENDING",
          category: String(payload.category || "UTILITY").toUpperCase(),
          components: [
            headerFormat === "TEXT" ? { type: "HEADER", format: "TEXT", text: payload.header.text }
              : mediaFormats.has(headerFormat) ? { type: "HEADER", format: headerFormat } : null,
            { type: "BODY", text: payload.body.text },
            payload.footer?.text ? { type: "FOOTER", text: payload.footer.text } : null,
            Array.isArray(payload.buttons) && payload.buttons.length
              ? { type: "BUTTONS", buttons: payload.buttons.map((button) => ({
                type: button.type,
                text: button.text,
                url: button.url,
                phoneNumber: button.phoneNumber || button.phone_number,
              })) }
              : null,
          ].filter(Boolean),
          variables: [],
          channelId,
          channelName: channel.name,
          channelEnabled: true,
          providerDisplayName: channel.setup?.verifiedName || channel.name,
        },
      };
    }

    async deleteWhatsAppTemplate(payload) {
      await smallDelay(120);
      const templateId = String(payload?.templateId || "").trim();
      const name = String(payload?.name || "").trim().toLowerCase();
      const channelId = String(payload?.channelId || "").trim();
      if (!templateId || !name || !channelId) {
        throw Object.assign(new Error("Template channel, name, and ID are required."), { status: 400 });
      }
      return { ok: true, channelId, templateId, name, language: String(payload?.language || "") };
    }

    async getWhatsAppTemplateMappings() {
      await smallDelay(80);
      return {
        items: clone(this.data.whatsappTemplateMappings || []),
        sources: [
          { value: "contact.displayName", label: "Contact name" },
          { value: "contact.company", label: "Company" },
          { value: "contact.tags", label: "Tags" },
          { value: "contact.profileId", label: "Messaging ID" },
          { value: "contact.email", label: "Email" },
          { value: "contact.phone", label: "Phone" },
          { value: "channel.name", label: "Channel name" },
          { value: "workspace.name", label: "Workspace name" },
          { value: "agent.displayName", label: "Agent name" },
          { value: "constant", label: "Constant value" },
        ],
      };
    }

    async saveWhatsAppTemplateMappings(payload) {
      await smallDelay(100);
      const channelId = String(payload?.channelId || "").trim();
      const templateName = String(payload?.templateName || "").trim().toLowerCase();
      const templateLanguage = String(payload?.templateLanguage || "").trim();
      const mappings = Array.isArray(payload?.mappings) ? payload.mappings : [];
      if (!channelId || !templateName || !templateLanguage) {
        throw Object.assign(new Error("Channel, template name, and language are required."), { status: 400 });
      }
      if (!this.data.whatsappTemplateMappings) this.data.whatsappTemplateMappings = [];
      const keyMatch = (item) => item.channelId === channelId
        && item.templateName === templateName
        && item.templateLanguage === templateLanguage;
      this.data.whatsappTemplateMappings = this.data.whatsappTemplateMappings.filter((item) => !keyMatch(item));
      const item = {
        channelId,
        templateName,
        templateLanguage,
        mappings: clone(mappings),
        updatedAt: new Date().toISOString(),
        updatedBy: this.data.me?.email || "demo",
      };
      this.data.whatsappTemplateMappings.push(item);
      return { item, sources: (await this.getWhatsAppTemplateMappings()).sources };
    }

    async getWhatsAppPaymentSettings(channelId) {
      await smallDelay(80);
      const channel = (this.data.channels || []).find((item) => item.channelId === channelId);
      if (!channel || channel.connectorType !== "whatsapp_cloud") throw Object.assign(new Error("WhatsApp channel not found."), { status: 404 });
      return {
        channelId,
        item: clone(channel.config?.paymentSettings || {
          channelId,
          defaultConfigurationName: "",
          currency: "INR",
          messageTemplate: "Please pay {{payment.total}} for {{payment.item_name}}.",
          defaultProductId: "",
          products: [],
        }),
      };
    }

    async updateWhatsAppPaymentSettings(payload) {
      await smallDelay(120);
      const channelId = String(payload?.channelId || "").trim();
      const channel = (this.data.channels || []).find((item) => item.channelId === channelId);
      if (!channel || channel.connectorType !== "whatsapp_cloud") throw Object.assign(new Error("WhatsApp channel not found."), { status: 404 });
      channel.config ||= {};
      channel.config.paymentSettings = clone({
        channelId,
        defaultConfigurationName: String(payload?.defaultConfigurationName || "").trim(),
        currency: String(payload?.currency || "INR").trim().toUpperCase() || "INR",
        messageTemplate: String(payload?.messageTemplate || "").trim() || "Please pay {{payment.total}} for {{payment.item_name}}.",
        defaultProductId: String(payload?.defaultProductId || "").trim(),
        products: asItems(payload?.products).map((item, index) => ({
          id: String(item?.id || `product_${index + 1}`),
          label: String(item?.label || "").trim(),
          amount: String(item?.amount || "0.00").trim(),
          quantity: Number(item?.quantity) || 1,
          tax: String(item?.tax || "0.00").trim(),
        })),
      });
      return { ok: true, channelId, item: clone(channel.config.paymentSettings) };
    }

    async listWhatsAppPaymentConfigurations(channelId) {
      await smallDelay(80);
      const channel = (this.data.channels || []).find((item) => item.channelId === channelId);
      if (!channel || channel.connectorType !== "whatsapp_cloud") throw Object.assign(new Error("WhatsApp channel not found."), { status: 404 });
      return {
        channelId,
        items: [
          { configurationName: "Federal_3250_UPI", providerType: "upi_vpa", providerName: "upi_vpa", status: "Active", merchantVpa: "helixcer1@fbl" },
          { configurationName: "Razorpay", providerType: "razorpay", providerName: "razorpay", status: "Needs_Testing", merchantVpa: "" },
        ].filter((item) => item.status === "Active"),
        allCount: 2,
        activeCount: 1,
      };
    }

    async getWhatsAppTemplates() {
      await smallDelay(180);
      const items = [
        { channelId: "wa-sales", channelName: "Sales WhatsApp", providerDisplayName: "Helixcer Sales", templateId: "demo-order", name: "order_confirmation", language: { code: "en_US" }, status: "APPROVED", category: "UTILITY", components: [
          { type: "HEADER", format: "IMAGE" },
          { type: "BODY", text: "Hi {{customer_name}}, your order {{2}} is confirmed and will be prepared shortly." },
          { type: "FOOTER", text: "Thank you for shopping with Helixcer." },
          { type: "BUTTONS", buttons: [{ type: "URL", text: "View order", url: "https://example.com/orders/{{1}}" }] },
        ] },
        { channelId: "wa-sales", channelName: "Sales WhatsApp", providerDisplayName: "Helixcer Sales", templateId: "demo-welcome", name: "welcome_message", language: { code: "en_US" }, status: "APPROVED", category: "MARKETING", components: [
          { type: "BODY", text: "Welcome {{1}}. Explore our latest collection and let us know if you need any help." },
          { type: "BUTTONS", buttons: [{ type: "QUICK_REPLY", text: "Show products" }, { type: "QUICK_REPLY", text: "Talk to support" }] },
        ] },
        { channelId: "wa-sales", channelName: "Sales WhatsApp", providerDisplayName: "Helixcer Sales", templateId: "demo-login", name: "login_code", language: { code: "en" }, status: "APPROVED", category: "AUTHENTICATION", components: [
          { type: "BODY", text: "{{1}} is your verification code. For your security, do not share this code." },
          { type: "FOOTER", text: "This code expires in 10 minutes." },
          { type: "BUTTONS", buttons: [{ type: "OTP", text: "Copy code" }] },
        ] },
        { channelId: "wa-service", channelName: "Service WhatsApp", providerDisplayName: "Helixcer Service", templateId: "demo-delivery", name: "delivery_update", language: { code: "en_GB" }, status: "PENDING", category: "UTILITY", components: [
          { type: "HEADER", format: "TEXT", text: "Delivery update" },
          { type: "BODY", text: "Hello {{1}}, shipment {{2}} is now {{3}}. Track it using the button below." },
          { type: "BUTTONS", buttons: [{ type: "URL", text: "Track shipment", url: "https://example.com/track/{{1}}" }] },
        ] },
        { channelId: "wa-service", channelName: "Service WhatsApp", providerDisplayName: "Helixcer Service", templateId: "demo-feedback", name: "service_feedback", language: { code: "ml" }, status: "PAUSED", category: "MARKETING", components: [
          { type: "BODY", text: "Thank you for contacting us. Please rate your support experience." },
          { type: "BUTTONS", buttons: [{ type: "QUICK_REPLY", text: "Excellent" }, { type: "QUICK_REPLY", text: "Needs improvement" }] },
        ] },
      ];
      return {
        items: clone(items), errors: [], truncatedChannels: [],
        filterOptions: {
          channels: [{ value: "wa-sales", label: "Sales WhatsApp" }, { value: "wa-service", label: "Service WhatsApp" }],
          categories: ["AUTHENTICATION", "MARKETING", "UTILITY"], statuses: ["APPROVED", "PAUSED", "PENDING"], languages: ["en", "en_GB", "en_US", "ml"],
        },
      };
    }

    async importChat(payload, { signal } = {}) {
      if (signal?.aborted) {
        const error = new Error("The operation was aborted.");
        error.name = "AbortError";
        throw error;
      }
      await smallDelay(120);
      if (signal?.aborted) {
        const error = new Error("The operation was aborted.");
        error.name = "AbortError";
        throw error;
      }
      const conversations = Array.isArray(payload?.conversations) ? payload.conversations : [];
      return {
        ok: true,
        source: payload?.source || "interakt",
        channelId: payload?.channelId || "",
        contactsCreated: conversations.length,
        contactsReused: 0,
        conversationsCreated: conversations.length,
        conversationsReused: 0,
        messagesImported: conversations.reduce((total, item) => total + (item.messages?.length || 0), 0),
        messagesUpdated: 0,
        messagesSkipped: 0,
        failed: [],
      };
    }

    async listCampaigns() {
      await smallDelay(80);
      return { items: clone(this.data.campaigns || []) };
    }

    async getCampaign(campaignId) {
      await smallDelay(80);
      const item = (this.data.campaigns || []).find((campaign) => campaign.campaignId === campaignId);
      if (!item) throw Object.assign(new Error("Campaign not found."), { status: 404 });
      const recipients = (this.data.campaignRecipients || {})[campaignId] || [];
      return { item: clone(item), recipients: clone(recipients) };
    }

    async createCampaign(payload) {
      await smallDelay(120);
      const channel = this.data.channels.find((entry) => entry.channelId === payload.channelId) || {};
      const recipients = Array.isArray(payload.recipients) ? payload.recipients : [];
      const campaignId = `campaign-${Date.now().toString(36)}`;
      const now = new Date().toISOString();
      const scheduledAt = String(payload.scheduledAt || "").trim();
      const item = {
        campaignId,
        name: payload.name || "Campaign",
        channelId: payload.channelId || "",
        channelName: channel.name || "",
        connectorType: channel.connectorType || "",
        audienceSource: payload.audienceSource || "contacts",
        messageType: payload.messageType || "text",
        templateName: payload.template?.name || "",
        templateLanguage: payload.template?.language?.code || "",
        messageBody: payload.text || "",
        status: scheduledAt ? "scheduled" : "completed",
        scheduledAt,
        totalCount: recipients.length,
        pendingCount: scheduledAt ? recipients.length : 0,
        sentCount: scheduledAt ? 0 : recipients.length,
        deliveredCount: scheduledAt ? 0 : recipients.length,
        readCount: 0,
        failedCount: 0,
        createdBy: "Demo",
        createdAt: now,
        updatedAt: now,
        completedAt: scheduledAt ? "" : now,
      };
      this.data.campaigns = [item, ...(this.data.campaigns || [])];
      this.data.campaignRecipients = this.data.campaignRecipients || {};
      this.data.campaignRecipients[campaignId] = recipients.map((recipient, index) => ({
        recipientId: `recipient-${campaignId}-${index + 1}`,
        campaignId,
        contactId: recipient.contactId || "",
        conversationId: "",
        messageId: "",
        displayName: recipient.displayName || recipient.row?.Name || recipient.contactId || `Recipient ${index + 1}`,
        profileId: recipient.profileId || "",
        status: "delivered",
        error: "",
        createdAt: now,
        updatedAt: now,
      }));
      this.emit({ type: "campaign.updated", campaignId, campaign: clone(item) });
      return { ok: true, campaignId, item: clone(item) };
    }

    async uploadCampaignTemplateMedia(formData) {
      await smallDelay(80);
      const file = formData.get("file");
      return {
        ok: true,
        mediaId: `demo-media-${Date.now().toString(36)}`,
        filename: file?.name || "media",
        mimeType: file?.type || "",
        size: Number(file?.size || 0),
        type: String(formData.get("type") || "image"),
      };
    }

    async sendAttachment(conversationId, formData) {
      const file = formData.get("file");
      const caption = String(formData.get("caption") || "").trim();
      const replyToMessageId = String(formData.get("replyToMessageId") || "");
      const conversation = this.data.conversations.find((entry) => entry.conversationId === conversationId) || {};
      const route = {
        channelId: String(formData.get("channelId") || conversation.channelId || ""),
        identityId: String(formData.get("identityId") || conversation.contactIdentityId || ""),
        connectorType: conversation.connectorType || "",
        channelName: conversation.channelName || "",
        channelProfileId: conversation.channelProfileId || "",
      };
      const result = await this.sendMessage(conversationId, caption || `[Attachment: ${file?.name || "file"}]`, replyToMessageId, route);
      result.item.messageType = file?.type?.startsWith("image/") ? "image"
        : file?.type?.startsWith("video/") ? "video" : file?.type?.startsWith("audio/") ? "audio" : "document";
      result.item.attachment = {
        type: result.item.messageType, filename: file?.name || "file", mimeType: file?.type || "",
        size: Number(file?.size || 0), caption, available: false, url: ""
      };
      const stored = (this.data.messages[conversationId] || []).find((message) => message.messageId === result.item.messageId);
      if (stored) Object.assign(stored, { messageType: result.item.messageType, attachment: result.item.attachment });
      if (conversation) conversation.lastMessageType = result.item.messageType;
      return result;
    }

    async updateConversation(conversationId, patch) {
      const item = this.data.conversations.find((entry) => entry.conversationId === conversationId);
      if (!item) throw new Error("Conversation not found");
      const previousStatus = item.status;
      if (patch.status) item.status = patch.status;
      if (Object.prototype.hasOwnProperty.call(patch, "assignedTo")) item.assignedTo = patch.assignedTo || "Unassigned";
      if (patch.markRead) item.unreadCount = 0;
      if (patch.status && patch.status !== previousStatus && ["open", "closed"].includes(patch.status)) {
        const actorName = String(this.data.me?.displayName || this.data.me?.email || "You").trim() || "You";
        const eventMessage = {
          messageId: `demo-status-${Date.now()}`,
          direction: "internal",
          messageType: "event",
          text: patch.status === "closed" ? `Chat closed by ${actorName}.` : `Chat opened by ${actorName}.`,
          timestamp: new Date().toISOString(),
          status: "recorded",
          senderName: actorName,
          event: {
            type: patch.status === "closed" ? "closed" : "opened",
            actor: String(this.data.me?.email || ""),
            actorName,
          },
        };
        this.data.messages[conversationId] ||= [];
        this.data.messages[conversationId].push(eventMessage);
        this.emit({
          type: "message.created",
          conversationId,
          messageId: eventMessage.messageId,
          message: clone(eventMessage),
        });
      }
      this.emit({ type: "conversation.updated", conversation: clone(item), item: clone(item) });
      return { ok: true, item: clone(item) };
    }

    async deleteConversation(conversationId) {
      await smallDelay(100);
      const index = this.data.conversations.findIndex((entry) => entry.conversationId === conversationId);
      if (index < 0) throw new Error("Conversation not found");
      const [item] = this.data.conversations.splice(index, 1);
      delete this.data.messages[conversationId];
      return { ok: true, deleted: true, item: clone(item) };
    }

    async createContact(payload) {
      const suffix = Date.now().toString(36);
      const flatIdentities = Object.entries(payload.platformIds || {}).filter(([, profileId]) => String(profileId || "").trim())
        .map(([platform, profileId], index) => ({
          identityId: `identity-${suffix}-${index + 1}`,
          platform,
          profileId: String(profileId).trim(),
          channelProfileId: String(profileId).trim(),
          phoneNumber: platform === "whatsapp" ? String(profileId).trim() : "",
          email: platform === "email" ? String(profileId).trim() : "",
          isPrimary: index === 0,
          bindings: [],
        }));
      const identities = Array.isArray(payload.identities) ? clone(payload.identities).map((identity, index) => ({
        ...identity,
        identityId: String(identity.identityId || `identity-${suffix}-${index + 1}`),
      })) : flatIdentities.length ? flatIdentities : payload.channelId || payload.channelProfileId ? [{
        identityId: `identity-${suffix}-1`,
        platform: connectorPlatform(channelFor(payload.channelId).connectorType),
        profileId: payload.channelProfileId || "",
        channelProfileId: payload.channelProfileId || "",
        channelId: payload.channelId || "",
        bindings: payload.channelId ? [{ channelId: payload.channelId }] : [],
        isPrimary: true,
      }] : [];
      const contact = {
        contactId: `ct-${suffix}`,
        displayName: payload.displayName,
        company: payload.company || "",
        tags: Array.isArray(payload.tags) && payload.tags.length ? payload.tags : ["New"],
        platformIds: clone(payload.platformIds || {}),
        identities,
      };
      this.data.contacts.unshift(contact);
      this.emit({ type: "contact.updated", contactId: contact.contactId, item: clone(contact) });
      return { ok: true, contactId: contact.contactId, item: clone(contact) };
    }

    async getContact(contactId) {
      await smallDelay(90);
      const item = this.data.contacts.find((contact) => contact.contactId === contactId);
      if (!item) throw new Error("Contact not found.");
      return { item: clone(item) };
    }

    async updateContact(contactId, patch) {
      await smallDelay(110);
      const item = this.data.contacts.find((contact) => contact.contactId === contactId);
      if (!item) throw new Error("Contact not found.");
      ["displayName", "company"].forEach((key) => {
        if (Object.prototype.hasOwnProperty.call(patch, key)) item[key] = patch[key];
      });
      if (Array.isArray(patch.tags)) item.tags = clone(patch.tags);
      if (patch.platformIds && typeof patch.platformIds === "object") {
        item.platformIds = clone(patch.platformIds);
        const existingByPlatform = new Map(normalizeContact(item).identities.map((identity) => [identity.platform, identity]));
        item.identities = Object.entries(patch.platformIds).filter(([, profileId]) => String(profileId || "").trim())
          .map(([platform, profileId], index) => {
            const existing = existingByPlatform.get(platform) || {};
            const value = String(profileId).trim();
            return {
              ...clone(existing),
              identityId: String(existing.identityId || `identity-${Date.now().toString(36)}-${index + 1}`),
              platform,
              profileId: value,
              channelProfileId: value,
              phoneNumber: platform === "whatsapp" ? value : "",
              email: platform === "email" ? value : "",
              isPrimary: existing.isPrimary === true || (!existingByPlatform.size && index === 0),
            };
          });
        if (item.identities.length && !item.identities.some((identity) => identity.isPrimary)) item.identities[0].isPrimary = true;
      }
      if (Array.isArray(patch.identities)) {
        item.identities = patch.identities.map((identity, index) => ({
          ...clone(identity),
          identityId: String(identity.identityId || `identity-${Date.now().toString(36)}-${index + 1}`),
        }));
      }
      this.data.conversations.filter((conversation) => conversation.contactId === contactId).forEach((conversation) => {
        conversation.subject = item.displayName;
      });
      return { ok: true, item: clone(item) };
    }

    async createContactIdentity(contactId, payload) {
      await smallDelay(90);
      const item = this.data.contacts.find((contact) => contact.contactId === contactId);
      if (!item) throw new Error("Contact not found.");
      if (!Array.isArray(item.identities)) item.identities = normalizeContact(item).identities.map(identityRequestPayload);
      const identity = { ...clone(payload), identityId: `identity-${Date.now().toString(36)}` };
      item.identities.push(identity);
      return { ok: true, item: clone(identity), contact: clone(item) };
    }

    async updateContactIdentity(contactId, identityId, payload) {
      await smallDelay(90);
      const item = this.data.contacts.find((contact) => contact.contactId === contactId);
      if (!item) throw new Error("Contact not found.");
      if (!Array.isArray(item.identities)) item.identities = normalizeContact(item).identities.map(identityRequestPayload);
      const index = item.identities.findIndex((identity) => String(identity.identityId) === String(identityId));
      if (index < 0) throw new Error("Contact identity not found.");
      item.identities[index] = { ...item.identities[index], ...clone(payload), identityId };
      return { ok: true, item: clone(item.identities[index]), contact: clone(item) };
    }

    async deleteContactIdentity(contactId, identityId) {
      await smallDelay(90);
      const item = this.data.contacts.find((contact) => contact.contactId === contactId);
      if (!item) throw new Error("Contact not found.");
      if (!Array.isArray(item.identities)) item.identities = normalizeContact(item).identities.map(identityRequestPayload);
      const linked = this.data.conversations.some((conversation) => conversation.contactId === contactId &&
        String(conversation.contactIdentityId || conversation.identityId || "") === String(identityId));
      if (linked) throw new Error("This identity has conversation history and cannot be removed.");
      item.identities = item.identities.filter((identity) => String(identity.identityId) !== String(identityId));
      return { ok: true, deleted: true, contact: clone(item) };
    }

    async startContactConversation(contactId, identityId, payload = {}) {
      await smallDelay(100);
      const contact = this.data.contacts.find((item) => item.contactId === contactId &&
        normalizeContact(item).identities.some((identity) => identity.identityId === identityId));
      if (!contact) throw new Error("Contact identity not found.");
      const identity = normalizeContact(contact).identities.find((entry) => entry.identityId === identityId);
      const channelId = String(payload.channelId || identity.bindings[0]?.channelId || identity.channelId || "");
      if (!channelId) throw new Error("Choose a connected route first.");
      const binding = identity.bindings.find((entry) => entry.channelId === channelId) || null;
      const existing = this.data.conversations.find((conversation) => conversation.contactId === contact.contactId &&
        conversation.channelId === channelId &&
        (conversation.contactIdentityId === identityId || !conversation.contactIdentityId));
      if (existing) return { ok: true, conversationId: existing.conversationId, item: clone(existing) };
      const channel = this.data.channels.find((entry) => entry.channelId === channelId);
      if (!channel) throw new Error("The selected route is no longer available.");
      const suffix = Date.now().toString(36);
      const conversation = {
        conversationId: `cv-${suffix}`,
        contactId: contact.contactId,
        contactIdentityId: identityId,
        subject: contact.displayName,
        channelId,
        channelName: channel.name,
        connectorType: channel.connectorType,
        channelProfileId: binding?.scopedProfileId || identity.profileId,
        status: "open",
        assignedTo: "Unassigned",
        unreadCount: 0,
        lastMessage: "New conversation",
        lastMessageAt: new Date().toISOString(),
      };
      this.data.conversations.unshift(conversation);
      this.data.messages[conversation.conversationId] = [];
      this.emit({ type: "conversation.created", conversation: clone(conversation), item: clone(conversation) });
      return { ok: true, conversationId: conversation.conversationId, item: clone(conversation) };
    }

    async deleteContact(contactId) {
      await smallDelay(100);
      const index = this.data.contacts.findIndex((contact) => contact.contactId === contactId);
      if (index < 0) throw new Error("Contact not found.");
      const [item] = this.data.contacts.splice(index, 1);
      const conversationIds = this.data.conversations.filter((conversation) => conversation.contactId === contactId)
        .map((conversation) => conversation.conversationId);
      this.data.conversations = this.data.conversations.filter((conversation) => conversation.contactId !== contactId);
      conversationIds.forEach((conversationId) => { delete this.data.messages[conversationId]; });
      return { ok: true, deleted: true, item: clone(item) };
    }

    async mergeContacts({ contactIds = [], primaryContactId = "", displayName = "" } = {}) {
      await smallDelay(120);
      const ids = [...new Set(asItems(contactIds).map(String).filter(Boolean))];
      if (ids.length < 2) throw new Error("Select at least two contacts to merge.");
      const contacts = ids.map((contactId) => this.data.contacts.find((contact) => contact.contactId === contactId));
      if (contacts.some((contact) => !contact)) throw new Error("One or more contacts were not found.");
      const survivorId = primaryContactId && ids.includes(primaryContactId) ? primaryContactId : ids[0];
      const survivor = contacts.find((contact) => contact.contactId === survivorId);
      const losers = contacts.filter((contact) => contact.contactId !== survivorId);
      const mergedTags = [...new Set(contacts.flatMap((contact) => asItems(contact.tags).map(String)))].slice(0, 20);
      survivor.displayName = displayName || survivor.displayName;
      survivor.company = survivor.company || losers.map((contact) => contact.company).find(Boolean) || "";
      survivor.tags = mergedTags;
      survivor.platformIds = { ...(survivor.platformIds || {}) };
      survivor.identities = asItems(survivor.identities);
      for (const loser of losers) {
        for (const [platform, profileId] of Object.entries(loser.platformIds || {})) {
          if (!survivor.platformIds[platform] && profileId) survivor.platformIds[platform] = profileId;
        }
        for (const identity of asItems(loser.identities)) {
          if (!survivor.identities.some((item) => item.identityId === identity.identityId
            || (item.platform === identity.platform && item.profileId === identity.profileId))) {
            survivor.identities.push(clone(identity));
          }
        }
      }
      const removedConversationIds = [];
      const removedConversationIdsByContact = {};
      let conversationId = "";
      const survivorConversation = this.data.conversations.find((conversation) => conversation.contactId === survivorId);
      if (survivorConversation) conversationId = survivorConversation.conversationId;
      for (const loser of losers) {
        removedConversationIdsByContact[loser.contactId] = [];
        const loserConversations = this.data.conversations.filter((conversation) => conversation.contactId === loser.contactId);
        for (const conversation of loserConversations) {
          if (!conversationId) {
            conversation.contactId = survivorId;
            conversationId = conversation.conversationId;
            continue;
          }
          const messages = this.data.messages[conversation.conversationId] || [];
          this.data.messages[conversationId] = [...(this.data.messages[conversationId] || []), ...messages]
            .sort((left, right) => String(left.timestamp).localeCompare(String(right.timestamp)));
          delete this.data.messages[conversation.conversationId];
          removedConversationIds.push(conversation.conversationId);
          removedConversationIdsByContact[loser.contactId].push(conversation.conversationId);
          this.data.conversations = this.data.conversations.filter((item) => item.conversationId !== conversation.conversationId);
        }
        this.data.contacts = this.data.contacts.filter((contact) => contact.contactId !== loser.contactId);
      }
      if (conversationId) {
        const conversation = this.data.conversations.find((item) => item.conversationId === conversationId);
        if (conversation) {
          conversation.contactId = survivorId;
          conversation.subject = survivor.displayName;
          this.emit({ type: "conversation.updated", conversationId, conversation: clone(conversation) });
        }
      }
      this.emit({ type: "contact.updated", contactId: survivorId, item: clone(survivor) });
      return {
        ok: true,
        contactId: survivorId,
        mergedContactIds: losers.map((contact) => contact.contactId),
        conversationId,
        removedConversationIds,
        removedConversationIdsByContact,
        item: clone(survivor),
      };
    }

    async createChannel(payload) {
      await smallDelay(140);
      const channel = {
        channelId: `channel-${Date.now().toString(36)}`,
        name: payload.name,
        connectorType: payload.connectorType,
        enabled: payload.enabled !== false,
        config: clone(payload.config || {}),
        setup: { credentialsPresent: Object.values(payload.credentials || {}).some(Boolean) },
        health: Object.values(payload.credentials || {}).some(Boolean) ? "configured" : "setup_required",
      };
      this.data.channels.push(channel);
      if (payload.credentials?.verifyToken) this.verifyTokens.set(channel.channelId, payload.credentials.verifyToken);
      this.emit({ type: "channel.updated", channelId: channel.channelId });
      return { ok: true, channelId: channel.channelId, item: clone(channel) };
    }

    async updateChannel(channelId, payload) {
      await smallDelay(120);
      const channel = this.data.channels.find((entry) => entry.channelId === channelId);
      if (!channel) throw new Error("Channel not found.");
      if (payload.name) channel.name = payload.name;
      if (payload.connectorType) channel.connectorType = payload.connectorType;
      if (Object.prototype.hasOwnProperty.call(payload, "enabled")) channel.enabled = payload.enabled !== false;
      if (payload.config) channel.config = { ...(channel.config || {}), ...clone(payload.config) };
      if (Object.values(payload.credentials || {}).some(Boolean)) {
        channel.setup = { ...(channel.setup || {}), credentialsPresent: true, credentialsVerifiedAt: "", webhookVerifiedAt: "" };
        channel.health = channel.enabled ? "configured" : "disconnected";
      } else if (!channel.enabled) channel.health = "disconnected";
      else if (channel.health === "disconnected") channel.health = channel.setup?.credentialsPresent ? "configured" : "setup_required";
      if (payload.credentials?.verifyToken) this.verifyTokens.set(channelId, payload.credentials.verifyToken);
      this.emit({ type: "channel.updated", channelId });
      return { ok: true, channelId, item: clone(channel) };
    }

    async deleteChannel(channelId) {
      await smallDelay(100);
      const index = this.data.channels.findIndex((entry) => entry.channelId === channelId);
      if (index < 0) throw new Error("Channel not found.");
      const [item] = this.data.channels.splice(index, 1);
      const conversationIds = this.data.conversations.filter((conversation) => conversation.channelId === channelId)
        .map((conversation) => conversation.conversationId);
      this.data.contacts.forEach((contact) => {
        if (!Array.isArray(contact.identities)) return;
        contact.identities.forEach((identity) => {
          if (Array.isArray(identity.bindings)) identity.bindings = identity.bindings.filter((binding) => binding.channelId !== channelId);
          if (Array.isArray(identity.routes)) identity.routes = identity.routes.filter((route) => route.channelId !== channelId);
          if (identity.channelId === channelId) identity.channelId = "";
        });
      });
      this.data.conversations = this.data.conversations.filter((conversation) => conversation.channelId !== channelId);
      conversationIds.forEach((conversationId) => { delete this.data.messages[conversationId]; });
      this.verifyTokens.delete(channelId);
      this.emit({ type: "channel.deleted", channelId });
      return { ok: true, deleted: true, item: clone(item) };
    }

    async getVerifyToken(channelId) {
      await smallDelay(80);
      const verifyToken = this.verifyTokens.get(channelId);
      if (!verifyToken) throw new Error("No verify token is saved for this channel.");
      return { ok: true, channelId, verifyToken };
    }

    async verifyChannel(channelId) {
      await smallDelay(120);
      const channel = this.data.channels.find((entry) => entry.channelId === channelId);
      if (!channel) throw new Error("Channel not found.");
      channel.health = "connected";
      const style = channelStyles[channel.connectorType] || channelStyles.generic;
      channel.setup = { ...(channel.setup || {}), credentialsPresent: true, credentialsVerifiedAt: new Date().toISOString(), webhookVerifiedAt: new Date().toISOString(), verifiedName: channel.setup?.verifiedName || `${channel.name} ${style.label}` };
      this.emit({ type: "channel.updated", channelId });
      return { ok: true, channelId, health: "connected" };
    }

    connect(listener, onState) {
      this.listener = listener;
      onState("demo");
      return () => { this.listener = null; };
    }

    emit(event) {
      if (this.listener) this.listener(event);
    }
  }

  class ApiClient {
    constructor(base, recoveryToken = "") {
      this.base = (base || "").trim().replace(/\/+$/, "");
      this.recoveryToken = (recoveryToken || "").trim();
      this.isDemo = !this.base;
      this.demo = this.isDemo ? new DemoApi() : null;
      this.socket = null;
      this.reconnectTimer = null;
      this.lastSocketActivity = 0;
      this.openSocket = null;
      this.closedByClient = false;
    }

    async request(path, options = {}) {
      const { timeoutMs, ...fetchOptions } = options;
      const headers = new Headers(fetchOptions.headers || {});
      if (!headers.has("Accept")) headers.set("Accept", "application/json");
      const isFormData = typeof FormData !== "undefined" && fetchOptions.body instanceof FormData;
      if (fetchOptions.body && !isFormData && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
      if (this.recoveryToken) headers.set("Authorization", `Bearer ${this.recoveryToken}`);
      const signal = fetchOptions.signal
        || (Number.isFinite(timeoutMs) && timeoutMs > 0 && typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
          ? AbortSignal.timeout(timeoutMs)
          : undefined);
      let response;
      try {
        response = await fetch(`${this.base}${path}`, { ...fetchOptions, headers, credentials: "include", signal });
      } catch (error) {
        if (error?.name === "TimeoutError" || error?.name === "AbortError") {
          const timeout = new Error("The request timed out. Check your connection and try again.");
          timeout.status = 504;
          throw timeout;
        }
        throw error;
      }
      const contentType = response.headers.get("content-type") || "";
      const payload = contentType.includes("application/json") ? await response.json() : await response.text();
      if (!response.ok) {
        const message = typeof payload === "object" && payload
          ? payload.error?.message || payload.error || payload.message
          : String(payload || "");
        const error = new Error(message || `Request failed (${response.status})`);
        error.status = response.status;
        if (response.status === 401 && path !== "/api/me") window.dispatchEvent(new CustomEvent("helixcer:unauthorized"));
        throw error;
      }
      return payload;
    }

    loginUrl() {
      if (this.isDemo) return "#";
      const url = new URL("/auth/google/start", this.base);
      const returnTo = new URL(location.pathname || "/", location.origin);
      returnTo.hash = location.hash || "#inbox";
      url.searchParams.set("return_to", returnTo.toString());
      const invite = new URLSearchParams(location.search).get("invite");
      if (invite) url.searchParams.set("invite", invite);
      return url.toString();
    }

    googleReviewsConnectUrl({ name = "", channelId = "" } = {}) {
      if (this.isDemo) return "#";
      const url = new URL("/api/channels/oauth/google-reviews/start", this.base);
      const returnTo = new URL(location.pathname || "/", location.origin);
      returnTo.hash = "#channels";
      url.searchParams.set("return_to", returnTo.toString());
      if (name) url.searchParams.set("name", name);
      if (channelId) url.searchParams.set("channelId", channelId);
      return url.toString();
    }

    instagramLoginConnectUrl({ name = "", channelId = "" } = {}) {
      if (this.isDemo) return "#";
      const url = new URL("/api/channels/oauth/instagram/start", this.base);
      const returnTo = new URL(location.pathname || "/", location.origin);
      returnTo.hash = "#channels";
      url.searchParams.set("return_to", returnTo.toString());
      if (name) url.searchParams.set("name", name);
      if (channelId) url.searchParams.set("channelId", channelId);
      return url.toString();
    }

    getInstagramLoginConfig() {
      return this.isDemo
        ? Promise.resolve({ available: false, provider: "instagram" })
        : this.request("/api/channels/oauth/instagram/config");
    }

    messengerLoginConnectUrl({ name = "", channelId = "" } = {}) {
      if (this.isDemo) return "#";
      const url = new URL("/api/channels/oauth/messenger/start", this.base);
      const returnTo = new URL(location.pathname || "/", location.origin);
      returnTo.hash = "#channels";
      url.searchParams.set("return_to", returnTo.toString());
      if (name) url.searchParams.set("name", name);
      if (channelId) url.searchParams.set("channelId", channelId);
      return url.toString();
    }

    getMessengerLoginConfig() {
      return this.isDemo
        ? Promise.resolve({ available: false, provider: "facebook_messenger" })
        : this.request("/api/channels/oauth/messenger/config");
    }

    getGoogleReviewsPending(token) {
      if (this.isDemo) {
        return Promise.resolve({
          channelId: "",
          channelName: "Demo Google Reviews",
          googleEmail: "owner@example.com",
          locations: [
            { accountId: "accounts/123", locationId: "456", accountName: "Demo account", locationName: "Demo Store", address: "Bengaluru" },
          ],
        });
      }
      const path = `/api/channels/oauth/google-reviews/pending?token=${encodeURIComponent(token)}`;
      return this.request(path);
    }

    confirmGoogleReviewsLocation(payload) {
      return this.isDemo
        ? Promise.resolve({ ok: true, created: true, channelId: "google-reviews-demo", name: payload?.name || "Google Reviews", health: "connected" })
        : this.request("/api/channels/oauth/google-reviews/confirm", { method: "POST", body: JSON.stringify(payload) });
    }

    loginWithPassword(payload) {
      return this.isDemo
        ? Promise.reject(Object.assign(new Error("Password sign-in is unavailable in demo mode."), { status: 400 }))
        : this.request("/auth/login", { method: "POST", body: JSON.stringify(payload) });
    }

    forgotPassword(payload) {
      return this.isDemo
        ? Promise.resolve({ ok: true })
        : this.request("/auth/forgot-password", { method: "POST", body: JSON.stringify(payload) });
    }

    resetPassword(payload) {
      return this.isDemo
        ? Promise.reject(Object.assign(new Error("Password reset is unavailable in demo mode."), { status: 400 }))
        : this.request("/auth/reset-password", { method: "POST", body: JSON.stringify(payload) });
    }

    acceptInviteWithPassword(payload) {
      return this.isDemo
        ? Promise.reject(Object.assign(new Error("Invitations are unavailable in demo mode."), { status: 400 }))
        : this.request("/auth/accept-invite", { method: "POST", body: JSON.stringify(payload) });
    }

    previewInvite(invite) {
      if (this.isDemo) return Promise.resolve({ email: "" });
      const url = new URL("/auth/invite", this.base);
      url.searchParams.set("invite", invite);
      return this.request(`${url.pathname}${url.search}`);
    }

    me() {
      return this.isDemo ? this.demo.me() : this.request("/api/me");
    }

    listPlatformNotifications() {
      if (this.isDemo) {
        return Promise.resolve({ ok: true, unreadCount: 0, items: state.platformNotifications || [] });
      }
      return this.request("/api/notifications");
    }

    markPlatformNotificationRead(notificationId) {
      if (this.isDemo) return Promise.resolve({ ok: true, updated: true });
      return this.request(`/api/notifications/${encodeURIComponent(notificationId)}/read`, { method: "POST" });
    }

    markAllPlatformNotificationsRead() {
      if (this.isDemo) return Promise.resolve({ ok: true, updated: 0 });
      return this.request("/api/notifications/read-all", { method: "POST" });
    }

    updateProfile(payload) {
      return this.isDemo
        ? this.demo.updateProfile(payload)
        : this.request("/api/me", { method: "PATCH", body: JSON.stringify(payload) });
    }

    changePassword(payload) {
      return this.isDemo
        ? Promise.resolve({ ok: true, hasPassword: true, user: { ...this.demo.data?.auth?.user, hasPassword: true } })
        : this.request("/api/me/password", { method: "POST", body: JSON.stringify(payload) });
    }

    logout() {
      return this.isDemo ? this.demo.logout() : this.request("/api/logout", { method: "POST" });
    }

    bootstrap() {
      return this.isDemo ? this.demo.bootstrap() : this.request("/api/bootstrap");
    }

    listConversations({ cursor = "", limit = CONVERSATION_PAGE_SIZE, q = "", status = "", channelId = "" } = {}) {
      if (this.isDemo) return this.demo.listConversations({ cursor, limit, q, status });
      const query = new URLSearchParams();
      if (limit) query.set("limit", String(limit));
      if (cursor) query.set("cursor", cursor);
      if (q) query.set("q", q);
      if (status) query.set("status", status);
      if (channelId) query.set("channelId", channelId);
      return this.request(`/api/conversations?${query}`);
    }

    listContacts({ cursor = "", limit = CONTACT_PAGE_SIZE, q = "", page = 1 } = {}) {
      if (this.isDemo) return this.demo.listContacts({ cursor, limit, q, page });
      const query = new URLSearchParams();
      query.set("contactLimit", String(limit || CONTACT_PAGE_SIZE));
      query.set("page", String(Math.max(1, Number(page) || 1)));
      if (cursor) query.set("cursor", cursor);
      if (q) query.set("q", q);
      return this.request(`/api/contacts?${query}`);
    }

    getWorkspace() {
      return this.isDemo ? this.demo.getWorkspace() : this.request("/api/workspace");
    }

    updateWorkspace(payload) {
      return this.isDemo
        ? this.demo.updateWorkspace(payload)
        : this.request("/api/workspace", { method: "PATCH", body: JSON.stringify(payload) });
    }

    getAutomation() {
      return this.isDemo ? this.demo.getAutomation() : this.request("/api/automation");
    }

    updateAutomation(payload) {
      return this.isDemo
        ? this.demo.updateAutomation(payload)
        : this.request("/api/automation", { method: "PATCH", body: JSON.stringify(payload) });
    }

    getMessages(conversationId, { before = "", limit = 100 } = {}) {
      if (this.isDemo) return this.demo.getMessages(conversationId, { before, limit });
      const query = new URLSearchParams();
      query.set("limit", String(limit || 100));
      if (before) query.set("before", before);
      return this.request(`/api/conversations/${encodeURIComponent(conversationId)}/messages?${query}`);
    }

    searchMessages({ q = "", limit = 50, conversationId = "", textOnly = false } = {}) {
      if (this.isDemo) return this.demo.searchMessages({ q, limit, conversationId, textOnly });
      const query = new URLSearchParams();
      if (q) query.set("q", q);
      if (limit) query.set("limit", String(limit));
      if (conversationId) query.set("conversationId", conversationId);
      if (textOnly) query.set("textOnly", "1");
      return this.request(`/api/search/messages?${query}`);
    }

    sendMessage(conversationId, text, replyToMessageId = "", route = {}) {
      return this.isDemo
        ? this.demo.sendMessage(conversationId, text, replyToMessageId, route)
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
          method: "POST",
          body: JSON.stringify({ text, ...(replyToMessageId ? { replyToMessageId } : {}),
            ...(route.channelId ? { channelId: route.channelId } : {}),
            ...(route.identityId ? { identityId: route.identityId } : {}) }),
        });
    }

    addNote(conversationId, text) {
      return this.isDemo
        ? this.demo.addNote(conversationId, text)
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}/notes`, {
          method: "POST",
          body: JSON.stringify({ text }),
        });
    }

    sendTemplate(conversationId, payload, route = {}) {
      return this.isDemo
        ? this.demo.sendTemplate(conversationId, payload, route)
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}/template`, {
          method: "POST",
          body: JSON.stringify({ ...payload,
            ...(route.channelId ? { channelId: route.channelId } : {}),
            ...(route.identityId ? { identityId: route.identityId } : {}) }),
        });
    }

    uploadTemplateMedia(conversationId, formData) {
      return this.isDemo
        ? this.demo.uploadTemplateMedia(conversationId, formData)
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}/template-media`, {
          method: "POST",
          body: formData,
        });
    }

    getTemplates(conversationId, route = {}) {
      return this.isDemo
        ? this.demo.getTemplates(conversationId)
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}/templates${(() => {
          const query = new URLSearchParams();
          if (route.channelId) query.set("channelId", route.channelId);
          if (route.identityId) query.set("identityId", route.identityId);
          return query.size ? `?${query}` : "";
        })()}`);
    }

    getPaymentConfigurations(conversationId, route = {}) {
      return this.isDemo
        ? this.demo.getPaymentConfigurations?.(conversationId) || Promise.resolve({ items: [] })
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}/payment-configurations${(() => {
          const query = new URLSearchParams();
          if (route.channelId) query.set("channelId", route.channelId);
          if (route.identityId) query.set("identityId", route.identityId);
          return query.size ? `?${query}` : "";
        })()}`);
    }

    sendPaymentRequest(conversationId, payload, route = {}) {
      return this.isDemo
        ? this.demo.sendPaymentRequest?.(conversationId, payload, route)
          || Promise.reject(new Error("Payment requests are unavailable in demo mode."))
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}/payment-request`, {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            ...(route.channelId ? { channelId: route.channelId } : {}),
            ...(route.identityId ? { identityId: route.identityId } : {}),
          }),
        });
    }

    getWhatsAppTemplates({ refresh = false } = {}) {
      const query = refresh ? "?refresh=1" : "";
      return this.isDemo
        ? this.demo.getWhatsAppTemplates()
        : this.request(`/api/channel-data/whatsapp-templates${query}`);
    }

    createWhatsAppTemplate(payload) {
      return this.isDemo
        ? this.demo.createWhatsAppTemplate(payload)
        : this.request("/api/channel-data/whatsapp-templates", {
          method: "POST",
          body: JSON.stringify(payload),
          timeoutMs: 90000,
        });
    }

    updateWhatsAppTemplate(payload) {
      return this.isDemo
        ? this.demo.updateWhatsAppTemplate(payload)
        : this.request("/api/channel-data/whatsapp-templates", {
          method: "PATCH",
          body: JSON.stringify(payload),
          timeoutMs: 120000,
        });
    }

    deleteWhatsAppTemplate(payload) {
      return this.isDemo
        ? this.demo.deleteWhatsAppTemplate(payload)
        : this.request("/api/channel-data/whatsapp-templates", {
          method: "DELETE",
          body: JSON.stringify(payload),
          timeoutMs: 90000,
        });
    }

    uploadWhatsAppTemplateSampleMedia(formData) {
      return this.isDemo
        ? this.demo.uploadWhatsAppTemplateSampleMedia(formData)
        : this.request("/api/channel-data/whatsapp-templates/sample-media", {
          method: "POST",
          body: formData,
          timeoutMs: 120000,
        });
    }

    getWhatsAppTemplateMappings() {
      return this.isDemo
        ? this.demo.getWhatsAppTemplateMappings()
        : this.request("/api/channel-data/whatsapp-template-mappings");
    }

    saveWhatsAppTemplateMappings(payload) {
      return this.isDemo
        ? this.demo.saveWhatsAppTemplateMappings(payload)
        : this.request("/api/channel-data/whatsapp-template-mappings", {
          method: "PUT",
          body: JSON.stringify(payload),
        });
    }

    getWhatsAppPaymentSettings(channelId) {
      const query = new URLSearchParams({ channelId: String(channelId || "") });
      return this.isDemo
        ? this.demo.getWhatsAppPaymentSettings(channelId)
        : this.request(`/api/channel-data/whatsapp-payments?${query}`);
    }

    updateWhatsAppPaymentSettings(payload) {
      return this.isDemo
        ? this.demo.updateWhatsAppPaymentSettings(payload)
        : this.request("/api/channel-data/whatsapp-payments", {
          method: "PUT",
          body: JSON.stringify(payload),
        });
    }

    listWhatsAppPaymentConfigurations(channelId) {
      const query = new URLSearchParams({ channelId: String(channelId || "") });
      return this.isDemo
        ? this.demo.listWhatsAppPaymentConfigurations(channelId)
        : this.request(`/api/channel-data/whatsapp-payments/configurations?${query}`);
    }

    importChat(payload, { signal } = {}) {
      return this.isDemo
        ? this.demo.importChat(payload, { signal })
        : this.request("/api/channel-data/import-chat", {
          method: "POST",
          body: JSON.stringify(payload),
          signal,
        });
    }

    campaignAction(campaignIds, action) {
      if (this.isDemo) return Promise.reject(new Error("Campaign actions require a connected workspace."));
      return this.request("/api/campaigns/actions", { method: "POST", body: JSON.stringify({ campaignIds, action }) });
    }

    listCampaigns() {
      return this.isDemo
        ? this.demo.listCampaigns()
        : this.request("/api/campaigns");
    }

    getCampaign(campaignId) {
      return this.isDemo
        ? this.demo.getCampaign(campaignId)
        : this.request(`/api/campaigns/${encodeURIComponent(campaignId)}`);
    }

    async createCampaign(payload, onProgress = () => {}) {
      if (this.isDemo) return this.demo.createCampaign(payload);
      const chunks = campaignRecipientChunks(payload.recipients);
      let result = await this.request("/api/campaigns", {method:"POST",body:JSON.stringify({...payload,recipients:chunks[0],uploading:true})});
      const campaignId = result.campaignId;
      let uploaded = chunks[0].length; onProgress(uploaded,payload.recipients.length);
      try {
        for (let index=1; index<chunks.length; index++) {
          result = await this.request('/api/campaigns/' + encodeURIComponent(campaignId) + '/recipients', {
            method:"POST",body:JSON.stringify({chunkId:'recipients-'+index,recipients:chunks[index]})
          });
          uploaded += chunks[index].length; onProgress(uploaded,payload.recipients.length);
        }
      } catch (error) {
        throw new Error('Campaign upload did not finish. It remains held and will not send. Cancel the incomplete campaign in history before trying again. ' + error.message);
      }
      // Finalization is idempotent. A lost response must not lead to starting a duplicate campaign.
      for (let attempt=0; attempt<3; attempt++) {
        try {
          return await this.request('/api/campaigns/' + encodeURIComponent(campaignId) + '/recipients', {
            method:"POST",body:JSON.stringify({chunkId:'finalize',recipients:[],finalize:true})
          });
        } catch (error) {
          if (attempt===2) throw new Error('Campaign ' + campaignId + ' was uploaded, but start confirmation was lost. Check its status in history before creating another campaign. ' + error.message);
        }
      }
    }

    uploadCampaignTemplateMedia(formData) {
      return this.isDemo
        ? this.demo.uploadCampaignTemplateMedia(formData)
        : this.request("/api/campaigns/template-media", { method: "POST", body: formData });
    }

    sendAttachment(conversationId, formData) {
      return this.isDemo
        ? this.demo.sendAttachment(conversationId, formData)
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}/attachments`, {
          method: "POST",
          body: formData,
        });
    }

    attachmentUrl(messageId, { download = false } = {}) {
      if (this.isDemo || !messageId) return "";
      return `${this.base}/api/messages/${encodeURIComponent(messageId)}/attachment${download ? "?download=1" : ""}`;
    }

    updateConversation(conversationId, patch) {
      return this.isDemo
        ? this.demo.updateConversation(conversationId, patch)
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
    }

    deleteConversation(conversationId) {
      return this.isDemo
        ? this.demo.deleteConversation(conversationId)
        : this.request(`/api/conversations/${encodeURIComponent(conversationId)}`, { method: "DELETE" });
    }

    createContact(payload) {
      return this.isDemo
        ? this.demo.createContact(payload)
        : this.request("/api/contacts", { method: "POST", body: JSON.stringify(payload) });
    }

    getContact(contactId) {
      return this.isDemo
        ? this.demo.getContact(contactId)
        : this.request(`/api/contacts/${encodeURIComponent(contactId)}`);
    }

    updateContact(contactId, payload) {
      return this.isDemo
        ? this.demo.updateContact(contactId, payload)
        : this.request(`/api/contacts/${encodeURIComponent(contactId)}`, { method: "PATCH", body: JSON.stringify(payload) });
    }

    exportContacts() {
      if (this.isDemo) {
        const headers = ["Contact ID", "Name", "Company", "Tags", "WhatsApp ID", "Telegram ID", "Instagram ID", "Facebook ID", "Email ID", "Google ID"];
        const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
        const rows = this.demo.data.contacts.map((raw) => {
          const contact = normalizeContact(raw);
          const ids = contactPlatformIds(contact);
          return [contact.contactId, contact.displayName, contact.company, contact.tags.join(", "), ids.whatsapp,
            ids.telegram, ids.instagram, ids.facebook, ids.email, ids.google].map(escape).join(",");
        });
        return Promise.resolve([headers.map(escape).join(","), ...rows].join("\r\n"));
      }
      return this.request("/api/contacts/export.csv", { headers: { Accept: "text/csv" } });
    }

    createContactIdentity(contactId, payload) {
      return this.isDemo
        ? this.demo.createContactIdentity(contactId, payload)
        : this.request(`/api/contacts/${encodeURIComponent(contactId)}/identities`, { method: "POST", body: JSON.stringify(payload) });
    }

    updateContactIdentity(contactId, identityId, payload) {
      return this.isDemo
        ? this.demo.updateContactIdentity(contactId, identityId, payload)
        : this.request(`/api/contacts/${encodeURIComponent(contactId)}/identities/${encodeURIComponent(identityId)}`, {
          method: "PATCH", body: JSON.stringify(payload),
        });
    }

    deleteContactIdentity(contactId, identityId) {
      return this.isDemo
        ? this.demo.deleteContactIdentity(contactId, identityId)
        : this.request(`/api/contacts/${encodeURIComponent(contactId)}/identities/${encodeURIComponent(identityId)}`, { method: "DELETE" });
    }

    startContactConversation(contactId, identityId, payload = {}) {
      return this.isDemo
        ? this.demo.startContactConversation(contactId, identityId, payload)
        : this.request("/api/conversations", {
          method: "POST", body: JSON.stringify({ contactId, identityId, ...payload }),
        });
    }

    deleteContact(contactId) {
      return this.isDemo
        ? this.demo.deleteContact(contactId)
        : this.request(`/api/contacts/${encodeURIComponent(contactId)}`, { method: "DELETE" });
    }

    mergeContacts(payload) {
      return this.isDemo
        ? this.demo.mergeContacts(payload)
        : this.request("/api/contacts/merge", { method: "POST", body: JSON.stringify(payload) });
    }

    getPushConfig() {
      return this.isDemo
        ? Promise.resolve({ available: false, publicKey: "" })
        : this.request("/api/push/config");
    }

    savePushSubscription(payload) {
      return this.isDemo
        ? Promise.resolve({ subscribed: true, deviceId: payload.deviceId })
        : this.request("/api/push/subscriptions", { method: "POST", body: JSON.stringify(payload) });
    }

    removePushSubscription(payload) {
      return this.isDemo
        ? Promise.resolve({ subscribed: false, deviceId: payload.deviceId })
        : this.request("/api/push/subscriptions", { method: "DELETE", body: JSON.stringify(payload) });
    }

    createChannel(payload) {
      return this.isDemo
        ? this.demo.createChannel(payload)
        : this.request("/api/channels", { method: "POST", body: JSON.stringify(payload) });
    }

    updateChannel(channelId, payload) {
      return this.isDemo
        ? this.demo.updateChannel(channelId, payload)
        : this.request(`/api/channels/${encodeURIComponent(channelId)}`, { method: "PATCH", body: JSON.stringify(payload) });
    }

    deleteChannel(channelId) {
      return this.isDemo
        ? this.demo.deleteChannel(channelId)
        : this.request(`/api/channels/${encodeURIComponent(channelId)}`, { method: "DELETE" });
    }

    verifyChannel(channelId) {
      return this.isDemo
        ? this.demo.verifyChannel(channelId)
        : this.request(`/api/channels/${encodeURIComponent(channelId)}/verify`, { method: "POST" });
    }

    registerWhatsAppWebhook(channelId) {
      return this.isDemo
        ? Promise.resolve({
          ok: true,
          channelId,
          health: "connected",
          webhookVerifiedAt: new Date().toISOString(),
        })
        : this.request(`/api/channels/${encodeURIComponent(channelId)}/register-webhook`, { method: "POST" });
    }

    syncWhatsAppCoexistenceHistory(channelId) {
      return this.isDemo
        ? Promise.resolve({
          ok: true,
          channelId,
          coexistence: true,
          coexistenceSync: {
            status: "running",
            progress: 0,
            imported: 0,
            startedAt: new Date().toISOString(),
          },
        })
        : this.request(`/api/channels/${encodeURIComponent(channelId)}/sync-coexistence-history`, { method: "POST" });
    }

    cancelWhatsAppCoexistenceSync(channelId) {
      return this.isDemo
        ? Promise.resolve({
          ok: true,
          channelId,
          coexistenceSync: {
            status: "cancelled",
            progress: 0,
            imported: 0,
            cancelledAt: new Date().toISOString(),
          },
        })
        : this.request(`/api/channels/${encodeURIComponent(channelId)}/cancel-coexistence-sync`, { method: "POST" });
    }

    syncGoogleReviews(channelId) {
      return this.isDemo
        ? Promise.resolve({
          ok: true,
          channelId,
          imported: 2,
          updated: 0,
          reviewsSync: {
            status: "idle",
            imported: 2,
            updated: 0,
            lastSyncAt: new Date().toISOString(),
          },
        })
        : this.request(`/api/channels/${encodeURIComponent(channelId)}/sync-reviews`, { method: "POST" });
    }

    getVerifyToken(channelId) {
      return this.isDemo
        ? this.demo.getVerifyToken(channelId)
        : this.request(`/api/channels/${encodeURIComponent(channelId)}/verify-token`);
    }

    getWhatsAppEmbeddedSignupConfig() {
      return this.isDemo
        ? Promise.resolve({ available: false, provider: "whatsapp_cloud" })
        : this.request("/api/channels/meta/embedded-signup/config");
    }

    completeWhatsAppEmbeddedSignup(payload) {
      return this.isDemo
        ? Promise.resolve({
          ok: true,
          created: true,
          channelId: "demo-whatsapp-embedded",
          name: payload.name || "WhatsApp",
          health: "webhook_required",
          authMode: "embedded_signup",
          phoneRegistered: true,
        })
        : this.request("/api/channels/oauth/whatsapp-embedded/complete", {
          method: "POST",
          body: JSON.stringify(payload),
        });
    }

    webhookUrl(channel) {
      const channelId = typeof channel === "string" ? channel : channel?.channelId;
      const connectorType = typeof channel === "string" ? "whatsapp_cloud" : channel?.connectorType;
      const provider = connectorType === "whatsapp_cloud" ? "whatsapp"
        : connectorType === "instagram_messaging" ? "instagram"
          : connectorType === "telegram_bot" ? "telegram"
            : connectorType === "facebook_messenger" ? "facebook-messenger"
              : connectorType;
      const base = this.isDemo ? "https://api.chat.helixcer.com" : this.base;
      // Prefer setup.callbackPath from the API (fixed /webhooks/instagram-app for Helixcer Meta app).
      const sharedInstagramPath = connectorType === "instagram" && channel?.config?.appId
        ? `/webhooks/instagram-app/${encodeURIComponent(channel.config.appId)}`
        : "";
      const sharedMessengerPath = connectorType === "facebook_messenger" && channel?.config?.appId
        ? `/webhooks/facebook-messenger-app/${encodeURIComponent(channel.config.appId)}`
        : "";
      const callbackPath = channel?.setup?.callbackPath || sharedInstagramPath || sharedMessengerPath ||
        `/webhooks/${encodeURIComponent(provider || "channel")}/${encodeURIComponent(channelId || "")}`;
      return `${base}${callbackPath.startsWith("/") ? callbackPath : `/${callbackPath}`}`;
    }

    getTeam() {
      return this.isDemo ? this.demo.getTeam() : this.request("/api/team");
    }

    getRoles() {
      return this.isDemo ? this.demo.getRoles() : this.request("/api/roles");
    }

    createRole(payload) {
      return this.isDemo
        ? this.demo.createRole(payload)
        : this.request("/api/roles", { method: "POST", body: JSON.stringify(payload) });
    }

    updateRole(roleKey, payload) {
      return this.isDemo
        ? this.demo.updateRole(roleKey, payload)
        : this.request(`/api/roles/${encodeURIComponent(roleKey)}`, { method: "PATCH", body: JSON.stringify(payload) });
    }

    deleteRole(roleKey) {
      return this.isDemo
        ? this.demo.deleteRole(roleKey)
        : this.request(`/api/roles/${encodeURIComponent(roleKey)}`, { method: "DELETE" });
    }

    getApiKeys() {
      return this.isDemo ? this.demo.getApiKeys() : this.request("/api/developer/api-keys");
    }

    createApiKey(payload) {
      return this.isDemo
        ? this.demo.createApiKey(payload)
        : this.request("/api/developer/api-keys", { method: "POST", body: JSON.stringify(payload) });
    }

    deleteApiKey(apiKeyId) {
      return this.isDemo
        ? this.demo.deleteApiKey(apiKeyId)
        : this.request(`/api/developer/api-keys/${encodeURIComponent(apiKeyId)}`, { method: "DELETE" });
    }

    inviteMember(payload) {
      return this.isDemo
        ? this.demo.inviteMember(payload)
        : this.request("/api/team/invitations", { method: "POST", body: JSON.stringify(payload) });
    }

    updateMember(membershipId, patch) {
      return this.isDemo
        ? this.demo.updateMember(membershipId, patch)
        : this.request(`/api/team/members/${encodeURIComponent(membershipId)}`, { method: "PATCH", body: JSON.stringify(patch) });
    }

    deleteMember(membershipId) {
      return this.isDemo
        ? this.demo.deleteMember(membershipId)
        : this.request(`/api/team/members/${encodeURIComponent(membershipId)}`, { method: "DELETE" });
    }

    cancelInvitation(invitationId) {
      return this.isDemo
        ? this.demo.cancelInvitation(invitationId)
        : this.request(`/api/team/invitations/${encodeURIComponent(invitationId)}`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) });
    }

    connect(listener, onState) {
      if (this.isDemo) return this.demo.connect(listener, onState);
      if (this.recoveryToken) {
        onState("recovery");
        return () => {};
      }
      this.closedByClient = false;
      const openSocket = () => {
        if (this.closedByClient || [WebSocket.OPEN, WebSocket.CONNECTING].includes(this.socket?.readyState)) return;
        clearTimeout(this.reconnectTimer);
        const url = new URL(this.base);
        url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
        url.pathname = `${url.pathname.replace(/\/$/, "")}/api/realtime`;
        url.search = "";
        onState("connecting");
        const socket = new WebSocket(url);
        let heartbeatTimer = null;
        const connectTimer = setTimeout(() => {
          if (this.socket === socket && socket.readyState === WebSocket.CONNECTING) {
            try { socket.close(4000, "Realtime connection timed out"); }
            catch { /* The browser will surface its own connection error. */ }
          }
        }, 15_000);
        this.socket = socket;
        socket.addEventListener("open", () => {
          clearTimeout(connectTimer);
          if (this.socket !== socket || this.closedByClient) {
            socket.close(1000, "Superseded realtime connection");
            return;
          }
          this.lastSocketActivity = Date.now();
          onState("online");
          heartbeatTimer = setInterval(() => {
            if (this.socket !== socket) {
              clearInterval(heartbeatTimer);
              return;
            }
            if (socket.readyState !== WebSocket.OPEN) return;
            if (Date.now() - this.lastSocketActivity > 70_000) {
              socket.close(4000, "Realtime heartbeat timed out");
              return;
            }
            socket.send("ping");
          }, 25_000);
        });
        socket.addEventListener("message", (event) => {
          if (this.socket !== socket || this.closedByClient) return;
          this.lastSocketActivity = Date.now();
          if (event.data === "pong") return;
          try { listener(JSON.parse(event.data)); }
          catch { /* Ignore non-JSON keepalives. */ }
        });
        socket.addEventListener("error", () => {
          if (this.socket === socket && !this.closedByClient) onState("error");
        });
        socket.addEventListener("close", (event) => {
          clearTimeout(connectTimer);
          clearInterval(heartbeatTimer);
          if (this.socket !== socket) return;
          this.socket = null;
          if (this.closedByClient) return;
          if (event.code === 1008) {
            onState("error");
            window.dispatchEvent(new CustomEvent("helixcer:unauthorized"));
            return;
          }
          onState("offline");
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = setTimeout(openSocket, 3500);
        });
      };
      this.openSocket = openSocket;
      openSocket();
      return () => {
        this.closedByClient = true;
        clearTimeout(this.reconnectTimer);
        if (this.socket) this.socket.close();
      };
    }

    ensureRealtimeConnected({ resume = false } = {}) {
      if (this.isDemo || this.recoveryToken) return;
      if (resume) this.closedByClient = false;
      if (this.closedByClient) return;
      if ([WebSocket.OPEN, WebSocket.CONNECTING].includes(this.socket?.readyState)) return;
      clearTimeout(this.reconnectTimer);
      this.openSocket?.();
    }
  }

  function smallDelay(ms = 220) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function initialApiBase() {
    const configured = document.querySelector('meta[name="helixcer-api-base"]')?.content || "";
    if (["localhost", "127.0.0.1"].includes(location.hostname)) return "";
    return configured;
  }

  function createApi() {
    if (state.disconnectRealtime) state.disconnectRealtime();
    state.disconnectRealtime = null;
    state.api = new ApiClient(initialApiBase(), sessionStorage.getItem(RECOVERY_TOKEN_KEY) || "");
    $("developerApiBase").textContent = state.api.isDemo ? "https://api.chat.helixcer.com" : state.api.base;
    $("sidebarMode").textContent = state.api.isDemo ? "Demo workspace" : "Live workspace";
    $("googleSignInLink").href = state.api.loginUrl();
  }

  function startRealtime() {
    if (state.disconnectRealtime) state.disconnectRealtime();
    state.disconnectRealtime = state.api.connect(handleRealtimeEvent, setConnectionState);
  }

  function normalizeAuth(payload) {
    const source = payload?.me || payload || {};
    const user = source.user || {};
    const membership = source.membership || {};
    const role = String(membership.role || "agent");
    return {
      authenticated: source.authenticated !== false,
      userId: String(user.userId || user.id || ""),
      email: String(user.email || ""),
      displayName: user.displayName || user.name || user.email?.split("@")[0] || "Team member",
      avatarUrl: user.avatarUrl || user.picture || "",
      phone: String(user.phone || user.phoneNumber || ""),
      addressLine1: String(user.addressLine1 || ""),
      addressLine2: String(user.addressLine2 || ""),
      city: String(user.city || ""),
      state: String(user.state || ""),
      postalCode: String(user.postalCode || ""),
      country: String(user.country || ""),
      hasPassword: Boolean(user.hasPassword ?? source.hasPassword),
      membershipId: String(membership.membershipId || membership.id || ""),
      role: role || "agent",
      status: membership.status || "active",
      allowedChannelIds: normalizeAllowedChannelIds(membership.allowedChannelIds ?? membership.allowed_channel_ids),
      permissions: normalizeRolePermissions(source.permissions || membership.permissions, role),
      workspace: source.workspace || { workspaceId: "default", name: DEFAULT_WORKSPACE, slug: "helixcer" },
    };
  }

  function splitProfilePhone(phone) {
    const text = String(phone || "").trim();
    if (!text) return { countryCode: "+91", number: "" };
    const match = text.match(/^(\+\d{1,4})\s*(.*)$/);
    if (match) return { countryCode: match[1], number: String(match[2] || "").trim() };
    return { countryCode: "+91", number: text };
  }

  function combineProfilePhone(countryCode, number) {
    const code = String(countryCode || "").trim();
    const local = String(number || "").trim();
    if (!code && !local) return "";
    if (!local) return code;
    if (!code) return local;
    return `${code} ${local}`.replace(/\s+/g, " ").trim();
  }

  function normalizeWorkspaceProfile(raw = {}) {
    return {
      workspaceId: String(raw.workspaceId || state.workspace?.workspaceId || ""),
      displayName: String(raw.displayName || raw.name || state.workspace?.displayName || state.workspace?.name || DEFAULT_WORKSPACE),
      registeredName: String(raw.registeredName || ""),
      addressLine1: String(raw.addressLine1 || ""),
      addressLine2: String(raw.addressLine2 || ""),
      city: String(raw.city || ""),
      state: String(raw.state || ""),
      postalCode: String(raw.postalCode || ""),
      country: String(raw.country || ""),
      gstin: String(raw.gstin || "").toUpperCase(),
      taxDetails: String(raw.taxDetails || ""),
    };
  }

  function canAdmin() {
    return hasPermission("team.manage")
      || hasAnyChannelPermission()
      || hasPermission("integrations.manage")
      || hasPermission("developer.manage")
      || hasPermission("roles.manage")
      || hasPermission("workspace.edit")
      || hasPermission("automation.manage");
  }

  function isOwner() {
    return state.currentUser?.role === "owner";
  }

  function hasPermission(path) {
    if (!state.currentUser) return false;
    if (state.currentUser.role === "owner") return true;
    const [group, field] = String(path || "").split(".");
    const value = state.currentUser.permissions?.[group]?.[field];
    if (typeof value === "boolean") return value;
    if (typeof value === "string") return value !== "none";
    if (["channels.manage", "channels.templates", "channels.payments", "channels.import", "integrations.manage",
      "developer.manage", "team.manage", "roles.manage", "workspace.edit", "automation.manage",
      "contacts.delete", "chats.delete"].includes(path)) {
      return ["owner", "admin"].includes(state.currentUser.role);
    }
    return true;
  }

  function hasAnyChannelPermission() {
    return hasPermission("channels.manage")
      || hasPermission("channels.templates")
      || hasPermission("channels.payments")
      || hasPermission("channels.import");
  }

  function permissionFallbackRoute() {
    if (hasPermission("settings.view")) return "settings";
    if (hasPermission("support.view")) return "support";
    if (hasPermission("workspace.view")) return "workspace";
    if (hasPermission("contacts.view")) return "contacts";
    return "settings";
  }

  function chatPermissionScope(action = "view") {
    if (!state.currentUser) return "none";
    if (state.currentUser.role === "owner") return "all";
    const value = state.currentUser.permissions?.chats?.[action];
    return ["all", "assigned", "none"].includes(value) ? value : "all";
  }

  function hasChatReplyAccess(conversation) {
    const scope = chatPermissionScope("reply");
    if (scope === "none") return false;
    if (scope === "assigned") return isAssignedToCurrentUser(conversation);
    return true;
  }

  function updateBrowserTitle(pageName = $("pageTitle")?.textContent || "Inbox") {
    const workspaceName = String(state.workspace?.displayName || state.workspace?.name || DEFAULT_WORKSPACE).trim();
    document.title = `${pageName} | ${workspaceName} | Helixcer Chat`;
  }

  function updateWorkspaceIdentity(profile = state.workspaceProfile || normalizeWorkspaceProfile(state.workspace)) {
    const displayName = profile.displayName || DEFAULT_WORKSPACE;
    $("sidebarWorkspaceName").textContent = displayName;
    state.workspace = { ...state.workspace, ...profile, name: displayName };
    updateBrowserTitle();
    if (state.currentUser?.workspace) state.currentUser.workspace = { ...state.currentUser.workspace, ...profile, name: displayName };
  }

  function setWorkspaceFormBusy(busy) {
    state.workspaceProfileLoading = busy;
    const editablePermission = hasPermission("workspace.edit");
    const editable = editablePermission && state.workspaceProfileLoaded;
    $("workspaceProfileForm").querySelectorAll("input, textarea").forEach((field) => {
      const readOnly = field.hasAttribute("data-workspace-immutable") || busy || !editable;
      field.readOnly = readOnly;
      field.setAttribute("aria-readonly", String(readOnly));
    });
    $("workspaceSaveButton").disabled = busy || !editable;
    $("workspaceReadonlyNote").hidden = editablePermission;
  }

  function renderWorkspaceProfile() {
    const profile = state.workspaceProfile || normalizeWorkspaceProfile(state.workspace);
    const values = {
      workspaceId: profile.workspaceId,
      workspaceDisplayName: profile.displayName,
      workspaceRegisteredName: profile.registeredName,
      workspaceAddressLine1: profile.addressLine1,
      workspaceAddressLine2: profile.addressLine2,
      workspaceCity: profile.city,
      workspaceState: profile.state,
      workspacePostalCode: profile.postalCode,
      workspaceCountry: profile.country,
      workspaceGstin: profile.gstin,
      workspaceTaxDetails: profile.taxDetails,
    };
    Object.entries(values).forEach(([id, value]) => { $(id).value = value || ""; });
    updateWorkspaceIdentity(profile);
    setWorkspaceFormBusy(false);
  }

  async function loadWorkspaceProfile({ force = false } = {}) {
    if (!state.api || state.authStatus !== "authenticated") return;
    if (state.workspaceProfileLoading || (state.workspaceProfileLoaded && !force)) {
      if (state.workspaceProfileLoaded) renderWorkspaceProfile();
      return;
    }
    $("workspaceSaveState").textContent = "Loading…";
    setWorkspaceFormBusy(true);
    try {
      const response = await state.api.getWorkspace();
      state.workspaceProfile = normalizeWorkspaceProfile(response?.item || response?.workspace || response);
      state.workspaceProfileLoaded = true;
      renderWorkspaceProfile();
      $("workspaceSaveState").textContent = "";
    } catch (error) {
      $("workspaceSaveState").textContent = "Unable to load workspace details";
      setWorkspaceFormBusy(false);
      if (state.route === "workspace") showToast("Workspace details were not loaded", error.message, true);
    }
  }

  async function saveWorkspaceProfile(form) {
    if (!hasPermission("workspace.edit") || state.workspaceProfileLoading) return;
    const gstinField = $("workspaceGstin");
    const gstin = gstinField.value.trim().toUpperCase();
    gstinField.value = gstin;
    gstinField.setCustomValidity(gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)
      ? "Enter a valid 15-character GSTIN." : "");
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const payload = {
      displayName: String(data.get("displayName") || "").trim(),
      registeredName: String(data.get("registeredName") || "").trim(),
      addressLine1: String(data.get("addressLine1") || "").trim(),
      addressLine2: String(data.get("addressLine2") || "").trim(),
      city: String(data.get("city") || "").trim(),
      state: String(data.get("state") || "").trim(),
      postalCode: String(data.get("postalCode") || "").trim(),
      country: String(data.get("country") || "").trim(),
      gstin,
      taxDetails: String(data.get("taxDetails") || "").trim(),
    };
    $("workspaceSaveState").textContent = "Saving…";
    setWorkspaceFormBusy(true);
    try {
      const response = await state.api.updateWorkspace(payload);
      state.workspaceProfile = normalizeWorkspaceProfile(response?.item || response?.workspace || { ...state.workspaceProfile, ...payload });
      state.workspaceProfileLoaded = true;
      renderWorkspaceProfile();
      $("workspaceSaveState").textContent = "Saved";
      showToast("Workspace saved", "The workspace profile is now up to date.");
    } catch (error) {
      $("workspaceSaveState").textContent = "Changes not saved";
      setWorkspaceFormBusy(false);
      showToast("Workspace was not updated", error.message, true);
    }
  }

  function defaultAutomationSettings() {
    return {
      greetingEnabled: false,
      greetingMessage: "",
      greetingIntervalHours: 24,
      greetingChannelIds: [],
      oooEnabled: false,
      oooMessage: "",
      oooTimezone: "Asia/Kolkata",
      oooStartTime: "18:00",
      oooEndTime: "09:00",
      oooChannelIds: [],
    };
  }

  function normalizeAutomationSettings(raw = {}) {
    const item = raw && typeof raw === "object" ? raw : {};
    const interval = Number(item.greetingIntervalHours);
    return {
      ...defaultAutomationSettings(),
      greetingEnabled: Boolean(item.greetingEnabled),
      greetingMessage: String(item.greetingMessage || ""),
      greetingIntervalHours: Number.isFinite(interval) ? interval : 24,
      greetingChannelIds: normalizeAllowedChannelIds(item.greetingChannelIds ?? item.greeting_channel_ids),
      oooEnabled: Boolean(item.oooEnabled),
      oooMessage: String(item.oooMessage || ""),
      oooTimezone: String(item.oooTimezone || "Asia/Kolkata"),
      oooStartTime: String(item.oooStartTime || "18:00"),
      oooEndTime: String(item.oooEndTime || "09:00"),
      oooChannelIds: normalizeAllowedChannelIds(item.oooChannelIds ?? item.ooo_channel_ids),
    };
  }

  function automationChannelHostIds(kind) {
    return kind === "ooo"
      ? {
          options: "automationOooChannelOptions",
          empty: "automationOooChannelEmpty",
          selectAll: "automationOooSelectAll",
          checkboxName: "oooChannelIds",
        }
      : {
          options: "automationGreetingChannelOptions",
          empty: "automationGreetingChannelEmpty",
          selectAll: "automationGreetingSelectAll",
          checkboxName: "greetingChannelIds",
        };
  }

  function selectedAutomationChannelIds(kind) {
    const { options, checkboxName } = automationChannelHostIds(kind);
    return [...document.querySelectorAll(`#${options} input[name="${checkboxName}"]:checked`)]
      .map((input) => input.value)
      .filter(Boolean);
  }

  function updateAutomationSelectAllLabel(kind) {
    const { options, selectAll, checkboxName } = automationChannelHostIds(kind);
    const button = $(selectAll);
    const boxes = [...document.querySelectorAll(`#${options} input[name="${checkboxName}"]`)];
    if (!button) return;
    const allSelected = boxes.length > 0 && boxes.every((input) => input.checked);
    button.textContent = allSelected ? "Clear all" : "Select all";
  }

  function toggleAutomationSelectAllChannels(kind = "greeting") {
    const { options, checkboxName } = automationChannelHostIds(kind);
    const boxes = [...document.querySelectorAll(`#${options} input[name="${checkboxName}"]`)];
    if (!boxes.length) return;
    const allSelected = boxes.every((input) => input.checked);
    boxes.forEach((input) => { input.checked = !allSelected; });
    updateAutomationSelectAllLabel(kind);
  }

  function renderAutomationChannelOptions(kind, selectedIds = null) {
    const ids = automationChannelHostIds(kind);
    const host = $(ids.options);
    const empty = $(ids.empty);
    const selectAll = $(ids.selectAll);
    if (!host || !empty || !selectAll) return;
    const selected = selectedIds === null
      ? new Set(selectedAutomationChannelIds(kind))
      : new Set(normalizeAllowedChannelIds(selectedIds));
    host.replaceChildren();
    const channels = asItems(state.channels).slice().sort((left, right) =>
      String(left.name || "").localeCompare(String(right.name || ""), undefined, { sensitivity: "base" }));
    empty.hidden = channels.length > 0;
    selectAll.disabled = channels.length === 0;
    channels.forEach((channel) => {
      const option = element("label", "invite-channel-option");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.name = ids.checkboxName;
      checkbox.value = channel.channelId;
      checkbox.checked = selected.has(channel.channelId);
      const copy = document.createElement("span");
      copy.append(document.createTextNode(channel.name || channel.channelId));
      const meta = document.createElement("small");
      meta.textContent = channelStyles[channel.connectorType]?.label || channel.connectorType || "Channel";
      copy.append(meta);
      option.append(checkbox, copy);
      host.append(option);
    });
    updateAutomationSelectAllLabel(kind);
  }

  function setAutomationFormBusy(busy) {
    state.automationSettingsLoading = busy;
    const editable = hasPermission("automation.manage") && state.automationSettingsLoaded && !busy;
    const form = $("automationForm");
    if (!form) return;
    form.querySelectorAll("input, textarea, select, button").forEach((field) => {
      field.disabled = !editable;
    });
    if ($("automationSaveButton")) $("automationSaveButton").disabled = !editable;
    ["automationGreetingSelectAll", "automationOooSelectAll"].forEach((id) => {
      const button = $(id);
      if (!button) return;
      if (!editable) button.disabled = true;
      else {
        const kind = id.includes("Ooo") ? "ooo" : "greeting";
        const { options, checkboxName } = automationChannelHostIds(kind);
        button.disabled = !document.querySelector(`#${options} input[name="${checkboxName}"]`);
      }
    });
  }

  function renderAutomationSettings(settings = state.automationSettings) {
    const form = $("automationForm");
    if (!form) return;
    const item = normalizeAutomationSettings(settings || defaultAutomationSettings());
    state.automationSettings = item;
    $("automationGreetingEnabled").checked = item.greetingEnabled;
    $("automationGreetingMessage").value = item.greetingMessage;
    $("automationGreetingInterval").value = String(item.greetingIntervalHours);
    $("automationOooEnabled").checked = item.oooEnabled;
    $("automationOooMessage").value = item.oooMessage;
    $("automationOooTimezone").value = item.oooTimezone;
    $("automationOooStart").value = item.oooStartTime;
    $("automationOooEnd").value = item.oooEndTime;
    renderAutomationChannelOptions("greeting", item.greetingChannelIds);
    renderAutomationChannelOptions("ooo", item.oooChannelIds);
    setAutomationFormBusy(false);
  }

  async function loadAutomationSettings({ force = false } = {}) {
    if (!state.api || state.authStatus !== "authenticated") return;
    if (state.automationSettingsLoading || (state.automationSettingsLoaded && !force)) {
      if (state.automationSettingsLoaded) renderAutomationSettings();
      return;
    }
    $("automationSaveState").textContent = "Loading…";
    setAutomationFormBusy(true);
    try {
      const response = await state.api.getAutomation();
      state.automationSettings = normalizeAutomationSettings(response?.item || response);
      state.automationSettingsLoaded = true;
      renderAutomationSettings();
      $("automationSaveState").textContent = "";
    } catch (error) {
      $("automationSaveState").textContent = "Unable to load automation settings";
      setAutomationFormBusy(false);
      if (state.route === "automation") showToast("Automation settings were not loaded", error.message, true);
    }
  }

  async function saveAutomationSettings(form) {
    if (!hasPermission("automation.manage") || state.automationSettingsLoading) return;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const payload = {
      greetingEnabled: $("automationGreetingEnabled").checked,
      greetingMessage: String(data.get("greetingMessage") || "").trim(),
      greetingIntervalHours: Number(data.get("greetingIntervalHours")),
      greetingChannelIds: selectedAutomationChannelIds("greeting"),
      oooEnabled: $("automationOooEnabled").checked,
      oooMessage: String(data.get("oooMessage") || "").trim(),
      oooTimezone: String(data.get("oooTimezone") || "").trim(),
      oooStartTime: String(data.get("oooStartTime") || "").trim(),
      oooEndTime: String(data.get("oooEndTime") || "").trim(),
      oooChannelIds: selectedAutomationChannelIds("ooo"),
    };
    if (payload.greetingEnabled && !payload.greetingMessage) {
      $("automationGreetingMessage").setCustomValidity("Enter a greeting message before enabling greeting automation.");
      form.reportValidity();
      $("automationGreetingMessage").setCustomValidity("");
      return;
    }
    if (payload.oooEnabled && !payload.oooMessage) {
      $("automationOooMessage").setCustomValidity("Enter an out of office message before enabling it.");
      form.reportValidity();
      $("automationOooMessage").setCustomValidity("");
      return;
    }
    if (payload.greetingEnabled && !payload.greetingChannelIds.length) {
      showToast("Select greeting channels", "Choose at least one channel before enabling greeting automation.", true);
      return;
    }
    if (payload.oooEnabled && !payload.oooChannelIds.length) {
      showToast("Select out of office channels", "Choose at least one channel before enabling out of office automation.", true);
      return;
    }
    $("automationSaveState").textContent = "Saving…";
    setAutomationFormBusy(true);
    try {
      const response = await state.api.updateAutomation(payload);
      state.automationSettings = normalizeAutomationSettings(response?.item || { ...state.automationSettings, ...payload });
      state.automationSettingsLoaded = true;
      renderAutomationSettings();
      $("automationSaveState").textContent = "Saved";
      showToast("Automation saved", "Greeting and out of office settings are up to date.");
    } catch (error) {
      $("automationSaveState").textContent = "Changes not saved";
      setAutomationFormBusy(false);
      showToast("Automation was not updated", error.message, true);
    }
  }

  function showAuthChecking() {
    state.authStatus = "checking";
    $("sessionSplash").hidden = false;
    $("authGate").hidden = true;
    $("appShell").hidden = true;
  }

  function showSignedOut(message = "", { success = false } = {}) {
    state.authStatus = "signed-out";
    state.currentUser = null;
    state.workspaceProfile = null;
    state.workspaceProfileLoaded = false;
    state.automationSettings = null;
    state.automationSettingsLoaded = false;
    state.automationSettingsLoading = false;
    state.recentVerifyTokens.clear();
    if (state.disconnectRealtime) state.disconnectRealtime();
    state.disconnectRealtime = null;
    $("appShell").hidden = true;
    $("sessionSplash").hidden = true;
    $("authGate").hidden = false;
    $("googleSignInLink").href = state.api?.loginUrl() || "#";
    setAuthAlert(message, { success });
    closeMobileMenu();
  }

  function setAuthAlert(message = "", { success = false } = {}) {
    const alert = $("authAlert");
    alert.hidden = !message;
    alert.textContent = message || "";
    alert.classList.toggle("is-success", Boolean(message) && success);
  }

  function setAuthPanel(panel = "login") {
    const login = panel === "login";
    const forgot = panel === "forgot";
    const reset = panel === "reset";
    const invite = panel === "invite";
    $("passwordLoginForm").hidden = !login;
    $("forgotPasswordForm").hidden = !forgot;
    $("resetPasswordForm").hidden = !reset;
    $("invitePasswordForm").hidden = !invite;
    $("authDivider").hidden = reset;
    $("googleSignInLink").hidden = reset;
    $("signedOutTitle").textContent = invite ? "Set password" : reset ? "Set password" : forgot ? "Forgot password" : "Welcome back";
  }

  function passwordsMatch(password, confirm, confirmField) {
    confirmField.setCustomValidity(password === confirm ? "" : "Passwords do not match.");
    return password === confirm;
  }

  function showApplication(auth) {
    state.pushPaused = false;
    state.notificationsEnabled = localStorage.getItem(NOTIFICATION_PREFERENCE_KEY) === "true";
    state.authStatus = "authenticated";
    state.currentUser = auth;
    state.workspace = auth.workspace || state.workspace;
    $("sessionSplash").hidden = true;
    $("authGate").hidden = true;
    $("appShell").hidden = false;
    renderCurrentUser();
    applyPermissions();
    startRealtime();
    loadPlatformNotifications().catch(() => {});
  }

  function renderCurrentUser() {
    const user = state.currentUser;
    if (!user) return;
    const displayName = user.displayName || user.email || "Team member";
    $("currentUserName").textContent = displayName;
    $("currentUserRole").textContent = user.role;
    $("userMenuName").textContent = displayName;
    $("userMenuEmail").textContent = user.email || "Recovery access";
    $("userMenuRole").textContent = user.role;
    $("currentUserInitials").textContent = initials(displayName);
    const avatarImage = $("currentUserAvatarImage");
    const safeAvatar = safeAvatarUrl(user.avatarUrl);
    avatarImage.hidden = !safeAvatar;
    $("currentUserInitials").hidden = Boolean(safeAvatar);
    if (safeAvatar) avatarImage.src = safeAvatar;
    else avatarImage.removeAttribute("src");
    updateWorkspaceIdentity();
    $("sidebarMode").textContent = state.api.isDemo ? "Demo workspace" : `${capitalize(user.role)} access`;
  }

  function applyPermissions() {
    document.querySelectorAll("[data-admin-only]").forEach((node) => { node.hidden = !canAdmin(); });
    document.querySelectorAll("[data-permission]").forEach((node) => {
      node.hidden = !hasPermission(node.dataset.permission);
    });
    document.querySelectorAll("[data-owner-only]").forEach((node) => { node.hidden = !isOwner(); node.disabled = !isOwner(); });
    if ($("channelNavGroup")) $("channelNavGroup").hidden = !hasAnyChannelPermission();
    if ($("channelDataNavToggle")) {
      $("channelDataNavToggle").hidden = !(hasPermission("channels.templates") || hasPermission("channels.payments") || hasPermission("channels.import"));
    }
    setWorkspaceFormBusy(state.workspaceProfileLoading);
    if (state.automationSettingsLoaded) setAutomationFormBusy(state.automationSettingsLoading);
    if (!state.currentUser) return;
    const blockedRoutes = [];
    if (!hasPermission("contacts.view")) blockedRoutes.push("contacts");
    if (!hasPermission("campaigns.view")) blockedRoutes.push("campaigns");
    if (!hasPermission("channels.manage")) blockedRoutes.push("channels");
    if (!hasPermission("channels.templates")) blockedRoutes.push("whatsapp-templates");
    if (!hasPermission("channels.payments")) blockedRoutes.push("whatsapp-payments");
    if (!hasPermission("channels.import")) blockedRoutes.push("import-chat");
    if (!hasPermission("integrations.manage")) blockedRoutes.push("integrations");
    if (!hasPermission("developer.manage")) blockedRoutes.push("developer");
    if (!hasPermission("team.manage")) blockedRoutes.push("team");
    if (!hasPermission("roles.manage")) blockedRoutes.push("roles");
    if (!hasPermission("workspace.view")) blockedRoutes.push("workspace");
    if (!hasPermission("automation.manage")) blockedRoutes.push("automation");
    if (!hasPermission("settings.view")) blockedRoutes.push("settings");
    if (!hasPermission("support.view")) blockedRoutes.push("support");
    if (chatPermissionScope("view") === "none") blockedRoutes.push("inbox");
    if (blockedRoutes.includes(state.route)) {
      setRoute(chatPermissionScope("view") === "none" ? permissionFallbackRoute() : "inbox");
    }
  }

  async function initializeSession() {
    showAuthChecking();
    createApi();
    const authParams = new URLSearchParams(location.search);
    const callbackError = String(authParams.get("auth_error") || authParams.get("authError") || "").trim();
    const resetToken = String(authParams.get("reset") || "").trim();
    const inviteToken = String(authParams.get("invite") || "").trim();
    const signedOutNotice = String(authParams.get("signed_out") || authParams.get("signedOut") || "").trim();
    if (callbackError || resetToken || inviteToken || signedOutNotice) {
      authParams.delete("auth_error");
      authParams.delete("authError");
      authParams.delete("auth_error_code");
      authParams.delete("signed_out");
      authParams.delete("signedOut");
      // Keep invite/reset tokens in the URL until the form succeeds so refresh still works.
      if (!resetToken) authParams.delete("reset");
      if (!inviteToken) authParams.delete("invite");
      if (callbackError || signedOutNotice) {
        const cleanQuery = authParams.toString();
        history.replaceState(null, "", `${location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${location.hash}`);
      }
    }
    try {
      let authPayload;
      try {
        authPayload = await state.api.me();
      } catch (error) {
        if (!state.api.recoveryToken || ![401, 404].includes(error.status)) throw error;
        await state.api.bootstrap();
        authPayload = {
          authenticated: true,
          user: { userId: "recovery", email: "", displayName: "Recovery administrator", avatarUrl: "" },
          workspace: { workspaceId: "default", name: DEFAULT_WORKSPACE, slug: "helixcer" },
          membership: { membershipId: "recovery", role: "owner", status: "active" },
        };
      }
      const auth = normalizeAuth(authPayload);
      if (!auth.authenticated || auth.status !== "active") throw Object.assign(new Error("Your workspace access is not active."), { status: 403 });
      // Restore the hash route while the splash still covers the shell so
      // unauthenticated permission checks cannot flash Settings first.
      state.currentUser = auth;
      state.workspace = auth.workspace || state.workspace;
      state.authStatus = "authenticated";
      await applyLocationRoute({ openConversation: false });
      showApplication(auth);
      await Promise.all([
        loadAll({ preserveSelection: false }),
        hasPermission("team.manage") ? loadTeam() : Promise.resolve(),
        hasPermission("roles.manage") ? loadRoles() : Promise.resolve(),
        hasPermission("developer.manage") ? loadApiKeys() : Promise.resolve(),
        prepareBrowserPush(),
      ]);
      await applyLocationRoute();
      await consumeGoogleReviewsOAuthReturn();
      await consumeInstagramOAuthReturn();
      await consumeMessengerOAuthReturn();
    } catch (error) {
      const message = error.status === 403
        ? "Your account does not currently have access to this workspace."
        : error.status === 401
          ? (signedOutNotice ? "You have signed out of the workspace." : "")
          : "We could not reach the secure session service. Please try again.";
      showSignedOut(callbackError || message);
      await prepareSignedOutAuth({ resetToken, inviteToken });
    }
  }

  async function prepareSignedOutAuth({ resetToken = "", inviteToken = "" } = {}) {
    state.pendingResetToken = resetToken || "";
    state.pendingInviteToken = inviteToken || "";
    $("googleSignInLink").href = state.api?.loginUrl() || "#";
    if (resetToken) {
      setAuthPanel("reset");
      $("resetPassword").value = "";
      $("resetPasswordConfirm").value = "";
      $("resetPassword").focus();
      return;
    }
    if (inviteToken) {
      setAuthPanel("invite");
      $("invitePassword").value = "";
      $("invitePasswordConfirm").value = "";
      try {
        const preview = await state.api.previewInvite(inviteToken);
        $("inviteEmail").value = preview?.email || "";
      } catch {
        setAuthAlert("This invitation is invalid or expired.");
        setAuthPanel("login");
        return;
      }
      $("invitePassword").focus();
      return;
    }
    setAuthPanel("login");
  }

  async function completePasswordAuth(response) {
    const auth = normalizeAuth(response?.me || response);
    if (!auth.authenticated || auth.status !== "active") {
      throw Object.assign(new Error("Your workspace access is not active."), { status: 403 });
    }
    const clean = new URLSearchParams(location.search);
    clean.delete("invite");
    clean.delete("reset");
    clean.delete("auth_error");
    clean.delete("authError");
    clean.delete("auth_error_code");
    const query = clean.toString();
    history.replaceState(null, "", `${location.pathname}${query ? `?${query}` : ""}${location.hash || "#inbox"}`);
    state.pendingResetToken = "";
    state.pendingInviteToken = "";
    state.currentUser = auth;
    state.workspace = auth.workspace || state.workspace;
    state.authStatus = "authenticated";
    await applyLocationRoute({ openConversation: false });
    showApplication(auth);
    await Promise.all([
      loadAll({ preserveSelection: false }),
      hasPermission("team.manage") ? loadTeam() : Promise.resolve(),
      hasPermission("roles.manage") ? loadRoles() : Promise.resolve(),
      hasPermission("developer.manage") ? loadApiKeys() : Promise.resolve(),
      prepareBrowserPush(),
    ]);
    await applyLocationRoute();
    await consumeGoogleReviewsOAuthReturn();
    await consumeInstagramOAuthReturn();
    await consumeMessengerOAuthReturn();
  }

  async function submitPasswordLogin(form) {
    if (!form.reportValidity() || !state.api || state.api.isDemo) return;
    const data = new FormData(form);
    const button = $("passwordLoginButton");
    button.disabled = true;
    setAuthAlert("");
    try {
      const response = await state.api.loginWithPassword({
        email: String(data.get("email") || "").trim(),
        password: String(data.get("password") || ""),
      });
      await completePasswordAuth(response);
    } catch (error) {
      setAuthAlert(error.message || "Sign-in failed.");
    } finally {
      button.disabled = false;
    }
  }

  async function submitForgotPassword(form) {
    if (!form.reportValidity() || !state.api) return;
    const data = new FormData(form);
    const button = $("forgotPasswordButton");
    button.disabled = true;
    setAuthAlert("");
    try {
      await state.api.forgotPassword({ email: String(data.get("email") || "").trim() });
      setAuthPanel("login");
      setAuthAlert("If that email can access this workspace, a reset link is on its way.", { success: true });
    } catch (error) {
      setAuthAlert(error.message || "Unable to send reset link.");
    } finally {
      button.disabled = false;
    }
  }

  async function submitResetPassword(form) {
    if (!state.pendingResetToken) {
      setAuthAlert("This reset link is invalid or expired.");
      return;
    }
    const password = $("resetPassword").value;
    const confirm = $("resetPasswordConfirm").value;
    if (!passwordsMatch(password, confirm, $("resetPasswordConfirm")) || !form.reportValidity()) return;
    const button = $("resetPasswordButton");
    button.disabled = true;
    setAuthAlert("");
    try {
      const response = await state.api.resetPassword({
        token: state.pendingResetToken,
        password,
      });
      await completePasswordAuth(response);
    } catch (error) {
      setAuthAlert(error.message || "Unable to set password.");
    } finally {
      button.disabled = false;
    }
  }

  async function submitInvitePassword(form) {
    if (!state.pendingInviteToken) {
      setAuthAlert("This invitation is invalid or expired.");
      return;
    }
    const password = $("invitePassword").value;
    const confirm = $("invitePasswordConfirm").value;
    if (!passwordsMatch(password, confirm, $("invitePasswordConfirm")) || !form.reportValidity()) return;
    const button = $("invitePasswordButton");
    button.disabled = true;
    setAuthAlert("");
    try {
      const response = await state.api.acceptInviteWithPassword({
        invite: state.pendingInviteToken,
        password,
      });
      await completePasswordAuth(response);
    } catch (error) {
      setAuthAlert(error.message || "Unable to set password.");
    } finally {
      button.disabled = false;
    }
  }

  function asItems(value) {
    if (Array.isArray(value)) return value;
    if (value && Array.isArray(value.items)) return value.items;
    return [];
  }

  function normalizeChannel(raw) {
    const connectorType = raw.connectorType || raw.type || "generic";
    return {
      ...raw,
      channelId: String(raw.channelId || raw.id || "unknown"),
      name: raw.name || raw.displayName || channelStyles[connectorType]?.label || "Channel",
      connectorType,
      enabled: raw.enabled !== false,
      health: raw.health || (raw.enabled === false ? "disconnected" : "connected"),
      config: raw.config && typeof raw.config === "object" ? raw.config : {},
      setup: raw.setup && typeof raw.setup === "object" ? raw.setup : {},
    };
  }

  function connectorPlatform(value) {
    const normalized = String(value || "").trim().toLocaleLowerCase().replace(/[-\s]+/g, "_");
    if (["whatsapp", "whatsapp_cloud", "wa"].includes(normalized)) return "whatsapp";
    if (["telegram", "telegram_bot", "tg"].includes(normalized)) return "telegram";
    if (["instagram", "instagram_messaging", "ig"].includes(normalized)) return "instagram";
    if (["facebook", "facebook_messenger", "messenger", "fb"].includes(normalized)) return "facebook";
    if (["email", "gmail", "outlook", "mail"].includes(normalized)) return "email";
    if (["google", "google_reviews", "google_business", "gbp"].includes(normalized)) return "google";
    return identityPlatforms[normalized] ? normalized : "";
  }

  function normalizeIdentityBinding(raw, identity = {}) {
    const channelId = String(raw?.channelId || raw?.routeId || "");
    const channel = state.channels.find((item) => item.channelId === channelId) || null;
    const connectorType = String(raw?.connectorType || channel?.connectorType || identity.connectorType || "");
    const lastUsedAt = raw?.lastUsedAt || raw?.lastMessageAt || raw?.lastInboundAt || raw?.lastOutboundAt || "";
    return {
      ...raw,
      channelId,
      channelName: raw?.channelName || raw?.name || channel?.name || "Connected route",
      connectorType,
      scopedProfileId: String(raw?.scopedProfileId || raw?.channelProfileId || identity.channelProfileId || identity.profileId || ""),
      conversationId: String(raw?.conversationId || raw?.lastConversationId || ""),
      conversationStatus: String(raw?.conversationStatus || ""),
      lastUsedAt,
      eligible: raw?.eligible !== false && raw?.channelEnabled !== false && channel?.enabled !== false,
    };
  }

  function normalizeContactIdentity(raw, contact = {}, index = 0) {
    const channelId = String(raw?.channelId || "");
    const channel = state.channels.find((item) => item.channelId === channelId) || null;
    const connectorType = String(raw?.connectorType || channel?.connectorType || "");
    const platform = connectorPlatform(raw?.platform || raw?.provider || connectorType) || "email";
    const profileId = String(raw?.profileId || raw?.channelProfileId || raw?.providerId || raw?.identity || raw?.email || "");
    const identityId = String(raw?.identityId || raw?.contactIdentityId || raw?.id ||
      `legacy:${contact.contactId || contact.id || "contact"}:${channelId || platform}:${profileId || index + 1}`);
    const routeSource = [
      ...asItems(raw?.routes),
      ...asItems(raw?.bindings),
    ];
    if (!routeSource.length && channelId) routeSource.push({
      channelId,
      channelName: raw?.channelName || contact.channelName,
      connectorType,
      channelProfileId: raw?.channelProfileId || profileId,
      conversationId: raw?.conversationId,
      conversationStatus: raw?.conversationStatus,
      lastUsedAt: raw?.lastMessageAt,
      channelEnabled: raw?.channelEnabled,
    });
    const routeMap = new Map();
    routeSource.forEach((route) => {
      const normalized = normalizeIdentityBinding(route, { ...raw, profileId });
      const key = `${normalized.channelId}:${normalized.conversationId || ""}`;
      if (!routeMap.has(key)) routeMap.set(key, normalized);
    });
    const bindings = [...routeMap.values()];
    return {
      ...raw,
      identityId,
      platform,
      profileId,
      channelProfileId: profileId,
      username: String(raw?.username || raw?.handle || ""),
      phoneNumber: String(raw?.phoneNumber || raw?.phone || (platform === "whatsapp" ? profileId : "")),
      email: String(raw?.email || (platform === "email" ? profileId : "")),
      displayName: String(raw?.displayName || ""),
      metadata: raw?.metadata && typeof raw.metadata === "object" ? { ...raw.metadata } : {},
      isPrimary: raw?.isPrimary === true || raw?.primary === true,
      channelId: channelId || bindings[0]?.channelId || "",
      channelName: raw?.channelName || bindings[0]?.channelName || "",
      connectorType: connectorType || bindings[0]?.connectorType || "",
      conversationId: String(raw?.conversationId || bindings[0]?.conversationId || ""),
      conversationStatus: String(raw?.conversationStatus || bindings[0]?.conversationStatus || ""),
      lastMessageAt: raw?.lastMessageAt || bindings[0]?.lastUsedAt || "",
      channelEnabled: raw?.channelEnabled !== false,
      bindings,
      routes: bindings,
    };
  }

  function normalizeConversationRoute(raw = {}, conversation = {}) {
    const channelId = String(raw.channelId || conversation.channelId || "");
    const channel = state.channels.find((item) => item.channelId === channelId) || {};
    return {
      ...raw,
      channelId,
      identityId: String(raw.identityId || raw.contactIdentityId || conversation.contactIdentityId || ""),
      connectorType: String(raw.connectorType || channel.connectorType || conversation.connectorType || ""),
      channelName: String(raw.channelName || channel.name || conversation.channelName || "Channel"),
      channelProfileId: String(raw.channelProfileId || raw.profileId || raw.scopedProfileId || conversation.channelProfileId || ""),
      enabled: raw.enabled !== false && raw.channelEnabled !== false,
      freeformAllowed: typeof raw.freeformAllowed === "boolean" ? raw.freeformAllowed : undefined,
      replyWindowExpiresAt: String(raw.replyWindowExpiresAt || raw.replyWindow?.expiresAt || ""),
      replyWindowReason: String(raw.replyWindowReason || raw.replyWindow?.reason || ""),
      lastInboundAt: String(raw.lastInboundAt || ""),
    };
  }

  function conversationRouteKey(route = {}) {
    return `${route.channelId || ""}:${route.identityId || ""}`;
  }

  function conversationRoutes(conversation) {
    if (!conversation) return [];
    const source = asItems(conversation.routeOptions).length
      ? asItems(conversation.routeOptions)
      : [{
        channelId: conversation.channelId,
        identityId: conversation.contactIdentityId,
        connectorType: conversation.connectorType,
        channelName: conversation.channelName,
        channelProfileId: conversation.channelProfileId,
        freeformAllowed: conversation.freeformAllowed,
        replyWindowExpiresAt: conversation.replyWindowExpiresAt,
        replyWindowReason: conversation.replyWindowReason,
      }];
    const seen = new Set();
    return source.map((route) => normalizeConversationRoute(route, conversation)).filter((route) => {
      const key = conversationRouteKey(route);
      if (!route.channelId || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function messageRoute(message, conversation = selectedConversation()) {
    if (!message || !conversation) return null;
    const routes = conversationRoutes(conversation);
    return routes.find((route) => route.channelId === message.channelId &&
      (!message.identityId || !route.identityId || route.identityId === message.identityId)) ||
      (message.channelId ? normalizeConversationRoute(message, conversation) : null);
  }

  function defaultConversationRoute(conversation) {
    const routes = conversationRoutes(conversation);
    const rawDefault = conversation?.defaultRoute && typeof conversation.defaultRoute === "object"
      ? normalizeConversationRoute(conversation.defaultRoute, conversation) : null;
    const defaultChannelId = rawDefault?.channelId || conversation?.defaultChannelId || conversation?.channelId || "";
    const defaultIdentityId = rawDefault?.identityId || conversation?.defaultIdentityId || conversation?.contactIdentityId || "";
    return routes.find((route) => route.channelId === defaultChannelId &&
      (!defaultIdentityId || !route.identityId || route.identityId === defaultIdentityId)) ||
      routes.filter((route) => route.enabled).sort((a, b) => new Date(b.lastInboundAt || 0) - new Date(a.lastInboundAt || 0))[0] ||
      routes[0] || null;
  }

  function selectedComposerRoute(conversation = selectedConversation()) {
    if (!conversation) return null;
    const replyMessage = state.replyingTo?.conversationId === conversation.conversationId
      ? selectedMessageById(state.replyingTo.messageId) || state.replyingTo.message : null;
    const replyRoute = messageRoute(replyMessage, conversation);
    if (replyRoute) return replyRoute;
    const selectedKey = state.composerRoutes.get(conversation.conversationId);
    return conversationRoutes(conversation).find((route) => conversationRouteKey(route) === selectedKey) ||
      defaultConversationRoute(conversation);
  }

  function promoteInboundConversationRoute(conversation, message) {
    if (!conversation || !message?.channelId) return;
    const expiresAt = new Date(new Date(message.timestamp).getTime() + 24 * 60 * 60 * 1000).toISOString();
    const inboundRoute = normalizeConversationRoute({
      ...message,
      lastInboundAt: message.timestamp,
      freeformAllowed: true,
      replyWindowExpiresAt: expiresAt,
      replyWindowReason: "",
    }, conversation);
    const routes = conversationRoutes(conversation);
    const key = conversationRouteKey(inboundRoute);
    const routeIndex = routes.findIndex((route) => conversationRouteKey(route) === key);
    if (routeIndex >= 0) routes[routeIndex] = { ...routes[routeIndex], ...inboundRoute };
    else routes.push(inboundRoute);
    conversation.routeOptions = routes;
    conversation.defaultRoute = inboundRoute;
    conversation.defaultChannelId = inboundRoute.channelId;
    conversation.defaultIdentityId = inboundRoute.identityId;
  }

  function normalizeConversation(raw) {
    const replyWindow = raw.replyWindow && typeof raw.replyWindow === "object" ? raw.replyWindow : {};
    const lastMessageObject = raw.lastMessage && typeof raw.lastMessage === "object" ? raw.lastMessage : null;
    const lastMessageType = String(raw.lastMessageType || lastMessageObject?.messageType || lastMessageObject?.attachment?.type || "")
      .trim().toLocaleLowerCase();
    const lastMessageText = lastMessageObject?.text || raw.lastMessageText || raw.preview ||
      (typeof raw.lastMessage === "string" ? raw.lastMessage : "");
    const lastMessage = conversationMessagePreview({
      ...lastMessageObject,
      text: lastMessageText,
      messageType: lastMessageType,
      attachment: lastMessageObject?.attachment || raw.lastMessageAttachment || raw.attachment || null,
    }) || "No messages yet";
    const normalized = {
      ...raw,
      conversationId: String(raw.conversationId || raw.id || ""),
      contactId: String(raw.contactId || raw.contact?.contactId || raw.contact?.id || ""),
      contactIdentityId: String(raw.contactIdentityId || raw.identityId || raw.contact?.identityId || ""),
      subject: raw.subject || raw.contactName || raw.displayName || raw.contact?.displayName || "Unknown contact",
      channelId: String(raw.channelId || raw.channel?.channelId || raw.channel?.id || "unknown"),
      connectorType: raw.connectorType || raw.channel?.connectorType || "",
      status: raw.status || "open",
      assignedTo: raw.assignedTo || raw.assignee || "Unassigned",
      unreadCount: Number(raw.unreadCount ?? raw.unread ?? 0),
      lastMessage: String(lastMessage),
      lastMessageType,
      lastMessageAt: raw.lastMessageAt || raw.updatedAt || raw.createdAt || new Date().toISOString(),
      channelProfileId: raw.channelProfileId || raw.contact?.channelProfileId || "",
      freeformAllowed: typeof raw.freeformAllowed === "boolean"
        ? raw.freeformAllowed
        : typeof replyWindow.freeformAllowed === "boolean" ? replyWindow.freeformAllowed : undefined,
      replyWindowExpiresAt: raw.replyWindowExpiresAt || replyWindow.expiresAt || "",
      replyWindowReason: raw.replyWindowReason || replyWindow.reason || "",
    };
    normalized.routeOptions = asItems(raw.routeOptions || raw.routes)
      .map((route) => normalizeConversationRoute(route, normalized));
    if (!normalized.routeOptions.length && normalized.channelId && normalized.channelId !== "unknown") {
      normalized.routeOptions = [normalizeConversationRoute({}, normalized)];
    }
    normalized.defaultRoute = raw.defaultRoute && typeof raw.defaultRoute === "object"
      ? normalizeConversationRoute(raw.defaultRoute, normalized) : null;
    normalized.defaultChannelId = String(raw.defaultChannelId || normalized.defaultRoute?.channelId || normalized.channelId || "");
    normalized.defaultIdentityId = String(raw.defaultIdentityId || normalized.defaultRoute?.identityId || normalized.contactIdentityId || "");
    return normalized;
  }

  function contactPlatformIds(contact = {}) {
    const source = contact.platformIds && typeof contact.platformIds === "object" ? contact.platformIds : {};
    const identities = asItems(contact.identities).map((identity, index) =>
      normalizeContactIdentity(identity, contact, index));
    return Object.fromEntries(Object.keys(identityPlatforms).map((platform) => {
      const direct = source[platform] ?? contact[`${platform}Id`] ?? "";
      const fallback = identities.find((identity) => identity.platform === platform)?.profileId || "";
      return [platform, String(direct || fallback).trim()];
    }));
  }

  function markConversationRealtimeMutation(conversationId) {
    if (!conversationId) return;
    state.realtimeRevision += 1;
    state.conversationRevisions.set(conversationId, state.realtimeRevision);
  }

  function mergeConversationSnapshots(fetchedConversations, revisionAtStart, { keepUnfetched = false } = {}) {
    const localById = new Map(state.conversations.map((conversation) => [conversation.conversationId, conversation]));
    const fetchedIds = new Set(fetchedConversations.map((conversation) => conversation.conversationId));
    const extras = state.conversations.filter((conversation) => {
      if (fetchedIds.has(conversation.conversationId)) return false;
      if (keepUnfetched) return true;
      return (state.conversationRevisions.get(conversation.conversationId) || 0) > revisionAtStart;
    });
    const merged = fetchedConversations.map((conversation) => {
      const local = localById.get(conversation.conversationId);
      const localRevision = state.conversationRevisions.get(conversation.conversationId) || 0;
      return local && localRevision > revisionAtStart ? { ...conversation, ...local } : conversation;
    });
    return [...extras, ...merged];
  }

  function appendConversationPage(items) {
    if (!items.length) return;
    const byId = new Map(state.conversations.map((conversation) => [conversation.conversationId, conversation]));
    items.forEach((conversation) => {
      if (!byId.has(conversation.conversationId)) byId.set(conversation.conversationId, conversation);
    });
    state.conversations = [...byId.values()];
  }

  function appendContactPage(items) {
    if (!items.length) return;
    state.contacts = mergeContactSnapshots(state.contacts, items);
  }

  function applyConversationPageMeta(nextCursor = "") {
    state.conversationNextCursor = String(nextCursor || "");
    state.conversationsLoadError = "";
  }

  function applyContactPageMeta({
    nextCursor = "",
    total = state.contactTotal,
    page = state.contactPage,
    pageSize = state.contactPageSize || CONTACT_PAGE_SIZE,
  } = {}) {
    state.contactNextCursor = String(nextCursor || "");
    const parsedTotal = Number(total);
    state.contactTotal = Number.isFinite(parsedTotal) && parsedTotal >= 0
      ? parsedTotal
      : Math.max(0, Number(state.contactTotal) || 0);
    state.contactPage = Math.max(1, Number(page) || 1);
    state.contactPageSize = Math.max(1, Number(pageSize) || CONTACT_PAGE_SIZE);
    state.contactsLoadError = "";
  }

  function resolveContactTotal(data, pageItems = []) {
    const raw = data?.total ?? data?.contactTotal;
    const parsed = Number(raw);
    const prior = Math.max(0, Number(state.contactTotal) || 0);
    const page = Math.max(1, Number(data?.page || state.contactPage) || 1);
    const pageSize = Math.max(1, Number(data?.pageSize || state.contactPageSize) || CONTACT_PAGE_SIZE);
    const hasMore = Boolean(data?.nextCursor || data?.contactNextCursor);
    if (Number.isFinite(parsed) && parsed > 0) return Math.max(parsed, pageItems.length ? ((page - 1) * pageSize) + pageItems.length : 0);
    if (Number.isFinite(parsed) && parsed === 0 && !pageItems.length && !hasMore) return 0;
    if (pageItems.length) {
      const minFromPage = ((page - 1) * pageSize) + pageItems.length;
      return Math.max(prior, minFromPage + (hasMore ? 1 : 0));
    }
    return prior;
  }

  function contactTotalPages() {
    const pageSize = Math.max(1, Number(state.contactPageSize) || CONTACT_PAGE_SIZE);
    const total = Math.max(0, Number(state.contactTotal) || 0);
    if (!total) return 1;
    return Math.max(1, Math.ceil(total / pageSize));
  }

  function contactHasNextPage() {
    if (state.contactNextCursor) return true;
    const total = Math.max(0, Number(state.contactTotal) || 0);
    if (!total) return false;
    return state.contactPage < contactTotalPages();
  }

  function normalizeContact(raw) {
    const identitySource = asItems(raw.identities);
    if (!identitySource.length && (raw.channelId || raw.channelProfileId || raw.identity || raw.email || raw.phone)) {
      const linkedChannel = (state.channels || []).find((item) => item.channelId === raw.channelId) || raw.channel || null;
      const inferredPlatform = connectorPlatform(
        raw.platform || raw.connectorType || linkedChannel?.connectorType || raw.channel?.connectorType
      ) || (raw.email && raw.email !== "—" ? "email" : "");
      identitySource.push({
        identityId: raw.identityId || raw.contactIdentityId,
        platform: inferredPlatform,
        channelId: raw.channelId,
        channelName: raw.channelName || linkedChannel?.name || raw.channel?.name,
        connectorType: raw.connectorType || linkedChannel?.connectorType || raw.channel?.connectorType,
        profileId: raw.channelProfileId || raw.identity || (raw.email !== "—" ? raw.email : "") || (raw.phone !== "—" ? raw.phone : ""),
        username: raw.username,
        phoneNumber: raw.phone !== "—" ? raw.phone : "",
        email: raw.email !== "—" ? raw.email : "",
        conversationId: raw.conversationId,
        lastMessageAt: raw.lastMessageAt,
        isPrimary: true,
      });
    }
    const flatIds = contactPlatformIds({ ...raw, identities: identitySource });
    Object.entries(flatIds).forEach(([platform, profileId]) => {
      if (!profileId || identitySource.some((identity) => connectorPlatform(identity.platform || identity.provider) === platform)) return;
      identitySource.push({ platform, profileId, channelProfileId: profileId });
    });
    const seenPlatforms = new Set();
    const identities = identitySource.map((identity, index) => normalizeContactIdentity(identity, raw, index))
      .filter((identity) => {
        if (seenPlatforms.has(identity.platform)) return false;
        seenPlatforms.add(identity.platform);
        return true;
      });
    if (identities.length && !identities.some((identity) => identity.isPrimary)) identities[0].isPrimary = true;
    const preferred = identities.find((identity) => identity.isPrimary) || identities[0] || null;
    const emailIdentity = identities.find((identity) => identity.platform === "email");
    const whatsappIdentity = identities.find((identity) => identity.platform === "whatsapp");
    return {
      ...raw,
      contactId: String(raw.contactId || raw.id || ""),
      displayName: raw.displayName || raw.name || "Unknown contact",
      identities,
      platformIds: Object.fromEntries(Object.keys(identityPlatforms).map((platform) => [
        platform,
        flatIds[platform] || identities.find((identity) => identity.platform === platform)?.profileId || "",
      ])),
      channelId: String(raw.channelId || preferred?.channelId || ""),
      channelName: raw.channelName || raw.channel?.name || preferred?.channelName || "",
      connectorType: raw.connectorType || raw.channel?.connectorType || preferred?.connectorType || preferred?.platform || "",
      channelProfileId: raw.channelProfileId || raw.identity || preferred?.profileId || "—",
      company: raw.company || "",
      channelEditable: raw.channelEditable !== false,
      email: (raw.email && raw.email !== "—" ? raw.email : emailIdentity?.profileId) || "—",
      phone: (raw.phone && raw.phone !== "—" ? raw.phone : whatsappIdentity?.phoneNumber) || "—",
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      status: raw.status || "active",
    };
  }

  function normalizeMessage(raw) {
    const replySource = raw?.reply && typeof raw.reply === "object" ? raw.reply : null;
    const templateSource = raw?.template && typeof raw.template === "object" ? raw.template : null;
    const template = templateSource ? {
      ...templateSource,
      buttons: Array.isArray(templateSource.buttons) ? templateSource.buttons.slice(0, 10).flatMap((button) => {
        if (!button || typeof button !== "object") return [];
        const text = String(button.text || button.label || "").trim().slice(0, 100);
        if (!text) return [];
        const type = String(button.type || "quick_reply").toLocaleLowerCase().slice(0, 40);
        const item = { text, type };
        if (type === "url") {
          const url = safeTemplateActionUrl(button.url);
          if (url) item.url = url;
        }
        return [item];
      }) : [],
    } : null;
    const reply = replySource ? {
      messageId: String(replySource.messageId || ""),
      channelMessageId: String(replySource.channelMessageId || replySource.providerMessageId || ""),
      direction: replySource.direction === "outbound" ? "outbound" : replySource.direction === "inbound" ? "inbound" : "",
      text: String(replySource.text || ""),
      messageType: String(replySource.messageType || "text"),
      attachment: replySource.attachment && typeof replySource.attachment === "object" ? {
        type: String(replySource.attachment.type || "document"),
        filename: String(replySource.attachment.filename || ""),
      } : null,
    } : null;
    const direction = raw.direction === "outbound"
      ? "outbound"
      : raw.direction === "internal"
        ? "internal"
        : "inbound";
    const eventSource = raw.event && typeof raw.event === "object" ? raw.event : null;
    return {
      ...raw,
      messageId: String(raw.messageId || raw.id || `message-${Date.now()}-${Math.random().toString(36).slice(2)}`),
      direction,
      messageType: String(raw.messageType || raw.type || "text"),
      text: raw.text || raw.body || raw.content || "",
      timestamp: raw.timestamp || raw.createdAt || raw.sentAt || new Date().toISOString(),
      status: raw.status || (direction === "outbound" ? "sent" : direction === "internal" ? "recorded" : "received"),
      senderName: raw.senderName || raw.sender || "",
      channelMessageId: raw.channelMessageId || raw.providerMessageId || "",
      channelId: String(raw.channelId || raw.route?.channelId || ""),
      identityId: String(raw.identityId || raw.contactIdentityId || raw.route?.identityId || ""),
      connectorType: String(raw.connectorType || raw.route?.connectorType || ""),
      channelName: String(raw.channelName || raw.route?.channelName || ""),
      channelProfileId: String(raw.channelProfileId || raw.profileId || raw.route?.channelProfileId || ""),
      error: String(raw.error || ""),
      statusHistory: normalizeMessageStatusHistory(raw.statusHistory || raw.delivery || null),
      template,
      reply,
      event: direction === "internal" ? {
        type: String(eventSource?.type || eventSource?.event || raw.messageType || "event"),
        assignedTo: String(eventSource?.assignedTo || ""),
        assignedToName: String(eventSource?.assignedToName || ""),
        assignedBy: String(eventSource?.assignedBy || ""),
        assignedByName: String(eventSource?.assignedByName || ""),
        actor: String(eventSource?.actor || eventSource?.assignedBy || ""),
        actorName: String(eventSource?.actorName || eventSource?.assignedByName || eventSource?.assignedToName || ""),
      } : null,
    };
  }

  function normalizeMessageStatusHistory(value) {
    if (!value || typeof value !== "object") return null;
    const next = {};
    [
      ["sentAt", value.sentAt || value.sent_at || value.createdAt],
      ["deliveredAt", value.deliveredAt || value.delivered_at],
      ["readAt", value.readAt || value.read_at || value.seenAt || value.seen_at],
      ["failedAt", value.failedAt || value.failed_at],
      ["updatedAt", value.updatedAt || value.updated_at],
    ].forEach(([key, raw]) => {
      const text = String(raw || "").trim();
      if (text) next[key] = text;
    });
    return Object.keys(next).length ? next : null;
  }

  function resolveMessageStatusHistory(message) {
    const history = normalizeMessageStatusHistory(message?.statusHistory || null) || {};
    const status = String(message?.status || "").toLocaleLowerCase();
    // Older outbound rows may lack webhook timestamps; fall back to message time as Sent.
    if (!history.sentAt && message?.timestamp &&
        ["submitted", "accepted", "sent", "delivered", "read", "seen", "failed", "error"].includes(status)) {
      history.sentAt = message.timestamp;
    }
    return Object.keys(history).length ? history : null;
  }

  function messageStatusHistoryEntries(message) {
    const history = resolveMessageStatusHistory(message);
    if (!history) return [];
    // Only include statuses that have a real timestamp — never blank rows.
    return [
      ["Sent", history.sentAt],
      ["Delivered", history.deliveredAt],
      ["Seen", history.readAt],
      ["Failed", history.failedAt],
    ].flatMap(([label, value]) => {
      const when = formatStatusHistoryTime(value);
      return when ? [{ label, when }] : [];
    });
  }

  function messageStatusHistoryTitle(message) {
    return messageStatusHistoryEntries(message)
      .map((entry) => `${entry.label}: ${entry.when}`)
      .join("\n");
  }

  function outboundDeliveryStatus(value) {
    const status = String(value || "sent").toLocaleLowerCase();
    if (status === "failed" || status === "error") return { label: "Failed", className: "message-failed" };
    if (status === "read" || status === "seen") return { label: "Read ✓✓", className: "delivery-status is-read" };
    if (status === "delivered") return { label: "Delivered ✓✓", className: "delivery-status is-delivered" };
    if (status === "retrying") return { label: "Retrying", className: "delivery-status is-pending" };
    if (status === "pending" || status === "queued") return { label: "Pending", className: "delivery-status is-pending" };
    if (status === "submitted" || status === "accepted") return { label: "Submitted ✓", className: "delivery-status is-sent" };
    return { label: "Sent ✓", className: "delivery-status is-sent" };
  }

  function mergeOutboundMessageStatus(currentValue, incomingValue) {
    const current = String(currentValue || "").toLocaleLowerCase();
    const incoming = String(incomingValue || "").toLocaleLowerCase();
    if (!incoming) return currentValue || "";
    if (!current || current === incoming) return incomingValue;
    const failures = new Set(["failed", "error"]);
    if (failures.has(incoming)) return incomingValue;
    // A retry is the only normal transition out of a recorded failure. Once it
    // starts, later provider states can advance through the ranked lifecycle.
    if (failures.has(current)) return incoming === "retrying" ? incomingValue : currentValue;
    const ranks = {
      pending: 0, queued: 0,
      retrying: 1,
      submitted: 2, accepted: 2,
      sent: 3,
      delivered: 4,
      read: 5, seen: 5,
    };
    const currentRank = ranks[current];
    const incomingRank = ranks[incoming];
    if (currentRank !== undefined && incomingRank !== undefined && incomingRank < currentRank) return currentValue;
    return incomingValue;
  }

  function mergeMessageSnapshots(cachedMessages = [], fetchedMessages = []) {
    const merged = new Map(fetchedMessages.map((message) => [message.messageId, message]));
    for (const cached of cachedMessages || []) {
      const fetched = merged.get(cached.messageId);
      if (!fetched) {
        merged.set(cached.messageId, cached);
        continue;
      }
      const combined = { ...cached, ...fetched };
      if (cached.direction === "outbound" || fetched.direction === "outbound") {
        combined.status = mergeOutboundMessageStatus(cached.status, fetched.status);
      }
      combined.channelMessageId = fetched.channelMessageId || cached.channelMessageId || "";
      combined.reply = fetched.reply || cached.reply || null;
      combined.attachment = fetched.attachment || cached.attachment;
      // Keep live outbound attribution if a refresh omits or blanks senderName.
      combined.senderName = fetched.senderName || cached.senderName || "";
      combined.statusHistory = mergeMessageStatusHistory(cached.statusHistory, fetched.statusHistory);
      merged.set(cached.messageId, combined);
    }
    return [...merged.values()];
  }

  function mergeMessageStatusHistory(cached, fetched) {
    const left = normalizeMessageStatusHistory(cached) || {};
    const right = normalizeMessageStatusHistory(fetched) || {};
    const next = { ...left };
    for (const key of ["sentAt", "deliveredAt", "readAt", "failedAt", "updatedAt"]) {
      if (right[key]) next[key] = right[key];
    }
    return Object.keys(next).length ? next : null;
  }

  function updateRenderedMessageStatus(message) {
    if (!message?.messageId || message.direction !== "outbound") return false;
    const row = document.querySelector(`#messageThread .message-row[data-message-id="${CSS.escape(message.messageId)}"]`);
    const status = row?.querySelector(".delivery-status, .message-failed");
    if (!status) return false;
    const delivery = outboundDeliveryStatus(message.status);
    status.className = delivery.className;
    status.textContent = delivery.label;
    const errorText = String(message.error || "").trim();
    const historyTitle = messageStatusHistoryTitle(message);
    status.title = errorText
      ? (historyTitle ? `${historyTitle}\nFailed: ${errorText}` : `Failed: ${errorText}`)
      : (historyTitle || `Message status: ${delivery.label.replace(/\s*[✓]+$/, "")}`);
    status.setAttribute("aria-label", status.title.replace(/\n/g, "; "));
    syncMessageStatusInfoButton(row, message);
    return true;
  }

  function syncMessageStatusInfoButton(row, message) {
    const foot = row?.querySelector(".message-foot");
    if (!foot) return;
    const statusHost = foot.querySelector(".message-foot-status") || foot;
    let info = foot.querySelector(".message-status-info");
    const entries = messageStatusHistoryEntries(message);
    if (!entries.length) {
      info?.remove();
      if (state.messageStatusMenu?.messageId === message.messageId) closeMessageStatusMenu();
      return;
    }
    if (!info) {
      info = element("button", "message-status-info", "ⓘ");
      info.type = "button";
      info.dataset.action = "toggle-message-status-history";
      info.dataset.messageId = message.messageId;
      const status = statusHost.querySelector(".delivery-status, .message-failed");
      if (status) statusHost.insertBefore(info, status);
      else statusHost.append(info);
    }
    info.dataset.messageId = message.messageId;
    info.setAttribute("aria-label", "Message status history");
    info.title = "Status history";
    if (state.messageStatusMenu?.messageId === message.messageId) {
      renderMessageStatusMenuContent(state.messageStatusMenu.menu, entries);
      positionMessageStatusMenu();
    }
  }

  function deriveContacts(conversations) {
    const byId = new Map();
    conversations.forEach((conversation) => {
      const key = conversation.contactId || `conversation:${conversation.conversationId}`;
      const existing = byId.get(key) || {
        contactId: key,
        displayName: conversation.subject,
        email: conversation.email || "—",
        phone: conversation.phone || "—",
        tags: conversation.tags || [],
        status: conversation.status === "closed" ? "inactive" : "active",
        identities: [],
      };
      const identityKey = conversation.contactIdentityId ||
        `legacy:${key}:${conversation.channelId}:${conversation.channelProfileId || "profile"}`;
      let identity = existing.identities.find((item) => item.identityId === identityKey);
      if (!identity) {
        identity = {
          identityId: identityKey,
          platform: connectorPlatform(conversation.connectorType || channelFor(conversation.channelId).connectorType),
          profileId: conversation.channelProfileId || "",
          channelProfileId: conversation.channelProfileId || "",
          isPrimary: existing.identities.length === 0,
          bindings: [],
        };
        existing.identities.push(identity);
      }
      identity.bindings.push({
        channelId: conversation.channelId,
        channelName: conversation.channelName || channelFor(conversation.channelId).name,
        connectorType: conversation.connectorType || channelFor(conversation.channelId).connectorType,
        channelProfileId: conversation.channelProfileId || "",
        conversationId: conversation.conversationId,
        conversationStatus: conversation.status,
        lastUsedAt: conversation.lastMessageAt,
        eligible: true,
      });
      byId.set(key, existing);
    });
    return [...byId.values()].map(normalizeContact);
  }

  function mergeContactSnapshots(existingContacts = [], incomingContacts = []) {
    const byId = new Map(existingContacts.map((contact) => [contact.contactId, contact]));
    incomingContacts.forEach((contact) => {
      const key = contact.contactId;
      if (!key) return;
      byId.set(key, byId.has(key) ? { ...byId.get(key), ...contact } : contact);
    });
    return [...byId.values()];
  }

  async function loadAll({ preserveSelection = true } = {}) {
    state.loading = true;
    state.conversationsLoadingMore = false;
    state.conversationsSearching = false;
    state.conversationObserverPaused = false;
    state.contactsLoadingMore = false;
    renderConversationList();
    try {
      const realtimeRevisionAtStart = state.realtimeRevision;
      const data = await state.api.bootstrap();
      if (data.me) {
        state.currentUser = normalizeAuth(data.me);
        state.workspace = state.currentUser.workspace || state.workspace;
        renderCurrentUser();
        applyPermissions();
      }
      if (data.workspace) {
        state.workspaceProfile = normalizeWorkspaceProfile(data.workspace);
        state.workspaceProfileLoaded = true;
        if (state.route === "workspace") renderWorkspaceProfile();
        else updateWorkspaceIdentity(state.workspaceProfile);
      }
      state.channels = asItems(data.channels).map(normalizeChannel);
      if (data.whatsappEmbeddedSignup && typeof data.whatsappEmbeddedSignup === "object") {
        state.whatsappEmbeddedSignup = data.whatsappEmbeddedSignup;
      }
      if (data.instagramLogin && typeof data.instagramLogin === "object") {
        state.instagramLogin = data.instagramLogin;
      }
      if (data.messengerLogin && typeof data.messengerLogin === "object") {
        state.messengerLogin = data.messengerLogin;
      }
      if (data.tags) state.workspaceTags = normalizeWorkspaceTags(data.tags);
      const searchQuery = state.search.trim();
      state.conversationSearchActive = Boolean(searchQuery);
      if (searchQuery) {
        // Bootstrap has no `q`. Keep an empty shell and re-run the search catalogue
        // after loadAll so a full reload cannot paint unrelated chats over the query.
        state.conversations = [];
        applyConversationPageMeta("");
      } else {
        const fetchedConversations = asItems(data.conversations).map(normalizeConversation);
        // Full reload replaces the catalogue; keep only live mutations newer than this fetch.
        state.conversations = mergeConversationSnapshots(fetchedConversations, realtimeRevisionAtStart);
        applyConversationPageMeta(data.conversationNextCursor);
      }
      const fetchedContacts = asItems(data.contacts).map(normalizeContact);
      state.contacts = fetchedContacts;
      applyContactPageMeta({
        nextCursor: data.contactNextCursor,
        total: resolveContactTotal(data, fetchedContacts),
        page: data.contactPage || 1,
        pageSize: data.contactPageSize || CONTACT_PAGE_SIZE,
      });
      if (!state.contacts.length) state.contacts = deriveContacts(state.conversations);
      if (!preserveSelection || !state.conversations.some((item) => item.conversationId === state.selectedConversationId)) {
        state.selectedConversationId = null;
      }
      renderAll();
      if (state.selectedConversationId) await selectConversation(state.selectedConversationId, { markRead: false, updateUrl: false });
      if (searchQuery) await refreshInboxCatalogue({ reset: true });
      if (contactListFiltersActive()) { state.contactListCatalogueAt = 0; await loadContactsPage(1); }
    } catch (error) {
      state.conversations = [];
      applyConversationPageMeta("");
      applyContactPageMeta({ nextCursor: "", total: 0, page: 1, pageSize: CONTACT_PAGE_SIZE });
      renderAll();
      setConnectionState("error");
      showToast("Unable to load the workspace", error.message, true);
    } finally {
      state.loading = false;
      renderConversationList();
    }
  }

  async function reconcileWorkspace({ includeSelectedMessages = true } = {}) {
    if (!state.api || state.api.isDemo || state.authStatus !== "authenticated") return;
    if (state.reconcilePromise) return state.reconcilePromise;
    // Soft sync: never flip the inbox into a full loading skeleton, and pause
    // the infinite-scroll observer so a re-render does not auto-fetch page 2+.
    state.conversationObserverPaused = true;
    state.reconcilePromise = (async () => {
      const selectedId = state.selectedConversationId;
      const realtimeRevisionAtStart = state.realtimeRevision;
      const thread = $("messageThread");
      const distanceFromBottom = thread.scrollHeight - thread.scrollTop - thread.clientHeight;
      const wasNearBottom = distanceFromBottom < 90;
      const previousScrollTop = thread.scrollTop;
      const [data, messageData] = await Promise.all([
        state.api.bootstrap(),
        selectedId && includeSelectedMessages ? state.api.getMessages(selectedId).catch(() => null) : Promise.resolve(null),
      ]);
      if (data.me) {
        state.currentUser = normalizeAuth(data.me);
        state.workspace = state.currentUser.workspace || state.workspace;
        renderCurrentUser();
        applyPermissions();
      }
      if (data.workspace) {
        state.workspaceProfile = normalizeWorkspaceProfile(data.workspace);
        state.workspaceProfileLoaded = true;
        if (state.route === "workspace") renderWorkspaceProfile();
        else updateWorkspaceIdentity(state.workspaceProfile);
      }
      state.channels = asItems(data.channels).map(normalizeChannel);
      if (data.whatsappEmbeddedSignup && typeof data.whatsappEmbeddedSignup === "object") {
        state.whatsappEmbeddedSignup = data.whatsappEmbeddedSignup;
      }
      if (data.instagramLogin && typeof data.instagramLogin === "object") {
        state.instagramLogin = data.instagramLogin;
      }
      if (data.messengerLogin && typeof data.messengerLogin === "object") {
        state.messengerLogin = data.messengerLogin;
      }
      if (data.tags) state.workspaceTags = normalizeWorkspaceTags(data.tags);
      // Bootstrap has no search `q`. Never merge that unfiltered first page over an
      // active conversation search — that is what reintroduces unrelated chats.
      if (!inboxSearchActive()) {
        const fetchedConversations = asItems(data.conversations).map(normalizeConversation);
        // Soft reconcile only refreshes the first catalogue page. Always keep rows
        // already loaded (infinite-scroll pages and deep-linked chats) so a focus /
        // pageshow refresh cannot blank the open conversation while the URL stays.
        state.conversations = mergeConversationSnapshots(fetchedConversations, realtimeRevisionAtStart, {
          keepUnfetched: true,
        });
        if (data.conversationNextCursor !== undefined) {
          applyConversationPageMeta(data.conversationNextCursor || state.conversationNextCursor);
        }
      }
      const fetchedContacts = asItems(data.contacts).map(normalizeContact);
      const resolvedTotal = resolveContactTotal(data, fetchedContacts);
      // Contacts are page-backed; only replace rows when viewing page 1 with no search.
      if (!contactListFiltersActive() && !state.contactSearch.trim() && state.contactPage <= 1 && !state.contactsLoadingMore) {
        state.contacts = fetchedContacts;
        applyContactPageMeta({
          nextCursor: data.contactNextCursor,
          total: resolvedTotal,
          page: data.contactPage || 1,
          pageSize: data.contactPageSize || CONTACT_PAGE_SIZE,
        });
      } else if (!contactListFiltersActive() && Number.isFinite(Number(data.contactTotal))) {
        state.contactTotal = Math.max(0, Number(data.contactTotal));
      }
      if (!contactListFiltersActive() && !state.contacts.length && !state.contactSearch.trim()) {
        state.contacts = deriveContacts(state.conversations);
      }
      const activeSelectedId = state.selectedConversationId;
      const selectionUnchanged = activeSelectedId === selectedId;
      // A reconnect has no event replay. Cached histories that were not refreshed here
      // must be fetched again when opened or they can hide messages received while the
      // browser was suspended.
      for (const cachedConversationId of state.messages.keys()) {
        if (cachedConversationId !== activeSelectedId) state.messages.delete(cachedConversationId);
      }
      const selectedConversation = state.conversations.find((item) => item.conversationId === activeSelectedId);
      if (selectionUnchanged && activeSelectedId && !selectedConversation) {
        // Deep links and address-bar reloads must not leave a chat URL pointing at
        // an empty inbox shell. Recover via the route helper, which updates the hash
        // only when the conversation is truly gone.
        const routedId = parseAppHash().conversationId;
        if (routedId === activeSelectedId) {
          state.pendingConversationId = activeSelectedId;
          await openPendingConversation({ refreshIfMissing: true });
        } else {
          clearSelectedConversation({ updateUrl: false });
        }
      } else if (selectedConversation) {
        // Do not auto-dismiss pending/closed chats here. Soft reconcile runs on
        // focus/pageshow and would kick deep-linked or Closed-filter threads back
        // to the empty inbox while leaving #inbox/<id> in the URL. Live status
        // transitions still clear via conversation.updated / the status control.
        const shouldMarkRead = selectedConversation.unreadCount > 0 &&
          isConversationActivelyViewed(activeSelectedId);
        if (shouldMarkRead) selectedConversation.unreadCount = 0;
        if (selectionUnchanged && messageData) {
          const fetchedMessages = asItems(messageData).map(normalizeMessage);
          state.messages.set(activeSelectedId, mergeMessageSnapshots(state.messages.get(activeSelectedId), fetchedMessages));
          if (typeof messageData.freeformAllowed === "boolean") selectedConversation.freeformAllowed = messageData.freeformAllowed;
          if (messageData.replyWindowExpiresAt) selectedConversation.replyWindowExpiresAt = messageData.replyWindowExpiresAt;
          if (messageData.replyWindowReason) selectedConversation.replyWindowReason = messageData.replyWindowReason;
        }
        if (shouldMarkRead) state.api.updateConversation(activeSelectedId, { markRead: true }).catch(() => {});
      }
      renderAll();
      if (selectedConversation && selectionUnchanged && state.selectedConversationId === selectedId) {
        thread.scrollTop = wasNearBottom ? thread.scrollHeight : Math.min(previousScrollTop, Math.max(0, thread.scrollHeight - thread.clientHeight));
      }
    })().catch((error) => {
      console.warn("Realtime reconciliation failed", error);
    }).finally(() => {
      state.reconcilePromise = null;
    });
    return state.reconcilePromise;
  }

  function renderAll() {
    renderConversationList();
    renderCounts();
    renderContacts();
    renderChannels();
    populateAssigneeSelect();
    if (hasPermission("developer.manage")) renderApiKeys();
    renderNotificationSetting();
    renderSelectedConversation();
  }

  function renderCounts() {
    const conversations = unifiedConversations();
    const open = conversations.filter((item) => item.status !== "closed").length;
    const closed = conversations.filter((item) => item.status === "closed").length;
    const unread = conversations.filter((item) => item.unreadCount > 0).length;
    const unassigned = conversations.filter((item) => !item.assignedTo || item.assignedTo === "Unassigned").length;
    const counts = { all: conversations.length, unassigned, open, unread, closed };
    Object.entries(counts).forEach(([filter, count]) => {
      document.querySelectorAll(`[data-filter-count="${filter}"]`).forEach((node) => { node.textContent = String(count); });
    });
    $("sidebarUnread").textContent = unread ? String(unread) : "";
    $("conversationSummary").textContent = `${open} active · ${unread} unread`;
    renderConversationFilterControls();
  }

  const conversationFilterOptions = ["unassigned", "open", "unread", "closed"];
  const conversationFilterLabels = {
    unassigned: "Unassigned", open: "Open", unread: "Unread", closed: "Closed",
  };

  function isAllConversationFilters(selected = state.filters) {
    return conversationFilterOptions.every((filter) => selected.has(filter));
  }

  function selectAllConversationFilters() {
    state.filters = new Set(conversationFilterOptions);
  }

  function clearConversationFilters() {
    clearDeepLinkedConversationList();
    state.filters = new Set();
  }

  function enterDeepLinkedConversationList(conversationId) {
    if (!validConversationId(conversationId)) return;
    state.inboxFocusConversationId = conversationId;
    state.search = "";
    state.conversationSearchActive = false;
    state.searchMessageHits = new Map();
    const searchInput = $("conversationSearch");
    if (searchInput) searchInput.value = "";
    // Direct visits keep the solo chat visible without any filter chips selected.
    state.filters = new Set();
  }

  function clearDeepLinkedConversationList() {
    state.inboxFocusConversationId = null;
  }

  function renderConversationFilterControls() {
    const selected = state.filters;
    const showingAll = isAllConversationFilters(selected);
    const showingNone = selected.size === 0;
    const activeLabels = [...selected].map((filter) => conversationFilterLabels[filter]).filter(Boolean);
    $("conversationFilterSummary").textContent = showingAll
      ? "All conversations"
      : showingNone ? "None" : activeLabels.join(" · ");
    $("conversationFilterCount").textContent = String(showingAll ? conversationFilterOptions.length : selected.size);
    $("conversationFilterCount").hidden = showingAll || showingNone;
    document.querySelectorAll("[data-conversation-filter-option]").forEach((input) => {
      input.checked = input.value === "all" ? showingAll : selected.has(input.value);
    });
    document.querySelectorAll("#conversationFilters [data-filter]").forEach((button) => {
      button.classList.toggle(
        "is-active",
        button.dataset.filter === "all" ? showingAll : selected.has(button.dataset.filter),
      );
      button.setAttribute("aria-pressed", String(button.classList.contains("is-active")));
    });
  }

  function toggleConversationFilter(filter) {
    clearDeepLinkedConversationList();
    if (filter === "all") {
      // Second click on All conversations clears every chip, same as None.
      if (isAllConversationFilters()) clearConversationFilters();
      else selectAllConversationFilters();
    } else if (isAllConversationFilters()) {
      state.filters = new Set(conversationFilterOptions.filter((item) => item !== filter));
    } else if (state.filters.has(filter)) state.filters.delete(filter);
    else {
      state.filters.add(filter);
      if (isAllConversationFilters()) selectAllConversationFilters();
    }
    renderConversationFilterControls();
    renderConversationList();
  }

  function toggleConversationFilterMenu(force = null, { restoreFocus = false } = {}) {
    const menu = $("conversationFilterMenu");
    const trigger = $("conversationFilterToggle");
    const open = force === null ? menu.hidden : Boolean(force);
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
    if (open) menu.querySelector("[data-conversation-filter-option]")?.focus();
    else if (restoreFocus) trigger.focus();
  }

  function closeConversationFilterMenu(options = {}) {
    if (!$("conversationFilterMenu").hidden) toggleConversationFilterMenu(false, options);
  }

  function filteredConversations() {
    const viewScope = chatPermissionScope("view");
    if (state.inboxFocusConversationId) {
      return unifiedConversations()
        .filter((item) => item.conversationId === state.inboxFocusConversationId)
        .filter((item) => viewScope !== "assigned" || isAssignedToCurrentUser(item))
        .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
    }
    const selected = state.filters;
    const searchActive = Boolean(state.search.trim() || state.conversationSearchActive);
    // Filters=None hides the catalogue, but an active search still shows server hits.
    if (viewScope === "none" || (selected.size === 0 && !searchActive)) return [];
    const showingAll = searchActive || selected.size === 0 || isAllConversationFilters(selected);
    const statusFilters = showingAll ? [] : ["open", "closed"].filter((filter) => selected.has(filter));
    const unassignedOnly = !showingAll && selected.has("unassigned");
    // Text search is server-side (`refreshInboxCatalogue` / load-more with q).
    return unifiedConversations()
      .filter((item) => {
        if (viewScope === "assigned" && !isAssignedToCurrentUser(item)) return false;
        if (statusFilters.length && !statusFilters.some((filter) => filter === "open" ? item.status !== "closed" : item.status === "closed")) return false;
        if (unassignedOnly && item.assignedTo && item.assignedTo !== "Unassigned") return false;
        if (!showingAll && selected.has("unread") && item.unreadCount <= 0) return false;
        return true;
      })
      .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
  }

  function unifiedConversations() {
    const groups = new Map();
    state.conversations.forEach((conversation) => {
      const key = conversation.contactId || `conversation:${conversation.conversationId}`;
      const group = groups.get(key);
      if (!group) {
        groups.set(key, { ...conversation, routeOptions: conversationRoutes(conversation) });
        return;
      }
      const conversationIsNewer = new Date(conversation.lastMessageAt || 0) > new Date(group.lastMessageAt || 0);
      const primary = conversationIsNewer ? conversation : group;
      const routes = [...conversationRoutes(group), ...conversationRoutes(conversation)];
      const routeMap = new Map(routes.map((route) => [conversationRouteKey(route), route]));
      groups.set(key, {
        ...group,
        ...primary,
        unreadCount: Number(group.unreadCount || 0) + Number(conversation.unreadCount || 0),
        routeOptions: [...routeMap.values()],
      });
    });
    return [...groups.values()];
  }

  function renderConversationList() {
    const host = $("conversationList");
    disconnectConversationListObserver();
    host.replaceChildren();
    if (state.loading) {
      const template = $("conversationSkeleton");
      for (let index = 0; index < 6; index += 1) host.append(template.content.cloneNode(true));
      return;
    }
    const items = filteredConversations();
    if (!items.length) {
      const empty = element("div", "empty-list");
      if (state.conversationsSearching) {
        empty.textContent = "Searching conversations…";
      } else if (state.conversationsLoadError && state.conversationSearchActive) {
        empty.textContent = state.conversationsLoadError;
      } else {
        empty.textContent = state.search.trim()
          ? "No conversations match your search."
          : "No conversations in this view.";
      }
      host.append(empty);
      // Keep paging when filters hide the current page but more server pages remain.
      if (!state.inboxFocusConversationId
        && !state.conversationsSearching
        && state.conversationNextCursor
        && (state.conversationsLoadError || !state.search.trim())) {
        appendConversationLoadSentinel(host);
      }
      return;
    }

    items.forEach((conversation, index) => {
      const selected = state.inboxSelectMode
        ? state.selectedConversationIds.has(conversation.conversationId)
        : conversation.conversationId === state.selectedConversationId;
      const row = element(state.inboxSelectMode ? "div" : "button", "conversation-item");
      if (!state.inboxSelectMode) row.type = "button";
      else row.classList.add("is-select-mode");
      row.dataset.conversationId = conversation.conversationId;
      row.setAttribute("role", "listitem");
      row.classList.toggle("is-selected", !state.inboxSelectMode && selected);
      row.classList.toggle("is-checked", state.inboxSelectMode && selected);
      row.setAttribute("aria-label", state.inboxSelectMode
        ? `${selected ? "Deselect" : "Select"} ${conversation.subject}`
        : `${conversation.subject}, ${conversation.unreadCount} unread messages`);

      if (state.inboxSelectMode) {
        const check = document.createElement("input");
        check.type = "checkbox";
        check.className = "conversation-select-check";
        check.checked = selected;
        check.tabIndex = -1;
        check.setAttribute("aria-hidden", "true");
        row.append(check);
      }

      const avatarWrap = element("span", "conversation-avatar");
      const avatar = element("span", "avatar", initials(conversation.subject));
      const palette = avatarPalettes[index % avatarPalettes.length];
      avatar.style.setProperty("--avatar-bg", palette[0]);
      avatar.style.setProperty("--avatar-fg", palette[1]);
      avatarWrap.append(avatar);

      const copy = element("span", "conversation-copy");
      const nameRow = element("span", "conversation-name-row");
      nameRow.append(element("strong", "", conversation.subject));
      if (conversation.priority === "high") nameRow.append(element("i", "priority-mark"));
      const preview = element("span", "conversation-preview");
      const previewConnector = conversationPreviewConnectorType(conversation);
      if (previewConnector) {
        preview.append(providerLogo(previewConnector, "conversation-preview-logo"));
      }
      preview.append(element("span", "conversation-preview-text", conversationPreviewText(
        conversation.lastMessage, conversation.lastMessageType, conversation,
      )));
      copy.append(nameRow, preview);

      const side = element("span", "conversation-side");
      side.append(element("span", "conversation-time", relativeTime(conversation.lastMessageAt)));
      if (conversation.unreadCount > 0) side.append(element("span", "unread-badge", conversation.unreadCount > 99 ? "99+" : String(conversation.unreadCount)));
      row.append(avatarWrap, copy, side);
      host.append(row);
    });
    renderInboxBulkBar(items);
    if (!state.inboxFocusConversationId
      && !state.conversationsSearching
      && (state.conversationNextCursor || state.conversationsLoadingMore || state.conversationsLoadError)) {
      appendConversationLoadSentinel(host);
    }
  }

  function visibleConversationIds(items = filteredConversations()) {
    return items.map((item) => String(item.conversationId || "")).filter(Boolean);
  }

  function renderInboxBulkBar(items = filteredConversations()) {
    const bar = $("inboxBulkBar");
    const toggle = $("inboxSelectToggle");
    const selectAll = $("inboxSelectAll");
    const countNode = $("inboxSelectedCount");
    const closeButton = $("inboxBulkClose");
    const deleteButton = $("inboxBulkDelete");
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(state.inboxSelectMode));
      toggle.classList.toggle("is-active", state.inboxSelectMode);
    }
    if (!bar) return;
    bar.hidden = !state.inboxSelectMode;
    if (!state.inboxSelectMode) return;
    const knownIds = new Set(state.conversations.map((item) => item.conversationId));
    if ([...state.selectedConversationIds].some((id) => !knownIds.has(id))) {
      state.selectedConversationIds = new Set([...state.selectedConversationIds].filter((id) => knownIds.has(id)));
    }
    const visibleIds = visibleConversationIds(items);
    const selectedVisible = visibleIds.filter((id) => state.selectedConversationIds.has(id));
    const selectedCount = state.selectedConversationIds.size;
    const allSelected = visibleIds.length > 0 && selectedVisible.length === visibleIds.length;
    if (selectAll) {
      selectAll.disabled = state.bulkActionBusy || !visibleIds.length;
      selectAll.checked = allSelected;
      selectAll.indeterminate = false;
      selectAll.setAttribute("aria-checked", allSelected ? "true" : selectedVisible.length ? "mixed" : "false");
    }
    const selectAllLabel = selectAll?.closest("label");
    if (selectAllLabel) {
      const copy = selectAllLabel.querySelector("span");
      if (copy) copy.textContent = allSelected ? "Clear all" : "Select all";
    }
    if (countNode) countNode.textContent = selectedCount === 1 ? "1 selected" : `${selectedCount} selected`;
    if (closeButton) closeButton.disabled = state.bulkActionBusy || !selectedCount;
    if (deleteButton) {
      deleteButton.hidden = !hasPermission("chats.delete");
      deleteButton.disabled = state.bulkActionBusy || !selectedCount || !hasPermission("chats.delete");
    }
  }

  function toggleInboxSelectAll() {
    if (state.bulkActionBusy) return;
    const visibleIds = visibleConversationIds();
    if (!visibleIds.length) return;
    const allSelected = visibleIds.every((id) => state.selectedConversationIds.has(id));
    setInboxSelectAll(!allSelected);
  }

  function setInboxSelectMode(enabled) {
    state.inboxSelectMode = Boolean(enabled);
    if (!state.inboxSelectMode) state.selectedConversationIds = new Set();
    renderConversationList();
  }

  function toggleConversationSelection(conversationId, force) {
    if (!conversationId || !state.inboxSelectMode) return;
    const next = new Set(state.selectedConversationIds);
    const shouldSelect = force === undefined ? !next.has(conversationId) : Boolean(force);
    if (shouldSelect) next.add(conversationId);
    else next.delete(conversationId);
    state.selectedConversationIds = next;
    renderConversationList();
  }

  function setInboxSelectAll(checked) {
    const visibleIds = visibleConversationIds();
    const next = new Set(state.selectedConversationIds);
    visibleIds.forEach((id) => {
      if (checked) next.add(id);
      else next.delete(id);
    });
    state.selectedConversationIds = next;
    renderConversationList();
  }

  function appendConversationLoadSentinel(host) {
    const sentinel = element("div", "conversation-load-more");
    sentinel.id = "conversationLoadMore";
    if (state.conversationsLoadError) {
      const retry = element("button", "secondary-button compact-button", "Retry loading");
      retry.type = "button";
      retry.dataset.action = "load-more-conversations";
      sentinel.append(retry, element("span", "subtle", state.conversationsLoadError));
      host.append(sentinel);
      return;
    }
    if (state.conversationsLoadingMore) {
      sentinel.append(element("span", "subtle", "Loading more…"));
      host.append(sentinel);
      return;
    }
    if (!state.conversationNextCursor) return;
    const probe = element("div", "conversation-load-sentinel");
    probe.setAttribute("aria-hidden", "true");
    sentinel.append(probe);
    host.append(sentinel);
    observeConversationListSentinel(probe);
    queueConversationListFill();
  }

  function disconnectConversationListObserver() {
    state.conversationListObserver?.disconnect();
    state.conversationListObserver = null;
  }

  function queueConversationListFill() {
    window.requestAnimationFrame(() => {
      const root = $("conversationList");
      if (!root || state.conversationObserverPaused) return;
      if (!state.conversationNextCursor) return;
      if (state.loading || state.conversationsSearching || state.conversationsLoadingMore) return;
      // Short / filtered lists may not scroll; keep fetching until the pane can scroll.
      if (root.scrollHeight <= root.clientHeight + 4) loadMoreConversations();
    });
  }

  function observeConversationListSentinel(probe) {
    disconnectConversationListObserver();
    const root = $("conversationList");
    if (!root || !probe || typeof IntersectionObserver !== "function") return;
    state.conversationListObserver = new IntersectionObserver((entries) => {
      if (state.conversationObserverPaused) return;
      if (state.loading || state.conversationsSearching || state.conversationsLoadingMore) return;
      if (entries.some((entry) => entry.isIntersecting)) loadMoreConversations();
    }, { root, rootMargin: "80px 0px" });
    state.conversationListObserver.observe(probe);
  }

  async function loadMoreConversations() {
    if (!state.api || state.loading || state.conversationsSearching || state.conversationsLoadingMore || !state.conversationNextCursor) return;
    state.conversationsLoadingMore = true;
    state.conversationsLoadError = "";
    renderConversationList();
    try {
      const data = await state.api.listConversations({
        cursor: state.conversationNextCursor,
        limit: CONVERSATION_PAGE_SIZE,
        q: state.search.trim(),
      });
      appendConversationPage(asItems(data.items || data).map(normalizeConversation));
      applyConversationPageMeta(data.nextCursor);
    } catch (error) {
      state.conversationsLoadError = error.message || "Could not load more conversations.";
    } finally {
      state.conversationsLoadingMore = false;
      renderConversationList();
      renderCounts();
    }
  }

  async function refreshInboxCatalogue({ reset = true } = {}) {
    if (!state.api) return;
    const requestId = ++state.conversationSearchRequestId;
    const q = state.search.trim();
    state.conversationSearchActive = Boolean(q);
    state.conversationsSearching = true;
    state.conversationsLoadingMore = false;
    state.conversationsLoadError = "";
    state.conversationObserverPaused = false;
    if (reset) {
      applyConversationPageMeta("");
      // Drop the previous page so All/Open do not keep painting stale unfiltered rows
      // while the search request is in flight.
      state.conversations = [];
      state.searchMessageHits = new Map();
    }
    renderConversationList();
    try {
      const [data, messageHits] = await Promise.all([
        state.api.listConversations({
          cursor: "",
          limit: CONVERSATION_PAGE_SIZE,
          q,
        }),
        q ? state.api.searchMessages({ q, limit: 100, textOnly: true }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
      ]);
      if (requestId !== state.conversationSearchRequestId) return;
      state.conversations = asItems(data.items || data).map(normalizeConversation);
      applyConversationPageMeta(data.nextCursor);
      state.searchMessageHits = indexSearchMessageHits(asItems(messageHits.items || messageHits), q);
    } catch (error) {
      if (requestId !== state.conversationSearchRequestId) return;
      state.conversationsLoadError = error.message || "Could not search conversations.";
      if (reset) {
        state.conversations = [];
        state.searchMessageHits = new Map();
      }
    } finally {
      if (requestId !== state.conversationSearchRequestId) return;
      state.conversationsSearching = false;
      renderConversationList();
      renderCounts();
    }
  }

  function messageTextMatchesQuery(message, query) {
    const needle = String(query || "").trim().toLocaleLowerCase();
    if (!needle || !message) return false;
    const haystack = `${message.text || ""} ${message.attachment?.caption || ""}`.toLocaleLowerCase();
    return haystack.includes(needle);
  }

  function indexSearchMessageHits(items, query) {
    const hits = new Map();
    const needle = String(query || "").trim();
    asItems(items).forEach((item) => {
      const conversationId = String(item.conversationId || "").trim();
      const messageId = String(item.messageId || "").trim();
      if (!conversationId || !messageId) return;
      if (!messageTextMatchesQuery(item, needle)) return;
      if (hits.has(conversationId)) return;
      hits.set(conversationId, {
        messageId,
        timestamp: item.timestamp || "",
        text: item.text || "",
      });
    });
    return hits;
  }

  function findLocalSearchMessageHit(conversationId, query) {
    const needle = String(query || "").trim();
    if (!needle) return null;
    const messages = (state.messages.get(conversationId) || [])
      .filter((message) => messageTextMatchesQuery(message, needle)
        && message.direction !== "internal"
        && message.messageType !== "event")
      .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
    if (!messages.length) return null;
    return {
      messageId: messages[0].messageId,
      timestamp: messages[0].timestamp || "",
      text: messages[0].text || "",
    };
  }

  async function ensureSearchHitMessageLoaded(conversationId, hit) {
    if (!conversationId || !hit?.messageId) return false;
    const hasMessage = () => (state.messages.get(conversationId) || [])
      .some((message) => message.messageId === hit.messageId);
    if (hasMessage()) return true;
    for (let page = 0; page < 8; page += 1) {
      const current = state.messages.get(conversationId) || [];
      const oldest = current
        .slice()
        .sort((a, b) => new Date(a.timestamp || 0) - new Date(b.timestamp || 0))[0];
      if (!oldest?.timestamp) break;
      if (hit.timestamp && String(oldest.timestamp) <= String(hit.timestamp) && !hasMessage()) break;
      const data = await state.api.getMessages(conversationId, {
        before: oldest.timestamp,
        limit: 100,
      });
      const fetched = asItems(data.items || data).map(normalizeMessage);
      if (!fetched.length) break;
      state.messages.set(
        conversationId,
        mergeMessageSnapshots(state.messages.get(conversationId), fetched),
      );
      if (hasMessage()) return true;
    }
    return hasMessage();
  }

  async function focusInboxSearchMessage(conversationId) {
    const query = state.search.trim();
    if (!query || !conversationId || state.selectedConversationId !== conversationId) return;
    let hit = state.searchMessageHits.get(conversationId) || findLocalSearchMessageHit(conversationId, query);
    if (!hit?.messageId) {
      try {
        const data = await state.api.searchMessages({
          q: query,
          // Prefer conversation-scoped hits when the Worker supports it; keep a
          // wider limit so older Workers without conversationId still return this chat.
          limit: conversationId ? 50 : 100,
          conversationId,
          textOnly: true,
        });
        const indexed = indexSearchMessageHits(asItems(data.items || data), query);
        hit = indexed.get(conversationId) || null;
        if (hit) state.searchMessageHits.set(conversationId, hit);
      } catch (_error) {
        hit = findLocalSearchMessageHit(conversationId, query);
      }
    }
    if (!hit?.messageId || state.selectedConversationId !== conversationId) return;
    const loaded = await ensureSearchHitMessageLoaded(conversationId, hit);
    if (!loaded || state.selectedConversationId !== conversationId) return;
    renderMessages({ preserveScroll: true });
    requestAnimationFrame(() => jumpToMessage(hit.messageId));
  }

  function inboxSearchActive() {
    return Boolean(state.search.trim() || state.conversationSearchActive || state.conversationsSearching);
  }

  function upsertConversationDuringSearch(incoming) {
    if (!incoming?.conversationId) return false;
    const index = state.conversations.findIndex((item) => item.conversationId === incoming.conversationId);
    if (index >= 0) {
      state.conversations[index] = { ...state.conversations[index], ...incoming };
      return true;
    }
    // While searching, do not insert chats that were not part of the server result set.
    return false;
  }

  function saveComposerDraft(conversationId = state.selectedConversationId) {
    if (!conversationId) return;
    const input = $("messageInput");
    const text = String(input?.value || "");
    const replyTo = state.replyingTo?.conversationId === conversationId ? state.replyingTo : null;
    const hasAttachments = (state.pendingAttachments.get(conversationId) || []).length > 0;
    if (!text && !replyTo && !hasAttachments) {
      state.composerDrafts.delete(conversationId);
      return;
    }
    state.composerDrafts.set(conversationId, {
      text,
      replyTo: replyTo ? {
        conversationId: replyTo.conversationId,
        messageId: replyTo.messageId,
        message: replyTo.message || null,
      } : null,
    });
  }

  function restoreComposerDraft(conversationId) {
    const draft = conversationId ? state.composerDrafts.get(conversationId) : null;
    const input = $("messageInput");
    if (input) {
      input.value = draft?.text || "";
      resizeComposer();
    }
    state.replyingTo = draft?.replyTo || null;
  }

  function clearComposerDraft(conversationId) {
    if (!conversationId) return;
    state.composerDrafts.delete(conversationId);
    discardAttachmentQueue(conversationId);
    if (state.replyingTo?.conversationId === conversationId) state.replyingTo = null;
    if (state.selectedConversationId === conversationId) {
      const input = $("messageInput");
      if (input) {
        input.value = "";
        resizeComposer();
      }
    }
  }

  async function selectConversation(conversationId, { markRead = true, updateUrl = true } = {}) {
    const conversation = state.conversations.find((item) => item.conversationId === conversationId);
    if (!conversation) return;
    const unreadCount = Math.max(0, Number(conversation.unreadCount) || 0);
    const changingConversation = state.selectedConversationId !== conversationId;
    if (changingConversation) {
      saveComposerDraft(state.selectedConversationId);
      if (conversationStatusLeaveTimer) {
        clearTimeout(conversationStatusLeaveTimer);
        conversationStatusLeaveTimer = 0;
      }
      conversationStatusDeferClearId = "";
      hideConversationStatusToast();
      closeConversationActionMenu();
      closeComposerRouteMenu();
      closeEmojiPicker();
      closeComposerMoreMenu();
      state.unreadMarker = markRead && unreadCount > 0 ? { conversationId, count: unreadCount } : null;
    }
    // In-app navigation leaves deep-link solo-list mode; hash-driven opens keep it.
    if (updateUrl && state.inboxFocusConversationId && state.inboxFocusConversationId !== conversationId) {
      clearDeepLinkedConversationList();
    }
    state.selectedConversationId = conversationId;
    state.pendingConversationId = null;
    if (changingConversation) resetNewMessagesBelow(conversationId);
    if (updateUrl) replaceAppHash(conversationHash(conversationId));
    $("inboxGrid").classList.add("chat-open");
    const shouldMarkRead = markRead && unreadCount > 0 && isConversationActivelyViewed(conversationId);
    if (shouldMarkRead) {
      conversation.unreadCount = 0;
      renderCounts();
      state.api.updateConversation(conversationId, { markRead: true }).catch(() => {});
    }
    renderConversationList();
    renderSelectedConversation();
    // Restore after #chatContent is shown so the first open does not measure a
    // hidden textarea (scrollHeight 0) and collapse the compose field.
    if (changingConversation) restoreComposerDraft(conversationId);
    scheduleComposerResize();
    if (!state.messages.has(conversationId)) {
      renderMessageLoading();
      try {
        const data = await state.api.getMessages(conversationId);
        const fetchedMessages = asItems(data).map(normalizeMessage);
        state.messages.set(conversationId, mergeMessageSnapshots(state.messages.get(conversationId), fetchedMessages));
        if (typeof data?.freeformAllowed === "boolean") conversation.freeformAllowed = data.freeformAllowed;
        if (data?.replyWindowExpiresAt) conversation.replyWindowExpiresAt = data.replyWindowExpiresAt;
        if (data?.replyWindowReason) conversation.replyWindowReason = data.replyWindowReason;
      } catch (error) {
        state.messages.set(conversationId, []);
        showToast("Messages could not be loaded", error.message, true);
      }
    }
    renderSelectedConversation();
    // When inbox search matched message text (e.g. "jamsheer" inside Nisar Dropx),
    // open the thread focused on that hit instead of only the latest messages.
    if (changingConversation && state.search.trim()) {
      focusInboxSearchMessage(conversationId).catch(() => {});
    }
  }

  function renderSelectedConversation({ preserveScroll = false, renderThread = true } = {}) {
    const conversation = selectedConversation();
    $("emptyConversation").hidden = Boolean(conversation);
    $("chatContent").hidden = !conversation;
    if (!conversation) {
      syncWhatsAppReplyCountdown(null);
      state.detailsOpen = false;
      updateDetailsVisibility();
      return;
    }
    const contact = contactFor(conversation);
    const activeIdentity = contactIdentityForConversation(conversation, contact);
    const channel = channelFor(conversation.channelId);
    const style = channelStyle(channel);
    $("chatTitle").textContent = conversation.subject;
    $("chatAvatar").textContent = initials(conversation.subject);
    const companyName = String(contact?.company || "").trim();
    const chatCompany = $("chatCompany");
    if (chatCompany) {
      chatCompany.textContent = companyName;
      chatCompany.hidden = !companyName;
      chatCompany.title = companyName;
    }
    $("chatChannel").textContent = channel?.name || style.label;
    $("chatChannelBadge").title = style.label;
    const channelProfileId = conversation.channelProfileId || activeIdentity?.profileId || contact?.channelProfileId || "";
    $("chatChannelProfileId").textContent = channelProfileId === "—" ? "" : channelProfileId;
    $("chatChannelProfileId").title = channelProfileId === "—" ? "" : channelProfileId;
    // The unified inbox header identifies the person only.  Route identity is
    // deliberately rendered on each message and in the composer route picker.
    $("chatChannelProfileId").hidden = true;
    $("chatChannelBadge").hidden = true;
    $("chatChannelBadge").closest(".chat-meta")?.setAttribute("hidden", "");
    const chatLogo = $("chatProviderLogo");
    const logoPath = providerLogoPaths[channel?.connectorType];
    chatLogo.hidden = !logoPath;
    if (logoPath) chatLogo.src = logoPath;
    $("chatPresence").textContent = `Active ${relativeTime(conversation.lastMessageAt)}`;
    $("conversationStatus").value = conversation.status;
    populateAssigneeSelect(conversation);

    $("detailsAvatar").textContent = initials(conversation.subject);
    $("detailsName").textContent = conversation.subject;
    $("detailsIdentity").textContent = conversation.channelProfileId || activeIdentity?.profileId || contact?.channelProfileId || "No saved identity";
    $("detailsEmail").textContent = contact?.email || "—";
    $("detailsPhone").textContent = contact?.phone || "—";
    $("detailsChannel").textContent = channel?.name || style.label;
    $("detailsAssignee").textContent = conversation.assignedTo || "Unassigned";
    const tagHost = $("detailsTags");
    tagHost.replaceChildren();
    const tags = contact?.tags?.length ? contact.tags : ["No tags"];
    tags.forEach((tag) => tagHost.append(element("span", "tag", tag)));
    const editContact = $("detailsEditContact");
    if (editContact) {
      const canEdit = Boolean(conversation.contactId);
      editContact.hidden = !canEdit;
      editContact.disabled = !canEdit;
    }
    if (renderThread) renderMessages({ preserveScroll });
    renderComposerState();
  }

  function renderMessageLoading() {
    const host = $("messageThread");
    host.replaceChildren();
    const loading = element("div", "empty-list", "Loading messages…");
    host.append(loading);
    resetNewMessagesBelow(state.selectedConversationId);
  }

  function messageAttachmentUrl(message, download = false) {
    const attachment = message?.attachment;
    if (!attachment || attachment.available !== true) return "";
    const rawUrl = String(attachment.url || "");
    // Session-local blob/data previews for just-sent Messenger/Instagram media.
    if (attachment.localPreview === true || rawUrl.startsWith("blob:") || rawUrl.startsWith("data:")) {
      return rawUrl.startsWith("blob:") || rawUrl.startsWith("data:") ? rawUrl : "";
    }
    // Prefer Helixcer's authenticated proxy for PDF preview. Direct CDN links
    // often fail browser fetch with CORS ("Failed to fetch") even when Download works.
    if (attachment.external === true) {
      if (message?.messageId && state.api?.attachmentUrl && isPdfAttachment(attachment)) {
        return state.api.attachmentUrl(message.messageId, { download });
      }
      try {
        const url = new URL(rawUrl);
        return url.protocol === "https:" && !url.username && !url.password ? url.toString() : "";
      } catch { return ""; }
    }
    if (state.api?.attachmentUrl) return state.api.attachmentUrl(message.messageId, { download });
    if (!rawUrl) return "";
    try {
      const url = new URL(rawUrl, state.api?.base || location.origin);
      if (download) url.searchParams.set("download", "1");
      return url.toString();
    } catch { return ""; }
  }

  function mediaLoadingIndicator(label = "Loading media") {
    const loading = element("div", "message-media-loading");
    loading.setAttribute("role", "status");
    loading.setAttribute("aria-live", "polite");
    loading.setAttribute("aria-label", label);
    loading.append(element("span", "message-media-spinner"));
    return loading;
  }

  function isAwaitingMediaPreview(message) {
    if (message?.direction !== "outbound") return false;
    return ["pending", "queued", "retrying"].includes(String(message.status || "").toLowerCase());
  }

  function renderMessageAttachment(message) {
    const attachment = message?.attachment;
    if (!attachment) return null;
    const type = String(attachment.type || message.messageType || "document");
    const filename = attachment.filename || `${capitalize(type)} attachment`;
    const url = messageAttachmentUrl(message);
    const awaitingPreview = isAwaitingMediaPreview(message);
    const card = element("div", `message-attachment is-${type}${(!url || awaitingPreview) ? " is-loading" : ""}`);
    if (url && type === "image" && !awaitingPreview) {
      const frame = element("div", "message-media-frame");
      const loading = mediaLoadingIndicator(`Loading ${filename}`);
      const link = document.createElement("button");
      link.type = "button";
      link.className = "message-media-link";
      link.dataset.action = "preview-attachment";
      link.dataset.messageId = message.messageId;
      link.setAttribute("aria-label", `Preview ${filename}`);
      link.hidden = true;
      const image = document.createElement("img");
      image.className = "message-media-preview";
      if (attachment.external === true) image.referrerPolicy = "no-referrer";
      else image.crossOrigin = "use-credentials";
      image.alt = filename;
      image.decoding = "async";
      const reveal = () => {
        loading.remove();
        link.hidden = false;
      };
      image.addEventListener("load", reveal, { once: true });
      image.addEventListener("error", reveal, { once: true });
      image.src = url;
      link.append(image);
      frame.append(loading, link);
      card.append(frame);
    } else if (url && type === "video" && !awaitingPreview) {
      const frame = element("div", "message-media-frame");
      const loading = mediaLoadingIndicator(`Loading ${filename}`);
      const video = document.createElement("video");
      video.className = "message-media-preview";
      video.hidden = true;
      if (attachment.external === true) video.referrerPolicy = "no-referrer";
      else video.crossOrigin = "use-credentials";
      video.controls = true;
      video.preload = "metadata";
      const reveal = () => {
        loading.remove();
        video.hidden = false;
      };
      video.addEventListener("loadeddata", reveal, { once: true });
      video.addEventListener("error", reveal, { once: true });
      video.src = url;
      frame.append(loading, video);
      card.append(frame);
    } else if (url && type === "audio" && !awaitingPreview) {
      const audio = document.createElement("audio");
      if (attachment.external === true) audio.referrerPolicy = "no-referrer";
      else audio.crossOrigin = "use-credentials";
      audio.src = url;
      audio.controls = true;
      audio.preload = "metadata";
      card.append(audio);
    } else if (!url || awaitingPreview) {
      card.append(mediaLoadingIndicator(awaitingPreview ? "Media is uploading" : "Loading media"));
    }
    const info = element("div", "message-attachment-info");
    const filenameLabel = element("strong", "", filename);
    if (url && isPdfAttachment(attachment)) {
      filenameLabel.classList.add("message-pdf-open"); filenameLabel.tabIndex = 0; filenameLabel.setAttribute("role", "button");
      filenameLabel.setAttribute("aria-label", "Preview " + filename);
      filenameLabel.addEventListener("click", () => openAttachmentPreview(message.messageId));
      filenameLabel.addEventListener("keydown", (event) => { if(event.key === "Enter" || event.key === " ") {event.preventDefault();openAttachmentPreview(message.messageId);} });
    }
    info.append(filenameLabel);
    info.append(element("span", "", [attachment.mimeType, attachment.size ? formatFileSize(attachment.size) : ""].filter(Boolean).join(" · ") || capitalize(type)));
    if (url) {
      const actions = element("div", "message-attachment-actions");
      const download = element("a", "message-attachment-action", "Download");
      download.href = messageAttachmentUrl(message, true);
      download.setAttribute("download", filename);
      download.referrerPolicy = "no-referrer";
      const open = element("button", "message-attachment-action", "Preview");
      open.type = "button";
      open.dataset.action = "preview-attachment";
      open.dataset.messageId = message.messageId;
      actions.append(open);
      actions.append(download);
      info.append(actions);
    } else {
      info.append(element("span", "message-attachment-unavailable", "Preview will be available after the provider accepts the file."));
    }
    card.append(info);
    return card;
  }

  function messageDisplayText(message) {
    if (!message) return "Message";
    if (message.attachment) {
      const caption = String(message.attachment.caption || "").trim();
      if (caption) return caption;
      const filename = String(message.attachment.filename || "").trim();
      if (filename) return filename;
      return `${capitalize(message.attachment.type || message.messageType || "file")} attachment`;
    }
    return String(message.text || `[${message.messageType || "Message"}]`);
  }

  function attachmentPreviewLabel(messageType, attachment = {}) {
    const descriptor = [messageType, attachment?.type, attachment?.mimeType]
      .filter(Boolean).join(" ").toLocaleLowerCase();
    if (/image|photo|picture/.test(descriptor)) return "Photo";
    if (/video/.test(descriptor)) return "Video";
    if (/audio|voice|ogg|mpeg/.test(descriptor)) return "Audio";
    if (/document|pdf|text|csv|word|sheet|presentation/.test(descriptor)) return "Document";
    if (/sticker/.test(descriptor)) return "Sticker";
    if (/file|media|attachment/.test(descriptor) || Object.keys(attachment || {}).length) return "File";
    return "";
  }

  function generatedMediaPreviewMatch(text) {
    const value = String(text || "").trim();
    if (!value) return null;
    const typed = value.match(/^\[(?:whatsapp|telegram|instagram|facebook)?\s*(image|photo|picture|document|file|audio|voice|video|media|attachment|sticker)\s*:\s*[^\]]*\]$/i)
      || value.match(/^\[(?:whatsapp|telegram|instagram|facebook)?\s*(image|photo|picture|document|file|audio|voice|video|media|attachment|sticker)(?:\s+received)?\]$/i);
    if (typed) return String(typed[1] || "file").trim().toLocaleLowerCase();
    if (/^\[Attachment:[^\]]+\]$/i.test(value)) return "file";
    return null;
  }

  function conversationMessagePreview(message) {
    if (!message) return "";
    if (message.direction === "internal" || message.messageType === "event" || message.messageType === "note") return "";
    const attachment = message.attachment && typeof message.attachment === "object" ? message.attachment : null;
    const text = String(attachment?.caption || message.text || "").trim();
    const generatedType = generatedMediaPreviewMatch(text);
    if (text && !generatedType) return text;
    return attachmentPreviewLabel(message.messageType || generatedType, attachment || { type: generatedType || "" });
  }

  function safeMessageHttpUrl(value) {
    try {
      const parsed = new URL(String(value || "").trim());
      if (!["http:", "https:"].includes(parsed.protocol)) return "";
      return parsed.href;
    } catch {
      return "";
    }
  }

  function splitTrailingUrlPunctuation(raw) {
    let url = String(raw || "");
    let trailing = "";
    while (url.length > 8 && /[.,;:!?]$/.test(url)) {
      trailing = url.slice(-1) + trailing;
      url = url.slice(0, -1);
    }
    while (url.endsWith(")") && (url.match(/\(/g) || []).length < (url.match(/\)/g) || []).length) {
      trailing = `)${trailing}`;
      url = url.slice(0, -1);
    }
    while (url.endsWith("]") && (url.match(/\[/g) || []).length < (url.match(/\]/g) || []).length) {
      trailing = `]${trailing}`;
      url = url.slice(0, -1);
    }
    return { url, trailing };
  }

  function appendTextWithLinks(host, value) {
    const text = String(value || "");
    if (!text) return host;
    const pattern = /\bhttps?:\/\/[^\s<>"']+/gi;
    let cursor = 0;
    for (const match of text.matchAll(pattern)) {
      const index = Number(match.index || 0);
      if (index > cursor) host.append(document.createTextNode(text.slice(cursor, index)));
      const { url: rawUrl, trailing } = splitTrailingUrlPunctuation(match[0]);
      const href = safeMessageHttpUrl(rawUrl);
      if (href) {
        const link = document.createElement("a");
        link.className = "message-text-link";
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = rawUrl;
        host.append(link);
      } else {
        host.append(document.createTextNode(match[0]));
        cursor = index + match[0].length;
        continue;
      }
      if (trailing) host.append(document.createTextNode(trailing));
      cursor = index + match[0].length;
    }
    if (cursor < text.length) host.append(document.createTextNode(text.slice(cursor)));
    return host;
  }

  function appendWhatsAppFormattedText(host, value) {
    const text = String(value || "");
    const pattern = /```([\s\S]*?)```|\*([^*\n]+)\*|_([^_\n]+)_|~([^~\n]+)~/g;
    let cursor = 0;
    for (const match of text.matchAll(pattern)) {
      const index = Number(match.index || 0);
      const before = text[index - 1] || "";
      const after = text[index + match[0].length] || "";
      const isCode = match[1] !== undefined;
      const content = match.slice(1).find((item) => item !== undefined) || "";
      const touchesWord = !isCode && ((before && /[\p{L}\p{N}]/u.test(before)) || (after && /[\p{L}\p{N}]/u.test(after)));
      if (!content.trim() || touchesWord) continue;
      if (index > cursor) appendTextWithLinks(host, text.slice(cursor, index));
      const tag = isCode ? "code" : match[2] !== undefined ? "strong" : match[3] !== undefined ? "em" : "s";
      const formatted = document.createElement(tag);
      if (isCode) formatted.textContent = content;
      else appendWhatsAppFormattedText(formatted, content);
      host.append(formatted);
      cursor = index + match[0].length;
    }
    if (cursor < text.length) appendTextWithLinks(host, text.slice(cursor));
    return host;
  }

  function whatsAppPlainText(value) {
    return appendWhatsAppFormattedText(document.createElement("span"), value).textContent || "";
  }

  function appendChannelFormattedText(host, value, conversation) {
    if (isWhatsAppConversation(conversation)) return appendWhatsAppFormattedText(host, value);
    return appendTextWithLinks(host, value);
  }

  function channelPlainText(value, conversation) {
    const text = String(value || "");
    return isWhatsAppConversation(conversation) ? whatsAppPlainText(text) : text;
  }

  function conversationPreviewText(value, messageType, conversation) {
    const lines = String(value || "").replace(/\r\n?/g, "\n").split("\n");
    let last = lines.length - 1;
    while (last >= 0 && !lines[last].trim()) last--;
    const isTemplate = String(messageType || "").trim().toLocaleLowerCase() === "template";
    if (isTemplate && last >= 0 && /^\s*Actions:\s*.+$/i.test(lines[last])) lines.splice(last, 1);
    const text = channelPlainText(lines.join("\n").trim(), conversation);
    const generatedType = generatedMediaPreviewMatch(text);
    if (generatedType) return attachmentPreviewLabel(messageType || generatedType, { type: generatedType });
    return text || attachmentPreviewLabel(messageType);
  }

  function conversationPreviewConnectorType(conversation) {
    if (!conversation) return "";
    const route = defaultConversationRoute(conversation);
    return String(
      route?.connectorType
      || conversation.connectorType
      || channelFor(conversation.channelId)?.connectorType
      || "",
    );
  }

  function templateMessagePresentation(message, value) {
    let text = String(value || "");
    let buttons = Array.isArray(message?.template?.buttons) ? message.template.buttons : [];
    if (String(message?.messageType || "").toLocaleLowerCase() !== "template") return { text, buttons: [] };
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    let actionIndex = lines.length - 1;
    while (actionIndex >= 0 && !lines[actionIndex].trim()) actionIndex--;
    const fallbackActions = actionIndex >= 0 ? lines[actionIndex].match(/^\s*Actions:\s*(.+?)\s*$/i) : null;
    if (fallbackActions) {
      if (!buttons.length) {
        buttons = fallbackActions[1].split(/\s*,\s*/).map((label) => ({
          text: label.trim().slice(0, 100), type: "quick_reply",
        })).filter((button) => button.text).slice(0, 10);
      }
      lines.splice(actionIndex, 1);
      text = lines.join("\n").replace(/\n+$/, "");
    }
    return { text, buttons };
  }

  function decodeTemplateUrlPlaceholders(value) {
    // Meta / URL serializers turn {{order_id}} into %7B%7Border_id%7D%7D.
    return String(value || "")
      .replace(/%7B%7B/gi, "{{")
      .replace(/%7D%7D/gi, "}}");
  }

  function safeTemplateActionUrl(value) {
    try {
      const raw = decodeTemplateUrlPlaceholders(value);
      // Unresolved template placeholders must not be serialized via URL.toString(),
      // which percent-encodes {{var}} and breaks Visit website dynamic links.
      if (/\{\{|\}\}/.test(raw)) return "";
      const url = new URL(raw);
      return url.protocol === "https:" && !url.username && !url.password ? url.toString() : "";
    } catch {
      return "";
    }
  }

  function renderTemplateMessageActions(buttons) {
    if (!Array.isArray(buttons) || !buttons.length) return null;
    const actions = element("div", "message-template-actions");
    actions.setAttribute("role", "group");
    actions.setAttribute("aria-label", "Template actions");
    buttons.slice(0, 10).forEach((button) => {
      const label = String(button?.text || button?.label || "").trim().slice(0, 100);
      if (!label) return;
      const type = String(button?.type || "quick_reply").toLocaleLowerCase().slice(0, 40);
      // Only Visit Website (url) actions are clickable for agents; quick replies stay display-only.
      const href = type === "url" ? safeTemplateActionUrl(button?.url) : "";
      let action;
      if (href) {
        action = document.createElement("a");
        action.className = "message-template-action is-link";
        action.href = href;
        action.target = "_blank";
        action.rel = "noopener noreferrer";
        action.textContent = label;
        action.title = href;
        action.setAttribute("aria-label", `${label} (opens website)`);
      } else {
        action = element("span", "message-template-action", label);
        action.setAttribute("role", "button");
        action.setAttribute("aria-disabled", "true");
      }
      action.dataset.buttonType = type;
      actions.append(action);
    });
    return actions.childElementCount ? actions : null;
  }

  function messagePlainText(message, conversation) {
    const presentation = templateMessagePresentation(message, messageDisplayText(message));
    const labels = presentation.buttons.map((button) => String(button?.text || button?.label || "").trim()).filter(Boolean);
    return [channelPlainText(presentation.text, messageRoute(message, conversation) || conversation), labels.length ? `Actions: ${labels.join(", ")}` : ""]
      .filter(Boolean).join(". ");
  }

  function stripOutboundSenderAttribution(text, senderName) {
    const name = String(senderName || "").trim();
    let value = String(text || "");
    if (!name || !value) return value;
    const suffixes = [`\n\n— ${name}`, `\n— ${name}`, `\n\n${name}`, `\n${name}`];
    for (const suffix of suffixes) {
      if (value.endsWith(suffix)) return value.slice(0, -suffix.length).trimEnd();
    }
    if (value === name || value === `— ${name}`) return "";
    return value;
  }

  function replyAuthor(reply, conversation = selectedConversation()) {
    if (reply?.direction === "outbound") return "You";
    if (reply?.direction === "inbound") return conversation?.subject || "Customer";
    return "Referenced message";
  }

  function renderQuotedReply(reply, conversation) {
    if (!reply) return null;
    const quote = element("button", `message-quote is-${reply.direction || "inbound"}`);
    quote.type = "button";
    if (reply.messageId) {
      quote.dataset.action = "jump-to-message";
      quote.dataset.messageId = reply.messageId;
    } else quote.disabled = true;
    quote.append(element("strong", "", replyAuthor(reply, conversation)));
    const preview = reply.attachment?.filename || reply.text || `${capitalize(reply.messageType || "message")} message`;
    const presentation = templateMessagePresentation(reply, preview);
    quote.append(appendChannelFormattedText(element("span"), presentation.text, conversation));
    quote.setAttribute("aria-label", `Reply to ${replyAuthor(reply, conversation)}: ${messagePlainText(reply, conversation)}`);
    return quote;
  }

  function canReplyToMessage(conversation, message) {
    if (!conversation || !message?.messageId || !message.channelMessageId) return false;
    const route = messageRoute(message, conversation) || defaultConversationRoute(conversation);
    const connectorType = route?.connectorType || channelFor(route?.channelId).connectorType;
    return ["whatsapp", "whatsapp_cloud", "telegram", "telegram_bot"].includes(connectorType);
  }

  function createMessageRouteMeta(route, outboundSender = "") {
    const hasRoute = Boolean(route);
    const sender = String(outboundSender || "").trim();
    if (!hasRoute && !sender) return null;
    const meta = element("div", "message-route-meta");
    if (hasRoute) {
      meta.append(providerLogo(route.connectorType, "message-route-logo"));
      meta.append(element("span", "message-route-channel", route.channelName || "Channel"));
    }
    if (sender) {
      if (hasRoute) {
        const dot = element("span", "message-route-dot", "·");
        dot.setAttribute("aria-hidden", "true");
        meta.append(dot);
      }
      meta.append(element("span", "message-sender is-outbound-sender", sender));
    }
    return meta;
  }

  function createOutboundStatusCluster(message) {
    const statusCluster = element("div", "message-foot-status");
    const delivery = outboundDeliveryStatus(message.status);
    const status = element("span", delivery.className, delivery.label);
    const errorText = String(message.error || "").trim();
    const historyTitle = messageStatusHistoryTitle(message);
    status.title = errorText
      ? (historyTitle ? `${historyTitle}\nFailed: ${errorText}` : `Failed: ${errorText}`)
      : (historyTitle || `Message status: ${delivery.label.replace(/\s*[✓]+$/, "")}`);
    status.setAttribute("aria-label", status.title.replace(/\n/g, "; "));
    const historyEntries = messageStatusHistoryEntries(message);
    if (historyEntries.length) {
      const info = element("button", "message-status-info", "ⓘ");
      info.type = "button";
      info.dataset.action = "toggle-message-status-history";
      info.dataset.messageId = message.messageId;
      info.setAttribute("aria-label", "Message status history");
      info.setAttribute("aria-haspopup", "dialog");
      info.setAttribute("aria-expanded", "false");
      info.title = "Status history";
      statusCluster.append(info);
    }
    statusCluster.append(status);
    return statusCluster;
  }

  function createMessageFootMain(route, timestamp, outboundSender = "", statusCluster = null) {
    const main = element("div", "message-foot-main");
    main.append(element("time", "", formatClock(timestamp)));
    const meta = createMessageRouteMeta(route, outboundSender);
    if (!meta && !statusCluster) return main;
    const routeRow = element("div", "message-route-row");
    if (meta) routeRow.append(meta);
    if (statusCluster) routeRow.append(statusCluster);
    main.append(routeRow);
    return main;
  }

  function createMessageRow(message, conversation) {
    if (message.messageType === "note" || (message.direction === "internal" && String(message.event?.type || "").toLowerCase() === "note")) {
      return createInternalNoteRow(message);
    }
    if (message.direction === "internal" || message.messageType === "event") {
      return createAssignmentEventRow(message);
    }
    const row = element("div", `message-row${message.direction === "outbound" ? " is-outbound" : ""}`);
    row.dataset.messageId = message.messageId;
    row.dataset.messageTimestamp = String(new Date(message.timestamp).getTime() || 0);
    if (canReplyToMessage(conversation, message)) row.dataset.replyable = "true";
    const stack = element("div", "message-stack");
    const bubble = element("div", "message-bubble");
    // Outbound agent/API name comes only from messages.sender_name (API: senderName)
    // and sits on the route meta line under the clock — never above the bubble or in body text.
    const outboundSender = message.direction === "outbound" ? String(message.senderName || "").trim() : "";
    const quoted = renderQuotedReply(message.reply, conversation);
    if (quoted) bubble.append(quoted);
    const attachment = renderMessageAttachment(message);
    if (attachment) bubble.append(attachment);
    const visibleText = message.attachment
      ? String(message.attachment.caption || (!/^\[[^\]]+\]$/.test(message.text || "") ? message.text || "" : ""))
      : messageDisplayText(message);
    const presentation = templateMessagePresentation(message, stripOutboundSenderAttribution(visibleText, outboundSender));
    const route = messageRoute(message, conversation) || defaultConversationRoute(conversation);
    if (presentation.text) bubble.append(appendChannelFormattedText(element("p", "message-text"), presentation.text, route || conversation));
    const templateActions = renderTemplateMessageActions(presentation.buttons);
    const foot = element("div", "message-foot");
    const statusCluster = message.direction === "outbound" ? createOutboundStatusCluster(message) : null;
    foot.append(createMessageFootMain(route, message.timestamp, outboundSender, statusCluster));
    bubble.append(foot);
    const errorText = String(message.error || "").trim();
    if (errorText && ["failed", "error"].includes(String(message.status || "").toLocaleLowerCase())) {
      bubble.append(element("p", "message-error", errorText));
    }
    if (templateActions) bubble.append(templateActions);
    stack.append(bubble);
    row.append(stack);
    if (canReplyToMessage(conversation, message)) {
      const replyButton = element("button", "message-reply-button", "↩");
      replyButton.type = "button";
      replyButton.dataset.action = "reply-to-message";
      replyButton.dataset.messageId = message.messageId;
      replyButton.setAttribute("aria-label", `Reply to ${messagePlainText(message, conversation)}`);
      row.append(replyButton);
    }
    return row;
  }

  function createAssignmentEventRow(message) {
    const row = element("div", "message-event");
    row.dataset.messageId = message.messageId;
    row.dataset.messageTimestamp = String(new Date(message.timestamp).getTime() || 0);
    const type = String(message.event?.type || "").trim().toLowerCase();
    const actorName = String(message.event?.actorName || "").trim();
    const assignedName = String(message.event?.assignedToName || "").trim();
    let text = String(message.text || "").trim();
    if (!text) {
      if (type === "opened") text = actorName ? `Chat opened by ${actorName}.` : "Chat opened.";
      else if (type === "closed") text = actorName ? `Chat closed by ${actorName}.` : "Chat closed.";
      else text = assignedName ? `Chat assigned to ${assignedName}.` : "Chat assigned.";
    }
    if (text && !/[.!?]$/.test(text)) text = `${text}.`;
    const copy = element("span", "message-event-copy");
    copy.append(element("span", "message-event-text", text));
    const stamp = formatClock(message.timestamp);
    if (stamp) {
      const time = document.createElement("time");
      time.className = "message-event-time";
      time.dateTime = String(message.timestamp || "");
      time.textContent = stamp;
      copy.append(time);
    }
    row.append(copy);
    return row;
  }

  function createInternalNoteRow(message) {
    const row = element("div", "message-row is-note");
    row.dataset.messageId = message.messageId;
    row.dataset.messageTimestamp = String(new Date(message.timestamp).getTime() || 0);
    const stack = element("div", "message-stack");
    const bubble = element("div", "message-note-bubble");
    bubble.append(element("span", "message-note-label", "Internal note"));
    const text = element("p", "message-note-text");
    text.textContent = String(message.text || "").trim();
    bubble.append(text);
    const foot = element("div", "message-note-foot");
    const stamp = formatClock(message.timestamp);
    if (stamp) {
      const time = document.createElement("time");
      time.dateTime = String(message.timestamp || "");
      time.textContent = stamp;
      foot.append(time);
    }
    const author = String(message.senderName || message.event?.actorName || message.senderLogin || "").trim();
    if (author) {
      if (stamp) foot.append(element("span", "message-note-sep", "·"));
      foot.append(element("span", "message-note-author", author));
    }
    bubble.append(foot);
    stack.append(bubble);
    row.append(stack);
    return row;
  }

  function applyLocalAssignment(conversation, assignment, options = {}) {
    if (!conversation || !assignment?.conversation) return;
    const incoming = normalizeConversation({ ...conversation, ...assignment.conversation });
    Object.assign(conversation, {
      assignedTo: incoming.assignedTo,
      updatedAt: incoming.updatedAt || conversation.updatedAt,
    });
    const index = state.conversations.findIndex((item) => item.conversationId === conversation.conversationId);
    if (index >= 0) state.conversations[index] = { ...state.conversations[index], ...conversation };
    if (assignment.eventMessage) {
      const eventMessage = normalizeMessage(assignment.eventMessage);
      upsertMessage(conversation.conversationId, eventMessage);
      if (conversation.conversationId === state.selectedConversationId) {
        upsertRenderedMessage(eventMessage, conversation.conversationId);
      }
    }
    if (conversation.conversationId === state.selectedConversationId) {
      renderSelectedConversation({ preserveScroll: true, renderThread: false });
    }
    if (options.renderList !== false) renderConversationList();
  }

  function messageThreadNearBottom(host = $("messageThread")) {
    return !host || host.scrollHeight - host.scrollTop - host.clientHeight < 90;
  }

  function renderMessageJumpButton() {
    const button = $("messageJumpButton");
    const countHost = $("messageJumpCount");
    const conversationId = state.selectedConversationId || "";
    const count = state.newMessagesBelow.conversationId === conversationId
      ? state.newMessagesBelow.count : 0;
    const show = Boolean(conversationId) && !messageThreadNearBottom();
    button.hidden = !show;
    countHost.hidden = count <= 0;
    countHost.textContent = count > 99 ? "99+" : String(count || "");
    button.setAttribute("aria-label", count > 0
      ? `Jump to latest message, ${count} new message${count === 1 ? "" : "s"}`
      : "Jump to latest message");
  }

  function resetNewMessagesBelow(conversationId = state.selectedConversationId) {
    state.newMessagesBelow = { conversationId: conversationId || "", count: 0 };
    renderMessageJumpButton();
  }

  function clearUnreadMarkerAfterOutbound(message, conversationId) {
    if (message?.direction !== "outbound" || state.unreadMarker?.conversationId !== conversationId) return;
    state.unreadMarker = null;
    $("messageThread").querySelector(".unread-divider")?.remove();
  }

  function upsertRenderedMessage(message, conversationId = message?.conversationId) {
    const conversation = selectedConversation();
    if (!conversation || conversation.conversationId !== conversationId) return false;
    const host = $("messageThread");
    const stayAtBottom = messageThreadNearBottom(host);
    const threadNodes = () => [...host.querySelectorAll(".message-row, .message-event")];
    const visibleAnchor = threadNodes()
      .find((row) => row.offsetTop + row.offsetHeight >= host.scrollTop);
    const anchorId = visibleAnchor?.dataset.messageId || "";
    const anchorOffset = visibleAnchor ? visibleAnchor.offsetTop - host.scrollTop : 0;
    host.querySelector(".empty-list")?.remove();
    const existing = host.querySelector(`.message-row[data-message-id="${CSS.escape(message.messageId)}"], .message-event[data-message-id="${CSS.escape(message.messageId)}"]`);
    const isNewInbound = !existing && message.direction === "inbound";
    clearUnreadMarkerAfterOutbound(message, conversationId);
    const replacement = createMessageRow(message, conversation);
    if (existing) {
      existing.replaceWith(replacement);
    } else {
      const timestamp = Number(replacement.dataset.messageTimestamp || 0);
      const nextRow = threadNodes()
        .find((row) => Number(row.dataset.messageTimestamp || 0) > timestamp);
      if (nextRow) host.insertBefore(replacement, nextRow);
      else host.append(replacement);
    }
    if (stayAtBottom) {
      host.scrollTop = host.scrollHeight;
      resetNewMessagesBelow(conversationId);
    }
    else if (anchorId) {
      const restoredAnchor = host.querySelector(`.message-row[data-message-id="${CSS.escape(anchorId)}"], .message-event[data-message-id="${CSS.escape(anchorId)}"]`);
      if (restoredAnchor) host.scrollTop = Math.max(0, restoredAnchor.offsetTop - anchorOffset);
    }
    if (!stayAtBottom && isNewInbound) {
      const previousCount = state.newMessagesBelow.conversationId === conversationId
        ? state.newMessagesBelow.count : 0;
      state.newMessagesBelow = { conversationId, count: previousCount + 1 };
    }
    renderMessageJumpButton();
    renderComposerState();
    return true;
  }

  function renderMessages({ preserveScroll = false } = {}) {
    const conversation = selectedConversation();
    if (!conversation) return;
    const host = $("messageThread");
    const stayAtBottom = !preserveScroll || messageThreadNearBottom(host);
    const previousScrollTop = host.scrollTop;
    host.replaceChildren();
    const messages = state.messages.get(conversation.conversationId);
    if (!messages) {
      renderMessageLoading();
      return;
    }
    if (!messages.length) {
      host.append(element("div", "empty-list", "No messages yet. Send the first reply below."));
      renderComposerState();
      resetNewMessagesBelow(conversation.conversationId);
      return;
    }
    const sortedMessages = messages
      .slice()
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    const marker = state.unreadMarker?.conversationId === conversation.conversationId ? state.unreadMarker : null;
    const inboundIndexes = marker
      ? sortedMessages.map((message, index) => message.direction === "inbound" ? index : -1).filter((index) => index >= 0)
      : [];
    const unreadStartIndex = marker
      ? marker.count > inboundIndexes.length ? 0 : inboundIndexes[inboundIndexes.length - marker.count]
      : -1;
    sortedMessages.forEach((message, index) => {
      if (index === unreadStartIndex) {
        const label = `${marker.count} unread message${marker.count === 1 ? "" : "s"}`;
        const divider = element("div", "unread-divider", label);
        divider.setAttribute("role", "separator");
        divider.setAttribute("aria-label", label);
        host.append(divider);
      }
      host.append(createMessageRow(message, conversation));
    });
    renderComposerState();
    host.scrollTop = stayAtBottom ? host.scrollHeight : Math.min(previousScrollTop, host.scrollHeight - host.clientHeight);
    if (stayAtBottom) resetNewMessagesBelow(conversation.conversationId);
    else renderMessageJumpButton();
  }

  function routeConnectorType(route) {
    if (!route) return "";
    return String(route.connectorType || channelFor(route.channelId)?.connectorType || "").trim();
  }

  function isWhatsAppRoute(route) {
    const connectorType = routeConnectorType(route);
    return connectorType === "whatsapp" || connectorType === "whatsapp_cloud";
  }

  function isTimedReplyRoute(route) {
    const connectorType = routeConnectorType(route);
    return connectorType === "whatsapp" ||
      connectorType === "whatsapp_cloud" ||
      connectorType === "facebook_messenger" ||
      connectorType === "messenger" ||
      connectorType === "instagram" ||
      connectorType === "instagram_messaging";
  }

  function timedReplyProviderLabel(route) {
    const connectorType = routeConnectorType(route);
    if (connectorType === "facebook_messenger" || connectorType === "messenger") return "Facebook";
    if (connectorType === "instagram" || connectorType === "instagram_messaging") return "Instagram";
    if (isWhatsAppRoute(route)) return "WhatsApp";
    return "channel";
  }

  function isWhatsAppConversation(conversation = selectedConversation()) {
    if (!conversation) return false;
    return isWhatsAppRoute(conversation.conversationId ? selectedComposerRoute(conversation) : conversation);
  }

  function supportsChatAttachments(conversation = selectedConversation()) {
    if (!conversation) return false;
    const route = conversation.conversationId ? selectedComposerRoute(conversation) : conversation;
    const connectorType = route?.connectorType || channelFor(route?.channelId).connectorType;
    return ["whatsapp", "whatsapp_cloud", "telegram", "telegram_bot", "facebook_messenger", "messenger", "instagram", "instagram_messaging"].includes(connectorType);
  }

  function currentAttachmentQueue(conversation = selectedConversation()) {
    return conversation ? state.pendingAttachments.get(conversation.conversationId) || [] : [];
  }

  function selectedMessageById(messageId) {
    const conversation = selectedConversation();
    if (!conversation || !messageId) return null;
    return (state.messages.get(conversation.conversationId) || []).find((message) => message.messageId === messageId) || null;
  }

  function renderComposerReply() {
    const host = $("composerReply");
    const conversation = selectedConversation();
    const active = state.replyingTo?.conversationId === conversation?.conversationId
      ? selectedMessageById(state.replyingTo.messageId) || state.replyingTo.message
      : null;
    host.hidden = !active;
    if (!active) return;
    $("composerReplyAuthor").textContent = `Replying to ${active.direction === "outbound" ? "your message" : active.senderName || conversation.subject}`;
    $("composerReplyPreview").textContent = messagePlainText(active, conversation);
  }

  function startReplyToMessage(messageId) {
    const conversation = selectedConversation();
    const message = selectedMessageById(messageId);
    if (!conversation || !message || !canReplyToMessage(conversation, message)) {
      showToast("Reply is unavailable", "This message does not have a reply-compatible channel reference yet.", true);
      return;
    }
    const replyRoute = messageRoute(message, conversation);
    if (isTimedReplyRoute(replyRoute) && !timedReplyWindow(conversation, replyRoute).allowed) {
      const providerLabel = timedReplyProviderLabel(replyRoute);
      showToast(
        isWhatsAppRoute(replyRoute) ? "Use a WhatsApp template" : `${providerLabel} window closed`,
        isWhatsAppRoute(replyRoute)
          ? "A specific-message reply can only be sent inside the 24-hour reply window."
          : `A specific-message reply can only be sent inside the ${providerLabel} 24-hour messaging window.`,
        true
      );
      return;
    }
    state.replyingTo = { conversationId: conversation.conversationId, messageId: message.messageId, message };
    renderComposerState();
    $("messageInput").focus();
  }

  function clearReplyTarget() {
    state.replyingTo = null;
    renderComposerState();
  }

  function jumpToMessage(messageId) {
    const row = [...document.querySelectorAll("#messageThread .message-row")]
      .find((item) => item.dataset.messageId === messageId);
    if (!row) return;
    row.scrollIntoView({ block: "center", behavior: "smooth" });
    row.classList.remove("is-located");
    requestAnimationFrame(() => row.classList.add("is-located"));
    setTimeout(() => row.classList.remove("is-located"), 4500);
  }

  let attachmentPdfRequest = 0;
  let attachmentPdfAbort = null;
  let attachmentPdfObjectUrl = "";

  function isPdfAttachment(attachment = {}) {
    return String(attachment.mimeType || "").toLowerCase().split(";", 1)[0].trim() === "application/pdf"
      || /\.pdf$/i.test(String(attachment.filename || "").trim());
  }

  function cleanupAttachmentPdfPreview() {
    attachmentPdfRequest++;
    attachmentPdfAbort?.abort(); attachmentPdfAbort = null;
    if (attachmentPdfObjectUrl) URL.revokeObjectURL(attachmentPdfObjectUrl);
    attachmentPdfObjectUrl = "";
    $("attachmentPreviewDialog")?.classList.remove("is-pdf-preview");
  }

  async function loadAttachmentPdfPreview(url, attachment, filename) {
    const body = $("attachmentPreviewBody");
    const requestId = attachmentPdfRequest;
    const controller = new AbortController(); attachmentPdfAbort = controller;
    body.append(element("p", "pdf-preview-status", "Loading PDF…"));
    try {
      // Fetch protected documents with the same session used for their original download.
      // External providers never receive the Helixcer session or authorization headers.
      const response = await fetch(url, {credentials: attachment.external === true ? "omit" : "include",referrerPolicy:"no-referrer",signal:controller.signal});
      if (!response.ok) throw new Error("Could not load PDF (" + response.status + ").");
      const bytes = await response.arrayBuffer();
      const header = new TextDecoder("latin1").decode(bytes.slice(0,1024));
      if (!header.includes("%PDF-")) throw new Error("The attachment did not return a valid PDF file.");
      if (requestId !== attachmentPdfRequest || !$("attachmentPreviewDialog").open) return;
      attachmentPdfObjectUrl = URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
      const viewer = document.createElement("iframe");
      viewer.className = "attachment-pdf-viewer";
      viewer.title = "PDF preview: " + filename;
      viewer.src = attachmentPdfObjectUrl + "#toolbar=1&navpanes=1&view=FitH";
      body.replaceChildren(viewer);
      if (navigator.pdfViewerEnabled === false) {
        const hint = element("p", "pdf-preview-status", "Your browser may not support embedded PDF previews. Use Download to open the PDF in your PDF app.");
        body.append(hint);
      }
    } catch (error) {
      if (controller.signal.aborted || requestId !== attachmentPdfRequest) return;
      body.replaceChildren(element("p", "pdf-preview-status", error.message + " You can still use Download below."));
    }
  }

  function closeAttachmentPreview() {
    const dialog = $("attachmentPreviewDialog");
    dialog.querySelectorAll("video,audio").forEach((media) => {
      media.pause();
      media.removeAttribute("src");
      media.load();
    });
    cleanupAttachmentPdfPreview();
    $("attachmentPreviewBody").replaceChildren();
    if (dialog.open) dialog.close();
  }

  function openAttachmentPreview(messageId) {
    const message = selectedMessageById(messageId);
    const attachment = message?.attachment;
    const url = messageAttachmentUrl(message);
    if (!message || !attachment || !url) {
      showToast("Preview unavailable", "This attachment is not available from the channel yet.", true);
      return;
    }
    cleanupAttachmentPdfPreview();
    const pdf = isPdfAttachment(attachment);
    $("attachmentPreviewDialog").classList.toggle("is-pdf-preview", pdf);
    const type = String(attachment.type || message.messageType || "document");
    const filename = attachment.filename || `${capitalize(type)} attachment`;
    const body = $("attachmentPreviewBody");
    body.replaceChildren();
    let media;
    if (type === "image") {
      media = document.createElement("img");
      media.alt = filename;
    } else if (type === "video") {
      media = document.createElement("video");
      media.controls = true;
      media.preload = "metadata";
    } else if (type === "audio") {
      media = document.createElement("audio");
      media.controls = true;
      media.preload = "none";
    }
    if (media) {
      media.className = "attachment-preview-media";
      if (attachment.external === true) media.referrerPolicy = "no-referrer";
      else media.crossOrigin = "use-credentials";
      media.src = url;
      body.append(media);
    } else if (!pdf) {
      const documentPreview = element("div", "attachment-document-preview");
      documentPreview.append(element("span", "attachment-document-icon", "DOC"));
      documentPreview.append(element("strong", "", filename));
      documentPreview.append(element("small", "", [attachment.mimeType, attachment.size ? formatFileSize(attachment.size) : ""].filter(Boolean).join(" · ") || "Document"));
      body.append(documentPreview);
    }
    $("attachmentPreviewTitle").textContent = filename;
    const download = $("attachmentPreviewDownload");
    download.href = messageAttachmentUrl(message, true);
    download.download = filename;
    download.referrerPolicy = "no-referrer";
    $("attachmentPreviewDialog").showModal();
    if (pdf) loadAttachmentPdfPreview(url, attachment, filename);
  }

  function renderAttachmentQueue() {
    const host = $("attachmentQueue");
    const queue = currentAttachmentQueue();
    host.replaceChildren();
    host.hidden = !queue.length;
    queue.forEach((item) => {
      const card = element("div", "attachment-queue-item");
      if (item.previewUrl && item.file.type.startsWith("image/")) {
        const image = document.createElement("img");
        image.src = item.previewUrl;
        image.alt = "";
        card.append(image);
      } else {
        card.append(element("span", "attachment-queue-icon", item.file.type.startsWith("video/") ? "▶" : item.file.type.startsWith("audio/") ? "♪" : "DOC"));
      }
      const copy = element("span", "attachment-queue-copy");
      copy.append(element("strong", "", item.file.name));
      copy.append(element("small", "", formatFileSize(item.file.size)));
      const remove = element("button", "attachment-queue-remove", "×");
      remove.type = "button";
      remove.dataset.action = "remove-queued-attachment";
      remove.dataset.attachmentId = item.id;
      remove.setAttribute("aria-label", `Remove ${item.file.name}`);
      card.append(copy, remove);
      host.append(card);
    });
  }

  function whatsappReplyWindow(conversation = selectedConversation(), route = selectedComposerRoute(conversation)) {
    return timedReplyWindow(conversation, route);
  }

  function timedReplyWindow(conversation = selectedConversation(), route = selectedComposerRoute(conversation)) {
    if (!isTimedReplyRoute(route)) return { allowed: true, expiresAt: "", providerLabel: "" };
    const providerLabel = timedReplyProviderLabel(route);
    if (typeof route?.freeformAllowed === "boolean") {
      return {
        allowed: route.freeformAllowed,
        expiresAt: route.replyWindowExpiresAt || "",
        providerLabel,
      };
    }
    if (!conversation?.conversationId) {
      return { allowed: false, expiresAt: "", providerLabel };
    }
    const messages = state.messages.get(conversation.conversationId);
    if (!messages) return { allowed: true, expiresAt: "", providerLabel };
    const routeKey = conversationRouteKey(route);
    const latestInbound = messages
      .filter((message) => message.direction === "inbound" &&
        conversationRouteKey(messageRoute(message, conversation) || {}) === routeKey)
      .reduce((latest, message) => Math.max(latest, new Date(message.timestamp).getTime() || 0), 0);
    if (!latestInbound) return { allowed: false, expiresAt: "", providerLabel };
    const expiresAt = new Date(latestInbound + WHATSAPP_REPLY_WINDOW_MS).toISOString();
    return {
      allowed: Date.now() < new Date(expiresAt).getTime(),
      expiresAt,
      providerLabel,
    };
  }

  function replyWindowCountdownText(expiresAt, now = Date.now()) {
    const expiryTime = new Date(expiresAt).getTime();
    if (!Number.isFinite(expiryTime)) return "";
    const seconds = Math.max(0, Math.ceil((expiryTime - Number(now)) / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    return [hours, minutes, remainder].map((value) => String(value).padStart(2, "0")).join(":");
  }

  function selectedRouteReplyWindow(conversation = selectedConversation()) {
    if (!conversation) return null;
    const route = selectedComposerRoute(conversation);
    if (!isTimedReplyRoute(route)) return null;
    const routeKey = conversationRouteKey(route);
    const providerLabel = timedReplyProviderLabel(route);
    const routeExpiry = new Date(route.replyWindowExpiresAt || "").getTime();
    const routeInbound = new Date(route.lastInboundAt || "").getTime();
    let inboundAt = Number.isFinite(routeInbound)
      ? routeInbound
      : Number.isFinite(routeExpiry) ? routeExpiry - WHATSAPP_REPLY_WINDOW_MS : NaN;
    let expiresAt = Number.isFinite(routeExpiry)
      ? routeExpiry
      : Number.isFinite(inboundAt) ? inboundAt + WHATSAPP_REPLY_WINDOW_MS : NaN;
    if (typeof route.freeformAllowed === "boolean" && Number.isFinite(routeExpiry)) {
      return { routeKey, expiresAt: routeExpiry, providerLabel, allowed: route.freeformAllowed };
    }
    (state.messages.get(conversation.conversationId) || []).forEach((message) => {
      if (message.direction !== "inbound") return;
      const messageRouteItem = messageRoute(message, conversation);
      if (conversationRouteKey(messageRouteItem || {}) !== routeKey) return;
      const messageInboundAt = new Date(message.timestamp || "").getTime();
      if (!Number.isFinite(messageInboundAt)) return;
      if (!Number.isFinite(inboundAt) || messageInboundAt > inboundAt) {
        inboundAt = messageInboundAt;
        expiresAt = messageInboundAt + WHATSAPP_REPLY_WINDOW_MS;
      }
    });
    if (!Number.isFinite(expiresAt)) {
      return { routeKey, expiresAt: 0, providerLabel, allowed: false };
    }
    if (Number.isFinite(routeExpiry) && Number.isFinite(inboundAt)) {
      const expectedExpiry = inboundAt + WHATSAPP_REPLY_WINDOW_MS;
      if (Math.abs(routeExpiry - expectedExpiry) < 60_000) expiresAt = routeExpiry;
    }
    return {
      routeKey,
      expiresAt,
      providerLabel,
      allowed: Date.now() < expiresAt,
    };
  }

  function stopWhatsAppReplyCountdown({ hide = false } = {}) {
    if (whatsappReplyCountdownTimer !== null) {
      clearInterval(whatsappReplyCountdownTimer);
      whatsappReplyCountdownTimer = null;
    }
    whatsappReplyCountdownKey = "";
    if (!hide) return;
    const host = $("whatsappReplyCountdown");
    const textHost = $("whatsappReplyCountdownText");
    host.hidden = true;
    textHost.textContent = "";
    host.removeAttribute("data-expired");
    host.title = "";
    host.setAttribute("aria-label", "Reply window remaining");
  }

  function syncWhatsAppReplyCountdown(conversation = selectedConversation()) {
    const host = $("whatsappReplyCountdown");
    const textHost = $("whatsappReplyCountdownText");
    const windowState = selectedRouteReplyWindow(conversation);
    if (!conversation || !windowState) {
      stopWhatsAppReplyCountdown({ hide: true });
      return;
    }
    const key = `${conversation.conversationId}:${windowState.routeKey}:${windowState.expiresAt || 0}`;
    if (key !== whatsappReplyCountdownKey) {
      stopWhatsAppReplyCountdown();
      whatsappReplyCountdownKey = key;
    }
    const providerLabel = windowState.providerLabel || "channel";
    const update = () => {
      if (state.selectedConversationId !== conversation.conversationId || whatsappReplyCountdownKey !== key) {
        stopWhatsAppReplyCountdown({ hide: true });
        return;
      }
      const currentRoute = selectedComposerRoute(conversation);
      if (!isTimedReplyRoute(currentRoute) || conversationRouteKey(currentRoute) !== windowState.routeKey) {
        stopWhatsAppReplyCountdown({ hide: true });
        return;
      }
      const remaining = replyWindowCountdownText(
        windowState.expiresAt ? new Date(windowState.expiresAt).toISOString() : ""
      );
      const expired = !windowState.expiresAt || Number(windowState.expiresAt) <= Date.now();
      host.hidden = false;
      textHost.textContent = remaining || "00:00:00";
      host.dataset.expired = String(expired);
      host.title = expired
        ? `${providerLabel} reply window expired`
        : `${providerLabel} reply window: ${textHost.textContent} remaining`;
      host.setAttribute("aria-label", host.title);
      if (expired && whatsappReplyCountdownTimer !== null) {
        clearInterval(whatsappReplyCountdownTimer);
        whatsappReplyCountdownTimer = null;
      }
    };
    update();
    if (whatsappReplyCountdownTimer === null && windowState.expiresAt && Number(windowState.expiresAt) > Date.now()) {
      whatsappReplyCountdownTimer = setInterval(update, 1000);
    }
  }

  function closeComposerRouteMenu({ restoreFocus = false } = {}) {
    const menu = $("composerRouteMenu");
    const button = $("composerRouteButton");
    if (!menu || !button) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (restoreFocus) button.focus();
  }

  function closeComposerMoreMenu({ restoreFocus = false } = {}) {
    const menu = $("composerMoreMenu");
    const button = $("composerMoreButton");
    if (!menu || !button || menu.hidden) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (restoreFocus) button.focus();
  }

  function toggleComposerMoreMenu() {
    const menu = $("composerMoreMenu");
    const button = $("composerMoreButton");
    if (!menu || !button || button.disabled || button.hidden) return;
    const opening = menu.hidden;
    if (opening) {
      closeEmojiPicker();
      closeComposerRouteMenu();
    }
    menu.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));
    if (opening) menu.querySelector("button:not([hidden]):not(:disabled)")?.focus();
  }

  const COMPOSER_EMOJI_OPTIONS = Object.freeze([
    "😀", "😁", "😂", "🤣", "😊", "😍", "🥰", "😘",
    "😎", "🤔", "😅", "😢", "😭", "😡", "👍", "👎",
    "👏", "🙏", "🔥", "✨", "💯", "🎉", "❤️", "🧡",
    "💛", "💚", "💙", "💜", "🖤", "🤍", "💔", "⭐",
    "✅", "❌", "⚠️", "📌", "📎", "📝", "📞", "💬",
    "👋", "🤝", "💪", "🙌", "👌", "✌️", "🤞", "🫡"
  ]);

  function ensureEmojiPickerPanel() {
    const panel = $("emojiPickerPanel");
    if (!panel || panel.dataset.ready === "1") return panel;
    panel.replaceChildren();
    COMPOSER_EMOJI_OPTIONS.forEach((emoji) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.action = "insert-emoji";
      button.dataset.emoji = emoji;
      button.setAttribute("aria-label", `Insert ${emoji}`);
      button.textContent = emoji;
      panel.append(button);
    });
    panel.dataset.ready = "1";
    return panel;
  }

  function closeEmojiPicker({ restoreFocus = false } = {}) {
    const panel = $("emojiPickerPanel");
    const button = $("emojiPickerButton");
    if (!panel || !button || panel.hidden) return;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (restoreFocus) button.focus();
  }

  function toggleEmojiPicker() {
    const panel = ensureEmojiPickerPanel();
    const button = $("emojiPickerButton");
    if (!panel || !button || button.disabled) return;
    const opening = panel.hidden;
    if (opening) {
      closeComposerRouteMenu();
      closeComposerMoreMenu();
    }
    panel.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));
    if (opening) panel.querySelector("button")?.focus();
  }

  function insertComposerEmoji(emoji) {
    const value = String(emoji || "").trim();
    const input = $("messageInput");
    if (!value || !input || input.disabled) return;
    const start = Number.isFinite(input.selectionStart) ? input.selectionStart : input.value.length;
    const end = Number.isFinite(input.selectionEnd) ? input.selectionEnd : start;
    input.setRangeText(value, start, end, "end");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    resizeComposer();
    closeEmojiPicker();
    input.focus();
  }

  function toggleComposerRouteMenu() {
    const conversation = selectedConversation();
    const menu = $("composerRouteMenu");
    const button = $("composerRouteButton");
    if (!conversation || !menu || !button || button.disabled) return;
    const opening = menu.hidden;
    if (opening) {
      closeEmojiPicker();
      closeComposerMoreMenu();
    }
    menu.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));
    if (opening) menu.querySelector("button:not(:disabled)")?.focus();
  }

  function chooseComposerRoute(index) {
    const conversation = selectedConversation();
    const route = conversationRoutes(conversation)[Number(index)];
    if (!conversation || !route || !route.enabled) return;
    state.composerRoutes.set(conversation.conversationId, conversationRouteKey(route));
    closeComposerRouteMenu();
    renderComposerState();
  }

  function selectRequestedComposerRoute(conversationId, requestedRoute) {
    const conversation = state.conversations.find((item) => item.conversationId === conversationId);
    if (!conversation || !requestedRoute?.channelId) return false;
    const routes = conversationRoutes(conversation);
    const exact = routes.find((route) => route.channelId === requestedRoute.channelId &&
      (!requestedRoute.identityId || route.identityId === requestedRoute.identityId));
    const selected = exact || routes.find((route) => route.channelId === requestedRoute.channelId);
    if (!selected) return false;
    // A route chosen from a contact is an explicit agent choice. Keep that
    // route selected even when its WhatsApp free-form window is closed; the
    // composer will block text while leaving templates and route switching
    // available instead of silently falling back to another provider.
    state.composerRoutes.set(conversationId, conversationRouteKey(selected));
    if (state.selectedConversationId === conversationId) renderComposerState();
    return true;
  }

  function renderComposerRouteControl(conversation, selectedRoute = selectedComposerRoute(conversation)) {
    const button = $("composerRouteButton");
    const logo = $("composerRouteLogo");
    const name = $("composerRouteName");
    const menu = $("composerRouteMenu");
    if (!button || !logo || !name || !menu) return;
    const routes = conversationRoutes(conversation);
    const replying = state.replyingTo?.conversationId === conversation?.conversationId;
    button.hidden = !conversation || !routes.length;
    button.disabled = !selectedRoute || replying;
    button.title = selectedRoute?.channelName || "Choose sending channel";
    button.setAttribute("aria-label", selectedRoute
      ? `Sending channel: ${selectedRoute.channelName || "Channel"}`
      : "Choose sending channel");
    logo.replaceChildren();
    name.textContent = selectedRoute?.channelName || "";
    if (selectedRoute) {
      logo.append(providerLogo(selectedRoute.connectorType, "composer-route-logo"));
      name.textContent ||= "Channel";
    }
    menu.replaceChildren();
    routes.forEach((route, index) => {
      const option = element("button", "composer-route-option");
      option.type = "button";
      option.role = "menuitem";
      option.dataset.action = "choose-composer-route";
      option.dataset.routeIndex = String(index);
      option.disabled = !route.enabled;
      option.classList.toggle("is-selected", selectedRoute && conversationRouteKey(route) === conversationRouteKey(selectedRoute));
      option.append(providerLogo(route.connectorType, "composer-route-option-logo"));
      const copy = element("span", "composer-route-option-copy");
      copy.append(element("strong", "", route.channelName || "Channel"));
      option.append(copy);
      menu.append(option);
    });
    if (replying) closeComposerRouteMenu();
  }

  function renderComposerState() {
    const conversation = selectedConversation();
    const route = selectedComposerRoute(conversation);
    const whatsapp = isWhatsAppRoute(route);
    const timedRoute = isTimedReplyRoute(route);
    const windowState = timedReplyWindow(conversation, route);
    const providerLabel = windowState.providerLabel || timedReplyProviderLabel(route);
    const permissionBlocked = Boolean(conversation && !hasChatReplyAccess(conversation));
    const windowBlocked = Boolean(conversation && timedRoute && !windowState.allowed);
    const blocked = permissionBlocked || windowBlocked;
    const input = $("messageInput");
    const send = $("sendButton");
    const attach = $("attachmentButton");
    const emojiButton = $("emojiPickerButton");
    const template = $("templateButton");
    const payment = $("paymentButton");
    const note = $("noteButton");
    const moreButton = $("composerMoreButton");
    renderComposerReply();
    template.hidden = !whatsapp || permissionBlocked;
    // Interactive payment requests require an open customer-care window (unlike templates).
    if (payment) {
      payment.hidden = !whatsapp || permissionBlocked || windowBlocked;
      payment.disabled = !whatsapp || permissionBlocked || windowBlocked;
      payment.title = permissionBlocked
        ? "You cannot reply in this conversation"
        : windowBlocked
          ? "Payment requests need an open WhatsApp reply window"
          : "Send a WhatsApp payment request";
    }
    if (note) {
      note.hidden = !conversation;
      note.disabled = !conversation || permissionBlocked;
      note.title = permissionBlocked
        ? "You cannot add notes in this conversation"
        : "Add internal note";
    }
    if (moreButton) {
      moreButton.hidden = !conversation;
      moreButton.disabled = !conversation || permissionBlocked;
      moreButton.title = permissionBlocked
        ? "You cannot use more actions in this conversation"
        : "More actions";
      if (moreButton.hidden || moreButton.disabled) closeComposerMoreMenu();
    }
    input.disabled = blocked;
    send.disabled = blocked;
    const attachmentSupported = supportsChatAttachments(conversation);
    attach.disabled = blocked || !attachmentSupported;
    if (emojiButton) {
      emojiButton.disabled = blocked;
      if (blocked) closeEmojiPicker();
    }
    input.placeholder = permissionBlocked
      ? (chatPermissionScope("reply") === "assigned"
        ? "You can only reply to conversations assigned to you"
        : "You do not have permission to reply")
      : windowBlocked
        ? (whatsapp
          ? "The customer has not messaged on WhatsApp in the last 24 hours. You can only send approved WhatsApp message templates"
          : `The customer has not messaged on ${providerLabel} in the last 24 hours.`)
        : "Message...";
    $("messageForm").classList.toggle("is-window-closed", blocked);
    attach.title = permissionBlocked ? "You cannot reply in this conversation"
      : !attachmentSupported ? "Attachments are available for WhatsApp, Telegram, Messenger, and Instagram conversations"
      : windowBlocked
        ? (whatsapp ? "Send an approved template to reopen the conversation" : `${providerLabel} reply window is closed`)
        : "Attach files";
    renderComposerRouteControl(conversation, route);
    renderAttachmentQueue();
    syncWhatsAppReplyCountdown(conversation);
    scheduleComposerResize();
  }

  let contactIdentityDraftSequence = 0;

  function identityLabel(platform) {
    return identityPlatforms[platform]?.label || capitalize(String(platform || "Identity"));
  }

  function identityDraft(identity = {}, platform = "whatsapp") {
    const normalized = normalizeContactIdentity({ platform, ...identity }, {}, contactIdentityDraftSequence);
    return {
      ...normalized,
      clientKey: String(identity.clientKey || identity.identityId || `draft-${++contactIdentityDraftSequence}`),
      identityId: String(identity.identityId || ""),
      platform: normalized.platform || platform,
      profileId: normalized.profileId || "",
      username: normalized.username || "",
      phoneNumber: normalized.phoneNumber || "",
      isPrimary: identity.isPrimary === true,
      bindings: normalized.bindings || [],
    };
  }

  function identityHasHistory(identity) {
    if (!identity) return false;
    if (identity.conversationId || identity.lastConversationId || identity.lastInboundAt ||
        identity.lastOutboundAt || identity.lastMessageAt) return true;
    return asItems(identity.bindings || identity.routes).some((binding) =>
      binding.conversationId || binding.lastConversationId || binding.lastInboundAt ||
      binding.lastOutboundAt || binding.lastMessageAt || binding.lastUsedAt);
  }

  function identityRequestPayload(identity) {
    const platform = connectorPlatform(identity.platform) || identity.platform;
    const profileId = String(identity.profileId || identity.channelProfileId || "").trim();
    const bindings = asItems(identity.bindings || identity.routes).map((binding) => ({
      channelId: String(binding.channelId || ""),
      scopedProfileId: String(binding.scopedProfileId || binding.channelProfileId || profileId).trim(),
    })).filter((binding) => binding.channelId);
    const payload = {
      platform,
      profileId,
      channelProfileId: profileId,
      username: String(identity.username || "").trim(),
      // WhatsApp uses one canonical UI value. Keep the legacy phone field in
      // sync for API compatibility while avoiding a second, conflicting input.
      phoneNumber: platform === "whatsapp" ? profileId : String(identity.phoneNumber || "").trim(),
      displayName: String(identity.displayName || "").trim(),
      metadata: identity.metadata && typeof identity.metadata === "object" ? identity.metadata : {},
      isPrimary: identity.isPrimary === true,
      bindings,
    };
    return payload;
  }

  function identityChannels(platform, bindings = []) {
    const matched = state.channels.filter((channel) => connectorPlatform(channel.connectorType) === platform);
    const byId = new Map(matched.map((channel) => [channel.channelId, channel]));
    asItems(bindings).forEach((binding) => {
      if (!binding.channelId || byId.has(binding.channelId)) return;
      byId.set(binding.channelId, {
        channelId: binding.channelId,
        name: binding.channelName || "Unavailable route",
        connectorType: binding.connectorType || platform,
        enabled: false,
        health: "disconnected",
      });
    });
    return [...byId.values()];
  }

  function collectIdentityDrafts(host, fallbackDrafts = []) {
    if (!host) return fallbackDrafts;
    const fallback = new Map(fallbackDrafts.map((draft) => [draft.clientKey, draft]));
    return [...host.querySelectorAll("[data-contact-identity-key]")].map((card) => {
      const clientKey = card.dataset.contactIdentityKey;
      const previous = fallback.get(clientKey) || {};
      const platform = connectorPlatform(card.dataset.platform) || "email";
      const profileId = card.querySelector("[data-identity-profile]")?.value || "";
      const routeProfileInputs = [...card.querySelectorAll("[data-identity-route-profile]")];
      const checkedRoutes = [...card.querySelectorAll("[data-identity-route]:checked")].map((input) => {
        const existing = asItems(previous.bindings).find((binding) => binding.channelId === input.value);
        const channel = channelFor(input.value);
        const scopedProfileId = String(routeProfileInputs.find((field) =>
          field.dataset.identityRouteProfile === input.value)?.value || existing?.scopedProfileId || profileId).trim();
        return normalizeIdentityBinding({
          ...existing,
          channelId: input.value,
          scopedProfileId,
          channelName: channel.name,
          connectorType: channel.connectorType,
          eligible: channel.enabled !== false && channel.health === "connected",
        }, previous);
      });
      return identityDraft({
        ...previous,
        clientKey,
        platform,
        profileId,
        username: card.querySelector("[data-identity-username]")?.value || "",
        displayName: card.querySelector("[data-identity-display-name]")?.value || "",
        phoneNumber: card.querySelector("[data-identity-phone]")?.value || "",
        isPrimary: card.querySelector("[data-identity-primary]")?.checked === true,
        bindings: checkedRoutes,
      }, platform);
    });
  }

  function renderContactIdentityList(host, drafts, mode) {
    if (!host) return;
    host.replaceChildren();
    if (!drafts.length) {
      host.append(element("div", "contact-identities-empty", "No platform identities yet. Add one when you are ready."));
      return;
    }
    drafts.forEach((draft, index) => {
      const persisted = Boolean(draft.identityId);
      const expanded = !persisted;
      const card = element("article", `contact-identity-card${draft.isPrimary ? " is-primary" : ""}${expanded ? " is-expanded" : ""}`);
      card.dataset.contactIdentityKey = draft.clientKey;
      card.dataset.platform = draft.platform;
      const profile = identityPlatforms[draft.platform] || identityPlatforms.email;
      const summary = element("div", "contact-identity-summary");
      const platformBadge = element("span", "contact-identity-platform-badge", profile.label);
      platformBadge.dataset.platform = draft.platform;
      const summaryCopy = element("div", "contact-identity-summary-copy");
      summaryCopy.append(
        element("span", "contact-identity-profile-label", profile.profileLabel),
        element("strong", "contact-identity-profile-value", draft.profileId || "Not entered"),
      );
      summary.append(platformBadge, summaryCopy);

      if (persisted && mode === "edit") {
        const contact = state.contacts.find((item) => item.contactId === state.selectedContactId);
        const routes = contact ? contactPlatformRoutes(contact, draft.platform, draft.identityId) : [];
        const eligibleRoutes = routes.filter((route) => route.eligible);
        const defaultRoute = eligibleRoutes[0] || null;
        const messageSplit = element("div", "identity-message-split");
        const message = element("button", "identity-message-main", "Message");
        message.type = "button";
        message.dataset.action = "open-contact-identity-default";
        message.dataset.contactId = contact?.contactId || "";
        message.dataset.identityId = draft.identityId;
        message.disabled = !defaultRoute;
        message.title = defaultRoute
          ? `Message using ${defaultRoute.channelName || profile.label}`
          : `No available ${profile.label} route`;
        const chooseRoute = element("button", "identity-message-menu", "▾");
        chooseRoute.type = "button";
        chooseRoute.dataset.action = "choose-contact-identity-route";
        chooseRoute.dataset.contactId = contact?.contactId || "";
        chooseRoute.dataset.identityId = draft.identityId;
        chooseRoute.disabled = !eligibleRoutes.length;
        chooseRoute.setAttribute("aria-haspopup", "menu");
        chooseRoute.setAttribute("aria-expanded", "false");
        chooseRoute.setAttribute("aria-label", `Choose ${profile.label} channel`);
        chooseRoute.title = "Choose another connected channel";
        messageSplit.append(message, chooseRoute);
        summary.append(messageSplit);
      }

      const expand = element("button", "identity-expand-button", expanded ? "⌃" : "⌄");
      expand.type = "button";
      expand.dataset.action = "toggle-contact-identity-details";
      expand.setAttribute("aria-expanded", String(expanded));
      expand.setAttribute("aria-label", `${expanded ? "Collapse" : "Expand"} ${profile.label} identity details`);
      summary.append(expand);

      const details = element("div", "contact-identity-details");
      details.hidden = !expanded;
      if (!persisted) {
        const head = element("div", "contact-identity-card-head");
        const platforms = element("div", "identity-platform-options");
        Object.entries(identityPlatforms).forEach(([value, optionProfile]) => {
          const button = element("button", `identity-platform-button${draft.platform === value ? " is-selected" : ""}`, optionProfile.label);
          button.type = "button";
          button.dataset.action = "choose-contact-identity-platform";
          button.dataset.identityMode = mode;
          button.dataset.identityKey = draft.clientKey;
          button.dataset.platform = value;
          button.setAttribute("aria-pressed", String(draft.platform === value));
          platforms.append(button);
        });
        const remove = element("button", "identity-remove-button", "×");
        remove.type = "button";
        remove.dataset.action = "remove-contact-identity";
        remove.dataset.identityMode = mode;
        remove.dataset.identityKey = draft.clientKey;
        remove.setAttribute("aria-label", `Remove ${identityLabel(draft.platform)} identity`);
        head.append(platforms, remove);
        details.append(head);
      }

      const fields = element("div", "contact-identity-fields");
      const profileLabel = element("label", "field-label", profile.profileLabel);
      const profileInput = document.createElement("input");
      profileInput.className = "text-field";
      profileInput.value = draft.profileId;
      profileInput.placeholder = profile.profilePlaceholder;
      profileInput.type = draft.platform === "email" ? "email" : "text";
      profileInput.maxLength = 200;
      profileInput.dataset.identityProfile = "";
      profileInput.readOnly = Boolean(draft.identityId);
      if (draft.identityId) {
        profileInput.title = "An existing channel profile ID cannot be changed. Add another identity instead.";
        profileInput.setAttribute("aria-readonly", "true");
      }
      profileLabel.append(profileInput);
      if (draft.identityId) profileLabel.append(element("span", "field-help", "Existing profile IDs are read only."));
      const usernameLabel = element("label", "field-label", "Username");
      const username = document.createElement("input");
      username.className = "text-field";
      username.value = draft.username;
      username.placeholder = "Optional username or handle";
      username.maxLength = 160;
      username.dataset.identityUsername = "";
      usernameLabel.append(username);
      const displayNameLabel = element("label", "field-label", "Display name");
      const displayName = document.createElement("input");
      displayName.className = "text-field";
      displayName.value = draft.displayName || "";
      displayName.placeholder = "Optional platform display name";
      displayName.maxLength = 160;
      displayName.dataset.identityDisplayName = "";
      displayNameLabel.append(displayName);
      if (draft.platform === "whatsapp") profileInput.inputMode = "tel";
      fields.append(profileLabel, usernameLabel, displayNameLabel);
      const routeFieldset = element("fieldset", "identity-route-fieldset");
      routeFieldset.append(element("legend", "", "Connected routes"));
      const routeOptions = element("div", "identity-route-options");
      const boundChannelIds = new Set(asItems(draft.bindings).map((binding) => binding.channelId));
      const availableChannels = identityChannels(draft.platform, draft.bindings).filter((channel) =>
        boundChannelIds.has(channel.channelId) || (channel.enabled !== false && channel.health === "connected"));
      if (!availableChannels.length) {
        routeOptions.append(element("span", "identity-route-empty", draft.platform === "email"
          ? "Email can be saved without a connected messaging route."
          : "No matching channel is connected yet."));
      } else availableChannels.forEach((channel) => {
        const existingBinding = asItems(draft.bindings).find((binding) => binding.channelId === channel.channelId);
        const routeHasHistory = Boolean(existingBinding && (
          existingBinding.conversationId || existingBinding.lastConversationId || existingBinding.lastInboundAt ||
          existingBinding.lastOutboundAt || existingBinding.lastMessageAt
        ));
        const routeRow = element("div", "identity-route-option-row");
        const option = element("label", "identity-route-option");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = channel.channelId;
        checkbox.dataset.identityRoute = "";
        checkbox.checked = asItems(draft.bindings).some((binding) => binding.channelId === channel.channelId);
        checkbox.disabled = routeHasHistory || (!checkbox.checked && (channel.enabled === false || channel.health !== "connected"));
        if (routeHasHistory) {
          checkbox.title = "This route has conversation history and cannot be removed.";
        }
        option.append(checkbox, document.createTextNode(`${channel.name}${channel.enabled === false ? " · unavailable" : ""}`));
        const scopedProfile = document.createElement("input");
        scopedProfile.className = "text-field identity-route-profile";
        scopedProfile.value = String(existingBinding?.scopedProfileId || draft.profileId || "");
        scopedProfile.placeholder = "Channel-scoped profile ID";
        scopedProfile.maxLength = 512;
        scopedProfile.dataset.identityRouteProfile = channel.channelId;
        scopedProfile.setAttribute("aria-label", `${channel.name} scoped profile ID`);
        scopedProfile.disabled = channel.enabled === false || channel.health !== "connected";
        scopedProfile.readOnly = Boolean(existingBinding);
        if (existingBinding) {
          scopedProfile.title = routeHasHistory
            ? "This route has conversation history and its profile ID cannot be changed."
            : "An existing channel route ID cannot be changed. Remove the route and add a new one instead.";
        }
        routeRow.append(option, scopedProfile);
        if (routeHasHistory) {
          routeRow.append(element("span", "field-help", "Used by conversation history · locked"));
        }
        routeOptions.append(routeRow);
      });
      routeFieldset.append(routeOptions);
      fields.append(routeFieldset);
      const primary = element("label", "identity-primary-control");
      const primaryInput = document.createElement("input");
      primaryInput.type = "radio";
      primaryInput.name = `${mode}-primary-contact-identity`;
      primaryInput.dataset.identityPrimary = "";
      primaryInput.checked = draft.isPrimary || (!drafts.some((item) => item.isPrimary) && index === 0);
      primary.append(primaryInput, document.createTextNode("Primary identity"));
      fields.append(primary);
      details.append(fields);
      card.append(summary, details);
      host.append(card);
    });
  }

  function collectContactPlatformIds(host) {
    const ids = Object.fromEntries(Object.keys(identityPlatforms).map((platform) => [platform, ""]));
    host?.querySelectorAll("[data-contact-platform-id]").forEach((input) => {
      const platform = connectorPlatform(input.dataset.contactPlatformId);
      if (platform) ids[platform] = String(input.value || "").trim();
    });
    return ids;
  }

  function validateContactPlatformIds(ids) {
    const normalized = Object.fromEntries(Object.keys(identityPlatforms).map((platform) => [
      platform,
      String(ids?.[platform] || "").trim(),
    ]));
    if (!Object.values(normalized).some(Boolean)) {
      throw new Error("Enter at least one WhatsApp, Telegram, Instagram, Facebook or Email ID.");
    }
    return normalized;
  }

  function visibleContactPlatformIdDraft(host) {
    const ids = {};
    host?.querySelectorAll("[data-contact-platform-id]").forEach((input) => {
      const platform = connectorPlatform(input.dataset.contactPlatformId);
      if (platform) ids[platform] = String(input.value || "");
    });
    return ids;
  }

  function missingContactPlatforms() {
    const visible = new Set($("contactEditPlatformIds")?.querySelectorAll("[data-contact-platform-id]") || []);
    const shownPlatforms = new Set([...visible].map((input) => connectorPlatform(input.dataset.contactPlatformId)).filter(Boolean));
    return Object.entries(identityPlatforms).filter(([platform]) => !shownPlatforms.has(platform));
  }

  function refreshContactPlatformAddControl() {
    const control = $("contactEditPlatformAdd");
    const button = $("contactEditPlatformAddButton");
    if (!control || !button) return;
    const missing = missingContactPlatforms();
    control.hidden = !missing.length;
    button.toggleAttribute("disabled", !missing.length);
    if (!missing.length) closeContactPlatformMenu();
  }

  function renderContactPlatformIdFields(host, contact = null, mode = "create", options = {}) {
    if (!host) return;
    host.replaceChildren();
    const ids = { ...contactPlatformIds(contact || {}), ...(options.draftIds || {}) };
    const visiblePlatforms = new Set(options.visiblePlatforms || []);
    Object.entries(identityPlatforms).filter(([platform]) =>
      mode !== "edit" || Boolean(ids[platform]) || visiblePlatforms.has(platform)).forEach(([platform, profile]) => {
      const value = ids[platform] || "";
      const identity = asItems(contact?.identities).find((item) => item.platform === platform) || null;
      const locked = Boolean(identity && value && identityHasHistory(identity));
      const row = element("div", "contact-platform-id-row");
      const badge = element("span", "contact-identity-platform-badge", profile.label);
      badge.dataset.platform = platform;
      const label = element("label", "field-label contact-platform-id-field", profile.profileLabel);
      const input = document.createElement("input");
      input.className = "text-field";
      input.type = platform === "email" ? "email" : "text";
      input.inputMode = platform === "whatsapp" ? "tel" : platform === "email" ? "email" : "text";
      input.maxLength = 200;
      input.placeholder = profile.profilePlaceholder;
      input.value = value;
      input.dataset.contactPlatformId = platform;
      input.autocomplete = platform === "email" ? "email" : "off";
      input.readOnly = locked;
      if (locked) {
        input.title = "This ID is used by conversation history and cannot be changed.";
        input.setAttribute("aria-readonly", "true");
      }
      label.append(input);
      if (locked) label.append(element("span", "field-help", "Used by conversation history · locked"));
      row.append(badge, label);

      if (mode === "edit" && contact && identity && value) {
        const routes = contactPlatformRoutes(contact, platform, identity.identityId);
        const eligibleRoutes = routes.filter((route) => route.eligible);
        const defaultRoute = eligibleRoutes[0] || null;
        const actions = element("div", "identity-message-split");
        const message = element("button", "identity-message-main", "Message");
        message.type = "button";
        message.dataset.action = "open-contact-identity-default";
        message.dataset.contactId = contact.contactId;
        message.dataset.identityId = identity.identityId;
        message.disabled = !defaultRoute;
        message.title = defaultRoute
          ? `Message using ${defaultRoute.channelName || profile.label}`
          : `No available ${profile.label} route`;
        const choose = element("button", "identity-message-menu", "▾");
        choose.type = "button";
        choose.dataset.action = "choose-contact-identity-route";
        choose.dataset.contactId = contact.contactId;
        choose.dataset.identityId = identity.identityId;
        choose.disabled = !eligibleRoutes.length;
        choose.setAttribute("aria-haspopup", "menu");
        choose.setAttribute("aria-expanded", "false");
        choose.setAttribute("aria-label", `Choose ${profile.label} channel`);
        choose.title = "Choose another connected channel";
        actions.append(message, choose);
        row.append(actions);
      } else {
        row.append(element("span", "contact-platform-id-action-spacer", ""));
      }
      host.append(row);
    });
    if (mode === "edit") refreshContactPlatformAddControl();
  }

  function addContactPlatformId(value) {
    const platform = connectorPlatform(value);
    const host = $("contactEditPlatformIds");
    const contact = state.contacts.find((item) => item.contactId === state.selectedContactId);
    if (!platform || !host || !contact) return;
    closeContactPlatformMenu();
    const visiblePlatforms = [...host.querySelectorAll("[data-contact-platform-id]")]
      .map((input) => connectorPlatform(input.dataset.contactPlatformId)).filter(Boolean);
    if (visiblePlatforms.includes(platform)) return;
    const draftIds = visibleContactPlatformIdDraft(host);
    visiblePlatforms.push(platform);
    renderContactPlatformIdFields(host, normalizeContact(contact), "edit", { visiblePlatforms, draftIds });
    host.querySelector(`[data-contact-platform-id="${CSS.escape(platform)}"]`)?.focus();
  }

  function contactIdentityDraftContext(mode) {
    const createMode = mode === "create";
    return {
      host: $(createMode ? "contactCreateIdentities" : "contactEditIdentities"),
      drafts: createMode ? state.contactCreateIdentityDrafts : state.contactEditIdentityDrafts,
      set(next) {
        if (createMode) state.contactCreateIdentityDrafts = next;
        else state.contactEditIdentityDrafts = next;
      },
    };
  }

  function refreshContactIdentityDrafts(mode, mutate) {
    const context = contactIdentityDraftContext(mode);
    let drafts = collectIdentityDrafts(context.host, context.drafts);
    drafts = mutate(drafts) || drafts;
    if (drafts.length && !drafts.some((draft) => draft.isPrimary)) drafts[0].isPrimary = true;
    context.set(drafts);
    renderContactIdentityList(context.host, drafts, mode);
  }

  function contactLastActive(contact) {
    const values = [
      ...state.conversations.filter((conversation) => conversation.contactId === contact.contactId).map((conversation) => conversation.lastMessageAt),
      ...contact.identities.flatMap((identity) => [identity.lastMessageAt, ...identity.bindings.map((binding) => binding.lastUsedAt)]),
    ].filter(Boolean).map((value) => new Date(value)).filter((value) => !Number.isNaN(value.getTime()));
    return values.sort((a, b) => b - a)[0]?.toISOString() || "";
  }

  function renderContacts() {
    const contacts = state.contacts;
    const pageSize = Math.max(1, Number(state.contactPageSize) || CONTACT_PAGE_SIZE);
    let total = Math.max(0, Number(state.contactTotal) || 0);
    if (!total && contacts.length) {
      total = ((Math.max(1, state.contactPage) - 1) * pageSize) + contacts.length + (state.contactNextCursor ? 1 : 0);
    }
    const totalPages = Math.max(1, Math.ceil(Math.max(total, 1) / pageSize));
    if (total && state.contactPage > totalPages) state.contactPage = totalPages;
    const start = contacts.length ? ((state.contactPage - 1) * pageSize) + 1 : 0;
    const end = contacts.length ? start + contacts.length - 1 : 0;
    const countNode = $("contactCount");
    if (countNode) {
      if (state.contactsLoadingMore && !contacts.length && !total) {
        countNode.textContent = "Loading contacts…";
      } else if (!total && !contacts.length) {
        countNode.textContent = "0 contacts";
      } else if (state.contactNextCursor && total <= end) {
        countNode.textContent = `${Math.max(total, end)}+ contacts`;
      } else {
        countNode.textContent = total === 1 ? "1 contact" : `${total} contacts`;
      }
    }
    const pageLabel = $("contactPageLabel");
    if (pageLabel) {
      if (state.contactsLoadingMore && !contacts.length && !total) {
        pageLabel.textContent = "…";
      } else if (contacts.length && total) {
        const knownTotal = Math.max(total, end);
        pageLabel.textContent = state.contactNextCursor && knownTotal <= end
          ? `${start}–${end} · Page ${state.contactPage}`
          : `${start}–${end} of ${knownTotal} · Page ${state.contactPage} of ${Math.max(1, Math.ceil(knownTotal / pageSize))}`;
      } else if (contacts.length) {
        pageLabel.textContent = `${start}–${end} · Page ${state.contactPage}`;
      } else {
        pageLabel.textContent = "0 of 0";
      }
    }
    const prevButton = $("contactPrevPage");
    const nextButton = $("contactNextPage");
    const hasNext = contactHasNextPage() || (contacts.length >= pageSize && Boolean(state.contactNextCursor));
    if (prevButton) prevButton.disabled = state.contactsLoadingMore || state.contactPage <= 1;
    if (nextButton) nextButton.disabled = state.contactsLoadingMore || !hasNext;
    const pagination = $("contactPagination");
    if (pagination) pagination.hidden = false;
    const selectHeader = $("contactSelectHeader");
    if (selectHeader) selectHeader.hidden = !state.contactSelectMode;
    const columnCount = state.contactSelectMode ? 8 : 7;
    const tbody = $("contactTableBody");
    tbody.replaceChildren();
    renderContactBulkBar(contacts);
    if (state.contactsLoadingMore && !contacts.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = columnCount;
      cell.className = "empty-list";
      cell.textContent = "Loading contacts…";
      row.append(cell);
      tbody.append(row);
      return;
    }
    if (!contacts.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = columnCount;
      cell.className = "empty-list";
      cell.textContent = state.contactsLoadError
        ? state.contactsLoadError
        : state.contactSearch.trim()
          ? "No contacts match your search."
          : "No contacts yet.";
      row.append(cell);
      tbody.append(row);
      return;
    }
    contacts.forEach((contact) => {
      const checked = state.contactSelectMode && state.selectedContactIds.has(contact.contactId);
      const row = document.createElement("tr");
      row.dataset.contactId = contact.contactId;
      row.tabIndex = 0;
      row.classList.toggle("is-selected", !state.contactSelectMode && contact.contactId === state.selectedContactId);
      row.classList.toggle("is-checked", checked);
      row.setAttribute("aria-label", state.contactSelectMode
        ? `${checked ? "Deselect" : "Select"} ${contact.displayName}`
        : `View and edit ${contact.displayName}`);
      if (state.contactSelectMode) {
        const selectCell = document.createElement("td");
        selectCell.className = "contact-select-col";
        const check = document.createElement("input");
        check.type = "checkbox";
        check.className = "contact-row-check";
        check.checked = checked;
        check.tabIndex = -1;
        check.setAttribute("aria-hidden", "true");
        selectCell.append(check);
        row.append(selectCell);
      }
      const identityCell = document.createElement("td");
      identityCell.className = "contact-name-col";
      const identity = element("div", "contact-cell");
      identity.append(element("strong", "", contact.displayName));
      identityCell.append(identity);
      row.append(identityCell);

      const companyCell = tableCell(contact.company || "—");
      companyCell.className = "contact-company-col";
      row.append(companyCell);

      const platformsCell = document.createElement("td");
      platformsCell.className = "contact-platforms-col";
      const logos = element("span", "contact-platform-logos");
      const platforms = [...new Set(
        (contact.identities || [])
          .map((item) => connectorPlatform(item.platform || item.connectorType))
          .filter(Boolean),
      )];
      // Prefer messaging platforms; fall back to email if that is all they have.
      const messagingPlatforms = platforms.filter((platform) => platform !== "email");
      (messagingPlatforms.length ? messagingPlatforms : platforms).forEach((platform) => {
        logos.append(providerLogo(platformConnectorType(platform), "contact-list-platform-logo"));
      });
      if (logos.childNodes.length) platformsCell.append(logos);
      else platformsCell.textContent = "—";
      row.append(platformsCell);

      const tagCell = document.createElement("td");
      tagCell.className = "contact-tags-col";
      const tagWrap = element("div", "tag-list");
      (contact.tags.length ? contact.tags.slice(0, 2) : ["—"]).forEach((tag) => tagWrap.append(element("span", "tag", tag)));
      tagCell.append(tagWrap);
      row.append(tagCell);

      const lastActive = contactLastActive(contact);
      const activityCell = tableCell(lastActive ? relativeTime(lastActive) : "—");
      activityCell.className = "contact-activity-col";
      row.append(activityCell);
      const statusCell = document.createElement("td");
      statusCell.className = "contact-status-col";
      const closed = contact.status === "inactive";
      statusCell.append(element("span", `status-chip${closed ? " is-inactive" : ""}`, closed ? "Closed" : "Open"));
      row.append(statusCell);

      const messageCell = document.createElement("td");
      messageCell.className = "contact-message-col";
      const messageButton = element("button", "secondary-button compact-button contact-message-button", "Message");
      messageButton.type = "button";
      messageButton.dataset.action = "open-contact-chat";
      messageButton.dataset.contactId = contact.contactId;
      messageButton.title = `Open chat with ${contact.displayName}`;
      messageButton.setAttribute("aria-label", `Message ${contact.displayName}`);
      messageCell.append(messageButton);
      row.append(messageCell);
      tbody.append(row);
    });
  }

  function visibleContactIds(contacts = state.contacts) {
    return contacts.map((contact) => String(contact.contactId || "")).filter(Boolean);
  }

  function canSelectContacts() {
    return hasPermission("contacts.edit") || hasPermission("contacts.delete");
  }

  function contactSelectAllState(contacts = state.contacts) {
    const visibleIds = visibleContactIds(contacts);
    const selectedVisible = visibleIds.filter((id) => state.selectedContactIds.has(id));
    const selectedCount = state.selectedContactIds.size;
    const allSelected = visibleIds.length > 0 && selectedVisible.length === visibleIds.length;
    return { visibleIds, selectedVisible, selectedCount, allSelected };
  }

  function syncContactSelectAllCheckbox(contacts = state.contacts) {
    const selectAll = $("contactSelectAll");
    if (!selectAll || !state.contactSelectMode) return;
    const { visibleIds, selectedVisible, allSelected } = contactSelectAllState(contacts);
    selectAll.disabled = state.bulkActionBusy || !visibleIds.length;
    selectAll.checked = allSelected;
    selectAll.indeterminate = false;
    selectAll.setAttribute("aria-checked", allSelected ? "true" : selectedVisible.length ? "mixed" : "false");
    const selectAllLabel = selectAll.closest("label");
    const copy = selectAllLabel?.querySelector("span");
    if (copy) copy.textContent = allSelected ? "Clear all" : "Select all";
  }

  function renderContactBulkBar(contacts = state.contacts) {
    const bar = $("contactBulkBar");
    const toggle = $("contactSelectToggle");
    const selectAll = $("contactSelectAll");
    const countNode = $("contactSelectedCount");
    const deleteButton = $("contactBulkDelete");
    const mergeButton = $("contactBulkMerge");
    const headingMerge = $("contactMergeHeading");
    const canSelect = canSelectContacts();
    if (toggle) {
      toggle.hidden = !canSelect;
      toggle.setAttribute("aria-pressed", String(state.contactSelectMode));
      toggle.classList.toggle("is-active", state.contactSelectMode);
    }
    if (headingMerge) {
      headingMerge.hidden = !hasPermission("contacts.edit");
      headingMerge.disabled = state.bulkActionBusy;
      headingMerge.classList.toggle("is-active", state.contactSelectMode);
      headingMerge.setAttribute("aria-pressed", String(state.contactSelectMode));
      const selectedCount = state.selectedContactIds.size;
      headingMerge.textContent = state.contactSelectMode && selectedCount >= 2
        ? `Merge Contacts (${selectedCount})`
        : "Merge Contacts";
    }
    if (!bar) return;
    bar.hidden = !state.contactSelectMode || !canSelect;
    if (!state.contactSelectMode) return;
    const { selectedCount } = contactSelectAllState(contacts);
    syncContactSelectAllCheckbox(contacts);
    if (countNode) countNode.textContent = selectedCount === 1 ? "1 selected" : `${selectedCount} selected`;
    if (mergeButton) {
      mergeButton.hidden = !hasPermission("contacts.edit");
      mergeButton.disabled = state.bulkActionBusy || selectedCount < 2;
    }
    if (deleteButton) {
      deleteButton.hidden = !hasPermission("contacts.delete");
      deleteButton.disabled = state.bulkActionBusy || !selectedCount;
    }
  }

  function updateContactSelectionUI(contacts = state.contacts) {
    renderContactBulkBar(contacts);
    if (!state.contactSelectMode) return;
    const tbody = $("contactTableBody");
    if (!tbody) return;
    for (const row of tbody.querySelectorAll("tr[data-contact-id]")) {
      const contactId = row.dataset.contactId;
      const checked = state.selectedContactIds.has(contactId);
      row.classList.toggle("is-checked", checked);
      const check = row.querySelector(".contact-row-check");
      if (check) check.checked = checked;
      const name = row.querySelector(".contact-cell strong")?.textContent || "contact";
      row.setAttribute("aria-label", `${checked ? "Deselect" : "Select"} ${name}`);
    }
    // Native checkbox clicks can undo checked after our handler; re-assert once.
    const allSelected = contactSelectAllState(contacts).allSelected;
    requestAnimationFrame(() => {
      const selectAll = $("contactSelectAll");
      if (!selectAll || !state.contactSelectMode) return;
      selectAll.checked = allSelected;
      selectAll.indeterminate = false;
    });
  }

  function setContactSelectMode(enabled) {
    if (!canSelectContacts()) {
      state.contactSelectMode = false;
      state.selectedContactIds = new Set();
      renderContacts();
      return;
    }
    state.contactSelectMode = Boolean(enabled);
    if (!state.contactSelectMode) state.selectedContactIds = new Set();
    if (state.contactSelectMode) closeContactEditor();
    renderContacts();
  }

  function toggleContactSelection(contactId, force) {
    if (!contactId || !state.contactSelectMode) return;
    const next = new Set(state.selectedContactIds);
    const shouldSelect = force === undefined ? !next.has(contactId) : Boolean(force);
    if (shouldSelect) next.add(contactId);
    else next.delete(contactId);
    state.selectedContactIds = next;
    updateContactSelectionUI();
  }

  function setContactSelectAll(checked) {
    const next = new Set(state.selectedContactIds);
    visibleContactIds().forEach((id) => {
      if (checked) next.add(id);
      else next.delete(id);
    });
    state.selectedContactIds = next;
    updateContactSelectionUI();
  }

  function toggleContactSelectAll() {
    if (state.bulkActionBusy) return;
    const visibleIds = visibleContactIds();
    if (!visibleIds.length) return;
    const allSelected = visibleIds.every((id) => state.selectedContactIds.has(id));
    const nextChecked = !allSelected;
    const selectAll = $("contactSelectAll");
    // Paint the intended master-checkbox state immediately, before row updates.
    if (selectAll) {
      selectAll.checked = nextChecked;
      selectAll.indeterminate = false;
      selectAll.setAttribute("aria-checked", nextChecked ? "true" : "false");
      const copy = selectAll.closest("label")?.querySelector("span");
      if (copy) copy.textContent = nextChecked ? "Clear all" : "Select all";
    }
    setContactSelectAll(nextChecked);
  }

  function contactListFiltersActive() {
    return Object.values(state.contactListFilters).some((values) => values.size);
  }

  async function ensureContactListCatalogue() {
    const api = state.api;
    if (state.contactListCatalogueApi === api && state.contactListCatalogue && Date.now() - state.contactListCatalogueAt < 5000) return state.contactListCatalogue;
    if (state.contactListCatalogueApi === api && state.contactListCataloguePromise) return state.contactListCataloguePromise;
    state.contactListCatalogueApi = api;
    const pending = (async () => {
      const contacts = new Map();
      for (let page = 1; ; page++) {
        const data = await api.listContacts({page, limit: 500, q: ""});
        const items = asItems(data.items || data).map(normalizeContact);
        const before = contacts.size;
        items.forEach((contact) => contacts.set(contact.contactId, contact));
        if (!items.length || contacts.size === before || contacts.size >= Number(data.total) || (!data.nextCursor && items.length < Number(data.pageSize || 500))) break;
      }
      const result = [...contacts.values()];
      if (state.api === api) {
        state.contactListCatalogue = result;
        state.contactListCatalogueAt = Date.now();
      }
      return result;
    })();
    state.contactListCataloguePromise = pending;
    try { return await pending; } finally {
      if (state.contactListCataloguePromise === pending) state.contactListCataloguePromise = null;
    }
  }

  function filteredContactCatalogue(pool, filters, query = "") {
    const needle = String(query || "").trim().toLocaleLowerCase();
    const selectedChannels = filters.channels || new Set();
    const selectedPlatforms = filters.platforms || new Set();
    const selectedCompanies = filters.companies || new Set();
    const selectedTags = filters.tags || new Set();
    return pool.filter((contact) => {
      if (selectedChannels.size) {
        const bound = new Set(contactBoundChannelIds(contact));
        if (![...selectedChannels].some((channelId) => bound.has(channelId))) return false;
      }
      if (selectedPlatforms.size) {
        const platforms = new Set(contactActivePlatforms(contact));
        if (![...selectedPlatforms].some((platform) => platforms.has(platform))) return false;
      }
      if (selectedCompanies.size) {
        if (!selectedCompanies.has(String(contact.company || "").trim())) return false;
      }
      if (selectedTags.size) {
        const tags = new Set((contact.tags || []).map((tag) => String(tag || "").trim()));
        if (![...selectedTags].some((tag) => tags.has(tag))) return false;
      }
      if (!needle) return true;
      const ids = contactPlatformIds(contact);
      const haystack = [
        contact.displayName,
        contact.company,
        ...(contact.tags || []),
        contact.channelProfileId,
        contact.phone,
        contact.email,
        ...Object.values(ids),
        ...contactBoundChannelIds(contact).map((channelId) => state.channels.find((channel) => channel.channelId === channelId)?.name || channelId),
      ].join(" ").toLocaleLowerCase();
      return haystack.includes(needle);
    });
  }

  function renderContactListFilterOptions(host) {
    const key = host.dataset.contactListFilter;
    const pool = state.contactListCatalogueApi === state.api ? state.contactListCatalogue || state.contacts : state.contacts;
    let options;
    if (key === "channels") options = state.channels.map((channel) => ({value:channel.channelId,connectorType:channel.connectorType,label:[channel.name,campaignChannelIdentifier(channel)].filter(Boolean).join(" · ")}));
    else if (key === "platforms") options = Object.entries(identityPlatforms).map(([value, platform]) => ({value,label:platform.label}));
    else options = [...new Set(pool.flatMap((contact) => key === "tags" ? contact.tags || [] : [contact.company]).map((value) => String(value || "").trim()).filter(Boolean))].map((value) => ({value,label:value}));
    const selected = state.contactListFilters[key];
    selected.forEach((value) => { if (!options.some((item) => item.value === value)) options.push({value,label:value}); });
    const query = host.querySelector("input[type=search]").value.trim().toLocaleLowerCase();
    const list = host.querySelector(".contact-filter-options");
    list.replaceChildren();
    options.sort((a,b) => a.label.localeCompare(b.label)).filter((item) => item.label.toLocaleLowerCase().includes(query)).forEach((item) => {
      const label = document.createElement("label");
      const checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.value = item.value; checkbox.checked = selected.has(item.value);
      const text = document.createElement("span"); text.textContent = item.label;
      label.append(checkbox);
      if (key === "channels") label.append(providerLogo(item.connectorType, "contact-filter-channel-logo"));
      label.append(text); list.append(label);
    });
    if (!list.childElementCount) list.textContent = "No matching options";
    host.querySelector("summary span").textContent = selected.size ? selected.size + " selected" : "Any " + ({companies:"company",tags:"tag",platforms:"platform",channels:"channel"}[key]);
  }

  function bindContactListFilters() {
    document.querySelectorAll("[data-contact-list-filter]").forEach((host) => {
      host.addEventListener("toggle", async () => {
        if (!host.open) return;
        document.querySelectorAll("[data-contact-list-filter]").forEach((other) => { if(other !== host) other.open = false; });
        renderContactListFilterOptions(host);
        try { await ensureContactListCatalogue(); renderContactListFilterOptions(host); }
        catch (error) { host.querySelector(".contact-filter-options").textContent = "Could not load options. Close and reopen to retry."; }
      });
      host.querySelector("input[type=search]").addEventListener("input", () => renderContactListFilterOptions(host));
      host.addEventListener("change", (event) => {
        if (event.target.type !== "checkbox") return;
        const selected = state.contactListFilters[host.dataset.contactListFilter];
        if(event.target.checked) selected.add(event.target.value); else selected.delete(event.target.value);
        renderContactListFilterOptions(host);
        state.selectedContactIds.clear(); loadContactsPage(1, {keepSelection:false});
      });
    });
    $("contactClearFilters").addEventListener("click", () => {
      Object.values(state.contactListFilters).forEach((selected) => selected.clear());
      document.querySelectorAll("[data-contact-list-filter]").forEach((host) => { host.querySelector("input[type=search]").value = ""; host.open = false; renderContactListFilterOptions(host); });
      state.selectedContactIds.clear(); loadContactsPage(1, {keepSelection:false});
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest("[data-contact-list-filter]")) document.querySelectorAll("[data-contact-list-filter]").forEach((host) => {host.open = false;});
    });
    document.addEventListener("keydown", (event) => {
      if(event.key === "Escape") document.querySelectorAll("[data-contact-list-filter][open]").forEach((host) => {host.open = false; host.querySelector("summary").focus();});
    });
  }

  async function loadContactsPage(page = 1, { keepSelection = true } = {}) {
    if (!state.api) return;
    const requestId = ++state.contactSearchRequestId;
    const q = state.contactSearch.trim();
    const safePage = Math.max(1, Number(page) || 1);
    state.contactsLoadingMore = true;
    state.contactsLoadError = "";
    state.contactPage = safePage;
    renderContacts();
    try {
      let data;
      if (contactListFiltersActive()) {
        const pool = await ensureContactListCatalogue();
        if (requestId !== state.contactSearchRequestId) return;
        const filtered = filteredContactCatalogue(pool, state.contactListFilters, q);
        const currentPage = Math.min(safePage, Math.max(1, Math.ceil(filtered.length / CONTACT_PAGE_SIZE)));
        state.contactPage = currentPage;
        data = {items:filtered.slice((currentPage-1)*CONTACT_PAGE_SIZE,currentPage*CONTACT_PAGE_SIZE),total:filtered.length,page:currentPage,pageSize:CONTACT_PAGE_SIZE,nextCursor:""};
      } else {
        data = await state.api.listContacts({page:safePage,limit:CONTACT_PAGE_SIZE,q});
      }
      if (requestId !== state.contactSearchRequestId) return;
      const fetched = asItems(data.items || data).map(normalizeContact);
      state.contacts = fetched;
      applyContactPageMeta({
        nextCursor: data.nextCursor,
        total: resolveContactTotal(data, fetched),
        page: data.page || safePage,
        pageSize: data.pageSize || CONTACT_PAGE_SIZE,
      });
      if (!keepSelection || !state.contacts.some((contact) => contact.contactId === state.selectedContactId)) {
        state.selectedContactId = null;
        closeContactEditor();
      }
    } catch (error) {
      if (requestId !== state.contactSearchRequestId) return;
      state.contactsLoadError = error.message || "Could not load contacts.";
      // Keep the previous catalogue/total so Prev/Next and counts stay usable after a blip.
    } finally {
      if (requestId === state.contactSearchRequestId) {
        state.contactsLoadingMore = false;
        renderContacts();
      }
    }
  }

  async function refreshContactsCatalogue({ reset = true } = {}) {
    await loadContactsPage(reset ? 1 : state.contactPage, { keepSelection: !reset });
  }

  function contactPlatformRoutes(contact, platform, identityId = "") {
    const routes = [];
    contact.identities.filter((identity) => identity.platform === platform && (!identityId || identity.identityId === identityId)).forEach((identity) => {
      if (platform === "email" && identity.profileId) {
        routes.push({
          key: `email:${identity.identityId}`,
          contactId: contact.contactId,
          identityId: identity.identityId,
          platform,
          profileId: identity.profileId,
          scopedProfileId: identity.profileId,
          channelId: "",
          channelName: identity.username || identity.profileId,
          connectorType: "email",
          conversationId: "",
          lastUsedAt: identity.lastMessageAt || "",
          eligible: true,
          kind: "email",
          isBound: true,
        });
        return;
      }
      const bindingByChannel = new Map(identity.bindings.map((binding) => [binding.channelId, binding]));
      // Keep saved routes, including unavailable historical routes, and also
      // offer every connected account for this provider. The server creates
      // the exact identity/channel binding when a new route is first used.
      const compatible = identityChannels(platform, identity.bindings).filter((channel) =>
        bindingByChannel.has(channel.channelId) ||
        (channel.enabled !== false && channel.health === "connected"));
      compatible.forEach((channel) => {
        const binding = bindingByChannel.get(channel.channelId) || null;
        const conversation = state.conversations.find((item) => item.contactId === contact.contactId &&
          ((item.contactIdentityId && item.contactIdentityId === identity.identityId && item.channelId === channel.channelId) ||
            (binding?.conversationId && item.conversationId === binding.conversationId))) ||
          state.conversations.find((item) => item.contactId === contact.contactId && !item.contactIdentityId &&
            item.channelId === channel.channelId && (!item.channelProfileId || item.channelProfileId === identity.profileId));
        routes.push({
          key: `${identity.identityId}:${channel.channelId}`,
          contactId: contact.contactId,
          identityId: identity.identityId,
          platform,
          profileId: identity.profileId,
          scopedProfileId: binding?.scopedProfileId || identity.profileId,
          username: identity.username,
          channelId: channel.channelId,
          channelName: binding?.channelName || channel.name,
          connectorType: binding?.connectorType || channel.connectorType,
          conversationId: conversation?.conversationId || binding?.conversationId || "",
          conversationStatus: conversation?.status || binding?.conversationStatus || "",
          lastUsedAt: conversation?.lastMessageAt || binding?.lastUsedAt || "",
          eligible: Boolean(conversation) || (binding?.eligible !== false && channel.enabled !== false && channel.health === "connected"),
          isBound: Boolean(binding),
          kind: "conversation",
        });
      });
    });
    const latest = routes.filter((route) => route.lastUsedAt).sort((a, b) => new Date(b.lastUsedAt) - new Date(a.lastUsedAt))[0];
    return routes.map((route) => ({ ...route, isLastUsed: Boolean(latest && latest.key === route.key) }))
      .sort((a, b) => Number(b.isLastUsed) - Number(a.isLastUsed) || Number(b.eligible) - Number(a.eligible) ||
        Number(b.isBound) - Number(a.isBound) ||
        new Date(b.lastUsedAt || 0) - new Date(a.lastUsedAt || 0));
  }

  async function openContactRoute(route) {
    if (!route?.eligible) return;
    closeContactRouteMenu();
    if (route.kind === "email") {
      window.location.href = `mailto:${encodeURIComponent(route.profileId)}`;
      return;
    }
    if (route.conversationId && state.conversations.some((conversation) => conversation.conversationId === route.conversationId)) {
      setRoute("inbox");
      await selectConversation(route.conversationId);
      selectRequestedComposerRoute(route.conversationId, route);
      return;
    }
    try {
      const result = await state.api.startContactConversation(route.contactId, route.identityId,
        route.channelId ? { channelId: route.channelId } : {});
      const conversationId = String(result.conversationId || result.item?.conversationId || "");
      await loadAll({ preserveSelection: false });
      setRoute("inbox");
      if (conversationId) {
        await selectConversation(conversationId);
        selectRequestedComposerRoute(conversationId, route);
      }
    } catch (error) {
      showToast("Conversation could not be opened", error.message, true);
    }
  }

  function closeContactRouteMenu({ restoreFocus = false } = {}) {
    const current = state.contactRouteMenu;
    if (!current) return;
    current.trigger?.setAttribute("aria-expanded", "false");
    current.trigger?.removeAttribute("aria-controls");
    current.menu?.remove();
    state.contactRouteMenu = null;
    if (restoreFocus && current.trigger?.isConnected) current.trigger.focus();
  }

  function positionAnchoredContactMenu(current, closeMenu) {
    if (!current?.trigger?.isConnected || !current?.menu?.isConnected) {
      closeMenu();
      return;
    }
    const triggerRect = current.trigger.getBoundingClientRect();
    if (triggerRect.bottom < 0 || triggerRect.top > window.innerHeight ||
        triggerRect.right < 0 || triggerRect.left > window.innerWidth) {
      closeMenu();
      return;
    }
    const edge = 8;
    const gap = 6;
    const width = Math.max(1, Math.min(340, window.innerWidth - (edge * 2)));
    current.menu.style.width = `${width}px`;
    current.menu.style.left = `${Math.min(Math.max(edge, triggerRect.right - width), window.innerWidth - width - edge)}px`;
    current.menu.style.top = `${triggerRect.bottom + gap}px`;
    current.menu.style.visibility = "hidden";
    const menuHeight = current.menu.getBoundingClientRect().height;
    const below = window.innerHeight - triggerRect.bottom - gap - edge;
    const above = triggerRect.top - gap - edge;
    const top = below < Math.min(menuHeight, 220) && above > below
      ? Math.max(edge, triggerRect.top - Math.min(menuHeight, above) - gap)
      : Math.min(triggerRect.bottom + gap, window.innerHeight - Math.min(menuHeight, window.innerHeight - (edge * 2)) - edge);
    current.menu.style.top = `${Math.max(edge, top)}px`;
    current.menu.style.visibility = "visible";
  }

  function positionContactRouteMenu() {
    positionAnchoredContactMenu(state.contactRouteMenu, closeContactRouteMenu);
  }

  function focusAnchoredMenuOption(menu, direction) {
    const options = [...menu.querySelectorAll('[role="menuitem"]:not(:disabled)')];
    if (!options.length) return;
    const currentIndex = options.indexOf(document.activeElement);
    let nextIndex;
    if (direction === "first") nextIndex = 0;
    else if (direction === "last") nextIndex = options.length - 1;
    else if (direction > 0) nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % options.length;
    else nextIndex = currentIndex < 0 ? options.length - 1 : (currentIndex - 1 + options.length) % options.length;
    options[nextIndex].focus();
  }

  function showContactRouteMenu(trigger, contact, platform, routes) {
    if (state.contactRouteMenu?.trigger === trigger) {
      closeContactRouteMenu({ restoreFocus: true });
      return;
    }
    closeContactRouteMenu();
    closeContactPlatformMenu();
    const menu = element("section", "contact-route-menu");
    const menuId = `contact-route-menu-${String(contact.contactId).replace(/[^a-z0-9_-]/gi, "-")}-${String(Date.now())}`;
    menu.id = menuId;
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", `Choose ${identityLabel(platform)} channel for ${contact.displayName}`);
    menu.append(element("div", "contact-route-menu-title", `Choose ${identityLabel(platform)} channel`));
    const defaultRoute = routes.find((route) => route.eligible) || null;
    routes.forEach((route, index) => {
      const button = element("button", "contact-route-menu-option");
      button.type = "button";
      button.dataset.action = "choose-contact-route";
      button.dataset.routeIndex = String(index);
      button.setAttribute("role", "menuitem");
      button.disabled = !route.eligible;
      const logo = element("span", "contact-route-menu-logo");
      logo.append(providerLogo(route.connectorType, "contact-route-provider-logo"));
      const copy = element("span", "contact-route-menu-copy");
      copy.append(
        element("strong", "", route.channelName || identityLabel(platform)),
        element("span", "contact-route-menu-profile", route.scopedProfileId || route.profileId || "No profile ID"),
      );
      if (route.lastUsedAt) copy.append(element("span", "contact-route-menu-used", `Last used ${relativeTime(route.lastUsedAt)}`));
      const isDefault = defaultRoute?.key === route.key;
      const statusText = !route.eligible ? "Unavailable"
        : isDefault && route.isLastUsed ? "Default · Last used"
          : isDefault ? "Default"
            : route.isBound ? "Available" : "New";
      const status = element("span", `contact-route-state${isDefault ? " is-default" : ""}${route.isLastUsed ? " is-last-used" : ""}`, statusText);
      button.append(logo, copy, status);
      menu.append(button);
    });
    menu.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        focusAnchoredMenuOption(menu, event.key === "ArrowDown" ? 1 : -1);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        focusAnchoredMenuOption(menu, event.key === "Home" ? "first" : "last");
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeContactRouteMenu({ restoreFocus: true });
      } else if (event.key === "Tab") {
        setTimeout(() => {
          if (state.contactRouteMenu?.menu === menu && !menu.contains(document.activeElement)) closeContactRouteMenu();
        }, 0);
      }
    });
    document.body.append(menu);
    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-controls", menuId);
    state.contactRouteMenu = { trigger, menu, routes, contactId: contact.contactId, platform };
    positionContactRouteMenu();
    focusAnchoredMenuOption(menu, "first");
  }

  function closeContactPlatformMenu({ restoreFocus = false } = {}) {
    const current = state.contactPlatformMenu;
    if (!current) return;
    current.trigger?.setAttribute("aria-expanded", "false");
    current.trigger?.removeAttribute("aria-controls");
    current.menu?.remove();
    state.contactPlatformMenu = null;
    if (restoreFocus && current.trigger?.isConnected) current.trigger.focus();
  }

  function positionContactPlatformMenu() {
    positionAnchoredContactMenu(state.contactPlatformMenu, closeContactPlatformMenu);
  }

  function platformConnectorType(platform) {
    if (platform === "whatsapp") return "whatsapp_cloud";
    if (platform === "google") return "google_reviews";
    return platform;
  }

  function showContactPlatformMenu(trigger) {
    if (state.contactPlatformMenu?.trigger === trigger) {
      closeContactPlatformMenu({ restoreFocus: true });
      return;
    }
    const missing = missingContactPlatforms();
    if (!missing.length) return;
    closeContactPlatformMenu();
    closeContactRouteMenu();
    const menu = element("section", "contact-route-menu contact-platform-menu");
    const menuId = `contact-platform-menu-${String(Date.now())}`;
    menu.id = menuId;
    menu.setAttribute("role", "menu");
    menu.setAttribute("aria-label", "Add a platform ID");
    menu.append(element("div", "contact-route-menu-title", "Add platform ID"));
    missing.forEach(([platform, profile]) => {
      const button = element("button", "contact-route-menu-option contact-platform-menu-option");
      button.type = "button";
      button.dataset.action = "choose-contact-platform-id";
      button.dataset.platform = platform;
      button.setAttribute("role", "menuitem");
      const logo = element("span", "contact-route-menu-logo");
      logo.append(providerLogo(platformConnectorType(platform), "contact-route-provider-logo"));
      const copy = element("span", "contact-route-menu-copy");
      copy.append(
        element("strong", "", profile.label),
        element("span", "contact-route-menu-profile", profile.profileLabel),
      );
      button.append(logo, copy, element("span", "contact-platform-menu-add", "+"));
      menu.append(button);
    });
    menu.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        focusAnchoredMenuOption(menu, event.key === "ArrowDown" ? 1 : -1);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        focusAnchoredMenuOption(menu, event.key === "Home" ? "first" : "last");
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeContactPlatformMenu({ restoreFocus: true });
      } else if (event.key === "Tab") {
        setTimeout(() => {
          if (state.contactPlatformMenu?.menu === menu && !menu.contains(document.activeElement)) closeContactPlatformMenu();
        }, 0);
      }
    });
    document.body.append(menu);
    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-controls", menuId);
    state.contactPlatformMenu = { trigger, menu };
    positionContactPlatformMenu();
    focusAnchoredMenuOption(menu, "first");
  }

  function contactIdentityRouteContext(contactId, identityId) {
    const contact = state.contacts.find((item) => item.contactId === contactId);
    const identity = contact?.identities.find((item) => item.identityId === identityId);
    if (!contact || !identity) return null;
    return {
      contact,
      identity,
      routes: contactPlatformRoutes(contact, identity.platform, identity.identityId),
    };
  }

  function openContactIdentityDefault(contactId, identityId) {
    const context = contactIdentityRouteContext(contactId, identityId);
    if (!context) return;
    const route = context.routes.find((item) => item.eligible);
    if (!route) {
      showToast("No available route", `Connect a ${identityLabel(context.identity.platform)} channel before starting this conversation.`, true);
      return;
    }
    openContactRoute(route);
  }

  function defaultContactMessageRoute(contact) {
    if (!contact) return null;
    const routes = [];
    (contact.identities || []).forEach((identity) => {
      if (!identity?.platform) return;
      routes.push(...contactPlatformRoutes(contact, identity.platform, identity.identityId));
    });
    const eligible = routes.filter((route) => route.eligible);
    const messaging = eligible.filter((route) => route.kind !== "email");
    const pool = messaging.length ? messaging : eligible;
    return pool.sort((a, b) => Number(b.isLastUsed) - Number(a.isLastUsed)
      || new Date(b.lastUsedAt || 0) - new Date(a.lastUsedAt || 0)
      || Number(b.isBound) - Number(a.isBound))[0] || null;
  }

  async function openContactChat(contactId) {
    const id = String(contactId || "").trim();
    const contact = state.contacts.find((item) => item.contactId === id);
    if (!contact) {
      showToast("Contact not found", "Refresh contacts and try again.", true);
      return;
    }
    const existing = state.conversations
      .filter((conversation) => conversation.contactId === id)
      .sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0))[0];
    if (existing?.conversationId) {
      setRoute("inbox");
      await selectConversation(existing.conversationId);
      return;
    }
    const route = defaultContactMessageRoute(contact);
    if (!route) {
      showToast("No available chat", "This contact has no messaging channel ready to open.", true);
      return;
    }
    await openContactRoute(route);
  }

  function chooseContactIdentityRoute(contactId, identityId, trigger) {
    const context = contactIdentityRouteContext(contactId, identityId);
    if (!context || !trigger) return;
    const eligibleRoutes = context.routes.filter((route) => route.eligible);
    if (!eligibleRoutes.length) {
      showToast("No available route", `Connect a ${identityLabel(context.identity.platform)} channel before starting this conversation.`, true);
      return;
    }
    showContactRouteMenu(trigger, context.contact, context.identity.platform, eligibleRoutes);
  }

  function normalizeWorkspaceTags(value) {
    const map = new Map();
    asItems(value).forEach((tag) => {
      const label = String(tag || "").trim().slice(0, 40);
      if (!label) return;
      const key = label.toLocaleLowerCase("en-US");
      if (!map.has(key)) map.set(key, label);
    });
    return [...map.values()].sort((a, b) => a.localeCompare(b, "en-US", { sensitivity: "base" }));
  }

  function rememberWorkspaceTags(tags) {
    if (!Array.isArray(tags) || !tags.length) return;
    state.workspaceTags = normalizeWorkspaceTags([...(state.workspaceTags || []), ...tags]);
  }

  function tagInputRoot(mode) {
    return document.querySelector(`[data-tag-input="${mode}"]`);
  }

  function parseTagValues(value) {
    const map = new Map();
    String(value || "").split(/[,\n]/).forEach((part) => {
      const label = String(part || "").trim().slice(0, 40);
      if (!label) return;
      const key = label.toLocaleLowerCase("en-US");
      if (!map.has(key)) map.set(key, label);
    });
    return [...map.values()].slice(0, 20);
  }

  function readTagInputValues(root = tagInputRoot("edit")) {
    if (!root) return [];
    const hidden = root.querySelector('input[type="hidden"][name="tags"]');
    if (hidden) return parseTagValues(hidden.value);
    return [...root.querySelectorAll(".tag-chip")].map((chip) => chip.dataset.tag || chip.textContent).filter(Boolean);
  }

  function syncTagInputHidden(root, tags) {
    const hidden = root?.querySelector('input[type="hidden"][name="tags"]');
    if (hidden) hidden.value = tags.join(", ");
  }

  function setTagInputMenuOpen(root, open) {
    const field = root?.querySelector(".tag-input-field");
    const menu = root?.querySelector(".tag-input-menu");
    if (!field || !menu) return;
    menu.hidden = !open;
    field.setAttribute("aria-expanded", String(open));
  }

  function renderTagInputMenu(root) {
    const field = root?.querySelector(".tag-input-field");
    const menu = root?.querySelector(".tag-input-menu");
    if (!field || !menu) return;
    const selected = new Set(readTagInputValues(root).map((tag) => tag.toLocaleLowerCase("en-US")));
    const query = String(field.value || "").trim();
    const needle = query.toLocaleLowerCase("en-US");
    const suggestions = (state.workspaceTags || []).filter((tag) => {
      const key = tag.toLocaleLowerCase("en-US");
      if (selected.has(key)) return false;
      return !needle || key.includes(needle);
    }).slice(0, 12);
    menu.replaceChildren();
    suggestions.forEach((tag) => {
      const option = element("button", "tag-input-option", tag);
      option.type = "button";
      option.setAttribute("role", "option");
      option.dataset.tag = tag;
      menu.append(option);
    });
    if (query) {
      const exact = selected.has(needle)
        || (state.workspaceTags || []).some((tag) => tag.toLocaleLowerCase("en-US") === needle);
      if (!exact && !selected.has(needle)) {
        const create = element("button", "tag-input-option is-create", `Create “${query.slice(0, 40)}”`);
        create.type = "button";
        create.setAttribute("role", "option");
        create.dataset.tag = query.slice(0, 40);
        create.dataset.create = "true";
        menu.append(create);
      }
    }
    if (!menu.children.length) {
      menu.append(element("span", "tag-input-empty", query ? "No matching tags" : "No saved tags yet"));
    }
  }

  function renderTagInput(root, tags = []) {
    if (!root) return;
    const chips = root.querySelector(".tag-input-chips");
    const field = root.querySelector(".tag-input-field");
    if (!chips || !field) return;
    const selected = parseTagValues(Array.isArray(tags) ? tags.join(", ") : tags).slice(0, 20);
    chips.replaceChildren();
    selected.forEach((tag) => {
      const chip = element("span", "tag-chip");
      chip.dataset.tag = tag;
      chip.append(element("span", "", tag));
      const remove = element("button", "tag-chip-remove", "×");
      remove.type = "button";
      remove.dataset.action = "remove-contact-tag";
      remove.dataset.tag = tag;
      remove.setAttribute("aria-label", `Remove ${tag}`);
      chip.append(remove);
      chips.append(chip);
    });
    syncTagInputHidden(root, selected);
    field.disabled = selected.length >= 20;
    if (selected.length >= 20) field.placeholder = "Tag limit reached";
    else field.placeholder = "Add or create a tag";
    renderTagInputMenu(root);
  }

  function addTagToInput(root, rawTag, { keepMenuOpen = false } = {}) {
    if (!root) return;
    const field = root.querySelector(".tag-input-field");
    const next = [...readTagInputValues(root), ...parseTagValues(rawTag)];
    renderTagInput(root, next);
    if (field) {
      field.value = "";
      if (!keepMenuOpen) setTagInputMenuOpen(root, false);
      else {
        renderTagInputMenu(root);
        setTagInputMenuOpen(root, true);
      }
      field.focus();
    }
  }

  function removeTagFromInput(root, tag) {
    if (!root) return;
    const key = String(tag || "").trim().toLocaleLowerCase("en-US");
    const next = readTagInputValues(root).filter((item) => item.toLocaleLowerCase("en-US") !== key);
    renderTagInput(root, next);
    root.querySelector(".tag-input-field")?.focus();
  }

  function commitTagInputDraft(root) {
    const field = root?.querySelector(".tag-input-field");
    if (!field) return false;
    const draft = String(field.value || "").trim();
    if (!draft) return false;
    addTagToInput(root, draft);
    return true;
  }

  function contactCompanySuggestions(query = "") {
    const pool = state.contactListCatalogueApi === state.api ? state.contactListCatalogue || state.contacts : state.contacts;
    const unique = new Map();
    pool.forEach((contact) => {
      const company = String(contact.company || "").trim();
      if (company && !unique.has(company.toLocaleLowerCase())) unique.set(company.toLocaleLowerCase(), company);
    });
    const needle = String(query).trim().toLocaleLowerCase();
    return [...unique.values()].filter((company) => company.toLocaleLowerCase().includes(needle)).sort((a,b) => a.localeCompare(b));
  }

  function canonicalContactCompany(value) {
    const name = String(value || "").trim();
    return contactCompanySuggestions().find((company) => company.toLocaleLowerCase() === name.toLocaleLowerCase()) || name;
  }

  function bindCompanyPicker(input) {
    if (!input) return;
    const menu = $(input.getAttribute("aria-controls"));
    let activeIndex = -1;
    let suggestionRevision = 0;
    const close = () => { suggestionRevision++; menu.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); activeIndex = -1; };
    const choose = (name) => { input.value = name; close(); input.dispatchEvent(new Event("change", {bubbles:true})); };
    const render = () => {
      menu.replaceChildren(); activeIndex = -1; input.removeAttribute("aria-activedescendant");
      const draft = input.value.trim();
      if (!draft) { close(); return; }
      const options = contactCompanySuggestions(draft).map((name) => ({name,label:name}));
      if (!options.length) { close(); return; }
      options.forEach((option,index) => {
        const button = document.createElement("button"); button.type = "button"; button.role = "option"; button.id = input.id + "Option" + index; button.tabIndex = -1;
        button.textContent = option.label; button.setAttribute("aria-selected", "false");
        button.addEventListener("mousedown", (event) => event.preventDefault());
        button.addEventListener("click", () => choose(option.name)); menu.append(button);
      });
      menu.hidden = false; input.setAttribute("aria-expanded", "true");
    };
    input.addEventListener("focus", () => {
      close();
      ensureContactListCatalogue().catch(() => {});
    });
    input.addEventListener("input", async () => {
      render();
      const revision = ++suggestionRevision;
      try { await ensureContactListCatalogue(); if (document.activeElement === input && revision === suggestionRevision) render(); } catch {}
    });
    input.addEventListener("blur", () => { input.value = canonicalContactCompany(input.value); close(); });
    input.addEventListener("keydown", (event) => {
      const buttons = [...menu.querySelectorAll("button")];
      if (event.key === "Escape") {event.preventDefault(); event.stopPropagation(); close();}
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        if (menu.hidden) return;
        event.preventDefault();
        const options = [...menu.querySelectorAll("button")]; if(!options.length) return;
        activeIndex = (activeIndex + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
        options.forEach((button,index) => button.setAttribute("aria-selected", String(index === activeIndex)));
        input.setAttribute("aria-activedescendant", options[activeIndex].id); options[activeIndex].scrollIntoView({block:"nearest"});
      }
      if (event.key === "Enter" && !menu.hidden) {event.preventDefault(); if(buttons[activeIndex]) buttons[activeIndex].click(); else choose(canonicalContactCompany(input.value));}
    });
  }

  function bindTagInput(root) {
    if (!root || root.dataset.bound === "true") return;
    root.dataset.bound = "true";
    const field = root.querySelector(".tag-input-field");
    const menu = root.querySelector(".tag-input-menu");
    if (!field || !menu) return;
    field.addEventListener("focus", () => {
      renderTagInputMenu(root);
      setTagInputMenuOpen(root, true);
    });
    field.addEventListener("input", () => {
      const value = field.value;
      if (value.includes(",") || value.includes("\n")) {
        const parts = value.split(/[,\n]/);
        const complete = parts.slice(0, -1).join(",");
        const remainder = parts[parts.length - 1] || "";
        if (complete.trim()) addTagToInput(root, complete, { keepMenuOpen: true });
        field.value = remainder;
      }
      renderTagInputMenu(root);
      setTagInputMenuOpen(root, true);
    });
    field.addEventListener("keydown", (event) => {
      if (event.key === "," || event.key === "Enter") {
        event.preventDefault();
        if (!commitTagInputDraft(root)) {
          const first = menu.querySelector(".tag-input-option");
          if (first && !menu.hidden) first.click();
        }
      } else if (event.key === "Backspace" && !field.value) {
        const tags = readTagInputValues(root);
        if (tags.length) {
          event.preventDefault();
          removeTagFromInput(root, tags[tags.length - 1]);
        }
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        renderTagInputMenu(root);
        setTagInputMenuOpen(root, true);
        menu.querySelector(".tag-input-option")?.focus();
      } else if (event.key === "Escape") {
        setTagInputMenuOpen(root, false);
      }
    });
    menu.addEventListener("click", (event) => {
      const option = event.target.closest(".tag-input-option");
      if (!option) return;
      addTagToInput(root, option.dataset.tag || "");
    });
    menu.addEventListener("keydown", (event) => {
      const options = [...menu.querySelectorAll(".tag-input-option")];
      const index = options.indexOf(event.target);
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = event.key === "ArrowDown"
          ? options[Math.min(options.length - 1, index + 1)]
          : options[Math.max(0, index - 1)];
        next?.focus();
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        event.target.click();
      } else if (event.key === "Escape") {
        event.preventDefault();
        setTagInputMenuOpen(root, false);
        field.focus();
      }
    });
    root.addEventListener("click", (event) => {
      const remove = event.target.closest('[data-action="remove-contact-tag"]');
      if (!remove) {
        if (event.target === root.querySelector(".tag-input-shell") || event.target.closest(".tag-input-chips")) {
          field.focus();
        }
        return;
      }
      event.preventDefault();
      removeTagFromInput(root, remove.dataset.tag || "");
    });
  }

  function showContactEditor(contact, { loading = false, error = "" } = {}) {
    closeContactRouteMenu();
    closeContactPlatformMenu();
    const panel = $("contactEditor");
    const fields = $("contactEditorFields");
    const actions = $("contactEditorActions");
    panel.hidden = false;
    $("contactsWorkspace").classList.add("has-editor");
    $("contactEditorStatus").hidden = Boolean(contact) && !loading && !error;
    $("contactEditorStatus").textContent = loading ? "Loading contact details…" : error || "Choose a contact to view the details.";
    fields.hidden = !contact || loading || Boolean(error);
    actions.hidden = fields.hidden;
    $("contactDeleteButton").hidden = !hasPermission("contacts.delete");
    if (!contact || fields.hidden) return;
    const normalized = normalizeContact(contact);
    $("contactEditorTitle").textContent = normalized.displayName;
    $("contactEditId").value = normalized.contactId;
    $("contactEditName").value = normalized.displayName;
    $("contactEditCompany").value = normalized.company;
    const editTagInput = tagInputRoot("edit");
    bindTagInput(editTagInput);
    renderTagInput(editTagInput, normalized.tags);
    setTagInputMenuOpen(editTagInput, false);
    renderContactPlatformIdFields($("contactEditPlatformIds"), normalized, "edit");
  }

  async function selectContact(contactId) {
    if (!contactId) return;
    state.selectedContactId = contactId;
    renderContacts();
    const cached = state.contacts.find((contact) => contact.contactId === contactId) || null;
    showContactEditor(cached, { loading: true });
    try {
      const result = await state.api.getContact(contactId);
      if (state.selectedContactId !== contactId) return;
      const contact = normalizeContact(result.item || result);
      const index = state.contacts.findIndex((item) => item.contactId === contactId);
      if (index >= 0) state.contacts[index] = { ...state.contacts[index], ...contact };
      else state.contacts.push(contact);
      showContactEditor(contact);
      renderContacts();
    } catch (error) {
      if (state.selectedContactId === contactId) showContactEditor(null, { error: `Contact details could not be loaded: ${error.message}` });
    }
  }

  function closeContactEditor() {
    closeContactRouteMenu();
    closeContactPlatformMenu();
    state.selectedContactId = null;
    $("contactsWorkspace").classList.remove("has-editor");
    $("contactEditor").hidden = true;
    $("contactEditForm").reset();
    $("contactEditorTitle").textContent = "Edit contact";
    $("contactEditPlatformIds").replaceChildren();
    refreshContactPlatformAddControl();
    renderContacts();
  }

  function validateContactIdentities(drafts) {
    const normalized = drafts.map((draft) => {
      const profileId = String(draft.profileId || (draft.platform === "whatsapp" ? draft.phoneNumber : "")).trim();
      return { ...draft, profileId };
    });
    const missing = normalized.find((identity) => !identity.profileId);
    if (missing) {
      const label = identityPlatforms[missing.platform]?.profileLabel || `${identityLabel(missing.platform)} Profile ID`;
      throw new Error(`${label} is required.`);
    }
    const keys = normalized.map((identity) => `${identity.platform}:${identity.profileId.toLocaleLowerCase()}`);
    if (new Set(keys).size !== keys.length) throw new Error("The same platform identity was added more than once.");
    if (normalized.length && !normalized.some((identity) => identity.isPrimary)) normalized[0].isPrimary = true;
    return normalized;
  }

  function identityPayloadChanged(previous, next) {
    const compact = (identity) => JSON.stringify(identityRequestPayload(identity));
    return compact(previous) !== compact(next);
  }

  async function syncContactIdentities(contact, drafts) {
    const previousById = new Map(contact.identities.filter((identity) => identity.identityId).map((identity) => [identity.identityId, identity]));
    const retained = new Set();
    for (const draft of drafts) {
      const previous = draft.identityId ? previousById.get(draft.identityId) : null;
      const payload = identityRequestPayload(draft);
      if (!previous || draft.identityId.startsWith("legacy:")) {
        if (!previous || identityPayloadChanged(previous, draft)) await state.api.createContactIdentity(contact.contactId, payload);
      } else {
        retained.add(draft.identityId);
        if (identityPayloadChanged(previous, draft)) await state.api.updateContactIdentity(contact.contactId, draft.identityId, payload);
      }
    }
    for (const identity of contact.identities) {
      if (!identity.identityId || identity.identityId.startsWith("legacy:") || retained.has(identity.identityId)) continue;
      if (!drafts.some((draft) => draft.identityId === identity.identityId)) {
        await state.api.deleteContactIdentity(contact.contactId, identity.identityId);
      }
    }
  }

  async function saveContactEdits(form) {
    if (!hasPermission("contacts.edit")) {
      showToast("Edit unavailable", "You do not have permission to edit contacts.", true);
      return;
    }
    const data = new FormData(form);
    const contactId = String(data.get("contactId") || "");
    const editTagInput = tagInputRoot("edit");
    commitTagInputDraft(editTagInput);
    const payload = {
      displayName: String(data.get("displayName") || "").trim(),
      company: canonicalContactCompany(data.get("company")),
      tags: readTagInputValues(editTagInput),
    };
    if (!contactId || !payload.displayName) {
      form.reportValidity();
      return;
    }
    const current = state.contacts.find((contact) => contact.contactId === contactId);
    if (!current) return;
    let platformIds;
    try {
      platformIds = validateContactPlatformIds(collectContactPlatformIds($("contactEditPlatformIds")));
    } catch (error) {
      showToast("Contact was not saved", error.message, true);
      return;
    }
    const submit = $("contactEditSubmit");
    submit.disabled = true;
    submit.textContent = "Saving…";
    try {
      payload.platformIds = platformIds;
      await state.api.updateContact(contactId, payload);
      const refreshed = await state.api.getContact(contactId);
      const updated = normalizeContact(refreshed.item || refreshed || { contactId, ...payload });
      rememberWorkspaceTags(updated.tags);
      const index = state.contacts.findIndex((contact) => contact.contactId === contactId);
      if (index >= 0) state.contacts[index] = { ...state.contacts[index], ...updated };
      state.conversations.filter((conversation) => conversation.contactId === contactId).forEach((conversation) => {
        conversation.subject = updated.displayName;
      });
      showContactEditor(state.contacts[index] || updated);
      renderContacts();
      renderConversationList();
      renderSelectedConversation();
      showToast("Contact saved", `${updated.displayName} was updated.`);
    } catch (error) {
      showToast("Contact was not saved", error.message, true);
    } finally {
      submit.disabled = false;
      submit.textContent = "Save contact";
    }
  }

  async function deleteSelectedContact() {
    const contactId = String(state.selectedContactId || "");
    const contact = state.contacts.find((item) => item.contactId === contactId);
    if (!hasPermission("contacts.delete") || !contact) return;
    const relatedConversations = state.conversations.filter((conversation) => conversation.contactId === contactId);
    const confirmed = await requestConfirmation({
      title: `Delete ${contact.displayName}?`,
      message: "This permanently deletes the contact from Helixcer, including every conversation and message stored for this contact.",
      note: "This does not block or delete the customer on the original messaging provider.",
      confirmLabel: "Delete contact",
    });
    if (!confirmed) return;
    try {
      await state.api.deleteContact(contactId);
      const conversationIds = new Set(relatedConversations.map((conversation) => conversation.conversationId));
      conversationIds.forEach((conversationId) => {
        state.messages.delete(conversationId);
        state.conversationRevisions.delete(conversationId);
      });
      state.contacts = state.contacts.filter((item) => item.contactId !== contactId);
      state.conversations = state.conversations.filter((conversation) => !conversationIds.has(conversation.conversationId));
      if (conversationIds.has(state.selectedConversationId)) clearSelectedConversation();
      closeContactEditor();
      renderCounts();
      renderChannels();
      renderConversationList();
      showToast("Contact deleted", `${contact.displayName} and their Helixcer history were removed.`);
    } catch (error) {
      showToast("Contact was not deleted", error.message, true);
    }
  }

  function renderChannels() {
    const channels = state.channels.filter((channel) => providerProfiles[channel.connectorType]);
    const stats = $("channelStats");
    stats.replaceChildren();
    const live = channels.filter((channel) => channel.health === "connected" && channel.enabled).length;
    const attention = channels.filter((channel) => channel.health !== "connected" || !channel.enabled).length;
    [["Connected channels", channels.length], ["Live", live], ["Needs attention", attention]].forEach(([label, value]) => {
      const card = element("div", "stat-card");
      card.append(element("span", "", label), element("strong", "", String(value)));
      stats.append(card);
    });

    const grid = $("channelGrid");
    grid.replaceChildren();
    if (!channels.length) {
      const empty = element("div", "channel-empty-state");
      empty.append(
        element("span", "channel-empty-icon", "+"),
        element("h3", "", "Connect your first messaging account"),
        element("p", "", "Add WhatsApp, Telegram, Instagram, Messenger, or Google Reviews now. You can connect more accounts at any time.")
      );
      const add = element("button", "primary-button", "Add channel");
      add.type = "button";
      add.dataset.action = "open-channel";
      empty.append(add);
      grid.append(empty);
      if (state.route === "import-chat") renderImportChatPage();
      return;
    }
    channels.forEach((channel) => grid.append(renderChannelCard(channel)));
    if (state.route === "import-chat") renderImportChatPage();
    if (state.route === "automation" && state.automationSettingsLoaded) {
      renderAutomationChannelOptions("greeting");
      renderAutomationChannelOptions("ooo");
    }
  }

  function isLoginConnectedChannel(channel) {
    const type = channel?.connectorType || "";
    const authMode = String(channel?.setup?.authMode || channel?.config?.authMode || "").trim();
    if (type === "whatsapp_cloud") return authMode === "embedded_signup";
    if (type === "instagram") return authMode === "unified_login" || authMode === "instagram_login";
    if (type === "facebook_messenger") return authMode === "facebook_login";
    if (type === "google_reviews") return authMode === "google_oauth" || Boolean(channel?.setup?.credentialsPresent);
    return false;
  }

  function appendChannelDetailRow(list, label, value, options = {}) {
    const text = String(value || "").trim();
    if (!text && !options.allowEmpty) return;
    const row = element("div", "channel-detail-row");
    row.append(element("span", "callback-label", label));
    const valueRow = element("div", "meta-callback-row");
    valueRow.append(element("code", "channel-callback", text || options.fallback || "—"));
    if (options.copyable && text) {
      const copy = element("button", "secondary-button compact-button", options.copyLabel || "Copy");
      copy.type = "button";
      copy.dataset.action = "copy-channel-id";
      copy.dataset.copyValue = text;
      copy.title = options.copyTitle || `Copy ${label}`;
      valueRow.append(copy);
    }
    row.append(valueRow);
    if (options.help) row.append(element("span", "callback-token-help", options.help));
    list.append(row);
  }

  function appendChannelProviderDetails(container, channel) {
    const block = element("div", "callback-block channel-provider-details");
    block.append(element("span", "callback-label", "Provider details"));
    const list = element("div", "channel-detail-list");
    const setup = channel.setup || {};
    const config = channel.config || {};
    if (channel.connectorType === "whatsapp_cloud") {
      const coexistence = Boolean(setup.coexistence || config.coexistence);
      appendChannelDetailRow(list, "Connection type", coexistence
        ? "Coexistence — WhatsApp Business app + Cloud API"
        : (isLoginConnectedChannel(channel) ? "Cloud API via Login with Facebook" : "Cloud API (manual)"));
      appendChannelDetailRow(list, "Verified name", setup.verifiedName || config.verifiedName, { fallback: "Not verified yet", allowEmpty: true });
      appendChannelDetailRow(list, "Phone number", setup.verifiedPhoneNumber || config.verifiedPhoneNumber, { fallback: "Not verified yet", allowEmpty: true });
      appendChannelDetailRow(list, "WhatsApp Business Account ID", config.wabaId, { copyable: true, allowEmpty: true, fallback: "—" });
      appendChannelDetailRow(list, "Phone Number ID", config.phoneNumberId, { copyable: true, allowEmpty: true, fallback: "—" });
      if (config.businessId) appendChannelDetailRow(list, "Business portfolio ID", config.businessId, { copyable: true });
    } else if (channel.connectorType === "instagram") {
      const username = setup.verifiedUsername || config.username || "";
      appendChannelDetailRow(list, "Instagram username", username
        ? `@${String(username).replace(/^@/, "")}`
        : (setup.verifiedName || ""), { fallback: "Not available yet", allowEmpty: true });
      appendChannelDetailRow(list, "Instagram account ID",
        config.instagramAccountId || setup.verifiedProviderId, { copyable: true, allowEmpty: true, fallback: "—" });
      appendChannelDetailRow(list, "Account webhook subscription",
        setup.subscribedAppsAt ? relativeTime(setup.subscribedAppsAt) : "", {
          allowEmpty: true,
          fallback: "Not subscribed yet — use Register Webhook"
        });
      appendChannelDetailRow(list, "Last message webhook",
        setup.lastWebhookAt ? relativeTime(setup.lastWebhookAt) : "", {
          allowEmpty: true,
          fallback: "Waiting — Meta has not delivered a messages event yet"
        });
    } else if (channel.connectorType === "facebook_messenger") {
      appendChannelDetailRow(list, "Connection type",
        isLoginConnectedChannel(channel) ? "Messenger via Login with Facebook" : "Messenger (manual)");
      appendChannelDetailRow(list, "Page name",
        setup.verifiedName || config.pageName, { fallback: "Not verified yet", allowEmpty: true });
      appendChannelDetailRow(list, "Facebook Page ID",
        config.pageId || setup.verifiedProviderId, { copyable: true, allowEmpty: true, fallback: "—" });
      if (isLoginConnectedChannel(channel)) {
        appendChannelDetailRow(list, "Page webhook subscription",
          setup.subscribedAppsAt ? relativeTime(setup.subscribedAppsAt) : "", {
            allowEmpty: true,
            fallback: "Not subscribed yet — use Register Webhook"
          });
        appendChannelDetailRow(list, "Last message webhook",
          setup.lastWebhookAt ? relativeTime(setup.lastWebhookAt) : "", {
            allowEmpty: true,
            fallback: "Waiting — Meta has not delivered a messages event yet"
          });
      }
    } else if (channel.connectorType === "google_reviews") {
      appendChannelDetailRow(list, "Business location",
        setup.locationName || config.locationName || setup.verifiedName, { fallback: "Connected with Google", allowEmpty: true });
      appendChannelDetailRow(list, "Location ID", config.locationId, { copyable: true, allowEmpty: true, fallback: "—" });
      appendChannelDetailRow(list, "Google account",
        setup.accountName || config.accountName, { fallback: "—", allowEmpty: true });
      if (config.accountId) appendChannelDetailRow(list, "Account ID", config.accountId, { copyable: true });
    } else if (channel.connectorType === "telegram") {
      appendChannelDetailRow(list, "Bot name", setup.verifiedName, { fallback: "Not verified yet", allowEmpty: true });
      appendChannelDetailRow(list, "Bot username", setup.verifiedUsername
        ? `@${String(setup.verifiedUsername).replace(/^@/, "")}`
        : "", { fallback: "—", allowEmpty: true });
    }
    if (list.childElementCount) {
      block.append(list);
      container.append(block);
    }
  }

  function renderChannelCard(channel) {
    const profile = providerProfiles[channel.connectorType] || providerProfiles.whatsapp_cloud;
    const health = channelHealthView(channel);
    const expanded = state.expandedChannelIds.has(channel.channelId);
    const card = element("article", `channel-card connection-card${expanded ? " is-expanded" : ""}`);
    const head = element("div", "channel-card-head");
    const identity = element("div", "channel-card-identity");
    const logo = providerLogo(channel.connectorType, "channel-logo");
    const name = document.createElement("div");
    const providerDisplayName = channel.setup?.verifiedName || channel.setup?.verifiedUsername || "Not available yet";
    const connectionName = element("div", "channel-identity-line channel-connection-name");
    connectionName.append(element("span", "channel-identity-field-label", "Connection name"), element("h3", "", channel.name));
    const providerName = element("div", "channel-identity-line channel-provider-display-name");
    providerName.append(
      element("span", "channel-identity-field-label", "Provider display name"),
      element("strong", "channel-identity-field-value", providerDisplayName)
    );
    const isEmbeddedWhatsAppCard = channel.connectorType === "whatsapp_cloud"
      && (channel.setup?.authMode === "embedded_signup" || channel.config?.authMode === "embedded_signup");
    const isInstagramLoginCard = channel.connectorType === "instagram"
      && (channel.setup?.authMode === "unified_login" || channel.setup?.authMode === "instagram_login"
        || channel.config?.authMode === "unified_login" || channel.config?.authMode === "instagram_login");
    const isMessengerLoginCard = channel.connectorType === "facebook_messenger"
      && (channel.setup?.authMode === "facebook_login" || channel.config?.authMode === "facebook_login");
    const isCoexistenceCard = Boolean(isEmbeddedWhatsAppCard
      && (channel.setup?.coexistence || channel.config?.coexistence));
    const statusRow = element("div", "channel-status-row");
    statusRow.append(element("span", `health-dot${health.className ? ` ${health.className}` : ""}`, health.label));
    if (isCoexistenceCard) {
      statusRow.append(element("span", "channel-mode-badge is-coexistence", "Coexistence"));
    } else if (isEmbeddedWhatsAppCard) {
      statusRow.append(element("span", "channel-mode-badge", "Login with Facebook"));
    } else if (isInstagramLoginCard) {
      statusRow.append(element("span", "channel-mode-badge", "Login with Instagram"));
    } else if (isMessengerLoginCard) {
      statusRow.append(element("span", "channel-mode-badge", "Login with Facebook"));
    }
    name.append(
      element("span", "provider-label", profile.label),
      connectionName,
      providerName,
      statusRow
    );
    identity.append(logo, name);
    const headActions = element("div", "channel-head-actions");
    const providerLink = document.createElement("a");
    providerLink.className = "secondary-button compact-button";
    providerLink.href = channelProviderSetupUrl(channel, profile);
    providerLink.target = "_blank";
    providerLink.rel = "noopener noreferrer";
    providerLink.textContent = profile.setupLabel;
    const edit = element("button", "secondary-button compact-button", "Edit");
    edit.type = "button";
    edit.dataset.action = "edit-channel";
    edit.dataset.channelId = channel.channelId;
    const expand = element("button", "secondary-button compact-button channel-expand-button", expanded ? "Collapse" : "Expand");
    expand.type = "button";
    expand.dataset.action = "toggle-channel-details";
    expand.dataset.channelId = channel.channelId;
    expand.setAttribute("aria-expanded", String(expanded));
    expand.setAttribute("aria-controls", `channel-details-${channel.channelId}`);
    headActions.append(providerLink, edit, expand);
    head.append(identity, headActions);

    const conversations = state.conversations.filter((item) => item.channelId === channel.channelId);
    const unread = conversations.reduce((sum, item) => sum + item.unreadCount, 0);
    const metrics = element("div", "channel-metrics");
    metrics.append(
      metric("Conversations", conversations.length),
      metric("Unread", unread),
      metric("Last webhook", channel.setup?.lastWebhookAt ? relativeTime(channel.setup.lastWebhookAt) : "Waiting")
    );

    const body = element("div", "connection-card-body");
    body.append(element("p", "channel-description", profile.description));
    const instagramUsername = channel.setup?.verifiedUsername || channel.config?.username || "";
    let verifiedIdentity = "";
    if (channel.connectorType === "instagram") {
      const handle = instagramUsername ? `@${String(instagramUsername).replace(/^@/, "")}` : "";
      const displayName = String(channel.setup?.verifiedName || "").trim();
      const sameAsHandle = displayName
        && displayName.replace(/^@/, "").toLowerCase() === handle.replace(/^@/, "").toLowerCase();
      verifiedIdentity = [handle, sameAsHandle ? "" : displayName].filter(Boolean).join(" · ");
    } else {
      verifiedIdentity = [channel.setup?.verifiedName, channel.setup?.verifiedPhoneNumber].filter(Boolean).join(" · ");
    }
    if (verifiedIdentity) body.append(element("p", "verified-identity", verifiedIdentity));

    const setup = element("section", "connection-setup");
    const isGoogleReviews = channel.connectorType === "google_reviews";
    const isInstagramLogin = channel.connectorType === "instagram"
      && (channel.setup?.authMode === "unified_login" || channel.setup?.authMode === "instagram_login"
        || channel.config?.authMode === "unified_login" || channel.config?.authMode === "instagram_login");
    const credentialsReady = Boolean(channel.setup?.credentialsPresent || ["configured", "receiving", "webhook_required", "connected"].includes(channel.health));
    const identityVerified = Boolean(channel.setup?.credentialsVerifiedAt || ["webhook_required", "connected"].includes(channel.health));
    const webhookVerified = Boolean(channel.setup?.webhookVerifiedAt || channel.health === "connected" || isGoogleReviews);
    const progressItems = isGoogleReviews
      ? [credentialsReady, identityVerified]
      : [credentialsReady, identityVerified, webhookVerified];
    const progress = progressItems.filter(Boolean).length;
    const setupHead = element("div", "connection-setup-head");
    setupHead.append(element("strong", "", "Connection setup"), element("span", "meta-progress", `${progress}/${progressItems.length} ready`));
    setup.append(setupHead, element("p", "channel-setup-note", health.summary));

    const readiness = element("div", "readiness-list");
    if (isGoogleReviews) {
      readiness.append(
        readinessItem("Google sign-in", credentialsReady),
        readinessItem("Business location", identityVerified)
      );
    } else {
      readiness.append(
        readinessItem("Credentials", credentialsReady),
        readinessItem("Provider identity", identityVerified),
        readinessItem("Webhook", webhookVerified)
      );
    }
    setup.append(readiness);

    const channelIdBlock = element("div", "callback-block channel-id-block");
    channelIdBlock.append(element("span", "callback-label", "Channel ID"));
    const channelIdRow = element("div", "meta-callback-row");
    channelIdRow.append(element("code", "channel-callback", channel.channelId));
    const copyChannelId = element("button", "secondary-button compact-button", "Copy ID");
    copyChannelId.type = "button";
    copyChannelId.setAttribute("aria-label", "Copy Channel ID");
    copyChannelId.title = "Copy Channel ID";
    copyChannelId.dataset.action = "copy-channel-id";
    copyChannelId.dataset.copyValue = channel.channelId;
    channelIdRow.append(copyChannelId);
    channelIdBlock.append(channelIdRow);
    setup.append(channelIdBlock);
    appendChannelProviderDetails(setup, channel);

    if (isGoogleReviews) {
      const reviewsSync = channel.setup?.reviewsSync || {};
      if (reviewsSync.status || reviewsSync.lastSyncAt || reviewsSync.error) {
        const syncNote = element("p", "channel-setup-note coexistence-sync-note");
        const imported = Number(reviewsSync.imported || 0);
        if (reviewsSync.status === "syncing") {
          syncNote.textContent = "Pulling Google reviews into Helixcer…";
        } else if (reviewsSync.status === "error") {
          syncNote.textContent = reviewsSync.error || "Google Reviews sync failed.";
        } else if (reviewsSync.lastSyncAt) {
          syncNote.textContent = `Reviews synced · ${imported} imported${reviewsSync.lastWebhookAt ? " · realtime webhook ready" : ""}.`;
        } else if (reviewsSync.notificationsRegisteredAt) {
          syncNote.textContent = "Realtime review webhook registered. Waiting for the first sync.";
        }
        if (syncNote.textContent) setup.append(syncNote);
      }
    }

    const isEmbeddedWhatsApp = isLoginConnectedChannel(channel) && channel.connectorType === "whatsapp_cloud";
    const loginConnected = isLoginConnectedChannel(channel);
    // Manual Meta/Telegram connections still need callback + verify token on the card.
    // Login-connected WhatsApp/Instagram/Google use app-level or OAuth setup instead.
    if (!isGoogleReviews && !loginConnected) {
      const callbackUrl = channel.setup?.webhookUrl || state.api.webhookUrl(channel);
      const callbackBlock = element("div", "callback-block");
      callbackBlock.append(element("span", "callback-label", "Webhook callback"));
      const callbackRow = element("div", "meta-callback-row");
      callbackRow.append(element("code", "channel-callback", callbackUrl));
      const copyButton = element("button", "secondary-button compact-button", "Copy URL");
      copyButton.type = "button";
      copyButton.dataset.action = "copy-webhook-callback";
      copyButton.dataset.copyValue = callbackUrl;
      callbackRow.append(copyButton);
      callbackBlock.append(callbackRow);

      if (channel.connectorType === "whatsapp_cloud" || channel.connectorType === "instagram" ||
          channel.connectorType === "facebook_messenger") {
        const storedVerifyToken = Boolean(channel.setup?.credentialFields?.verifyToken || channel.setup?.credentialsPresent);
        const recentVerifyToken = state.recentVerifyTokens.get(channel.channelId) || "";
        const tokenBlock = element("div", "callback-token-block");
        tokenBlock.append(element("span", "callback-label", "Webhook verify token"));
        const tokenRow = element("div", "callback-token-row");
        const display = document.createElement("input");
        display.className = "text-field callback-token-display";
        display.type = "password";
        display.readOnly = true;
        display.value = recentVerifyToken || (storedVerifyToken ? SAVED_SECRET_MASK : "");
        display.placeholder = "No verify token saved";
        display.setAttribute("aria-label", recentVerifyToken
          ? "New webhook verify token ready to copy"
          : storedVerifyToken ? "Webhook verify token saved securely" : "No webhook verify token saved");
        const status = element("span", `saved-secret-status${recentVerifyToken || storedVerifyToken ? " is-saved" : ""}`,
          recentVerifyToken ? "New token ready to copy" : storedVerifyToken ? "Saved securely" : "Not set");
        const displayWrap = element("div", "callback-token-display-wrap");
        displayWrap.append(display, status);
        tokenRow.append(displayWrap);
        const copyToken = element("button", "secondary-button compact-button", "Copy token");
        copyToken.type = "button";
        copyToken.dataset.action = "copy-webhook-token";
        copyToken.dataset.channelId = channel.channelId;
        tokenRow.append(copyToken);
        const replaceToken = element("button", "secondary-button compact-button", storedVerifyToken ? "Replace token" : "Set token");
        replaceToken.type = "button";
        replaceToken.dataset.action = "edit-webhook-token";
        replaceToken.dataset.channelId = channel.channelId;
        tokenRow.append(replaceToken);
        tokenBlock.append(tokenRow, element("span", "callback-token-help",
          recentVerifyToken ? "Copy this value into Meta now. It will be masked again after a refresh."
            : storedVerifyToken ? "The saved value stays masked. Replace it only when you also update Meta."
              : "Set this to the same private value used in Meta's webhook configuration."));
        callbackBlock.append(tokenBlock);
      }
      setup.append(callbackBlock);
    }

    const actions = element("div", "channel-card-actions");
    const verify = element("button", "primary-button", channel.health === "connected"
      ? "Recheck connection"
      : channel.health === "receiving" ? "Verify sending" : "Verify connection");
    verify.type = "button";
    verify.dataset.action = "verify-channel";
    verify.dataset.channelId = channel.channelId;
    verify.disabled = !credentialsReady || !channel.enabled;
    const toggle = element("button", "secondary-button", channel.enabled ? "Disable" : "Enable");
    toggle.type = "button";
    toggle.dataset.action = "toggle-channel";
    toggle.dataset.channelId = channel.channelId;
    if (isGoogleReviews && !credentialsReady) {
      const connect = element("button", "primary-button", "Connect with Google");
      connect.type = "button";
      connect.dataset.action = "connect-google-reviews";
      connect.dataset.channelId = channel.channelId;
      actions.append(toggle, connect);
    } else {
      if (isGoogleReviews && credentialsReady) {
        const syncReviews = element("button", "secondary-button",
          channel.setup?.reviewsSync?.lastSyncAt ? "Sync reviews again" : "Sync reviews");
        syncReviews.type = "button";
        syncReviews.dataset.action = "sync-google-reviews";
        syncReviews.dataset.channelId = channel.channelId;
        syncReviews.disabled = !channel.enabled || channel.setup?.reviewsSync?.status === "syncing";
        syncReviews.title = "Pull Google Business Profile reviews into the Helixcer inbox";
        actions.append(syncReviews);
      }
      if (isEmbeddedWhatsApp && (channel.setup?.coexistence || channel.config?.coexistence)) {
        const syncState = channel.setup?.coexistenceSync || {};
        const syncRunning = syncState.status === "running";
        if (syncRunning) {
          const cancelSync = element("button", "secondary-button", "Cancel sync");
          cancelSync.type = "button";
          cancelSync.dataset.action = "cancel-whatsapp-coexistence-sync";
          cancelSync.dataset.channelId = channel.channelId;
          cancelSync.disabled = !channel.enabled;
          cancelSync.title = "Stop importing further WhatsApp Business history chunks into Helixcer";
          actions.append(cancelSync);
        } else {
          const syncHistory = element("button", "secondary-button",
            syncState.status === "completed" ? "Sync messages again" : "Sync messages");
          syncHistory.type = "button";
          syncHistory.dataset.action = "sync-whatsapp-coexistence-history";
          syncHistory.dataset.channelId = channel.channelId;
          syncHistory.disabled = !channel.enabled;
          syncHistory.title = "Import WhatsApp Business app contacts and chat history into Helixcer (Meta allows this once within 24 hours of onboarding)";
          actions.append(syncHistory);
        }
        if (syncState.status) {
          const syncNote = element("p", "channel-setup-note coexistence-sync-note");
          const progress = Number(syncState.progress || 0);
          const imported = Number(syncState.imported || 0);
          if (syncState.status === "running") {
            syncNote.textContent = `Syncing chat history… ${progress}% · ${imported} messages imported. You can cancel anytime.`;
          } else if (syncState.status === "completed") {
            syncNote.textContent = `History sync complete · ${imported} messages in Helixcer.`;
          } else if (syncState.status === "cancelled") {
            syncNote.textContent = `History sync cancelled · ${imported} messages kept in Helixcer.`;
          } else if (syncState.status === "failed") {
            syncNote.textContent = syncState.error || "History sync failed.";
          }
          setup.append(syncNote);
        }
      }
      actions.append(toggle, verify);
      const isMessengerLogin = channel.connectorType === "facebook_messenger"
        && (channel.setup?.authMode === "facebook_login" || channel.config?.authMode === "facebook_login");
      if ((isEmbeddedWhatsApp || isInstagramLogin || isMessengerLogin) && credentialsReady) {
        const registerWebhook = element("button", "secondary-button",
          webhookVerified ? "Re-register webhook" : "Register Webhook");
        registerWebhook.type = "button";
        registerWebhook.dataset.action = isInstagramLogin
          ? "register-instagram-webhook"
          : isMessengerLogin
            ? "register-messenger-webhook"
            : "register-whatsapp-webhook";
        registerWebhook.dataset.channelId = channel.channelId;
        registerWebhook.disabled = !channel.enabled;
        registerWebhook.title = isInstagramLogin
          ? (webhookVerified
            ? "Ask Meta to subscribe this Instagram account to Helixcer's app webhook again"
            : "Subscribe this Instagram account to Helixcer's shared app webhook")
          : isMessengerLogin
            ? (webhookVerified
              ? "Ask Meta to subscribe this Facebook Page to Helixcer's Messenger webhook again"
              : "Subscribe this Facebook Page to Helixcer's shared Messenger app webhook")
            : (webhookVerified
              ? "Ask Meta to subscribe this WhatsApp account to Helixcer's webhook again"
              : "Subscribe this WhatsApp account and set Helixcer's webhook callback in Meta");
        actions.append(registerWebhook);
      }
    }
    setup.append(actions);

    const isMessengerLoginNote = channel.connectorType === "facebook_messenger"
      && (channel.setup?.authMode === "facebook_login" || channel.config?.authMode === "facebook_login");
    const instagramAccountSubscribed = Boolean(channel.setup?.subscribedAppsAt);
    const messengerPageSubscribed = Boolean(channel.setup?.subscribedAppsAt);
    const instagramWaitingForMessages = isInstagramLogin
      && credentialsReady
      && !channel.setup?.lastWebhookAt;
    const messengerWaitingForMessages = isMessengerLoginNote
      && credentialsReady
      && webhookVerified
      && !channel.setup?.lastWebhookAt;
    if ((channel.connectorType === "whatsapp_cloud" || channel.connectorType === "instagram" ||
        channel.connectorType === "facebook_messenger")
      && (!webhookVerified
        || (isInstagramLogin && (!instagramAccountSubscribed || instagramWaitingForMessages))
        || (isMessengerLoginNote && (!messengerPageSubscribed || messengerWaitingForMessages)))) {
      const note = element("div", "meta-webhook-warning");
      if (isEmbeddedWhatsApp && !webhookVerified) {
        note.append(
          element("strong", "", "Login with Facebook webhook"),
          element("span", "", "Use Register Webhook if Meta did not finish the automatic callback setup for this connection.")
        );
      } else if (isInstagramLogin && !instagramAccountSubscribed) {
        note.append(
          element("strong", "", "Login with Instagram"),
          element("span", "", "Use Register Webhook so Meta subscribes this Instagram account to Helixcer's shared app callback.")
        );
      } else if (isMessengerLoginNote && !messengerPageSubscribed) {
        note.append(
          element("strong", "", "Login with Facebook Messenger"),
          element("span", "", "Use Register Webhook so Meta subscribes this Facebook Page to Helixcer's shared Messenger callback.")
        );
      } else if (isInstagramLogin && instagramWaitingForMessages) {
        const handle = instagramUsername
          ? `@${String(instagramUsername).replace(/^@/, "")}`
          : "this Instagram account";
        note.append(
          element("strong", "", "Waiting for Instagram messages"),
          element("span", "", `Helixcer is connected and the account is subscribed, but Meta has not delivered a messages webhook yet. In Meta App Dashboard → Instagram (API setup with Unified login) → Configure webhooks, set Callback URL https://api.chat.helixcer.com/webhooks/instagram-app, enable the messages field, then DM ${handle} from an Instagram Tester / Admin account. If messages still never arrive, also check Messenger → Instagram Settings → Webhooks.`)
        );
      } else if (isMessengerLoginNote && messengerWaitingForMessages) {
        note.append(
          element("strong", "", "Waiting for Messenger messages"),
          element("span", "", "Helixcer is connected and the Page is subscribed, but Meta has not delivered a messages webhook yet. In Meta App Dashboard → Messenger → Settings → Webhooks, set Callback URL https://api.chat.helixcer.com/webhooks/facebook-messenger-app, subscribe to messages (and messaging_postbacks / message_deliveries / message_reads), then send a test message to the Page. Do not use the generic Webhooks product alone — Messenger fields must be subscribed under Messenger.")
        );
      } else if (!webhookVerified && channel.connectorType === "instagram" && channel.config?.appId) {
        note.append(
          element("strong", "", "Shared Meta app callback"),
          element("span", "", "Paste https://api.chat.helixcer.com/webhooks/instagram-app into Meta → Instagram → Webhooks. Helixcer routes messages by account ID.")
        );
      } else if (!webhookVerified && isMessengerLoginNote) {
        note.append(
          element("strong", "", "Shared Messenger callback"),
          element("span", "", "In Meta → Messenger → Settings → Webhooks, set Callback URL https://api.chat.helixcer.com/webhooks/facebook-messenger-app and subscribe to messages. Then use Register Webhook or Verify connection so Helixcer links this Page.")
        );
      } else if (!webhookVerified && channel.connectorType === "facebook_messenger" && channel.config?.appId) {
        note.append(element("strong", "", "Shared Meta app callback"), element("span", "", "Use this URL once for every Facebook Page connected through the same Meta App ID. Helixcer routes messages by Page ID."));
      } else if (!webhookVerified) {
        note.append(element("strong", "", "Meta callback"), element("span", "", "Meta allows one callback per app. Replace an existing callback only when this connection is ready."));
      }
      if (note.childElementCount) setup.append(note);
    }

    const overview = element("div", "channel-overview");
    overview.append(body, metrics);
    const details = element("div", "channel-expanded-content");
    details.id = `channel-details-${channel.channelId}`;
    details.hidden = !expanded;
    details.append(overview, setup);
    card.append(head, details);
    return card;
  }

  function normalizeWhatsAppTemplate(raw, index) {
    const channelId = String(raw?.channelId || "").trim();
    const channel = state.channels.find((item) => item.channelId === channelId);
    const languageCode = String(raw?.language?.code || raw?.language || "Unknown").trim() || "Unknown";
    return {
      ...raw,
      channelId,
      channelName: String(raw?.channelName || channel?.name || "WhatsApp channel").trim(),
      channelEnabled: raw?.channelEnabled !== false,
      providerDisplayName: String(raw?.providerDisplayName || channel?.setup?.verifiedName || "").trim(),
      templateId: String(raw?.templateId || raw?.id || `${channelId || "channel"}-${index}`).trim(),
      name: String(raw?.name || "Untitled template").trim(),
      languageCode,
      category: String(raw?.category || "UNCATEGORIZED").trim().toUpperCase(),
      status: String(raw?.status || "UNKNOWN").trim().toUpperCase(),
      components: asItems(raw?.components),
      variables: asItems(raw?.variables),
    };
  }

  function templateLibraryComponent(template, type) {
    return template.components.find((component) => String(component?.type || "").toUpperCase() === type) || null;
  }

  function templateLibraryButtons(template) {
    return asItems(templateLibraryComponent(template, "BUTTONS")?.buttons);
  }

  function templateLibrarySearchText(template) {
    const componentText = template.components.flatMap((component) => [
      component?.text,
      component?.format,
      ...asItems(component?.buttons).flatMap((button) => [button?.text, button?.type, button?.url]),
    ]);
    return [template.name, template.templateId, template.channelName, template.providerDisplayName,
      template.category, template.status, template.languageCode, ...componentText]
      .filter(Boolean).join(" ").toLocaleLowerCase();
  }

  function templateFilterValue(template, type) {
    if (type === "channel") return template.channelId;
    if (type === "language") return template.languageCode;
    return String(template[type] || "");
  }

  function templateFilterLabel(type, value) {
    if (type === "channel") {
      const template = state.whatsappTemplates.find((item) => item.channelId === value);
      const configured = asItems(state.whatsappTemplateFilterOptions?.channels)
        .find((item) => String(item?.value || item?.channelId || item) === value);
      const label = String(configured?.label || configured?.channelName || template?.channelName || value);
      const providerDisplayName = String(configured?.providerDisplayName || template?.providerDisplayName || "").trim();
      return providerDisplayName && providerDisplayName.toLocaleLowerCase() !== label.toLocaleLowerCase()
        ? `${label} · ${providerDisplayName}`
        : label;
    }
    return type === "language" ? value : value.replaceAll("_", " ").toLocaleLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  function configuredTemplateFilterValues(type) {
    const key = { channel: "channels", category: "categories", status: "statuses", language: "languages" }[type];
    return asItems(state.whatsappTemplateFilterOptions?.[key]).map((item) => String(item?.value || item?.channelId || item || "").trim()).filter(Boolean);
  }

  function availableTemplateFilterValues(type) {
    return [...new Set([
      ...configuredTemplateFilterValues(type),
      ...state.whatsappTemplates.map((template) => templateFilterValue(template, type)).filter(Boolean),
      ...state.whatsappTemplateFilters[type],
    ])].sort((left, right) => templateFilterLabel(type, left).localeCompare(templateFilterLabel(type, right)));
  }

  function filteredWhatsAppTemplates() {
    const search = state.whatsappTemplateSearch.trim().toLocaleLowerCase();
    return state.whatsappTemplates.filter((template) => {
      if (search && !templateLibrarySearchText(template).includes(search)) return false;
      return Object.entries(state.whatsappTemplateFilters).every(([type, selected]) =>
        !selected.size || selected.has(templateFilterValue(template, type)));
    });
  }

  function closeTemplateFilterMenus(exceptType = "", { restoreFocus = false } = {}) {
    let focusTarget = null;
    document.querySelectorAll("[data-template-filter-menu]").forEach((menu) => {
      if (exceptType && menu.dataset.templateFilterMenu === exceptType) return;
      const wasOpen = !menu.hidden;
      menu.hidden = true;
      const trigger = document.querySelector(`[data-action="toggle-template-filter"][data-filter-type="${menu.dataset.templateFilterMenu}"]`);
      trigger?.setAttribute("aria-expanded", "false");
      if (restoreFocus && wasOpen && (menu.contains(document.activeElement) || trigger === document.activeElement)) focusTarget = trigger;
    });
    focusTarget?.focus();
  }

  function toggleTemplateFilterMenu(type) {
    const menu = document.querySelector(`[data-template-filter-menu="${CSS.escape(type)}"]`);
    const trigger = document.querySelector(`[data-action="toggle-template-filter"][data-filter-type="${CSS.escape(type)}"]`);
    if (!menu || !trigger) return;
    const opening = menu.hidden;
    closeTemplateFilterMenus(type);
    menu.hidden = !opening;
    trigger.setAttribute("aria-expanded", String(opening));
    if (opening) {
      const search = menu.querySelector("[data-template-filter-search]");
      renderTemplateFilterOptions(type, search?.value || "");
      requestAnimationFrame(() => search?.focus());
    }
  }

  function renderTemplateFilterOptions(type, query = "") {
    const host = document.querySelector(`[data-template-filter-options="${CSS.escape(type)}"]`);
    if (!host) return;
    host.replaceChildren();
    const needle = query.trim().toLocaleLowerCase();
    const values = availableTemplateFilterValues(type).filter((value) => templateFilterLabel(type, value).toLocaleLowerCase().includes(needle));
    if (!values.length) {
      host.append(element("p", "template-filter-empty", "No matching options"));
      return;
    }
    values.forEach((value) => {
      const label = element("label", "template-filter-option");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = state.whatsappTemplateFilters[type].has(value);
      input.dataset.templateFilterOption = type;
      input.value = value;
      label.append(input, element("span", "", templateFilterLabel(type, value)));
      const count = state.whatsappTemplates.filter((template) => templateFilterValue(template, type) === value).length;
      label.append(element("small", "", String(count)));
      host.append(label);
    });
  }

  function updateTemplateFilterControls() {
    const chipHost = $("whatsappTemplateActiveFilters");
    chipHost.replaceChildren();
    let total = 0;
    Object.entries(state.whatsappTemplateFilters).forEach(([type, selected]) => {
      const counter = document.querySelector(`[data-template-filter-count="${type}"]`);
      if (counter) {
        counter.textContent = String(selected.size);
        counter.hidden = selected.size === 0;
      }
      selected.forEach((value) => {
        total += 1;
        const chip = element("button", "template-filter-chip", `${type === "channel" ? "Channel" : capitalize(type)}: ${templateFilterLabel(type, value)}`);
        chip.type = "button";
        chip.dataset.action = "remove-template-filter";
        chip.dataset.filterType = type;
        chip.dataset.filterValue = value;
        chip.setAttribute("aria-label", `Remove ${templateFilterLabel(type, value)} ${type} filter`);
        chip.append(element("span", "", "×"));
        chipHost.append(chip);
      });
    });
    $("clearWhatsAppTemplateFilters").hidden = total === 0 && !state.whatsappTemplateSearch;
  }

  function renderWhatsAppTemplatePreview(template) {
    const preview = element("div", "whatsapp-template-preview");
    const header = templateLibraryComponent(template, "HEADER");
    if (header) {
      const format = String(header.format || "TEXT").toUpperCase();
      if (format === "TEXT" && header.text) preview.append(element("strong", "template-preview-header", header.text));
      else {
        const media = element("div", "template-preview-media");
        media.append(element("span", "", format === "VIDEO" ? "▶" : format === "DOCUMENT" ? "▤" : "▧"), element("small", "", `${capitalize(format.toLocaleLowerCase())} header`));
        preview.append(media);
      }
    }
    const bodyText = String(templateLibraryComponent(template, "BODY")?.text || "No body text provided.");
    preview.append(element("p", "template-preview-body", bodyText));
    const footerText = String(templateLibraryComponent(template, "FOOTER")?.text || "").trim();
    if (footerText) preview.append(element("small", "template-preview-footer", footerText));
    const buttons = templateLibraryButtons(template);
    if (buttons.length) {
      const buttonHost = element("div", "template-preview-buttons");
      buttons.forEach((button) => buttonHost.append(element("span", "", String(button?.text || button?.type || "Action"))));
      preview.append(buttonHost);
    }
    return preview;
  }

  function renderWhatsAppTemplateCard(template) {
    const card = element("article", `whatsapp-template-card${template.channelEnabled ? "" : " is-channel-disabled"}`);
    const head = element("div", "whatsapp-template-card-head");
    const identity = element("div", "template-channel-identity");
    const logo = document.createElement("img");
    logo.src = providerLogoPaths.whatsapp_cloud;
    logo.alt = "";
    identity.append(logo);
    const channelCopy = document.createElement("div");
    const providerLine = [template.providerDisplayName || "WhatsApp account", template.channelEnabled ? "" : "Channel disabled"].filter(Boolean).join(" · ");
    channelCopy.append(element("strong", "", template.channelName), element("span", "", providerLine));
    identity.append(channelCopy);
    const statusClass = template.status.toLocaleLowerCase().replace(/[^a-z0-9-]/g, "-");
    head.append(identity, element("span", `template-status-badge is-${statusClass}`, template.status));
    const title = element("div", "whatsapp-template-title");
    const nameRow = element("div", "whatsapp-template-name-row");
    nameRow.append(element("h3", "", template.name));
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "icon-button template-name-copy";
    copy.dataset.action = "copy-whatsapp-template-name";
    copy.dataset.templateName = template.name;
    copy.title = "Copy template name";
    copy.setAttribute("aria-label", `Copy template name ${template.name}`);
    copy.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M6 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1"/></svg>';
    nameRow.append(copy);
    const titleEnd = element("div", "whatsapp-template-title-end");
    titleEnd.append(element("code", "", template.languageCode));
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "icon-button template-edit-icon";
    edit.dataset.action = "edit-whatsapp-template";
    edit.dataset.channelId = template.channelId || "";
    edit.dataset.templateId = template.templateId || "";
    edit.dataset.templateName = template.name || "";
    edit.dataset.languageCode = template.languageCode || "";
    const editableStatuses = new Set(["APPROVED", "REJECTED", "PAUSED"]);
    const canEdit = hasPermission("channels.templates")
      && template.channelEnabled !== false
      && editableStatuses.has(String(template.status || "").toUpperCase())
      && Boolean(template.templateId);
    edit.disabled = !canEdit;
    edit.title = canEdit
      ? "Edit this template on Meta"
      : String(template.status || "").toUpperCase() === "PENDING"
        ? "Pending templates cannot be edited until Meta finishes review"
        : "This template cannot be edited right now";
    edit.setAttribute("aria-label", canEdit ? `Edit template ${template.name}` : `Cannot edit template ${template.name}`);
    edit.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
    titleEnd.append(edit);
    title.append(nameRow, titleEnd);
    const meta = element("div", "whatsapp-template-meta");
    meta.append(element("span", "", template.category), element("span", "", `${template.variables.length || templateVariableDescriptors(template).length} variable${(template.variables.length || templateVariableDescriptors(template).length) === 1 ? "" : "s"}`));
    card.append(head, title, meta, renderWhatsAppTemplatePreview(template));
    return card;
  }

  function renderWhatsAppTemplateResults() {
    const host = $("whatsappTemplateGrid");
    host.replaceChildren();
    updateTemplateFilterControls();
    if (state.whatsappTemplatesLoading) {
      $("whatsappTemplateResultCount").textContent = "Loading templates…";
      for (let index = 0; index < 6; index += 1) host.append(element("div", "whatsapp-template-card template-library-skeleton"));
      return;
    }
    if (state.whatsappTemplatesError) {
      $("whatsappTemplateResultCount").textContent = "Templates unavailable";
      const empty = element("div", "template-library-empty");
      empty.append(element("strong", "", "Templates could not be loaded"), element("span", "", state.whatsappTemplatesError));
      const retry = element("button", "secondary-button", "Try again");
      retry.type = "button";
      retry.dataset.action = "refresh-whatsapp-templates";
      empty.append(retry);
      host.append(empty);
      return;
    }
    const templates = filteredWhatsAppTemplates();
    const totalChannels = new Set(templates.map((template) => template.channelId)).size;
    $("whatsappTemplateResultCount").textContent = `${templates.length} of ${state.whatsappTemplates.length} template${state.whatsappTemplates.length === 1 ? "" : "s"}${templates.length ? ` · ${totalChannels} channel${totalChannels === 1 ? "" : "s"}` : ""}`;
    if (!templates.length) {
      const empty = element("div", "template-library-empty");
      const hasTemplates = state.whatsappTemplates.length > 0;
      empty.append(
        element("strong", "", hasTemplates ? "No templates match these filters" : "No WhatsApp templates found"),
        element("span", "", hasTemplates ? "Try a different search or clear one of the selected filters." : "Connect a WhatsApp account with templates, then refresh this page.")
      );
      if (hasTemplates) {
        const clear = element("button", "secondary-button", "Clear filters");
        clear.type = "button";
        clear.dataset.action = "clear-all-template-filters";
        empty.append(clear);
      }
      host.append(empty);
      return;
    }
    templates.forEach((template) => host.append(renderWhatsAppTemplateCard(template)));
  }

  const CREATE_TEMPLATE_LANGUAGES = [
    ["en", "English"], ["en_US", "English (US)"], ["en_GB", "English (UK)"],
    ["hi", "Hindi"], ["ml", "Malayalam"], ["ta", "Tamil"], ["te", "Telugu"],
    ["kn", "Kannada"], ["mr", "Marathi"], ["gu", "Gujarati"], ["bn", "Bengali"],
    ["ar", "Arabic"], ["es", "Spanish"], ["pt_BR", "Portuguese (BR)"], ["fr", "French"],
  ];

  function createTemplatePlaceholders(value) {
    const result = [];
    const seen = new Set();
    for (const match of String(value || "").matchAll(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g)) {
      if (seen.has(match[1])) continue;
      seen.add(match[1]);
      result.push(match[1]);
    }
    return result;
  }

  function createTemplateUrlPlaceholders(value) {
    return createTemplatePlaceholders(decodeTemplateUrlPlaceholders(value));
  }

  function fillCreateTemplatePreviewText(text, examples = {}) {
    return String(text || "").replace(/\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g, (_, key) => {
      const value = examples[key];
      return value ? String(value) : `{{${key}}}`;
    });
  }

  function syncWhatsAppTemplateDialogMode() {
    const editing = state.whatsappTemplateEditor?.mode === "edit";
    const eyebrow = $("createWhatsAppTemplateEyebrow");
    const title = $("createWhatsAppTemplateTitle");
    const deleteButton = $("deleteWhatsAppTemplateButton");
    if (eyebrow) eyebrow.textContent = editing ? "Edit WhatsApp template" : "WhatsApp template";
    if (title) title.textContent = editing ? "Edit template" : "Create a template";
    if (deleteButton) {
      deleteButton.hidden = !editing;
      setDeleteWhatsAppTemplateBusy(deleteButton, false, "Delete");
    }
    ["createTemplateChannel", "createTemplateName", "createTemplateLanguage"].forEach((id) => {
      const field = $(id);
      if (!field) return;
      field.disabled = editing;
      field.readOnly = editing && field.tagName === "INPUT";
    });
    syncCreateTemplateHeaderFields();
    setCreateWhatsAppTemplateSubmitBusy(
      $("createWhatsAppTemplateSubmit"),
      false,
      editing ? "Save to Meta" : "Submit to Meta"
    );
  }

  function openCreateWhatsAppTemplateDialog() {
    if (!hasPermission("channels.templates")) {
      showToast("Create unavailable", "You do not have permission to manage WhatsApp templates.", true);
      return;
    }
    const dialog = $("createWhatsAppTemplateDialog");
    const form = $("createWhatsAppTemplateForm");
    const channelSelect = $("createTemplateChannel");
    const languageSelect = $("createTemplateLanguage");
    if (!dialog || !form || !channelSelect || !languageSelect) {
      throw new Error("The create-template dialog is missing from the page. Hard-refresh and try again.");
    }
    state.whatsappTemplateEditor = { mode: "create" };
    form.reset();
    const channels = Array.isArray(state.whatsappTemplateFilterOptions?.channels)
      ? state.whatsappTemplateFilterOptions.channels
      : (state.channels || []).filter((channel) => channel.connectorType === "whatsapp_cloud")
        .map((channel) => ({ value: channel.channelId, label: channel.name, channelEnabled: channel.enabled !== false }));
    channelSelect.replaceChildren();
    if (!channels.length) {
      channelSelect.append(new Option("No WhatsApp channels connected", ""));
    } else {
      channels.forEach((channel) => {
        const option = new Option(
          channel.channelEnabled === false ? `${channel.label} (disabled)` : channel.label,
          channel.value,
          false,
          false
        );
        option.disabled = channel.channelEnabled === false;
        channelSelect.append(option);
      });
    }
    languageSelect.replaceChildren();
    CREATE_TEMPLATE_LANGUAGES.forEach(([code, label]) => {
      languageSelect.append(new Option(`${label} · ${code}`, code));
    });
    languageSelect.value = "en";
    $("createTemplateButtons")?.replaceChildren();
    if ($("createTemplateHeaderFormat")) $("createTemplateHeaderFormat").value = "NONE";
    if ($("createTemplateParameterFormat")) $("createTemplateParameterFormat").value = "positional";
    if ($("createTemplateCategory")) $("createTemplateCategory").value = "UTILITY";
    if ($("createTemplateBodyText")) $("createTemplateBodyText").value = "Hi {{1}}, your order {{2}} is confirmed.";
    if ($("createTemplateHeaderMedia")) $("createTemplateHeaderMedia").value = "";
    syncWhatsAppTemplateDialogMode();
    syncCreateTemplateHeaderFields();
    syncCreateTemplateBodyHint();
    renderCreateTemplateBodyExamples();
    renderCreateTemplatePreview();
    if ($("createWhatsAppTemplateSubmit")) {
      $("createWhatsAppTemplateSubmit").disabled = !channels.some((channel) => channel.channelEnabled !== false);
    }
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function openEditWhatsAppTemplateDialog(template) {
    if (!hasPermission("channels.templates")) {
      showToast("Edit unavailable", "You do not have permission to manage WhatsApp templates.", true);
      return;
    }
    if (!template?.templateId || !template?.channelId) {
      showToast("Edit unavailable", "This template is missing Meta identifiers. Refresh Templates and try again.", true);
      return;
    }
    const status = String(template.status || "").toUpperCase();
    if (!["APPROVED", "REJECTED", "PAUSED"].includes(status)) {
      showToast("Edit unavailable", "Only approved, rejected, or paused templates can be edited on Meta.", true);
      return;
    }
    openCreateWhatsAppTemplateDialog();
    state.whatsappTemplateEditor = {
      mode: "edit",
      templateId: template.templateId,
      channelId: template.channelId,
      name: template.name,
      language: template.languageCode,
      status: template.status,
      category: String(template.category || "").toUpperCase(),
    };
    syncWhatsAppTemplateDialogMode();
    prefillCreateWhatsAppTemplateForm(template);
  }

  function prefillCreateWhatsAppTemplateForm(template) {
    const channelSelect = $("createTemplateChannel");
    const languageSelect = $("createTemplateLanguage");
    const languageCode = template.languageCode || template.language?.code || "en_US";
    if (channelSelect && template.channelId) {
      if (![...channelSelect.options].some((option) => option.value === template.channelId)) {
        channelSelect.append(new Option(template.channelName || template.channelId, template.channelId));
      }
      channelSelect.value = template.channelId;
    }
    if (languageSelect) {
      if (![...languageSelect.options].some((option) => option.value === languageCode)) {
        languageSelect.append(new Option(languageCode, languageCode));
      }
      languageSelect.value = languageCode;
    }
    if ($("createTemplateName")) $("createTemplateName").value = template.name || "";
    if ($("createTemplateCategory")) {
      const category = String(template.category || "UTILITY").toUpperCase();
      $("createTemplateCategory").value = ["MARKETING", "UTILITY"].includes(category) ? category : "UTILITY";
    }
    const body = templateLibraryComponent(template, "BODY");
    const header = templateLibraryComponent(template, "HEADER");
    const footer = templateLibraryComponent(template, "FOOTER");
    const buttons = templateLibraryButtons(template);
    const bodyText = String(body?.text || "");
    const named = createTemplatePlaceholders(bodyText).some((key) => !/^\d+$/.test(key));
    if ($("createTemplateParameterFormat")) $("createTemplateParameterFormat").value = named ? "named" : "positional";
    if ($("createTemplateBodyText")) $("createTemplateBodyText").value = bodyText || "Hi {{1}}, your order {{2}} is confirmed.";
    if ($("createTemplateFooterText")) $("createTemplateFooterText").value = String(footer?.text || "");
    const headerFormat = String(header?.format || "NONE").toUpperCase();
    if ($("createTemplateHeaderFormat")) {
      $("createTemplateHeaderFormat").value = ["TEXT", "IMAGE", "VIDEO", "DOCUMENT"].includes(headerFormat)
        ? headerFormat
        : "NONE";
    }
    if ($("createTemplateHeaderText")) {
      $("createTemplateHeaderText").value = headerFormat === "TEXT" ? String(header?.text || "") : "";
    }
    if ($("createTemplateHeaderMedia")) $("createTemplateHeaderMedia").value = "";
    const bodyExamples = {};
    const bodyExampleValues = Array.isArray(body?.example?.body_text?.[0])
      ? body.example.body_text[0]
      : Array.isArray(body?.example?.body_text_named_params)
        ? body.example.body_text_named_params.map((item) => item?.example)
        : [];
    createTemplatePlaceholders(bodyText).forEach((key, index) => {
      const namedExample = Array.isArray(body?.example?.body_text_named_params)
        ? body.example.body_text_named_params.find((item) => String(item?.param_name || "") === key)?.example
        : "";
      bodyExamples[key] = String(namedExample || bodyExampleValues[index] || key);
    });
    syncCreateTemplateHeaderFields();
    syncCreateTemplateBodyHint();
    renderCreateTemplateBodyExamples();
    createTemplatePlaceholders($("createTemplateHeaderText")?.value || "").forEach((key) => {
      const input = document.querySelector(`#createTemplateHeaderExamples [data-example-key="${CSS.escape(key)}"]`);
      const headerExample = Array.isArray(header?.example?.header_text) ? header.example.header_text[0] : "";
      if (input) input.value = String(headerExample || key);
    });
    Object.entries(bodyExamples).forEach(([key, value]) => {
      const input = document.querySelector(`#createTemplateBodyExamples [data-example-key="${CSS.escape(key)}"]`);
      if (input) input.value = value;
    });
    $("createTemplateButtons")?.replaceChildren();
    // Meta requires URL/phone CTAs before quick replies. Prefill in that order.
    const normalizedButtons = buttons.map((button) => {
      const type = String(button?.type || "QUICK_REPLY").toUpperCase();
      const url = decodeTemplateUrlPlaceholders(button?.url || "");
      const urlKeys = createTemplatePlaceholders(url);
      const example = Array.isArray(button?.example) ? button.example[0] : button?.example;
      return {
        type: ["QUICK_REPLY", "URL", "PHONE_NUMBER"].includes(type) ? type : "QUICK_REPLY",
        text: String(button?.text || ""),
        url,
        example,
        phoneNumber: button?.phone_number || button?.phoneNumber || "",
        // Treat example-only URL buttons as dynamic when Meta returns encoded braces.
        urlMode: urlKeys.length || (type === "URL" && example) ? "dynamic" : "static",
      };
    });
    const callToAction = normalizedButtons.filter((button) => button.type === "URL" || button.type === "PHONE_NUMBER");
    const quickReplies = normalizedButtons.filter((button) => button.type === "QUICK_REPLY");
    [...callToAction, ...quickReplies].forEach((button) => {
      addCreateTemplateButtonRow(button);
    });
    renderCreateTemplatePreview();
  }

  function closeCreateWhatsAppTemplateDialog() {
    state.whatsappTemplateEditor = null;
    syncWhatsAppTemplateDialogMode();
    $("createWhatsAppTemplateDialog").close();
  }

  async function copyWhatsAppTemplateName(name) {
    const value = String(name || "").trim();
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      showToast("Template name copied", value);
    } catch {
      showToast("Copy was blocked", "Select the template name and copy it manually.", true);
    }
  }

  function findWhatsAppTemplateFromAction(button) {
    const channelId = String(button?.dataset.channelId || "").trim();
    const templateId = String(button?.dataset.templateId || "").trim();
    const name = String(button?.dataset.templateName || "").trim();
    const languageCode = String(button?.dataset.languageCode || "").trim();
    return state.whatsappTemplates.find((template) =>
      (templateId && template.templateId === templateId && (!channelId || template.channelId === channelId))
      || (template.channelId === channelId && template.name === name && template.languageCode === languageCode)
    ) || null;
  }

  function createTemplateMediaHeaderAccept(format) {
    if (format === "IMAGE") return "image/jpeg,image/png,.jpg,.jpeg,.png";
    if (format === "VIDEO") return "video/mp4,.mp4";
    if (format === "DOCUMENT") return "application/pdf,.pdf";
    return "";
  }

  function createTemplateMediaHeaderHint(format) {
    const editing = state.whatsappTemplateEditor?.mode === "edit";
    if (editing) {
      if (format === "IMAGE") return "Meta requires a new JPEG or PNG sample whenever you save changes to a media-header template.";
      if (format === "VIDEO") return "Meta requires a new MP4 sample whenever you save changes to a media-header template.";
      if (format === "DOCUMENT") return "Meta requires a new PDF sample whenever you save changes to a media-header template.";
      return "Meta requires a new sample file when saving media-header template changes.";
    }
    if (format === "IMAGE") return "Upload a JPEG or PNG sample for Meta review. Actual images are chosen when you send.";
    if (format === "VIDEO") return "Upload an MP4 sample for Meta review. Actual videos are chosen when you send.";
    if (format === "DOCUMENT") return "Upload a PDF sample for Meta review. Actual documents are chosen when you send.";
    return "Meta reviews this sample with the template. Actual media is chosen when you send.";
  }

  function syncCreateTemplateHeaderFields() {
    const format = $("createTemplateHeaderFormat")?.value || "NONE";
    const textEnabled = format === "TEXT";
    const mediaEnabled = ["IMAGE", "VIDEO", "DOCUMENT"].includes(format);
    const textWrap = $("createTemplateHeaderTextWrap");
    const mediaWrap = $("createTemplateHeaderMediaWrap");
    const mediaInput = $("createTemplateHeaderMedia");
    const mediaHint = $("createTemplateHeaderMediaHint");
    if (textWrap) textWrap.hidden = !textEnabled;
    if (mediaWrap) mediaWrap.hidden = !mediaEnabled;
    if (!textEnabled && $("createTemplateHeaderText")) $("createTemplateHeaderText").value = "";
    if (mediaInput) {
      mediaInput.accept = createTemplateMediaHeaderAccept(format);
      // Meta rejects media-header updates without a fresh header_handle sample.
      mediaInput.required = mediaEnabled;
      if (!mediaEnabled) mediaInput.value = "";
    }
    if (mediaHint) mediaHint.textContent = createTemplateMediaHeaderHint(format);
    renderCreateTemplateHeaderExamples();
  }

  function renderCreateTemplateExampleRows(host, keys, prefix) {
    host.replaceChildren();
    host.hidden = keys.length === 0;
    keys.forEach((key) => {
      const row = element("label", "create-template-example-row field-label");
      row.append(Object.assign(document.createElement("code"), { textContent: `{{${key}}}` }));
      const input = document.createElement("input");
      input.className = "text-field";
      input.name = `${prefix}Example_${key}`;
      input.dataset.createTemplateExample = prefix;
      input.dataset.exampleKey = key;
      input.required = true;
      input.maxLength = 1024;
      input.placeholder = `Example for {{${key}}}`;
      input.value = prefix === "header" ? "Asha" : key === "1" || /name/i.test(key) ? "Asha" : key === "2" || /order/i.test(key) ? "ORD-1001" : "Sample";
      input.addEventListener("input", renderCreateTemplatePreview);
      row.append(input);
      host.append(row);
    });
  }

  function renderCreateTemplateHeaderExamples() {
    const keys = $("createTemplateHeaderFormat").value === "TEXT"
      ? createTemplatePlaceholders($("createTemplateHeaderText").value)
      : [];
    renderCreateTemplateExampleRows($("createTemplateHeaderExamples"), keys, "header");
    renderCreateTemplatePreview();
  }

  function renderCreateTemplateBodyExamples() {
    const keys = createTemplatePlaceholders($("createTemplateBodyText").value);
    renderCreateTemplateExampleRows($("createTemplateBodyExamples"), keys, "body");
    renderCreateTemplatePreview();
  }

  function syncCreateTemplateBodyHint() {
    const hint = $("createTemplateBodyHint");
    if (!hint) return;
    const named = $("createTemplateParameterFormat")?.value === "named";
    hint.textContent = named
      ? "Use named variables such as {{customer_name}}. Sample values are required for every variable."
      : "Use numbered variables such as {{1}} and {{2}}. Sample values are required for every variable.";
    const textarea = $("createTemplateBodyText");
    if (textarea) {
      textarea.placeholder = named
        ? "Hi {{customer_name}}, your order {{order_id}} is confirmed."
        : "Hi {{1}}, your order {{2}} is confirmed.";
    }
  }

  function nextCreateTemplateBodyVariableKey() {
    const named = $("createTemplateParameterFormat")?.value === "named";
    const existing = createTemplatePlaceholders($("createTemplateBodyText")?.value || "");
    if (!named) {
      const numbers = existing.map((key) => Number(key)).filter((value) => Number.isInteger(value) && value > 0);
      return String(numbers.length ? Math.max(...numbers) + 1 : 1);
    }
    const suggested = window.prompt("Variable name", "customer_name");
    if (suggested === null) return "";
    const key = String(suggested || "").trim().toLowerCase().replace(/[^a-z0-9_]+/g, "_").replace(/^_+|_+$/g, "");
    if (!key || /^\d+$/.test(key)) {
      showToast("Invalid variable", "Named variables must use letters, numbers, or underscores, and cannot be only digits.", true);
      return "";
    }
    if (existing.includes(key)) {
      showToast("Variable exists", `{{${key}}} is already in the body text.`, true);
      return "";
    }
    return key;
  }

  function insertCreateTemplateBodyVariable() {
    const textarea = $("createTemplateBodyText");
    if (!textarea) return;
    const key = nextCreateTemplateBodyVariableKey();
    if (!key) return;
    const token = `{{${key}}}`;
    const start = Number.isInteger(textarea.selectionStart) ? textarea.selectionStart : textarea.value.length;
    const end = Number.isInteger(textarea.selectionEnd) ? textarea.selectionEnd : start;
    const before = textarea.value.slice(0, start);
    const after = textarea.value.slice(end);
    const needsLeadingSpace = before && !/\s$/.test(before) && !before.endsWith("{");
    const needsTrailingSpace = after && !/^\s/.test(after) && !after.startsWith("}");
    const insert = `${needsLeadingSpace ? " " : ""}${token}${needsTrailingSpace ? " " : ""}`;
    textarea.value = `${before}${insert}${after}`;
    const cursor = before.length + insert.length;
    textarea.focus();
    textarea.setSelectionRange(cursor, cursor);
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    renderCreateTemplateBodyExamples();
  }

  function createTemplateExampleMap(prefix) {
    const examples = {};
    document.querySelectorAll(`[data-create-template-example="${prefix}"]`).forEach((input) => {
      examples[input.dataset.exampleKey] = input.value.trim();
    });
    return examples;
  }

  function createTemplateDynamicUrlSuffix() {
    // Meta Visit website buttons only support a numbered trailing variable ({{1}}).
    return "{{1}}";
  }

  function ensureCreateTemplateDynamicUrl(url) {
    const trimmed = decodeTemplateUrlPlaceholders(url).trim();
    const suffix = createTemplateDynamicUrlSuffix();
    // Rewrite any trailing {{name}} / {{n}} to Meta's required {{1}}.
    const withoutTrailingVar = trimmed.replace(/\{\{\s*[A-Za-z0-9_]+\s*\}\}\s*$/g, "").replace(/\/+$/, "").trim();
    if (!withoutTrailingVar) return `https://example.com/orders/${suffix}`;
    if (!/^https:\/\//i.test(withoutTrailingVar)) return `https://example.com/orders/${suffix}`;
    return `${withoutTrailingVar}/${suffix}`;
  }

  function stripCreateTemplateUrlVariables(url) {
    return decodeTemplateUrlPlaceholders(url)
      .replace(/\{\{\s*[^{}]+\s*\}\}/g, "")
      .replace(/\/+$/, "")
      .trim();
  }

  function addCreateTemplateButtonRow(initial = {}) {
    const host = $("createTemplateButtons");
    if (host.children.length >= 10) {
      showToast("Button limit reached", "A template can include up to 10 buttons.", true);
      return;
    }
    const row = element("div", "create-template-button-row");
    const head = element("div", "create-template-button-row-head");
    const typeLabel = element("label", "field-label", "Type");
    const typeSelect = document.createElement("select");
    typeSelect.className = "text-field";
    typeSelect.dataset.createTemplateButtonField = "type";
    [["QUICK_REPLY", "Quick reply"], ["URL", "Visit website"], ["PHONE_NUMBER", "Call phone number"]]
      .forEach(([value, label]) => typeSelect.append(new Option(label, value)));
    typeSelect.value = initial.type || "QUICK_REPLY";
    typeLabel.append(typeSelect);
    const remove = element("button", "secondary-button compact-button", "Remove");
    remove.type = "button";
    remove.dataset.action = "remove-create-template-button";
    head.append(typeLabel, remove);

    const textLabel = element("label", "field-label", "Button text");
    const textInput = document.createElement("input");
    textInput.className = "text-field";
    textInput.dataset.createTemplateButtonField = "text";
    textInput.maxLength = 25;
    textInput.required = true;
    textInput.placeholder = "Track order";
    textInput.value = initial.text || "";
    textLabel.append(textInput);

    const urlModeLabel = element("label", "field-label", "Website URL type");
    const urlModeSelect = document.createElement("select");
    urlModeSelect.className = "text-field";
    urlModeSelect.dataset.createTemplateButtonField = "urlMode";
    [["static", "Static URL"], ["dynamic", "Dynamic URL"]].forEach(([value, label]) => {
      urlModeSelect.append(new Option(label, value));
    });
    const initialUrl = decodeTemplateUrlPlaceholders(initial.url || "");
    const initialUrlMode = initial.urlMode
      || (createTemplatePlaceholders(initialUrl).length || initial.example ? "dynamic" : "static");
    urlModeSelect.value = initialUrlMode;
    urlModeLabel.append(urlModeSelect);

    const urlLabel = element("label", "field-label", "Website URL");
    const urlInput = document.createElement("input");
    urlInput.className = "text-field";
    urlInput.dataset.createTemplateButtonField = "url";
    urlInput.placeholder = "https://example.com/store";
    urlInput.value = initialUrlMode === "dynamic" ? ensureCreateTemplateDynamicUrl(initialUrl) : initialUrl;
    const urlHint = element("span", "field-hint", "Use a fixed link, or choose Dynamic URL to append one variable at the end.");
    urlLabel.append(urlInput, urlHint);

    const phoneLabel = element("label", "field-label", "Phone number");
    const phoneInput = document.createElement("input");
    phoneInput.className = "text-field";
    phoneInput.dataset.createTemplateButtonField = "phoneNumber";
    phoneInput.placeholder = "+919999999999";
    phoneInput.value = initial.phoneNumber || "";
    phoneLabel.append(phoneInput);

    const exampleLabel = element("label", "field-label", "URL variable example");
    const exampleInput = document.createElement("input");
    exampleInput.className = "text-field";
    exampleInput.dataset.createTemplateButtonField = "example";
    exampleInput.placeholder = "ORD-1001";
    exampleInput.value = initial.example || "";
    exampleLabel.append(exampleInput);

    let lastUrlMode = urlModeSelect.value;
    const syncVisibility = () => {
      const type = typeSelect.value;
      const isUrl = type === "URL";
      urlModeLabel.hidden = !isUrl;
      urlLabel.hidden = !isUrl;
      phoneLabel.hidden = type !== "PHONE_NUMBER";
      if (isUrl) {
        const decodedUrl = decodeTemplateUrlPlaceholders(urlInput.value);
        if (decodedUrl !== urlInput.value) urlInput.value = decodedUrl;
        const mode = urlModeSelect.value === "dynamic" ? "dynamic" : "static";
        if (mode !== lastUrlMode) {
          if (mode === "dynamic") urlInput.value = ensureCreateTemplateDynamicUrl(urlInput.value);
          else urlInput.value = stripCreateTemplateUrlVariables(urlInput.value) || "https://example.com/store";
          lastUrlMode = mode;
        }
        urlInput.placeholder = mode === "dynamic"
          ? `https://example.com/orders/${createTemplateDynamicUrlSuffix()}`
          : "https://example.com/store";
        urlHint.textContent = mode === "dynamic"
          ? "Meta only allows one numbered variable at the end of the link ({{1}})."
          : "Use a fixed https link with no variables.";
        if (mode === "dynamic") {
          // While typing, only rewrite a trailing named/other placeholder to {{1}}.
          // Full ensure (append {{1}}) runs on mode switch and submit collect.
          const decoded = decodeTemplateUrlPlaceholders(urlInput.value);
          if (/\{\{\s*(?!1\s*\}\})[A-Za-z0-9_]+\s*\}\}$/.test(decoded)) {
            const rewritten = decoded.replace(/\{\{\s*[A-Za-z0-9_]+\s*\}\}$/, "{{1}}");
            if (rewritten !== urlInput.value) urlInput.value = rewritten;
          } else if (decoded !== urlInput.value) {
            urlInput.value = decoded;
          }
        } else if (createTemplateUrlPlaceholders(urlInput.value).length) {
          urlInput.value = stripCreateTemplateUrlVariables(urlInput.value) || "https://example.com/store";
        }
      }
      const urlKeys = isUrl && urlModeSelect.value === "dynamic" ? createTemplateUrlPlaceholders(urlInput.value) : [];
      exampleLabel.hidden = !(isUrl && urlModeSelect.value === "dynamic");
      exampleInput.required = !exampleLabel.hidden;
      if (exampleLabel.hidden) exampleInput.value = exampleInput.value;
      renderCreateTemplatePreview();
    };
    [typeSelect, urlModeSelect, textInput, urlInput, phoneInput, exampleInput].forEach((input) => {
      input.addEventListener("input", syncVisibility);
      input.addEventListener("change", syncVisibility);
    });
    row.append(head, textLabel, urlModeLabel, urlLabel, phoneLabel, exampleLabel);
    host.append(row);
    syncVisibility();
  }

  function collectCreateTemplateButtons() {
    return [...$("createTemplateButtons").children].map((row) => {
      const read = (name) => row.querySelector(`[data-create-template-button-field="${name}"]`)?.value.trim() || "";
      const type = read("type");
      const button = { type, text: read("text") };
      if (type === "URL") {
        const urlMode = read("urlMode") === "dynamic" ? "dynamic" : "static";
        button.urlMode = urlMode;
        button.url = urlMode === "dynamic" ? ensureCreateTemplateDynamicUrl(read("url")) : stripCreateTemplateUrlVariables(read("url"));
        const keys = createTemplatePlaceholders(button.url);
        if (urlMode === "dynamic") {
          if (!keys.length) button.url = ensureCreateTemplateDynamicUrl(button.url);
          button.example = read("example");
        }
      }
      if (type === "PHONE_NUMBER") button.phoneNumber = read("phoneNumber");
      return button;
    });
  }

  function buildCreateTemplateDraft() {
    const headerFormat = $("createTemplateHeaderFormat").value;
    const headerExamples = createTemplateExampleMap("header");
    const bodyExamples = createTemplateExampleMap("body");
    const headerText = $("createTemplateHeaderText").value.trim();
    const bodyText = $("createTemplateBodyText").value.trim();
    const footerText = $("createTemplateFooterText").value.trim();
    const buttons = collectCreateTemplateButtons();
    const mediaFile = $("createTemplateHeaderMedia")?.files?.[0] || null;
    const header = headerFormat === "TEXT"
      ? { format: "TEXT", text: headerText, example: headerExamples }
      : ["IMAGE", "VIDEO", "DOCUMENT"].includes(headerFormat)
        ? { format: headerFormat, mediaFile }
        : { format: "NONE" };
    return {
      channelId: $("createTemplateChannel").value,
      name: $("createTemplateName").value.trim().toLowerCase(),
      language: $("createTemplateLanguage").value,
      category: $("createTemplateCategory").value,
      parameterFormat: $("createTemplateParameterFormat").value,
      header,
      body: { text: bodyText, examples: bodyExamples },
      footer: footerText ? { text: footerText } : null,
      buttons,
      preview: {
        headerText: fillCreateTemplatePreviewText(headerText, headerExamples),
        headerMediaName: mediaFile?.name || "",
        bodyText: fillCreateTemplatePreviewText(bodyText, bodyExamples),
        footerText,
        buttons: buttons.map((button) => {
          if (button.type !== "URL" || !button.url) return button;
          const keys = createTemplatePlaceholders(button.url);
          const examples = keys.length ? { [keys[0]]: button.example || "" } : {};
          return { ...button, url: fillCreateTemplatePreviewText(button.url, examples) };
        }),
      },
    };
  }

  function renderCreateTemplatePreview() {
    const draft = buildCreateTemplateDraft();
    const preview = $("createTemplatePreview");
    preview.replaceChildren();
    if (draft.header.format === "TEXT" && draft.preview.headerText) {
      preview.append(element("strong", "template-preview-header", draft.preview.headerText));
    } else if (["IMAGE", "VIDEO", "DOCUMENT"].includes(draft.header.format)) {
      const media = element("div", "template-preview-media");
      const format = draft.header.format;
      media.append(
        element("span", "", format === "VIDEO" ? "▶" : format === "DOCUMENT" ? "▤" : "▧"),
        element("small", "", draft.preview.headerMediaName
          ? draft.preview.headerMediaName
          : `${capitalize(format.toLocaleLowerCase())} header`)
      );
      preview.append(media);
    }
    preview.append(element("p", "template-preview-body", draft.preview.bodyText || "Body text will appear here."));
    if (draft.preview.footerText) preview.append(element("small", "template-preview-footer", draft.preview.footerText));
    if (draft.preview.buttons.length) {
      const host = element("div", "template-preview-buttons");
      draft.preview.buttons.forEach((button) => {
        host.append(element("span", "", button.text || button.type || "Action"));
      });
      preview.append(host);
    }
    const keys = [
      ...createTemplatePlaceholders($("createTemplateHeaderText")?.value || "").map((key) => `header {{${key}}}`),
      ...createTemplatePlaceholders($("createTemplateBodyText")?.value || "").map((key) => `body {{${key}}}`),
      ...collectCreateTemplateButtons().flatMap((button) => createTemplatePlaceholders(button.url || "").map((key) => `button {{${key}}}`)),
    ];
    const summary = $("createTemplateVariableSummary");
    summary.replaceChildren();
    summary.append(element("strong", "", keys.length ? `${keys.length} variable${keys.length === 1 ? "" : "s"}` : "No variables"));
    summary.append(document.createTextNode(keys.length
      ? keys.join(" · ")
      : "Add {{1}} or named placeholders in the body, header, or dynamic website URL when needed."));
  }

  function setCreateWhatsAppTemplateSubmitBusy(submit, busy, label = "Submit to Meta") {
    if (!submit) return;
    submit.disabled = !!busy;
    submit.classList.toggle("is-busy", !!busy);
    submit.setAttribute("aria-busy", busy ? "true" : "false");
    const text = submit.querySelector("[data-create-template-submit-label]");
    if (text) text.textContent = label;
    else submit.textContent = label;
  }

  function setDeleteWhatsAppTemplateBusy(button, busy, label = "Delete") {
    if (!button) return;
    button.disabled = !!busy;
    button.classList.toggle("is-busy", !!busy);
    button.setAttribute("aria-busy", busy ? "true" : "false");
    const text = button.querySelector("[data-delete-whatsapp-template-label]");
    if (text) text.textContent = label;
    else if (!button.querySelector(".create-template-submit-spinner")) button.textContent = label;
  }

  async function submitCreateWhatsAppTemplate(event) {
    event.preventDefault();
    const submit = $("createWhatsAppTemplateSubmit");
    if (submit?.classList.contains("is-busy")) return;
    const editing = state.whatsappTemplateEditor?.mode === "edit";
    const draft = buildCreateTemplateDraft();
    if (editing) {
      draft.channelId = state.whatsappTemplateEditor.channelId || draft.channelId;
      draft.name = state.whatsappTemplateEditor.name || draft.name;
      draft.language = state.whatsappTemplateEditor.language || draft.language;
    }
    if (!draft.channelId) {
      showToast("Choose a channel", "Select a WhatsApp channel before submitting the template.", true);
      return;
    }
    const needsSampleUpload = ["IMAGE", "VIDEO", "DOCUMENT"].includes(draft.header.format) && Boolean(draft.header.mediaFile);
    if (["IMAGE", "VIDEO", "DOCUMENT"].includes(draft.header.format) && !draft.header.mediaFile) {
      showToast(
        "Sample media required",
        editing
          ? `Meta needs a new ${draft.header.format.toLowerCase()} sample when saving this template.`
          : `Choose a ${draft.header.format.toLowerCase()} sample for the header.`,
        true
      );
      return;
    }
    if (!editing) {
      const duplicate = state.whatsappTemplates.find((template) =>
        template.channelId === draft.channelId
        && String(template.name || "").toLowerCase() === draft.name
        && String(template.languageCode || "").toLowerCase() === String(draft.language || "").toLowerCase()
      );
      if (duplicate) {
        showToast(
          "Template already exists",
          `${draft.name} (${draft.language}) is already on this channel as ${duplicate.status || "EXISTING"}. Use a different name or language, or edit the existing template.`,
          true
        );
        return;
      }
    }
    let seenQuickReply = false;
    for (const button of draft.buttons) {
      if (!button.text) {
        showToast("Button text required", "Every button needs a label before submitting to Meta.", true);
        return;
      }
      if (button.type === "QUICK_REPLY") {
        seenQuickReply = true;
      } else if (seenQuickReply && (button.type === "URL" || button.type === "PHONE_NUMBER")) {
        showToast(
          "Button order invalid",
          "Move Visit website and Call phone buttons above Quick reply buttons. Meta rejects the reverse order.",
          true
        );
        return;
      }
      if (button.type === "PHONE_NUMBER" && !button.phoneNumber) {
        showToast("Phone number required", "Enter a phone number with country code for Call phone buttons.", true);
        return;
      }
      if (button.type !== "URL") continue;
      if (!button.url) {
        showToast("Website URL required", "Enter an https:// link for Visit website buttons.", true);
        return;
      }
      if (button.urlMode === "dynamic") {
        const keys = createTemplatePlaceholders(button.url || "");
        if (keys.length !== 1 || keys[0] !== "1" || !/\{\{\s*1\s*\}\}$/.test(button.url || "")) {
          showToast(
            "Dynamic URL needed",
            "Dynamic Visit website buttons must end with {{1}}. Meta does not support named variables on buttons.",
            true
          );
          return;
        }
        if (!button.example) {
          showToast("URL example needed", "Enter a sample value for the dynamic website URL variable.", true);
          return;
        }
      } else if (createTemplatePlaceholders(button.url || "").length) {
        showToast("Static URL invalid", "Static Visit website buttons cannot include variables. Switch to Dynamic URL instead.", true);
        return;
      }
    }
    const idleLabel = editing ? "Save to Meta" : "Submit to Meta";
    setCreateWhatsAppTemplateSubmitBusy(submit, true, needsSampleUpload ? "Uploading sample…" : (editing ? "Saving…" : "Submitting…"));
    try {
      let header;
      if (draft.header.format === "TEXT") {
        header = draft.header;
      } else if (["IMAGE", "VIDEO", "DOCUMENT"].includes(draft.header.format)) {
        if (needsSampleUpload) {
          showToast("Uploading sample", "Sending the header sample to Meta first…");
          const formData = new FormData();
          formData.set("channelId", draft.channelId);
          formData.set("format", draft.header.format);
          formData.set("file", draft.header.mediaFile, draft.header.mediaFile.name || "sample");
          const uploaded = await state.api.uploadWhatsAppTemplateSampleMedia(formData);
          if (!uploaded?.headerHandle) {
            throw Object.assign(new Error("Meta did not return a sample media handle."), { status: 502 });
          }
          header = {
            format: draft.header.format,
            headerHandle: uploaded.headerHandle,
          };
          setCreateWhatsAppTemplateSubmitBusy(submit, true, editing ? "Saving…" : "Submitting…");
          showToast(editing ? "Saving template" : "Submitting template", "Sample uploaded. Sending the template to Meta…");
        } else {
          header = { format: draft.header.format };
        }
      }
      const payload = {
        channelId: draft.channelId,
        name: draft.name,
        language: draft.language,
        category: draft.category,
        parameterFormat: draft.parameterFormat,
        header,
        body: draft.body,
        footer: draft.footer || undefined,
        buttons: draft.buttons.map(({ urlMode, ...button }) => button),
      };
      const result = editing
        ? await state.api.updateWhatsAppTemplate({
          ...payload,
          templateId: state.whatsappTemplateEditor.templateId,
          // Avoid Meta category conflicts on approved templates unless the user changed it.
          includeCategory: String(draft.category || "").toUpperCase()
            !== String(state.whatsappTemplateEditor.category || "").toUpperCase(),
        })
        : await state.api.createWhatsAppTemplate(payload);
      const item = normalizeWhatsAppTemplate(result.item || {});
      state.whatsappTemplates = [item, ...state.whatsappTemplates.filter((template) =>
        !(template.templateId === item.templateId && template.channelId === item.channelId)
        && !(template.name === item.name && template.languageCode === item.languageCode && template.channelId === item.channelId))];
      state.whatsappTemplatesLoaded = true;
      closeCreateWhatsAppTemplateDialog();
      renderWhatsAppTemplateLibrary();
      showToast(
        editing ? "Template updated" : "Template submitted",
        editing
          ? `${item.name} was updated on Meta and may need review again.`
          : `${item.name} was sent to Meta and is waiting for review.`
      );
      loadWhatsAppTemplateLibrary({ refresh: true }).catch(() => {});
    } catch (error) {
      showToast(
        editing ? "Template was not updated" : "Template was not created",
        error.message || "Meta rejected the template request.",
        true
      );
    } finally {
      setCreateWhatsAppTemplateSubmitBusy(submit, false, idleLabel);
    }
  }

  async function deleteWhatsAppTemplateFromEditor() {
    const editor = state.whatsappTemplateEditor;
    if (editor?.mode !== "edit") return;
    const deleteButton = $("deleteWhatsAppTemplateButton");
    if (deleteButton?.classList.contains("is-busy")) return;
    const confirmed = await requestConfirmation({
      eyebrow: "Delete WhatsApp template",
      title: `Delete ${editor.name}?`,
      message: "This permanently deletes the template from Meta as well as Helixcer. You will not be able to send it anymore.",
      note: "Approved template names cannot be reused on Meta for 30 days after deletion.",
      confirmLabel: "Delete from Meta",
    });
    if (!confirmed) return;
    setDeleteWhatsAppTemplateBusy(deleteButton, true, "Deleting…");
    const submit = $("createWhatsAppTemplateSubmit");
    if (submit) submit.disabled = true;
    try {
      await state.api.deleteWhatsAppTemplate({
        channelId: editor.channelId,
        templateId: editor.templateId,
        name: editor.name,
        language: editor.language,
      });
      state.whatsappTemplates = state.whatsappTemplates.filter((template) =>
        !(template.templateId === editor.templateId && template.channelId === editor.channelId)
        && !(template.name === editor.name && template.languageCode === editor.language && template.channelId === editor.channelId));
      closeCreateWhatsAppTemplateDialog();
      renderWhatsAppTemplateLibrary();
      showToast("Template deleted", `${editor.name} was deleted from Meta.`);
      loadWhatsAppTemplateLibrary({ refresh: true }).catch(() => {});
    } catch (error) {
      showToast("Template was not deleted", error.message || "Meta rejected the delete request.", true);
    } finally {
      setDeleteWhatsAppTemplateBusy(deleteButton, false, "Delete");
      if (submit) {
        setCreateWhatsAppTemplateSubmitBusy(
          submit,
          false,
          state.whatsappTemplateEditor?.mode === "edit" ? "Save to Meta" : "Submit to Meta"
        );
      }
    }
  }

  function renderWhatsAppTemplateLibrary() {
    ["channel", "category", "status", "language"].forEach((type) => {
      const search = document.querySelector(`[data-template-filter-search="${type}"]`);
      renderTemplateFilterOptions(type, search?.value || "");
    });
    const notice = $("whatsappTemplateLibraryNotice");
    const notices = [];
    if (state.whatsappTemplateErrors.length) {
      const channelNames = state.whatsappTemplateErrors.map((item) => item.channelName || "a WhatsApp channel");
      notices.push(`${state.whatsappTemplateErrors.length} channel${state.whatsappTemplateErrors.length === 1 ? "" : "s"} could not be refreshed: ${channelNames.join(", ")}. Templates from the remaining channels are shown.`);
    }
    if (state.whatsappTemplateTruncatedChannels.length) {
      const channelNames = state.whatsappTemplateTruncatedChannels.map((item) => item.channelName || "a WhatsApp channel");
      const limit = Math.max(...state.whatsappTemplateTruncatedChannels.map((item) => Number(item.limit) || 1000));
      notices.push(`Meta returned more than ${limit.toLocaleString()} templates for ${channelNames.join(", ")}. The first ${limit.toLocaleString()} per channel are shown.`);
    }
    if (notices.length) {
      notice.textContent = notices.join(" ");
      notice.classList.add("is-warning");
      notice.hidden = false;
    } else {
      notice.hidden = true;
      notice.classList.remove("is-warning");
    }
    $("refreshWhatsAppTemplates").disabled = state.whatsappTemplatesLoading;
    renderWhatsAppTemplateResults();
  }

  async function loadWhatsAppTemplateLibrary({ refresh = false } = {}) {
    if (state.whatsappTemplatesLoading || (state.whatsappTemplatesLoaded && !refresh)) {
      renderWhatsAppTemplateLibrary();
      return;
    }
    state.whatsappTemplatesLoading = true;
    state.whatsappTemplatesError = "";
    state.whatsappTemplateErrors = [];
    state.whatsappTemplateTruncatedChannels = [];
    renderWhatsAppTemplateLibrary();
    try {
      const data = await state.api.getWhatsAppTemplates({ refresh });
      state.whatsappTemplates = asItems(data).map(normalizeWhatsAppTemplate);
      state.whatsappTemplateErrors = asItems(data?.errors);
      state.whatsappTemplateTruncatedChannels = asItems(data?.truncatedChannels);
      state.whatsappTemplateFilterOptions = data?.filterOptions && typeof data.filterOptions === "object" ? data.filterOptions : {};
      state.whatsappTemplatesLoaded = true;
      loadWhatsAppTemplateMappings({ force: refresh }).catch(() => {});
    } catch (error) {
      state.whatsappTemplatesError = error.message || "Unable to reach the template service.";
    } finally {
      state.whatsappTemplatesLoading = false;
      renderWhatsAppTemplateLibrary();
    }
  }

  function whatsappTemplateMappingLookupKey(channelId, templateName, templateLanguage) {
    return [
      String(channelId || "").trim(),
      String(templateName || "").trim().toLowerCase(),
      String(templateLanguage || "").trim(),
    ].join("::");
  }

  function templateLanguageCode(template) {
    return String(template?.language?.code || template?.language || "").trim();
  }

  function savedWhatsAppTemplateMappings(template, fallbackChannelId = "") {
    if (!template) return [];
    const channelId = template.channelId || fallbackChannelId || "";
    const language = templateLanguageCode(template);
    const exact = state.whatsappTemplateMappings.get(
      whatsappTemplateMappingLookupKey(channelId, template.name, language)
    );
    if (exact) return exact;
    if (!channelId) {
      for (const [key, mappings] of state.whatsappTemplateMappings.entries()) {
        const [, name, lang] = key.split("::");
        if (name === String(template.name || "").trim().toLowerCase() && lang === language) return mappings;
      }
    }
    return [];
  }

  function findSavedTemplateMapping(mappings, descriptor) {
    if (!descriptor || !Array.isArray(mappings) || !mappings.length) return null;
    const byId = mappings.find((item) => item.id === descriptor.id);
    if (byId) return byId;
    const placeholder = String(descriptor.placeholder || descriptor.parameterName || "").trim();
    if (!placeholder) return null;
    return mappings.find((item) => {
      const itemPlaceholder = String(item.placeholder || item.parameterName || "").trim();
      const sameComponent = !item.componentType || item.componentType === descriptor.componentType;
      return sameComponent && itemPlaceholder === placeholder;
    }) || null;
  }

  const TEMPLATE_MAPPING_SOURCE_OPTIONS = [
    { value: "", label: "Not mapped" },
    { value: "contact.displayName", label: "Contact name" },
    { value: "contact.company", label: "Company" },
    { value: "contact.tags", label: "Tags" },
    { value: "contact.profileId", label: "Messaging ID" },
    { value: "contact.email", label: "Email" },
    { value: "contact.phone", label: "Phone" },
    { value: "channel.name", label: "Channel name" },
    { value: "workspace.name", label: "Workspace name" },
    { value: "agent.displayName", label: "Agent name" },
    { value: "constant", label: "Constant value" },
  ];

  function inboxSourceFromMappingSource(source) {
    const map = {
      "contact.displayName": "displayName",
      "contact.company": "company",
      "contact.tags": "tags",
      "contact.profileId": "channelProfileId",
      "contact.email": "email",
      "contact.phone": "phone",
      "channel.name": "channelName",
      "workspace.name": "workspaceName",
      "agent.displayName": "agentName",
      constant: "manual",
    };
    return map[String(source || "").trim()] || "";
  }

  async function loadWhatsAppTemplateMappings({ force = false } = {}) {
    if (state.whatsappTemplateMappingsLoading || (state.whatsappTemplateMappingsLoaded && !force)) {
      return state.whatsappTemplateMappings;
    }
    state.whatsappTemplateMappingsLoading = true;
    try {
      const data = await state.api.getWhatsAppTemplateMappings();
      const next = new Map();
      for (const item of asItems(data)) {
        const key = whatsappTemplateMappingLookupKey(item.channelId, item.templateName, item.templateLanguage);
        next.set(key, Array.isArray(item.mappings) ? item.mappings : []);
      }
      state.whatsappTemplateMappings = next;
      state.whatsappTemplateMappingSources = asItems(data?.sources);
      state.whatsappTemplateMappingsLoaded = true;
    } catch (error) {
      console.warn("whatsapp template mappings load failed", error);
      if (!state.whatsappTemplateMappingsLoaded) state.whatsappTemplateMappings = new Map();
    } finally {
      state.whatsappTemplateMappingsLoading = false;
    }
    return state.whatsappTemplateMappings;
  }

  function mapTemplatesSelectableTemplates() {
    return state.whatsappTemplates
      .filter((template) => String(template.status || "").toUpperCase() !== "DELETED")
      .slice()
      .sort((left, right) => String(left.name || "").localeCompare(String(right.name || ""))
        || templateLanguageCode(left).localeCompare(templateLanguageCode(right)));
  }

  function selectedMapTemplate() {
    const key = state.mapTemplatesKey || $("mapTemplateSelect")?.value || "";
    return mapTemplatesSelectableTemplates().find((template) => {
      const templateKey = whatsappTemplateMappingLookupKey(template.channelId, template.name, templateLanguageCode(template));
      return templateKey === key;
    }) || null;
  }

  function mapTemplateOptionLabel(template) {
    return `${template.name} · ${templateLanguageCode(template) || "—"}${template.channelName ? ` · ${template.channelName}` : ""}`;
  }

  function filterMapTemplateOptions(query = "") {
    const menu = $("mapTemplateOptions");
    const search = $("mapTemplateSearch");
    if (!menu || !search) return;
    const searchText = String(query ?? search.value ?? "").trim();
    const selectedLabel = String(search.dataset.selectedLabel || "").trim();
    // Selected display label is not a search query. Reopening lists all templates.
    const needle = searchText && searchText !== selectedLabel ? searchText.toLocaleLowerCase() : "";
    const selected = state.mapTemplatesKey;
    menu.replaceChildren();
    const templates = mapTemplatesSelectableTemplates().filter((template) => {
      if (!needle) return true;
      const haystack = [
        template.name,
        templateLanguageCode(template),
        template.channelName,
        template.category,
        template.status,
        mapTemplateOptionLabel(template),
      ].join(" ").toLocaleLowerCase();
      return haystack.includes(needle);
    });
    if (!templates.length) {
      // Keep the menu open but empty — do not fall back to the full list.
      return;
    }
    templates.forEach((template) => {
      const key = whatsappTemplateMappingLookupKey(template.channelId, template.name, templateLanguageCode(template));
      const label = mapTemplateOptionLabel(template);
      const option = element("button", "searchable-combobox-option", label);
      option.type = "button";
      option.setAttribute("role", "option");
      option.dataset.value = key;
      option.dataset.label = label;
      option.setAttribute("aria-selected", String(key === selected));
      option.classList.toggle("is-active", key === selected);
      option.addEventListener("click", () => {
        state.mapTemplatesKey = key;
        $("mapTemplateSelect").value = key;
        search.value = label;
        search.dataset.selectedLabel = label;
        setSearchableComboboxOpen(search, menu, false);
        renderMapTemplateVariables();
      });
      menu.append(option);
    });
  }

  function openMapTemplateMenu({ toggle = false } = {}) {
    const menu = $("mapTemplateOptions");
    const search = $("mapTemplateSearch");
    if (!menu || !search) return;
    const alreadyOpen = !menu.hidden;
    if (toggle && alreadyOpen) {
      setSearchableComboboxOpen(search, menu, false);
      return;
    }
    filterMapTemplateOptions(search.value);
    setSearchableComboboxOpen(search, menu, true);
    search.focus();
  }

  function mapTemplateSourceLabel(source, constantValue = "") {
    const value = String(source || "").trim();
    if (!value) return "";
    if (value === "constant") {
      const constant = String(constantValue || "").trim();
      return constant || "Constant value";
    }
    const options = state.whatsappTemplateMappingSources.length
      ? state.whatsappTemplateMappingSources
      : TEMPLATE_MAPPING_SOURCE_OPTIONS;
    const match = options.find((option) => (option.value ?? option[0]) === value);
    return String(match?.label ?? match?.[1] ?? value).trim();
  }

  function mapTemplatePreviewToken(source, constantValue = "") {
    const label = mapTemplateSourceLabel(source, constantValue);
    if (!label) return "";
    if (source === "constant" && String(constantValue || "").trim()) {
      return { text: String(constantValue).trim(), mapped: true, braced: false };
    }
    return { text: `{{${label}}}`, mapped: true, braced: true };
  }

  function fillMapTemplatePreviewText(text, descriptors, tokenById) {
    const candidates = descriptors.filter((item) => item.kind === "text");
    let positionalIndex = 0;
    return String(text || "").replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (match, rawKey) => {
      const key = String(rawKey || "").trim();
      const named = candidates.find((item) => item.parameterName === key || item.placeholder === key);
      const descriptor = named || candidates[positionalIndex++];
      if (!descriptor) return match;
      const token = tokenById.get(descriptor.id);
      return token?.text || `{{${descriptor.placeholder || key}}}`;
    });
  }

  function appendMapPreviewTextNode(host, className, text, tokenByPlaceholder) {
    const node = element(className.includes("header") ? "strong" : className.includes("footer") ? "small" : "p", className);
    const source = String(text || "");
    if (!source) {
      host.append(node);
      return;
    }
    const parts = [];
    let lastIndex = 0;
    for (const match of source.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g)) {
      const full = match[0];
      const start = match.index || 0;
      if (start > lastIndex) parts.push({ text: source.slice(lastIndex, start), token: false });
      const inner = String(match[1] || "").trim();
      const mapped = Boolean(tokenByPlaceholder.get(inner));
      parts.push({ text: full, token: true, mapped });
      lastIndex = start + full.length;
    }
    if (lastIndex < source.length) parts.push({ text: source.slice(lastIndex), token: false });
    if (!parts.length) {
      node.textContent = source;
      host.append(node);
      return;
    }
    parts.forEach((part) => {
      if (!part.token) {
        node.append(document.createTextNode(part.text));
        return;
      }
      const mark = element("span", `map-preview-token${part.mapped ? "" : " is-unmapped"}`, part.text);
      node.append(mark);
    });
    host.append(node);
  }

  function collectMapTemplatePreviewTokens(template) {
    const descriptors = templateVariableDescriptors(template).filter((item) => item.kind === "text");
    const tokenById = new Map();
    const tokenByPlaceholder = new Map();
    [...($("mapTemplateVariableFields")?.querySelectorAll("[data-variable-id]") || [])].forEach((row) => {
      const id = row.dataset.variableId;
      const source = row.querySelector(".map-template-source")?.value || "";
      const value = row.querySelector(".map-template-value")?.value || "";
      const token = mapTemplatePreviewToken(source, value);
      if (!token) return;
      tokenById.set(id, token);
      const placeholder = String(row.dataset.placeholder || row.dataset.parameterName || "").trim();
      if (placeholder) tokenByPlaceholder.set(placeholder, token);
      if (token.braced) {
        const inner = token.text.replace(/^\{\{\s*|\s*\}\}$/g, "");
        if (inner) tokenByPlaceholder.set(inner, token);
      }
    });
    return { descriptors, tokenById, tokenByPlaceholder };
  }

  function renderMapTemplatePreview() {
    const preview = $("mapTemplatePreview");
    const hint = $("mapTemplatePreviewHint");
    if (!preview) return;
    preview.replaceChildren();
    const template = selectedMapTemplate();
    if (!template) {
      preview.append(element("p", "template-preview-body", "Choose a template to preview mapped variables."));
      if (hint) hint.textContent = "Mapped variables appear as {{Contact name}}, {{Workspace name}}, and so on.";
      return;
    }
    const { descriptors, tokenById, tokenByPlaceholder } = collectMapTemplatePreviewTokens(template);
    const header = templateLibraryComponent(template, "HEADER");
    if (header) {
      const format = String(header.format || "TEXT").toUpperCase();
      if (format === "TEXT" && header.text) {
        const filled = fillMapTemplatePreviewText(header.text, descriptors.filter((item) => item.componentType === "header"), tokenById);
        appendMapPreviewTextNode(preview, "template-preview-header", filled, tokenByPlaceholder);
      } else {
        const media = element("div", "template-preview-media");
        media.append(
          element("span", "", format === "VIDEO" ? "▶" : format === "DOCUMENT" ? "▤" : "▧"),
          element("small", "", `${capitalize(format.toLocaleLowerCase())} header`)
        );
        preview.append(media);
      }
    }
    const bodyText = String(templateLibraryComponent(template, "BODY")?.text || "No body text provided.");
    const filledBody = fillMapTemplatePreviewText(bodyText, descriptors.filter((item) => item.componentType === "body"), tokenById);
    appendMapPreviewTextNode(preview, "template-preview-body", filledBody, tokenByPlaceholder);
    const footerText = String(templateLibraryComponent(template, "FOOTER")?.text || "").trim();
    if (footerText) preview.append(element("small", "template-preview-footer", footerText));
    const buttons = templateLibraryButtons(template);
    if (buttons.length) {
      const buttonHost = element("div", "template-preview-buttons");
      buttons.forEach((button, buttonIndex) => {
        const label = String(button?.text || button?.type || "Action");
        const url = String(button?.url || "");
        if (url && templatePlaceholders(url).length) {
          const filledUrl = fillMapTemplatePreviewText(
            url,
            descriptors.filter((item) => item.componentType === "button" && item.buttonIndex === buttonIndex),
            tokenById
          );
          buttonHost.append(element("span", "", `${label} · ${filledUrl}`));
        } else {
          buttonHost.append(element("span", "", label));
        }
      });
      preview.append(buttonHost);
    }
    const mappedCount = [...tokenById.values()].length;
    if (hint) {
      hint.textContent = mappedCount
        ? `${mappedCount} mapped variable${mappedCount === 1 ? "" : "s"} shown as {{source}} in the preview.`
        : "Mapped variables appear as {{Contact name}}, {{Workspace name}}, and so on.";
    }
  }

  function renderMapTemplateVariables() {
    const host = $("mapTemplateVariableFields");
    const summary = $("mapTemplateSummary");
    if (!host) return;
    host.replaceChildren();
    const template = selectedMapTemplate();
    if (!template) {
      if (summary) summary.hidden = true;
      host.append(element("p", "template-no-variables", "Choose a template to map its variables."));
      renderMapTemplatePreview();
      return;
    }
    const languageCode = templateLanguageCode(template);
    if (summary) {
      summary.hidden = false;
      summary.textContent = [template.channelName, template.category, languageCode, template.status]
        .filter(Boolean)
        .join(" · ");
    }
    const descriptors = templateVariableDescriptors(template).filter((item) => item.kind === "text");
    const saved = savedWhatsAppTemplateMappings(template);
    if (!descriptors.length) {
      host.append(element("p", "template-no-variables", "This template has no text variables to map. Media headers are chosen when sending."));
      renderMapTemplatePreview();
      return;
    }
    descriptors.forEach((descriptor) => {
      const savedItem = findSavedTemplateMapping(saved, descriptor) || {};
      const source = String(savedItem.source || "").trim();
      const row = element("div", "map-template-variable-row");
      row.dataset.variableId = descriptor.id;
      row.dataset.placeholder = descriptor.placeholder || "";
      row.dataset.parameterName = descriptor.parameterName || "";
      row.dataset.componentType = descriptor.componentType || "";
      const sourceOptions = (state.whatsappTemplateMappingSources.length
        ? [{ value: "", label: "Not mapped" }, ...state.whatsappTemplateMappingSources]
        : TEMPLATE_MAPPING_SOURCE_OPTIONS);
      row.innerHTML = `
        <label class="field-label">${escapeHtml(descriptor.label)}
          <select class="text-field map-template-source">${sourceOptions.map((option) => {
            const value = option.value ?? option[0];
            const label = option.label ?? option[1];
            return `<option value="${escapeHtml(value)}" ${value === source ? "selected" : ""}>${escapeHtml(label)}</option>`;
          }).join("")}</select>
        </label>
        <label class="field-label">Constant value
          <input class="text-field map-template-value" type="text" maxlength="1000" value="${escapeHtml(source === "constant" ? (savedItem.value || "") : "")}" placeholder="Used when source is Constant value" ${source === "constant" ? "" : "readonly"}>
        </label>`;
      host.append(row);
      const sourceSelect = row.querySelector(".map-template-source");
      const valueInput = row.querySelector(".map-template-value");
      const syncValueState = () => {
        const isConstant = sourceSelect.value === "constant";
        valueInput.readOnly = !isConstant;
        valueInput.classList.toggle("is-readonly", !isConstant);
        if (!isConstant) valueInput.value = "";
        valueInput.placeholder = isConstant ? "Enter a fixed value" : "Used when source is Constant value";
        renderMapTemplatePreview();
      };
      syncValueState();
      sourceSelect.addEventListener("change", syncValueState);
      valueInput.addEventListener("input", () => {
        if (valueInput.readOnly) return;
        if (valueInput.value.trim() && sourceSelect.value !== "constant") sourceSelect.value = "constant";
        syncValueState();
      });
    });
    renderMapTemplatePreview();
  }

  function collectMapTemplateMappingsFromDom() {
    return [...($("mapTemplateVariableFields")?.querySelectorAll("[data-variable-id]") || [])].map((row) => {
      const source = row.querySelector(".map-template-source")?.value || "";
      const value = source === "constant" ? (row.querySelector(".map-template-value")?.value?.trim() || "") : "";
      return {
        id: row.dataset.variableId,
        placeholder: row.dataset.placeholder || "",
        parameterName: row.dataset.parameterName || "",
        componentType: row.dataset.componentType || "",
        source,
        value,
      };
    }).filter((item) => item.source);
  }

  function setMapTemplatesSubmitBusy(busy, label = "Save mapping") {
    const submit = $("mapWhatsAppTemplatesSubmit");
    if (!submit) return;
    submit.classList.toggle("is-busy", busy);
    submit.disabled = busy;
    const labelNode = submit.querySelector("[data-map-templates-submit-label]");
    if (labelNode) labelNode.textContent = label;
  }

  async function openMapWhatsAppTemplatesDialog() {
    const dialog = $("mapWhatsAppTemplatesDialog");
    if (!dialog) return;
    if (!state.whatsappTemplatesLoaded) await loadWhatsAppTemplateLibrary();
    await loadWhatsAppTemplateMappings();
    state.mapTemplatesKey = "";
    if ($("mapTemplateSelect")) $("mapTemplateSelect").value = "";
    if ($("mapTemplateSearch")) {
      $("mapTemplateSearch").value = "";
      delete $("mapTemplateSearch").dataset.selectedLabel;
    }
    filterMapTemplateOptions("");
    renderMapTemplateVariables();
    renderMapTemplatePreview();
    setMapTemplatesSubmitBusy(false);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    // Focus without opening the menu here: the same click that opened the dialog
    // would immediately close it via the document click listener.
    $("mapTemplateSearch")?.focus({ preventScroll: true });
    setSearchableComboboxOpen($("mapTemplateSearch"), $("mapTemplateOptions"), false);
  }

  function closeMapWhatsAppTemplatesDialog() {
    const dialog = $("mapWhatsAppTemplatesDialog");
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    setMapTemplatesSubmitBusy(false);
  }

  async function submitMapWhatsAppTemplates(event) {
    event?.preventDefault?.();
    const template = selectedMapTemplate();
    if (!template) {
      showToast("Choose a template", "Select a template before saving a mapping.", true);
      return;
    }
    const mappings = collectMapTemplateMappingsFromDom();
    setMapTemplatesSubmitBusy(true, "Saving…");
    try {
      const result = await state.api.saveWhatsAppTemplateMappings({
        channelId: template.channelId,
        templateName: template.name,
        templateLanguage: templateLanguageCode(template),
        mappings,
      });
      const item = result?.item || {};
      const key = whatsappTemplateMappingLookupKey(
        item.channelId || template.channelId,
        item.templateName || template.name,
        item.templateLanguage || templateLanguageCode(template)
      );
      state.whatsappTemplateMappings.set(key, Array.isArray(item.mappings) ? item.mappings : mappings);
      if (Array.isArray(result?.sources) && result.sources.length) {
        state.whatsappTemplateMappingSources = result.sources;
      }
      state.whatsappTemplateMappingsLoaded = true;
      showToast("Mapping saved", `${template.name} defaults will auto-fill in inbox and campaigns.`);
      closeMapWhatsAppTemplatesDialog();
    } catch (error) {
      showToast("Mapping was not saved", error.message || "Try again.", true);
      setMapTemplatesSubmitBusy(false);
    }
  }

  function clearWhatsAppTemplateFilters() {
    Object.values(state.whatsappTemplateFilters).forEach((selected) => selected.clear());
    state.whatsappTemplateSearch = "";
    $("whatsappTemplateSearch").value = "";
    document.querySelectorAll("[data-template-filter-search]").forEach((input) => { input.value = ""; });
    renderWhatsAppTemplateLibrary();
  }

  function channelHealthView(channel) {
    const states = {
      setup_required: { label: "Setup required", className: "is-warning", summary: "Add the required provider IDs and credentials." },
      configured: { label: "Ready to verify", className: "is-warning", summary: "Credentials are encrypted and ready for verification." },
      receiving: { label: "Receiving", className: "", summary: "Signed webhook messages are reaching the Inbox. Verify provider access when you are ready to send replies." },
      webhook_required: { label: "Webhook required", className: "is-warning", summary: "The provider identity is verified. Complete the webhook setup." },
      connected: { label: "Live", className: "", summary: "This connection is ready for live messaging." },
      error: { label: "Connection error", className: "is-error", summary: "Review the credentials and verify the connection again." },
      disconnected: { label: "Disabled", className: "is-disconnected", summary: "The history is preserved, but messaging is paused." },
    };
    if (!channel.enabled) return states.disconnected;
    if (channel.connectorType === "google_reviews") {
      if (channel.health === "setup_required") {
        return { label: "Connect Google", className: "is-warning", summary: "Connect with Google and choose a Business Profile location. No API keys are required." };
      }
      if (channel.health === "connected") {
        return { label: "Live", className: "", summary: "Google Business reviews are connected through Google sign-in." };
      }
    }
    return states[channel.health] || states.setup_required;
  }

  function readinessItem(label, complete) {
    const item = element("span", `readiness-item${complete ? " is-ready" : ""}`);
    item.append(element("i", "", complete ? "✓" : ""), document.createTextNode(label));
    return item;
  }

  function normalizeAllowedChannelIds(raw) {
    if (Array.isArray(raw)) return [...new Set(raw.map((item) => String(item || "").trim()).filter(Boolean))];
    if (typeof raw === "string" && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return normalizeAllowedChannelIds(parsed);
      } catch {
        return raw.split(",").map((item) => item.trim()).filter(Boolean);
      }
    }
    return [];
  }

  function normalizeMember(raw) {
    const role = String(raw.role || "agent").trim() || "agent";
    return {
      ...raw,
      membershipId: String(raw.membershipId || raw.id || ""),
      userId: String(raw.userId || raw.user?.userId || ""),
      email: String(raw.email || raw.user?.email || ""),
      displayName: raw.displayName || raw.user?.displayName || raw.email?.split("@")[0] || "Team member",
      avatarUrl: raw.avatarUrl || raw.user?.avatarUrl || "",
      role,
      status: raw.status || "active",
      createdAt: raw.createdAt || new Date().toISOString(),
      allowedChannelIds: normalizeAllowedChannelIds(raw.allowedChannelIds ?? raw.allowed_channel_ids),
    };
  }

  function normalizeInvitation(raw) {
    return {
      ...raw,
      invitationId: String(raw.invitationId || raw.id || ""),
      email: String(raw.email || ""),
      role: String(raw.role || "agent").trim() || "agent",
      status: raw.status || "pending",
      createdAt: raw.createdAt || new Date().toISOString(),
      expiresAt: raw.expiresAt || "",
      allowedChannelIds: normalizeAllowedChannelIds(raw.allowedChannelIds ?? raw.allowed_channel_ids),
    };
  }

  function normalizeApiKey(raw) {
    const parseList = (value) => {
      if (Array.isArray(value)) return value.map(String);
      if (typeof value !== "string" || !value) return [];
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        return value.split(",").map((item) => item.trim()).filter(Boolean);
      }
    };
    return {
      ...raw,
      apiKeyId: String(raw.apiKeyId || raw.id || ""),
      name: String(raw.name || "API key"),
      keyPrefix: String(raw.keyPrefix || raw.prefix || "hxc_live_…"),
      scopes: parseList(raw.scopes || raw.scopesJson),
      status: raw.status || (raw.revokedAt ? "revoked" : "active"),
      createdAt: raw.createdAt || new Date().toISOString(),
      lastUsedAt: raw.lastUsedAt || "",
      expiresAt: raw.expiresAt || "",
      revokedAt: raw.revokedAt || "",
    };
  }

  async function loadApiKeys() {
    if (!hasPermission("developer.manage")) {
      state.apiKeys = [];
      renderApiKeys();
      return;
    }
    try {
      const data = await state.api.getApiKeys();
      state.apiKeys = asItems(data.apiKeys || data).map(normalizeApiKey);
      renderApiKeys();
    } catch (error) {
      state.apiKeys = [];
      renderApiKeys();
      if (error.status !== 403) showToast("API keys could not be loaded", error.message, true);
    }
  }

  function renderApiKeys() {
    const body = $("apiKeyTableBody");
    body.replaceChildren();
    if (!state.apiKeys.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 4;
      cell.className = "empty-list";
      cell.textContent = "No API keys have been created.";
      row.append(cell);
      body.append(row);
      return;
    }
    state.apiKeys.forEach((apiKey) => {
      const row = document.createElement("tr");
      const identityCell = document.createElement("td");
      const identity = element("div", "api-key-identity");
      identity.append(element("strong", "", apiKey.name), element("code", "", apiKey.keyPrefix));
      identityCell.append(identity);

      const lastUsedCell = tableCell(apiKey.lastUsedAt ? relativeTime(apiKey.lastUsedAt) : "Never");
      const statusCell = document.createElement("td");
      const expired = apiKey.expiresAt && new Date(apiKey.expiresAt).getTime() <= Date.now();
      const status = apiKey.status === "revoked" ? "Revoked" : expired ? "Expired" : "Active";
      statusCell.append(element("span", `status-chip${status === "Active" ? "" : " is-inactive"}`, status));

      const actionCell = document.createElement("td");
      const remove = element("button", "member-action is-danger", "Delete");
      remove.type = "button";
      remove.dataset.action = "delete-api-key";
      remove.dataset.deleteApiKey = apiKey.apiKeyId;
      actionCell.append(remove);
      row.append(identityCell, lastUsedCell, statusCell, actionCell);
      body.append(row);
    });
  }

  function openApiKeyDialog() {
    const form = $("apiKeyForm");
    form.reset();
    $("apiKeyOutput").value = "";
    $("apiKeyFields").hidden = false;
    $("apiKeyResult").hidden = true;
    $("apiKeySubmit").hidden = false;
    $("apiKeyDialog").showModal();
  }

  function closeApiKeyDialog() {
    $("apiKeyOutput").value = "";
    $("apiKeyDialog").close();
  }

  async function createDeveloperApiKey(form) {
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    if (!name || !form.elements.name.checkValidity()) {
      form.elements.name.reportValidity();
      return;
    }
    const expiryDate = String(data.get("expiresAt") || "");
    const payload = {
      name,
      ...(expiryDate ? { expiresAt: new Date(`${expiryDate}T23:59:59.999Z`).toISOString() } : {}),
    };
    $("apiKeySubmit").disabled = true;
    try {
      const result = await state.api.createApiKey(payload);
      const secret = String(result.apiKey || result.key || result.secret || result.token || "");
      if (!secret) throw new Error("The key was created, but its one-time secret was not returned.");
      $("apiKeyOutput").value = secret;
      $("apiKeyFields").hidden = true;
      $("apiKeyResult").hidden = false;
      $("apiKeySubmit").hidden = true;
      await loadApiKeys();
      showToast("API key created", "Copy the secret now; it will not be shown again.");
    } catch (error) {
      showToast("API key could not be created", error.message, true);
    } finally {
      $("apiKeySubmit").disabled = false;
    }
  }

  async function deleteDeveloperApiKey(apiKeyId, button) {
    const apiKey = state.apiKeys.find((item) => item.apiKeyId === apiKeyId);
    if (!hasPermission("developer.manage") || !apiKey) return;
    const confirmed = await requestConfirmation({
      title: `Delete ${apiKey.name}?`,
      message: "This permanently deletes this API key from Helixcer. Any app using it will lose access immediately.",
      note: "This action cannot be undone. Create a new key if the integration needs access again.",
      confirmLabel: "Delete API key",
    });
    if (!confirmed) return;
    if (button) button.disabled = true;
    try {
      await state.api.deleteApiKey(apiKeyId);
      state.apiKeys = state.apiKeys.filter((item) => item.apiKeyId !== apiKeyId);
      renderApiKeys();
      showToast("API key deleted", apiKey.name);
    } catch (error) {
      if (button) button.disabled = false;
      showToast("API key was not deleted", error.message, true);
    }
  }

  async function copyDeveloperApiValue(value, title) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      showToast(title, "Copied to the clipboard.");
    } catch {
      showToast("Copy was blocked", "Select the value and copy it manually.", true);
    }
  }

  async function loadTeam() {
    if (!hasPermission("team.manage")) {
      state.team = { members: [], invitations: [] };
      renderTeam();
      return;
    }
    try {
      const data = await state.api.getTeam();
      state.team.members = asItems(data.members).map(normalizeMember);
      state.team.invitations = asItems(data.invitations).map(normalizeInvitation);
      renderTeam();
      populateAssigneeSelect();
    } catch (error) {
      if (error.status !== 403) showToast("Team could not be loaded", error.message, true);
    }
  }

  function roleOptionLabel(roleKey) {
    const role = state.roles.items.find((item) => item.roleKey === roleKey);
    return role?.name || capitalize(roleKey);
  }

  function isElevatedRoleKey(roleKey) {
    if (roleKey === "owner" || roleKey === "admin") return true;
    const role = state.roles.items.find((item) => item.roleKey === roleKey);
    const permissions = role?.permissions || defaultRolePermissions(roleKey);
    return Boolean(permissions.team?.manage || permissions.roles?.manage
      || permissions.channels?.manage || permissions.developer?.manage || permissions.workspace?.edit);
  }

  function roleUsesChannelPicker(roleKey) {
    if (roleKey === "owner" || roleKey === "admin") return false;
    const role = state.roles.items.find((item) => item.roleKey === roleKey);
    if (role?.permissions?.channels?.manage) return false;
    return true;
  }

  function assignableRoleKeys({ includeOwner = false } = {}) {
    const keys = state.roles.items
      .map((role) => role.roleKey)
      .filter((key) => includeOwner || key !== "owner");
    if (!keys.length) return includeOwner ? ["owner", "admin", "agent"] : ["admin", "agent"];
    return keys;
  }

  function renderTeam() {
    const body = $("teamTableBody");
    body.replaceChildren();
    $("teamCount").textContent = `${state.team.members.length} member${state.team.members.length === 1 ? "" : "s"}`;
    if (!state.team.members.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 5;
      cell.className = "empty-list";
      cell.textContent = "No team members are available.";
      row.append(cell);
      body.append(row);
    }

    state.team.members.forEach((member, index) => {
      const row = document.createElement("tr");
      const memberCell = document.createElement("td");
      const identity = element("div", "member-cell");
      const avatar = element("span", "avatar", initials(member.displayName));
      const palette = avatarPalettes[index % avatarPalettes.length];
      avatar.style.background = palette[0];
      avatar.style.color = palette[1];
      const copy = document.createElement("div");
      copy.append(element("strong", "", member.displayName), element("span", "", member.email));
      if (roleUsesChannelPicker(member.role)) {
        copy.append(element("span", "subtle", agentChannelAccessLabel(member.allowedChannelIds)));
      }
      identity.append(avatar, copy);
      memberCell.append(identity);
      row.append(memberCell);

      const roleCell = document.createElement("td");
      const roleSelect = element("select", "compact-select role-select");
      roleSelect.dataset.memberRole = member.membershipId;
      const roleKeys = new Set(["owner", ...assignableRoleKeys({ includeOwner: true }), member.role]);
      [...roleKeys].forEach((role) => {
        const option = document.createElement("option");
        option.value = role;
        option.textContent = roleOptionLabel(role);
        option.disabled = role === "owner" && !isOwner();
        roleSelect.append(option);
      });
      roleSelect.value = member.role;
      const isCurrentOwner = member.membershipId === state.currentUser?.membershipId && member.role === "owner";
      roleSelect.disabled = !isOwner() && (member.role === "owner" || isElevatedRoleKey(member.role)) || isCurrentOwner;
      roleCell.append(roleSelect);
      row.append(roleCell);

      const statusCell = document.createElement("td");
      statusCell.append(element("span", `status-chip${member.status !== "active" ? " is-inactive" : ""}`, member.status === "active" ? "Enabled" : "Disabled"));
      row.append(statusCell, tableCell(formatCalendarDate(member.createdAt)));

      const actionCell = document.createElement("td");
      const actionWrap = element("div", "member-actions");
      const toggle = element("button", `member-action${member.status === "active" ? " is-danger" : ""}`, member.status === "active" ? "Disable" : "Enable");
      toggle.type = "button";
      toggle.dataset.toggleMember = member.membershipId;
      toggle.disabled = member.role === "owner";
      const remove = element("button", "member-action is-danger", "Delete");
      remove.type = "button";
      remove.dataset.deleteMember = member.membershipId;
      const deletingSelf = member.membershipId === state.currentUser?.membershipId;
      const outsideAdminScope = !isOwner() && isElevatedRoleKey(member.role);
      remove.disabled = deletingSelf || outsideAdminScope;
      if (deletingSelf) remove.title = "You cannot delete your own workspace membership.";
      else if (outsideAdminScope) remove.title = "Only an owner can delete an elevated role.";
      actionWrap.append(toggle, remove);
      actionCell.append(actionWrap);
      row.append(actionCell);
      body.append(row);
    });

    const invitations = state.team.invitations.filter((item) => item.status === "pending");
    $("invitationSurface").hidden = invitations.length === 0;
    $("invitationCount").textContent = `${invitations.length} pending`;
    const invitationHost = $("invitationList");
    invitationHost.replaceChildren();
    invitations.forEach((invitation) => {
      const item = element("div", "invitation-item");
      const copy = document.createElement("div");
      const channelSummary = roleUsesChannelPicker(invitation.role)
        ? agentChannelAccessLabel(invitation.allowedChannelIds)
        : "All channels";
      copy.append(
        element("strong", "", invitation.email),
        element("span", "", `${roleOptionLabel(invitation.role)} · waiting for sign-in · ${channelSummary}`)
      );
      const time = document.createElement("time");
      time.dateTime = invitation.expiresAt;
      time.textContent = invitation.expiresAt ? `Expires ${relativeTime(invitation.expiresAt)}` : "Pending";
      const cancel = element("button", "member-action is-danger", "Cancel");
      cancel.type = "button";
      cancel.dataset.cancelInvitation = invitation.invitationId;
      item.append(copy, time, cancel);
      invitationHost.append(item);
    });
  }

  async function loadRoles() {
    if (!hasPermission("roles.manage")) {
      state.roles = { ...state.roles, items: [], catalog: ROLE_PERMISSION_CATALOG, draft: null, dirty: false };
      renderRolesPage();
      return;
    }
    state.roles.loading = true;
    try {
      const data = await state.api.getRoles();
      state.roles.items = asItems(data.items).map((role) => ({
        ...role,
        permissions: normalizeRolePermissions(role.permissions, role.roleKey),
      }));
      state.roles.catalog = asItems(data.catalog).length ? data.catalog : ROLE_PERMISSION_CATALOG;
      if (!state.roles.selectedKey || !state.roles.items.some((role) => role.roleKey === state.roles.selectedKey)) {
        state.roles.selectedKey = state.roles.items[0]?.roleKey || "";
      }
      selectRoleDraft(state.roles.selectedKey, { force: true });
      renderRolesPage();
      if (state.route === "team") renderTeam();
    } catch (error) {
      if (error.status !== 403) showToast("Roles could not be loaded", error.message, true);
    } finally {
      state.roles.loading = false;
    }
  }

  function selectRoleDraft(roleKey, { force = false } = {}) {
    const role = state.roles.items.find((item) => item.roleKey === roleKey);
    if (!role) {
      state.roles.selectedKey = "";
      state.roles.draft = null;
      state.roles.dirty = false;
      return;
    }
    if (!force && state.roles.dirty && state.roles.selectedKey && state.roles.selectedKey !== roleKey) {
      // Keep unsaved edits until the operator saves or switches intentionally.
    }
    state.roles.selectedKey = role.roleKey;
    state.roles.draft = {
      roleKey: role.roleKey,
      name: role.name,
      description: role.description || "",
      isLocked: Boolean(role.isLocked || role.roleKey === "owner"),
      isSystem: Boolean(role.isSystem),
      permissions: normalizeRolePermissions(role.permissions, role.roleKey),
    };
    state.roles.dirty = false;
  }

  function renderRolesPage() {
    const list = $("rolesList");
    const matrix = $("rolesPermissionMatrix");
    const emptyHint = $("rolesEmptyHint");
    if (!list || !matrix) return;
    const route = $("rolesRoute");
    const preservedScrollTop = route?.scrollTop || 0;
    $("rolesCount").textContent = `${state.roles.items.length} role${state.roles.items.length === 1 ? "" : "s"}`;
    list.replaceChildren();
    const query = String($("roleListSearch")?.value || "").trim().toLocaleLowerCase();
    const systemCount = state.roles.items.filter((role) => role.isSystem).length;
    if ($("rolesTotalStat")) $("rolesTotalStat").textContent = state.roles.items.length;
    if ($("rolesSystemStat")) $("rolesSystemStat").textContent = systemCount;
    if ($("rolesCustomStat")) $("rolesCustomStat").textContent = state.roles.items.length - systemCount;
    state.roles.items.filter((role) => [role.name,role.description,role.isSystem ? "system" : "custom"].join(" ").toLocaleLowerCase().includes(query)).forEach((role) => {
      const button = element("button", "role-list-item" + (role.roleKey === state.roles.selectedKey ? " is-active" : ""));
      button.type = "button"; button.dataset.selectRole = role.roleKey;
      button.setAttribute("aria-pressed", String(role.roleKey === state.roles.selectedKey));
      const icon = element("span", "role-list-icon", String(role.name || "R").slice(0,2).toUpperCase()); icon.setAttribute("aria-hidden", "true");
      const copy = element("span", "role-list-copy");
      copy.append(element("strong", "", role.name));
      const meta = element("em", "role-list-meta");
      meta.append(element("span", "role-kind-badge" + (role.isSystem ? " is-system" : ""), role.isLocked ? "Locked" : role.isSystem ? "System" : "Custom"));
      meta.append(element("span", "role-member-count", (role.memberCount || 0) + " member" + (Number(role.memberCount || 0) === 1 ? "" : "s")));
      copy.append(meta); button.append(icon,copy);
      const item = element("div", "role-list-entry"); item.setAttribute("role", "listitem"); item.append(button); list.append(item);
    });
    if (!list.childElementCount) list.append(element("p", "roles-search-empty", state.roles.items.length ? "No roles match your search." : "No roles available."));

    const draft = state.roles.draft;
    const locked = Boolean(draft?.isLocked);
    const badge = $("roleEditorBadge");
    if (badge) {badge.hidden = !draft; badge.textContent = locked ? "Locked" : draft?.isSystem ? "System role" : "Custom role";}
    updateRoleSaveState();
    $("roleEditorTitle").textContent = draft ? draft.name : "Select a role";
    $("roleEditorMeta").textContent = draft
      ? (locked ? "Owner access is always full and cannot be reduced." : "Adjust what this role can view, edit, and manage.")
      : "Choose a role to review or change its permissions.";
    $("roleNameInput").value = draft?.name || "";
    $("roleDescriptionInput").value = draft?.description || "";
    $("roleNameInput").disabled = !draft || locked;
    $("roleDescriptionInput").disabled = !draft || locked;
    $("roleLockedNote").hidden = !locked;
    $("deleteRoleButton").hidden = !draft || draft.isSystem || locked;
    $("saveRoleButton").disabled = !draft || locked || !state.roles.dirty || state.roles.saving;
    emptyHint.hidden = Boolean(draft);
    matrix.replaceChildren();
    if (!draft) return;

    const catalog = state.roles.catalog.length ? state.roles.catalog : ROLE_PERMISSION_CATALOG;
    catalog.forEach((group) => {
      const section = element("section", "role-permission-group");
      const header = document.createElement("header");
      const title = element("div", "role-permission-group-title");
      const icon = element("span", "role-section-icon", ({chats:"◌",contacts:"◎",campaigns:"↗",channels:"⊞",integrations:"⧉",developer:"⌘",team:"♧",roles:"◇",workspace:"▣",automation:"⟳",settings:"⚙",support:"☎"}[group.key] || "◇")); icon.setAttribute("aria-hidden", "true");
      title.append(icon, element("strong", "", group.label));
      header.append(title, element("span", "role-settings-count", group.fields.length + " setting" + (group.fields.length === 1 ? "" : "s")));
      const rows = element("div", "role-permission-rows");
      group.fields.forEach((field) => {
        const row = element("div", "role-permission-row");
        row.dataset.permissionSearch = (group.label + " " + field.label).toLocaleLowerCase();
        const label = document.createElement("label");
        label.append(element("strong", "", field.label));
        const controlWrap = element("div", "role-permission-control");
        const current = draft.permissions?.[group.key]?.[field.key];
        if (field.type === "scope") {
          const select = element("select", "compact-select");
          select.setAttribute("aria-label", group.label + ": " + field.label);
          select.dataset.permissionGroup = group.key;
          select.dataset.permissionField = field.key;
          select.disabled = locked;
          asItems(field.options).forEach((option) => {
            const node = document.createElement("option");
            node.value = option.value;
            node.textContent = option.label;
            select.append(node);
          });
          select.value = current;
          controlWrap.append(select);
        } else {
          const toggle = document.createElement("label");
          toggle.className = "switch-control";
          const input = document.createElement("input");
          input.type = "checkbox";
          input.checked = Boolean(current);
          input.disabled = locked;
          input.setAttribute("aria-label", group.label + ": " + field.label);
          input.dataset.permissionGroup = group.key;
          input.dataset.permissionField = field.key;
          toggle.append(input, document.createElement("span"), Object.assign(document.createElement("em"), { textContent: "Allow" }));
          controlWrap.append(toggle);
        }
        row.append(label, controlWrap);
        rows.append(row);
      });
      section.append(header, rows);
      matrix.append(section);
    });
    applyRolePermissionSearch();
    if (route) route.scrollTop = preservedScrollTop;
  }

  function updateRoleSaveState() {
    const status = $("rolesSaveState");
    if (!status) return;
    status.textContent = state.roles.saving ? "Saving…" : state.roles.dirty ? "Unsaved changes" : "";
    status.classList.toggle("is-dirty", state.roles.dirty);
  }

  function applyRolePermissionSearch() {
    const query = String($("rolePermissionSearch")?.value || "").trim().toLocaleLowerCase();
    let visible = 0;
    document.querySelectorAll("#rolesPermissionMatrix .role-permission-group").forEach((group) => {
      let count = 0;
      group.querySelectorAll(".role-permission-row").forEach((row) => {
        row.hidden = !String(row.dataset.permissionSearch || "").includes(query);
        if (!row.hidden) count++;
      });
      group.hidden = count === 0; visible += count;
    });
    if ($("rolePermissionEmpty")) $("rolePermissionEmpty").hidden = !state.roles.draft || visible > 0;
  }

  function markRoleDraftDirty() {
    state.roles.dirty = true;
    updateRoleSaveState();
    $("saveRoleButton").disabled = Boolean(state.roles.draft?.isLocked) || state.roles.saving;
  }

  function syncRolePermissionControls(permissions) {
    document.querySelectorAll("#rolesPermissionMatrix [data-permission-group][data-permission-field]").forEach((control) => {
      const group = control.dataset.permissionGroup;
      const field = control.dataset.permissionField;
      const value = permissions?.[group]?.[field];
      if (control.type === "checkbox") {
        control.checked = Boolean(value);
        return;
      }
      if (String(control.value) !== String(value ?? "")) control.value = value ?? "";
    });
  }

  function updateRoleDraftFromControls(target) {
    if (!state.roles.draft || !target?.dataset?.permissionGroup) return;
    const group = target.dataset.permissionGroup;
    const field = target.dataset.permissionField;
    if (!state.roles.draft.permissions[group]) state.roles.draft.permissions[group] = {};
    if (target.type === "checkbox") state.roles.draft.permissions[group][field] = target.checked;
    else state.roles.draft.permissions[group][field] = target.value;
    state.roles.draft.permissions = normalizeRolePermissions(state.roles.draft.permissions, state.roles.draft.roleKey);
    markRoleDraftDirty();
    // Update cascaded fields in place. Rebuilding the whole roles page on every
    // toggle collapses scroll height mid-edit and leaves the layout clipped.
    syncRolePermissionControls(state.roles.draft.permissions);
  }

  async function saveSelectedRole() {
    const draft = state.roles.draft;
    if (!draft || draft.isLocked || state.roles.saving) return;
    state.roles.saving = true;
    updateRoleSaveState();
    $("saveRoleButton").disabled = true;
    try {
      const result = await state.api.updateRole(draft.roleKey, {
        name: $("roleNameInput").value.trim(),
        description: $("roleDescriptionInput").value.trim(),
        permissions: draft.permissions,
      });
      const item = {
        ...result.item,
        permissions: normalizeRolePermissions(result.item.permissions, result.item.roleKey),
      };
      state.roles.items = state.roles.items.map((role) => role.roleKey === item.roleKey ? item : role);
      selectRoleDraft(item.roleKey, { force: true });
      renderRolesPage();
      const signedOutCount = Number(result.signedOutCount || 0);
      showToast(
        "Role saved",
        signedOutCount > 0
          ? `${item.name} updated. ${signedOutCount} member${signedOutCount === 1 ? "" : "s"} with this role were signed out.`
          : `${item.name} permissions are up to date.`
      );
    } catch (error) {
      showToast("Role was not saved", error.message, true);
    } finally {
      state.roles.saving = false;
      updateRoleSaveState();
      $("saveRoleButton").disabled = !state.roles.dirty || Boolean(state.roles.draft?.isLocked);
    }
  }

  async function createRoleFromForm(form) {
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") || "").trim(),
      description: String(data.get("description") || "").trim(),
      permissions: defaultRolePermissions("agent"),
    };
    if (!payload.name) return;
    try {
      const result = await state.api.createRole(payload);
      const item = {
        ...result.item,
        permissions: normalizeRolePermissions(result.item.permissions, result.item.roleKey),
      };
      state.roles.items.push(item);
      state.roles.items.sort((left, right) => (left.sortOrder || 100) - (right.sortOrder || 100) || left.name.localeCompare(right.name));
      selectRoleDraft(item.roleKey, { force: true });
      renderRolesPage();
      $("createRoleDialog").close();
      form.reset();
      showToast("Role created", item.name);
    } catch (error) {
      showToast("Role was not created", error.message, true);
    }
  }

  async function deleteSelectedRole() {
    const draft = state.roles.draft;
    if (!draft || draft.isSystem || draft.isLocked) return;
    const confirmed = await requestConfirmation({
      title: `Delete ${draft.name}?`,
      message: "This removes the custom role. Members must be reassigned first.",
      note: "System roles like Owner, Admin, and Agent cannot be deleted.",
      confirmLabel: "Delete role",
    });
    if (!confirmed) return;
    try {
      await state.api.deleteRole(draft.roleKey);
      state.roles.items = state.roles.items.filter((role) => role.roleKey !== draft.roleKey);
      selectRoleDraft(state.roles.items[0]?.roleKey || "", { force: true });
      renderRolesPage();
      showToast("Role deleted", draft.name);
    } catch (error) {
      showToast("Role was not deleted", error.message, true);
    }
  }

  function populateInviteRoleOptions() {
    const select = $("inviteRole");
    if (!select) return;
    const previous = select.value || "agent";
    const options = assignableRoleKeys().filter((key) => isOwner() || !isElevatedRoleKey(key));
    select.replaceChildren();
    (options.length ? options : ["agent"]).forEach((roleKey) => {
      const option = document.createElement("option");
      option.value = roleKey;
      option.textContent = roleOptionLabel(roleKey);
      select.append(option);
    });
    select.value = options.includes(previous) ? previous : (options.includes("agent") ? "agent" : options[0]);
  }

  function openInviteDialog() {
    const form = $("inviteForm");
    form.reset();
    $("inviteFields").hidden = false;
    $("inviteResult").hidden = true;
    $("inviteSubmit").hidden = false;
    applyPermissions();
    populateInviteRoleOptions();
    renderInviteChannelOptions(state.channels.map((channel) => channel.channelId));
    updateInviteRoleHelp();
    $("inviteDialog").showModal();
  }

  function agentChannelAccessLabel(channelIds) {
    const ids = normalizeAllowedChannelIds(channelIds);
    if (!ids.length) return "All channels";
    if (ids.length === 1) {
      const channel = state.channels.find((item) => item.channelId === ids[0]);
      return channel?.name || "1 channel";
    }
    return `${ids.length} channels`;
  }

  function renderInviteChannelOptions(selectedIds = null) {
    const host = $("inviteChannelOptions");
    const empty = $("inviteChannelEmpty");
    const selectAll = $("inviteSelectAllChannels");
    if (!host || !empty || !selectAll) return;
    const selected = selectedIds === null
      ? new Set(selectedInviteChannelIds())
      : new Set(normalizeAllowedChannelIds(selectedIds));
    host.replaceChildren();
    const channels = asItems(state.channels).slice().sort((left, right) =>
      String(left.name || "").localeCompare(String(right.name || ""), undefined, { sensitivity: "base" }));
    empty.hidden = channels.length > 0;
    selectAll.disabled = channels.length === 0;
    channels.forEach((channel) => {
      const option = element("label", "invite-channel-option");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.name = "allowedChannelIds";
      checkbox.value = channel.channelId;
      checkbox.checked = selected.has(channel.channelId);
      const copy = document.createElement("span");
      copy.append(document.createTextNode(channel.name || channel.channelId));
      const meta = document.createElement("small");
      meta.textContent = channelStyles[channel.connectorType]?.label || channel.connectorType || "Channel";
      copy.append(meta);
      option.append(checkbox, copy);
      host.append(option);
    });
    updateInviteSelectAllLabel();
  }

  function selectedInviteChannelIds() {
    return [...document.querySelectorAll('#inviteChannelOptions input[type="checkbox"]:checked')]
      .map((input) => input.value)
      .filter(Boolean);
  }

  function updateInviteSelectAllLabel() {
    const selectAll = $("inviteSelectAllChannels");
    const boxes = [...document.querySelectorAll('#inviteChannelOptions input[type="checkbox"]')];
    if (!selectAll) return;
    const allSelected = boxes.length > 0 && boxes.every((input) => input.checked);
    selectAll.textContent = allSelected ? "Clear all" : "Select all";
  }

  function toggleInviteSelectAllChannels() {
    const boxes = [...document.querySelectorAll('#inviteChannelOptions input[type="checkbox"]')];
    if (!boxes.length) return;
    const allSelected = boxes.every((input) => input.checked);
    boxes.forEach((input) => { input.checked = !allSelected; });
    updateInviteSelectAllLabel();
  }

  function updateInviteRoleHelp() {
    const role = $("inviteRole").value;
    const roleMeta = state.roles.items.find((item) => item.roleKey === role);
    const descriptions = {
      admin: "Admins can manage channels, contacts, conversations, and team members. They have access to every messaging channel.",
      agent: "Agents can manage customer conversations on the channels you select below, but cannot change channels or team access.",
    };
    $("inviteRoleHelp").textContent = roleMeta?.description || descriptions[role]
      || (isElevatedRoleKey(role)
        ? `${roleOptionLabel(role)} has elevated workspace access across every messaging channel.`
        : `${roleOptionLabel(role)} can work on the channels you select below.`);
    const channelAccess = $("inviteChannelAccess");
    if (channelAccess) channelAccess.hidden = !roleUsesChannelPicker(role);
  }

  async function inviteMember(form) {
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim().toLocaleLowerCase();
    const role = String(data.get("role") || "agent");
    if (!email || !form.elements.email.checkValidity()) {
      form.elements.email.reportValidity();
      return;
    }
    const needsChannels = roleUsesChannelPicker(role);
    const allowedChannelIds = needsChannels ? selectedInviteChannelIds() : [];
    if (needsChannels && !allowedChannelIds.length) {
      showToast("Choose messaging channels", "Select at least one channel this member can use, or select all.", true);
      return;
    }
    $("inviteSubmit").disabled = true;
    try {
      const result = await state.api.inviteMember({
        email,
        role,
        ...(needsChannels ? { allowedChannelIds } : {}),
        return_to: location.origin,
      });
      $("inviteFields").hidden = true;
      $("inviteResult").hidden = false;
      $("inviteSubmit").hidden = true;
      $("inviteLinkOutput").value = result.inviteUrl || state.api.loginUrl();
      await loadTeam();
      showToast("Member access created", `${email} can now sign in with Google.`);
    } catch (error) {
      showToast("Member could not be added", error.message, true);
    } finally {
      $("inviteSubmit").disabled = false;
    }
  }

  async function changeMemberRole(membershipId, role, select) {
    const member = state.team.members.find((item) => item.membershipId === membershipId);
    if (!member) return;
    const previous = member.role;
    select.disabled = true;
    try {
      const result = await state.api.updateMember(membershipId, { role });
      Object.assign(member, normalizeMember(result.item || { ...member, role }));
      renderTeam();
      showToast("Role updated", `${member.displayName} is now ${capitalize(member.role)}.`);
    } catch (error) {
      select.value = previous;
      showToast("Role was not changed", error.message, true);
    } finally {
      select.disabled = false;
    }
  }

  async function toggleMember(membershipId) {
    const member = state.team.members.find((item) => item.membershipId === membershipId);
    if (!member || member.role === "owner") return;
    const status = member.status === "active" ? "disabled" : "active";
    try {
      const result = await state.api.updateMember(membershipId, { status });
      Object.assign(member, normalizeMember(result.item || { ...member, status }));
      renderTeam();
      showToast(status === "active" ? "Member enabled" : "Member disabled", member.displayName);
    } catch (error) {
      showToast("Member access was not changed", error.message, true);
    }
  }

  async function deleteTeamMember(membershipId) {
    const member = state.team.members.find((item) => item.membershipId === membershipId);
    if (!hasPermission("team.manage") || !member || member.membershipId === state.currentUser?.membershipId) return;
    if (!isOwner() && isElevatedRoleKey(member.role)) return;
    const confirmed = await requestConfirmation({
      title: `Delete ${member.displayName}?`,
      message: `This permanently removes ${member.email || member.displayName} from the Helixcer workspace and ends their access.`,
      note: "Their past actions and customer messages remain in the workspace history.",
      confirmLabel: "Delete team member",
    });
    if (!confirmed) return;
    try {
      await state.api.deleteMember(membershipId);
      state.team.members = state.team.members.filter((item) => item.membershipId !== membershipId);
      state.conversations.forEach((conversation) => {
        if ([member.email, member.displayName].includes(conversation.assignedTo)) conversation.assignedTo = "Unassigned";
      });
      renderTeam();
      populateAssigneeSelect();
      renderConversationList();
      showToast("Team member deleted", `${member.displayName} no longer has workspace access.`);
    } catch (error) {
      showToast("Team member was not deleted", error.message, true);
    }
  }

  async function cancelInvitation(invitationId) {
    try {
      await state.api.cancelInvitation(invitationId);
      state.team.invitations = state.team.invitations.filter((item) => item.invitationId !== invitationId);
      renderTeam();
      showToast("Invitation cancelled");
    } catch (error) {
      showToast("Invitation was not cancelled", error.message, true);
    }
  }

  function metric(label, value) {
    const node = document.createElement("div");
    node.append(element("span", "", label), element("strong", "", String(value)));
    return node;
  }

  function assignmentMembers() {
    const members = state.team.members.filter((member) => member.status === "active");
    if (state.currentUser && !members.some((member) => member.email === state.currentUser.email)) {
      members.push({
        membershipId: state.currentUser.membershipId,
        email: state.currentUser.email,
        displayName: state.currentUser.displayName,
        role: state.currentUser.role,
        status: "active",
      });
    }
    return members;
  }

  function populateAssigneeSelect(conversation = selectedConversation()) {
    const select = $("conversationAssignee");
    const assignedTo = conversation?.assignedTo && conversation.assignedTo !== "Unassigned" ? conversation.assignedTo : "";
    select.replaceChildren();
    const unassigned = document.createElement("option");
    unassigned.value = "";
    unassigned.textContent = "Unassigned";
    select.append(unassigned);
    assignmentMembers().forEach((member) => {
      const option = document.createElement("option");
      option.value = member.email || member.displayName;
      option.textContent = member.displayName || member.email;
      select.append(option);
    });
    if (assignedTo && ![...select.options].some((option) => option.value === assignedTo)) {
      const existing = document.createElement("option");
      existing.value = assignedTo;
      existing.textContent = assignedTo;
      select.append(existing);
    }
    select.value = assignedTo;
    select.disabled = !conversation || !hasPermission("chats.assign");
  }

  function isAssignedToCurrentUser(conversation) {
    if (!state.currentUser || !conversation.assignedTo) return false;
    const assigned = String(conversation.assignedTo).toLocaleLowerCase();
    return [state.currentUser.email, state.currentUser.displayName, state.currentUser.userId]
      .filter(Boolean)
      .some((value) => String(value).toLocaleLowerCase() === assigned);
  }

  async function sendCurrentMessage() {
    const conversation = selectedConversation();
    const route = selectedComposerRoute(conversation);
    const input = $("messageInput");
    const text = input.value.trim();
    const queued = currentAttachmentQueue(conversation);
    const replyToMessageId = state.replyingTo?.conversationId === conversation?.conversationId
      ? state.replyingTo.messageId : "";
    if (!conversation || (!text && !queued.length)) return;
    if (isTimedReplyRoute(route) && !timedReplyWindow(conversation, route).allowed) {
      renderComposerState();
      const providerLabel = timedReplyProviderLabel(route);
      showToast(
        isWhatsAppRoute(route) ? "Use a WhatsApp template" : `${providerLabel} window closed`,
        isWhatsAppRoute(route)
          ? "The 24-hour reply window is closed for this conversation."
          : `The ${providerLabel} 24-hour messaging window is closed for this conversation.`,
        true
      );
      return;
    }
    if (queued.length) {
      await sendQueuedAttachments(conversation, text);
      return;
    }
    input.value = "";
    resizeComposer();
    $("sendButton").disabled = true;
    clearUnreadMarkerAfterOutbound({ direction: "outbound" }, conversation.conversationId);
    try {
      const result = await state.api.sendMessage(conversation.conversationId, text, replyToMessageId, route || {});
      const message = normalizeMessage(result.item || { text, direction: "outbound", status: "sent", ...route });
      upsertMessage(conversation.conversationId, message);
      conversation.lastMessage = conversationMessagePreview(message) || message.text;
      conversation.lastMessageType = String(message.messageType || "text").toLocaleLowerCase();
      conversation.lastMessageAt = message.timestamp;
      upsertRenderedMessage(message, conversation.conversationId);
      applyLocalAssignment(conversation, result.assignment);
      renderConversationList();
      if (replyToMessageId) clearReplyTarget();
      state.composerDrafts.delete(conversation.conversationId);
    } catch (error) {
      input.value = text;
      resizeComposer();
      showToast("Message was not sent", error.message, true);
    } finally {
      renderComposerState();
      if (!input.disabled) input.focus();
    }
  }

  function templatePlaceholders(text) {
    const seen = new Set();
    return [...String(text || "").matchAll(/{{\s*([^{}]+?)\s*}}/g)]
      .map((match) => match[1].trim())
      .filter((value) => value && !seen.has(value) && seen.add(value));
  }

  function templateVariableDescriptors(template) {
    if (Array.isArray(template?.variables) && template.variables.length) {
      return template.variables.map((variable, index) => {
        const componentType = String(variable.component || "body").toLowerCase();
        const sourceKind = String(variable.kind || "text").toLowerCase();
        const parameterIndex = Number.isFinite(Number(variable.parameterIndex)) ? Number(variable.parameterIndex) : index;
        const key = String(variable.key || parameterIndex + 1);
        const media = ["image", "video", "document"].includes(sourceKind);
        const buttonIndex = Number(variable.buttonIndex ?? 0);
        return {
          id: `${componentType}-${variable.componentIndex ?? 0}-${buttonIndex}-${parameterIndex}-${key.replace(/[^a-z0-9_-]/gi, "-")}`,
          componentType,
          componentIndex: Number(variable.componentIndex ?? 0),
          parameterIndex,
          subType: componentType === "button" ? "url" : "",
          buttonIndex,
          kind: media ? "media" : sourceKind === "location" ? "location" : "text",
          mediaType: media ? sourceKind : "",
          parameterName: /^\d+$/.test(key) || key === "media" ? "" : key,
          placeholder: media ? "" : key,
          label: media
            ? `${capitalize(sourceKind)} header`
            : sourceKind === "location" ? "Location header" : componentType === "button" ? `Button ${buttonIndex + 1} URL value` : `${capitalize(componentType)} variable ${key}`,
        };
      });
    }
    const descriptors = [];
    asItems(template?.components).forEach((component) => {
      const type = String(component.type || "").toUpperCase();
      const format = String(component.format || "").toLowerCase();
      if (type === "HEADER" && ["image", "video", "document"].includes(format)) {
        descriptors.push({ id: `header-media-${format}`, componentType: "header", componentIndex: 0, parameterIndex: 0,
          kind: "media", mediaType: format, parameterName: "", placeholder: "", label: `${capitalize(format)} header` });
      }
      if (type === "HEADER" || type === "BODY") {
        templatePlaceholders(component.text).forEach((placeholder, index) => descriptors.push({
          id: `${type.toLowerCase()}-text-${index}-${placeholder.replace(/[^a-z0-9_-]/gi, "-")}`,
          componentType: type.toLowerCase(),
          componentIndex: 0,
          parameterIndex: index,
          kind: "text",
          parameterName: /^\d+$/.test(placeholder) ? "" : placeholder,
          placeholder,
          label: `${capitalize(type.toLowerCase())} variable ${placeholder}`,
        }));
      }
      if (type === "BUTTONS") {
        asItems(component.buttons).forEach((button, buttonIndex) => {
          if (String(button.type || "").toUpperCase() !== "URL") return;
          templatePlaceholders(button.url).forEach((placeholder, index) => descriptors.push({
            id: `button-${buttonIndex}-${index}-${placeholder.replace(/[^a-z0-9_-]/gi, "-")}`,
            componentType: "button",
            componentIndex: 0,
            parameterIndex: index,
            subType: "url",
            buttonIndex,
            kind: "text",
            parameterName: /^\d+$/.test(placeholder) ? "" : placeholder,
            placeholder,
            label: `${button.text || `Button ${buttonIndex + 1}`} URL value`,
          }));
        });
      }
    });
    return descriptors;
  }

  function currentTemplate() {
    const templates = state.templatesByConversation.get(templateConversationCacheKey(state.templateConversationId)) || [];
    return templates.find((template) => template._selectionKey === $("templateSelect").value) || null;
  }

  function templateSourceValue(source, conversation = selectedConversation()) {
    const contact = conversation ? contactFor(conversation) : null;
    const identity = conversation ? contactIdentityForConversation(conversation, contact) : null;
    const channel = conversation ? channelFor(conversation.channelId) : null;
    const phone = contact?.phone && contact.phone !== "—" ? contact.phone : "";
    const values = {
      displayName: contact?.displayName || conversation?.subject || "",
      channelProfileId: conversation?.channelProfileId || identity?.profileId || (contact?.channelProfileId === "—" ? "" : contact?.channelProfileId) || "",
      company: contact?.company || "",
      tags: contact?.tags?.join(", ") || "",
      channelName: channel?.name || "",
      email: contact?.email || "",
      phone,
      workspaceName: String(state.workspace?.displayName || state.workspace?.name || "").trim(),
      agentName: String(state.currentUser?.displayName || state.currentUser?.email || "").trim(),
    };
    return values[source] || "";
  }

  function suggestedTemplateSource(descriptor, template = null) {
    if (["media", "location"].includes(descriptor.kind)) return "manual";
    const conversation = selectedConversation();
    const route = conversation ? selectedComposerRoute(conversation) : null;
    const saved = findSavedTemplateMapping(
      savedWhatsAppTemplateMappings(template, route?.channelId || conversation?.channelId || ""),
      descriptor
    );
    if (saved?.source) {
      const mapped = inboxSourceFromMappingSource(saved.source);
      if (mapped) return mapped;
    }
    const name = String(descriptor.parameterName || descriptor.placeholder || "").toLocaleLowerCase();
    if (!name) return "";
    const sources = new Map([
      ["name", "displayName"],
      ["customer_name", "displayName"],
      ["contact_name", "displayName"],
      ["recipient_name", "displayName"],
      ["company", "company"],
      ["company_name", "company"],
      ["tag", "tags"],
      ["tags", "tags"],
      ["channel", "channelName"],
      ["channel_name", "channelName"],
      ["email", "email"],
      ["phone", "phone"],
      ["phone_number", "channelProfileId"],
      ["provider_id", "channelProfileId"],
      ["contact_id", "channelProfileId"],
      ["wa_id", "channelProfileId"],
      ["workspace", "workspaceName"],
      ["workspace_name", "workspaceName"],
      ["agent", "agentName"],
      ["agent_name", "agentName"],
    ]);
    return sources.get(name) || "";
  }

  function syncTemplateVariableSource(row) {
    const select = row.querySelector(".template-source-select");
    const input = row.querySelector(".template-manual-value");
    const preview = row.querySelector(".template-source-preview");
    if (!select || !input || !preview) return;
    if (row.dataset.kind === "media") {
      if (!select.value) {
        const fileInput = row.querySelector(".template-media-file");
        input.hidden = true;
        input.required = false;
        fileInput.hidden = true;
        fileInput.required = false;
        row._templateFile = null;
        preview.hidden = false;
        preview.textContent = "Choose upload or URL";
        preview.classList.add("is-missing");
        renderTemplateComposerPreview();
        return;
      }
      const upload = select.value === "upload";
      const fileInput = row.querySelector(".template-media-file");
      input.hidden = upload;
      input.required = !upload;
      fileInput.hidden = !upload;
      fileInput.required = upload;
      const file = fileInput.files?.[0] || null;
      row._templateFile = file;
      preview.hidden = false;
      preview.textContent = upload
        ? (file ? `${file.name} · ${formatFileSize(file.size)}` : "Choose a file to upload when you send")
        : (input.value.trim() || "Enter a public media URL");
      preview.classList.toggle("is-missing", upload ? !file : !input.value.trim());
      renderTemplateComposerPreview();
      return;
    }
    const manual = select.value === "manual";
    input.hidden = !manual;
    input.required = manual;
    const resolved = manual ? input.value.trim() : templateSourceValue(select.value);
    preview.hidden = manual;
    preview.textContent = select.value
      ? (resolved || "No saved value for this contact")
      : "Choose a contact field or manual entry";
    preview.classList.toggle("is-missing", !resolved);
    renderTemplateComposerPreview();
  }

  const templateSourceOptions = [
    ["", "Choose source"],
    ["displayName", "Contact name"],
    ["channelProfileId", "Channel Profile ID"],
    ["company", "Company"],
    ["tags", "Tags"],
    ["email", "Email"],
    ["phone", "Phone"],
    ["channelName", "Channel name"],
    ["workspaceName", "Workspace name"],
    ["agentName", "Agent name"],
    ["manual", "Manual entry"],
  ];

  function setSearchableComboboxOpen(input, menu, open) {
    if (!input || !menu) return;
    menu.hidden = !open;
    input.setAttribute("aria-expanded", String(open));
  }

  function searchableComboboxOptions(menu, options, query, selectedValue = "") {
    const needle = String(query || "").trim().toLocaleLowerCase();
    const filtered = options.filter(([value, label]) => value && (!needle || label.toLocaleLowerCase().includes(needle)));
    menu.replaceChildren();
    if (!filtered.length) {
      menu.append(element("span", "searchable-combobox-empty", "No matching options"));
      return 0;
    }
    filtered.forEach(([value, label]) => {
      const option = element("button", "searchable-combobox-option", label);
      option.type = "button";
      option.setAttribute("role", "option");
      option.dataset.value = value;
      option.dataset.label = label;
      option.setAttribute("aria-selected", String(value === selectedValue));
      option.classList.toggle("is-active", value === selectedValue);
      menu.append(option);
    });
    return filtered.length;
  }

  function templateSourceLabel(row) {
    const value = row.querySelector(".template-source-select")?.value || "";
    return row._sourceOptions?.find(([optionValue]) => optionValue === value)?.[1] || "";
  }

  function filterTemplateSourceOptions(row, query) {
    const source = row.querySelector(".template-source-select");
    const input = row.querySelector(".template-source-combobox-input");
    const menu = row.querySelector(".template-source-menu");
    if (!source || !input || !menu) return;
    searchableComboboxOptions(menu, row._sourceOptions || templateSourceOptions, query, source.value);
    setSearchableComboboxOpen(input, menu, true);
  }

  function chooseTemplateSource(row, value, label) {
    const source = row.querySelector(".template-source-select");
    const input = row.querySelector(".template-source-combobox-input");
    const menu = row.querySelector(".template-source-menu");
    if (!source || !input || !menu) return;
    source.value = value;
    input.value = label;
    input.dataset.selectedLabel = label;
    setSearchableComboboxOpen(input, menu, false);
    syncTemplateVariableSource(row);
  }

  function invalidateTemplateSourceSelection(row, input) {
    const source = row?.querySelector(".template-source-select");
    if (!source || !input || input.value === input.dataset.selectedLabel) return;
    source.value = "";
    delete input.dataset.selectedLabel;
    syncTemplateVariableSource(row);
  }

  function searchableComboboxInputKeydown(event, input, menu) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSearchableComboboxOpen(input, menu, true);
      menu.querySelector(".searchable-combobox-option")?.focus();
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (!menu.hidden) menu.querySelector(".searchable-combobox-option")?.click();
    } else if (event.key === "Escape") {
      event.preventDefault();
      input.value = input.dataset.selectedLabel || "";
      setSearchableComboboxOpen(input, menu, false);
    }
  }

  function searchableComboboxOptionKeydown(event, input, menu) {
    const options = [...menu.querySelectorAll(".searchable-combobox-option")];
    const index = options.indexOf(event.target);
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      options[(index + direction + options.length) % options.length]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      input.value = input.dataset.selectedLabel || "";
      setSearchableComboboxOpen(input, menu, false);
      input.focus();
    }
  }

  function renderTemplateVariables() {
    const template = currentTemplate();
    const host = $("templateVariableFields");
    const summary = $("templateSummary");
    host.replaceChildren();
    if (!template) {
      summary.hidden = true;
      renderTemplateComposerPreview();
      return;
    }
    const languageCode = template.language?.code || template.language || "";
    summary.hidden = false;
    summary.textContent = [template.category, languageCode, template.status].filter(Boolean).join(" · ");
    const descriptors = templateVariableDescriptors(template);
    if (!descriptors.length) {
      host.append(element("p", "template-no-variables", "This template does not require any values."));
      renderTemplateComposerPreview();
      return;
    }
    const conversation = selectedConversation();
    const route = conversation ? selectedComposerRoute(conversation) : null;
    const savedMappings = savedWhatsAppTemplateMappings(
      template,
      route?.channelId || conversation?.channelId || ""
    );
    descriptors.forEach((descriptor) => {
      const row = element("div", "template-variable-row");
      row.dataset.variableId = descriptor.id;
      row.dataset.kind = descriptor.kind;
      const label = element("label", "field-label", descriptor.label);
      const options = descriptor.kind === "media" ? [["upload", "Upload a file"], ["url", "Use media URL"]] : templateSourceOptions;
      row._sourceOptions = options;
      const source = document.createElement("input");
      source.type = "hidden";
      source.className = "template-source-select";
      source.value = descriptor.kind === "media" ? "upload" : suggestedTemplateSource(descriptor, template);
      const saved = findSavedTemplateMapping(savedMappings, descriptor);
      const combo = element("span", "searchable-combobox template-source-combobox");
      const comboInput = document.createElement("input");
      const menuId = `template-source-options-${descriptor.id}`;
      comboInput.className = "text-field searchable-combobox-input template-source-combobox-input";
      comboInput.type = "search";
      comboInput.placeholder = descriptor.kind === "media" ? "Choose upload or URL…" : "Search or choose a contact field…";
      comboInput.autocomplete = "off";
      comboInput.setAttribute("role", "combobox");
      comboInput.setAttribute("aria-autocomplete", "list");
      comboInput.setAttribute("aria-expanded", "false");
      comboInput.setAttribute("aria-controls", menuId);
      comboInput.setAttribute("aria-label", `${descriptor.label} source`);
      const menu = element("span", "searchable-combobox-menu template-source-menu");
      menu.id = menuId;
      menu.hidden = true;
      menu.setAttribute("role", "listbox");
      menu.setAttribute("aria-label", `${descriptor.label} sources`);
      const selectedLabel = options.find(([value]) => value === source.value)?.[1] || "";
      comboInput.value = selectedLabel;
      comboInput.dataset.selectedLabel = selectedLabel;
      combo.append(comboInput, source, menu);
      label.append(combo);
      const manual = document.createElement("input");
      manual.className = "text-field template-manual-value";
      manual.type = descriptor.kind === "media" ? "url" : "text";
      manual.maxLength = descriptor.kind === "media" ? 2048 : 1000;
      manual.placeholder = descriptor.kind === "media"
        ? "https://example.com/media.jpg"
        : descriptor.kind === "location" ? "12.9716, 77.5946 | Location name | Address" : `Enter ${descriptor.label.toLowerCase()}`;
      manual.setAttribute("aria-label", `${descriptor.label} manual value`);
      if (descriptor.kind !== "media" && source.value === "manual" && saved?.source === "constant" && saved.value) {
        manual.value = saved.value;
      }
      const file = document.createElement("input");
      file.className = "text-field template-media-file";
      file.type = "file";
      file.hidden = true;
      file.accept = descriptor.mediaType === "image" ? "image/jpeg,image/png"
        : descriptor.mediaType === "video" ? "video/mp4,video/3gpp"
          : "application/pdf,text/plain,text/csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx";
      file.setAttribute("aria-label", `Upload ${descriptor.label.toLowerCase()}`);
      const preview = element("span", "template-source-preview");
      row.append(label, manual);
      if (descriptor.kind === "media") row.append(file);
      row.append(preview);
      host.append(row);
      searchableComboboxOptions(menu, options, "", source.value);
      syncTemplateVariableSource(row);
    });
    renderTemplateComposerPreview();
  }

  function resolvedTemplateValue(row, descriptor, conversation = selectedConversation()) {
    const source = row?.querySelector(".template-source-select")?.value || "";
    const manual = row?.querySelector(".template-manual-value")?.value?.trim() || "";
    if (descriptor.kind === "media") {
      const file = row?.querySelector(".template-media-file")?.files?.[0] || null;
      return source === "upload" ? (file?.name || "") : manual;
    }
    return source === "manual" ? manual : templateSourceValue(source, conversation);
  }

  function replaceTemplatePlaceholders(text, componentType, descriptors, values, buttonIndex = null) {
    const candidates = descriptors.filter((descriptor) => descriptor.kind === "text"
      && descriptor.componentType === componentType
      && (componentType !== "button" || descriptor.buttonIndex === buttonIndex));
    let positionalIndex = 0;
    return String(text || "").replace(/{{\s*([^{}]+?)\s*}}/g, (match, rawKey) => {
      const key = String(rawKey || "").trim();
      const named = candidates.find((descriptor) => descriptor.parameterName === key || descriptor.placeholder === key);
      const descriptor = named || candidates[positionalIndex++];
      return descriptor && values.get(descriptor.id) ? values.get(descriptor.id) : match;
    });
  }

  function safeTemplateMediaPreviewUrl(value) {
    try {
      const url = new URL(String(value || ""));
      return url.protocol === "https:" && !url.username && !url.password ? url.toString() : "";
    } catch { return ""; }
  }

  function templateComposerModel({ includeMediaPreview = true } = {}) {
    const template = currentTemplate();
    if (!template) return null;
    const descriptors = templateVariableDescriptors(template);
    const values = new Map();
    descriptors.forEach((descriptor) => {
      const row = $("templateVariableFields").querySelector(`[data-variable-id="${CSS.escape(descriptor.id)}"]`);
      values.set(descriptor.id, resolvedTemplateValue(row, descriptor));
    });
    const model = { header: "", body: "", footer: "", buttons: [], media: null, location: "", text: "" };
    asItems(template.components).forEach((component) => {
      const type = String(component.type || "").toUpperCase();
      if (type === "HEADER") {
        const mediaDescriptor = descriptors.find((descriptor) => descriptor.componentType === "header" && descriptor.kind === "media");
        const locationDescriptor = descriptors.find((descriptor) => descriptor.componentType === "header" && descriptor.kind === "location");
        if (mediaDescriptor) {
          const row = $("templateVariableFields").querySelector(`[data-variable-id="${CSS.escape(mediaDescriptor.id)}"]`);
          const source = row?.querySelector(".template-source-select")?.value || "";
          const file = source === "upload" ? row?.querySelector(".template-media-file")?.files?.[0] || null : null;
          const remoteUrl = source === "url" ? safeTemplateMediaPreviewUrl(values.get(mediaDescriptor.id)) : "";
          model.media = {
            type: mediaDescriptor.mediaType,
            name: file?.name || values.get(mediaDescriptor.id) || `${capitalize(mediaDescriptor.mediaType)} attachment`,
            previewUrl: includeMediaPreview && file && mediaDescriptor.mediaType !== "document"
              ? URL.createObjectURL(file) : remoteUrl,
            temporary: Boolean(includeMediaPreview && file && mediaDescriptor.mediaType !== "document"),
            external: Boolean(remoteUrl)
          };
        } else if (locationDescriptor) {
          model.location = values.get(locationDescriptor.id) || "Location";
        } else if (component.text) {
          model.header = replaceTemplatePlaceholders(component.text, "header", descriptors, values);
        }
      } else if (type === "BODY") {
        model.body = replaceTemplatePlaceholders(component.text, "body", descriptors, values);
      } else if (type === "FOOTER") {
        model.footer = String(component.text || "");
      } else if (type === "BUTTONS") {
        model.buttons = asItems(component.buttons).map((button, index) => ({
          text: String(button.text || button.type || `Button ${index + 1}`),
          url: replaceTemplatePlaceholders(button.url, "button", descriptors, values, index)
        }));
      }
    });
    const textParts = [];
    if (model.location) textParts.push(`Location: ${model.location}`);
    if (model.header) textParts.push(model.header);
    if (model.body) textParts.push(model.body);
    if (model.footer) textParts.push(model.footer);
    if (model.buttons.length) textParts.push(`Actions: ${model.buttons.map((button) => button.text).join(", ")}`);
    model.text = textParts.join("\n").trim() || `Template: ${template.name || "message"}`;
    return model;
  }

  function revokeTemplatePreviewUrl() {
    const host = $("templatePreviewContent");
    const temporary = host?.dataset.temporaryUrl || "";
    if (temporary) URL.revokeObjectURL(temporary);
    if (host) delete host.dataset.temporaryUrl;
  }

  function closeTemplateDialog() {
    revokeTemplatePreviewUrl();
    state.templateConversationId = null;
    if ($("templateDialog").open) $("templateDialog").close();
  }

  const PAYMENT_MESSAGE_VARIABLES = [
    { token: "{{contact.name}}", label: "Contact name" },
    { token: "{{contact.first_name}}", label: "Contact first name" },
    { token: "{{contact.company}}", label: "Company" },
    { token: "{{contact.phone}}", label: "Phone" },
    { token: "{{payment.order_id}}", label: "Order ID" },
    { token: "{{payment.item_name}}", label: "Product / service" },
    { token: "{{payment.amount}}", label: "Unit amount" },
    { token: "{{payment.quantity}}", label: "Quantity" },
    { token: "{{payment.tax}}", label: "Tax" },
    { token: "{{payment.total}}", label: "Total" },
    { token: "{{payment.currency}}", label: "Currency code" },
  ];

  function defaultWhatsAppPaymentSettings(channelId = "") {
    return {
      channelId,
      defaultConfigurationName: "",
      currency: "INR",
      messageTemplate: "Please pay {{payment.total}} for {{payment.item_name}}.",
      defaultProductId: "",
      products: [],
    };
  }

  function normalizePaymentProduct(raw = {}, index = 0) {
    return {
      id: String(raw?.id || `product_${index + 1}`).trim() || `product_${index + 1}`,
      label: String(raw?.label || "").trim(),
      amount: String(raw?.amount ?? "").trim() || "0.00",
      quantity: Math.max(1, Math.min(100, Number(raw?.quantity) || 1)),
      tax: String(raw?.tax ?? "0").trim() || "0",
    };
  }

  function normalizeWhatsAppPaymentMessageTemplate(template, fallback = "") {
    const text = String(template || "").trim() || fallback;
    return text
      .replace(/\{\{\s*payment\.amount_(?:formatted|inr)\s*\}\}/gi, "{{payment.amount}}")
      .replace(/\{\{\s*payment\.tax_(?:formatted|inr)\s*\}\}/gi, "{{payment.tax}}")
      .replace(/\{\{\s*payment\.total_(?:formatted|inr)\s*\}\}/gi, "{{payment.total}}");
  }

  function normalizeWhatsAppPaymentSettings(raw = {}, channelId = "") {
    const base = defaultWhatsAppPaymentSettings(channelId);
    const products = asItems(raw?.products).map(normalizePaymentProduct).filter((item) => item.label);
    const defaultProductId = String(raw?.defaultProductId || "").trim();
    return {
      channelId: String(raw?.channelId || channelId || ""),
      defaultConfigurationName: String(raw?.defaultConfigurationName || "").trim(),
      currency: ["INR", "BRL"].includes(String(raw?.currency || "").trim().toUpperCase())
        ? String(raw.currency || "").trim().toUpperCase()
        : "INR",
      messageTemplate: normalizeWhatsAppPaymentMessageTemplate(raw?.messageTemplate, base.messageTemplate),
      defaultProductId: products.some((item) => item.id === defaultProductId) ? defaultProductId : (products[0]?.id || ""),
      products,
    };
  }

  function whatsappPaymentChannels() {
    return state.channels
      .filter((channel) => channel.connectorType === "whatsapp_cloud")
      .slice()
      .sort((left, right) => String(left.name || "").localeCompare(String(right.name || ""), undefined, { sensitivity: "base" }));
  }

  function renderWhatsAppPaymentVariableList() {
    const host = $("whatsappPaymentVariableList");
    if (!host) return;
    host.replaceChildren();
    PAYMENT_MESSAGE_VARIABLES.forEach((entry) => {
      const chip = element("button", "whatsapp-payment-variable-chip", entry.token);
      chip.type = "button";
      chip.title = entry.label;
      chip.dataset.action = "insert-payment-variable";
      chip.dataset.variableToken = entry.token;
      host.append(chip);
    });
  }

  function activeWhatsAppPaymentSettings() {
    return normalizeWhatsAppPaymentSettings(state.paymentChannelSettings || {}, state.paymentChannelSettingsChannelId || "");
  }

  function renderWhatsAppPaymentProductList() {
    const host = $("whatsappPaymentProductList");
    const settings = activeWhatsAppPaymentSettings();
    if (!host) return;
    host.replaceChildren();
    if (!settings.products.length) {
      const empty = element("div", "template-library-empty");
      empty.append(
        element("strong", "", "No products or services yet"),
        element("span", "", "Add at least one product or service so agents can choose it from the payment request form.")
      );
      host.append(empty);
      return;
    }
    settings.products.forEach((product, index) => {
      const card = element("div", "whatsapp-payment-product-card");
      card.dataset.productId = product.id;
      const grid = element("div", "whatsapp-payment-product-grid");
      const fields = [
        ["Product / service", "label", "text", product.label],
        ["Amount", "amount", "text", product.amount],
        ["Qty", "quantity", "number", String(product.quantity || 1)],
        ["Tax", "tax", "text", product.tax],
      ];
      fields.forEach(([label, key, type, value]) => {
        const field = element("label", "field-label");
        field.append(label);
        const input = document.createElement("input");
        input.className = "text-field";
        input.type = type;
        input.value = value;
        if (type === "number") {
          input.min = "1";
          input.max = "100";
          input.step = "1";
        } else {
          input.inputMode = "decimal";
        }
        input.dataset.paymentProductField = key;
        field.append(input);
        grid.append(field);
      });
      const defaultField = element("label", "whatsapp-payment-radio");
      const defaultInput = document.createElement("input");
      defaultInput.type = "radio";
      defaultInput.name = "whatsappPaymentDefaultProduct";
      defaultInput.value = product.id;
      defaultInput.checked = settings.defaultProductId === product.id;
      defaultField.append(defaultInput, document.createTextNode("Default"));
      const actions = element("div", "whatsapp-payment-product-card-actions");
      const remove = element("button", "secondary-button", "Remove");
      remove.type = "button";
      remove.dataset.action = "remove-payment-product";
      remove.dataset.productId = product.id;
      remove.disabled = settings.products.length <= 1 && index === 0;
      actions.append(remove);
      grid.append(defaultField, actions);
      card.append(grid);
      host.append(card);
    });
  }

  function paymentConfigurationOptionLabel(item = {}) {
    const name = String(item.configurationName || "").trim();
    const vpa = String(item.merchantVpa || "").trim();
    const provider = String(item.providerType || item.providerName || "").trim();
    if (vpa) return `${name} · ${vpa}`;
    if (provider) return `${name} · ${provider}`;
    return name;
  }

  function renderWhatsAppPaymentConfigurationSelect() {
    const select = $("whatsappPaymentConfigSelect");
    const settings = activeWhatsAppPaymentSettings();
    if (!select) return;
    const savedConfigurationName = String(settings.defaultConfigurationName || "").trim();
    select.replaceChildren();
    const items = asItems(state.paymentChannelConfigurations);
    const options = items.slice();
    if (savedConfigurationName && !options.some((item) => item.configurationName === savedConfigurationName)) {
      options.unshift({
        configurationName: savedConfigurationName,
        providerType: "saved",
        providerName: "saved",
        status: "Saved",
        merchantVpa: "",
      });
    }
    if (!options.length) {
      select.append(new Option("No Active payment configurations", ""));
      select.disabled = true;
      return;
    }
    select.append(new Option("Select a payment configuration…", ""));
    options.forEach((item) => {
      select.append(new Option(paymentConfigurationOptionLabel(item), item.configurationName));
    });
    select.disabled = false;
    select.value = savedConfigurationName && options.some((item) => item.configurationName === savedConfigurationName)
      ? savedConfigurationName
      : "";
  }

  function setWhatsAppPaymentStatus(message, isError = false) {
    const status = $("whatsappPaymentStatus");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", Boolean(isError));
  }

  async function loadWhatsAppPaymentConfigurationsForChannel(channelId) {
    if (!channelId) {
      state.paymentChannelConfigurations = [];
      state.paymentChannelConfigurationsChannelId = "";
      renderWhatsAppPaymentConfigurationSelect();
      return;
    }
    try {
      const result = await state.api.listWhatsAppPaymentConfigurations(channelId);
      if (state.paymentChannelSettingsChannelId !== channelId) return;
      state.paymentChannelConfigurations = asItems(result?.items);
      state.paymentChannelConfigurationsChannelId = channelId;
      renderWhatsAppPaymentConfigurationSelect();
      setWhatsAppPaymentStatus(
        state.paymentChannelConfigurations.length
          ? `${state.paymentChannelConfigurations.length} Active payment configuration${state.paymentChannelConfigurations.length === 1 ? "" : "s"} available for this channel.`
          : (activeWhatsAppPaymentSettings().defaultConfigurationName
              ? "Live payment configurations could not be found, but the saved channel payment configuration is still selected below."
              : "No Active payment configurations found for this channel. Activate one in WhatsApp Manager first.")
      );
    } catch (error) {
      if (state.paymentChannelSettingsChannelId !== channelId) return;
      state.paymentChannelConfigurations = [];
      state.paymentChannelConfigurationsChannelId = channelId;
      renderWhatsAppPaymentConfigurationSelect();
      setWhatsAppPaymentStatus(
        activeWhatsAppPaymentSettings().defaultConfigurationName
          ? `Payment configurations could not be loaded from Meta, but the saved channel configuration is still available. ${error.message}`
          : `Payment configurations could not be loaded: ${error.message}`,
        true
      );
    }
  }

  function populateWhatsAppPaymentChannelSelect(selectedChannelId = "") {
    const select = $("whatsappPaymentChannelSelect");
    if (!select) return;
    const channels = whatsappPaymentChannels();
    select.replaceChildren(new Option("Select a channel…", ""));
    channels.forEach((channel) => select.append(new Option(channel.name, channel.channelId)));
    select.value = selectedChannelId && channels.some((channel) => channel.channelId === selectedChannelId)
      ? selectedChannelId
      : (channels[0]?.channelId || "");
  }

  function fillWhatsAppPaymentForm(settings = activeWhatsAppPaymentSettings()) {
    const messageField = $("whatsappPaymentMessageTemplate");
    if ($("whatsappPaymentCurrencySelect")) $("whatsappPaymentCurrencySelect").value = settings.currency || "INR";
    if (messageField) messageField.value = settings.messageTemplate || "Please pay {{payment.total}} for {{payment.item_name}}.";
    renderWhatsAppPaymentProductList();
    renderWhatsAppPaymentConfigurationSelect();
  }

  async function loadWhatsAppPaymentSettings(channelId, { force = false } = {}) {
    if (!channelId) {
      state.paymentChannelSettings = defaultWhatsAppPaymentSettings("");
      state.paymentChannelSettingsChannelId = "";
      state.paymentChannelConfigurations = [];
      populateWhatsAppPaymentChannelSelect("");
      fillWhatsAppPaymentForm();
      setWhatsAppPaymentStatus("Select a WhatsApp channel to load its payment setup.");
      return;
    }
    if (!force && state.paymentChannelSettingsChannelId === channelId && state.paymentChannelSettings) {
      populateWhatsAppPaymentChannelSelect(channelId);
      fillWhatsAppPaymentForm(activeWhatsAppPaymentSettings());
      loadWhatsAppPaymentConfigurationsForChannel(channelId).catch(() => {});
      return;
    }
    state.paymentChannelSettingsChannelId = channelId;
    setWhatsAppPaymentStatus("Loading payment setup…");
    try {
      const result = await state.api.getWhatsAppPaymentSettings(channelId);
      if (state.paymentChannelSettingsChannelId !== channelId) return;
      state.paymentChannelSettings = normalizeWhatsAppPaymentSettings(result?.item || {}, channelId);
      const channel = state.channels.find((item) => item.channelId === channelId);
      if (channel) {
        channel.config ||= {};
        channel.config.paymentSettings = clone(state.paymentChannelSettings);
      }
      populateWhatsAppPaymentChannelSelect(channelId);
      fillWhatsAppPaymentForm(state.paymentChannelSettings);
      await loadWhatsAppPaymentConfigurationsForChannel(channelId);
    } catch (error) {
      if (state.paymentChannelSettingsChannelId !== channelId) return;
      state.paymentChannelSettings = defaultWhatsAppPaymentSettings(channelId);
      populateWhatsAppPaymentChannelSelect(channelId);
      fillWhatsAppPaymentForm(state.paymentChannelSettings);
      setWhatsAppPaymentStatus(`Payment setup could not be loaded: ${error.message}`, true);
      loadWhatsAppPaymentConfigurationsForChannel(channelId).catch(() => {});
    }
  }

  function collectWhatsAppPaymentProductsFromDom() {
    return [...document.querySelectorAll("#whatsappPaymentProductList .whatsapp-payment-product-card")].map((card, index) => ({
      id: String(card.dataset.productId || `product_${index + 1}`),
      label: String(card.querySelector('[data-payment-product-field="label"]')?.value || "").trim(),
      amount: String(card.querySelector('[data-payment-product-field="amount"]')?.value || "").trim() || "0.00",
      quantity: Number(card.querySelector('[data-payment-product-field="quantity"]')?.value || 1) || 1,
      tax: String(card.querySelector('[data-payment-product-field="tax"]')?.value || "0").trim() || "0",
    })).filter((item) => item.label);
  }

  function currentWhatsAppPaymentDefaultProductId() {
    return document.querySelector('input[name="whatsappPaymentDefaultProduct"]:checked')?.value || "";
  }

  function addWhatsAppPaymentProduct() {
    const settings = activeWhatsAppPaymentSettings();
    settings.products.push(normalizePaymentProduct({
      id: `product_${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`,
      label: "Service Charge",
      amount: "0.00",
      quantity: 1,
      tax: "0.00",
    }, settings.products.length));
    if (!settings.defaultProductId) settings.defaultProductId = settings.products[0]?.id || "";
    state.paymentChannelSettings = settings;
    renderWhatsAppPaymentProductList();
  }

  async function renderWhatsAppPaymentSettingsPage() {
    renderWhatsAppPaymentVariableList();
    const channels = whatsappPaymentChannels();
    const channelId = state.paymentChannelSettingsChannelId || channels[0]?.channelId || "";
    populateWhatsAppPaymentChannelSelect(channelId);
    await loadWhatsAppPaymentSettings(channelId);
  }

  async function saveWhatsAppPaymentSettings() {
    const channelId = String($("whatsappPaymentChannelSelect")?.value || "").trim();
    if (!channelId) {
      showToast("Choose a channel", "Select a WhatsApp channel before saving payment settings.", true);
      return;
    }
    const products = collectWhatsAppPaymentProductsFromDom();
    if (!products.length) {
      showToast("Add a product or service", "Save at least one product or service for this WhatsApp channel.", true);
      return;
    }
    const payload = {
      channelId,
      defaultConfigurationName: String($("whatsappPaymentConfigSelect")?.value || "").trim(),
      currency: String($("whatsappPaymentCurrencySelect")?.value || "INR").trim().toUpperCase() || "INR",
      messageTemplate: String($("whatsappPaymentMessageTemplate")?.value || "").trim() || "Please pay {{payment.total}} for {{payment.item_name}}.",
      defaultProductId: currentWhatsAppPaymentDefaultProductId() || products[0]?.id || "",
      products,
    };
    const submit = $("whatsappPaymentSave");
    const previous = submit?.textContent || "Save payment setup";
    if (submit) {
      submit.disabled = true;
      submit.textContent = "Saving…";
    }
    try {
      const result = await state.api.updateWhatsAppPaymentSettings(payload);
      state.paymentChannelSettings = normalizeWhatsAppPaymentSettings(result?.item || payload, channelId);
      state.paymentChannelSettingsChannelId = channelId;
      const channel = state.channels.find((item) => item.channelId === channelId);
      if (channel) {
        channel.config ||= {};
        channel.config.paymentSettings = clone(state.paymentChannelSettings);
      }
      fillWhatsAppPaymentForm(state.paymentChannelSettings);
      setWhatsAppPaymentStatus("Payment setup saved.");
      showToast("Payment setup saved", "This WhatsApp channel now has saved payment defaults.");
    } catch (error) {
      setWhatsAppPaymentStatus(`Payment setup was not saved: ${error.message}`, true);
      showToast("Payment setup was not saved", error.message, true);
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = previous;
      }
    }
  }

  function closePaymentDialog() {
    state.paymentConversationId = null;
    state.paymentConfigurations = [];
    state.paymentAutoBodyText = "";
    if ($("paymentDialog")?.open) $("paymentDialog").close();
  }

  function buildPaymentOrderId() {
    const stamp = Date.now().toString(36);
    const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
    return `pay-${stamp}${rand}`.slice(0, 35);
  }

  function formatPaymentCurrency(rupees, currency = "INR") {
    const value = Number(rupees) || 0;
    const options = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    if (currency === "BRL") return `R$${value.toLocaleString("pt-BR", options)}`;
    return `₹${value.toLocaleString("en-IN", options)}`;
  }

  function paymentChannelSettingsForRoute(route = selectedComposerRoute(selectedConversation())) {
    const channelId = String(route?.channelId || "").trim();
    const channel = channelId ? channelFor(channelId) : null;
    return normalizeWhatsAppPaymentSettings(channel?.config?.paymentSettings || {}, channelId);
  }

  function paymentProductCatalogue(route = selectedComposerRoute(selectedConversation())) {
    return paymentChannelSettingsForRoute(route).products;
  }

  function paymentProductById(productId, route = selectedComposerRoute(selectedConversation())) {
    return paymentProductCatalogue(route).find((item) => item.id === productId) || null;
  }

  function paymentTemplateContext(values = paymentFormValues(), conversation = selectedConversation(), route = selectedComposerRoute(conversation)) {
    const contact = conversation ? contactFor(conversation) : null;
    const fullName = String(contact?.displayName || conversation?.subject || "").trim();
    const firstName = fullName.split(/\s+/).filter(Boolean)[0] || fullName;
    const phone = String(contact?.phone || contact?.channelProfileId || "").trim();
    const currency = values.currency || "INR";
    return {
      "contact.name": fullName,
      "contact.first_name": firstName,
      "contact.company": String(contact?.company || "").trim(),
      "contact.phone": phone,
      "payment.order_id": String($("paymentOrderId")?.value || "").trim(),
      "payment.item_name": values.itemName || "",
      "payment.amount": values.amount == null ? "" : formatPaymentCurrency(values.amount, currency),
      "payment.tax": values.tax == null ? "" : formatPaymentCurrency(values.tax, currency),
      "payment.quantity": values.quantity == null ? "" : String(values.quantity),
      "payment.total": values.total == null ? "" : formatPaymentCurrency(values.total, currency),
      "payment.currency": currency,
      "channel.name": String(channelFor(route?.channelId || "").name || "").trim(),
    };
  }

  function renderPaymentMessageTemplate(template, values = paymentFormValues(), conversation = selectedConversation(), route = selectedComposerRoute(conversation)) {
    const context = paymentTemplateContext(values, conversation, route);
    return String(template || "").replace(/\{\{\s*([a-z0-9_.-]+)\s*\}\}/gi, (match, key) => {
      const value = context[key];
      return value !== undefined && value !== null && value !== "" ? String(value) : match;
    });
  }

  function paymentProductByLabel(label, route = selectedComposerRoute(selectedConversation())) {
    const needle = String(label || "").trim().toLocaleLowerCase();
    if (!needle) return null;
    return paymentProductCatalogue(route).find((item) => String(item.label || "").trim().toLocaleLowerCase() === needle) || null;
  }

  function paymentProductOptionPairs(route = selectedComposerRoute(selectedConversation())) {
    return paymentProductCatalogue(route).map((product) => [product.id, product.label]);
  }

  function populatePaymentProductOptions(route = selectedComposerRoute(selectedConversation()), { query = "", open = false } = {}) {
    const input = $("paymentItemName");
    const menu = $("paymentProductOptions");
    if (!input || !menu) return;
    const selectedId = String(input.dataset.selectedProductId || "").trim();
    const options = paymentProductOptionPairs(route);
    const needle = String(query || "").trim().toLocaleLowerCase();
    const matchedCount = options.filter(([value, label]) => value && (!needle || String(label).toLocaleLowerCase().includes(needle))).length;
    if (!matchedCount) {
      // Typing a new product should not show an empty "No matching options" menu.
      menu.replaceChildren();
      setSearchableComboboxOpen(input, menu, false);
      return;
    }
    searchableComboboxOptions(menu, options, query, selectedId);
    if (open) setSearchableComboboxOpen(input, menu, true);
  }

  function selectPaymentFieldText(field) {
    if (!field || field.disabled || field.readOnly) return;
    try { field.select(); } catch {}
  }

  function closePaymentProductMenu() {
    const input = $("paymentItemName");
    const menu = $("paymentProductOptions");
    if (!input || !menu || menu.hidden) return;
    setSearchableComboboxOpen(input, menu, false);
  }

  function syncPaymentProductClearVisibility() {
    const combo = $("paymentProductCombobox");
    const input = $("paymentItemName");
    const clear = $("paymentProductClear");
    if (!combo || !input || !clear) return;
    const show = Boolean(combo.contains(document.activeElement) && String(input.value || "").trim());
    combo.classList.toggle("is-clearable", show);
    clear.hidden = !show;
  }

  function applyPaymentProductFields(product, { forceBody = false } = {}) {
    const quantityInput = $("paymentQuantity");
    const taxInput = $("paymentTax");
    const amountInput = $("paymentAmount");
    if (!product) return;
    if (amountInput && (!String(amountInput.value || "").trim() || forceBody)) amountInput.value = product.amount || "0.00";
    if (quantityInput) quantityInput.value = String(product.quantity || 1);
    if (taxInput) taxInput.value = String(product.tax || "0");
  }

  function choosePaymentProduct(productId, label, route = selectedComposerRoute(selectedConversation()), { forceBody = true } = {}) {
    const input = $("paymentItemName");
    const menu = $("paymentProductOptions");
    if (input) {
      input.value = label;
      input.dataset.selectedLabel = label;
      input.dataset.selectedProductId = productId;
      input.readOnly = false;
    }
    setSearchableComboboxOpen(input, menu, false);
    applyPaymentProductFields(paymentProductById(productId, route), { forceBody });
    syncPaymentProductClearVisibility();
    syncPaymentFormDerivedFields({ forceBody });
  }

  function invalidatePaymentProductSelection(input) {
    if (!input || input.value === input.dataset.selectedLabel) return;
    delete input.dataset.selectedLabel;
    delete input.dataset.selectedProductId;
  }

  function applySelectedPaymentProduct(route = selectedComposerRoute(selectedConversation()), { forceBody = false, preferDefault = false } = {}) {
    const input = $("paymentItemName");
    const settings = paymentChannelSettingsForRoute(route);
    populatePaymentProductOptions(route, { open: false });
    if (preferDefault || !String(input?.value || "").trim()) {
      const defaultProduct = paymentProductById(settings.defaultProductId, route) || settings.products[0] || null;
      if (defaultProduct) {
        choosePaymentProduct(defaultProduct.id, defaultProduct.label, route, { forceBody });
        return;
      }
      if (input) {
        input.value = "Service Charge";
        delete input.dataset.selectedLabel;
        delete input.dataset.selectedProductId;
      }
      syncPaymentFormDerivedFields({ forceBody });
      return;
    }
    const matched = paymentProductByLabel(input.value, route);
    if (matched) {
      choosePaymentProduct(matched.id, matched.label, route, { forceBody });
      return;
    }
    if (input) {
      delete input.dataset.selectedLabel;
      delete input.dataset.selectedProductId;
    }
    syncPaymentFormDerivedFields({ forceBody });
  }

  function parsePaymentFormNumber(raw, { allowZero = false } = {}) {
    const text = String(raw ?? "").trim().replace(/,/g, "");
    if (!text) return null;
    if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
    const value = Number(text);
    if (!Number.isFinite(value) || value < 0 || (!allowZero && value <= 0)) return null;
    return value;
  }

  function paymentFormValues() {
    const amount = parsePaymentFormNumber($("paymentAmount")?.value);
    const tax = parsePaymentFormNumber($("paymentTax")?.value, { allowZero: true }) ?? 0;
    const quantityRaw = Number(String($("paymentQuantity")?.value || "1").trim());
    const quantity = Number.isInteger(quantityRaw) && quantityRaw >= 1 && quantityRaw <= 100 ? quantityRaw : null;
    const itemName = String($("paymentItemName")?.value || "Service Charge").trim() || "Service Charge";
    const currency = String($("paymentCurrency")?.value || "INR").trim().toUpperCase() || "INR";
    const total = amount != null && quantity != null ? (amount * quantity) + tax : null;
    return { amount, tax, quantity, itemName, total, currency };
  }

  function paymentDefaultBodyText(values = paymentFormValues(), conversation = selectedConversation(), route = selectedComposerRoute(conversation)) {
    const template = paymentChannelSettingsForRoute(route).messageTemplate || "Please pay {{payment.total}} for {{payment.item_name}}.";
    return renderPaymentMessageTemplate(template, values, conversation, route);
  }

  function syncPaymentFormDerivedFields({ forceBody = false } = {}) {
    const conversation = selectedConversation();
    const route = selectedComposerRoute(conversation);
    const values = paymentFormValues();
    const totalField = $("paymentTotal");
    if (totalField) totalField.value = values.total == null ? "—" : formatPaymentCurrency(values.total, values.currency);
    const body = $("paymentBodyText");
    if (body) {
      const nextBody = paymentDefaultBodyText(values, conversation, route);
      if (forceBody || !body.value.trim() || body.value === state.paymentAutoBodyText) {
        body.value = nextBody;
        state.paymentAutoBodyText = nextBody;
      }
    }
    syncPaymentSubmitState();
  }

  async function ensurePaymentChannelSettingsForRoute(route) {
    const channelId = String(route?.channelId || "").trim();
    if (!channelId) return paymentChannelSettingsForRoute(route);
    const channel = channelFor(channelId);
    const existing = normalizeWhatsAppPaymentSettings(channel?.config?.paymentSettings || {}, channelId);
    if (existing.products.length) return existing;
    try {
      const result = await state.api.getWhatsAppPaymentSettings(channelId);
      const settings = normalizeWhatsAppPaymentSettings(result?.item || {}, channelId);
      if (channel) {
        channel.config ||= {};
        channel.config.paymentSettings = clone(settings);
      }
      return settings;
    } catch {
      return existing;
    }
  }

  async function openPaymentDialog() {
    closeComposerMoreMenu();
    const conversation = selectedConversation();
    const route = selectedComposerRoute(conversation);
    if (!conversation || !isWhatsAppRoute(route)) {
      showToast("WhatsApp conversation required", "Payment requests can be sent from WhatsApp conversations only.", true);
      return;
    }
    if (!hasChatReplyAccess(conversation)) {
      showToast("Payment unavailable", "You do not have permission to reply in this conversation.", true);
      return;
    }
    const windowState = timedReplyWindow(conversation, route);
    if (!windowState.allowed) {
      showToast("Reply window closed", "Payment requests need an open WhatsApp customer-care window. Send a template first if needed.", true);
      return;
    }
    await ensurePaymentChannelSettingsForRoute(route);
    const form = $("paymentForm");
    form?.reset();
    if ($("paymentOrderId")) $("paymentOrderId").value = buildPaymentOrderId();
    if ($("paymentCurrency")) $("paymentCurrency").value = paymentChannelSettingsForRoute(route).currency || "INR";
    if ($("paymentItemName")) $("paymentItemName").value = "";
    if ($("paymentQuantity")) $("paymentQuantity").value = "1";
    if ($("paymentTax")) $("paymentTax").value = "0";
    if ($("paymentAmount")) $("paymentAmount").value = "";
    state.paymentAutoBodyText = "";
    state.paymentConversationId = conversation.conversationId;
    applySelectedPaymentProduct(route, { forceBody: true, preferDefault: true });
    $("paymentDialog").showModal();
    loadConversationPaymentConfigurations(conversation.conversationId);
  }

  async function loadConversationPaymentConfigurations(conversationId) {
    const status = $("paymentLoadStatus");
    const select = $("paymentConfigSelect");
    const submit = $("paymentSubmit");
    if (!status || !select || !submit) return;
    status.classList.remove("is-error");
    status.textContent = "Loading payment configurations from Meta…";
    select.disabled = true;
    submit.disabled = true;
    select.replaceChildren(new Option("Loading configurations…", ""));
    try {
      const conversation = state.conversations.find((item) => item.conversationId === conversationId);
      const route = selectedComposerRoute(conversation);
      const result = await state.api.getPaymentConfigurations(conversationId, route || {});
      if (state.paymentConversationId !== conversationId) return;
      const items = asItems(result?.items);
      state.paymentConfigurations = items;
      select.replaceChildren();
      if (!items.length) {
        select.append(new Option("No Active payment configurations", ""));
        status.textContent = result?.allCount
          ? "Meta returned payment configurations, but none are Active yet. Use an Active UPI VPA config, or finish Needs Testing for Razorpay/PayU/BillDesk/Zaakpay."
          : "No Active payment configurations on this WhatsApp Business Account. Add one in WhatsApp Manager → Payment configurations.";
        return;
      }
      select.append(new Option("Choose a configuration…", ""));
      for (const item of items) {
        const option = new Option(paymentConfigurationOptionLabel(item), item.configurationName);
        option.dataset.providerType = item.providerType || item.providerName || "";
        option.dataset.merchantVpa = item.merchantVpa || "";
        select.append(option);
      }
      select.disabled = false;
      const defaultConfigurationName = paymentChannelSettingsForRoute(route).defaultConfigurationName;
      if (defaultConfigurationName && items.some((item) => item.configurationName === defaultConfigurationName)) {
        select.value = defaultConfigurationName;
      }
      status.textContent = `${items.length} Active payment configuration${items.length === 1 ? "" : "s"} available.`;
      const refresh = element("button", "inline-retry", "Refresh");
      refresh.type = "button";
      refresh.dataset.action = "reload-payment-configs";
      status.append(document.createTextNode(" "), refresh);
      syncPaymentSubmitState();
    } catch (error) {
      if (state.paymentConversationId !== conversationId) return;
      status.classList.add("is-error");
      status.replaceChildren(document.createTextNode(`Payment configurations could not be loaded: ${error.message} `));
      const retry = element("button", "inline-retry", "Retry");
      retry.type = "button";
      retry.dataset.action = "reload-payment-configs";
      status.append(retry);
      select.replaceChildren(new Option("Configurations unavailable", ""));
    }
  }

  function syncPaymentSubmitState() {
    const submit = $("paymentSubmit");
    const select = $("paymentConfigSelect");
    if (!submit || !select) return;
    const values = paymentFormValues();
    const orderId = String($("paymentOrderId")?.value || "").trim();
    const bodyText = String($("paymentBodyText")?.value || "").trim();
    submit.disabled = !select.value
      || select.disabled
      || !orderId
      || values.amount == null
      || values.quantity == null
      || values.tax == null
      || !bodyText;
  }

  async function sendCurrentPaymentRequest(form) {
    const conversationId = state.paymentConversationId || selectedConversation()?.conversationId;
    if (!conversationId || !form) return;
    const conversation = state.conversations.find((item) => item.conversationId === conversationId);
    const route = selectedComposerRoute(conversation);
    const select = $("paymentConfigSelect");
    const selected = select?.selectedOptions?.[0];
    const configurationName = String(select?.value || "").trim();
    const providerType = String(selected?.dataset.providerType || "").trim();
    const referenceId = String($("paymentOrderId")?.value || "").trim();
    const amount = String($("paymentAmount")?.value || "").trim();
    const tax = String($("paymentTax")?.value || "0").trim() || "0";
    const currency = String($("paymentCurrency")?.value || "INR").trim().toUpperCase() || "INR";
    const quantity = String($("paymentQuantity")?.value || "1").trim() || "1";
    const itemName = String($("paymentItemName")?.value || "Service Charge").trim() || "Service Charge";
    const bodyText = String($("paymentBodyText")?.value || "").trim();
    if (!configurationName || !providerType) {
      showToast("Choose a configuration", "Select an Active Meta payment configuration first.", true);
      return;
    }
    if (!referenceId) {
      showToast("Order ID missing", "Refresh the payment dialog to generate a new order ID.", true);
      return;
    }
    if (!amount) {
      showToast("Enter an amount", "Amount in INR is required.", true);
      return;
    }
    if (!bodyText) {
      showToast("Enter a message", "WhatsApp payment body text is required.", true);
      return;
    }
    const submit = $("paymentSubmit");
    const previous = submit.textContent;
    submit.disabled = true;
    submit.textContent = "Sending…";
    try {
      const result = await state.api.sendPaymentRequest(conversationId, {
        configurationName,
        providerType,
        amount,
        tax,
        currency,
        quantity: Number(quantity),
        itemName,
        bodyText,
        referenceId,
      }, route || {});
      const fallback = `Payment request · ${itemName}`;
      const message = normalizeMessage(result.item || result.message || {
        text: fallback,
        direction: "outbound",
        status: "pending",
        messageType: "payment_request",
        ...route,
      });
      upsertMessage(conversationId, message);
      if (conversation) {
        conversation.lastMessage = conversationMessagePreview(message) || fallback;
        conversation.lastMessageType = "payment_request";
        conversation.lastMessageAt = message.timestamp;
      }
      closePaymentDialog();
      upsertRenderedMessage(message, conversationId);
      applyLocalAssignment(conversation, result.assignment);
      renderConversationList();
      showToast("Payment request sent", message.text || "The WhatsApp payment request is on its way.");
    } catch (error) {
      showToast("Payment request failed", error.message, true);
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = previous;
        syncPaymentSubmitState();
      }
    }
  }

  function renderTemplateComposerPreview() {
    const section = $("templateMessagePreview");
    const host = $("templatePreviewContent");
    const hidden = $("templatePreviewText");
    if (!section || !host || !hidden) return null;
    revokeTemplatePreviewUrl();
    host.replaceChildren();
    const model = templateComposerModel();
    section.hidden = !model;
    hidden.value = model?.text || "";
    if (!model) return null;
    if (model.media) {
      if (model.media.type === "image" && model.media.previewUrl) {
        const image = document.createElement("img");
        image.className = "template-preview-media";
        image.src = model.media.previewUrl;
        image.alt = model.media.name;
        image.referrerPolicy = "no-referrer";
        image.loading = "lazy";
        host.append(image);
      } else if (model.media.type === "video" && model.media.previewUrl) {
        const video = document.createElement("video");
        video.className = "template-preview-media";
        video.src = model.media.previewUrl;
        video.controls = true;
        video.preload = "metadata";
        video.referrerPolicy = "no-referrer";
        host.append(video);
      } else {
        host.append(element("div", "template-preview-document", model.media.name));
      }
      if (model.media.temporary) host.dataset.temporaryUrl = model.media.previewUrl;
    }
    if (model.location) host.append(element("div", "template-preview-location", `📍 ${model.location}`));
    if (model.header) host.append(element("strong", "template-preview-header", model.header));
    if (model.body) host.append(element("p", "template-preview-body", model.body));
    if (model.footer) host.append(element("small", "template-preview-footer", model.footer));
    model.buttons.forEach((button) => {
      const action = element("span", "template-preview-action");
      action.append(element("strong", "", button.text));
      if (button.url) action.append(element("small", "", button.url));
      host.append(action);
    });
    return model;
  }

  function templateSearchText(template) {
    const parts = [template.name, template.category, template.status, template.language?.code || template.language];
    asItems(template.components).forEach((component) => {
      parts.push(component.type, component.text, component.format);
      asItems(component.buttons).forEach((button) => parts.push(button.text, button.type));
    });
    return parts.filter(Boolean).join(" ").toLocaleLowerCase();
  }

  function templateOptionLabel(template) {
    const language = template.language?.code || template.language || "";
    return `${template.name}${language ? ` · ${language}` : ""}`;
  }

  function templateConversationCacheKey(conversationId) {
    const conversation = state.conversations.find((item) => item.conversationId === conversationId);
    return `${conversationId || ""}|${conversationRouteKey(selectedComposerRoute(conversation) || {})}`;
  }

  function chooseTemplateOption(value, label) {
    const select = $("templateSelect");
    const search = $("templateSearch");
    const menu = $("templateOptions");
    select.value = value;
    search.value = label;
    search.dataset.selectedLabel = label;
    setSearchableComboboxOpen(search, menu, false);
    $("templateSubmit").disabled = !value;
    renderTemplateVariables();
  }

  function invalidateTemplateSelection(input) {
    const select = $("templateSelect");
    if (!input || input.value === input.dataset.selectedLabel) return;
    select.value = "";
    delete input.dataset.selectedLabel;
    $("templateSubmit").disabled = true;
    renderTemplateVariables();
  }

  function renderTemplateSelectOptions(query = "", { open = true } = {}) {
    const select = $("templateSelect");
    const search = $("templateSearch");
    const menu = $("templateOptions");
    const templates = state.templatesByConversation.get(templateConversationCacheKey(state.templateConversationId)) || [];
    const selected = select.value;
    const needle = String(query || "").trim().toLocaleLowerCase();
    const filtered = templates.filter((template) => !needle || templateSearchText(template).includes(needle));
    const options = filtered.map((template) => [template._selectionKey, templateOptionLabel(template)]);
    searchableComboboxOptions(menu, options, "", selected);
    const selectedTemplate = templates.find((template) => template._selectionKey === selected);
    if (selectedTemplate) {
      const label = templateOptionLabel(selectedTemplate);
      search.dataset.selectedLabel = label;
    }
    search.disabled = !templates.length;
    $("templateSubmit").disabled = !selected;
    setSearchableComboboxOpen(search, menu, open && !search.disabled);
  }

  async function loadConversationTemplates(conversationId, { refresh = false } = {}) {
    const select = $("templateSelect");
    const search = $("templateSearch");
    const status = $("templateLoadStatus");
    const submit = $("templateSubmit");
    select.disabled = true;
    select.value = "";
    search.disabled = true;
    search.value = "";
    delete search.dataset.selectedLabel;
    submit.disabled = true;
    status.hidden = false;
    status.classList.remove("is-error");
    status.textContent = "Loading approved templates from WhatsApp…";
    $("templateOptions").replaceChildren(element("span", "searchable-combobox-empty", "Loading templates…"));
    setSearchableComboboxOpen(search, $("templateOptions"), false);
    $("templateVariableFields").replaceChildren();
    $("templateSummary").hidden = true;
    try {
      const conversation = state.conversations.find((item) => item.conversationId === conversationId);
      const route = selectedComposerRoute(conversation);
      const cacheKey = `${conversationId}|${conversationRouteKey(route || {})}`;
      let templates = !refresh ? state.templatesByConversation.get(cacheKey) : null;
      if (!templates) {
        const result = await state.api.getTemplates(conversationId, route || {});
        templates = asItems(result).filter((template) => !template.status || String(template.status).toUpperCase() === "APPROVED");
        templates = templates.map((template, index) => ({
          ...template,
          _selectionKey: `${template.templateId || template.name || index}::${template.language?.code || template.language || ""}::${index}`,
        }));
        state.templatesByConversation.set(cacheKey, templates);
      }
      if (state.templateConversationId !== conversationId) return;
      renderTemplateSelectOptions("", { open: false });
      search.disabled = !templates.length;
      submit.disabled = true;
      status.textContent = templates.length
        ? `${templates.length} approved template${templates.length === 1 ? "" : "s"} available.`
        : "No approved templates are available for this WhatsApp connection.";
      status.append(document.createTextNode(" "));
      const refreshButton = element("button", "inline-retry", "Refresh");
      refreshButton.type = "button";
      refreshButton.dataset.action = "reload-templates";
      status.append(refreshButton);
      if (templates.length) search.focus();
    } catch (error) {
      if (state.templateConversationId !== conversationId) return;
      status.classList.add("is-error");
      status.replaceChildren(document.createTextNode(`Templates could not be loaded: ${error.message} `));
      const retry = element("button", "inline-retry", "Retry");
      retry.type = "button";
      retry.dataset.action = "reload-templates";
      status.append(retry);
      $("templateOptions").replaceChildren(element("span", "searchable-combobox-empty", "Templates unavailable"));
      setSearchableComboboxOpen(search, $("templateOptions"), false);
      search.disabled = true;
    }
  }

  function openTemplateDialog() {
    const conversation = selectedConversation();
    const route = selectedComposerRoute(conversation);
    if (!conversation || !isWhatsAppRoute(route)) {
      showToast("WhatsApp conversation required", "Templates can currently be sent from WhatsApp conversations only.", true);
      return;
    }
    const form = $("templateForm");
    form.reset();
    $("templateSearch").value = "";
    delete $("templateSearch").dataset.selectedLabel;
    $("templateSelect").value = "";
    state.templateConversationId = conversation.conversationId;
    $("templateDialog").showModal();
    loadWhatsAppTemplateMappings().catch(() => {});
    loadConversationTemplates(conversation.conversationId);
  }

  function openNoteDialog() {
    const conversation = selectedConversation();
    if (!conversation) {
      showToast("Choose a conversation", "Open a chat before adding an internal note.", true);
      return;
    }
    if (!hasChatReplyAccess(conversation)) {
      showToast("Notes unavailable", "You do not have permission to add notes in this conversation.", true);
      return;
    }
    const form = $("noteForm");
    form?.reset();
    $("noteDialog")?.showModal();
    requestAnimationFrame(() => $("noteInput")?.focus());
  }

  function closeNoteDialog() {
    $("noteDialog")?.close();
  }

  async function saveConversationNote(form) {
    const conversation = selectedConversation();
    if (!conversation) return;
    if (!hasChatReplyAccess(conversation)) {
      showToast("Notes unavailable", "You do not have permission to add notes in this conversation.", true);
      return;
    }
    const text = String(new FormData(form).get("text") || $("noteInput")?.value || "").trim();
    if (!text) {
      showToast("Note required", "Write a note before saving.", true);
      return;
    }
    const submit = $("noteSubmit");
    if (submit) submit.disabled = true;
    try {
      const result = await state.api.addNote(conversation.conversationId, text);
      const message = normalizeMessage(result.message || result.item || result);
      upsertMessage(conversation.conversationId, message);
      upsertRenderedMessage(message, conversation.conversationId);
      closeNoteDialog();
      showToast("Note saved", "Only your team can see this note.");
    } catch (error) {
      showToast("Note was not saved", error.message, true);
    } finally {
      if (submit) submit.disabled = false;
    }
  }

  async function sendCurrentTemplate(form) {
    const conversation = selectedConversation();
    const route = selectedComposerRoute(conversation);
    if (!conversation || !isWhatsAppRoute(route)) return;
    const template = currentTemplate();
    if (!template) {
      showToast("Choose a template", "Select an approved template before sending.", true);
      return;
    }
    const name = String(template.name || "").trim();
    const languageCode = String(template.language?.code || template.language || "").trim();
    if (!name || !languageCode) return;
    const descriptors = templateVariableDescriptors(template);
    const resolvedDescriptors = [];
    for (const descriptor of descriptors) {
      const row = $("templateVariableFields").querySelector(`[data-variable-id="${CSS.escape(descriptor.id)}"]`);
      const source = row?.querySelector(".template-source-select")?.value || "";
      const manual = row?.querySelector(".template-manual-value")?.value?.trim() || "";
      if (!source) {
        showToast("Choose a template source", `Choose a contact field or manual entry for ${descriptor.label}.`, true);
        row?.querySelector(".template-source-combobox-input")?.focus();
        return;
      }
      const file = descriptor.kind === "media" && source === "upload"
        ? row?.querySelector(".template-media-file")?.files?.[0] || null : null;
      const value = descriptor.kind === "media"
        ? (source === "upload" ? file?.name || "" : manual)
        : source === "manual" ? manual : templateSourceValue(source, conversation);
      if (!value) {
        showToast("Template value required", `${descriptor.label} does not have a value. Choose another source or enter it manually.`, true);
        row?.querySelector(source === "upload" ? ".template-media-file" : source === "manual" || source === "url"
          ? ".template-manual-value" : ".template-source-combobox-input")?.focus();
        return;
      }
      resolvedDescriptors.push({ descriptor, row, source, value, file });
    }
    const previewText = String(renderTemplateComposerPreview()?.text || "").trim();
    const submit = $("templateSubmit");
    submit.disabled = true;
    submit.textContent = "Sending…";
    clearUnreadMarkerAfterOutbound({ direction: "outbound" }, conversation.conversationId);
    try {
      const componentMap = new Map();
      let mediaPreview = null;
      for (const resolved of resolvedDescriptors) {
        const { descriptor, row, source, value, file } = resolved;
      let key = descriptor.componentType;
      if (descriptor.componentType === "button") key = `button:${descriptor.buttonIndex}`;
      if (!componentMap.has(key)) componentMap.set(key, descriptor.componentType === "button"
        ? { type: "button", sub_type: descriptor.subType, index: String(descriptor.buttonIndex), parameters: [] }
        : { type: descriptor.componentType, parameters: [] });
      const component = componentMap.get(key);
      if (descriptor.kind === "media") {
          if (source === "upload") {
            const mediaForm = new FormData();
            mediaForm.append("file", file, file.name);
            mediaForm.append("type", descriptor.mediaType);
            if (route?.channelId) mediaForm.append("channelId", route.channelId);
            if (route?.identityId) mediaForm.append("identityId", route.identityId);
            const uploaded = await state.api.uploadTemplateMedia(conversation.conversationId, mediaForm);
            component.parameters.push({ type: descriptor.mediaType, [descriptor.mediaType]: { id: uploaded.mediaId } });
            mediaPreview = {
              filename: uploaded.filename || file.name,
              mimeType: uploaded.mimeType || file.type || "",
              size: Number(uploaded.size || file.size || 0)
            };
          } else {
            component.parameters.push({ type: descriptor.mediaType, [descriptor.mediaType]: { link: value } });
          }
      } else if (descriptor.kind === "location") {
        const [coordinates, name = "", address = ""] = value.split("|").map((part) => part.trim());
        const [latitude, longitude] = coordinates.split(",").map((part) => Number(part.trim()));
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          showToast("Location is invalid", "Enter latitude and longitude separated by a comma, followed by optional name and address.", true);
            row?.querySelector(".template-manual-value")?.focus();
          return;
        }
        component.parameters.push({ type: "location", location: { latitude, longitude, ...(name ? { name } : {}), ...(address ? { address } : {}) } });
      } else {
        const parameter = { type: "text", text: value };
        if (descriptor.parameterName) parameter.parameter_name = descriptor.parameterName;
        component.parameters.push(parameter);
      }
      }
      const request = { name, language: { code: languageCode }, previewText };
      if (componentMap.size) request.components = [...componentMap.values()];
      if (mediaPreview) request.mediaPreview = mediaPreview;
      const result = await state.api.sendTemplate(conversation.conversationId, request, route || {});
      const fallback = previewText || `Template: ${name}`;
      const message = normalizeMessage(result.item || result.message || { text: fallback, direction: "outbound", status: "pending", messageType: "template", ...route });
      upsertMessage(conversation.conversationId, message);
      conversation.lastMessage = conversationMessagePreview(message) || fallback;
      conversation.lastMessageType = "template";
      conversation.lastMessageAt = message.timestamp;
      closeTemplateDialog();
      upsertRenderedMessage(message, conversation.conversationId);
      applyLocalAssignment(conversation, result.assignment);
      renderConversationList();
      showToast("Template queued", `${name} is being sent through WhatsApp.`);
    } catch (error) {
      showToast("Template was not sent", error.message, true);
    } finally {
      submit.disabled = false;
      submit.textContent = "Send template";
    }
  }

  function attachmentSizeLimit(file, conversation = selectedConversation()) {
    if (isWhatsAppConversation(conversation) && String(file?.type || "").startsWith("image/")) {
      return 5 * 1024 * 1024;
    }
    return 16 * 1024 * 1024;
  }

  function formatFileSize(bytes) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function queueCurrentAttachments(fileList) {
    const conversation = selectedConversation();
    const status = $("attachmentStatus");
    const files = [...(fileList || [])];
    if (!conversation || !files.length) return;
    if (!supportsChatAttachments(conversation)) {
      showToast("Attachments unavailable", "File sending is currently available for WhatsApp, Telegram, Messenger, and Instagram conversations.", true);
      return;
    }
    {
      const route = selectedComposerRoute(conversation);
      const windowState = timedReplyWindow(conversation, route);
      if (isTimedReplyRoute(route) && !windowState.allowed) {
        renderComposerState();
        const providerLabel = windowState.providerLabel || timedReplyProviderLabel(route);
        showToast(
          isWhatsAppRoute(route) ? "Use a WhatsApp template" : `${providerLabel} window closed`,
          isWhatsAppRoute(route)
            ? "Attachments cannot be sent after the 24-hour reply window closes."
            : `Attachments cannot be sent after the ${providerLabel} 24-hour messaging window closes.`,
          true
        );
        return;
      }
    }
    const queue = state.pendingAttachments.get(conversation.conversationId) || [];
    for (const file of files) {
      if (isWhatsAppConversation(conversation) && file.type === "image/webp") {
        showToast("WhatsApp image type not supported", `${file.name} must be converted to JPEG or PNG before sending.`, true);
        continue;
      }
      const limit = attachmentSizeLimit(file, conversation);
      if (!file.size || file.size > limit) {
        showToast(file.size ? "File is too large" : "Empty file skipped",
          file.size ? `${file.name} is ${formatFileSize(file.size)}. The limit is ${formatFileSize(limit)}.` : `${file.name} is empty.`, true);
        continue;
      }
      const previewUrl = file.type.startsWith("image/") || file.type.startsWith("video/") ? URL.createObjectURL(file) : "";
      queue.push({ id: crypto.randomUUID?.() || `attachment-${Date.now()}-${Math.random()}`, file, previewUrl });
    }
    state.pendingAttachments.set(conversation.conversationId, queue);
    $("attachmentInput").value = "";
    status.hidden = true;
    renderAttachmentQueue();
    $("messageInput").focus();
  }

  function removeQueuedAttachment(attachmentId) {
    const conversation = selectedConversation();
    if (!conversation) return;
    const queue = currentAttachmentQueue(conversation);
    const index = queue.findIndex((item) => item.id === attachmentId);
    if (index < 0) return;
    const [removed] = queue.splice(index, 1);
    if (removed.previewUrl) URL.revokeObjectURL(removed.previewUrl);
    if (queue.length) state.pendingAttachments.set(conversation.conversationId, queue);
    else state.pendingAttachments.delete(conversation.conversationId);
    renderAttachmentQueue();
  }

  function discardAttachmentQueue(conversationId) {
    if (!conversationId) return;
    const queue = state.pendingAttachments.get(conversationId) || [];
    queue.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    state.pendingAttachments.delete(conversationId);
  }

  async function sendQueuedAttachments(conversation, caption) {
    const queue = currentAttachmentQueue(conversation);
    const status = $("attachmentStatus");
    const input = $("messageInput");
    if (!queue.length) return;
    if (caption.length > 1024) {
      showToast("Caption is too long", "Attachment captions can contain up to 1,024 characters. Shorten the message or send it separately.", true);
      return;
    }
    const stillSelected = () => state.selectedConversationId === conversation.conversationId;
    if (stillSelected()) {
      $("sendButton").disabled = true;
      $("attachmentButton").disabled = true;
      status.hidden = false;
      status.classList.remove("is-error");
    }
    let sent = 0;
    const replyToMessageId = state.replyingTo?.conversationId === conversation.conversationId
      ? state.replyingTo.messageId : "";
    const route = selectedComposerRoute(conversation);
    clearUnreadMarkerAfterOutbound({ direction: "outbound" }, conversation.conversationId);
    try {
      while (queue.length) {
        const item = queue[0];
        if (stillSelected()) status.textContent = `Sending ${sent + 1} of ${sent + queue.length}: ${item.file.name}…`;
        const formData = new FormData();
        formData.append("file", item.file, item.file.name);
        if (sent === 0 && caption) formData.append("caption", caption);
        if (sent === 0 && replyToMessageId) formData.append("replyToMessageId", replyToMessageId);
        if (route?.channelId) formData.append("channelId", route.channelId);
        if (route?.identityId) formData.append("identityId", route.identityId);
        const result = await state.api.sendAttachment(conversation.conversationId, formData);
        const fallback = sent === 0 && caption ? caption : `[Attachment: ${item.file.name}]`;
        const message = normalizeMessage(result.item || { text: fallback, direction: "outbound", status: "pending", messageType: "document", ...route });
        // Always keep the local object URL for the open session. Messenger CDN /
        // Cache-API previews can fail even after the provider accepts the file.
        if (item.previewUrl) {
          message.attachment = {
            ...(message.attachment || {}),
            available: true,
            external: true,
            url: item.previewUrl,
            localPreview: true,
          };
        }
        upsertMessage(conversation.conversationId, message);
        conversation.lastMessage = conversationMessagePreview(message) || fallback;
        conversation.lastMessageType = String(message.messageType || "document").toLocaleLowerCase();
        conversation.lastMessageAt = message.timestamp;
        if (stillSelected()) upsertRenderedMessage(message, conversation.conversationId);
        applyLocalAssignment(conversation, result.assignment, { renderList: false });
        queue.shift();
        sent++;
        if (sent === 1 && replyToMessageId && stillSelected()) clearReplyTarget();
        if (sent === 1 && caption && stillSelected() && input.value.trim() === caption) {
          input.value = "";
          resizeComposer();
        }
        if (stillSelected()) renderAttachmentQueue();
      }
      state.pendingAttachments.delete(conversation.conversationId);
      state.composerDrafts.delete(conversation.conversationId);
      if (stillSelected()) {
        status.textContent = `${sent} file${sent === 1 ? "" : "s"} sent`;
        setTimeout(() => { if (stillSelected()) status.hidden = true; }, 3500);
      }
      renderConversationList();
    } catch (error) {
      state.pendingAttachments.set(conversation.conversationId, queue);
      if (stillSelected()) {
        status.classList.add("is-error");
        status.textContent = `${sent ? `${sent} sent; ` : ""}${queue.length} not sent: ${error.message}`;
      }
      showToast("Attachment sending stopped", `${error.message} Remaining files are still ready to send.`, true);
      renderConversationList();
    } finally {
      renderComposerState();
      if (stillSelected() && !input.disabled) input.focus();
    }
  }

  async function uploadCurrentAttachment(file) {
    // Backward-compatible entry point retained for integrations that dispatch a single File.
    queueCurrentAttachments(file ? [file] : []);
  }

  function upsertMessage(conversationId, message) {
    const messages = state.messages.get(conversationId) || [];
    const index = messages.findIndex((item) => item.messageId === message.messageId);
    if (index >= 0) {
      const existing = messages[index];
      const merged = { ...existing, ...message };
      if (existing.direction === "outbound" || message.direction === "outbound") {
        merged.status = mergeOutboundMessageStatus(existing.status, message.status);
      }
      merged.statusHistory = mergeMessageStatusHistory(existing.statusHistory, message.statusHistory);
      const existingLocal = existing.attachment?.localPreview === true ? existing.attachment : null;
      const incomingAttachment = message.attachment && typeof message.attachment === "object" ? message.attachment : null;
      if (incomingAttachment?.available === true && incomingAttachment.localPreview !== true && existingLocal?.url) {
        try { URL.revokeObjectURL(existingLocal.url); } catch {}
        merged.attachment = incomingAttachment;
      } else if (existingLocal && (!incomingAttachment || incomingAttachment.available !== true)) {
        merged.attachment = existingLocal;
      }
      messages[index] = merged;
    }
    else messages.push(message);
    state.messages.set(conversationId, messages);
  }

  async function handleRealtimeEvent(event) {
    const type = event.type || event.event;
    if (type === "connected") {
      const reconnected = state.realtimeConnectedOnce;
      state.realtimeConnectedOnce = true;
      if (!state.loading && (reconnected || state.conversations.length)) await reconcileWorkspace();
      return;
    }
    if (type === "webhook.received") {
      // Current Workers already emitted granular message/status events. The aggregate
      // exists for metrics only; older Workers fall back to a silent reconciliation.
      if (!event.granular) await reconcileWorkspace();
      return;
    }
    if (type === "message.created" || type === "message.updated") {
      const rawMessage = event.message || event.item || event.data || {};
      let conversationId = String(event.conversationId || rawMessage.conversationId || event.item?.conversationId || "");
      if (!conversationId && rawMessage.messageId) {
        for (const [candidateId, messages] of state.messages.entries()) {
          if (messages.some((item) => item.messageId === String(rawMessage.messageId))) {
            conversationId = candidateId;
            break;
          }
        }
      }
      if (!conversationId) return;
      const cachedMessages = state.messages.get(conversationId);
      const existingMessage = (cachedMessages || []).find((item) => item.messageId === String(rawMessage.messageId || rawMessage.id || ""));
      if (!existingMessage && rawMessage.text === undefined && rawMessage.direction === undefined) {
        if (conversationId === state.selectedConversationId) await refreshMessages(conversationId);
        else if (type === "message.created") await reconcileWorkspace({ includeSelectedMessages: false });
        return;
      }
      const statusOnly = type === "message.updated" && Boolean(existingMessage)
        && rawMessage.status !== undefined && rawMessage.text === undefined && rawMessage.direction === undefined
        && rawMessage.attachment === undefined;
      const message = normalizeMessage({
        ...existingMessage,
        ...rawMessage,
        conversationId,
        // Status-only broadcasts omit senderName; never blank a known outbound label.
        senderName: rawMessage.senderName || existingMessage?.senderName || "",
        statusHistory: mergeMessageStatusHistory(existingMessage?.statusHistory, rawMessage.statusHistory),
      });
      const replyBecameAvailable = Boolean(existingMessage && !existingMessage.channelMessageId && message.channelMessageId);
      if (cachedMessages || conversationId === state.selectedConversationId) upsertMessage(conversationId, message);
      if (statusOnly) {
        if (conversationId === state.selectedConversationId) {
          if (replyBecameAvailable) upsertRenderedMessage(message, conversationId);
          else updateRenderedMessageStatus(message);
        }
        return;
      }
      const rawConversation = event.conversation && typeof event.conversation === "object" ? event.conversation : null;
      let conversation = state.conversations.find((item) => item.conversationId === conversationId);
      if (rawConversation) {
        const incomingConversation = normalizeConversation({ ...conversation, ...rawConversation, conversationId });
        const conversationIndex = state.conversations.findIndex((item) => item.conversationId === conversationId);
        if (conversationIndex >= 0) state.conversations[conversationIndex] = incomingConversation;
        else if (!inboxSearchActive()) state.conversations.unshift(incomingConversation);
        else upsertConversationDuringSearch(incomingConversation);
        conversation = state.conversations.find((item) => item.conversationId === conversationId) || (inboxSearchActive() ? null : incomingConversation);
      }
      if (conversation) {
        if (message.direction !== "internal") {
          conversation.lastMessageType = String(message.messageType || "text").toLocaleLowerCase();
          if (!rawConversation) {
            conversation.lastMessage = conversationMessagePreview(message) || messageDisplayText(message);
            conversation.lastMessageAt = message.timestamp;
          }
        }
        if (message.direction === "inbound") {
          conversation.freeformAllowed = true;
          conversation.replyWindowExpiresAt = new Date(new Date(message.timestamp).getTime() + 24 * 60 * 60 * 1000).toISOString();
          promoteInboundConversationRoute(conversation, message);
          if (isConversationActivelyViewed(conversationId)) {
            conversation.unreadCount = 0;
            state.api.updateConversation(conversationId, { markRead: true }).catch(() => {});
          } else if (!rawConversation) conversation.unreadCount += 1;
          if (type === "message.created" && !existingMessage) notifyInboundMessage(conversation, message);
        }
        markConversationRealtimeMutation(conversationId);
      }
      renderCounts();
      renderConversationList();
      if (conversationId === state.selectedConversationId) {
        if (state.messages.has(conversationId)) upsertRenderedMessage(message, conversationId);
        else await refreshMessages(conversationId);
      }
      return;
    }
    if (type === "conversation.assigned") {
      const rawConversation = event.conversation || event.item || event.data || {};
      const eventConversationId = String(event.conversationId || rawConversation.conversationId || rawConversation.id || "");
      const existing = state.conversations.find((item) => item.conversationId === eventConversationId);
      const incoming = normalizeConversation({
        ...existing,
        ...rawConversation,
        conversationId: eventConversationId || rawConversation.conversationId,
        assignedTo: event.assignedTo !== undefined ? event.assignedTo : rawConversation.assignedTo,
      });
      if (!incoming.conversationId) return;
      const index = state.conversations.findIndex((item) => item.conversationId === incoming.conversationId);
      if (index >= 0) state.conversations[index] = { ...state.conversations[index], ...incoming };
      else if (!inboxSearchActive()) state.conversations.unshift(incoming);
      else upsertConversationDuringSearch(incoming);
      markConversationRealtimeMutation(incoming.conversationId);
      if (!event.assignmentSilent) notifyAssignmentToCurrentUser(incoming);
      renderCounts();
      renderConversationList();
      if (incoming.conversationId === state.selectedConversationId) {
        renderSelectedConversation({ preserveScroll: true, renderThread: false });
      }
      return;
    }
    if (type === "conversation.updated" || type === "conversation.created") {
      const rawConversation = event.conversation || event.item || event.data || {};
      const eventConversationId = String(event.conversationId || rawConversation.conversationId || rawConversation.id || "");
      const existing = state.conversations.find((item) => item.conversationId === eventConversationId);
      if (!rawConversation.subject && !rawConversation.status && rawConversation.assignedTo === undefined) {
        await reconcileWorkspace();
        return;
      }
      const incoming = normalizeConversation({ ...existing, ...rawConversation });
      if (!incoming.conversationId) return;
      const index = state.conversations.findIndex((item) => item.conversationId === incoming.conversationId);
      if (index >= 0) state.conversations[index] = { ...state.conversations[index], ...incoming };
      else if (!inboxSearchActive()) state.conversations.unshift(incoming);
      else upsertConversationDuringSearch(incoming);
      markConversationRealtimeMutation(incoming.conversationId);
      if (incoming.conversationId === state.selectedConversationId && ["pending", "closed"].includes(incoming.status)) {
        // Keep the chat open while a local status toast is anchored under the dropdown.
        if (conversationStatusDeferClearId === incoming.conversationId) {
          renderCounts();
          renderConversationList();
        } else {
          clearSelectedConversation();
        }
      } else {
        renderCounts();
        renderConversationList();
        if (incoming.conversationId === state.selectedConversationId) {
          renderSelectedConversation({ preserveScroll: true, renderThread: false });
        }
      }
      return;
    }
    if (type === "conversation.deleted") {
      const conversationId = String(event.conversationId || event.id || "");
      if (!conversationId) return;
      state.messages.delete(conversationId);
      state.conversationRevisions.delete(conversationId);
      state.conversations = state.conversations.filter((conversation) => conversation.conversationId !== conversationId);
      if (conversationId === state.selectedConversationId) clearSelectedConversation();
      else {
        renderCounts();
        renderConversationList();
      }
      return;
    }
    if (type === "contact.updated") {
      const selectedContactId = state.selectedContactId;
      await reconcileWorkspace();
      if (selectedContactId && state.contacts.some((contact) => contact.contactId === selectedContactId)) {
        await selectContact(selectedContactId);
      }
      return;
    }
    if (type === "contact.deleted") {
      const contactId = String(event.contactId || event.id || "");
      if (!contactId) return;
      const conversationIds = new Set([
        ...asItems(event.conversationIds).map(String),
        ...state.conversations.filter((conversation) => conversation.contactId === contactId)
          .map((conversation) => conversation.conversationId),
      ]);
      conversationIds.forEach((conversationId) => {
        state.messages.delete(conversationId);
        state.conversationRevisions.delete(conversationId);
      });
      state.contacts = state.contacts.filter((contact) => contact.contactId !== contactId);
      state.conversations = state.conversations.filter((conversation) => !conversationIds.has(conversation.conversationId));
      if (contactId === state.selectedContactId) closeContactEditor();
      if (conversationIds.has(state.selectedConversationId)) clearSelectedConversation();
      else {
        renderCounts();
        renderContacts();
        renderConversationList();
      }
      return;
    }
    if (type === "platform.notification") {
      const membershipId = String(state.currentUser?.membershipId || "");
      const targets = Array.isArray(event.membershipIds) ? event.membershipIds.map(String) : [];
      if (targets.length && membershipId && !targets.includes(membershipId)) return;
      const note = event.notification || {};
      const notificationId = String(note.notificationId || "");
      if (!notificationId) {
        await loadPlatformNotifications();
        return;
      }
      const existing = state.platformNotifications.find((item) => item.notificationId === notificationId);
      if (!existing) {
        state.platformNotifications.unshift({
          notificationId,
          title: note.title || "Notification",
          body: note.body || "",
          linkUrl: note.linkUrl || "",
          deliveredAt: note.createdAt || new Date().toISOString(),
          sentAt: note.createdAt || new Date().toISOString(),
          readAt: "",
          unread: true
        });
        state.platformNotificationUnread += 1;
        renderPlatformNotifications();
      } else {
        await loadPlatformNotifications();
      }
      return;
    }
    if (type === "workspace.updated") {
      const workspace = event.workspace || event.item || event.data;
      if (workspace && typeof workspace === "object") {
        state.workspaceProfile = normalizeWorkspaceProfile(workspace);
        state.workspaceProfileLoaded = true;
        if (state.route === "workspace") renderWorkspaceProfile();
        else updateWorkspaceIdentity(state.workspaceProfile);
      } else {
        await loadWorkspaceProfile({ force: true });
      }
      return;
    }
    if (type === "campaign.updated") {
      const campaign = event.campaign || event.item;
      if (campaign?.campaignId) upsertCampaignItem(campaign);
      if (state.route === "campaigns" && state.campaigns.mode === "history") {
        if (state.campaigns.expandedId === campaign?.campaignId) {
          loadCampaignDetail(campaign.campaignId).catch(() => {});
        } else {
          renderCampaignHistory();
        }
      }
      return;
    }
    if (["channel.updated", "channel.deleted", "bootstrap.changed"].includes(type)) {
      state.whatsappTemplatesLoaded = false;
      await reconcileWorkspace();
      if (state.route === "whatsapp-templates") await loadWhatsAppTemplateLibrary({ refresh: true });
    }
  }

  function isIosDevice() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function isStandaloneApp() {
    return window.matchMedia?.("(display-mode: standalone)")?.matches || navigator.standalone === true;
  }

  function notificationSupport() {
    return typeof window.Notification !== "undefined" && "serviceWorker" in navigator;
  }

  function backgroundPushSupport() {
    return notificationSupport() && "PushManager" in window;
  }

  async function ensureServiceWorkerRegistration() {
    if (!("serviceWorker" in navigator)) return null;
    if (state.serviceWorkerRegistration?.active) return state.serviceWorkerRegistration;
    await navigator.serviceWorker.register(SERVICE_WORKER_URL, { scope: "/" });
    state.serviceWorkerRegistration = await navigator.serviceWorker.ready;
    return state.serviceWorkerRegistration;
  }

  function pushDeviceId() {
    const saved = localStorage.getItem(PUSH_DEVICE_KEY) || "";
    if (/^[A-Za-z0-9_-]{16,100}$/.test(saved)) return saved;
    const generated = crypto.randomUUID();
    localStorage.setItem(PUSH_DEVICE_KEY, generated);
    return generated;
  }

  function applicationServerKey(value) {
    const padding = "=".repeat((4 - (value.length % 4)) % 4);
    const decoded = atob(`${value}${padding}`.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(decoded, (character) => character.charCodeAt(0));
  }

  function subscriptionUsesKey(subscription, expected) {
    const current = subscription?.options?.applicationServerKey;
    if (!current) return false;
    const bytes = new Uint8Array(current);
    return bytes.length === expected.length && bytes.every((value, index) => value === expected[index]);
  }

  async function loadPushConfiguration() {
    if (!state.api || state.api.recoveryToken) {
      state.pushConfig = { available: false, publicKey: "" };
      return state.pushConfig;
    }
    try {
      state.pushConfig = await state.api.getPushConfig();
      state.pushConfigError = false;
    } catch {
      state.pushConfigError = true;
      state.pushConfig = { available: false, publicKey: "" };
    }
    renderNotificationSetting();
    return state.pushConfig;
  }

  async function subscribeBrowserPush() {
    if (!backgroundPushSupport()) throw new Error("This browser does not support background Web Push.");
    const config = state.pushConfig || await loadPushConfiguration();
    if (!config?.available || !config.publicKey) throw new Error("Background Web Push is not configured on the server.");
    const registration = await ensureServiceWorkerRegistration();
    const expectedKey = applicationServerKey(config.publicKey);
    let subscription = await registration.pushManager.getSubscription();
    if (subscription && !subscriptionUsesKey(subscription, expectedKey)) {
      await subscription.unsubscribe();
      subscription = null;
    }
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: expectedKey });
    }
    if (!subscription?.endpoint) throw new Error("Chrome did not create a Web Push subscription.");
    await state.api.savePushSubscription({ deviceId: pushDeviceId(), subscription: subscription.toJSON() });
    state.pushSubscriptionReady = true;
    return registration;
  }

  async function removeBrowserPushSubscription() {
    state.pushSubscriptionReady = false;
    let subscription = null;
    try {
      const registration = await ensureServiceWorkerRegistration();
      subscription = await registration?.pushManager?.getSubscription();
    } catch { /* Continue with server cleanup. */ }
    await Promise.allSettled([
      state.api?.removePushSubscription?.({ deviceId: pushDeviceId() }),
      subscription?.unsubscribe?.()
    ]);
  }

  function androidPermissionHelp() {
    return "In Android Chrome, tap the site-controls icon beside the address bar, open Permissions, and allow Notifications. If Chrome itself is blocked, open Android Settings → Apps → Chrome → Notifications.";
  }

  function renderNotificationSetting() {
    const toggle = $("pushNotificationsToggle");
    const status = $("notificationPermissionStatus");
    if (!toggle || !status) return;
    if (isIosDevice() && !isStandaloneApp()) {
      toggle.checked = false;
      toggle.disabled = true;
      status.textContent = "Add Helixcer to your Home Screen, open it there, then enable notifications.";
      return;
    }
    if (!notificationSupport()) {
      toggle.checked = false;
      toggle.disabled = true;
      status.textContent = "Notifications are not available in this browser. On mobile, install the app to your Home Screen and open it there.";
      return;
    }
    if (!backgroundPushSupport()) {
      toggle.checked = false;
      toggle.disabled = true;
      status.textContent = "This browser does not support background Web Push.";
      return;
    }
    if (state.pushConfig === null) {
      toggle.checked = state.notificationsEnabled;
      toggle.disabled = true;
      status.textContent = "Checking the background notification service…";
      return;
    }
    if (!state.pushConfig.available) {
      toggle.checked = state.notificationsEnabled;
      toggle.disabled = !state.notificationsEnabled;
      status.textContent = state.pushConfigError
        ? "Reconnecting to the notification service. Your preference is saved."
        : "Background notifications are not configured on the server.";
      return;
    }
    if (!state.serviceWorkerRegistration?.active) {
      toggle.checked = state.notificationsEnabled;
      toggle.disabled = !state.notificationsEnabled;
      status.textContent = "Preparing the background notification service…";
      return;
    }
    const permission = Notification.permission;
    const enabledOnDevice = permission === "granted" && state.notificationsEnabled && state.pushSubscriptionReady;
    toggle.checked = permission === "granted" && state.notificationsEnabled;
    toggle.disabled = state.pushActionPending;
    if (state.pushActionPending) {
      status.textContent = permission === "granted"
        ? "Creating this device's background notification subscription…"
        : "Waiting for Chrome's notification permission…";
      return;
    }
    if (permission === "granted" && state.notificationsEnabled && !state.pushSubscriptionReady) {
      status.textContent = "Reconnecting background notifications. Your preference is saved; alerts may be delayed until reconnected.";
      return;
    }
    status.textContent = permission === "granted"
      ? (enabledOnDevice
        ? "Background notifications are enabled on this device."
        : "Permission granted; background notifications are currently off.")
      : permission === "denied"
        ? `Notifications are off because Chrome blocked permission. ${androidPermissionHelp()}`
        : "Notifications are off. Chrome will ask for permission when you enable this setting.";
  }

  async function setBrowserNotifications(enabled) {
    const toggle = $("pushNotificationsToggle");
    if (!notificationSupport()) {
      renderNotificationSetting();
      return;
    }
    if (!enabled) {
      window.clearTimeout(state.pushRetryTimer);
      state.notificationsEnabled = false;
      localStorage.setItem(NOTIFICATION_PREFERENCE_KEY, "false");
      if (state.pushSyncPromise) await state.pushSyncPromise.catch(() => {});
      await removeBrowserPushSubscription();
      renderNotificationSetting();
      showToast("Notifications disabled", "This device will no longer receive Helixcer message alerts.");
      toggle.blur();
      return;
    }
    state.pushActionPending = true;
    state.pushSubscriptionReady = false;
    renderNotificationSetting();
    if (Notification.permission !== "granted") {
      let permission = "default";
      try {
        permission = await Notification.requestPermission();
      } catch {
        permission = Notification.permission || "default";
      }
      if (permission !== "granted") {
        state.pushActionPending = false;
        renderNotificationSetting();
        showToast("Chrome permission is still needed", permission === "denied"
          ? androidPermissionHelp()
          : `Chrome may show a quiet permission request. ${androidPermissionHelp()}`, true);
        toggle.blur();
        return;
      }
    }
    state.notificationsEnabled = true;
    localStorage.setItem(NOTIFICATION_PREFERENCE_KEY, "true");
    try {
      const registration = await subscribeBrowserPush();
      await registration.showNotification("Helixcer notifications enabled", {
        body: "This device can now receive new customer message alerts in the background.",
        icon: "/assets/helixcer-chat-192.png?v=20261105-logo",
        badge: "/assets/helixcer-chat-192.png?v=20261105-logo",
        tag: "helixcer-notification-test",
        data: { url: "/#inbox" }
      }).catch(() => {});
      state.notificationsEnabled = true;
      localStorage.setItem(NOTIFICATION_PREFERENCE_KEY, "true");
    } catch (error) {
      state.pushSubscriptionReady = false;
      state.pushActionPending = false;
      renderNotificationSetting();
      scheduleBrowserPushRetry();
      showToast("Notifications reconnecting", "Your preference is saved. Background alerts will resume when the connection is restored.", true);
      toggle.blur();
      return;
    }
    state.pushActionPending = false;
    renderNotificationSetting();
    showToast("Background notifications enabled", "This device can receive alerts even when Helixcer Chat is closed.");
    toggle.blur();
  }

  function scheduleBrowserPushRetry() {
    window.clearTimeout(state.pushRetryTimer);
    if (state.pushPaused || state.authStatus !== "authenticated" || !state.notificationsEnabled) return;
    state.pushRetryTimer = window.setTimeout(() => prepareBrowserPush().catch(() => {}), 30000);
  }

  function prepareBrowserPush() {
    if (state.pushPaused || state.authStatus !== "authenticated") return Promise.resolve();
    if (state.pushSyncPromise) return state.pushSyncPromise;
    state.pushSyncPromise = (async () => {
      await loadPushConfiguration();
      if (state.pushPaused) return;
      if (!backgroundPushSupport() || !state.pushConfig?.available) {
        if (state.pushConfigError) scheduleBrowserPushRetry();
        return;
      }
      try {
        await ensureServiceWorkerRegistration();
      } catch {
        state.pushSubscriptionReady = false;
        renderNotificationSetting();
        scheduleBrowserPushRetry();
        return;
      }
      if (!state.notificationsEnabled || Notification.permission !== "granted") {
        state.pushSubscriptionReady = false;
        if (state.notificationsEnabled) {
          await removeBrowserPushSubscription();
        }
        renderNotificationSetting();
        return;
      }
      try {
        await subscribeBrowserPush();
        window.clearTimeout(state.pushRetryTimer);
      } catch {
        state.pushSubscriptionReady = false;
        scheduleBrowserPushRetry();
      }
      renderNotificationSetting();
    })().finally(() => { state.pushSyncPromise = null; });
    return state.pushSyncPromise;
  }

  async function notifyInboundMessage(conversation, message) {
    if (!state.notificationsEnabled || !notificationSupport() || Notification.permission !== "granted") return;
    if (state.pushSubscriptionReady && document.visibilityState !== "visible") return;
    if (isConversationActivelyViewed(conversation.conversationId)) return;
    const timestamp = new Date(message.timestamp || conversation.lastMessageAt).getTime() || Date.now();
    const previousNotification = state.lastNotificationAt.get(conversation.conversationId) || 0;
    if (timestamp <= previousNotification) return;
    state.lastNotificationAt.set(conversation.conversationId, timestamp);
    const title = conversation.subject;
    const options = {
      body: channelPlainText(message.text, conversation) || "A new customer message arrived.",
      icon: "/assets/helixcer-chat-192.png?v=20261105-logo",
      badge: "/assets/helixcer-chat-192.png?v=20261105-logo",
      tag: `helixcer-${conversation.conversationId}`,
      data: { url: conversationUrl(conversation.conversationId), conversationId: conversation.conversationId },
    };
    await showBrowserNotification(title, options, conversation.conversationId);
  }

  function currentUserAssigneeMatchers() {
    const email = String(state.currentUser?.email || "").trim().toLowerCase();
    const userId = String(state.currentUser?.userId || "").trim().toLowerCase();
    return [email, userId].filter(Boolean);
  }

  function notifyAssignmentToCurrentUser(conversation) {
    const assignee = String(conversation?.assignedTo || "").trim().toLowerCase();
    if (!assignee) return;
    if (!currentUserAssigneeMatchers().includes(assignee)) return;
    if (isConversationActivelyViewed(conversation.conversationId)) return;
    showAssignmentNotification(conversation).catch(() => {});
  }

  async function showAssignmentNotification(conversation) {
    if (!state.notificationsEnabled || !notificationSupport() || Notification.permission !== "granted") return;
    if (state.pushSubscriptionReady && document.visibilityState !== "visible") return;
    const title = "Chat assigned to you";
    const options = {
      body: conversation.subject || "A conversation was assigned to you.",
      icon: "/assets/helixcer-chat-192.png?v=20261105-logo",
      badge: "/assets/helixcer-chat-192.png?v=20261105-logo",
      tag: `helixcer-assign-${conversation.conversationId}`,
      data: { url: conversationUrl(conversation.conversationId), conversationId: conversation.conversationId },
    };
    await showBrowserNotification(title, options, conversation.conversationId);
  }

  async function showBrowserNotification(title, options, conversationId) {
    let registration = null;
    try {
      registration = await ensureServiceWorkerRegistration();
    } catch {
      registration = null;
    }
    if (registration?.showNotification) {
      try {
        await registration.showNotification(title, options);
        return;
      } catch {
        // Desktop browsers can still use the window Notification API as a fallback.
      }
    }
    let notification;
    try {
      notification = new Notification(title, options);
    } catch {
      return;
    }
    notification.addEventListener("click", () => {
      window.focus();
      setRoute("inbox");
      if (conversationId) selectConversation(conversationId);
      notification.close();
    });
  }

  async function refreshMessages(conversationId) {
    try {
      const data = await state.api.getMessages(conversationId);
      const fetchedMessages = asItems(data).map(normalizeMessage);
      state.messages.set(conversationId, mergeMessageSnapshots(state.messages.get(conversationId), fetchedMessages));
      const conversation = state.conversations.find((item) => item.conversationId === conversationId);
      if (conversation && typeof data?.freeformAllowed === "boolean") conversation.freeformAllowed = data.freeformAllowed;
      if (conversation && data?.replyWindowExpiresAt) conversation.replyWindowExpiresAt = data.replyWindowExpiresAt;
      if (conversation && data?.replyWindowReason) conversation.replyWindowReason = data.replyWindowReason;
      if (conversationId === state.selectedConversationId) renderMessages({ preserveScroll: true });
    } catch {
      // A later reconnect or manual refresh will retry without disrupting the agent.
    }
  }

  function setConnectionState(status) {
    const pill = $("connectionPill");
    pill.classList.toggle("is-online", status === "online" || status === "demo");
    pill.classList.toggle("is-error", status === "error" || status === "offline");
    const labels = { demo: "Demo mode", recovery: "Recovery mode", connecting: "Connecting…", online: "Live", offline: "Reconnecting…", error: "Connection issue" };
    $("connectionText").textContent = labels[status] || "Starting…";
  }

  function validConversationId(value) {
    return /^[A-Za-z0-9_-]{1,100}$/.test(String(value || ""));
  }

  function conversationHash(conversationId) {
    return validConversationId(conversationId) ? `#inbox/${encodeURIComponent(conversationId)}` : "#inbox";
  }

  function conversationUrl(conversationId) {
    return `/${conversationHash(conversationId)}`;
  }

  function replaceAppHash(hash) {
    if (location.hash !== hash) history.replaceState(null, "", hash);
  }

  const APP_ROUTES = ["inbox", "contacts", "campaigns", "channels", "whatsapp-templates", "whatsapp-payments", "import-chat", "integrations", "developer", "team", "roles", "workspace", "automation", "settings", "support"];
  const INTEGRATION_DETAILS = {
    tallyprime: { label: "TallyPrime" },
  };

  function integrationRoute(slug) {
    return `integration/${slug}`;
  }

  function integrationSlugFromRoute(route) {
    const match = String(route || "").match(/^integration\/([a-z0-9-]+)$/i);
    return match ? match[1].toLowerCase() : "";
  }

  function isAppRoute(route) {
    if (APP_ROUTES.includes(route)) return true;
    const slug = integrationSlugFromRoute(route);
    return Boolean(slug && INTEGRATION_DETAILS[slug]);
  }

  function parseAppHash(value = location.hash) {
    const raw = String(value || "").replace(/^#/, "");
    const legacyIntegration = raw.match(/^integration-([a-z0-9-]+)$/i);
    if (legacyIntegration) {
      const slug = legacyIntegration[1].toLowerCase();
      if (INTEGRATION_DETAILS[slug]) return { route: integrationRoute(slug), conversationId: "" };
    }
    const integrationMatch = raw.match(/^integration\/([a-z0-9-]+)(?:\/.*)?$/i);
    if (integrationMatch) {
      const slug = integrationMatch[1].toLowerCase();
      if (INTEGRATION_DETAILS[slug]) return { route: integrationRoute(slug), conversationId: "" };
      return { route: "integrations", conversationId: "" };
    }
    const separator = raw.indexOf("/");
    const requestedRoute = separator >= 0 ? raw.slice(0, separator) : raw;
    const route = APP_ROUTES.includes(requestedRoute) ? requestedRoute : "inbox";
    if (route !== "inbox" || separator < 0) return { route, conversationId: "" };
    let conversationId = "";
    try { conversationId = decodeURIComponent(raw.slice(separator + 1)); }
    catch { conversationId = ""; }
    return { route, conversationId: validConversationId(conversationId) ? conversationId : "" };
  }

  async function openPendingConversation({ refreshIfMissing = false } = {}) {
    const conversationId = state.pendingConversationId;
    if (!conversationId || state.authStatus !== "authenticated") return;
    let conversation = state.conversations.find((item) => item.conversationId === conversationId);
    if (!conversation && refreshIfMissing) {
      await loadAll({ preserveSelection: false });
      conversation = state.conversations.find((item) => item.conversationId === conversationId);
    }
    if (!conversation) {
      state.pendingConversationId = null;
      clearSelectedConversation({ updateUrl: false });
      replaceAppHash("#inbox");
      return;
    }
    await selectConversation(conversationId, { updateUrl: false });
  }

  async function applyLocationRoute({ openConversation = true } = {}) {
    const target = parseAppHash();
    state.pendingConversationId = target.conversationId || null;
    setRoute(target.route, { preserveLocation: true });
    if (target.route !== "inbox") {
      const canonical = `#${target.route}`;
      if (location.hash !== canonical) replaceAppHash(canonical);
    }
    if (!openConversation || target.route !== "inbox" || state.authStatus !== "authenticated") return;
    if (target.conversationId) {
      enterDeepLinkedConversationList(target.conversationId);
      await openPendingConversation({ refreshIfMissing: true });
      renderConversationFilterControls();
      renderConversationList();
    } else {
      if (state.inboxFocusConversationId) {
        clearDeepLinkedConversationList();
        state.filters = new Set(["open"]);
      }
      clearSelectedConversation({ updateUrl: false });
      replaceAppHash("#inbox");
    }
  }

  function setRoute(route, { preserveLocation = false } = {}) {
    closeContactRouteMenu();
    closeContactPlatformMenu();
    if (!isAppRoute(route)) route = "inbox";
    // Permission demotions require an authenticated principal. Before /api/me
    // resolves, hasPermission is false for everything and would collapse every
    // deep link to Settings via the inbox fallback.
    if (state.currentUser) {
      if (!hasPermission("channels.manage") && route === "channels") route = "inbox";
      if (!hasPermission("channels.templates") && route === "whatsapp-templates") route = "inbox";
      if (!hasPermission("channels.payments") && route === "whatsapp-payments") route = "inbox";
      if (!hasPermission("channels.import") && route === "import-chat") route = "inbox";
      if (!hasPermission("integrations.manage") && (route === "integrations" || integrationSlugFromRoute(route))) route = "inbox";
      if (!hasPermission("developer.manage") && route === "developer") route = "inbox";
      if (!hasPermission("team.manage") && route === "team") route = "inbox";
      if (!hasPermission("roles.manage") && route === "roles") route = "inbox";
      if (!hasPermission("workspace.view") && route === "workspace") route = "inbox";
      if (!hasPermission("contacts.view") && route === "contacts") route = "inbox";
      if (!hasPermission("campaigns.view") && route === "campaigns") route = "inbox";
      if (!hasPermission("automation.manage") && route === "automation") route = "inbox";
      if (!hasPermission("settings.view") && route === "settings") route = permissionFallbackRoute();
      if (!hasPermission("support.view") && route === "support") route = permissionFallbackRoute();
      if (chatPermissionScope("view") === "none" && route === "inbox") route = permissionFallbackRoute();
    }
    if (!preserveLocation) {
      state.pendingConversationId = null;
      if (route === "inbox") clearSelectedConversation({ updateUrl: false });
    }
    if (route !== "inbox" && state.inboxSelectMode) {
      state.inboxSelectMode = false;
      state.selectedConversationIds = new Set();
    }
    if (route !== "contacts" && state.contactSelectMode) {
      state.contactSelectMode = false;
      state.selectedContactIds = new Set();
    }
    state.route = route;
    document.querySelectorAll("[data-route-panel]").forEach((panel) => {
      const active = panel.dataset.routePanel === route;
      panel.hidden = !active;
      panel.classList.toggle("is-active", active);
    });
    const integrationSectionActive = route === "integrations" || Boolean(integrationSlugFromRoute(route));
    document.querySelectorAll("[data-route]").forEach((button) => {
      const buttonRoute = button.dataset.route;
      const active = buttonRoute === route
        || (buttonRoute === "integrations" && integrationSectionActive && button.classList.contains("nav-button"));
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    const channelSectionActive = ["channels", "whatsapp-templates", "whatsapp-payments", "import-chat"].includes(route);
    $("channelNavToggle").classList.toggle("is-active", channelSectionActive);
    if (channelSectionActive) {
      $("channelNavToggle").setAttribute("aria-expanded", "true");
      $("channelNavChildren").hidden = false;
      $("channelNavGroup").classList.add("is-open");
    }
    if (route === "whatsapp-templates" || route === "whatsapp-payments" || route === "import-chat") {
      $("channelDataNavToggle").setAttribute("aria-expanded", "true");
      $("channelDataNavChildren").hidden = false;
    }
    const integrationSlug = integrationSlugFromRoute(route);
    const labels = {
      inbox: "Inbox", contacts: "Contacts", campaigns: "Campaign", channels: "Channels",
      "whatsapp-templates": "WhatsApp Templates", "whatsapp-payments": "WhatsApp Payment", "import-chat": "Import Chat",
      integrations: "Integration",
      developer: "Developer API", team: "Team", roles: "Roles", workspace: "Workspace", automation: "Automation",
      settings: "Settings", support: "Support",
    };
    const pageLabel = labels[route] || INTEGRATION_DETAILS[integrationSlug]?.label || "Helixcer Chat";
    $("pageTitle").textContent = pageLabel;
    updateBrowserTitle(pageLabel);
    if (route === "settings") renderNotificationSetting();
    if (route === "workspace") loadWorkspaceProfile().catch(() => {});
    if (route === "automation") loadAutomationSettings().catch(() => {});
    if (route === "whatsapp-templates") loadWhatsAppTemplateLibrary().catch(() => {});
    if (route === "whatsapp-payments") renderWhatsAppPaymentSettingsPage().catch(() => {});
    if (route === "import-chat") renderImportChatPage();
    if (route === "campaigns") renderCampaignsPage();
    if (route === "roles") loadRoles().catch(() => {});
    if (route === "contacts") {
      const hasFreshPage = !contactListFiltersActive() && !state.contactSearch.trim()
        && state.contactPage === 1
        && state.contacts.length
        && Number(state.contactTotal) > 0
        && !state.contactsLoadingMore;
      if (hasFreshPage) renderContacts();
      else loadContactsPage(state.contactPage || 1).catch(() => {});
    }
    if (!preserveLocation) replaceAppHash(`#${route}`);
    closeMobileMenu();
  }

  function whatsappImportChannels() {
    return state.channels
      .filter((channel) => channel.connectorType === "whatsapp_cloud" || channel.connectorType === "whatsapp")
      .slice()
      .sort((left, right) => String(left.name || "").localeCompare(String(right.name || ""), undefined, { sensitivity: "base" }));
  }

  const CAMPAIGN_CONTACT_TARGETS = [
    { key: "displayName", label: "Name", required: false },
    { key: "profileId", label: "Messaging ID / Phone", required: true },
    { key: "company", label: "Company", required: false },
    { key: "tags", label: "Tags", required: false },
  ];

  function upsertCampaignItem(campaign) {
    if (!campaign?.campaignId) return;
    const index = state.campaigns.items.findIndex((item) => item.campaignId === campaign.campaignId);
    if (index >= 0) state.campaigns.items[index] = { ...state.campaigns.items[index], ...campaign };
    else state.campaigns.items.unshift(campaign);
  }

  function showCampaignMode(mode) {
    state.campaigns.mode = mode === "create" ? "create" : "history";
    $("campaignsRoute")?.classList.toggle("is-creating", state.campaigns.mode === "create");
    const history = $("campaignHistoryPanel");
    const create = $("campaignCreatePanel");
    const historyButton = $("campaignHistoryButton");
    const createButton = $("campaignCreateButton");
    if (history) history.hidden = state.campaigns.mode !== "history";
    if (create) create.hidden = state.campaigns.mode !== "create";
    if (historyButton) historyButton.hidden = state.campaigns.mode !== "create";
    if (createButton) createButton.hidden = state.campaigns.mode !== "history";
    if (state.campaigns.mode === "create") {
      renderCampaignCreateForm();
    } else renderCampaignHistory();
  }

  function campaignContactPool() {
    if (state.campaigns.catalogue?.length) return state.campaigns.catalogue;
    return state.contacts || [];
  }

  function findCampaignContact(contactId) {
    return campaignContactPool().find((item) => item.contactId === contactId)
      || state.contacts.find((item) => item.contactId === contactId)
      || null;
  }

  async function ensureCampaignContactCatalogue({ force = false } = {}) {
    if (!selectedCampaignChannel() || !state.api?.listContacts) return;
    if (!force && state.campaigns.catalogueLoaded && state.campaigns.catalogue.length) return;
    if (state.campaigns.catalogueLoading) return;
    state.campaigns.catalogueLoading = true;
    state.campaigns.catalogueError = "";
    const byId = new Map();
    (state.campaigns.catalogue || []).forEach((contact) => {
      if (contact?.contactId) byId.set(contact.contactId, contact);
    });
    (state.contacts || []).forEach((contact) => {
      if (contact?.contactId && !byId.has(contact.contactId)) byId.set(contact.contactId, contact);
    });
    state.campaigns.catalogue = [...byId.values()];
    state.campaigns.catalogueLoadedCount = byId.size;
    state.campaigns.catalogueExpectedTotal = Math.max(
      Number(state.campaigns.catalogueExpectedTotal) || 0,
      Number(state.contactTotal) || 0,
      byId.size,
    );
    renderCampaignContactPicker();
    try {
      let page = 1;
      let cursor = "";
      let useCursor = false;
      let total = state.campaigns.catalogueExpectedTotal || Infinity;
      let requestLimit = CAMPAIGN_CATALOGUE_PAGE_SIZE;
      let stagnantPages = 0;
      while (true) {
        let data;
        try {
          data = await state.api.listContacts({
            page: useCursor ? 1 : page,
            limit: requestLimit,
            q: "",
            cursor: useCursor ? cursor : "",
          });
        } catch (error) {
          if (requestLimit > 100) {
            requestLimit = 100;
            continue;
          }
          throw error;
        }
        const items = asItems(data?.items || data).map(normalizeContact);
        const beforeCount = byId.size;
        items.forEach((contact) => {
          if (contact?.contactId) byId.set(contact.contactId, contact);
        });
        const apiTotal = Number(data?.total ?? data?.contactTotal);
        if (Number.isFinite(apiTotal) && apiTotal >= 0) total = apiTotal;
        const effectivePageSize = Math.max(
          1,
          Number(data?.pageSize) || items.length || requestLimit,
        );
        const nextCursor = String(data?.nextCursor || "");
        state.campaigns.catalogue = [...byId.values()];
        state.campaigns.catalogueLoadedCount = byId.size;
        state.campaigns.catalogueExpectedTotal = Math.max(total, byId.size);
        if (byId.size !== beforeCount) {
          stagnantPages = 0;
          renderCampaignMultiFilters();
          renderCampaignContactPicker();
        } else {
          stagnantPages += 1;
        }
        if (!items.length) break;
        if (byId.size >= total) break;
        if (!useCursor && stagnantPages >= 1 && nextCursor) {
          useCursor = true;
          cursor = nextCursor;
          stagnantPages = 0;
          continue;
        }
        if (items.length < effectivePageSize && !nextCursor) break;
        if (stagnantPages >= 2) break;
        if (useCursor) {
          if (!nextCursor) break;
          cursor = nextCursor;
        } else {
          page += 1;
        }
      }
      state.campaigns.catalogue = [...byId.values()];
      state.campaigns.catalogueLoadedCount = byId.size;
      state.campaigns.catalogueExpectedTotal = Math.max(
        Number(state.campaigns.catalogueExpectedTotal) || 0,
        byId.size,
      );
      state.campaigns.catalogueLoaded = true;
    } catch (error) {
      state.campaigns.catalogueError = error.message || "Could not load contacts.";
      if (!state.campaigns.catalogue.length && state.contacts?.length) {
        state.campaigns.catalogue = state.contacts.slice();
        state.campaigns.catalogueLoadedCount = state.campaigns.catalogue.length;
      }
      throw error;
    } finally {
      state.campaigns.catalogueLoading = false;
      renderCampaignMultiFilters();
      renderCampaignContactPicker();
      renderCampaignSelectedContacts();
    }
  }

  function renderCampaignsPage() {
    showCampaignMode(state.campaigns.mode || "history");
    if (state.campaigns.mode === "history") loadCampaigns().catch(() => {});
  }

  async function loadCampaigns() {
    if (!state.api?.listCampaigns) return;
    state.campaigns.loading = true;
    renderCampaignHistory();
    try {
      const data = await state.api.listCampaigns();
      state.campaigns.items = asItems(data?.items);
      renderCampaignHistory();
    } catch (error) {
      showToast("Campaigns unavailable", error.message, true);
    } finally {
      state.campaigns.loading = false;
      renderCampaignHistory();
    }
  }

  function campaignCurrentSentCount(campaign) {
    // Server totals are cumulative: delivered includes read and sent includes delivered.
    return Math.max(0, Number(campaign.sentCount || 0) - Number(campaign.deliveredCount || 0));
  }

  function campaignStatusLabel(status) {
    const value = String(status || "queued");
    if (value === "completed_with_errors") return "Completed with errors";
    return capitalize(value.replaceAll("_", " "));
  }

  function formatCampaignTime(value) {
    if (!value) return "—";
    try {
      return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
    } catch {
      return String(value);
    }
  }

  function campaignHistoryPageSizeValue() {
    const raw = state.campaigns.historyPageSize;
    if (raw === "all" || raw === "All") return "all";
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 20;
  }

  function campaignRecipientPageSizeValue() {
    const raw = state.campaigns.recipientPageSize;
    if (raw === "all" || raw === "All") return "all";
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 20;
  }

  function campaignHistoryPlatform(campaign) {
    return connectorPlatform(campaign?.connectorType)
      || connectorPlatform(state.channels.find((channel) => channel.channelId === campaign?.channelId)?.connectorType)
      || "";
  }

  function campaignCreatedDay(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function campaignHistoryChannelInfo(channelId, fallback = {}) {
    const id = String(channelId || fallback.channelId || "").trim();
    const channel = state.channels.find((item) => item.channelId === id) || null;
    const name = String(channel?.name || fallback.channelName || id || "Channel").trim() || "Channel";
    const connectorType = String(channel?.connectorType || fallback.connectorType || "").trim();
    const identifier = String(campaignChannelIdentifier(channel) || id || "").trim();
    const label = identifier && identifier !== name ? `${name} - ${identifier}` : name;
    const searchText = [name, identifier, id, campaignPlatformLabel(connectorPlatform(connectorType))]
      .filter(Boolean)
      .join(" ");
    return { channelId: id, channel, name, identifier, connectorType, label, searchText };
  }

  function campaignHistoryChannelMarkup(info) {
    const logoPath = providerLogoPaths[info.connectorType];
    const style = channelStyles[info.connectorType] || channelStyles.generic || { short: "?" };
    const logo = logoPath
      ? `<img class="campaign-history-channel-logo" src="${escapeHtml(logoPath)}" alt="" aria-hidden="true">`
      : `<span class="campaign-history-channel-logo provider-logo-fallback" aria-hidden="true">${escapeHtml(style.short || "?")}</span>`;
    return `<span class="campaign-history-channel">${logo}<span class="campaign-history-channel-text" title="${escapeHtml(info.label)}">${escapeHtml(info.label)}</span></span>`;
  }

  function campaignHistoryFilterOptionLists() {
    const items = state.campaigns.items || [];
    const platforms = [...new Set(items.map((item) => campaignHistoryPlatform(item)).filter(Boolean))]
      .sort((a, b) => campaignPlatformLabel(a).localeCompare(campaignPlatformLabel(b)))
      .map((value) => ({ value, label: campaignPlatformLabel(value), searchText: campaignPlatformLabel(value) }));
    const channels = [...new Map(items
      .filter((item) => item.channelId)
      .map((item) => [item.channelId, campaignHistoryChannelInfo(item.channelId, item)]))]
      .map(([, info]) => info)
      .sort((a, b) => String(a.label).localeCompare(String(b.label)))
      .map((info) => ({
        value: info.channelId,
        label: info.label,
        searchText: info.searchText,
        connectorType: info.connectorType,
        markup: campaignHistoryChannelMarkup(info),
      }));
    return { platforms, channels };
  }

  function filteredCampaignHistory() {
    const filters = state.campaigns.historyFilters || {};
    const search = String(state.campaigns.historySearch || "").trim().toLocaleLowerCase();
    const platforms = filters.platforms instanceof Set ? filters.platforms : new Set();
    const channels = filters.channels instanceof Set ? filters.channels : new Set();
    const createdFrom = String(filters.createdFrom || "").trim();
    const createdTo = String(filters.createdTo || "").trim();
    return (state.campaigns.items || []).filter((campaign) => {
      if (search && ![campaign.name, campaign.templateName, campaignHistoryChannelInfo(campaign.channelId, campaign).label].join(" ").toLocaleLowerCase().includes(search)) return false;
      if (platforms.size && !platforms.has(campaignHistoryPlatform(campaign))) return false;
      if (channels.size && !channels.has(String(campaign.channelId || ""))) return false;
      const createdDay = campaignCreatedDay(campaign.createdAt);
      if (createdFrom && (!createdDay || createdDay < createdFrom)) return false;
      if (createdTo && (!createdDay || createdDay > createdTo)) return false;
      return true;
    });
  }

  function closeCampaignHistoryFilterMenus(exceptKey = "") {
    document.querySelectorAll("[data-campaign-history-filter]").forEach((host) => {
      if (exceptKey && host.dataset.campaignHistoryFilter === exceptKey) return;
      host.classList.remove("is-open");
      const menu = host.querySelector(".campaign-multi-filter-menu");
      const trigger = host.querySelector(".campaign-multi-filter-trigger");
      if (menu) menu.hidden = true;
      if (trigger) trigger.setAttribute("aria-expanded", "false");
    });
  }

  function keepCampaignHistoryFilterOpen(key) {
    const host = document.querySelector(`[data-campaign-history-filter="${key}"]`);
    if (!host) return;
    host.classList.add("is-open");
    const menu = host.querySelector(".campaign-multi-filter-menu");
    const trigger = host.querySelector(".campaign-multi-filter-trigger");
    const search = menu?.querySelector(".campaign-multi-filter-search");
    if (menu) menu.hidden = false;
    if (trigger) trigger.setAttribute("aria-expanded", "true");
    if (search) {
      search.focus();
      const end = search.value.length;
      search.setSelectionRange(end, end);
    }
  }

  function renderCampaignHistoryMultiFilters({ keepOpen = "" } = {}) {
    const lists = campaignHistoryFilterOptionLists();
    const filters = state.campaigns.historyFilters || {};
    const queries = state.campaigns.historyFilterQueries || {};
    document.querySelectorAll("[data-campaign-history-filter]").forEach((host) => {
      const key = host.dataset.campaignHistoryFilter;
      const selected = filters[key] instanceof Set ? filters[key] : new Set();
      const trigger = host.querySelector(".campaign-multi-filter-trigger");
      const menu = host.querySelector(".campaign-multi-filter-menu");
      if (!trigger || !menu) return;
      const count = selected.size;
      const anyLabel = key === "channels" ? "Any channel" : "Any platform";
      trigger.textContent = count ? `${count} selected` : anyLabel;
      trigger.classList.toggle("has-selection", count > 0);
      const query = String(queries[key] || "").trim().toLocaleLowerCase();
      const options = (lists[key] || []).filter((option) => {
        if (!query) return true;
        const haystack = String(option.searchText || option.label || "").toLocaleLowerCase();
        return haystack.includes(query);
      });
      const wasOpen = keepOpen === key || (!menu.hidden && host.classList.contains("is-open"));
      menu.replaceChildren();
      const search = document.createElement("input");
      search.className = "text-field campaign-multi-filter-search";
      search.type = "search";
      search.placeholder = "Search…";
      search.value = queries[key] || "";
      search.addEventListener("input", (event) => {
        state.campaigns.historyFilterQueries[key] = event.target.value || "";
        renderCampaignHistoryMultiFilters({ keepOpen: key });
      });
      menu.append(search);
      if (!options.length) {
        menu.append(element("div", "campaign-multi-filter-empty", lists[key]?.length ? "No matching options" : "No options yet"));
      } else {
        options.forEach((option) => {
          const row = document.createElement("label");
          row.className = "campaign-multi-filter-option";
          if (key === "channels") row.classList.add("campaign-history-channel-option");
          const checked = selected.has(option.value);
          const labelHtml = option.markup || `<span>${escapeHtml(option.label)}</span>`;
          row.innerHTML = `<input type="checkbox" data-campaign-history-filter-value="${escapeHtml(option.value)}" ${checked ? "checked" : ""}>
            ${labelHtml}`;
          row.querySelector("input")?.addEventListener("change", (event) => {
            const next = new Set(state.campaigns.historyFilters[key] || []);
            if (event.target.checked) next.add(option.value);
            else next.delete(option.value);
            state.campaigns.historyFilters[key] = next;
            state.campaigns.historyPage = 1;
            renderCampaignHistory({ keepHistoryFilterOpen: key });
          });
          menu.append(row);
        });
      }
      if (wasOpen) {
        host.classList.add("is-open");
        menu.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
      } else {
        host.classList.remove("is-open");
        menu.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
      }
    });
  }

  function syncCampaignHistoryFilterControls() {
    const filters = state.campaigns.historyFilters || {};
    const fromInput = $("campaignHistoryCreatedFrom");
    const toInput = $("campaignHistoryCreatedTo");
    const pageSizeSelect = $("campaignHistoryPageSize");
    if (fromInput && fromInput.value !== String(filters.createdFrom || "")) {
      fromInput.value = filters.createdFrom || "";
    }
    if (toInput && toInput.value !== String(filters.createdTo || "")) {
      toInput.value = filters.createdTo || "";
    }
    if (pageSizeSelect) {
      const size = campaignHistoryPageSizeValue();
      pageSizeSelect.value = size === "all" ? "all" : String(size);
    }
  }

  function clearCampaignHistoryFilters() {
    state.campaigns.historySearch = "";
    if ($("campaignHistorySearch")) $("campaignHistorySearch").value = "";
    state.campaigns.historyFilters = {
      platforms: new Set(),
      channels: new Set(),
      createdFrom: "",
      createdTo: "",
    };
    state.campaigns.historyFilterQueries = {
      platforms: "",
      channels: "",
    };
    state.campaigns.historyPage = 1;
    closeCampaignHistoryFilterMenus();
    renderCampaignHistory();
  }

  function campaignBulkEligible(action, status) {
    return ({ pause: ["queued", "sending"], resume: ["paused", "queued", "sending"], cancel: ["paused", "queued", "sending", "scheduled"] }[action] || []).includes(status);
  }

  function toDatetimeLocalValue(date = new Date()) {
    const pad = (value) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  function scheduledAtFromLocalInput(value) {
    const raw = String(value || "").trim();
    if (!raw) throw new Error("Choose a date and time.");
    const when = new Date(raw);
    if (Number.isNaN(when.getTime())) throw new Error("Schedule time is invalid.");
    if (when.getTime() < Date.now() + 30 * 1000) throw new Error("Schedule time must be at least 30 seconds from now.");
    return when.toISOString();
  }

  function requestCampaignSchedule(detailsNote = "") {
    const dialog = $("campaignScheduleDialog");
    const form = $("campaignScheduleForm");
    const input = $("campaignScheduleAt");
    const note = $("campaignScheduleNote");
    if (!dialog || !form || !input) {
      showToast("Schedule unavailable", "Reload the page to load the latest campaign scheduler.", true);
      return Promise.resolve(null);
    }
    const min = new Date(Date.now() + 60 * 1000);
    input.min = toDatetimeLocalValue(min);
    input.value = toDatetimeLocalValue(new Date(Date.now() + 60 * 60 * 1000));
    if (note) {
      note.textContent = detailsNote || "";
      note.hidden = !detailsNote;
    }
    return new Promise((resolve) => {
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        form.removeEventListener("submit", onSubmit);
        dialog.removeEventListener("cancel", onCancel);
        dialog.removeEventListener("close", onClose);
        if (dialog.open) dialog.close();
        resolve(value);
      };
      const onSubmit = (event) => {
        event.preventDefault();
        try {
          finish(scheduledAtFromLocalInput(input.value));
        } catch (error) {
          showToast("Choose a later time", error.message, true);
        }
      };
      const onCancel = (event) => {
        event.preventDefault();
        finish(null);
      };
      const onClose = () => finish(null);
      form.addEventListener("submit", onSubmit);
      dialog.addEventListener("cancel", onCancel);
      dialog.addEventListener("close", onClose);
      dialog.showModal();
      input.focus();
    });
  }

  function renderCampaignBulkControls(items = filteredCampaignHistory()) {
    const permitted = hasPermission("campaigns.manage");
    const selected = state.campaigns.selectedIds;
    const valid = new Set(state.campaigns.items.map(item => item.campaignId));
    for (const id of selected) if (!valid.has(id)) selected.delete(id);
    $("campaignBulkControls").hidden = !permitted;
    $("campaignSelectedCount").textContent = selected.size + " selected";
    $("campaignBulkToggle").disabled = !selected.size || state.campaigns.bulkBusy;
    if (!selected.size) {
      $("campaignBulkMenu").hidden = true;
      $("campaignBulkToggle").setAttribute("aria-expanded", "false");
    }
    const all = $("campaignSelectAll");
    all.disabled = !permitted || !items.length || state.campaigns.bulkBusy;
    all.checked = items.length > 0 && items.every(item => selected.has(item.campaignId));
    all.indeterminate = !all.checked && items.some(item => selected.has(item.campaignId));
    for (const action of ["pause", "resume", "cancel"]) {
      const button = document.querySelector('[data-action="campaign-bulk-' + action + '"]');
      if (button) button.disabled = state.campaigns.bulkBusy || !state.campaigns.items.some(item => selected.has(item.campaignId) && campaignBulkEligible(action, item.status));
    }
  }

  async function applyCampaignBulkAction(action) {
    if (state.campaigns.bulkBusy || !hasPermission("campaigns.manage")) return;
    const items = state.campaigns.items.filter(item => state.campaigns.selectedIds.has(item.campaignId) && campaignBulkEligible(action, item.status));
    if (!items.length) return;
    $("campaignBulkMenu").hidden = true;
    $("campaignBulkToggle").setAttribute("aria-expanded", "false");
    const label = capitalize(action);
    const messages = {
      pause: "Pause the remaining unsent recipients? You can resume these campaigns later.",
      resume: "Resume remaining recipients? This will send customer messages; already sent recipients will not be re-created.",
      cancel: "Permanently cancel the remaining recipients? Cancelled campaigns cannot be resumed.",
    };
    state.campaigns.bulkBusy = true;
    renderCampaignBulkControls();
    try {
      const confirmed = await requestConfirmation({ eyebrow: "Campaign action", title: label + " " + items.length + " campaign(s)?", message: messages[action],
        note: items.map(item => item.name || "Campaign").join(" · ") + "\nMessages already being delivered may still arrive.", confirmLabel: label + " campaigns", danger: action === "cancel" });
      if (!confirmed) return;
      const result = await state.api.campaignAction(items.map(item => item.campaignId), action);
      state.campaigns.selectedIds.clear();
      await loadCampaigns();
      showToast("Campaigns updated", result.affectedIds.length + " campaign(s) updated." + (result.skipped ? " " + result.skipped + " no longer eligible." : ""));
    } catch (error) { showToast("Campaign action failed", error.message, true); }
    finally { state.campaigns.bulkBusy = false; renderCampaignHistory(); }
  }

  function campaignHistoryCounts(items = filteredCampaignHistory()) {
    return {
      total: items.length,
      inProgress: items.filter(item => ["queued", "sending"].includes(item.status)).length,
      paused: items.filter(item => item.status === "paused").length,
      completed: items.filter(item => ["completed", "completed_with_errors"].includes(item.status)).length,
    };
  }

  function renderCampaignHistory({ keepHistoryFilterOpen = "" } = {}) {
    const body = $("campaignTableBody");
    const empty = $("campaignHistoryEmpty");
    const loading = $("campaignHistoryLoading");
    const wrap = $("campaignHistoryTableWrap");
    const footer = $("campaignHistoryFooter");
    const meta = $("campaignHistoryMeta");
    const pageLabel = $("campaignHistoryPageLabel");
    const prev = $("campaignHistoryPrev");
    const next = $("campaignHistoryNext");
    if (!body) return;

    syncCampaignHistoryFilterControls();
    renderCampaignHistoryMultiFilters({ keepOpen: keepHistoryFilterOpen });
    if (keepHistoryFilterOpen) keepCampaignHistoryFilterOpen(keepHistoryFilterOpen);
    body.replaceChildren();
    const overview = $("campaignOverview");
    if (overview) {
      const counts = campaignHistoryCounts();
      const cards = [
        ["Campaigns", counts.total, "all", "◈"],
        ["In progress", counts.inProgress, "active", "▷"],
        ["Paused", counts.paused, "paused", "Ⅱ"],
        ["Completed", counts.completed, "complete", "✓"],
      ];
      overview.innerHTML = cards.map(([label, count, kind, icon]) => '<div class="campaign-overview-card is-' + kind + '"><span class="campaign-overview-icon" aria-hidden="true">' + icon + '</span><div><span>' + label + '</span><strong>' + count + '</strong></div></div>').join("");
    }

    const isLoading = Boolean(state.campaigns.loading);
    if (loading) loading.hidden = !isLoading;
    if (wrap) wrap.classList.toggle("is-loading", isLoading);

    const items = filteredCampaignHistory();
    renderCampaignBulkControls(items);
    const pageSize = campaignHistoryPageSizeValue();
    const total = items.length;
    const totalPages = pageSize === "all" ? 1 : Math.max(1, Math.ceil(total / pageSize) || 1);
    if (state.campaigns.historyPage > totalPages) state.campaigns.historyPage = totalPages;
    if (state.campaigns.historyPage < 1) state.campaigns.historyPage = 1;
    const page = state.campaigns.historyPage;
    const start = pageSize === "all" ? 0 : (page - 1) * pageSize;
    const pageItems = pageSize === "all" ? items : items.slice(start, start + pageSize);

    if (empty) empty.hidden = total > 0 || isLoading;
    if (footer) footer.hidden = total < 1 && !isLoading;

    if (!total && !isLoading) {
      if (meta) meta.textContent = "";
      if (pageLabel) pageLabel.textContent = "Page 1 of 1";
      if (prev) prev.disabled = true;
      if (next) next.disabled = true;
      return;
    }

    for (const campaign of pageItems) {
      const row = document.createElement("tr");
      row.className = "campaign-row";
      row.dataset.campaignId = campaign.campaignId;
      const expanded = state.campaigns.expandedId === campaign.campaignId;
      if (expanded) row.classList.add("is-open");
      const statusClass = String(campaign.status || "").replace(/[^\w-]+/g, "_");
      const channelInfo = campaignHistoryChannelInfo(campaign.channelId, campaign);
      row.innerHTML = `
        <td class="campaign-selection-cell"><input type="checkbox" data-campaign-selection="${escapeHtml(campaign.campaignId)}" aria-label="Select ${escapeHtml(campaign.name || "Campaign")}" ${state.campaigns.selectedIds.has(campaign.campaignId) ? "checked" : ""} ${!hasPermission("campaigns.manage") || state.campaigns.bulkBusy ? "disabled" : ""}></td>
        <td class="campaign-name-cell"><strong>${escapeHtml(campaign.name || "Campaign")}</strong><span>${escapeHtml(campaign.messageType === "template" ? (campaign.templateName || "Template") : "Text message")}</span></td>
        <td class="campaign-history-channel-cell">${campaign.channelId || campaign.channelName ? campaignHistoryChannelMarkup(channelInfo) : "—"}</td>
        <td><span class="campaign-status-pill is-${escapeHtml(statusClass)}">${escapeHtml(campaignStatusLabel(campaign.status))}</span></td>
        <td>${Number(campaign.totalCount || 0)}</td>
        <td>${Number(campaign.pendingCount || 0)}</td>
        <td>${campaignCurrentSentCount(campaign)}</td>
        <td>${Number(campaign.deliveredCount || 0)}</td>
        <td>${Number(campaign.readCount || 0)}</td>
        <td>${Number(campaign.failedCount || 0)}</td>
        <td>${escapeHtml(campaign.status === "scheduled" && campaign.scheduledAt ? `Sends ${formatCampaignTime(campaign.scheduledAt)}` : formatCampaignTime(campaign.createdAt))}</td>
        <td class="campaign-expand-col">
          <button class="campaign-expand-button" type="button" data-action="toggle-campaign-detail" data-campaign-id="${escapeHtml(campaign.campaignId)}" aria-expanded="${expanded ? "true" : "false"}" aria-label="${expanded ? "Hide campaign details" : "Show campaign details"}" title="${expanded ? "Collapse" : "Expand"}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 10 4 4 4-4"/></svg>
            <span class="campaign-expand-label">${expanded ? "Hide" : "Details"}</span>
          </button>
        </td>`;
      body.append(row);
      if (expanded) {
        const detail = document.createElement("tr");
        detail.className = "campaign-detail-row";
        detail.dataset.campaignDetail = campaign.campaignId;
        const recipients = state.campaigns.recipientsByCampaign.get(campaign.campaignId) || [];
        const loaded = state.campaigns.recipientsByCampaign.has(campaign.campaignId);
        detail.innerHTML = `<td colspan="12">${renderCampaignRecipientTable(recipients, { loaded, campaignId: campaign.campaignId })}</td>`;
        body.append(detail);
      }
    }

    if (meta) {
      if (isLoading && !total) meta.textContent = "Loading campaigns…";
      else if (!total) meta.textContent = "0 campaigns";
      else if (pageSize === "all") meta.textContent = `${total.toLocaleString()} campaign${total === 1 ? "" : "s"}`;
      else {
        const from = start + 1;
        const to = Math.min(start + pageSize, total);
        meta.textContent = `${from.toLocaleString()}–${to.toLocaleString()} of ${total.toLocaleString()} campaign${total === 1 ? "" : "s"}`;
      }
    }
    if (pageLabel) pageLabel.textContent = `Page ${page} of ${totalPages}`;
    if (prev) prev.disabled = page <= 1 || pageSize === "all";
    if (next) next.disabled = page >= totalPages || !total || pageSize === "all";
  }

  function renderCampaignRecipientTable(recipients, { loaded = false, campaignId = "" } = {}) {
    if (!loaded) {
      return `<div class="campaign-recipient-loading"><span class="auth-spinner" aria-hidden="true"></span><span>Loading recipient details…</span></div>`;
    }
    if (!recipients.length) {
      return `<div class="subtle campaign-recipient-empty">No recipients for this campaign.</div>`;
    }
    const pageSize = campaignRecipientPageSizeValue();
    const total = recipients.length;
    const totalPages = pageSize === "all" ? 1 : Math.max(1, Math.ceil(total / pageSize) || 1);
    if (state.campaigns.recipientPage > totalPages) state.campaigns.recipientPage = totalPages;
    if (state.campaigns.recipientPage < 1) state.campaigns.recipientPage = 1;
    const page = state.campaigns.recipientPage;
    const start = pageSize === "all" ? 0 : (page - 1) * pageSize;
    const pageItems = pageSize === "all" ? recipients : recipients.slice(start, start + pageSize);
    const rows = pageItems.map((recipient) => `
      <tr>
        <td>${escapeHtml(recipient.displayName || recipient.profileId || recipient.contactId || "—")}</td>
        <td>${escapeHtml(recipient.profileId || "—")}</td>
        <td><span class="campaign-status-pill is-${escapeHtml(String(recipient.status || "").replace(/[^\w-]+/g, "_"))}">${escapeHtml(campaignStatusLabel(recipient.status))}</span></td>
        <td class="campaign-recipient-updated">${escapeHtml(recipient.updatedAt ? formatCampaignTime(recipient.updatedAt) : "—")}</td>
        <td class="campaign-recipient-detail"><div class="campaign-recipient-message-preview"><span class="campaign-recipient-detail-text" title="${escapeHtml(recipient.error || recipient.messageText || "—")}" tabindex="0">${escapeHtml(recipient.error || recipient.messageText || "—")}</span><button class="campaign-recipient-info" type="button" data-action="view-campaign-recipient-message" data-campaign-id="${escapeHtml(campaignId)}" data-recipient-id="${escapeHtml(recipient.recipientId)}" aria-label="View full message for ${escapeHtml(recipient.displayName || recipient.profileId || "recipient")}"><span aria-hidden="true">i</span></button></div></td>
      </tr>`).join("");
    const meta = pageSize === "all"
      ? `${total.toLocaleString()} recipient${total === 1 ? "" : "s"}`
      : `${(start + 1).toLocaleString()}–${Math.min(start + pageSize, total).toLocaleString()} of ${total.toLocaleString()}`;
    const sizeOptions = [20, 50, 100, 500, 1000, "all"]
      .map((value) => {
        const selected = String(pageSize) === String(value) ? "selected" : "";
        const label = value === "all" ? "All" : String(value);
        return `<option value="${value}" ${selected}>${label}</option>`;
      })
      .join("");
    return `<div class="campaign-recipient-panel"><div class="campaign-recipient-heading"><strong>Recipients</strong><div class="campaign-recipient-heading-actions"><button class="secondary-button compact-button" type="button" data-action="export-campaign-recipients" data-campaign-id="${escapeHtml(campaignId)}">Export</button><button class="secondary-button compact-button campaign-full-details-button" type="button" data-action="view-campaign-full-details" data-campaign-id="${escapeHtml(campaignId)}">View full details</button></div></div>
      <table class="campaign-recipient-table"><thead><tr><th>Recipient</th><th>ID</th><th>Status</th><th>Status updated on</th><th>Detail</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="campaign-recipient-footer">
        <p class="subtle campaign-recipient-meta">${escapeHtml(meta)}</p>
        <div class="campaign-history-pagination">
          <label class="campaign-page-size" for="campaignRecipientPageSize">
            <span class="sr-only">Recipients per page</span>
            <select class="text-field compact-select" id="campaignRecipientPageSize" data-campaign-recipient-page-size="1">${sizeOptions}</select>
          </label>
          <button class="secondary-button compact-button" type="button" data-action="campaign-recipient-prev" ${page <= 1 || pageSize === "all" ? "disabled" : ""}>Prev</button>
          <span class="campaign-page-chip">Page ${page} of ${totalPages}</span>
          <button class="secondary-button compact-button" type="button" data-action="campaign-recipient-next" ${page >= totalPages || pageSize === "all" ? "disabled" : ""}>Next</button>
        </div>
      </div>
    </div>`;
  }

  function campaignRecipientExportRows(recipients) {
    return [["Recipient", "Messaging ID", "Status", "Status updated on", "Message", "Error"], ...recipients.map((recipient) => [
      String(recipient.displayName || ""), String(recipient.profileId || ""), campaignStatusLabel(recipient.status),
      recipient.updatedAt ? formatCampaignTime(recipient.updatedAt) : "", String(recipient.messageText || ""), String(recipient.error || "")
    ])];
  }

  function exportCampaignRecipients(campaignId) {
    try {
      const recipients = state.campaigns.recipientsByCampaign.get(campaignId);
      if (!recipients?.length) throw new Error("No recipients available to export.");
      const workbook = XLSX.utils.book_new();
      const sheet = XLSX.utils.aoa_to_sheet(campaignRecipientExportRows(recipients));
      sheet["!cols"] = [{wch:28}, {wch:24}, {wch:16}, {wch:24}, {wch:70}, {wch:40}];
      XLSX.utils.book_append_sheet(workbook, sheet, "Recipients");
      XLSX.writeFile(workbook, "helixcer-campaign-" + String(campaignId).replace(/[^a-zA-Z0-9_-]/g, "_") + ".xlsx");
    } catch (error) { showToast("Export failed", error.message, true); }
  }

  function hideCampaignRecipientMessage() {
    const tooltip = $("campaignRecipientMessageTooltip");
    if (tooltip?.matches(":popover-open")) tooltip.hidePopover();
    document.querySelectorAll('.campaign-recipient-info[aria-describedby]').forEach((button) => button.removeAttribute("aria-describedby"));
  }

  function showCampaignRecipientMessage(campaignId, recipientId, anchor) {
    const recipient = (state.campaigns.recipientsByCampaign.get(campaignId) || [])
      .find((item) => String(item.recipientId) === String(recipientId));
    if (!recipient || !anchor) return;
    const tooltip = $("campaignRecipientMessageTooltip");
    hideCampaignRecipientMessage();
    tooltip.textContent = recipient.messageText || recipient.error || "No message available.";
    anchor.setAttribute("aria-describedby", tooltip.id);
    tooltip.showPopover();
    const rect = anchor.getBoundingClientRect();
    const box = tooltip.getBoundingClientRect();
    tooltip.style.left = Math.max(12, Math.min(rect.right - box.width, window.innerWidth - box.width - 12)) + "px";
    tooltip.style.top = Math.max(12, rect.top >= box.height + 20 ? rect.top - box.height - 8 : Math.min(rect.bottom + 8, window.innerHeight - box.height - 12)) + "px";
  }

  function campaignFullDetailsMarkup(campaign) {
    const snapshot = campaign.fieldMapping?.__campaignDetails;
    const info = campaignHistoryChannelInfo(campaign.channelId, campaign);
    const platform = snapshot?.platform || campaignHistoryPlatform(campaign);
    const filters = snapshot
      ? (campaign.audienceSource === "upload" ? "Not applicable (uploaded contacts)" : snapshot.filters?.join(" · ") || "None")
      : "Not recorded for this campaign";
    const fields = [
      ["Campaign", campaign.name],
      ["Platform", campaignPlatformLabel(platform)],
      ["Channel", snapshot?.channelName || info.name],
      ["Channel profile", snapshot?.channelIdentifier || info.identifier],
      ["Status", campaignStatusLabel(campaign.status)],
      ["Audience", campaign.audienceSource === "upload" ? "Uploaded contacts" : "Selected contacts"],
      ["Audience filters", filters],
      ["Message type", campaign.messageType === "template" ? "Template" : "Text message"],
      ["Template", campaign.templateName],
      ["Template language", campaign.templateLanguage],
      ["Message", campaign.messageBody],
      ["Total recipients", campaign.totalCount ?? 0],
      ["Pending", campaign.pendingCount ?? 0],
      ["Sent", campaignCurrentSentCount(campaign)],
      ["Delivered", campaign.deliveredCount ?? 0],
      ["Read", campaign.readCount ?? 0],
      ["Failed", campaign.failedCount ?? 0],
      ["Scheduled for", campaign.scheduledAt ? formatCampaignTime(campaign.scheduledAt) : ""],
      ["Created", campaign.createdAt ? formatCampaignTime(campaign.createdAt) : ""],
      ["Updated", campaign.updatedAt ? formatCampaignTime(campaign.updatedAt) : ""],
      ["Completed", campaign.completedAt ? formatCampaignTime(campaign.completedAt) : ""],
    ];
    const mappingPayload = campaign.variableMapping || {};
    const mappings = Array.isArray(mappingPayload) ? mappingPayload : [
      ...(Array.isArray(mappingPayload.variableMappings) ? mappingPayload.variableMappings : []),
      ...(Array.isArray(mappingPayload.textVariables) ? mappingPayload.textVariables : []),
    ];
    if (mappingPayload.previewText) fields.push(["Message preview", mappingPayload.previewText]);
    if (mappingPayload.mediaPreview?.filename) fields.push(["Media attachment", mappingPayload.mediaPreview.filename]);
    for (const mapping of mappings) {
      if (!mapping || typeof mapping !== "object") continue;
      fields.push(["Variable: " + (mapping.id || mapping.key || mapping.placeholder || "Value"), [mapping.source, mapping.value].filter(Boolean).join(" · ")]);
    }
    if (campaign.audienceSource === "upload") {
      for (const [key, value] of Object.entries(campaign.fieldMapping || {})) {
        if (key !== "__campaignDetails") fields.push(["CSV column: " + key, value]);
      }
    }
    const metrics = [
      ["Total", campaign.totalCount || 0], ["Pending", campaign.pendingCount || 0],
      ["Sent", campaignCurrentSentCount(campaign)], ["Delivered", campaign.deliveredCount || 0],
      ["Read", campaign.readCount || 0], ["Failed", campaign.failedCount || 0],
    ];
    const header = '<div class="campaign-detail-hero"><p class="eyebrow">Campaign overview</p><h3>' + escapeHtml(campaign.name || "Campaign") + '</h3><div><span>' + escapeHtml(campaignPlatformLabel(platform)) + '</span><span class="campaign-status-pill">' + escapeHtml(campaignStatusLabel(campaign.status)) + '</span></div></div>';
    const metricStrip = '<div class="campaign-detail-metrics">' + metrics.map(([label, value]) => '<div><span>' + label + '</span><strong>' + Number(value) + '</strong></div>').join("") + '</div>';
    const metricLabels = new Set(["Total recipients", "Pending", "Sent", "Delivered", "Read", "Failed", "Campaign", "Platform", "Status"]);
    return header + metricStrip + '<dl class="campaign-full-details-list">' + fields.filter(([label]) => !metricLabels.has(label)).map(([label, value]) =>
      '<div><dt>' + escapeHtml(label) + '</dt><dd>' + escapeHtml(String(value ?? "") || "—") + '</dd></div>'
    ).join("") + '</dl>';
  }

  async function showCampaignFullDetails(campaignId) {
    const dialog = $("campaignFullDetailsDialog");
    const body = $("campaignFullDetailsBody");
    body.textContent = "Loading campaign details…";
    if (!dialog.open) dialog.showModal();
    dialog.dataset.campaignId = campaignId;
    try {
      const data = await state.api.getCampaign(campaignId);
      if (dialog.dataset.campaignId !== campaignId || !dialog.open) return;
      if (!data?.item) throw new Error("Campaign not found.");
      upsertCampaignItem(data.item);
      body.innerHTML = campaignFullDetailsMarkup(data.item);
    } catch (error) {
      if (dialog.dataset.campaignId === campaignId) body.textContent = error.message || "Could not load campaign details.";
    }
  }

  async function toggleCampaignDetail(campaignId) {
    if (!campaignId) return;
    if (state.campaigns.expandedId === campaignId) {
      state.campaigns.expandedId = "";
      state.campaigns.recipientPage = 1;
      renderCampaignHistory();
      return;
    }
    state.campaigns.expandedId = campaignId;
    state.campaigns.recipientPage = 1;
    renderCampaignHistory();
    await loadCampaignDetail(campaignId);
  }

  async function loadCampaignDetail(campaignId) {
    try {
      const data = await state.api.getCampaign(campaignId);
      if (data?.item) upsertCampaignItem(data.item);
      state.campaigns.recipientsByCampaign.set(campaignId, asItems(data?.recipients));
      if (state.campaigns.expandedId === campaignId) renderCampaignHistory();
    } catch (error) {
      showToast("Campaign details unavailable", error.message, true);
    }
  }

  function selectedCampaignChannel() {
    return state.channels.find((channel) => channel.channelId === $("campaignChannel")?.value) || null;
  }

  function isWhatsAppCampaignChannel(channel = selectedCampaignChannel()) {
    return channel?.connectorType === "whatsapp_cloud" || channel?.connectorType === "whatsapp";
  }

  function campaignChannelIdentifier(channel) {
    if (!channel) return "";
    const setup = channel.setup || {};
    const config = channel.config || {};
    const type = String(channel.connectorType || "");
    if (type === "whatsapp_cloud" || type === "whatsapp") {
      return String(setup.verifiedPhoneNumber || config.verifiedPhoneNumber || config.phoneNumberId || "").trim();
    }
    if (type === "telegram" || type === "telegram_bot") {
      const username = String(setup.verifiedUsername || config.verifiedUsername || "").trim();
      if (username) return username.startsWith("@") ? username : `@${username}`;
      const botId = String(setup.verifiedProviderId || config.botId || "").trim();
      if (botId) return botId;
      const name = String(setup.verifiedName || "").trim();
      if (name && !/\s/.test(name)) return name.startsWith("@") ? name : `@${name}`;
      return name;
    }
    if (type === "instagram" || type === "instagram_messaging") {
      return String(setup.verifiedUsername || setup.verifiedName || config.username || config.instagramAccountId || "").trim();
    }
    if (type === "facebook_messenger" || type === "facebook" || type === "messenger") {
      return String(setup.verifiedName || config.pageName || config.pageId || "").trim();
    }
    return String(setup.verifiedName || setup.verifiedUsername || channel.channelId || "").trim();
  }

  function campaignChannelOptionContent(channel, { includeName = true, inline = false } = {}) {
    const wrap = document.createElement("span");
    wrap.className = "campaign-channel-option-content";
    wrap.append(providerLogo(channel.connectorType, "campaign-channel-logo"));
    const copy = document.createElement("span");
    copy.className = inline ? "campaign-channel-option-copy is-inline" : "campaign-channel-option-copy";
    const profile = providerProfiles[channel.connectorType] || { label: channelStyle(channel).label || "Channel" };
    const identifier = campaignChannelIdentifier(channel);
    if (includeName) copy.append(element("strong", "", channel.name || channel.channelId || "Channel"));
    copy.append(element("span", "", [profile.label || channelStyle(channel).label, identifier].filter(Boolean).join(" · ") || "No identifier"));
    wrap.append(copy);
    return wrap;
  }

  function updateCampaignChannelTrigger(channelId) {
    const input = $("campaignChannel");
    const empty = $("campaignChannelTriggerEmpty");
    const valueHost = $("campaignChannelTriggerValue");
    const channel = state.channels.find((item) => item.channelId === channelId) || null;
    if (input) input.value = channel?.channelId || "";
    if (empty) empty.hidden = Boolean(channel);
    if (valueHost) {
      valueHost.hidden = !channel;
      valueHost.replaceChildren();
      if (channel) valueHost.append(campaignChannelOptionContent(channel, { inline: true }));
    }
    return channel;
  }

  function closeCampaignChannelMenu() {
    state.campaigns.channelMenuOpen = false;
    const menu = $("campaignChannelMenu");
    const trigger = $("campaignChannelTrigger");
    if (menu) menu.hidden = true;
    if (trigger) trigger.setAttribute("aria-expanded", "false");
  }

  function setCampaignChannel(channelId, { silent = false } = {}) {
    const previousPlatform = connectorPlatform(selectedCampaignChannel()?.connectorType);
    const channel = updateCampaignChannelTrigger(channelId);
    closeCampaignChannelMenu();
    if (!silent) {
      const platform = connectorPlatform(channel?.connectorType);
      if (platform !== previousPlatform) {
        state.campaigns.selectedContactIds = new Set();
        state.campaigns.audienceContactIds = new Set();
        state.campaigns.contactPage = 1;
      }
      renderCampaignMultiFilters();
      renderCampaignContactPicker();
      renderCampaignSelectedContacts();
      renderCampaignMessageComposer();
      ensureCampaignContactCatalogue().catch(() => {});
    }
  }

  function campaignChannelSearchHaystack(channel) {
    const profile = providerProfiles[channel.connectorType] || { label: channelStyle(channel).label || "" };
    return [
      channel.name,
      channel.channelId,
      profile.label,
      channelStyle(channel).label,
      campaignChannelIdentifier(channel),
      channel.setup?.verifiedName,
      channel.setup?.verifiedUsername,
      channel.setup?.verifiedPhoneNumber,
    ].filter(Boolean).join(" ").toLocaleLowerCase();
  }

  function renderCampaignChannelPicker() {
    const menu = $("campaignChannelMenu");
    const optionsHost = $("campaignChannelOptions");
    const trigger = $("campaignChannelTrigger");
    const search = $("campaignChannelSearch");
    if (!menu || !trigger) return;
    const host = optionsHost || menu;
    const current = $("campaignChannel")?.value || "";
    const keepOpen = Boolean(state.campaigns.channelMenuOpen);
    const needle = String(state.campaigns.channelSearch || "").trim().toLocaleLowerCase();
    if (search && search.value !== (state.campaigns.channelSearch || "")) {
      search.value = state.campaigns.channelSearch || "";
    }
    host.replaceChildren();
    const channels = state.channels
      .slice()
      .sort((left, right) => String(left.name || "").localeCompare(String(right.name || ""), undefined, { sensitivity: "base" }))
      .filter((channel) => !needle || campaignChannelSearchHaystack(channel).includes(needle));
    if (!state.channels.length) {
      host.append(element("div", "campaign-multi-filter-empty", "No channels connected yet."));
    } else if (!channels.length) {
      host.append(element("div", "campaign-multi-filter-empty", "No channels match this search."));
    } else {
      channels.forEach((channel) => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = `campaign-channel-option${channel.channelId === current ? " is-selected" : ""}`;
        option.role = "option";
        option.dataset.channelId = channel.channelId;
        option.setAttribute("aria-selected", String(channel.channelId === current));
        option.append(campaignChannelOptionContent(channel));
        option.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          state.campaigns.channelSearch = "";
          if (search) search.value = "";
          setCampaignChannel(channel.channelId);
        });
        host.append(option);
      });
    }
    updateCampaignChannelTrigger(current);
    state.campaigns.channelMenuOpen = keepOpen;
    menu.hidden = !keepOpen;
    trigger.setAttribute("aria-expanded", String(keepOpen));
  }

  function contactBoundChannelIds(contact = {}) {
    const ids = new Set();
    if (contact.channelId) ids.add(String(contact.channelId));
    asItems(contact.identities).forEach((identity) => {
      if (identity.channelId) ids.add(String(identity.channelId));
      asItems(identity.bindings).forEach((binding) => {
        if (binding?.channelId) ids.add(String(binding.channelId));
      });
    });
    return [...ids];
  }

  function contactActivePlatforms(contact = {}) {
    return Object.entries(contactPlatformIds(contact))
      .filter(([, value]) => value)
      .map(([platform]) => platform);
  }

  function campaignContactMessagingId(contact, channel = selectedCampaignChannel()) {
    if (!contact) return "";
    const platform = connectorPlatform(channel?.connectorType);
    const ids = contactPlatformIds(contact);
    if (platform && ids[platform]) return String(ids[platform]);
    const preferred = Object.entries(ids).find(([, value]) => value);
    if (preferred?.[1]) return String(preferred[1]);
    const profile = String(contact.channelProfileId || "").trim();
    if (profile && profile !== "—") return profile;
    const phone = String(contact.phone || "").trim();
    if (phone && phone !== "—") return phone;
    return String(contact.contactId || "").trim();
  }

  function campaignAudienceRowKey(contactId, platform = "") {
    return `${String(contactId || "")}::${String(platform || "")}`;
  }

  function parseCampaignAudienceRowKey(key) {
    const value = String(key || "");
    const index = value.lastIndexOf("::");
    if (index < 0) return { contactId: value, platform: "" };
    return {
      contactId: value.slice(0, index),
      platform: value.slice(index + 2),
    };
  }

  function campaignPlatformLabel(platform) {
    if (!platform) return "—";
    return identityPlatforms[platform]?.label || capitalize(platform);
  }

  function campaignContactInferredPlatform(contact = {}) {
    const active = contactActivePlatforms(contact).find(Boolean);
    if (active) return active;
    const linkedChannel = (state.channels || []).find((item) => item.channelId === contact.channelId) || null;
    return connectorPlatform(contact.connectorType || linkedChannel?.connectorType) || "";
  }

  function campaignContactPlatformRows(contact) {
    if (!contact?.contactId) return [];
    const ids = contactPlatformIds(contact);
    const messagingPlatforms = Object.keys(identityPlatforms).filter((platform) => platform !== "email");
    const rows = messagingPlatforms
      .filter((platform) => String(ids[platform] || "").trim())
      .map((platform) => ({
        contact,
        contactId: contact.contactId,
        platform,
        profileId: String(ids[platform]).trim(),
        rowKey: campaignAudienceRowKey(contact.contactId, platform),
      }));
    if (rows.length) return rows;
    const inferredPlatform = campaignContactInferredPlatform(contact);
    const fallbackId = (inferredPlatform && ids[inferredPlatform])
      || String(contact.channelProfileId || "").trim()
      || campaignContactMessagingId(contact)
      || contact.contactId;
    const profileId = String(fallbackId || "").trim();
    return [{
      contact,
      contactId: contact.contactId,
      platform: inferredPlatform,
      profileId: profileId && profileId !== "—" ? profileId : String(contact.contactId || ""),
      rowKey: campaignAudienceRowKey(contact.contactId, inferredPlatform),
    }];
  }

  function filteredCampaignContactRows() {
    const platform = connectorPlatform(selectedCampaignChannel()?.connectorType);
    if (!platform) return [];
    const selectedPlatforms = state.campaigns.contactFilters?.platforms || new Set();
    let rows = filteredCampaignContacts().flatMap(campaignContactPlatformRows)
      .filter((row) => row.platform === platform && String(contactPlatformIds(row.contact)[platform] || "").trim());
    if (selectedPlatforms.size) {
      rows = rows.filter((row) => row.platform && selectedPlatforms.has(row.platform));
    }
    return rows;
  }

  function formatCampaignAudienceEntry(contact, platform = "") {
    const name = String(contact?.displayName || contact?.contactId || "Contact").trim();
    const ids = contactPlatformIds(contact || {});
    const id = platform && ids[platform]
      ? String(ids[platform])
      : campaignContactMessagingId(contact);
    const platformLabel = platform ? campaignPlatformLabel(platform) : "";
    if (id && platformLabel) return `${name} [${platformLabel}] <${id}>`;
    return id ? `${name} <${id}>` : name;
  }

  function campaignFilterOptionLists() {
    const pool = campaignContactPool();
    const channels = state.channels
      .slice()
      .sort((left, right) => String(left.name || "").localeCompare(String(right.name || ""), undefined, { sensitivity: "base" }))
      .map((channel) => ({
        value: channel.channelId,
        label: [channel.name, campaignChannelIdentifier(channel)].filter(Boolean).join(" · "),
      }));
    const platforms = Object.keys(identityPlatforms)
      .filter((platform) => platform !== "email")
      .map((platform) => ({ value: platform, label: identityPlatforms[platform].label }));
    const companies = [...new Set(pool
      .map((contact) => String(contact.company || "").trim())
      .filter(Boolean))]
      .sort((left, right) => left.localeCompare(right, undefined, { sensitivity: "base" }))
      .map((company) => ({ value: company, label: company }));
    const tags = [...new Set([
      ...(state.workspaceTags || []),
      ...pool.flatMap((contact) => contact.tags || []),
    ].map((tag) => String(tag || "").trim()).filter(Boolean))]
      .sort((left, right) => left.localeCompare(right, undefined, { sensitivity: "base" }))
      .map((tag) => ({ value: tag, label: tag }));
    return { channels, platforms, companies, tags };
  }

  function filteredCampaignContacts() {
    const needle = String(state.campaigns.contactFilter || "").trim().toLocaleLowerCase();
    const filters = state.campaigns.contactFilters || {};
    const selectedChannels = filters.channels || new Set();
    const selectedPlatforms = filters.platforms || new Set();
    const selectedCompanies = filters.companies || new Set();
    const selectedTags = filters.tags || new Set();
    return campaignContactPool().filter((contact) => {
      if (selectedChannels.size) {
        const bound = new Set(contactBoundChannelIds(contact));
        if (![...selectedChannels].some((channelId) => bound.has(channelId))) return false;
      }
      if (selectedPlatforms.size) {
        const platforms = new Set(contactActivePlatforms(contact));
        if (![...selectedPlatforms].some((platform) => platforms.has(platform))) return false;
      }
      if (selectedCompanies.size) {
        if (!selectedCompanies.has(String(contact.company || "").trim())) return false;
      }
      if (selectedTags.size) {
        const tags = new Set((contact.tags || []).map((tag) => String(tag || "").trim()));
        if (![...selectedTags].some((tag) => tags.has(tag))) return false;
      }
      if (!needle) return true;
      const ids = contactPlatformIds(contact);
      const haystack = [
        contact.displayName,
        contact.company,
        ...(contact.tags || []),
        contact.channelProfileId,
        contact.phone,
        contact.email,
        ...Object.values(ids),
        ...contactBoundChannelIds(contact).map((channelId) => state.channels.find((channel) => channel.channelId === channelId)?.name || channelId),
      ].join(" ").toLocaleLowerCase();
      return haystack.includes(needle);
    });
  }

  function renderCampaignMultiFilters() {
    const lists = campaignFilterOptionLists();
    document.querySelectorAll("[data-campaign-filter]").forEach((host) => {
      const key = host.dataset.campaignFilter;
      const selected = state.campaigns.contactFilters[key] || new Set();
      const trigger = host.querySelector(".campaign-multi-filter-trigger");
      const menu = host.querySelector(".campaign-multi-filter-menu");
      if (!trigger || !menu) return;
      const count = selected.size;
      const anyLabel = {
        channels: "Any channel",
        platforms: "Any platform",
        companies: "Any company",
        tags: "Any tags",
      }[key] || "Any";
      trigger.textContent = count
        ? `${count} selected`
        : anyLabel;
      trigger.classList.toggle("has-selection", count > 0);
      const query = String(state.campaigns.contactFilterQueries[key] || "").trim().toLocaleLowerCase();
      const options = (lists[key] || []).filter((option) => !query || option.label.toLocaleLowerCase().includes(query));
      menu.replaceChildren();
      const search = document.createElement("input");
      search.className = "text-field campaign-multi-filter-search";
      search.type = "search";
      search.placeholder = "Search…";
      search.value = state.campaigns.contactFilterQueries[key] || "";
      search.addEventListener("input", (event) => {
        state.campaigns.contactFilterQueries[key] = event.target.value || "";
        renderCampaignMultiFilters();
        const nextHost = document.querySelector(`[data-campaign-filter="${key}"]`);
        const nextMenu = nextHost?.querySelector(".campaign-multi-filter-menu");
        const nextSearch = nextMenu?.querySelector(".campaign-multi-filter-search");
        if (nextMenu) nextMenu.hidden = false;
        if (nextHost) nextHost.classList.add("is-open");
        if (nextSearch) {
          nextSearch.focus();
          const end = nextSearch.value.length;
          nextSearch.setSelectionRange(end, end);
        }
      });
      menu.append(search);
      if (!options.length) {
        menu.append(element("div", "campaign-multi-filter-empty", "No matching options"));
        return;
      }
      options.forEach((option) => {
        const row = document.createElement("label");
        row.className = "campaign-multi-filter-option";
        const checked = selected.has(option.value);
        row.innerHTML = `<input type="checkbox" data-campaign-filter-value="${escapeHtml(option.value)}" ${checked ? "checked" : ""}>
          <span>${escapeHtml(option.label)}</span>`;
        row.querySelector("input")?.addEventListener("change", (event) => {
          const next = new Set(state.campaigns.contactFilters[key] || []);
          if (event.target.checked) next.add(option.value);
          else next.delete(option.value);
          state.campaigns.contactFilters[key] = next;
          state.campaigns.contactPage = 1;
          renderCampaignMultiFilters();
          renderCampaignContactPicker();
          const openHost = document.querySelector(`[data-campaign-filter="${key}"]`);
          if (openHost) {
            openHost.classList.add("is-open");
            const openMenu = openHost.querySelector(".campaign-multi-filter-menu");
            const openTrigger = openHost.querySelector(".campaign-multi-filter-trigger");
            if (openMenu) openMenu.hidden = false;
            if (openTrigger) openTrigger.setAttribute("aria-expanded", "true");
          }
        });
        menu.append(row);
      });
    });
  }

  function resetCampaignCreateForm() {
    $("campaignCreateForm")?.reset();
    Object.assign(state.campaigns, {
      audienceSource: "contacts", uploadMode: "file", uploadHeaders: [], uploadRows: [],
      fieldMapping: { displayName: "", profileId: "", company: "", tags: "" },
      selectedContactIds: new Set(), audienceContactIds: new Set(),
      audienceSearch: "", contactCandidates: [], channelSearch: "", channelMenuOpen: false,
      templates: [], templateKey: "", variableMappings: [], textVariables: [],
    });
    ["campaignName", "campaignChannel", "campaignChannelSearch", "campaignTemplateSelect", "campaignTemplateSearch",
      "campaignMessageText", "campaignUploadUrl", "campaignUploadFile", "campaignAudienceSearch"].forEach((id) => {
      if ($(id)) $(id).value = "";
    });
    closeCampaignChannelMenu();
    $("campaignVariableFields")?.replaceChildren();
    $("campaignTextVariableFields")?.replaceChildren();
    if ($("campaignTemplateOptions")) $("campaignTemplateOptions").hidden = true;
    $("campaignTemplateSearch")?.setAttribute("aria-expanded", "false");
    clearCampaignContactFilters();
    renderCampaignCreateForm();
  }

  function renderCampaignCreateForm() {
    renderCampaignChannelPicker();
    const audience = state.campaigns.audienceSource === "upload" ? "upload" : "contacts";
    document.querySelectorAll('input[name="campaignAudience"]').forEach((input) => {
      input.checked = input.value === audience;
    });
    $("campaignContactsAudience").hidden = audience !== "contacts";
    $("campaignUploadAudience").hidden = audience !== "upload";
    const uploadMode = state.campaigns.uploadMode === "url" ? "url" : "file";
    document.querySelectorAll('input[name="campaignUploadMode"]').forEach((input) => {
      input.checked = input.value === uploadMode;
    });
    $("campaignUploadFileLabel").hidden = uploadMode !== "file";
    $("campaignUploadUrlLabel").hidden = uploadMode !== "url";
    $("campaignLoadUploadUrl").hidden = uploadMode !== "url";
    renderCampaignMultiFilters();
    renderCampaignContactPicker();
    renderCampaignSelectedContacts();
    renderCampaignFieldMapping();
    renderCampaignUploadPreview();
    renderCampaignMessageComposer();
  }

  function campaignContactTagsLabel(contact) {
    const tags = Array.isArray(contact?.tags) ? contact.tags.map((tag) => String(tag || "").trim()).filter(Boolean) : [];
    return tags.length ? tags.join(", ") : "—";
  }

  function updateCampaignAddSelectedButton() {
    const button = $("campaignAddSelected");
    if (!button) return;
    const count = state.campaigns.selectedContactIds.size;
    const loading = state.campaigns.catalogueLoading && !state.campaigns.catalogueLoaded;
    button.disabled = count < 1 || loading;
    if (loading && count < 1) button.textContent = "Loading contacts…";
    else if (count) button.textContent = `Add ${count.toLocaleString()} Contact${count === 1 ? "" : "s"}`;
    else button.textContent = "Add to campaign";
  }

  function renderCampaignContactPicker() {
    const host = $("campaignContactList");
    const table = $("campaignContactTable");
    const loadingEl = $("campaignContactLoading");
    if (!host) return;
    const rows = filteredCampaignContactRows();
    state.campaigns.contactCandidates = rows;
    const pageSize = CAMPAIGN_CONTACT_PAGE_SIZE;
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize) || 1);
    if (state.campaigns.contactPage > totalPages) state.campaigns.contactPage = totalPages;
    if (state.campaigns.contactPage < 1) state.campaigns.contactPage = 1;
    const page = state.campaigns.contactPage;
    const start = (page - 1) * pageSize;
    const pageItems = rows.slice(start, start + pageSize);
    const loading = state.campaigns.catalogueLoading && !state.campaigns.catalogueLoaded;
    const contactCount = filteredCampaignContacts().length;
    const expectedTotal = Math.max(
      Number(state.campaigns.catalogueExpectedTotal) || 0,
      Number(state.contactTotal) || 0,
      contactCount,
    );
    if (loadingEl) {
      loadingEl.hidden = !loading;
      const label = loadingEl.querySelector("span:not(.auth-spinner)");
      if (label) {
        label.textContent = rows.length && expectedTotal > contactCount
          ? `Loading contacts… ${contactCount.toLocaleString()} of ${expectedTotal.toLocaleString()}`
          : "Loading contacts…";
      }
    }
    if (table) table.classList.toggle("is-loading", loading);
    host.replaceChildren();
    if (!selectedCampaignChannel()) {
      host.innerHTML = `<div class="campaign-empty-state">Select a channel to load contacts.</div>`;
    } else if (loading && !rows.length) {
      host.innerHTML = `<div class="campaign-empty-state">Loading contacts…</div>`;
    } else if (state.campaigns.catalogueError && !rows.length) {
      host.innerHTML = `<div class="campaign-empty-state">${escapeHtml(state.campaigns.catalogueError)}</div>`;
    } else if (!rows.length) {
      host.innerHTML = `<div class="campaign-empty-state">No contacts match these filters.</div>`;
    } else {
      for (const item of pageItems) {
        const row = document.createElement("label");
        row.className = "campaign-contact-item";
        const checked = state.campaigns.selectedContactIds.has(item.rowKey);
        const messagingId = item.profileId || "—";
        const platformLabel = campaignPlatformLabel(item.platform);
        const company = String(item.contact.company || "").trim() || "—";
        const tags = campaignContactTagsLabel(item.contact);
        row.innerHTML = `<span class="campaign-contact-check"><input type="checkbox" data-campaign-row-key="${escapeHtml(item.rowKey)}" ${checked ? "checked" : ""} ${loading ? "disabled" : ""}></span>
          <span class="campaign-contact-name" title="${escapeHtml(item.contact.displayName || "Contact")}">${escapeHtml(item.contact.displayName || "Contact")}</span>
          <span class="campaign-contact-platform" title="${escapeHtml(platformLabel)}">${escapeHtml(platformLabel)}</span>
          <span class="campaign-contact-id" title="${escapeHtml(messagingId)}">${escapeHtml(messagingId)}</span>
          <span class="campaign-contact-company" title="${escapeHtml(company)}">${escapeHtml(company)}</span>
          <span class="campaign-contact-tags" title="${escapeHtml(tags)}">${escapeHtml(tags)}</span>`;
        host.append(row);
      }
    }
    const selectAll = $("campaignContactSelectAll");
    if (selectAll) {
      const filteredKeys = rows.map((item) => item.rowKey);
      selectAll.disabled = loading || filteredKeys.length < 1;
      selectAll.checked = !loading && filteredKeys.length > 0 && filteredKeys.every((key) => state.campaigns.selectedContactIds.has(key));
      selectAll.indeterminate = !selectAll.checked && filteredKeys.some((key) => state.campaigns.selectedContactIds.has(key));
      selectAll.title = loading ? "Loading all contacts…" : "Select all filtered contacts";
    }
    const meta = $("campaignContactListMeta");
    if (meta) {
      const selected = state.campaigns.selectedContactIds.size;
      if (loading && !rows.length) meta.textContent = "Loading contacts…";
      else if (loading) {
        meta.textContent = `Loading contacts… ${contactCount.toLocaleString()}${expectedTotal > contactCount ? ` of ${expectedTotal.toLocaleString()}` : ""} loaded`;
      } else if (!rows.length) meta.textContent = "0 contacts";
      else {
        const from = start + 1;
        const to = Math.min(start + pageSize, rows.length);
        meta.textContent = `${from.toLocaleString()}–${to.toLocaleString()} of ${rows.length.toLocaleString()} · ${selected.toLocaleString()} selected across all pages`;
      }
    }
    const pagination = $("campaignContactPagination");
    const pageLabel = $("campaignContactPageLabel");
    const prev = $("campaignContactPrev");
    const next = $("campaignContactNext");
    const showPagination = rows.length > pageSize;
    if (pagination) {
      pagination.hidden = !showPagination;
      pagination.setAttribute("aria-hidden", showPagination ? "false" : "true");
    }
    if (pageLabel) {
      pageLabel.textContent = loading && expectedTotal > contactCount
        ? `Page ${page} · loading…`
        : `Page ${page} of ${totalPages}`;
    }
    if (prev) prev.disabled = page <= 1 || loading;
    if (next) next.disabled = page >= totalPages || !rows.length || loading;
    updateCampaignAddSelectedButton();
  }

  function clearCampaignContactFilters() {
    state.campaigns.contactFilters = {
      channels: new Set(),
      platforms: new Set(),
      companies: new Set(),
      tags: new Set(),
    };
    state.campaigns.contactFilterQueries = {
      channels: "",
      platforms: "",
      companies: "",
      tags: "",
    };
    state.campaigns.contactFilter = "";
    state.campaigns.contactPage = 1;
    const search = $("campaignContactSearch");
    if (search) search.value = "";
    renderCampaignMultiFilters();
    renderCampaignContactPicker();
  }

  function addSelectedContactsToCampaign() {
    let added = 0;
    for (const rowKey of state.campaigns.selectedContactIds) {
      if (state.campaigns.audienceContactIds.has(rowKey)) continue;
      state.campaigns.audienceContactIds.add(rowKey);
      added += 1;
    }
    state.campaigns.selectedContactIds = new Set();
    renderCampaignContactPicker();
    renderCampaignSelectedContacts();
    showToast("Contacts added", `${added} contact(s) added to the campaign.`);
  }

  function contactPlatformSummary(contact) {
    const ids = contactPlatformIds(contact);
    return Object.entries(ids).filter(([, value]) => value).map(([platform, value]) => `${capitalize(platform)} ${value}`).join(" · ") || "No messaging ID";
  }

  function renderCampaignSelectedContacts() {
    const host = $("campaignAudienceTags");
    const input = $("campaignAudienceInput");
    const keys = [...state.campaigns.audienceContactIds];
    const needle = String(state.campaigns.audienceSearch || "").trim().toLocaleLowerCase();
    if (input) {
      state.campaigns.audienceInputSyncing = true;
      input.value = keys.map((rowKey) => {
        const { contactId, platform } = parseCampaignAudienceRowKey(rowKey);
        const contact = findCampaignContact(contactId) || { contactId, displayName: contactId };
        return formatCampaignAudienceEntry(contact, platform);
      }).join(", ");
      state.campaigns.audienceInputSyncing = false;
    }
    if (host) {
      host.replaceChildren();
      if (!keys.length) {
        host.append(element("div", "campaign-empty-state", "No recipients added yet."));
      } else {
        let visible = 0;
        keys.forEach((rowKey) => {
          const { contactId, platform } = parseCampaignAudienceRowKey(rowKey);
          const contact = findCampaignContact(contactId) || { contactId, displayName: contactId };
          const ids = contactPlatformIds(contact);
          const messagingId = (platform && ids[platform]) || campaignContactMessagingId(contact) || contactId;
          const platformLabel = campaignPlatformLabel(platform);
          const company = String(contact.company || "").trim() || "—";
          const tags = campaignContactTagsLabel(contact);
          if (needle) {
            const haystack = [
              contact.displayName,
              contactId,
              platformLabel,
              messagingId,
              company,
              tags,
            ].join(" ").toLocaleLowerCase();
            if (!haystack.includes(needle)) return;
          }
          visible += 1;
          const row = document.createElement("div");
          row.className = "campaign-audience-row";
          row.role = "listitem";
          row.innerHTML = `
            <span class="campaign-contact-name" title="${escapeHtml(contact.displayName || contactId)}">${escapeHtml(contact.displayName || contactId)}</span>
            <span class="campaign-contact-platform" title="${escapeHtml(platformLabel)}">${escapeHtml(platformLabel)}</span>
            <span class="campaign-contact-id" title="${escapeHtml(messagingId)}">${escapeHtml(messagingId)}</span>
            <span class="campaign-contact-company" title="${escapeHtml(company)}">${escapeHtml(company)}</span>
            <span class="campaign-contact-tags" title="${escapeHtml(tags)}">${escapeHtml(tags)}</span>
            <button class="campaign-audience-remove" type="button" data-action="campaign-remove-contact" data-audience-key="${escapeHtml(rowKey)}" aria-label="Remove ${escapeHtml(contact.displayName || contactId)}">Remove</button>`;
          host.append(row);
        });
        if (!visible) {
          host.append(element("div", "campaign-empty-state", "No recipients match this search."));
        }
      }
    }
    const help = $("campaignAudienceHelp");
    if (help) {
      help.textContent = keys.length
        ? `${keys.length.toLocaleString()} recipient${keys.length === 1 ? "" : "s"} ready to send.`
        : "No recipients added yet.";
    }
    const clearAudience = $("campaignClearAudience");
    if (clearAudience) clearAudience.disabled = !keys.length;
    renderCampaignMessagePreview();
  }

  function campaignFieldMappingByColumn() {
    const byColumn = {};
    const mapping = state.campaigns.fieldMapping || {};
    for (const target of CAMPAIGN_CONTACT_TARGETS) {
      const header = String(mapping[target.key] || "").trim();
      if (header) byColumn[header] = target.key;
    }
    return byColumn;
  }

  function assignCampaignCsvColumnField(column, targetKey) {
    const header = String(column || "").trim();
    if (!header) return;
    const mapping = { ...(state.campaigns.fieldMapping || {}) };
    for (const target of CAMPAIGN_CONTACT_TARGETS) {
      if (mapping[target.key] === header) mapping[target.key] = "";
    }
    const nextTarget = String(targetKey || "").trim();
    if (nextTarget && CAMPAIGN_CONTACT_TARGETS.some((target) => target.key === nextTarget)) {
      mapping[nextTarget] = header;
    }
    state.campaigns.fieldMapping = {
      displayName: mapping.displayName || "",
      profileId: mapping.profileId || "",
      company: mapping.company || "",
      tags: mapping.tags || "",
    };
  }

  function renderCampaignFieldMapping() {
    const host = $("campaignFieldMapping");
    if (!host) return;
    const headers = state.campaigns.uploadHeaders || [];
    if (!headers.length) {
      host.hidden = true;
      host.replaceChildren();
      return;
    }
    host.hidden = false;
    host.replaceChildren();
    const title = document.createElement("p");
    title.className = "import-chat-preview-title";
    title.textContent = "Map CSV columns to contact fields";
    host.append(title);
    const byColumn = campaignFieldMappingByColumn();
    const table = document.createElement("table");
    table.className = "campaign-mapping-table";
    table.innerHTML = `<thead><tr><th>CSV column</th><th>Contact field</th></tr></thead>`;
    const body = document.createElement("tbody");
    for (const header of headers) {
      const row = document.createElement("tr");
      const selected = byColumn[header] || "";
      const options = [`<option value="">Don’t import</option>`]
        .concat(CAMPAIGN_CONTACT_TARGETS.map((target) => {
          const takenByOther = Boolean(state.campaigns.fieldMapping?.[target.key])
            && state.campaigns.fieldMapping[target.key] !== header;
          const label = target.required ? `${target.label} (required)` : target.label;
          return `<option value="${escapeHtml(target.key)}" ${selected === target.key ? "selected" : ""} ${takenByOther ? "disabled" : ""}>${escapeHtml(label)}</option>`;
        }))
        .join("");
      row.innerHTML = `<td><strong>${escapeHtml(header)}</strong><span class="subtle">From uploaded CSV</span></td>
        <td><select class="text-field" data-campaign-csv-column="${escapeHtml(header)}">${options}</select></td>`;
      body.append(row);
    }
    table.append(body);
    host.append(table);
    const note = document.createElement("p");
    note.className = `subtle campaign-mapping-note${state.campaigns.fieldMapping?.profileId ? "" : " is-warning"}`;
    note.textContent = state.campaigns.fieldMapping?.profileId
      ? `Messaging ID mapped from “${state.campaigns.fieldMapping.profileId}”.`
      : "Messaging ID / Phone is required — map one CSV column to it.";
    host.append(note);
  }

  function renderCampaignUploadPreview() {
    const host = $("campaignUploadPreview");
    if (!host) return;
    const rows = state.campaigns.uploadRows || [];
    if (!rows.length) {
      host.hidden = true;
      host.textContent = "";
      return;
    }
    host.hidden = false;
    host.textContent = `${rows.length.toLocaleString()} contact${rows.length === 1 ? "" : "s"} ready.`;
  }

  function openCampaignTemplateMenu() {
    const menu = $("campaignTemplateOptions");
    const search = $("campaignTemplateSearch");
    if (!menu || !search) return;
    renderCampaignTemplateOptions();
    menu.hidden = false;
    search.setAttribute("aria-expanded", "true");
    search.focus();
  }

  function renderCampaignMessageComposer() {
    const channel = selectedCampaignChannel();
    if ($("campaignMessageEmpty")) $("campaignMessageEmpty").hidden = Boolean(channel);
    const whatsapp = isWhatsAppCampaignChannel(channel);
    $("campaignWhatsAppComposer").hidden = !whatsapp;
    $("campaignTextComposer").hidden = whatsapp || !channel;
    if (whatsapp) {
      loadCampaignTemplates().catch(() => {});
      renderCampaignTemplateVariables();
    } else if (channel) {
      renderCampaignTextVariables();
    } else {
      renderCampaignMessagePreview();
    }
  }

  function campaignPreviewSampleContext() {
    const audienceIds = [...state.campaigns.audienceContactIds];
    if (state.campaigns.audienceSource === "upload" && state.campaigns.uploadRows?.length) {
      const row = state.campaigns.uploadRows[0] || {};
      const profileHeader = state.campaigns.fieldMapping.profileId;
      const nameHeader = state.campaigns.fieldMapping.displayName;
      const companyHeader = state.campaigns.fieldMapping.company;
      const tagsHeader = state.campaigns.fieldMapping.tags;
      const contact = {
        displayName: String(row[nameHeader] || row[profileHeader] || "Sample contact"),
        company: String(row[companyHeader] || ""),
        tags: String(row[tagsHeader] || "").split(/[,;]/).map((tag) => tag.trim()).filter(Boolean),
        channelProfileId: String(row[profileHeader] || ""),
        profileId: String(row[profileHeader] || ""),
      };
      return { contact, row, profileId: contact.channelProfileId, label: contact.displayName };
    }
    if (audienceIds.length) {
      const { contactId, platform } = parseCampaignAudienceRowKey(audienceIds[0]);
      const contact = findCampaignContact(contactId) || { contactId, displayName: contactId };
      const ids = contactPlatformIds(contact);
      const profileId = (platform && ids[platform]) || campaignContactMessagingId(contact);
      return {
        contact,
        row: {},
        profileId,
        label: contact.displayName || "Sample contact",
      };
    }
    const candidate = state.campaigns.contactCandidates[0];
    if (candidate?.contact) {
      return {
        contact: candidate.contact,
        row: {},
        profileId: candidate.profileId || campaignContactMessagingId(candidate.contact),
        label: candidate.contact.displayName || "Sample contact",
      };
    }
    const contact = state.contacts[0] || null;
    if (!contact) return { contact: { displayName: "Sample contact" }, row: {}, profileId: "", label: "Sample contact" };
    return {
      contact,
      row: {},
      profileId: campaignContactMessagingId(contact),
      label: contact.displayName || "Sample contact",
    };
  }

  function resolveCampaignPreviewValue(mapping, context) {
    const source = String(mapping?.source || "").trim();
    const value = String(mapping?.value ?? "").trim();
    if (!source || source === "constant" || source === "manual") return value;
    if (source === "upload" || source === "url") return value;
    if (source.startsWith("field.")) return String(context.row?.[source.slice(6)] ?? "").trim();
    if (source.startsWith("contact.")) {
      const key = source.slice("contact.".length);
      if (key === "displayName" || key === "name") return String(context.contact?.displayName || "").trim();
      if (key === "company") return String(context.contact?.company || "").trim();
      if (key === "tags") return Array.isArray(context.contact?.tags) ? context.contact.tags.join(", ") : "";
      if (key === "profileId" || key === "channelProfileId") {
        return String(context.profileId || context.contact?.channelProfileId || "").trim();
      }
      if (key === "email") return String(context.contact?.email || "").trim();
      if (key === "phone") {
        const phone = String(context.contact?.phone || "").trim();
        return phone === "—" ? "" : phone;
      }
      return String(context.contact?.[key] ?? "").trim();
    }
    if (source === "channel.name") {
      return String(context.channel?.name || selectedCampaignChannel()?.name || "").trim();
    }
    if (source === "workspace.name") {
      return String(state.workspace?.displayName || state.workspace?.name || "").trim();
    }
    if (source === "agent.displayName") {
      return String(state.currentUser?.displayName || state.currentUser?.email || "").trim();
    }
    return value;
  }

  function fillTemplatePreviewText(text, values) {
    return String(text || "").replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (match, rawKey) => {
      const key = String(rawKey || "").trim();
      if (Object.prototype.hasOwnProperty.call(values, key)) return String(values[key] ?? "").trim() ? String(values[key]) : match;
      const index = Number(key);
      if (Number.isInteger(index) && Object.prototype.hasOwnProperty.call(values, String(index))) {
        return String(values[String(index)] ?? "").trim() ? String(values[String(index)]) : match;
      }
      return match;
    });
  }

  function renderCampaignMessagePreview() {
    const section = $("campaignMessagePreview");
    const host = $("campaignMessagePreviewContent");
    const hint = $("campaignMessagePreviewHint");
    if (!section || !host) return;
    const channel = selectedCampaignChannel();
    host.replaceChildren();
    if (!channel) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    const sample = campaignPreviewSampleContext();
    if (hint) hint.textContent = `Preview for ${sample.label}`;
    const whatsapp = isWhatsAppCampaignChannel(channel);
    if (whatsapp) {
      const template = selectedCampaignTemplate();
      if (!template) {
        host.append(element("p", "campaign-message-preview-empty", "Choose a WhatsApp template to preview the message."));
        return;
      }
      syncCampaignVariableMappingsFromDom();
      const values = {};
      for (const mapping of state.campaigns.variableMappings || []) {
        if (mapping.kind === "media") continue;
        const resolved = resolveCampaignPreviewValue(mapping, sample);
        if (mapping.parameterName) values[mapping.parameterName] = resolved;
        if (mapping.parameterIndex != null) values[String(mapping.parameterIndex + 1)] = resolved;
        values[mapping.id] = resolved;
      }
      const preview = element("div", "whatsapp-template-preview campaign-preview-card");
      const header = templateLibraryComponent(template, "HEADER");
      if (header) {
        const format = String(header.format || "TEXT").toUpperCase();
        if (format === "TEXT" && header.text) {
          preview.append(element("strong", "template-preview-header", fillTemplatePreviewText(header.text, values)));
        } else {
          const media = element("div", "template-preview-media");
          media.append(
            element("span", "", format === "VIDEO" ? "▶" : format === "DOCUMENT" ? "▤" : "▧"),
            element("small", "", `${capitalize(format.toLocaleLowerCase())} header`)
          );
          preview.append(media);
        }
      }
      const bodyText = fillTemplatePreviewText(String(templateLibraryComponent(template, "BODY")?.text || ""), values)
        || "No body text provided.";
      preview.append(element("p", "template-preview-body", bodyText));
      const footerText = String(templateLibraryComponent(template, "FOOTER")?.text || "").trim();
      if (footerText) preview.append(element("small", "template-preview-footer", footerText));
      const buttons = templateLibraryButtons(template);
      if (buttons.length) {
        const buttonHost = element("div", "template-preview-buttons");
        buttons.forEach((button) => buttonHost.append(element("span", "", String(button?.text || button?.type || "Action"))));
        preview.append(buttonHost);
      }
      host.append(preview);
      return;
    }
    const text = $("campaignMessageText")?.value || "";
    if (!text.trim()) {
      host.append(element("p", "campaign-message-preview-empty", "Compose a message to see the preview."));
      return;
    }
    const variables = [...($("campaignTextVariableFields")?.querySelectorAll("[data-text-variable]") || [])].map((row) => ({
      key: row.dataset.textVariable,
      source: row.querySelector(".campaign-text-source")?.value || "",
      value: row.querySelector(".campaign-text-value")?.value?.trim() || "",
    }));
    const map = Object.fromEntries(variables.map((item) => [item.key, resolveCampaignPreviewValue(item, sample)]));
    const rendered = fillTemplatePreviewText(text, map);
    const bubble = element("div", "campaign-text-preview-card");
    bubble.append(element("p", "template-preview-body", rendered));
    host.append(bubble);
  }

  function isApprovedWhatsAppTemplate(template) {
    const status = String(template?.status || "").trim().toUpperCase();
    // Missing status is treated as usable, matching conversation template sends.
    return !status || status === "APPROVED";
  }

  async function loadCampaignTemplates() {
    const status = $("campaignTemplateStatus");
    const channel = selectedCampaignChannel();
    if (!channel || !isWhatsAppCampaignChannel(channel)) return;
    if (status) status.textContent = "Loading approved templates…";
    try {
      if (!state.whatsappTemplatesLoaded) await loadWhatsAppTemplateLibrary();
      await loadWhatsAppTemplateMappings();
      if (selectedCampaignChannel()?.channelId !== channel.channelId) return;
      state.campaigns.templates = (state.whatsappTemplates || [])
        .filter((template) => !template.channelId || template.channelId === channel.channelId)
        .filter(isApprovedWhatsAppTemplate);
      const selectedKey = state.campaigns.templateKey || $("campaignTemplateSelect")?.value || "";
      if (selectedKey && !state.campaigns.templates.some((template) => `${template.name}:${template.language?.code || template.language || ""}` === selectedKey)) {
        state.campaigns.templateKey = "";
        if ($("campaignTemplateSelect")) $("campaignTemplateSelect").value = "";
        if ($("campaignTemplateSearch")) $("campaignTemplateSearch").value = "";
      }
      renderCampaignTemplateOptions();
      renderCampaignTemplateVariables();
      renderCampaignMessagePreview();
      if (status) {
        status.textContent = state.campaigns.templates.length
          ? `${state.campaigns.templates.length} approved template${state.campaigns.templates.length === 1 ? "" : "s"} available`
          : "No approved templates found for this channel.";
      }
    } catch (error) {
      if (status) status.textContent = error.message || "Could not load templates.";
    }
  }

  function renderCampaignTemplateOptions() {
    const menu = $("campaignTemplateOptions");
    const search = $("campaignTemplateSearch");
    if (!menu || !search) return;
    const selected = selectedCampaignTemplate();
    const selectedLabel = selected ? `${selected.name} (${selected.language?.code || selected.language || "en"})` : "";
    const searchText = String(search.value || "").trim();
    // The selected display label is not a search query. Reopening lists all templates.
    const needle = searchText === selectedLabel ? "" : searchText.toLocaleLowerCase();
    menu.replaceChildren();
    const templates = state.campaigns.templates.filter((template) => {
      if (!needle) return true;
      return `${template.name || ""} ${template.language?.code || ""}`.toLocaleLowerCase().includes(needle);
    });
    templates.forEach((template) => {
      const key = `${template.name}:${template.language?.code || template.language || ""}`;
      const option = document.createElement("button");
      option.type = "button";
      option.className = "searchable-combobox-option";
      option.role = "option";
      option.dataset.templateKey = key;
      option.textContent = `${template.name} (${template.language?.code || template.language || "en"})`;
      option.addEventListener("click", () => {
        state.campaigns.templateKey = key;
        $("campaignTemplateSelect").value = key;
        search.value = option.textContent;
        menu.hidden = true;
        search.setAttribute("aria-expanded", "false");
        renderCampaignTemplateVariables();
        renderCampaignMessagePreview();
      });
      menu.append(option);
    });
  }

  function selectedCampaignTemplate() {
    const key = state.campaigns.templateKey || $("campaignTemplateSelect")?.value || "";
    return state.campaigns.templates.find((template) => `${template.name}:${template.language?.code || template.language || ""}` === key) || null;
  }

  function campaignVariableSourceOptions({ includeFields = true, includeEmpty = true } = {}) {
    const options = [];
    if (includeEmpty) options.push({ value: "", label: "Select…" });
    options.push(
      { value: "contact.displayName", label: "Contact name" },
      { value: "contact.company", label: "Company" },
      { value: "contact.tags", label: "Tags" },
      { value: "contact.profileId", label: "Messaging ID" },
      { value: "contact.email", label: "Email" },
      { value: "contact.phone", label: "Phone" },
      { value: "channel.name", label: "Channel name" },
      { value: "workspace.name", label: "Workspace name" },
      { value: "agent.displayName", label: "Agent name" },
      { value: "constant", label: "Constant value" },
    );
    if (includeFields && state.campaigns.audienceSource === "upload") {
      for (const header of state.campaigns.uploadHeaders || []) {
        options.push({ value: `field.${header}`, label: `CSV: ${header}` });
      }
    }
    return options;
  }

  function campaignSourceUsesContactField(source) {
    const value = String(source || "").trim();
    return value.startsWith("contact.")
      || value.startsWith("field.")
      || value === "channel.name"
      || value === "workspace.name"
      || value === "agent.displayName";
  }

  function applyCampaignVariableValueState(row, sourceSelector, valueSelector) {
    const source = row.querySelector(sourceSelector);
    const value = row.querySelector(valueSelector);
    if (!source || !value) return;
    const locked = campaignSourceUsesContactField(source.value);
    if (locked) {
      value.value = "";
      value.readOnly = true;
      value.placeholder = "Mapped from contact";
      value.classList.add("is-readonly");
    } else {
      value.readOnly = false;
      value.classList.remove("is-readonly");
      if (!value.placeholder || value.placeholder === "Mapped from contact") {
        value.placeholder = sourceSelector.includes("text") ? "Used when source is constant" : "Optional constant";
      }
    }
  }

  function bindCampaignConstantAutoSelect(row, sourceSelector, valueSelector) {
    const source = row.querySelector(sourceSelector);
    const value = row.querySelector(valueSelector);
    if (!source || !value) return;
    applyCampaignVariableValueState(row, sourceSelector, valueSelector);
    value.addEventListener("input", () => {
      if (value.readOnly) return;
      if (!String(value.value || "").trim()) {
        syncCampaignVariableMappingsFromDom();
        renderCampaignMessagePreview();
        return;
      }
      if (source.value !== "constant") {
        if ([...source.options].some((option) => option.value === "constant")) source.value = "constant";
      }
      syncCampaignVariableMappingsFromDom();
      renderCampaignMessagePreview();
    });
  }

  function renderCampaignTemplateVariables() {
    const host = $("campaignVariableFields");
    if (!host) return;
    host.replaceChildren();
    const template = selectedCampaignTemplate();
    if (!template) {
      renderCampaignMessagePreview();
      return;
    }
    const descriptors = templateVariableDescriptors(template);
    const existing = new Map((state.campaigns.variableMappings || []).map((item) => [item.id, item]));
    const savedMappings = savedWhatsAppTemplateMappings({
      ...template,
      channelId: template.channelId || selectedCampaignChannel()?.channelId || state.campaigns.channelId || "",
    });
    const nextMappings = [];
    for (const descriptor of descriptors) {
      const saved = findSavedTemplateMapping(savedMappings, descriptor) || {};
      const current = existing.get(descriptor.id) || {};
      const row = document.createElement("div");
      row.className = "campaign-variable-row";
      row.dataset.variableId = descriptor.id;
      const sourceOptions = descriptor.kind === "media"
        ? [
          { value: "upload", label: "Upload file" },
          { value: "url", label: "Use URL" },
        ]
        : campaignVariableSourceOptions({ includeEmpty: true });
      let source = String(current.source || saved.source || "").trim();
      if (descriptor.kind === "media") {
        source = source === "url" ? "url" : "upload";
      } else if (String(current.value || saved.value || "").trim() && (!source || source === "constant")) {
        source = "constant";
      }
      const locked = descriptor.kind !== "media" && campaignSourceUsesContactField(source);
      const valueText = locked ? "" : (current.value || (source === "constant" ? (saved.value || "") : "") || "");
      row.innerHTML = `
        <label class="field-label">${escapeHtml(descriptor.label)}
          <select class="text-field campaign-variable-source">${sourceOptions.map((option) => `<option value="${escapeHtml(option.value)}" ${option.value === source ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}</select>
        </label>
        <label class="field-label campaign-variable-value-label">${descriptor.kind === "media" && source === "upload" ? "File" : "Value"}
          ${descriptor.kind === "media" && source === "upload"
    ? `<input class="text-field campaign-variable-file" type="file" accept="image/*,video/*,.pdf,application/pdf">`
    : `<input class="text-field campaign-variable-value${locked ? " is-readonly" : ""}" type="text" value="${escapeHtml(valueText)}" placeholder="${descriptor.kind === "media" ? "https://…" : locked ? "Mapped from contact" : "Optional constant"}" ${locked ? "readonly" : ""}>`}
        </label>`;
      host.append(row);
      nextMappings.push({
        id: descriptor.id,
        componentType: descriptor.componentType,
        componentIndex: descriptor.componentIndex,
        parameterIndex: descriptor.parameterIndex,
        parameterName: descriptor.parameterName || "",
        buttonIndex: descriptor.buttonIndex || 0,
        subType: descriptor.subType || "",
        kind: descriptor.kind,
        mediaType: descriptor.mediaType || "",
        source,
        value: valueText,
      });
      row.querySelector(".campaign-variable-source")?.addEventListener("change", () => {
        const nextSource = row.querySelector(".campaign-variable-source")?.value || "";
        if (campaignSourceUsesContactField(nextSource)) {
          const valueInput = row.querySelector(".campaign-variable-value");
          if (valueInput) valueInput.value = "";
        }
        syncCampaignVariableMappingsFromDom();
        renderCampaignTemplateVariables();
      });
      bindCampaignConstantAutoSelect(row, ".campaign-variable-source", ".campaign-variable-value");
    }
    state.campaigns.variableMappings = nextMappings;
    renderCampaignMessagePreview();
  }

  function syncCampaignVariableMappingsFromDom() {
    const host = $("campaignVariableFields");
    if (!host) return;
    state.campaigns.variableMappings = [...host.querySelectorAll("[data-variable-id]")].map((row) => {
      const id = row.dataset.variableId;
      const previous = state.campaigns.variableMappings.find((item) => item.id === id) || {};
      const source = row.querySelector(".campaign-variable-source")?.value || previous.source || "";
      let value = row.querySelector(".campaign-variable-value")?.value?.trim() || previous.value || "";
      if (campaignSourceUsesContactField(source)) value = "";
      return { ...previous, id, source, value };
    });
  }

  function renderCampaignTextVariables() {
    const host = $("campaignTextVariableFields");
    const text = $("campaignMessageText")?.value || "";
    if (!host) return;
    const keys = templatePlaceholders(text);
    const existing = new Map((state.campaigns.textVariables || []).map((item) => [item.key, item]));
    host.replaceChildren();
    const next = [];
    for (const key of keys) {
      const current = existing.get(key) || { key, source: "", value: "" };
      current.source = String(current.source || "").trim();
      if (String(current.value || "").trim() && (!current.source || current.source === "constant")) {
        current.source = "constant";
      }
      if (campaignSourceUsesContactField(current.source)) current.value = "";
      const locked = campaignSourceUsesContactField(current.source);
      const row = document.createElement("div");
      row.className = "campaign-variable-row";
      row.dataset.textVariable = key;
      const options = campaignVariableSourceOptions({ includeEmpty: true });
      row.innerHTML = `
        <label class="field-label">{{${escapeHtml(key)}}}
          <select class="text-field campaign-text-source">${options.map((option) => `<option value="${escapeHtml(option.value)}" ${option.value === current.source ? "selected" : ""}>${escapeHtml(option.label)}</option>`).join("")}</select>
        </label>
        <label class="field-label">Constant / override
          <input class="text-field campaign-text-value${locked ? " is-readonly" : ""}" type="text" value="${escapeHtml(current.value || "")}" placeholder="${locked ? "Mapped from contact" : "Used when source is constant"}" ${locked ? "readonly" : ""}>
        </label>`;
      host.append(row);
      row.querySelector(".campaign-text-source")?.addEventListener("change", () => {
        const source = row.querySelector(".campaign-text-source")?.value || "";
        const valueInput = row.querySelector(".campaign-text-value");
        if (campaignSourceUsesContactField(source) && valueInput) valueInput.value = "";
        applyCampaignVariableValueState(row, ".campaign-text-source", ".campaign-text-value");
        const value = valueInput?.value?.trim() || "";
        const item = state.campaigns.textVariables.find((entry) => entry.key === key);
        if (item) Object.assign(item, { source, value });
        renderCampaignMessagePreview();
      });
      bindCampaignConstantAutoSelect(row, ".campaign-text-source", ".campaign-text-value");
      row.querySelector(".campaign-text-value")?.addEventListener("input", () => {
        const source = row.querySelector(".campaign-text-source")?.value || "";
        const value = row.querySelector(".campaign-text-value")?.value?.trim() || "";
        const item = state.campaigns.textVariables.find((entry) => entry.key === key);
        if (item) Object.assign(item, { source, value });
      });
      next.push(current);
    }
    state.campaigns.textVariables = next;
    renderCampaignMessagePreview();
  }

  function parseCampaignCsv(text) {
    const rows = [];
    let current = "";
    let row = [];
    let inQuotes = false;
    const pushCell = () => { row.push(current); current = ""; };
    const pushRow = () => {
      if (row.some((cell) => String(cell || "").trim())) rows.push(row);
      row = [];
    };
    const input = String(text || "").replace(/^\uFEFF/, "");
    for (let index = 0; index < input.length; index += 1) {
      const char = input[index];
      const next = input[index + 1];
      if (inQuotes) {
        if (char === '"' && next === '"') { current += '"'; index += 1; }
        else if (char === '"') inQuotes = false;
        else current += char;
        continue;
      }
      if (char === '"') inQuotes = true;
      else if (char === ",") pushCell();
      else if (char === "\n") { pushCell(); pushRow(); }
      else if (char === "\r") continue;
      else current += char;
    }
    pushCell();
    pushRow();
    if (!rows.length) return { headers: [], records: [] };
    const headers = rows[0].map((header, index) => String(header || `Column ${index + 1}`).trim() || `Column ${index + 1}`);
    const records = rows.slice(1).map((cells) => {
      const record = {};
      headers.forEach((header, index) => { record[header] = String(cells[index] ?? "").trim(); });
      return record;
    }).filter((record) => Object.values(record).some(Boolean));
    return { headers, records };
  }

  function campaignRecipientChunks(recipients) {
    if (!Array.isArray(recipients) || !recipients.length) throw new Error("Select at least one recipient.");
    const chunks = []; let chunk = []; let bytes = 0;
    for (const recipient of recipients) {
      const size = new TextEncoder().encode(JSON.stringify(recipient)).length + 1;
      if (size > 128 * 1024) throw new Error("One contact row is too large. Remove unused columns and try again.");
      if (chunk.length && (chunk.length >= 50 || bytes + size > 128 * 1024)) { chunks.push(chunk); chunk = []; bytes = 0; }
      chunk.push(recipient); bytes += size;
    }
    if (chunk.length) chunks.push(chunk);
    return chunks;
  }

  async function applyCampaignUploadFile(file) {
    if (file.size > 10 * 1024 * 1024) throw new Error("Choose a file smaller than 10 MB.");
    if (!/\.(csv|txt|xlsx|xls)$/i.test(file.name)) throw new Error("Choose a CSV, XLSX, or XLS file.");
    if (/\.(xlsx|xls)$/i.test(file.name)) {
      const workbook = XLSX.read(await file.arrayBuffer(), {type:"array", cellFormula:false, cellHTML:false});
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet || !sheet["!ref"]) throw new Error("The first worksheet is empty. Place contacts in the first worksheet.");
      await applyCampaignCsvText(XLSX.utils.sheet_to_csv(sheet, {blankrows:false}), file.name);
    } else {
      await applyCampaignCsvText(await file.text(), file.name);
    }
  }

  async function applyCampaignCsvText(text, fileName = "contacts.csv") {
    const parsed = parseCampaignCsv(text);
    if (!parsed.headers.length) throw new Error("The CSV file has no header row.");
    state.campaigns.uploadHeaders = parsed.headers;
    state.campaigns.uploadRows = parsed.records;
    const lower = Object.fromEntries(parsed.headers.map((header) => [header.toLocaleLowerCase(), header]));
    state.campaigns.fieldMapping = {
      displayName: lower.name || lower.display_name || lower.fullname || "",
      profileId: lower.phone || lower.whatsapp || lower.mobile || lower.profile_id || lower.id || "",
      company: lower.company || "",
      tags: lower.tags || lower.tag || "",
    };
    renderCampaignFieldMapping();
    renderCampaignUploadPreview();
    if (isWhatsAppCampaignChannel()) renderCampaignTemplateVariables();
    else renderCampaignTextVariables();
    showToast("Contacts loaded", `${state.campaigns.uploadRows.length} rows from ${fileName}.`);
  }

  function campaignAppliedFilterSummary() {
    const filters = state.campaigns.contactFilters || {};
    const lists = campaignFilterOptionLists();
    const parts = [];
    const labelFor = (key, value) => lists[key]?.find((item) => item.value === value)?.label || value;
    [
      ["channels", "Channel"],
      ["platforms", "Platform"],
      ["companies", "Company"],
      ["tags", "Tags"],
    ].forEach(([key, label]) => {
      const selected = [...(filters[key] || [])];
      if (!selected.length) return;
      parts.push(`${label}: ${selected.map((value) => labelFor(key, value)).join(", ")}`);
    });
    const search = String(state.campaigns.contactFilter || "").trim();
    if (search) parts.push(`Search: “${search}”`);
    return parts;
  }

  function campaignSendConfirmationDetails({ name, channel, audienceSource, recipientCount }) {
    const profile = providerProfiles[channel.connectorType] || { label: channelStyle(channel).label || "Channel" };
    const identifier = campaignChannelIdentifier(channel);
    const lines = [
      `Campaign: ${name}`,
      `Channel: ${channel.name || channel.channelId}${identifier ? ` · ${profile.label} ${identifier}` : ` · ${profile.label}`}`,
      `Recipients: ${recipientCount}`,
      `Audience: ${audienceSource === "upload" ? "Uploaded CSV contacts" : "Selected contacts"}`,
    ];
    if (audienceSource === "contacts") {
      const filterLines = campaignAppliedFilterSummary();
      lines.push(filterLines.length ? `Filters: ${filterLines.join(" · ")}` : "Filters: None");
    } else {
      lines.push(`CSV rows: ${state.campaigns.uploadRows.length}`);
    }
    if (isWhatsAppCampaignChannel(channel)) {
      const template = selectedCampaignTemplate();
      lines.push(template
        ? `Message: Template ${template.name} (${template.language?.code || template.language || "en"})`
        : "Message: WhatsApp template");
    } else {
      const text = String($("campaignMessageText")?.value || "").trim();
      lines.push(text ? `Message: Text (${Math.min(text.length, 80)}${text.length > 80 ? "+" : ""} chars)` : "Message: Text");
    }
    return lines.join("\n");
  }

  function collectCampaignRecipients() {
    const audienceSource = state.campaigns.audienceSource === "upload" ? "upload" : "contacts";
    let recipients = [];
    if (audienceSource === "contacts") {
      const seen = new Set();
      for (const rowKey of state.campaigns.audienceContactIds) {
        const { contactId } = parseCampaignAudienceRowKey(rowKey);
        if (!contactId || seen.has(contactId)) continue;
        seen.add(contactId);
        recipients.push({ contactId });
      }
      if (!recipients.length) throw new Error("Select contacts and add them to the campaign list.");
    } else {
      if (!state.campaigns.uploadRows.length) throw new Error("Upload a CSV or load a CSV URL first.");
      if (!state.campaigns.fieldMapping.profileId) throw new Error("Map a CSV column to Messaging ID / Phone.");
      recipients = state.campaigns.uploadRows.map((row) => ({ row }));
    }
    return { audienceSource, recipients };
  }

  async function buildCampaignPayload({ name, channel, audienceSource, recipients, scheduledAt = "" }) {
    const payload = {
      name,
      channelId: channel.channelId,
      audienceSource,
      recipients,
      fieldMapping: {
        ...(audienceSource === "upload" ? state.campaigns.fieldMapping : {}),
        __campaignDetails: {
          platform: connectorPlatform(channel.connectorType),
          channelName: channel.name || channel.channelId,
          channelIdentifier: campaignChannelIdentifier(channel),
          filters: audienceSource === "contacts" ? campaignAppliedFilterSummary() : [],
        },
      },
    };
    if (scheduledAt) payload.scheduledAt = scheduledAt;

    if (isWhatsAppCampaignChannel(channel)) {
      const template = selectedCampaignTemplate();
      if (!template) throw new Error("Choose a WhatsApp template.");
      syncCampaignVariableMappingsFromDom();
      const variableMappings = [];
      let mediaPreview = null;
      for (const mapping of state.campaigns.variableMappings) {
        const row = $("campaignVariableFields")?.querySelector(`[data-variable-id="${CSS.escape(mapping.id)}"]`);
        const source = row?.querySelector(".campaign-variable-source")?.value || mapping.source || "";
        if (mapping.kind === "media") {
          if (source === "upload") {
            const file = row?.querySelector(".campaign-variable-file")?.files?.[0];
            if (!file) throw new Error(`Upload a file for ${mapping.id}.`);
            const form = new FormData();
            form.append("file", file, file.name);
            form.append("type", mapping.mediaType || "image");
            form.append("channelId", channel.channelId);
            const uploaded = await state.api.uploadCampaignTemplateMedia(form);
            variableMappings.push({ ...mapping, source: "upload", value: uploaded.mediaId });
            mediaPreview = {
              filename: uploaded.filename || file.name,
              mimeType: uploaded.mimeType || file.type || "",
              size: Number(uploaded.size || file.size || 0),
            };
          } else {
            const value = row?.querySelector(".campaign-variable-value")?.value?.trim() || mapping.value || "";
            if (!value) throw new Error("Enter a media URL.");
            variableMappings.push({ ...mapping, source: "url", value });
          }
        } else {
          const value = row?.querySelector(".campaign-variable-value")?.value?.trim() || mapping.value || "";
          if (!source) throw new Error("Map every template variable.");
          if ((source === "constant" || source === "manual") && !value) throw new Error("Enter a constant value for every manual variable.");
          variableMappings.push({ ...mapping, source, value });
        }
      }
      payload.messageType = "template";
      payload.template = {
        name: template.name,
        language: { code: template.language?.code || template.language || "en" },
      };
      payload.variableMappings = variableMappings;
      if (mediaPreview) payload.mediaPreview = mediaPreview;
    } else {
      const text = $("campaignMessageText")?.value?.trim() || "";
      if (!text) throw new Error("Compose a message.");
      const textVariables = [...($("campaignTextVariableFields")?.querySelectorAll("[data-text-variable]") || [])].map((row) => ({
        key: row.dataset.textVariable,
        source: row.querySelector(".campaign-text-source")?.value || "",
        value: row.querySelector(".campaign-text-value")?.value?.trim() || "",
      }));
      for (const item of textVariables) {
        if (!item.source) throw new Error(`Map the {{${item.key}}} variable.`);
        if (item.source === "constant" && !item.value) throw new Error(`Enter a constant for {{${item.key}}}.`);
      }
      payload.messageType = "text";
      payload.text = text;
      payload.textVariables = textVariables;
    }
    return payload;
  }

  async function submitCampaign(event) {
    event.preventDefault();
    await launchCampaign({ mode: "send" });
  }

  async function scheduleCampaign() {
    await launchCampaign({ mode: "schedule" });
  }

  async function launchCampaign({ mode = "send" } = {}) {
    if (state.campaigns.submitting) return;
    const name = $("campaignName")?.value?.trim();
    const channel = selectedCampaignChannel();
    if (!name) { showToast("Name required", "Enter a campaign name.", true); return; }
    if (!channel) { showToast("Channel required", "Select a channel for this campaign.", true); return; }

    // Open the schedule picker immediately so the button always shows feedback,
    // then validate audience before the final confirm.
    let scheduledAt = "";
    if (mode === "schedule") {
      scheduledAt = await requestCampaignSchedule();
      if (!scheduledAt) return;
    }

    let audienceSource;
    let recipients;
    try {
      ({ audienceSource, recipients } = collectCampaignRecipients());
    } catch (error) {
      const title = mode === "schedule" ? "Cannot schedule" : "Cannot send";
      showToast(title, error.message, true);
      return;
    }

    const details = campaignSendConfirmationDetails({
      name,
      channel,
      audienceSource,
      recipientCount: recipients.length,
    });

    if (mode === "schedule") {
      const confirmed = await requestConfirmation({
        eyebrow: "Confirm schedule",
        title: "Schedule this campaign?",
        message: `Messages will start sending at ${formatCampaignTime(scheduledAt)}.`,
        note: details,
        confirmLabel: "Schedule campaign",
        danger: false,
      });
      if (!confirmed) return;
    } else {
      const confirmed = await requestConfirmation({
        eyebrow: "Confirm campaign",
        title: "Send this campaign?",
        message: "Messages start sending immediately to every recipient in the list.",
        note: details,
        confirmLabel: "Send campaign",
        danger: false,
      });
      // Cancel only closes the confirm dialog and keeps the draft inputs/filters.
      if (!confirmed) return;
    }

    const submit = $("campaignSubmit");
    const scheduleButton = $("campaignSchedule");
    state.campaigns.submitting = true;
    if (submit) {
      submit.disabled = true;
      submit.textContent = mode === "schedule" ? "Scheduling…" : "Sending…";
    }
    if (scheduleButton) scheduleButton.disabled = true;
    try {
      const payload = await buildCampaignPayload({ name, channel, audienceSource, recipients, scheduledAt });
      const result = await state.api.createCampaign(payload, (uploaded, total) => {
        if (submit) submit.textContent = `Uploading ${uploaded.toLocaleString()} / ${total.toLocaleString()}`;
      });
      if (result?.item) upsertCampaignItem(result.item);
      if (mode === "schedule") {
        showToast("Campaign scheduled", `${name} will start at ${formatCampaignTime(scheduledAt)}.`);
      } else {
        showToast("Campaign queued", `${name} is sending. Delivery updates appear in history and the inbox.`);
      }
      resetCampaignCreateForm();
      showCampaignMode("history");
      await loadCampaigns();
    } catch (error) {
      showToast(mode === "schedule" ? "Campaign not scheduled" : "Campaign not sent", error.message, true);
    } finally {
      state.campaigns.submitting = false;
      if (submit) { submit.disabled = false; submit.textContent = "Review & send"; }
      if (scheduleButton) scheduleButton.disabled = false;
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  const IMPORT_CONTACT_TARGETS = [
    { key: "name", label: "Name", help: "Contact display name", required: false },
    { key: "phone", label: "Phone", help: "WhatsApp number with country code", required: true },
    { key: "company", label: "Company", help: "Optional company name", required: false },
    { key: "tags", label: "Tags", help: "Optional tags (only if useful values exist)", required: false },
  ];

  function discoverInteraktContactFields(conversations) {
    const counts = new Map();
    const bump = (path, label, sample = "") => {
      const current = counts.get(path) || { path, label, count: 0, sample: "" };
      current.count += 1;
      if (!current.sample && sample) current.sample = String(sample).slice(0, 80);
      counts.set(path, current);
    };
    (conversations || []).forEach((conversation) => {
      const top = conversation?.customer && typeof conversation.customer === "object" ? conversation.customer : {};
      const raw = conversation?.raw_chat?.customer_id && typeof conversation.raw_chat.customer_id === "object"
        ? conversation.raw_chat.customer_id : {};
      const traits = raw.traits && typeof raw.traits === "object" ? raw.traits : {};
      const tags = Array.isArray(raw.tags) ? raw.tags : [];
      if (raw.channel_phone_number) bump("channel_phone_number", "channel_phone_number (with country code)", raw.channel_phone_number);
      if (raw.channel_account_identifier) bump("channel_account_identifier", "channel_account_identifier", raw.channel_account_identifier);
      if (raw.phone_number) {
        bump("phone_number", "phone_number (local)", raw.phone_number);
        if (raw.country_code) {
          bump("phone_number_with_country_code", "phone_number + country_code",
            `${raw.country_code}${String(raw.phone_number).replace(/\D/g, "")}`);
        }
      }
      if (top.phone) bump("customer.phone", "customer.phone", top.phone);
      if (top.name) bump("customer.name", "customer.name", top.name);
      if (tags.length) {
        const firstTag = tags.map((tag) => String(tag || "").trim()).find(Boolean);
        if (firstTag) bump("tags", "tags", firstTag);
      }
      Object.entries(traits).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;
        const sample = Array.isArray(value)
          ? value.map((item) => String(item || "").trim()).find(Boolean)
          : value;
        if (sample === undefined || sample === null || sample === "") return;
        bump(`traits.${key}`, `traits.${key}`, sample);
      });
    });
    return [...counts.values()].sort((left, right) => right.count - left.count || left.path.localeCompare(right.path));
  }

  function defaultImportFieldMapping(availableFields) {
    const paths = new Set(availableFields.map((field) => field.path));
    const pick = (...candidates) => candidates.find((path) => paths.has(path)) || "";
    return {
      name: pick("traits.name", "traits.Name", "traits.full_name", "customer.name", "traits.User Name"),
      phone: pick("channel_phone_number", "phone_number_with_country_code", "channel_account_identifier", "customer.phone"),
      company: pick("traits.Company", "traits.company", "traits.company_name"),
      tags: "",
    };
  }

  function sourceAssignmentsFromFieldMapping(fieldMapping) {
    const assignments = {};
    Object.entries(fieldMapping || {}).forEach(([target, path]) => {
      if (path) assignments[path] = target;
    });
    return assignments;
  }

  function fieldMappingFromSourceAssignments(sourceAssignments) {
    const mapping = { name: "", phone: "", company: "", tags: "" };
    Object.entries(sourceAssignments || {}).forEach(([path, target]) => {
      if (!target || !(target in mapping)) return;
      mapping[target] = path;
    });
    return mapping;
  }

  function syncImportFieldMappingFromAssignments() {
    state.importChat.fieldMapping = fieldMappingFromSourceAssignments(state.importChat.sourceAssignments);
    syncImportChatActionButtons();
  }

  function syncImportChatActionButtons() {
    const channels = whatsappImportChannels();
    const canImport = channels.length
      && state.importChat.conversations.length
      && state.importChat.fieldMapping.phone;
    $("importChatSubmit").disabled = state.importChat.importing || !canImport;
    $("importChatSubmit").hidden = false;
    $("importChatSubmit").textContent = state.importChat.importing ? "Importing…" : "Start import";
    const cancel = $("importChatCancel");
    const cancelling = Boolean(state.importChat.importing && state.importChat.abortController?.signal?.aborted);
    cancel.hidden = !state.importChat.importing;
    cancel.disabled = !state.importChat.importing || cancelling;
    cancel.textContent = cancelling ? "Cancelling…" : "Cancel import";
  }

  function renderImportChatPage() {
    const channelSelect = $("importChatChannel");
    const selected = channelSelect.value;
    const channels = whatsappImportChannels();
    channelSelect.innerHTML = "";
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = channels.length ? "Select a channel…" : "No WhatsApp channel connected";
    channelSelect.append(placeholder);
    channels.forEach((channel) => {
      const option = document.createElement("option");
      option.value = channel.channelId;
      option.textContent = channel.name || channel.channelId;
      channelSelect.append(option);
    });
    if (selected && channels.some((channel) => channel.channelId === selected)) channelSelect.value = selected;
    $("importChatSource").value = state.importChat.source || "interakt";
    channelSelect.disabled = state.importChat.importing;
    $("importChatSource").disabled = state.importChat.importing;
    $("importChatFile").disabled = state.importChat.importing;
    syncImportChatActionButtons();
    renderImportChatPreview();
    renderImportChatMapping();
    if (state.importChat.lastSummary) showImportChatResult(state.importChat.lastSummary);
  }

  function renderImportChatPreview() {
    const preview = $("importChatPreview");
    const stats = $("importChatStats");
    const ready = state.importChat.conversations.length > 0;
    preview.hidden = !ready;
    if (!ready) {
      stats.innerHTML = "";
      return;
    }
    stats.innerHTML = "";
    [
      ["File", state.importChat.fileName || "export.json"],
      ["Conversations", String(state.importChat.conversationCount)],
      ["Messages", String(state.importChat.messageCount)],
    ].forEach(([label, value]) => {
      const item = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      item.append(dt, dd);
      stats.append(item);
    });
  }

  function formatImportFieldExample(value) {
    if (Array.isArray(value)) {
      const first = value.map((item) => String(item || "").trim()).find(Boolean);
      return first || "";
    }
    return String(value ?? "").trim();
  }

  function renderImportChatMapping() {
    const host = $("importChatMapping");
    const list = $("importChatMappingList");
    const ready = state.importChat.conversations.length > 0;
    host.hidden = !ready;
    list.innerHTML = "";
    if (!ready) return;
    const fields = state.importChat.availableFields;
    const assignedTargets = new Set(
      Object.values(state.importChat.sourceAssignments || {}).filter(Boolean)
    );
    fields.forEach((field) => {
      const row = document.createElement("div");
      row.className = "import-chat-mapping-row";
      const label = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = field.label;
      const help = document.createElement("span");
      help.className = "subtle";
      help.textContent = `Found in ${field.count} chat${field.count === 1 ? "" : "s"}`;
      label.append(title, help);
      const example = formatImportFieldExample(field.sample);
      if (example) {
        const exampleLine = document.createElement("div");
        exampleLine.className = "import-chat-mapping-example";
        const exampleLabel = document.createElement("span");
        exampleLabel.textContent = "Example";
        const exampleValue = document.createElement("code");
        exampleValue.textContent = example;
        exampleLine.append(exampleLabel, exampleValue);
        label.append(exampleLine);
      }
      const select = document.createElement("select");
      select.className = "text-field";
      select.dataset.importSource = field.path;
      const skip = document.createElement("option");
      skip.value = "";
      skip.textContent = "Don’t import";
      select.append(skip);
      IMPORT_CONTACT_TARGETS.forEach((target) => {
        const current = state.importChat.sourceAssignments[field.path] || "";
        const taken = assignedTargets.has(target.key) && current !== target.key;
        const option = document.createElement("option");
        option.value = target.key;
        option.textContent = target.required ? `${target.label} *` : target.label;
        option.disabled = taken;
        select.append(option);
      });
      select.value = state.importChat.sourceAssignments[field.path] || "";
      select.disabled = state.importChat.importing;
      select.addEventListener("change", () => {
        const nextTarget = select.value;
        if (nextTarget) {
          Object.keys(state.importChat.sourceAssignments).forEach((path) => {
            if (path !== field.path && state.importChat.sourceAssignments[path] === nextTarget) {
              delete state.importChat.sourceAssignments[path];
            }
          });
          state.importChat.sourceAssignments[field.path] = nextTarget;
        } else {
          delete state.importChat.sourceAssignments[field.path];
        }
        syncImportFieldMappingFromAssignments();
        renderImportChatMapping();
      });
      row.append(label, select);
      list.append(row);
    });
    const phoneHint = document.createElement("p");
    phoneHint.className = "import-chat-mapping-meta";
    phoneHint.textContent = state.importChat.fieldMapping.phone
      ? `Phone mapped from ${state.importChat.fieldMapping.phone}`
      : "Phone is required — map one uploaded phone field to Phone.";
    list.append(phoneHint);
  }

  function setImportChatProgress(done, total, label) {
    const host = $("importChatProgress");
    const fill = $("importChatProgressFill");
    const text = $("importChatProgressLabel");
    if (!total) {
      host.hidden = true;
      fill.style.width = "0%";
      text.textContent = "";
      return;
    }
    host.hidden = false;
    const ratio = Math.max(0, Math.min(1, done / total));
    fill.style.width = `${Math.round(ratio * 100)}%`;
    text.textContent = label || `Imported ${done} of ${total}…`;
  }

  function importChatResultTitle(summary) {
    if (summary?.cancelled) return "Import cancelled";
    const failed = Array.isArray(summary?.failed) ? summary.failed.length : 0;
    const inProgress = Boolean(state.importChat.importing);
    if (inProgress) {
      if (failed) return `Import in progress · ${failed} conversation issue${failed === 1 ? "" : "s"}`;
      return "Import in progress";
    }
    if (failed) return `Import finished with ${failed} conversation issue${failed === 1 ? "" : "s"}`;
    return "Import finished";
  }

  function importChatIssueRows(summary = state.importChat.lastSummary) {
    return (Array.isArray(summary?.failed) ? summary.failed : [])
      .map((item, index) => ({
        index: index + 1,
        phone: String(item?.phone || "").trim(),
        externalId: String(item?.externalId || item?.external_id || "").trim(),
        error: String(item?.error || item?.message || "Conversation import failed.").trim(),
      }))
      .filter((item) => item.phone || item.externalId || item.error);
  }

  function csvEscapeCell(value) {
    const text = String(value ?? "");
    if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  }

  function downloadImportChatIssues(summary = state.importChat.lastSummary) {
    const issues = importChatIssueRows(summary);
    if (!issues.length) {
      showToast("No issues to download", "This import did not record any failed conversations.");
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    const lines = [
      ["index", "phone", "external_id", "error"].map(csvEscapeCell).join(","),
      ...issues.map((item) => [
        item.index,
        item.phone,
        item.externalId,
        item.error,
      ].map(csvEscapeCell).join(",")),
    ];
    const blob = new Blob([`\uFEFF${lines.join("\n")}\n`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `helixcer-import-issues-${stamp}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function showImportChatResult(summary) {
    const host = $("importChatResult");
    if (!summary) {
      state.importChat.lastSummary = null;
      host.hidden = true;
      host.innerHTML = "";
      return;
    }
    state.importChat.lastSummary = summary;
    host.hidden = false;
    const failed = importChatIssueRows(summary);
    const inProgress = Boolean(state.importChat.importing) && !summary.cancelled;
    host.innerHTML = "";
    const title = document.createElement("strong");
    title.textContent = importChatResultTitle(summary);
    const status = document.createElement("p");
    status.className = "import-chat-result-status";
    if (summary.cancelled) status.classList.add("is-cancelled");
    else if (failed.length) status.classList.add("is-warning");
    const batchesDone = Number(summary.batchesCompleted || 0);
    const batchesTotal = Number(summary.batchesTotal || 0);
    status.textContent = summary.cancelled
      ? (batchesTotal
        ? `Stopped after ${batchesDone} of ${batchesTotal} batches`
        : "Stopped before any batch completed")
      : inProgress
        ? (batchesTotal
          ? `Processed ${batchesDone} of ${batchesTotal} batches`
          : "Starting…")
        : (batchesTotal ? `Completed ${batchesDone} of ${batchesTotal} batches` : "Completed");
    const stats = document.createElement("dl");
    stats.className = "import-chat-stats";
    [
      ["Messages imported", String(summary.messagesImported || 0)],
      ["Messages updated", String(summary.messagesUpdated || 0)],
      ["Messages skipped", String(summary.messagesSkipped || 0)],
      ["Contacts created", String(summary.contactsCreated || 0)],
      ["Contacts reused", String(summary.contactsReused || 0)],
      ["Conversations created", String(summary.conversationsCreated || 0)],
      ["Conversations reused", String(summary.conversationsReused || 0)],
      ["Conversation issues", String(failed.length)],
    ].forEach(([label, value]) => {
      const item = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      item.append(dt, dd);
      stats.append(item);
    });
    host.append(title, status, stats);
    if (!failed.length) return;

    const issues = document.createElement("section");
    issues.className = "import-chat-issues";
    const head = document.createElement("div");
    head.className = "import-chat-issues-head";
    const heading = document.createElement("h3");
    heading.textContent = `Failed conversations (${failed.length})`;
    const download = document.createElement("button");
    download.type = "button";
    download.className = "secondary-button compact-button";
    download.dataset.action = "download-import-issues";
    download.textContent = "Download issues";
    head.append(heading, download);
    const list = document.createElement("ul");
    list.className = "import-chat-issues-list";
    failed.forEach((item) => {
      const row = document.createElement("li");
      const meta = [item.phone, item.externalId].filter(Boolean).join(" · ") || "Unknown contact";
      const label = document.createElement("strong");
      label.textContent = meta;
      const error = document.createElement("span");
      error.textContent = item.error;
      row.append(label, error);
      list.append(row);
    });
    issues.append(head, list);
    host.append(issues);
  }

  function cancelImportChat() {
    if (!state.importChat.importing) return;
    state.importChat.abortController?.abort();
    syncImportChatActionButtons();
    setImportChatProgress(
      Number(state.importChat.lastSummary?.batchesCompleted || 0) || 0,
      Number(state.importChat.lastSummary?.batchesTotal || 1),
      "Cancelling import…"
    );
  }

  function importChatProgressLabel(summary, index, total) {
    const parts = [
      `Uploading batch ${index + 1} of ${total}`,
      `${summary.messagesImported || 0} imported`,
      `${summary.messagesUpdated || 0} updated`,
      `${summary.messagesSkipped || 0} skipped`,
    ];
    return `${parts[0]}… (${parts.slice(1).join(", ")})`;
  }

  function isImportAbortError(error) {
    return Boolean(
      error?.name === "AbortError"
      || error?.code === 20
      || /aborted|abort/i.test(String(error?.message || ""))
    );
  }

  function slimInteraktConversation(conversation, fieldMapping = state.importChat.fieldMapping) {
    const customer = conversation?.raw_chat?.customer_id && typeof conversation.raw_chat.customer_id === "object"
      ? conversation.raw_chat.customer_id
      : {};
    const traits = customer.traits && typeof customer.traits === "object" ? customer.traits : {};
    const mappedPaths = new Set(Object.values(fieldMapping || {}).filter(Boolean));
    const slimTraits = {};
    Object.entries(traits).forEach(([key, value]) => {
      if (mappedPaths.has(`traits.${key}`)) slimTraits[key] = value;
    });
    // Keep common fallbacks so remapping still works if the user changes selects mid-session.
    ["name", "Name", "full_name", "Company", "company", "company_name", "User Name"].forEach((key) => {
      if (traits[key] !== undefined && traits[key] !== null && traits[key] !== "") slimTraits[key] = traits[key];
    });
    const includeTags = mappedPaths.has("tags");
    return {
      id: conversation?.id || conversation?.raw_chat?.id || "",
      status: conversation?.status || conversation?.raw_chat?.chat_status || "",
      customer: {
        name: conversation?.customer?.name || "",
        phone: conversation?.customer?.phone || "",
      },
      raw_chat: {
        id: conversation?.raw_chat?.id || conversation?.id || "",
        chat_status: conversation?.raw_chat?.chat_status || conversation?.status || "",
        customer_id: {
          phone_number: customer.phone_number || "",
          country_code: customer.country_code || "",
          channel_phone_number: customer.channel_phone_number || "",
          channel_account_identifier: customer.channel_account_identifier || "",
          tags: includeTags && Array.isArray(customer.tags) ? customer.tags.slice(0, 20) : [],
          traits: slimTraits,
        },
      },
      messages: (Array.isArray(conversation?.messages) ? conversation.messages : []).map((message) => {
        const contentType = String(message?.content_type || message?.raw?.message_content_type || "");
        const slimMessage = {
          id: message?.id || "",
          channel_message_id: message?.channel_message_id || "",
          timestamp: message?.timestamp || "",
          direction: message?.direction || "",
          content_type: contentType,
          text: message?.text || "",
          media_url: message?.media_url || "",
          media_file_name: message?.media_file_name || "",
          status: message?.status || "",
          reply_to: message?.reply_to || message?.raw?.reply_channel_message_id || "",
        };
        const rawPatch = {};
        // Template bodies live in raw.raw_template; without it the API can only store
        // parameter values joined with middots (e.g. "Acme · 1200").
        if (contentType.toLowerCase() === "template") {
          const rawTemplate = message?.raw?.raw_template;
          if (rawTemplate !== undefined && rawTemplate !== null && rawTemplate !== "") {
            rawPatch.raw_template = rawTemplate;
          }
        }
        const errorCode = message?.raw?.channel_error_code ?? message?.channel_error_code;
        const failureReason = message?.raw?.channel_failure_reason
          || message?.channel_failure_reason
          || message?.failure_reason
          || "";
        if (errorCode !== undefined && errorCode !== null && String(errorCode).trim() !== "") {
          rawPatch.channel_error_code = errorCode;
        }
        if (String(failureReason).trim()) {
          rawPatch.channel_failure_reason = String(failureReason).trim();
        }
        [
          ["created_at_utc", message?.raw?.created_at_utc],
          ["delivered_at_utc", message?.raw?.delivered_at_utc || message?.delivered_at_utc],
          ["seen_at_utc", message?.raw?.seen_at_utc || message?.seen_at_utc],
          ["received_at_utc", message?.raw?.received_at_utc],
          ["modified_at_utc", message?.raw?.modified_at_utc],
          ["failed_at_utc", message?.raw?.failed_at_utc || message?.failed_at_utc],
        ].forEach(([key, value]) => {
          if (value !== undefined && value !== null && String(value).trim() !== "") {
            rawPatch[key] = value;
          }
        });
        if (Object.keys(rawPatch).length) slimMessage.raw = rawPatch;
        return slimMessage;
      }),
    };
  }

  function chunkInteraktConversations(conversations) {
    const batches = [];
    const maxMessages = 120;
    const maxBatchChars = 900_000;
    for (const conversation of conversations) {
      const slim = slimInteraktConversation(conversation);
      const messages = slim.messages;
      if (!messages.length) {
        batches.push({ ...slim, messages: [] });
        continue;
      }
      for (let index = 0; index < messages.length; index += maxMessages) {
        const slice = { ...slim, messages: messages.slice(index, index + maxMessages) };
        const encoded = JSON.stringify(slice);
        if (encoded.length <= maxBatchChars) {
          batches.push(slice);
          continue;
        }
        // Oversized message groups: send one message at a time.
        slice.messages.forEach((message) => {
          batches.push({ ...slim, messages: [message] });
        });
      }
    }
    return batches;
  }

  async function prepareImportChatFile(file) {
    if (!file) {
      state.importChat.fileName = "";
      state.importChat.conversations = [];
      state.importChat.conversationCount = 0;
      state.importChat.messageCount = 0;
      state.importChat.availableFields = [];
      state.importChat.sourceAssignments = {};
      state.importChat.fieldMapping = { name: "", phone: "", company: "", tags: "" };
      state.importChat.lastSummary = null;
      showImportChatResult(null);
      renderImportChatPage();
      return;
    }
    const source = $("importChatSource").value || "interakt";
    if (source !== "interakt") throw new Error("Only Interakt imports are available right now.");
    const text = await file.text();
    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error("The selected file is not valid JSON."); }
    const conversations = Array.isArray(data?.conversations) ? data.conversations : null;
    if (!conversations) throw new Error("Interakt export must include a conversations array.");
    if (data.source && String(data.source).toLowerCase() !== "interakt") {
      throw new Error("This file does not look like an Interakt export.");
    }
    const availableFields = discoverInteraktContactFields(conversations);
    state.importChat.source = "interakt";
    state.importChat.fileName = file.name || "export.json";
    state.importChat.conversations = conversations;
    state.importChat.conversationCount = Number(data.conversation_count) || conversations.length;
    state.importChat.messageCount = Number(data.message_count)
      || conversations.reduce((total, item) => total + (Array.isArray(item.messages) ? item.messages.length : 0), 0);
    state.importChat.availableFields = availableFields;
    state.importChat.fieldMapping = defaultImportFieldMapping(availableFields);
    state.importChat.sourceAssignments = sourceAssignmentsFromFieldMapping(state.importChat.fieldMapping);
    state.importChat.lastSummary = null;
    showImportChatResult(null);
    renderImportChatPage();
  }

  async function runImportChat(event) {
    event.preventDefault();
    if (state.importChat.importing) return;
    if (!hasPermission("channels.import")) {
      showToast("Import unavailable", "You do not have permission to import chat history.", true);
      return;
    }
    const channelId = $("importChatChannel").value;
    const source = $("importChatSource").value || "interakt";
    const fieldMapping = { ...state.importChat.fieldMapping };
    if (!channelId) {
      showToast("Choose a channel", "Select the WhatsApp channel that should receive this history.", true);
      return;
    }
    if (!state.importChat.conversations.length) {
      showToast("Choose a file", "Upload an Interakt JSON export first.", true);
      return;
    }
    if (!fieldMapping.phone) {
      showToast("Map phone first", "Phone with country code is required to import WhatsApp chats.", true);
      return;
    }
    const batches = chunkInteraktConversations(state.importChat.conversations);
    const abortController = new AbortController();
    state.importChat.abortController = abortController;
    state.importChat.importing = true;
    const summary = {
      messagesImported: 0,
      messagesUpdated: 0,
      messagesSkipped: 0,
      contactsCreated: 0,
      contactsReused: 0,
      conversationsCreated: 0,
      conversationsReused: 0,
      failed: [],
      batchesCompleted: 0,
      batchesTotal: batches.length,
      cancelled: false,
    };
    state.importChat.lastSummary = summary;
    showImportChatResult(summary);
    renderImportChatPage();
    let shouldReload = false;
    try {
      for (let index = 0; index < batches.length; index += 1) {
        if (abortController.signal.aborted) {
          summary.cancelled = true;
          break;
        }
        setImportChatProgress(index, batches.length, importChatProgressLabel(summary, index, batches.length));
        const result = await state.api.importChat({
          source,
          channelId,
          fieldMapping,
          conversations: [batches[index]],
        }, { signal: abortController.signal });
        summary.messagesImported += Number(result.messagesImported || 0);
        summary.messagesUpdated += Number(result.messagesUpdated || 0);
        summary.messagesSkipped += Number(result.messagesSkipped || 0);
        summary.contactsCreated += Number(result.contactsCreated || 0);
        summary.contactsReused += Number(result.contactsReused || 0);
        summary.conversationsCreated += Number(result.conversationsCreated || 0);
        summary.conversationsReused += Number(result.conversationsReused || 0);
        if (Array.isArray(result.failed)) summary.failed.push(...result.failed);
        summary.batchesCompleted = index + 1;
        state.importChat.lastSummary = summary;
        showImportChatResult(summary);
        shouldReload = true;
      }
      if (abortController.signal.aborted) summary.cancelled = true;
      state.importChat.importing = false;
      if (summary.cancelled) {
        setImportChatProgress(summary.batchesCompleted, batches.length || 1, "Import cancelled");
        showImportChatResult(summary);
        showToast(
          "Import cancelled",
          `${summary.messagesImported} messages imported before cancel${summary.messagesUpdated ? `, ${summary.messagesUpdated} updated` : ""}.`
        );
      } else {
        setImportChatProgress(batches.length, batches.length, "Import complete");
        showImportChatResult(summary);
        const updatedNote = summary.messagesUpdated
          ? ` (${summary.messagesUpdated} templates refreshed)`
          : "";
        showToast("Chat import complete", `${summary.messagesImported} messages imported${updatedNote}.`);
        shouldReload = true;
      }
      if (shouldReload) await loadAll({ preserveSelection: true });
    } catch (error) {
      state.importChat.importing = false;
      if (isImportAbortError(error) || abortController.signal.aborted) {
        summary.cancelled = true;
        setImportChatProgress(summary.batchesCompleted, batches.length || 1, "Import cancelled");
        showImportChatResult(summary);
        showToast(
          "Import cancelled",
          `${summary.messagesImported} messages imported before cancel${summary.messagesUpdated ? `, ${summary.messagesUpdated} updated` : ""}.`
        );
        if (summary.batchesCompleted > 0) await loadAll({ preserveSelection: true });
      } else {
        showToast("Import failed", error.message, true);
        if (summary.batchesCompleted > 0) {
          showImportChatResult(summary);
          await loadAll({ preserveSelection: true });
        } else {
          setImportChatProgress(0, 0, "");
        }
      }
    } finally {
      state.importChat.importing = false;
      state.importChat.abortController = null;
      renderImportChatPage();
    }
  }

  function toggleSidebarNavigation(toggleId, childrenId, groupId = "") {
    const toggle = $(toggleId);
    const children = $(childrenId);
    const opening = children.hidden;
    children.hidden = !opening;
    toggle.setAttribute("aria-expanded", String(opening));
    if (groupId) $(groupId).classList.toggle("is-open", opening);
    if (opening) children.querySelector("[data-route]")?.focus();
  }

  function toggleDetails() {
    if (!selectedConversation()) return;
    state.detailsOpen = !state.detailsOpen;
    updateDetailsVisibility();
  }

  function updateDetailsVisibility() {
    $("detailsPanel").hidden = !state.detailsOpen;
    $("inboxGrid").classList.toggle("has-details", state.detailsOpen);
    document.querySelectorAll('[data-action="toggle-details"]').forEach((button) => {
      button.setAttribute("aria-expanded", String(state.detailsOpen));
    });
  }

  async function logout() {
    state.pushPaused = true;
    window.clearTimeout(state.pushRetryTimer);
    if (state.pushSyncPromise) await state.pushSyncPromise.catch(() => {});
    await removeBrowserPushSubscription();
    state.notificationsEnabled = false;
    try { await state.api.logout(); }
    catch { /* Always clear local recovery state and return to sign-in. */ }
    sessionStorage.removeItem(RECOVERY_TOKEN_KEY);
    state.messages.clear();
    state.pendingResetToken = "";
    state.pendingInviteToken = "";
    showSignedOut("You have signed out of the workspace.");
    setAuthPanel("login");
  }

  function toggleUserMenu(force) {
    const menu = $("userMenu");
    const shouldOpen = typeof force === "boolean" ? force : menu.hidden;
    menu.hidden = !shouldOpen;
    $("userMenuButton").setAttribute("aria-expanded", String(shouldOpen));
    if (shouldOpen) closeNotificationPanel();
  }

  function closeNotificationPanel() {
    const panel = $("notificationPanel");
    const button = $("notificationBellButton");
    if (panel) panel.hidden = true;
    if (button) button.setAttribute("aria-expanded", "false");
    state.platformNotificationsOpen = false;
  }

  function toggleNotificationPanel(force) {
    const panel = $("notificationPanel");
    if (!panel) return;
    const shouldOpen = typeof force === "boolean" ? force : panel.hidden;
    panel.hidden = !shouldOpen;
    $("notificationBellButton")?.setAttribute("aria-expanded", String(shouldOpen));
    state.platformNotificationsOpen = shouldOpen;
    if (shouldOpen) {
      toggleUserMenu(false);
      loadPlatformNotifications().catch(() => {});
    }
  }

  function renderPlatformNotifications() {
    const badge = $("notificationBellBadge");
    const list = $("notificationPanelList");
    if (!badge || !list) return;
    const unread = Number(state.platformNotificationUnread || 0);
    if (unread > 0) {
      badge.hidden = false;
      badge.textContent = unread > 99 ? "99+" : String(unread);
    } else {
      badge.hidden = true;
      badge.textContent = "0";
    }
    const items = state.platformNotifications || [];
    if (!items.length) {
      list.replaceChildren(element("p", "notification-empty", "No notifications yet."));
      return;
    }
    list.replaceChildren(...items.map((item) => {
      const button = element("button", `notification-item${item.unread || !item.readAt ? " is-unread" : ""}`);
      button.type = "button";
      button.dataset.action = "open-platform-notification";
      button.dataset.notificationId = item.notificationId;
      if (item.linkUrl) button.dataset.linkUrl = item.linkUrl;
      button.append(
        element("strong", "", item.title || "Notification"),
        element("span", "", item.body || ""),
        element("em", "", relativeTime(item.sentAt || item.deliveredAt || ""))
      );
      return button;
    }));
  }

  async function loadPlatformNotifications() {
    if (!state.api || state.authStatus !== "authenticated" || state.platformNotificationsLoading) return;
    state.platformNotificationsLoading = true;
    try {
      const data = await state.api.listPlatformNotifications();
      state.platformNotifications = Array.isArray(data?.items) ? data.items : [];
      state.platformNotificationUnread = Number(data?.unreadCount || 0);
      renderPlatformNotifications();
    } catch {
      /* keep last known list */
    } finally {
      state.platformNotificationsLoading = false;
    }
  }

  async function markPlatformNotificationRead(notificationId) {
    if (!notificationId) return;
    try {
      await state.api.markPlatformNotificationRead(notificationId);
      state.platformNotifications = state.platformNotifications.map((item) => (
        item.notificationId === notificationId ? { ...item, readAt: new Date().toISOString(), unread: false } : item
      ));
      state.platformNotificationUnread = state.platformNotifications.filter((item) => item.unread || !item.readAt).length;
      renderPlatformNotifications();
    } catch {
      /* ignore */
    }
  }

  async function markAllPlatformNotificationsRead() {
    try {
      await state.api.markAllPlatformNotificationsRead();
      const now = new Date().toISOString();
      state.platformNotifications = state.platformNotifications.map((item) => ({ ...item, readAt: item.readAt || now, unread: false }));
      state.platformNotificationUnread = 0;
      renderPlatformNotifications();
    } catch (error) {
      showToast("Could not update notifications", error.message, true);
    }
  }

  async function openPlatformNotification(notificationId, linkUrl) {
    await markPlatformNotificationRead(notificationId);
    closeNotificationPanel();
    const target = String(linkUrl || "").trim();
    if (!target) return;
    if (target.startsWith("#")) {
      location.hash = target;
      await applyLocationRoute();
      return;
    }
    if (target.startsWith("/")) {
      location.assign(target);
      return;
    }
    if (/^https?:\/\//i.test(target)) window.open(target, "_blank", "noopener,noreferrer");
  }

  function setProfileFormBusy(busy) {
    $("profileForm").querySelectorAll("input").forEach((field) => {
      if (field.id === "profileEmail") {
        field.readOnly = true;
        field.setAttribute("aria-readonly", "true");
        return;
      }
      field.disabled = busy;
    });
    $("profileSaveButton").disabled = busy;
  }

  function resetProfilePasswordSection() {
    const user = state.currentUser;
    if (!user) return;
    const hasPassword = Boolean(user.hasPassword);
    $("passwordSectionTitle").textContent = hasPassword ? "Change password" : "Set password";
    $("passwordSectionHelp").textContent = hasPassword
      ? "Update the password used for email sign-in."
      : "Create a password so you can also sign in with email.";
    $("profileCurrentPasswordField").hidden = !hasPassword;
    $("profileCurrentPassword").required = hasPassword;
    $("profileCurrentPassword").value = "";
    $("profileNewPassword").value = "";
    $("profileNewPasswordConfirm").value = "";
    $("passwordSaveState").textContent = "";
    $("passwordSaveButton").disabled = false;
  }

  function openProfileDialog() {
    const user = state.currentUser;
    if (!user) return;
    toggleUserMenu(false);
    const phone = splitProfilePhone(user.phone);
    $("profileEmail").value = user.email || "";
    $("profileDisplayName").value = user.displayName || "";
    $("profilePhoneCountryCode").value = phone.countryCode;
    $("profilePhoneNumber").value = phone.number;
    $("profileAddressLine1").value = user.addressLine1 || "";
    $("profileAddressLine2").value = user.addressLine2 || "";
    $("profileCity").value = user.city || "";
    $("profileState").value = user.state || "";
    $("profilePostalCode").value = user.postalCode || "";
    $("profileCountry").value = user.country || "";
    $("profileSaveState").textContent = "";
    setProfileFormBusy(false);
    resetProfilePasswordSection();
    $("profileDialog").showModal();
    $("profileDisplayName").focus();
  }

  async function savePassword(form) {
    if (!state.currentUser || !state.api) return;
    const hasPassword = Boolean(state.currentUser.hasPassword);
    const currentPassword = $("profileCurrentPassword").value;
    const newPassword = $("profileNewPassword").value;
    const confirm = $("profileNewPasswordConfirm").value;
    $("profileCurrentPassword").required = hasPassword;
    if (!passwordsMatch(newPassword, confirm, $("profileNewPasswordConfirm")) || !form.reportValidity()) return;
    $("passwordSaveState").textContent = "Saving…";
    $("passwordSaveButton").disabled = true;
    try {
      const response = await state.api.changePassword({
        currentPassword: hasPassword ? currentPassword : undefined,
        newPassword,
      });
      state.currentUser = {
        ...state.currentUser,
        ...normalizeAuth(response),
        hasPassword: true,
      };
      resetProfilePasswordSection();
      $("passwordSaveState").textContent = "Saved";
      showToast(hasPassword ? "Password updated" : "Password set");
    } catch (error) {
      $("passwordSaveState").textContent = "Not saved";
      $("passwordSaveButton").disabled = false;
      showToast("Password was not updated", error.message, true);
    }
  }

  async function saveProfile(form) {
    if (!state.currentUser || !state.api) return;
    const data = new FormData(form);
    const phoneCountryCode = String(data.get("phoneCountryCode") || "").trim();
    const phoneNumber = String(data.get("phoneNumber") || "").trim();
    const phone = combineProfilePhone(phoneCountryCode, phoneNumber);
    $("profilePhoneCountryCode").setCustomValidity("");
    $("profilePhoneNumber").setCustomValidity("");
    if ((phoneCountryCode || phoneNumber) && !/^\+?[0-9()\s.-]{6,32}$/.test(phone)) {
      $("profilePhoneNumber").setCustomValidity("Enter a phone number with country code, for example +91 98765 43210.");
    } else if (phoneNumber && !/^\+?\d{1,4}$/.test(phoneCountryCode.replace(/\s+/g, ""))) {
      $("profilePhoneCountryCode").setCustomValidity("Enter a country code such as +91.");
    }
    if (!form.reportValidity()) return;
    const payload = {
      displayName: String(data.get("displayName") || "").trim(),
      phone,
      addressLine1: String(data.get("addressLine1") || "").trim(),
      addressLine2: String(data.get("addressLine2") || "").trim(),
      city: String(data.get("city") || "").trim(),
      state: String(data.get("state") || "").trim(),
      postalCode: String(data.get("postalCode") || "").trim(),
      country: String(data.get("country") || "").trim(),
    };
    $("profileSaveState").textContent = "Saving…";
    setProfileFormBusy(true);
    try {
      const response = await state.api.updateProfile(payload);
      state.currentUser = normalizeAuth(response);
      renderCurrentUser();
      $("profileSaveState").textContent = "Saved";
      showToast("Profile saved", "Your account details are up to date.");
      $("profileDialog").close();
    } catch (error) {
      $("profileSaveState").textContent = "Changes not saved";
      setProfileFormBusy(false);
      showToast("Profile was not updated", error.message, true);
    }
  }

  async function copyInviteLink() {
    const input = $("inviteLinkOutput");
    try {
      await navigator.clipboard.writeText(input.value);
      showToast("Sign-in link copied");
    } catch {
      input.focus();
      input.select();
      showToast("Copy the selected link", "Your browser blocked automatic clipboard access.");
    }
  }

  async function copyWebhookCallback(button) {
    const value = String(button?.dataset.copyValue || "");
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      showToast("Callback URL copied", "Paste it into the provider's webhook configuration.");
    } catch {
      const code = button.closest(".meta-callback-row")?.querySelector("code");
      if (code) {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      showToast("Copy the selected URL", "Your browser blocked automatic clipboard access.");
    }
  }

  function openWebhookTokenDialog(channelId) {
    const channel = state.channels.find((item) => item.channelId === channelId);
    if (!channel || !["whatsapp_cloud", "instagram", "facebook_messenger"].includes(channel.connectorType)) return;
    const form = $("webhookTokenForm");
    form.reset();
    $("webhookTokenChannelId").value = channel.channelId;
    $("webhookTokenDialogTitle").textContent = `${channel.setup?.credentialFields?.verifyToken || channel.setup?.credentialsPresent ? "Replace" : "Set"} verify token`;
    $("webhookTokenDialogCopy").textContent = channel.setup?.credentialFields?.verifyToken || channel.setup?.credentialsPresent
      ? "The current token remains encrypted and cannot be displayed. Create a replacement only when you are ready to update Meta."
      : "Create the private token that Meta will use when verifying this webhook callback.";
    $("webhookTokenDialog").showModal();
    $("webhookTokenInput").focus();
  }

  async function copyWebhookVerifyToken(button) {
    const channelId = String(button?.dataset.channelId || "");
    if (!channelId || !button) return;
    let token = state.recentVerifyTokens.get(channelId) || "";
    const previous = button.textContent;
    button.disabled = true;
    button.textContent = "Loading…";
    try {
      if (!token) {
        const result = await state.api.getVerifyToken(channelId);
        token = String(result.verifyToken || "");
        if (!token) throw new Error("No verify token is saved for this channel.");
      }
      await navigator.clipboard.writeText(token);
      showToast("Verify token copied", "Paste it into Meta's webhook configuration.");
    } catch (error) {
      const input = button.closest(".callback-token-row")?.querySelector("input");
      if (input && token) {
        input.value = token;
        input.type = "text";
        input.focus();
        input.select();
        showToast("Copy the selected token", "Your browser blocked automatic clipboard access.");
      } else {
        showToast("Verify token could not be copied", error.message, true);
      }
    } finally {
      button.disabled = false;
      button.textContent = previous;
    }
  }

  async function saveWebhookVerifyToken(form) {
    const channelId = String(new FormData(form).get("channelId") || "");
    const verifyToken = String(new FormData(form).get("verifyToken") || "").trim();
    if (!channelId || !verifyToken) return;
    const submit = $("webhookTokenSubmit");
    submit.disabled = true;
    submit.textContent = "Saving…";
    try {
      await state.api.updateChannel(channelId, { credentials: { verifyToken } });
      state.recentVerifyTokens.set(channelId, verifyToken);
      $("webhookTokenDialog").close();
      await loadAll();
      setRoute("channels");
      showToast("Verify token saved", "Copy the new token beside the callback URL, then update Meta.");
    } catch (error) {
      showToast("Verify token was not saved", error.message, true);
    } finally {
      submit.disabled = false;
      submit.textContent = "Save token";
    }
  }

  function openChannelDialog(channelId = "") {
    const form = $("channelForm");
    const channel = state.channels.find((item) => item.channelId === channelId) || null;
    form.reset();
    form.querySelectorAll(".secret-field").forEach((input) => {
      input.value = "";
      input.type = "password";
      input.classList.remove("is-saved");
      delete input.dataset.savedCredential;
    });
    $("channelIdInput").value = channel?.channelId || "";
    $("channelMetaVerifyToken").value = channel ? "" : generatePrivateToken();
    $("channelProvider").value = channel?.connectorType || "";
    $("channelProvider").disabled = Boolean(channel);
    $("channelNameInput").value = channel?.name || "";
    $("channelEnabledInput").checked = channel?.enabled !== false;
    form.elements.wabaId.value = channel?.config?.wabaId || "";
    form.elements.phoneNumberId.value = channel?.config?.phoneNumberId || "";
    form.elements.instagramAccountId.value = channel?.config?.instagramAccountId || "";
    form.elements.instagramAppId.value = channel?.config?.appId || "";
    form.elements.instagramUsername.value = channel?.config?.username || "";
    form.elements.messengerPageId.value = channel?.config?.pageId || "";
    form.elements.messengerAppId.value = channel?.connectorType === "facebook_messenger" ? (channel?.config?.appId || "") : "";
    form.elements.messengerPageName.value = channel?.config?.pageName || "";
    $("channelDialogTitle").textContent = channel ? `Edit ${channel.name}` : "Add a channel";
    $("channelSubmit").textContent = channel ? "Save changes" : "Save connection";
    $("channelDeleteButton").hidden = !channel;
    const isEmbeddedWhatsApp = channel?.connectorType === "whatsapp_cloud"
      && (channel.setup?.authMode === "embedded_signup" || channel.config?.authMode === "embedded_signup");
    const isInstagramOauth = channel?.connectorType === "instagram"
      && ["unified_login", "instagram_login"].includes(String(channel.setup?.authMode || channel.config?.authMode || ""));
    const isMessengerOauth = channel?.connectorType === "facebook_messenger"
      && String(channel.setup?.authMode || channel.config?.authMode || "") === "facebook_login";
    // OAuth edits show Re-connect + account details; manual connections open API fields + Save.
    state.providerSetupMode = isEmbeddedWhatsApp || isMessengerOauth
      ? "facebook"
      : isInstagramOauth
        ? "login"
        : (PROVIDER_SETUP_CHOOSERS.has(channel?.connectorType) ? "manual" : "");
    syncChannelForm(channel?.connectorType || "", Boolean(channel), channel?.setup || {}, channel?.config || {});
    $("channelDialog").showModal();
  }

  function setProviderSetupMode(mode = "") {
    const normalized = String(mode || "").trim();
    // manual → show credential fields; facebook/login → hide them and use OAuth
    state.providerSetupMode = normalized === "manual" || normalized === "facebook" || normalized === "login"
      ? normalized
      : "";
    const provider = $("channelProvider")?.value || "";
    const channelId = $("channelIdInput")?.value || "";
    const channel = state.channels.find((item) => item.channelId === channelId) || null;
    syncChannelForm(provider, Boolean(channelId), channel?.setup || {}, channel?.config || {});
  }

  function fillConnectedDetail(id, value, fallback = "—") {
    const node = $(id);
    if (node) node.textContent = String(value || "").trim() || fallback;
  }

  function fillWhatsAppEmbeddedDetails(config = {}, setup = {}) {
    const coexistence = Boolean(setup.coexistence || config.coexistence);
    const eyebrow = $("whatsappEmbeddedEyebrow");
    if (eyebrow) {
      eyebrow.textContent = coexistence
        ? "Connected with coexistence (WhatsApp Business app)"
        : "Connected with Login with Facebook";
    }
    fillConnectedDetail("whatsappEmbeddedConnectionType", coexistence
      ? "Coexistence — WhatsApp Business app + Cloud API"
      : "Cloud API via Login with Facebook");
    fillConnectedDetail("whatsappEmbeddedVerifiedName", setup.verifiedName || config.verifiedName, "Not verified yet");
    fillConnectedDetail("whatsappEmbeddedPhoneNumber", setup.verifiedPhoneNumber || config.verifiedPhoneNumber, "Not verified yet");
    fillConnectedDetail("whatsappEmbeddedWabaId", config.wabaId);
    fillConnectedDetail("whatsappEmbeddedPhoneNumberId", config.phoneNumberId);
    fillConnectedDetail("whatsappEmbeddedBusinessId", config.businessId, "Not provided");
  }

  function fillInstagramLoginDetails(config = {}, setup = {}) {
    const username = setup.verifiedUsername || config.username || "";
    fillConnectedDetail("instagramLoginUsername", username
      ? `@${String(username).replace(/^@/, "")}`
      : "", "Not available yet");
    fillConnectedDetail("instagramLoginDisplayName", setup.verifiedName || config.verifiedName, "Not available yet");
    fillConnectedDetail("instagramLoginAccountId", config.instagramAccountId || setup.verifiedProviderId);
  }

  function fillGoogleReviewsDetails(config = {}, setup = {}) {
    fillConnectedDetail("googleReviewsConnectedLocationName",
      setup.locationName || config.locationName || setup.verifiedName, "Connected with Google");
    fillConnectedDetail("googleReviewsConnectedLocationId", config.locationId);
    fillConnectedDetail("googleReviewsConnectedAccountName", setup.accountName || config.accountName);
    fillConnectedDetail("googleReviewsConnectedAccountId", config.accountId);
  }

  function fillMessengerLoginDetails(config = {}, setup = {}) {
    fillConnectedDetail("messengerLoginPageName",
      setup.verifiedName || config.pageName, "Not available yet");
    fillConnectedDetail("messengerLoginPageId", config.pageId || setup.verifiedProviderId);
  }

  function syncChannelForm(provider, editing = Boolean($("channelIdInput").value), setup = {}, config = {}) {
    const credentialKeys = {
      whatsappAccessToken: "accessToken", whatsappAppSecret: "appSecret",
      telegramBotToken: "botToken", telegramWebhookSecret: "webhookSecret",
      instagramAccessToken: "accessToken", instagramAppSecret: "appSecret",
      messengerAccessToken: "accessToken", messengerAppSecret: "appSecret",
    };
    const selectedProvider = String(provider || "").trim();
    if (!PROVIDER_SETUP_CHOOSERS.has(selectedProvider)) state.providerSetupMode = "";
    const chooserProvider = PROVIDER_SETUP_CHOOSERS.has(selectedProvider);
    const embeddedWhatsApp = selectedProvider === "whatsapp_cloud"
      && (setup.authMode === "embedded_signup" || config.authMode === "embedded_signup");
    const instagramOauth = selectedProvider === "instagram"
      && ["unified_login", "instagram_login"].includes(String(setup.authMode || config.authMode || ""));
    const messengerOauth = selectedProvider === "facebook_messenger"
      && String(setup.authMode || config.authMode || "") === "facebook_login";
    const showEmbeddedDetails = embeddedWhatsApp && editing && state.providerSetupMode !== "manual";
    // Instagram Login edits: hide credential fields; show profile + Re-connect (same as WhatsApp FB).
    const showInstagramOauthReconnect = instagramOauth && editing && state.providerSetupMode !== "manual";
    const showMessengerOauthReconnect = messengerOauth && editing && state.providerSetupMode !== "manual";
    const googleOauthConnected = selectedProvider === "google_reviews" && editing
      && Boolean(setup.credentialsPresent || config.accountId || config.locationId);
    const manualReady = chooserProvider
      && !showEmbeddedDetails
      && !showInstagramOauthReconnect
      && !showMessengerOauthReconnect
      && (editing || state.providerSetupMode === "manual");
    document.querySelectorAll("[data-provider-fields]").forEach((section) => {
      const active = Boolean(selectedProvider) && section.dataset.providerFields === selectedProvider;
      section.hidden = !active;
      section.querySelectorAll("input,select,textarea").forEach((input) => {
        const inManualGate = Boolean(input.closest(".provider-manual-fields"));
        const fieldActive = active && (!inManualGate || manualReady);
        input.disabled = !fieldActive;
        if (!Object.prototype.hasOwnProperty.call(input.dataset, "defaultRequired")) {
          input.dataset.defaultRequired = String(Boolean(input.required));
        }
        if (input.classList.contains("secret-field")) {
          if (!Object.prototype.hasOwnProperty.call(input.dataset, "defaultPlaceholder")) {
            input.dataset.defaultPlaceholder = input.placeholder;
          }
          const key = credentialKeys[input.name];
          const hasFieldState = key && setup.credentialFields && Object.prototype.hasOwnProperty.call(setup.credentialFields, key);
          const saved = Boolean(editing && (hasFieldState ? setup.credentialFields[key] : setup.credentialsPresent));
          const showingSaved = Boolean(fieldActive && saved && (!input.value || input.value === SAVED_SECRET_MASK));
          input.required = fieldActive && !saved && input.dataset.defaultRequired === "true";
          input.placeholder = input.dataset.defaultPlaceholder;
          input.classList.toggle("is-saved", showingSaved);
          if (showingSaved) {
            input.value = SAVED_SECRET_MASK;
            input.dataset.savedCredential = "true";
            input.setAttribute("aria-label", `${input.name} is saved securely. Focus this field to replace it.`);
          } else if (!saved) {
            delete input.dataset.savedCredential;
            input.removeAttribute("aria-label");
          }
        } else if (inManualGate) {
          input.required = fieldActive && input.dataset.defaultRequired === "true";
        }
      });
    });
    document.querySelectorAll(".provider-manual-fields").forEach((fields) => {
      const section = fields.closest("[data-provider-fields]");
      const providerKey = section?.dataset.providerFields || "";
      fields.hidden = !(selectedProvider === providerKey && manualReady);
    });
    const embeddedDetails = $("whatsappEmbeddedDetails");
    if (embeddedDetails) {
      embeddedDetails.hidden = !(selectedProvider === "whatsapp_cloud" && showEmbeddedDetails);
      if (!embeddedDetails.hidden) fillWhatsAppEmbeddedDetails(config, setup);
    }
    const instagramDetails = $("instagramLoginDetails");
    if (instagramDetails) {
      instagramDetails.hidden = !(selectedProvider === "instagram" && showInstagramOauthReconnect);
      if (!instagramDetails.hidden) fillInstagramLoginDetails(config, setup);
    }
    const googleDetails = $("googleReviewsDetails");
    if (googleDetails) {
      googleDetails.hidden = !(selectedProvider === "google_reviews" && googleOauthConnected);
      if (!googleDetails.hidden) fillGoogleReviewsDetails(config, setup);
    }
    const messengerDetails = $("messengerLoginDetails");
    if (messengerDetails) {
      messengerDetails.hidden = !(selectedProvider === "facebook_messenger" && showMessengerOauthReconnect);
      if (!messengerDetails.hidden) fillMessengerLoginDetails(config, setup);
    }
    document.querySelectorAll('.provider-setup-option[data-action="provider-setup-manual"]').forEach((button) => {
      // WhatsApp / Facebook / Instagram: Manual Setup only for new connects.
      // Editing hides it so already-connected channels show fields or Re-connect only.
      if (PROVIDER_SETUP_CHOOSERS.has(button.dataset.provider)) button.hidden = Boolean(editing);
      const active = selectedProvider === button.dataset.provider && manualReady && !button.hidden;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const whatsappLogin = $("whatsappSetupFacebook");
    const whatsappHelp = $("whatsappEmbeddedSignupHelp");
    const embeddedAvailable = Boolean(state.whatsappEmbeddedSignup?.available && state.whatsappEmbeddedSignup?.appId
      && state.whatsappEmbeddedSignup?.configId);
    if (whatsappLogin) {
      // New WhatsApp: Login with Facebook. Editing Facebook/coexistence: Re-connect only.
      // Editing manual: hide Facebook CTA (fields only).
      const showLogin = selectedProvider === "whatsapp_cloud"
        && (!editing || embeddedWhatsApp);
      whatsappLogin.hidden = !showLogin;
      if (showLogin && embeddedAvailable) {
        const reconnect = showEmbeddedDetails;
        whatsappLogin.disabled = false;
        whatsappLogin.removeAttribute("aria-disabled");
        whatsappLogin.removeAttribute("title");
        whatsappLogin.classList.toggle("is-active", showEmbeddedDetails || state.providerSetupMode === "facebook");
        whatsappLogin.setAttribute("aria-pressed", String(showEmbeddedDetails || state.providerSetupMode === "facebook"));
        syncWhatsAppFacebookLoginPresentation({ reconnect, busy: false });
      } else {
        whatsappLogin.disabled = true;
        whatsappLogin.setAttribute("aria-disabled", "true");
        whatsappLogin.setAttribute("title", embeddedAvailable ? "" : "Login with Facebook is not configured yet");
        whatsappLogin.classList.remove("is-active");
        whatsappLogin.setAttribute("aria-pressed", "false");
        syncWhatsAppFacebookLoginPresentation({ reconnect: false, busy: false });
      }
    }
    if (whatsappHelp) {
      whatsappHelp.hidden = !(selectedProvider === "whatsapp_cloud" && embeddedAvailable && !manualReady && !showEmbeddedDetails);
    }
    const instagramLoginButton = $("instagramSetupLogin");
    const instagramHelp = $("instagramLoginHelp");
    const instagramLoginAvailable = Boolean(state.instagramLogin?.available
      && state.instagramLogin?.appId
      && state.instagramLogin?.configId);
    if (instagramLoginButton) {
      // Match WhatsApp: show login for new connects, or Re-connect when editing an OAuth link.
      // Editing a manual Instagram channel hides the login CTA (credential fields only).
      const showInstagramLogin = selectedProvider === "instagram" && (!editing || showInstagramOauthReconnect);
      instagramLoginButton.hidden = !showInstagramLogin;
      if (showInstagramLogin && instagramLoginAvailable) {
        instagramLoginButton.disabled = false;
        instagramLoginButton.removeAttribute("aria-disabled");
        instagramLoginButton.removeAttribute("title");
        instagramLoginButton.classList.toggle("is-active", state.providerSetupMode === "login" || showInstagramOauthReconnect);
        instagramLoginButton.setAttribute("aria-pressed", String(state.providerSetupMode === "login" || showInstagramOauthReconnect));
        instagramLoginButton.textContent = showInstagramOauthReconnect ? "Re-connect" : "Login with Instagram";
      } else {
        instagramLoginButton.disabled = true;
        instagramLoginButton.setAttribute("aria-disabled", "true");
        instagramLoginButton.setAttribute("title", instagramLoginAvailable ? "" : "Login with Instagram is not configured yet");
        instagramLoginButton.classList.remove("is-active");
        instagramLoginButton.setAttribute("aria-pressed", "false");
        if (showInstagramLogin) instagramLoginButton.textContent = "Login with Instagram";
      }
    }
    if (instagramHelp) {
      instagramHelp.hidden = !(selectedProvider === "instagram" && instagramLoginAvailable && !manualReady && !showInstagramOauthReconnect);
    }
    const messengerLogin = $("messengerSetupFacebook");
    const messengerHelp = $("messengerLoginHelp");
    const messengerLoginAvailable = Boolean(state.messengerLogin?.available
      && state.messengerLogin?.appId
      && state.messengerLogin?.configId);
    if (messengerLogin) {
      // New Messenger: Continue with Facebook. Editing OAuth pages: Re-connect only.
      // Editing manual: hide Facebook CTA (fields only).
      const showMessengerLogin = selectedProvider === "facebook_messenger"
        && (!editing || showMessengerOauthReconnect);
      messengerLogin.hidden = !showMessengerLogin;
      const label = messengerLogin.querySelector(".facebook-login-button-label");
      if (showMessengerLogin && messengerLoginAvailable) {
        messengerLogin.disabled = false;
        messengerLogin.removeAttribute("aria-disabled");
        messengerLogin.removeAttribute("title");
        messengerLogin.classList.toggle("is-active", showMessengerOauthReconnect || state.providerSetupMode === "facebook");
        messengerLogin.setAttribute("aria-pressed", String(showMessengerOauthReconnect || state.providerSetupMode === "facebook"));
        if (label) label.textContent = showMessengerOauthReconnect ? "Re-connect" : "Continue with Facebook";
      } else {
        messengerLogin.disabled = true;
        messengerLogin.setAttribute("aria-disabled", "true");
        messengerLogin.setAttribute("title", messengerLoginAvailable ? "" : "Login with Facebook is not configured yet");
        messengerLogin.classList.remove("is-active");
        messengerLogin.setAttribute("aria-pressed", "false");
        if (label && showMessengerLogin) label.textContent = "Continue with Facebook";
      }
    }
    if (messengerHelp) {
      messengerHelp.hidden = !(selectedProvider === "facebook_messenger" && messengerLoginAvailable
        && !manualReady && !showMessengerOauthReconnect);
    }
    document.querySelectorAll(".provider-setup-chooser").forEach((chooser) => {
      const section = chooser.closest("[data-provider-fields]");
      const providerKey = section?.dataset.providerFields || "";
      if (selectedProvider !== providerKey) {
        chooser.hidden = true;
        return;
      }
      // Hide the chooser when every option inside is hidden (e.g. editing a manual channel).
      const hasVisibleOption = Array.from(chooser.querySelectorAll(".provider-setup-option"))
        .some((button) => !button.hidden);
      chooser.hidden = !hasVisibleOption;
    });
    const googleConnected = Boolean(editing && setup.credentialsPresent);
    const googleNote = $("googleReviewsConnectedNote");
    if (googleNote) googleNote.hidden = !(selectedProvider === "google_reviews" && googleConnected);
    const googleConnect = $("googleReviewsConnectButton");
    if (googleConnect) {
      googleConnect.textContent = googleConnected ? "Reconnect" : "Connect with Google";
    }
    const googleConnectPanel = $("googleReviewsConnectPanel");
    if (googleConnectPanel) {
      const intro = googleConnectPanel.querySelector(":scope > .field-help:not(#googleReviewsConnectedNote)");
      if (intro) intro.hidden = googleOauthConnected;
    }
    const enabledRow = document.querySelector("#channelForm .channel-enabled");
    if (enabledRow) enabledRow.hidden = !selectedProvider;
    const submit = $("channelSubmit");
    if (submit) {
      const hideSubmit = !selectedProvider
        || (selectedProvider === "google_reviews" && !editing)
        || (chooserProvider && !manualReady && !showEmbeddedDetails
          && !showInstagramOauthReconnect && !showMessengerOauthReconnect);
      if (hideSubmit) {
        submit.hidden = true;
        submit.disabled = true;
      } else {
        submit.hidden = false;
        submit.disabled = false;
        submit.textContent = editing ? "Save changes" : "Save connection";
      }
    }
  }

  function generatePrivateToken() {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
  }

  function channelPayload(form) {
    const values = new FormData(form);
    const credentialValue = (name) => {
      const value = String(values.get(name) || "").trim();
      return value === SAVED_SECRET_MASK ? "" : value;
    };
    const connectorType = form.elements.connectorType.value;
    const channelId = String(values.get("channelId") || form.elements.channelId?.value || "").trim();
    const existing = state.channels.find((item) => item.channelId === channelId) || null;
    const embeddedWhatsApp = connectorType === "whatsapp_cloud"
      && (existing?.setup?.authMode === "embedded_signup" || existing?.config?.authMode === "embedded_signup")
      && state.providerSetupMode !== "manual";
    const config = connectorType === "whatsapp_cloud"
      ? (embeddedWhatsApp
        ? {
            apiVersion: "v26.0",
            authMode: "embedded_signup",
            ...(existing?.config?.coexistence || existing?.setup?.coexistence ? { coexistence: true } : {})
          }
        : { wabaId: String(values.get("wabaId") || "").trim(), phoneNumberId: String(values.get("phoneNumberId") || "").trim(), apiVersion: "v26.0" })
      : connectorType === "instagram"
        ? { instagramAccountId: String(values.get("instagramAccountId") || "").trim(), appId: String(values.get("instagramAppId") || "").trim(), username: String(values.get("instagramUsername") || "").trim(), authMode: "instagram_login", apiVersion: "v26.0" }
        : connectorType === "facebook_messenger"
          ? { pageId: String(values.get("messengerPageId") || "").trim(), appId: String(values.get("messengerAppId") || "").trim(), pageName: String(values.get("messengerPageName") || "").trim(), apiVersion: "v26.0" }
          : {};
    const credentialMap = embeddedWhatsApp
      ? {}
      : connectorType === "whatsapp_cloud"
        ? { accessToken: credentialValue("whatsappAccessToken"), appSecret: credentialValue("whatsappAppSecret"), verifyToken: credentialValue("metaVerifyToken") }
        : connectorType === "telegram"
          ? { botToken: credentialValue("telegramBotToken"), webhookSecret: credentialValue("telegramWebhookSecret") }
          : connectorType === "facebook_messenger"
            ? { accessToken: credentialValue("messengerAccessToken"), appSecret: credentialValue("messengerAppSecret"), verifyToken: credentialValue("metaVerifyToken") }
            : connectorType === "google_reviews"
              ? {}
              : { accessToken: credentialValue("instagramAccessToken"), appSecret: credentialValue("instagramAppSecret"), verifyToken: credentialValue("metaVerifyToken") };
    const credentials = Object.fromEntries(Object.entries(credentialMap)
      .map(([key, value]) => [key, String(value || "").trim()])
      .filter(([, value]) => value));
    return {
      name: String(values.get("name") || "").trim(),
      connectorType,
      enabled: form.elements.enabled.checked,
      config,
      credentials,
    };
  }

  function startGoogleReviewsConnect({ name = "", channelId = "" } = {}) {
    if (state.api.isDemo) {
      showToast("Demo mode", "Google Reviews OAuth is simulated in demo mode. Use a live workspace to connect a Business location.");
      openGoogleReviewsLocationDialog("demo");
      return;
    }
    const url = state.api.googleReviewsConnectUrl({ name, channelId });
    location.assign(url);
  }

  async function startInstagramLogin() {
    const name = $("channelNameInput")?.value?.trim() || "";
    if (!name) {
      showToast("Connection name required", "Enter a connection name, then try Login with Instagram again.", true);
      $("channelNameInput")?.focus();
      return;
    }
    if (state.api.isDemo) {
      showToast("Demo mode", "Login with Instagram is simulated in demo mode. Use a live workspace to connect an Instagram account.");
      return;
    }
    const button = $("instagramSetupLogin");
    if (button) {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      button.textContent = "Connecting…";
    }
    try {
      let config = state.instagramLogin;
      if (!config?.available) {
        config = await state.api.getInstagramLoginConfig();
        state.instagramLogin = config;
      }
      if (!config?.available) {
        showToast("Login with Instagram unavailable", "Instagram Business Login is not configured on this Helixcer API yet.", true);
        return;
      }
      const channelId = $("channelIdInput")?.value || "";
      location.assign(state.api.instagramLoginConnectUrl({ name, channelId }));
    } catch (error) {
      showToast("Login with Instagram failed", error.message, true);
      if (button) {
        button.disabled = false;
        button.removeAttribute("aria-busy");
        button.textContent = "Login with Instagram";
      }
    }
  }

  async function startMessengerLogin() {
    const name = $("channelNameInput")?.value?.trim() || "";
    if (!name) {
      showToast("Connection name required", "Enter a connection name, then try Continue with Facebook again.", true);
      $("channelNameInput")?.focus();
      return;
    }
    if (state.api.isDemo) {
      showToast("Demo mode", "Login with Facebook for Messenger is simulated in demo mode. Use a live workspace to connect a Page.");
      return;
    }
    const button = $("messengerSetupFacebook");
    const label = button?.querySelector(".facebook-login-button-label");
    if (button) {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
      if (label) label.textContent = "Connecting…";
    }
    try {
      let config = state.messengerLogin;
      if (!config?.available) {
        config = await state.api.getMessengerLoginConfig();
        state.messengerLogin = config;
      }
      if (!config?.available) {
        showToast("Login with Facebook unavailable", "Messenger Login with Facebook is not configured on this Helixcer API yet.", true);
        return;
      }
      const channelId = $("channelIdInput")?.value || "";
      location.assign(state.api.messengerLoginConnectUrl({ name, channelId }));
    } catch (error) {
      showToast("Login with Facebook failed", error.message, true);
      if (button) {
        button.disabled = false;
        button.removeAttribute("aria-busy");
        if (label) label.textContent = "Continue with Facebook";
      }
    }
  }

  async function consumeMessengerOAuthReturn() {
    const params = new URLSearchParams(location.search);
    const connected = String(params.get("messenger_connected") || "").trim();
    const oauthError = String(params.get("messenger_error") || "").trim();
    const channelId = String(params.get("messenger_channel") || "").trim();
    const pageName = String(params.get("messenger_page") || "").trim();
    if (!connected && !oauthError) return;
    params.delete("messenger_connected");
    params.delete("messenger_error");
    params.delete("messenger_channel");
    params.delete("messenger_page");
    const cleanQuery = params.toString();
    history.replaceState(null, "", `${location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${location.hash || "#channels"}`);
    setRoute("channels");
    if (oauthError) {
      showToast("Messenger was not connected", oauthError, true);
      return;
    }
    await loadAll();
    if (channelId) state.expandedChannelIds.add(channelId);
    renderChannels();
    showToast(
      "Messenger connected",
      pageName
        ? `${pageName} is linked with Login with Facebook.`
        : "Facebook Page is linked with Login with Facebook."
    );
  }

  async function consumeInstagramOAuthReturn() {
    const params = new URLSearchParams(location.search);
    const connected = String(params.get("instagram_connected") || "").trim();
    const oauthError = String(params.get("instagram_error") || "").trim();
    const channelId = String(params.get("instagram_channel") || "").trim();
    const username = String(params.get("instagram_username") || "").trim();
    if (!connected && !oauthError) return;
    params.delete("instagram_connected");
    params.delete("instagram_error");
    params.delete("instagram_channel");
    params.delete("instagram_username");
    const cleanQuery = params.toString();
    history.replaceState(null, "", `${location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${location.hash || "#channels"}`);
    setRoute("channels");
    if (oauthError) {
      showToast("Instagram was not connected", oauthError, true);
      return;
    }
    await loadAll();
    if (channelId) state.expandedChannelIds.add(channelId);
    renderChannels();
    showToast(
      "Instagram connected",
      username
        ? `@${username} is linked with Login with Instagram.`
        : "Your Instagram professional account is linked."
    );
  }

  async function startWhatsAppEmbeddedSignup() {
    const name = $("channelNameInput")?.value?.trim() || "";
    if (!name) {
      showToast("Connection name required", "Enter a connection name, then try Login with Facebook again.", true);
      $("channelNameInput")?.focus();
      return;
    }
    if (state.api.isDemo) {
      showToast("Demo mode", "WhatsApp Login with Facebook is simulated in demo mode.");
      return;
    }
    const button = $("whatsappSetupFacebook");
    setWhatsAppFacebookLoginBusy(true);
    try {
      let config = state.whatsappEmbeddedSignup;
      if (!config?.available) {
        config = await state.api.getWhatsAppEmbeddedSignupConfig();
        state.whatsappEmbeddedSignup = config;
      }
      if (!config?.available || !config.appId || !config.configId) {
        throw new Error("Login with Facebook is not configured on this Helixcer workspace yet.");
      }
      await ensureFacebookSdk(config);
      const session = await launchWhatsAppEmbeddedSignup(config);
      const result = await state.api.completeWhatsAppEmbeddedSignup({
        code: session.code,
        wabaId: session.wabaId,
        phoneNumberId: session.phoneNumberId,
        businessId: session.businessId || "",
        event: session.event || "FINISH",
        name,
        channelId: $("channelIdInput")?.value || "",
        enabled: $("channelEnabledInput")?.checked !== false,
      });
      $("channelDialog")?.close();
      await loadAll();
      setRoute("channels");
      showToast(
        result.created ? "WhatsApp connected" : "WhatsApp updated",
        `${result.name || name} is linked through Login with Facebook.`
      );
    } catch (error) {
      if (String(error?.message || "").toLowerCase().includes("cancel")) {
        showToast("Signup cancelled", "Facebook signup was closed before finishing.");
      } else {
        showToast("WhatsApp was not connected", error.message || "Login with Facebook failed.", true);
      }
    } finally {
      setWhatsAppFacebookLoginBusy(false);
      if (button) {
        const channelId = $("channelIdInput")?.value || "";
        const channel = state.channels.find((item) => item.channelId === channelId) || null;
        syncChannelForm(
          $("channelProvider")?.value || "",
          Boolean(channelId),
          channel?.setup || {},
          channel?.config || {}
        );
      }
    }
  }

  function syncWhatsAppFacebookLoginPresentation({ reconnect = false, busy = false } = {}) {
    const button = $("whatsappSetupFacebook");
    if (!button) return;
    const label = button.querySelector(".facebook-login-button-label");
    const text = busy ? "Loading..." : (reconnect ? "Re-connect" : "Login with Facebook");
    button.classList.toggle("is-reconnect", Boolean(reconnect));
    button.classList.toggle("is-busy", Boolean(busy));
    button.setAttribute("aria-busy", String(Boolean(busy)));
    button.setAttribute("aria-label", text);
    if (label) label.textContent = text;
  }

  function setWhatsAppFacebookLoginBusy(busy) {
    const button = $("whatsappSetupFacebook");
    if (!button) return;
    const reconnect = button.classList.contains("is-reconnect");
    if (busy) {
      button.disabled = true;
      button.removeAttribute("aria-disabled");
      syncWhatsAppFacebookLoginPresentation({ reconnect, busy: true });
      return;
    }
    syncWhatsAppFacebookLoginPresentation({ reconnect, busy: false });
  }

  function ensureFacebookSdk(config) {
    if (window.FB && state.facebookSdkAppId === config.appId) {
      return Promise.resolve(window.FB);
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const settle = (fn, value) => {
        if (settled) return;
        settled = true;
        fn(value);
      };
      const finish = () => {
        try {
          window.FB.init({
            appId: config.appId,
            autoLogAppEvents: true,
            xfbml: false,
            version: config.graphVersion || "v22.0",
          });
          state.facebookSdkAppId = config.appId;
          settle(resolve, window.FB);
        } catch (error) {
          settle(reject, error);
        }
      };
      if (window.FB) {
        finish();
        return;
      }
      const previous = window.fbAsyncInit;
      window.fbAsyncInit = function fbAsyncInit() {
        if (typeof previous === "function") previous();
        finish();
      };
      const existing = document.getElementById("facebook-jssdk");
      if (!existing) {
        const script = document.createElement("script");
        script.id = "facebook-jssdk";
        script.async = true;
        script.defer = true;
        // Avoid crossorigin so a CSP/CORS mismatch cannot block classic script execution.
        script.src = "https://connect.facebook.net/en_US/sdk.js";
        script.onerror = () => settle(reject, new Error(
          "Facebook SDK failed to load. Allow connect.facebook.net in this browser (disable blockers for Helixcer), then try again."
        ));
        document.head.appendChild(script);
      }
      window.setTimeout(() => {
        if (!window.FB) {
          settle(reject, new Error("Facebook SDK timed out while loading. Check that connect.facebook.net is reachable."));
        }
      }, 15000);
    });
  }

  function launchWhatsAppEmbeddedSignup(config) {
    return new Promise((resolve, reject) => {
      const pending = {
        code: "",
        wabaId: "",
        phoneNumberId: "",
        businessId: "",
        event: "",
        settled: false,
      };
      state.whatsappEmbeddedSignupPending = pending;

      const cleanup = () => {
        window.removeEventListener("message", onMessage);
        if (state.whatsappEmbeddedSignupPending === pending) state.whatsappEmbeddedSignupPending = null;
      };

      const tryResolve = () => {
        if (pending.settled) return;
        if (!pending.code || !pending.wabaId || !pending.phoneNumberId) return;
        pending.settled = true;
        cleanup();
        resolve({
          code: pending.code,
          wabaId: pending.wabaId,
          phoneNumberId: pending.phoneNumberId,
          businessId: pending.businessId,
          event: pending.event || "FINISH",
        });
      };

      const onMessage = (event) => {
        if (!String(event.origin || "").endsWith("facebook.com")) return;
        let data = event.data;
        if (typeof data === "string") {
          try { data = JSON.parse(data); } catch { return; }
        }
        if (!data || data.type !== "WA_EMBEDDED_SIGNUP") return;
        if (data.event === "CANCEL") {
          if (!pending.settled) {
            pending.settled = true;
            cleanup();
            reject(new Error("cancelled"));
          }
          return;
        }
        if (data.event === "ERROR") {
          if (!pending.settled) {
            pending.settled = true;
            cleanup();
            reject(new Error(data.data?.error_message || "Meta Embedded Signup reported an error."));
          }
          return;
        }
        const payload = data.data || {};
        pending.wabaId = String(payload.messaging_account_ids?.[0] || payload.waba_id || pending.wabaId || "");
        pending.phoneNumberId = String(payload.phone_number_id || pending.phoneNumberId || "");
        pending.businessId = String(payload.business_id || pending.businessId || "");
        pending.event = String(data.event || pending.event || "FINISH");
        tryResolve();
      };

      window.addEventListener("message", onMessage);
      window.FB.login((response) => {
        if (!response?.authResponse?.code) {
          if (!pending.settled) {
            pending.settled = true;
            cleanup();
            reject(new Error(response?.status === "unknown" ? "cancelled" : "Facebook did not return a signup code."));
          }
          return;
        }
        pending.code = String(response.authResponse.code || "");
        // Session message can arrive slightly after the code callback.
        window.setTimeout(() => {
          if (!pending.settled && pending.code && (!pending.wabaId || !pending.phoneNumberId)) {
            pending.settled = true;
            cleanup();
            reject(new Error("Meta finished login but did not return a WhatsApp account and phone number."));
          } else {
            tryResolve();
          }
        }, 2500);
        tryResolve();
      }, {
        config_id: config.configId,
        response_type: "code",
        override_default_response_type: true,
        extras: { version: "v5" },
      });
    });
  }

  async function consumeGoogleReviewsOAuthReturn() {
    const params = new URLSearchParams(location.search);
    const pendingToken = String(params.get("google_reviews_pending") || "").trim();
    const oauthError = String(params.get("google_reviews_error") || "").trim();
    if (!pendingToken && !oauthError) return;
    params.delete("google_reviews_pending");
    params.delete("google_reviews_error");
    const cleanQuery = params.toString();
    history.replaceState(null, "", `${location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${location.hash || "#channels"}`);
    setRoute("channels");
    if (oauthError) {
      showToast("Google Reviews was not connected", oauthError, true);
      return;
    }
    await openGoogleReviewsLocationDialog(pendingToken);
  }

  async function openGoogleReviewsLocationDialog(pendingToken) {
    const dialog = $("googleReviewsLocationDialog");
    const list = $("googleReviewsLocationList");
    const submit = $("googleReviewsLocationSubmit");
    const nameInput = $("googleReviewsLocationName");
    list.replaceChildren(element("p", "modal-copy", "Loading Google Business locations…"));
    submit.disabled = true;
    $("googleReviewsPendingToken").value = pendingToken;
    dialog.showModal();
    try {
      const pending = await state.api.getGoogleReviewsPending(pendingToken);
      nameInput.value = pending.channelName || "Google Reviews connection";
      const locations = Array.isArray(pending.locations) ? pending.locations : [];
      list.replaceChildren();
      if (!locations.length) {
        list.append(element("p", "modal-copy", "No Google Business locations were returned for this Google account."));
        return;
      }
      locations.forEach((location, index) => {
        const option = document.createElement("label");
        option.className = "google-location-option";
        option.setAttribute("role", "option");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "googleLocation";
        radio.value = `${location.accountId}::${location.locationId}`;
        radio.required = true;
        if (index === 0) radio.checked = true;
        radio.addEventListener("change", () => { submit.disabled = false; });
        const copy = document.createElement("span");
        copy.append(
          element("strong", "", location.locationName || location.locationId),
          element("small", "", [location.accountName, location.address].filter(Boolean).join(" · ") || location.locationId)
        );
        option.append(radio, copy);
        list.append(option);
      });
      submit.disabled = false;
      if (pending.googleEmail) {
        $("googleReviewsLocationCopy").textContent = `Signed in as ${pending.googleEmail}. Choose the Business Profile location to connect.`;
      }
    } catch (error) {
      dialog.close();
      showToast("Google Reviews connection expired", error.message, true);
    }
  }

  async function confirmGoogleReviewsLocation(form) {
    const values = new FormData(form);
    const selected = String(values.get("googleLocation") || "");
    const [accountId, locationId] = selected.split("::");
    const submit = $("googleReviewsLocationSubmit");
    submit.disabled = true;
    submit.textContent = "Connecting…";
    try {
      const result = await state.api.confirmGoogleReviewsLocation({
        token: String(values.get("pendingToken") || ""),
        name: String(values.get("name") || "").trim(),
        accountId,
        locationId,
      });
      $("googleReviewsLocationDialog").close();
      $("channelDialog").close();
      await loadAll();
      setRoute("channels");
      showToast("Google Reviews connected", `${result.name || "Google Reviews"} is linked through Google sign-in.`);
    } catch (error) {
      showToast("Location was not connected", error.message, true);
    } finally {
      submit.disabled = false;
      submit.textContent = "Connect location";
    }
  }

  async function saveChannel(form) {
    const channelId = $("channelIdInput").value;
    const payload = channelPayload(form);
    if (payload.connectorType === "google_reviews" && !channelId) {
      startGoogleReviewsConnect({ name: payload.name });
      return;
    }
    const submit = $("channelSubmit");
    let savedChannelId = channelId;
    submit.disabled = true;
    submit.textContent = "Saving…";
    try {
      const result = await (channelId ? state.api.updateChannel(channelId, payload) : state.api.createChannel(payload));
      savedChannelId = channelId || String(result.channelId || "");
      if (!savedChannelId) throw new Error("The connection was saved, but its channel ID was not returned.");
      const newVerifyToken = ["whatsapp_cloud", "instagram", "facebook_messenger"].includes(payload.connectorType)
        ? String(payload.credentials?.verifyToken || "") : "";
      if (newVerifyToken) {
        state.recentVerifyTokens.set(savedChannelId, newVerifyToken);
        $("channelMetaVerifyToken").value = "";
      }
      if (!channelId) {
        $("channelIdInput").value = savedChannelId;
        $("channelProvider").disabled = true;
        $("channelDialogTitle").textContent = `Edit ${payload.name}`;
      }
      $("channelDialog").close();
      await loadAll();
      setRoute("channels");
      if (!payload.enabled) showToast(channelId ? "Connection updated" : "Connection added", `${payload.name} is saved but disabled.`);
      else showToast("Connection saved", `${payload.name} was saved without running provider verification. Use Verify connection whenever you are ready.`);
    } catch (error) {
      showToast("Connection was not saved", error.message, true);
    } finally {
      submit.disabled = false;
      submit.textContent = savedChannelId ? "Save changes" : "Save connection";
    }
  }

  async function toggleChannel(channelId, button) {
    const channel = state.channels.find((item) => item.channelId === channelId);
    if (!channel || !button) return;
    button.disabled = true;
    try {
      await state.api.updateChannel(channelId, { enabled: !channel.enabled });
      await loadAll();
      setRoute("channels");
      showToast(channel.enabled ? "Connection disabled" : "Connection enabled", channel.name);
    } catch (error) {
      showToast("Connection was not updated", error.message, true);
    } finally {
      button.disabled = false;
    }
  }

  async function deleteEditingChannel() {
    const channelId = String($("channelIdInput").value || "");
    const channel = state.channels.find((item) => item.channelId === channelId);
    if (!hasPermission("channels.manage") || !channel) return;
    const providerName = providerProfiles[channel.connectorType]?.label || "provider";
    const relatedConversationIds = new Set(state.conversations.filter((conversation) => conversation.channelId === channelId)
      .map((conversation) => conversation.conversationId));
    const confirmed = await requestConfirmation({
      title: `Delete ${channel.name}?`,
      message: "This removes the channel connection, credentials, contacts, conversations, and stored messages from Helixcer.",
      note: `Only Helixcer data will be deleted. The original ${providerName} account, phone number, bot, profile, and provider-side message history will not be changed.`,
      confirmLabel: "Delete channel",
    });
    if (!confirmed) return;
    try {
      await state.api.deleteChannel(channelId);
      relatedConversationIds.forEach((conversationId) => {
        state.messages.delete(conversationId);
        state.conversationRevisions.delete(conversationId);
      });
      state.channels = state.channels.filter((item) => item.channelId !== channelId);
      state.conversations = state.conversations.filter((conversation) => !relatedConversationIds.has(conversation.conversationId));
      state.expandedChannelIds.delete(channelId);
      state.recentVerifyTokens.delete(channelId);
      state.whatsappTemplates = state.whatsappTemplates.filter((template) => template.channelId !== channelId);
      state.whatsappTemplateFilters.channel.delete(channelId);
      if (relatedConversationIds.has(state.selectedConversationId)) clearSelectedConversation();
      $("channelDialog").close();
      // Reload the authoritative contact list because a contact can have identities
      // on more than one channel. The server preserves those shared contacts.
      await loadAll({ preserveSelection: true });
      if (state.selectedContactId && !state.contacts.some((contact) => contact.contactId === state.selectedContactId)) {
        closeContactEditor();
      }
      setRoute("channels");
      showToast("Channel deleted from Helixcer", `${channel.name} was removed. The original ${providerName} account was not changed.`);
    } catch (error) {
      showToast("Channel was not deleted", error.message, true);
    }
  }

  function openContactDialog() {
    $("contactForm").reset();
    const createTagInput = tagInputRoot("create");
    bindTagInput(createTagInput);
    renderTagInput(createTagInput, []);
    setTagInputMenuOpen(createTagInput, false);
    renderContactPlatformIdFields($("contactCreatePlatformIds"), null, "create");
    $("contactDialog").showModal();
    $("contactForm").elements.displayName?.focus();
  }

  function editContactFromDetails() {
    const conversation = selectedConversation();
    const contactId = conversation?.contactId;
    if (!contactId) {
      showToast("No contact linked", "This conversation is not linked to a saved contact.", true);
      return;
    }
    state.detailsOpen = false;
    updateDetailsVisibility();
    setRoute("contacts");
    selectContact(contactId);
  }

  async function createContact(form) {
    const formData = new FormData(form);
    let platformIds;
    try {
      platformIds = validateContactPlatformIds(collectContactPlatformIds($("contactCreatePlatformIds")));
    } catch (error) {
      showToast("Contact needs attention", error.message, true);
      return;
    }
    const createTagInput = tagInputRoot("create");
    commitTagInputDraft(createTagInput);
    const payload = {
      displayName: String(formData.get("displayName") || "").trim(),
      company: canonicalContactCompany(formData.get("company")),
      tags: readTagInputValues(createTagInput),
      platformIds,
    };
    if (!payload.displayName) {
      form.reportValidity();
      return;
    }
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      await state.api.createContact(payload);
      rememberWorkspaceTags(payload.tags);
      $("contactDialog").close();
      form.reset();
      renderTagInput(tagInputRoot("create"), []);
      $("contactCreatePlatformIds").replaceChildren();
      await loadAll({ preserveSelection: false });
      setRoute("contacts");
      // Creating a contact should not navigate into a chat or open the detail
      // editor. Keep Contacts as the neutral landing view so the user can
      // choose what to open next.
      closeContactEditor();
      const idCount = Object.values(platformIds).filter(Boolean).length;
      showToast("Contact created", `${payload.displayName} was added with ${idCount} messaging ID${idCount === 1 ? "" : "s"}.`);
    } catch (error) {
      showToast("Contact could not be created", error.message, true);
    } finally {
      submit.disabled = false;
    }
  }

  async function exportContacts(button) {
    const previous = button?.textContent || "Export contacts";
    if (button) {
      button.disabled = true;
      button.textContent = "Exporting…";
    }
    try {
      const csv = await state.api.exportContacts();
      const blob = new Blob([String(csv || "")], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `helixcer-contacts-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Contacts exported", "Each contact is one CSV row with a separate column for every platform ID.");
    } catch (error) {
      showToast("Contacts could not be exported", error.message, true);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = previous;
      }
    }
  }

  async function verifyChannelConnection(channelId, button) {
    if (!channelId || !button) return;
    const channel = state.channels.find((item) => item.channelId === channelId);
    const label = providerProfiles[channel?.connectorType]?.label || "Channel";
    button.disabled = true;
    const previousLabel = button.textContent;
    button.textContent = "Checking…";
    try {
      const result = await state.api.verifyChannel(channelId);
      await loadAll();
      setRoute("channels");
      showToast(result.health === "connected" ? `${label} is live` : `${label} credentials verified`,
        result.health === "connected" ? "The provider identity and webhook are working." : "Complete the provider webhook setup to go live.");
    } catch (error) {
      showToast(`${label} connection failed`, error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = previousLabel;
    }
  }

  async function registerWhatsAppWebhook(channelId, button) {
    if (!channelId || !button) return;
    const channel = state.channels.find((item) => item.channelId === channelId);
    button.disabled = true;
    const previousLabel = button.textContent;
    button.textContent = "Registering…";
    try {
      const result = await state.api.registerWhatsAppWebhook(channelId);
      await loadAll();
      setRoute("channels");
      showToast(
        result.health === "connected" ? "WhatsApp webhook registered" : "WhatsApp webhook updated",
        result.health === "connected"
          ? `${channel?.name || "WhatsApp"} is subscribed to Helixcer's callback.`
          : "Meta accepted the subscription. Send a test message if the webhook step is still pending."
      );
    } catch (error) {
      showToast("Webhook was not registered", error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = previousLabel;
    }
  }

  async function registerInstagramWebhook(channelId, button) {
    if (!channelId || !button) return;
    const channel = state.channels.find((item) => item.channelId === channelId);
    button.disabled = true;
    const previousLabel = button.textContent;
    button.textContent = "Registering…";
    try {
      const result = await state.api.registerWhatsAppWebhook(channelId);
      await loadAll();
      setRoute("channels");
      showToast(
        result.subscribedAppsAt ? "Instagram account subscribed" : "Instagram webhook updated",
        result.health === "connected"
          ? `${channel?.name || "Instagram"} is subscribed to Helixcer's shared app webhook.`
          : "Account subscribed. Verify Callback URL https://api.chat.helixcer.com/webhooks/instagram-app in Meta if the webhook step is still pending."
      );
    } catch (error) {
      showToast("Webhook was not registered", error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = previousLabel;
    }
  }

  async function registerMessengerWebhook(channelId, button) {
    if (!channelId || !button) return;
    const channel = state.channels.find((item) => item.channelId === channelId);
    button.disabled = true;
    const previousLabel = button.textContent;
    button.textContent = "Registering…";
    try {
      const result = await state.api.registerWhatsAppWebhook(channelId);
      await loadAll();
      setRoute("channels");
      showToast(
        result.subscribedAppsAt ? "Facebook Page subscribed" : "Messenger webhook updated",
        result.health === "connected"
          ? `${channel?.name || "Messenger"} is subscribed to Helixcer's shared Messenger webhook.`
          : "Page subscribed. In Meta → Messenger → Settings → Webhooks, confirm Callback URL https://api.chat.helixcer.com/webhooks/facebook-messenger-app and subscribe to messages."
      );
    } catch (error) {
      showToast("Webhook was not registered", error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = previousLabel;
    }
  }

  async function syncWhatsAppCoexistenceHistory(channelId, button) {
    if (!channelId || !button) return;
    const channel = state.channels.find((item) => item.channelId === channelId);
    button.disabled = true;
    const previousLabel = button.textContent;
    button.textContent = "Starting…";
    try {
      await state.api.syncWhatsAppCoexistenceHistory(channelId);
      await loadAll();
      setRoute("channels");
      showToast(
        "WhatsApp history sync started",
        `${channel?.name || "WhatsApp"} contact names and chat history will appear in Helixcer as Meta delivers them. You can cancel anytime.`
      );
    } catch (error) {
      showToast("History sync did not start", error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = previousLabel;
    }
  }

  async function cancelWhatsAppCoexistenceSync(channelId, button) {
    if (!channelId || !button) return;
    const channel = state.channels.find((item) => item.channelId === channelId);
    button.disabled = true;
    const previousLabel = button.textContent;
    button.textContent = "Cancelling…";
    try {
      const result = await state.api.cancelWhatsAppCoexistenceSync(channelId);
      await loadAll();
      setRoute("channels");
      const imported = Number(result?.coexistenceSync?.imported || 0);
      showToast(
        "History sync cancelled",
        imported
          ? `${imported} messages already imported stay in Helixcer. Later chunks will be ignored.`
          : `${channel?.name || "WhatsApp"} will ignore further Meta history chunks.`
      );
    } catch (error) {
      showToast("Could not cancel sync", error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = previousLabel;
    }
  }

  async function syncGoogleReviewsChannel(channelId, button) {
    if (!channelId || !button) return;
    const channel = state.channels.find((item) => item.channelId === channelId);
    button.disabled = true;
    const previousLabel = button.textContent;
    button.textContent = "Syncing…";
    try {
      const result = await state.api.syncGoogleReviews(channelId);
      await loadAll();
      setRoute("channels");
      const imported = Number(result?.imported || 0);
      const updated = Number(result?.updated || 0);
      showToast(
        "Google Reviews synced",
        imported || updated
          ? `${channel?.name || "Google Reviews"}: ${imported} new, ${updated} updated.`
          : `${channel?.name || "Google Reviews"} is up to date.`
      );
    } catch (error) {
      showToast("Google Reviews sync failed", error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = previousLabel;
    }
  }

  function setConfirmationBusy(busy, label = state.confirmationLabel || "Working…") {
    state.confirmationBusy = Boolean(busy);
    const dialog = $("confirmationDialog");
    const submit = $("confirmationSubmit");
    const cancel = dialog?.querySelector('[data-action="cancel-confirmation"]');
    if (cancel) cancel.disabled = state.confirmationBusy;
    if (!submit) return;
    submit.disabled = state.confirmationBusy;
    submit.classList.toggle("is-busy", state.confirmationBusy);
    submit.setAttribute("aria-busy", state.confirmationBusy ? "true" : "false");
    submit.replaceChildren();
    if (state.confirmationBusy) {
      const spinner = document.createElement("span");
      spinner.className = "confirmation-submit-spinner";
      spinner.setAttribute("aria-hidden", "true");
      submit.append(spinner, document.createTextNode(label || "Working…"));
    } else {
      submit.textContent = label || state.confirmationLabel || "Confirm";
    }
  }

  function closeConfirmation() {
    setConfirmationBusy(false, state.confirmationLabel || "Confirm");
    state.confirmationKeepOpen = false;
    const dialog = $("confirmationDialog");
    if (dialog?.open) dialog.close();
  }

  function finishConfirmation(confirmed, { close = true } = {}) {
    if (state.confirmationBusy && !confirmed) return;
    const resolve = state.confirmationResolve;
    const keepOpen = Boolean(confirmed && state.confirmationKeepOpen);
    state.confirmationResolve = null;
    if (!keepOpen) state.confirmationKeepOpen = false;
    const dialog = $("confirmationDialog");
    if (close && !keepOpen && dialog.open) dialog.close();
    if (resolve) resolve(Boolean(confirmed));
  }

  function requestConfirmation({
    eyebrow = "Confirm deletion",
    title,
    message,
    note = "",
    confirmLabel = "Delete",
    danger = true,
    keepOpenOnConfirm = false,
  } = {}) {
    if (state.confirmationResolve) finishConfirmation(false);
    state.confirmationKeepOpen = Boolean(keepOpenOnConfirm);
    state.confirmationLabel = confirmLabel;
    setConfirmationBusy(false, confirmLabel);
    $("confirmationEyebrow").textContent = eyebrow;
    $("confirmationTitle").textContent = title;
    $("confirmationMessage").textContent = message;
    const noteEl = $("confirmationNote");
    noteEl.textContent = note;
    noteEl.hidden = !note;
    noteEl.classList.toggle("is-info", !danger && Boolean(note));
    const symbol = $("confirmationDialog")?.querySelector(".confirmation-symbol");
    if (symbol) symbol.classList.toggle("is-info", !danger);
    const submit = $("confirmationSubmit");
    submit.textContent = confirmLabel;
    submit.classList.toggle("danger-button", danger);
    submit.classList.toggle("primary-button", !danger);
    return new Promise((resolve) => {
      state.confirmationResolve = resolve;
      $("confirmationDialog").showModal();
    });
  }

  function showToast(title, message = "", isError = false) {
    const region = $("toastRegion");
    const openDialog = document.querySelector("dialog[open]");
    const modalCard = openDialog?.querySelector(".modal-card");
    if (modalCard) {
      region.classList.add("is-modal-toast");
      modalCard.prepend(region);
    } else {
      region.classList.remove("is-modal-toast");
      document.body.append(region);
    }
    const toast = element("div", `toast${isError ? " is-error" : ""}`);
    toast.setAttribute("role", isError ? "alert" : "status");
    const copy = document.createElement("div");
    copy.append(element("strong", "", title));
    if (message) copy.append(element("span", "", message));
    toast.append(copy);
    region.append(toast);
    setTimeout(() => toast.remove(), isError ? 12000 : 4500);
  }

  let conversationStatusToastTimer = 0;
  let conversationStatusLeaveTimer = 0;
  let conversationStatusDeferClearId = "";

  function hideConversationStatusToast() {
    if (conversationStatusToastTimer) {
      clearTimeout(conversationStatusToastTimer);
      conversationStatusToastTimer = 0;
    }
    const host = $("conversationStatusToast");
    if (!host) return;
    host.hidden = true;
    host.classList.remove("is-error");
    host.replaceChildren();
  }

  function showConversationStatusToast(title, message = "", isError = false) {
    const host = $("conversationStatusToast");
    if (!host) {
      showToast(title, message, isError);
      return;
    }
    if (conversationStatusToastTimer) clearTimeout(conversationStatusToastTimer);
    host.classList.toggle("is-error", Boolean(isError));
    host.replaceChildren(element("strong", "", title));
    if (message) host.append(element("span", "", message));
    host.hidden = false;
    conversationStatusToastTimer = setTimeout(() => {
      hideConversationStatusToast();
      conversationStatusToastTimer = 0;
    }, isError ? 5000 : 3000);
  }

  function openMobileMenu() {
    $("appShell").classList.add("menu-open");
    $("mobileScrim").hidden = false;
    $("mobileMenu").setAttribute("aria-expanded", "true");
  }

  function closeMobileMenu() {
    $("appShell").classList.remove("menu-open");
    $("mobileScrim").hidden = true;
    $("mobileMenu").setAttribute("aria-expanded", "false");
  }

  function selectedConversation() {
    return state.conversations.find((item) => item.conversationId === state.selectedConversationId) || null;
  }

  function isConversationActivelyViewed(conversationId) {
    const documentFocused = typeof document.hasFocus !== "function" || document.hasFocus();
    return Boolean(conversationId) &&
      state.route === "inbox" &&
      state.selectedConversationId === conversationId &&
      !state.detailsOpen &&
      document.visibilityState === "visible" &&
      documentFocused;
  }

  function closeConversationActionMenu({ restoreFocus = false } = {}) {
    const menu = $("conversationActionMenu");
    const button = $("conversationMenuButton");
    if (!menu || !button || menu.hidden) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (restoreFocus) button.focus();
  }

  function toggleConversationActionMenu() {
    const menu = $("conversationActionMenu");
    const button = $("conversationMenuButton");
    if (!hasPermission("chats.delete") || !selectedConversation() || !menu || !button) return;
    const opening = menu.hidden;
    menu.hidden = !opening;
    button.setAttribute("aria-expanded", String(opening));
    if (opening) menu.querySelector("button")?.focus();
  }

  function clearSelectedConversation({ updateUrl = true } = {}) {
    const conversationId = state.selectedConversationId;
    if (conversationStatusLeaveTimer) {
      clearTimeout(conversationStatusLeaveTimer);
      conversationStatusLeaveTimer = 0;
    }
    conversationStatusDeferClearId = "";
    hideConversationStatusToast();
    closeConversationActionMenu();
    closeComposerRouteMenu();
    closeEmojiPicker();
    closeComposerMoreMenu();
    saveComposerDraft(conversationId);
    if (state.templateConversationId === conversationId) closeTemplateDialog();
    if (state.paymentConversationId === conversationId) closePaymentDialog();
    if (state.inboxFocusConversationId) {
      clearDeepLinkedConversationList();
      state.filters = new Set(["open"]);
    }
    state.selectedConversationId = null;
    state.pendingConversationId = null;
    state.unreadMarker = null;
    resetNewMessagesBelow("");
    state.replyingTo = null;
    state.detailsOpen = false;
    $("inboxGrid").classList.remove("chat-open", "has-details");
    renderConversationFilterControls();
    renderConversationList();
    renderSelectedConversation();
    if (updateUrl && state.route === "inbox") replaceAppHash("#inbox");
  }

  async function deleteSelectedConversation() {
    const conversation = selectedConversation();
    if (!hasPermission("chats.delete") || !conversation) return;
    closeConversationActionMenu();
    const confirmed = await requestConfirmation({
      title: `Delete conversation with ${conversation.subject}?`,
      message: "This permanently deletes this conversation, its message history, and attachment media from Helixcer so that storage can be reused.",
      note: "The contact and the original provider account are not deleted. A future customer message may create a new conversation.",
      confirmLabel: "Delete conversation",
    });
    if (!confirmed) return;
    try {
      closeAttachmentPreview();
      const result = await state.api.deleteConversation(conversation.conversationId);
      state.messages.delete(conversation.conversationId);
      state.conversationRevisions.delete(conversation.conversationId);
      state.conversations = state.conversations.filter((item) => item.conversationId !== conversation.conversationId);
      clearComposerDraft(conversation.conversationId);
      clearSelectedConversation();
      renderCounts();
      renderContacts();
      renderChannels();
      const deletedMedia = Number(result?.deletedMedia || 0);
      showToast(
        "Conversation deleted",
        deletedMedia > 0
          ? `${conversation.subject}'s conversation and ${deletedMedia} media file${deletedMedia === 1 ? "" : "s"} were removed.`
          : `${conversation.subject}'s conversation was removed from Helixcer.`
      );
    } catch (error) {
      showToast("Conversation was not deleted", error.message, true);
    }
  }

  async function bulkCloseConversations() {
    const ids = [...state.selectedConversationIds];
    if (!ids.length || state.bulkActionBusy) return;
    const openIds = ids.filter((id) => {
      const conversation = state.conversations.find((item) => item.conversationId === id);
      return conversation && conversation.status !== "closed";
    });
    if (!openIds.length) {
      showToast("Already closed", "The selected conversations are already closed.");
      return;
    }
    const confirmed = await requestConfirmation({
      eyebrow: "Confirm close",
      title: openIds.length === 1 ? "Close this chat?" : `Close ${openIds.length} chats?`,
      message: "Closed chats leave the Open filter. You can still find them under Closed or All.",
      note: "Customers are not notified when a chat is closed.",
      confirmLabel: openIds.length === 1 ? "Close chat" : `Close ${openIds.length} chats`,
      danger: false,
    });
    if (!confirmed) return;
    state.bulkActionBusy = true;
    renderInboxBulkBar();
    let closed = 0;
    let failed = 0;
    try {
      for (const conversationId of openIds) {
        try {
          await state.api.updateConversation(conversationId, { status: "closed" });
          const conversation = state.conversations.find((item) => item.conversationId === conversationId);
          if (conversation) conversation.status = "closed";
          closed += 1;
          if (conversationId === state.selectedConversationId) clearSelectedConversation({ updateUrl: false });
        } catch {
          failed += 1;
        }
      }
      state.selectedConversationIds = new Set();
      state.inboxSelectMode = false;
      renderCounts();
      renderConversationList();
      if (closed && !failed) showToast("Chats closed", closed === 1 ? "1 conversation was closed." : `${closed} conversations were closed.`);
      else if (closed) showToast("Some chats closed", `${closed} closed, ${failed} could not be updated.`, true);
      else showToast("Chats were not closed", "None of the selected conversations could be updated.", true);
    } finally {
      state.bulkActionBusy = false;
      renderInboxBulkBar();
    }
  }

  async function bulkDeleteConversations() {
    const ids = [...state.selectedConversationIds];
    if (!hasPermission("chats.delete") || !ids.length || state.bulkActionBusy) return;
    const confirmed = await requestConfirmation({
      title: ids.length === 1 ? "Delete this conversation?" : `Delete ${ids.length} conversations?`,
      message: "This permanently deletes the selected conversations, their message history, and attachment media from Helixcer.",
      note: "Contacts and provider accounts are not deleted. A future customer message may create a new conversation.",
      confirmLabel: ids.length === 1 ? "Delete conversation" : `Delete ${ids.length} conversations`,
    });
    if (!confirmed) return;
    state.bulkActionBusy = true;
    renderInboxBulkBar();
    let deleted = 0;
    let failed = 0;
    let deletedMedia = 0;
    try {
      closeAttachmentPreview();
      for (const conversationId of ids) {
        try {
          const result = await state.api.deleteConversation(conversationId);
          deletedMedia += Number(result?.deletedMedia || 0);
          state.messages.delete(conversationId);
          state.conversationRevisions.delete(conversationId);
          clearComposerDraft(conversationId);
          state.conversations = state.conversations.filter((item) => item.conversationId !== conversationId);
          if (conversationId === state.selectedConversationId) clearSelectedConversation({ updateUrl: false });
          deleted += 1;
        } catch {
          failed += 1;
        }
      }
      state.selectedConversationIds = new Set();
      state.inboxSelectMode = false;
      renderCounts();
      renderContacts();
      renderChannels();
      renderConversationList();
      if (deleted && !failed) {
        showToast(
          "Conversations deleted",
          deletedMedia > 0
            ? `${deleted} conversation${deleted === 1 ? "" : "s"} and ${deletedMedia} media file${deletedMedia === 1 ? "" : "s"} were removed.`
            : `${deleted} conversation${deleted === 1 ? "" : "s"} removed from Helixcer.`
        );
      } else if (deleted) showToast("Some conversations deleted", `${deleted} deleted, ${failed} could not be removed.`, true);
      else showToast("Conversations were not deleted", "None of the selected conversations could be removed.", true);
    } finally {
      state.bulkActionBusy = false;
      renderInboxBulkBar();
    }
  }

  async function bulkDeleteContacts() {
    const ids = [...state.selectedContactIds];
    if (!hasPermission("contacts.delete") || !ids.length || state.bulkActionBusy) return;
    const confirmed = await requestConfirmation({
      title: ids.length === 1 ? "Delete this contact?" : `Delete ${ids.length} contacts?`,
      message: "This permanently deletes the selected contacts from Helixcer, including every conversation and message stored for them.",
      note: "This does not block or delete the customers on the original messaging providers.",
      confirmLabel: ids.length === 1 ? "Delete contact" : `Delete ${ids.length} contacts`,
    });
    if (!confirmed) return;
    state.bulkActionBusy = true;
    renderContactBulkBar();
    let deleted = 0;
    let failed = 0;
    try {
      for (const contactId of ids) {
        try {
          const relatedConversations = state.conversations.filter((conversation) => conversation.contactId === contactId);
          await state.api.deleteContact(contactId);
          const conversationIds = new Set(relatedConversations.map((conversation) => conversation.conversationId));
          conversationIds.forEach((conversationId) => {
            state.messages.delete(conversationId);
            state.conversationRevisions.delete(conversationId);
          });
          state.contacts = state.contacts.filter((item) => item.contactId !== contactId);
          state.conversations = state.conversations.filter((conversation) => !conversationIds.has(conversation.conversationId));
          if (conversationIds.has(state.selectedConversationId)) clearSelectedConversation({ updateUrl: false });
          if (contactId === state.selectedContactId) closeContactEditor();
          deleted += 1;
        } catch {
          failed += 1;
        }
      }
      state.selectedContactIds = new Set();
      state.contactSelectMode = false;
      renderCounts();
      renderChannels();
      renderConversationList();
      renderContacts();
      if (deleted && !failed) showToast("Contacts deleted", deleted === 1 ? "1 contact was removed." : `${deleted} contacts were removed.`);
      else if (deleted) showToast("Some contacts deleted", `${deleted} deleted, ${failed} could not be removed.`, true);
      else showToast("Contacts were not deleted", "None of the selected contacts could be removed.", true);
    } finally {
      state.bulkActionBusy = false;
      renderContactBulkBar();
    }
  }

  async function beginContactMergeFlow() {
    if (!hasPermission("contacts.edit")) {
      showToast("Merge unavailable", "You need permission to edit contacts.", true);
      return;
    }
    if (state.bulkActionBusy) return;
    if (!state.contactSelectMode) {
      setContactSelectMode(true);
      showToast("Select contacts to merge", "Tick 2 or more contacts, then click Merge again.");
      $("contactSelectToggle")?.focus();
      return;
    }
    await bulkMergeContacts();
  }

  async function bulkMergeContacts() {
    const ids = [...state.selectedContactIds];
    if (!hasPermission("contacts.edit") || state.bulkActionBusy) return;
    if (ids.length < 2) {
      showToast("Select more contacts", "Choose at least two contacts to merge into one chat.", true);
      return;
    }
    const selected = ids
      .map((contactId) => state.contacts.find((contact) => contact.contactId === contactId))
      .filter(Boolean);
    const primary = selected[0];
    const confirmed = await requestConfirmation({
      eyebrow: "Merge contacts",
      title: `Merge ${ids.length} contacts?`,
      message: `All selected contacts become one person${primary?.displayName ? ` (“${primary.displayName}”)` : ""}. Their messages move into a single chat, and platform IDs are combined.`,
      note: "Reply routing stays on each message’s original channel. Duplicate contacts are removed after the chat is merged.",
      confirmLabel: `Merge ${ids.length} contacts`,
      danger: false,
      keepOpenOnConfirm: true,
    });
    if (!confirmed) return;
    state.bulkActionBusy = true;
    setConfirmationBusy(true, "Merging…");
    renderContactBulkBar();
    try {
      const result = await state.api.mergeContacts({
        contactIds: ids,
        primaryContactId: primary?.contactId || ids[0],
      });
      const survivorId = String(result.contactId || primary?.contactId || ids[0]);
      const mergedIds = new Set(asItems(result.mergedContactIds).map(String));
      const removedConversationIds = new Set(asItems(result.removedConversationIds).map(String));
      const survivorConversationId = String(result.conversationId || "");

      for (const conversationId of removedConversationIds) {
        const moving = state.messages.get(conversationId) || [];
        if (survivorConversationId && moving.length) {
          const existing = state.messages.get(survivorConversationId) || [];
          state.messages.set(survivorConversationId, [...existing, ...moving]
            .sort((left, right) => String(left.timestamp).localeCompare(String(right.timestamp))));
        }
        state.messages.delete(conversationId);
        state.conversationRevisions.delete(conversationId);
      }

      state.contacts = state.contacts.filter((contact) => !mergedIds.has(contact.contactId));
      if (result.item) {
        const normalized = normalizeContact(result.item);
        const index = state.contacts.findIndex((contact) => contact.contactId === survivorId);
        if (index >= 0) state.contacts[index] = { ...state.contacts[index], ...normalized };
        else state.contacts.unshift(normalized);
      }

      const keptConversations = [];
      const seenConversationIds = new Set();
      for (const conversation of state.conversations) {
        if (removedConversationIds.has(conversation.conversationId)) continue;
        let next = conversation;
        if (mergedIds.has(conversation.contactId) || conversation.contactId === survivorId) {
          next = {
            ...conversation,
            contactId: survivorId,
            conversationId: survivorConversationId || conversation.conversationId,
            subject: result.item?.displayName || conversation.subject,
          };
        }
        if (seenConversationIds.has(next.conversationId)) continue;
        seenConversationIds.add(next.conversationId);
        keptConversations.push(next);
      }
      state.conversations = keptConversations;
      if (survivorConversationId && result.conversation) {
        const index = state.conversations.findIndex((conversation) => conversation.conversationId === survivorConversationId);
        const incoming = normalizeConversation({
          ...(index >= 0 ? state.conversations[index] : {}),
          ...result.conversation,
          conversationId: survivorConversationId,
          contactId: survivorId,
        });
        if (index >= 0) state.conversations[index] = incoming;
        else state.conversations.unshift(incoming);
      }

      if (mergedIds.has(state.selectedContactId) || state.selectedContactId === survivorId) {
        closeContactEditor();
      }
      if (removedConversationIds.has(state.selectedConversationId)) {
        if (survivorConversationId) await selectConversation(survivorConversationId, { updateUrl: true });
        else clearSelectedConversation({ updateUrl: false });
      } else if (state.selectedConversationId === survivorConversationId) {
        await refreshMessages(survivorConversationId);
      }

      state.selectedContactIds = new Set();
      state.contactSelectMode = false;
      state.contactListCatalogue = null;
      renderCounts();
      renderChannels();
      renderConversationList();
      renderContacts();
      closeConfirmation();
      showToast("Contacts merged", "Chats and platform IDs are now on one contact.");
    } catch (error) {
      setConfirmationBusy(false, state.confirmationLabel || `Merge ${ids.length} contacts`);
      showToast("Could not merge contacts", error?.message || "Try again.", true);
    } finally {
      state.bulkActionBusy = false;
      renderContactBulkBar();
    }
  }

  function contactFor(conversation) {
    return state.contacts.find((contact) => contact.contactId === conversation.contactId) || null;
  }

  function contactIdentityForConversation(conversation, contact = contactFor(conversation)) {
    if (!contact || !conversation) return null;
    const identities = asItems(contact.identities);
    if (conversation.contactIdentityId) {
      const exact = identities.find((identity) => identity.identityId === conversation.contactIdentityId);
      if (exact) return exact;
    }
    const routed = identities.find((identity) => asItems(identity.bindings || identity.routes).some((binding) =>
      binding.channelId === conversation.channelId &&
      (!conversation.channelProfileId || !binding.scopedProfileId || binding.scopedProfileId === conversation.channelProfileId)));
    if (routed) return routed;
    const legacy = identities.find((identity) =>
      identity.channelId === conversation.channelId &&
      (!conversation.channelProfileId || !identity.profileId || identity.profileId === conversation.channelProfileId));
    return legacy || identities.find((identity) => identity.isPrimary) || identities[0] || null;
  }

  function channelFor(channelId) {
    return state.channels.find((channel) => channel.channelId === channelId) || { channelId, connectorType: "generic", name: "Custom channel" };
  }

  function channelStyle(channel) {
    return channelStyles[channel?.connectorType] || channelStyles.generic;
  }

  function providerLogo(connectorType, className = "provider-logo") {
    const style = channelStyles[connectorType] || channelStyles.generic;
    const path = providerLogoPaths[connectorType];
    if (!path) {
      const fallback = element("span", `${className} provider-logo-fallback`, style.short);
      fallback.setAttribute("aria-hidden", "true");
      return fallback;
    }
    const image = document.createElement("img");
    image.className = className;
    image.src = path;
    image.alt = "";
    image.setAttribute("aria-hidden", "true");
    return image;
  }

  function element(tag, className = "", text = null) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== null && text !== undefined) node.textContent = String(text);
    return node;
  }

  function tableCell(text) {
    const cell = document.createElement("td");
    cell.textContent = String(text);
    return cell;
  }

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase() || "?";
  }

  function capitalize(value) {
    const text = String(value || "");
    return text ? `${text.charAt(0).toUpperCase()}${text.slice(1)}` : "";
  }

  function safeAvatarUrl(value) {
    if (!value) return "";
    try {
      const url = new URL(value);
      return url.protocol === "https:" && url.hostname === "lh3.googleusercontent.com" ? url.toString() : "";
    } catch {
      return "";
    }
  }

  function relativeTime(value) {
    const timestamp = new Date(value).getTime();
    if (!Number.isFinite(timestamp)) return "recently";
    const seconds = Math.round((timestamp - Date.now()) / 1000);
    const absolute = Math.abs(seconds);
    const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
    if (absolute < 60) return formatter.format(seconds, "second");
    if (absolute < 3600) return formatter.format(Math.round(seconds / 60), "minute");
    if (absolute < 86400) return formatter.format(Math.round(seconds / 3600), "hour");
    if (absolute < 604800) return formatter.format(Math.round(seconds / 86400), "day");
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(timestamp));
  }

  function formatClock(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const day = String(date.getDate()).padStart(2, "0");
    const year = date.getFullYear() === new Date().getFullYear() ? "" : ` ${date.getFullYear()}`;
    const hour = String(date.getHours() % 12 || 12).padStart(2, "0");
    const minute = String(date.getMinutes()).padStart(2, "0");
    const period = date.getHours() < 12 ? "am" : "pm";
    return `${day} ${monthNames[date.getMonth()]}${year} · ${hour}:${minute} ${period}`;
  }

  function formatStatusHistoryTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const day = String(date.getDate()).padStart(2, "0");
    const hour = String(date.getHours() % 12 || 12).padStart(2, "0");
    const minute = String(date.getMinutes()).padStart(2, "0");
    const second = String(date.getSeconds()).padStart(2, "0");
    const period = date.getHours() < 12 ? "am" : "pm";
    return `${day}-${monthNames[date.getMonth()]}-${date.getFullYear()} · ${hour}:${minute}:${second} ${period}`;
  }

  function formatCalendarDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(undefined, {
      day: "numeric", month: "short", year: "numeric",
    }).format(date);
  }

  function closeMessageStatusMenu(restoreFocus = false) {
    const current = state.messageStatusMenu;
    if (!current) return;
    current.trigger?.setAttribute("aria-expanded", "false");
    current.trigger?.removeAttribute("aria-controls");
    current.menu?.remove();
    state.messageStatusMenu = null;
    if (restoreFocus && current.trigger?.isConnected) current.trigger.focus();
  }

  function renderMessageStatusMenuContent(menu, entries) {
    if (!menu) return;
    menu.replaceChildren();
    menu.append(element("div", "message-status-menu-title", "Status history"));
    const list = element("div", "message-status-menu-list");
    entries.forEach((entry) => {
      const row = element("div", "message-status-menu-row");
      const label = element("span", "message-status-menu-label", `${entry.label}:\u00a0`);
      const time = element("span", "message-status-menu-time", entry.when);
      row.append(label, time);
      list.append(row);
    });
    menu.append(list);
  }

  function positionMessageStatusMenu() {
    const current = state.messageStatusMenu;
    if (!current?.trigger?.isConnected || !current?.menu?.isConnected) {
      closeMessageStatusMenu();
      return;
    }
    const triggerRect = current.trigger.getBoundingClientRect();
    if (triggerRect.bottom < 0 || triggerRect.top > window.innerHeight ||
        triggerRect.right < 0 || triggerRect.left > window.innerWidth) {
      closeMessageStatusMenu();
      return;
    }
    const edge = 8;
    const gap = 6;
    const width = Math.max(1, Math.min(260, window.innerWidth - (edge * 2)));
    current.menu.style.width = `${width}px`;
    current.menu.style.left = `${Math.min(Math.max(edge, triggerRect.right - width), window.innerWidth - width - edge)}px`;
    current.menu.style.top = `${triggerRect.bottom + gap}px`;
    current.menu.style.visibility = "hidden";
    const menuHeight = current.menu.getBoundingClientRect().height;
    const below = window.innerHeight - triggerRect.bottom - gap - edge;
    const above = triggerRect.top - gap - edge;
    const top = below < Math.min(menuHeight, 180) && above > below
      ? Math.max(edge, triggerRect.top - Math.min(menuHeight, above) - gap)
      : Math.min(triggerRect.bottom + gap, window.innerHeight - Math.min(menuHeight, window.innerHeight - (edge * 2)) - edge);
    current.menu.style.top = `${Math.max(edge, top)}px`;
    current.menu.style.visibility = "visible";
  }

  function toggleMessageStatusHistory(messageId, trigger) {
    if (state.messageStatusMenu?.messageId === messageId) {
      closeMessageStatusMenu(true);
      return;
    }
    closeMessageStatusMenu();
    const conversationId = state.selectedConversationId;
    const message = (state.messages.get(conversationId) || [])
      .find((item) => item.messageId === messageId);
    const entries = messageStatusHistoryEntries(message);
    if (!entries.length || !trigger) return;
    const menu = element("section", "message-status-menu");
    const menuId = `message-status-menu-${String(messageId).replace(/[^a-z0-9_-]/gi, "-")}`;
    menu.id = menuId;
    menu.setAttribute("role", "dialog");
    menu.setAttribute("aria-label", "Message status history");
    renderMessageStatusMenuContent(menu, entries);
    document.body.append(menu);
    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-controls", menuId);
    state.messageStatusMenu = { trigger, menu, messageId };
    positionMessageStatusMenu();
  }

  function resizeComposer() {
    const input = $("messageInput");
    if (!input) return;
    input.style.height = "auto";
    const next = Math.min(input.scrollHeight, 150);
    // Measuring while the chat panel is still hidden yields scrollHeight 0 and
    // collapses the field. Keep the natural rows="1" height until it is visible.
    if (next > 0) input.style.height = `${next}px`;
    else input.style.height = "";
  }

  function scheduleComposerResize() {
    resizeComposer();
    requestAnimationFrame(() => {
      resizeComposer();
      requestAnimationFrame(resizeComposer);
    });
  }

  function usesMobileComposerKeyboard() {
    if (typeof navigator.userAgentData?.mobile === "boolean") return navigator.userAgentData.mobile;
    if (/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || "")) return true;
    return navigator.maxTouchPoints > 1 && window.matchMedia?.("(pointer: coarse)")?.matches === true;
  }

  function updateComposerKeyboardHint() {
    $("sendHint").textContent = usesMobileComposerKeyboard()
      ? "Use Send to send"
      : "Enter to send · Shift+Enter for a new line";
  }

  function handleComposerKeydown(event) {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || usesMobileComposerKeyboard()) return;
    event.preventDefault();
    if (!event.repeat) sendCurrentMessage();
  }

  function syncVisualViewportInsets() {
    const root = document.documentElement;
    const vv = window.visualViewport;
    const height = Math.max(1, Math.round(vv?.height || window.innerHeight || 0));
    const offsetTop = Math.max(0, Math.round(vv?.offsetTop || 0));
    const layoutHeight = Math.max(height, Math.round(window.innerHeight || height));
    root.style.setProperty("--vv-height", `${height}px`);
    root.style.setProperty("--vv-offset-top", `${offsetTop}px`);
    root.classList.toggle("vv-keyboard-open", height < layoutHeight * 0.88);
  }

  function scrollViewportFitFieldIntoView(target) {
    const field = target?.closest?.("input, textarea, select, [role='combobox']");
    const dialog = field?.closest?.("dialog.viewport-fit-modal");
    if (!dialog?.open || !field) return;
    window.requestAnimationFrame(() => {
      try {
        field.scrollIntoView({ block: "center", inline: "nearest" });
      } catch {
        field.scrollIntoView();
      }
    });
  }

  function bindEvents() {
    syncVisualViewportInsets();
    window.visualViewport?.addEventListener("resize", syncVisualViewportInsets);
    window.visualViewport?.addEventListener("scroll", syncVisualViewportInsets);
    window.addEventListener("resize", syncVisualViewportInsets);
    document.addEventListener("focusin", (event) => scrollViewportFitFieldIntoView(event.target));
    document.addEventListener("click", (event) => {
      if (state.contactRouteMenu &&
          !state.contactRouteMenu.menu.contains(event.target) &&
          !state.contactRouteMenu.trigger.contains(event.target)) closeContactRouteMenu();
      if (state.contactPlatformMenu &&
          !state.contactPlatformMenu.menu.contains(event.target) &&
          !state.contactPlatformMenu.trigger.contains(event.target)) closeContactPlatformMenu();
      if (state.messageStatusMenu &&
          !state.messageStatusMenu.menu.contains(event.target) &&
          !state.messageStatusMenu.trigger.contains(event.target)) closeMessageStatusMenu();
      if (!event.target.closest(".template-filter")) closeTemplateFilterMenus();
      if (!event.target.closest(".conversation-filter-desktop")) closeConversationFilterMenu();
      if (!event.target.closest(".conversation-menu-wrap")) closeConversationActionMenu();
      if (!event.target.closest(".composer-route-wrap")) closeComposerRouteMenu();
      if (!event.target.closest(".composer-emoji-wrap")) closeEmojiPicker();
      if (!event.target.closest(".composer-more-wrap")) closeComposerMoreMenu();
      if (!event.target.closest(".notification-bell-wrap") && !event.target.closest("[data-action='toggle-notifications']")) {
        closeNotificationPanel();
      }
      if (!event.target.closest(".user-menu-wrap")) toggleUserMenu(false);
      const routeButton = event.target.closest("[data-route]");
      if (routeButton) { setRoute(routeButton.dataset.route); return; }
      const actionButton = event.target.closest("[data-action]");
      if (actionButton) {
        if (actionButton.dataset.action === "toggle-message-status-history") {
          toggleMessageStatusHistory(actionButton.dataset.messageId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "choose-composer-route") {
          chooseComposerRoute(actionButton.dataset.routeIndex);
          return;
        }
        if (actionButton.dataset.action === "toggle-channel-nav") {
          toggleSidebarNavigation("channelNavToggle", "channelNavChildren", "channelNavGroup");
          return;
        }
        if (actionButton.dataset.action === "toggle-channel-data-nav") {
          toggleSidebarNavigation("channelDataNavToggle", "channelDataNavChildren");
          return;
        }
        if (actionButton.dataset.action === "insert-payment-variable") {
          const field = $("whatsappPaymentMessageTemplate");
          if (!field) return;
          const token = String(actionButton.dataset.variableToken || "");
          const start = field.selectionStart ?? field.value.length;
          const end = field.selectionEnd ?? field.value.length;
          field.setRangeText(token, start, end, "end");
          field.focus();
          return;
        }
        if (actionButton.dataset.action === "remove-payment-product") {
          const settings = activeWhatsAppPaymentSettings();
          settings.products = settings.products.filter((item) => item.id !== actionButton.dataset.productId);
          settings.defaultProductId = settings.products[0]?.id || "";
          state.paymentChannelSettings = settings;
          renderWhatsAppPaymentProductList();
          return;
        }
        if (actionButton.dataset.action === "toggle-template-filter") {
          toggleTemplateFilterMenu(actionButton.dataset.filterType);
          return;
        }
        if (actionButton.dataset.action === "toggle-conversation-filters") {
          toggleConversationFilterMenu();
          return;
        }
        if (actionButton.dataset.action === "clear-conversation-filters") {
          clearConversationFilters();
          renderConversationFilterControls();
          renderConversationList();
          return;
        }
        if (actionButton.dataset.action === "load-more-conversations") {
          loadMoreConversations();
          return;
        }
        if (actionButton.dataset.action === "download-import-issues") {
          downloadImportChatIssues();
          return;
        }
        if (actionButton.dataset.action === "campaign-section") {
          const section = $(actionButton.dataset.target);
          document.querySelectorAll('[data-action="campaign-section"]').forEach(button => {
            if (button === actionButton) button.setAttribute("aria-current", "step");
            else button.removeAttribute("aria-current");
          });
          section?.scrollIntoView({ behavior: "smooth", block: "start" });
          const focusTarget = actionButton.dataset.target === "campaignReviewSection" ? $("campaignSubmit") : section?.querySelector("input:not([type=hidden]), textarea, button");
          focusTarget?.focus({ preventScroll: true });
          return;
        }
        if (actionButton.dataset.action === "campaign-bulk-menu") {
          const menu = $("campaignBulkMenu");
          menu.hidden = !menu.hidden;
          $("campaignBulkToggle").setAttribute("aria-expanded", String(!menu.hidden));
          return;
        }
        if (["campaign-bulk-pause", "campaign-bulk-resume", "campaign-bulk-cancel"].includes(actionButton.dataset.action)) {
          applyCampaignBulkAction(actionButton.dataset.action.replace("campaign-bulk-", ""));
          return;
        }
        if (actionButton.dataset.action === "campaign-show-history") {
          resetCampaignCreateForm();
          showCampaignMode("history");
          loadCampaigns().catch(() => {});
          return;
        }
        if (actionButton.dataset.action === "campaign-schedule") {
          event.preventDefault();
          scheduleCampaign().catch((error) => {
            showToast("Schedule failed", error?.message || "Unable to open the schedule picker.", true);
          });
          return;
        }
        if (actionButton.dataset.action === "close-campaign-schedule") {
          const dialog = $("campaignScheduleDialog");
          if (dialog?.open) dialog.close();
          return;
        }
        if (actionButton.dataset.action === "campaign-show-create") {
          showCampaignMode("create");
          return;
        }
        if (actionButton.dataset.action === "refresh-campaigns") {
          loadCampaigns().catch(() => {});
          return;
        }
        if (actionButton.dataset.action === "view-campaign-recipient-message") {
          showCampaignRecipientMessage(actionButton.dataset.campaignId, actionButton.dataset.recipientId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "export-campaign-recipients") {
          exportCampaignRecipients(actionButton.dataset.campaignId);
          return;
        }
        if (actionButton.dataset.action === "view-campaign-full-details") {
          showCampaignFullDetails(actionButton.dataset.campaignId);
          return;
        }
        if (actionButton.dataset.action === "close-campaign-full-details") {
          $("campaignFullDetailsDialog").close();
          return;
        }
        if (actionButton.dataset.action === "toggle-campaign-detail") {
          toggleCampaignDetail(actionButton.dataset.campaignId);
          return;
        }
        if (actionButton.dataset.action === "campaign-clear-history-filters") {
          clearCampaignHistoryFilters();
          return;
        }
        if (actionButton.dataset.action === "campaign-history-prev") {
          state.campaigns.historyPage = Math.max(1, (state.campaigns.historyPage || 1) - 1);
          renderCampaignHistory();
          return;
        }
        if (actionButton.dataset.action === "campaign-history-next") {
          state.campaigns.historyPage = (state.campaigns.historyPage || 1) + 1;
          renderCampaignHistory();
          return;
        }
        if (actionButton.dataset.action === "campaign-recipient-prev") {
          state.campaigns.recipientPage = Math.max(1, (state.campaigns.recipientPage || 1) - 1);
          renderCampaignHistory();
          return;
        }
        if (actionButton.dataset.action === "campaign-recipient-next") {
          state.campaigns.recipientPage = (state.campaigns.recipientPage || 1) + 1;
          renderCampaignHistory();
          return;
        }
        if (actionButton.dataset.action === "campaign-add-selected-contacts") {
          addSelectedContactsToCampaign();
          return;
        }
        if (actionButton.dataset.action === "campaign-remove-contact") {
          const key = actionButton.dataset.audienceKey || actionButton.dataset.contactId;
          if (key) state.campaigns.audienceContactIds.delete(key);
          renderCampaignSelectedContacts();
          return;
        }
        if (actionButton.dataset.action === "campaign-clear-filters") {
          clearCampaignContactFilters();
          return;
        }
        if (actionButton.dataset.action === "campaign-clear-audience") {
          state.campaigns.audienceContactIds = new Set();
          state.campaigns.audienceSearch = "";
          const audienceSearch = $("campaignAudienceSearch");
          if (audienceSearch) audienceSearch.value = "";
          renderCampaignSelectedContacts();
          return;
        }
        if (actionButton.dataset.action === "campaign-contact-prev") {
          state.campaigns.contactPage = Math.max(1, (state.campaigns.contactPage || 1) - 1);
          renderCampaignContactPicker();
          return;
        }
        if (actionButton.dataset.action === "campaign-contact-next") {
          state.campaigns.contactPage = (state.campaigns.contactPage || 1) + 1;
          renderCampaignContactPicker();
          return;
        }
        if (actionButton.dataset.action === "campaign-load-upload-url") {
          const url = $("campaignUploadUrl")?.value?.trim() || "";
          if (!url) { showToast("URL required", "Enter a CSV URL.", true); return; }
          fetch(url).then(async (response) => {
            if (!response.ok) throw new Error(`Could not download CSV (${response.status}).`);
            await applyCampaignCsvText(await response.text(), url);
          }).catch((error) => showToast("CSV URL failed", error.message, true));
          return;
        }
        if (actionButton.dataset.action === "clear-template-filter") {
          state.whatsappTemplateFilters[actionButton.dataset.filterType]?.clear();
          renderWhatsAppTemplateLibrary();
          return;
        }
        if (actionButton.dataset.action === "clear-all-template-filters") {
          clearWhatsAppTemplateFilters();
          return;
        }
        if (actionButton.dataset.action === "remove-template-filter") {
          state.whatsappTemplateFilters[actionButton.dataset.filterType]?.delete(actionButton.dataset.filterValue);
          renderWhatsAppTemplateLibrary();
          return;
        }
        if (actionButton.dataset.action === "refresh-whatsapp-templates") {
          loadWhatsAppTemplateLibrary({ refresh: true });
          return;
        }
        if (actionButton.dataset.action === "open-create-whatsapp-template") {
          try {
            openCreateWhatsAppTemplateDialog();
            if (!state.whatsappTemplatesLoaded) loadWhatsAppTemplateLibrary().catch(() => {});
          } catch (error) {
            console.error("open-create-whatsapp-template failed", error);
            showToast("Could not open create template", error?.message || "Reload the page and try again.", true);
          }
          return;
        }
        if (actionButton.dataset.action === "open-map-whatsapp-templates") {
          openMapWhatsAppTemplatesDialog().catch((error) => {
            console.error("open-map-whatsapp-templates failed", error);
            showToast("Could not open Map Templates", error?.message || "Reload the page and try again.", true);
          });
          return;
        }
        if (actionButton.dataset.action === "close-map-whatsapp-templates") {
          closeMapWhatsAppTemplatesDialog();
          return;
        }
        if (actionButton.dataset.action === "copy-whatsapp-template-name") {
          copyWhatsAppTemplateName(actionButton.dataset.templateName);
          return;
        }
        if (actionButton.dataset.action === "edit-whatsapp-template") {
          const template = findWhatsAppTemplateFromAction(actionButton);
          if (!template) {
            showToast("Template not found", "Refresh Templates and try again.", true);
            return;
          }
          try {
            openEditWhatsAppTemplateDialog(template);
          } catch (error) {
            console.error("edit-whatsapp-template failed", error);
            showToast("Could not open edit template", error?.message || "Reload the page and try again.", true);
          }
          return;
        }
        if (actionButton.dataset.action === "delete-whatsapp-template") {
          deleteWhatsAppTemplateFromEditor();
          return;
        }
        if (actionButton.dataset.action === "close-create-whatsapp-template") {
          closeCreateWhatsAppTemplateDialog();
          return;
        }
        if (actionButton.dataset.action === "add-create-template-button") {
          addCreateTemplateButtonRow();
          return;
        }
        if (actionButton.dataset.action === "add-create-template-body-variable") {
          insertCreateTemplateBodyVariable();
          return;
        }
        if (actionButton.dataset.action === "remove-create-template-button") {
          actionButton.closest(".create-template-button-row")?.remove();
          renderCreateTemplatePreview();
          return;
        }
        if (actionButton.dataset.deleteApiKey) {
          deleteDeveloperApiKey(actionButton.dataset.deleteApiKey, actionButton);
          return;
        }
        if (actionButton.dataset.action === "verify-channel") {
          verifyChannelConnection(actionButton.dataset.channelId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "register-whatsapp-webhook") {
          registerWhatsAppWebhook(actionButton.dataset.channelId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "register-instagram-webhook") {
          registerInstagramWebhook(actionButton.dataset.channelId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "register-messenger-webhook") {
          registerMessengerWebhook(actionButton.dataset.channelId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "sync-whatsapp-coexistence-history") {
          syncWhatsAppCoexistenceHistory(actionButton.dataset.channelId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "cancel-whatsapp-coexistence-sync") {
          cancelWhatsAppCoexistenceSync(actionButton.dataset.channelId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "sync-google-reviews") {
          syncGoogleReviewsChannel(actionButton.dataset.channelId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "provider-setup-manual") {
          setProviderSetupMode("manual");
          return;
        }
        if (actionButton.dataset.action === "provider-setup-login") {
          if (actionButton.dataset.provider === "whatsapp_cloud") {
            setProviderSetupMode("facebook");
            startWhatsAppEmbeddedSignup();
          } else if (actionButton.dataset.provider === "instagram") {
            setProviderSetupMode("login");
            startInstagramLogin();
          } else if (actionButton.dataset.provider === "facebook_messenger") {
            setProviderSetupMode("facebook");
            startMessengerLogin();
          }
          return;
        }
        if (actionButton.dataset.action === "connect-google-reviews") {
          const channel = state.channels.find((item) => item.channelId === actionButton.dataset.channelId);
          const name = $("channelNameInput")?.value?.trim() || channel?.name || "Google Reviews connection";
          const channelId = actionButton.dataset.channelId || $("channelIdInput")?.value || "";
          startGoogleReviewsConnect({ name, channelId });
          return;
        }
        if (actionButton.dataset.action === "close-google-reviews-location") {
          $("googleReviewsLocationDialog")?.close();
          return;
        }
        if (actionButton.dataset.action === "edit-channel") {
          openChannelDialog(actionButton.dataset.channelId);
          return;
        }
        if (actionButton.dataset.action === "toggle-channel") {
          toggleChannel(actionButton.dataset.channelId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "toggle-channel-details") {
          const channelId = actionButton.dataset.channelId;
          if (state.expandedChannelIds.has(channelId)) state.expandedChannelIds.delete(channelId);
          else state.expandedChannelIds.add(channelId);
          renderChannels();
          document.querySelector(`[data-action="toggle-channel-details"][data-channel-id="${CSS.escape(channelId)}"]`)?.focus();
          return;
        }
        if (actionButton.dataset.action === "copy-webhook-callback") {
          copyWebhookCallback(actionButton);
          return;
        }
        if (actionButton.dataset.action === "copy-channel-id") {
          copyDeveloperApiValue(actionButton.dataset.copyValue, "Channel ID copied");
          return;
        }
        if (actionButton.dataset.action === "copy-webhook-token") {
          copyWebhookVerifyToken(actionButton);
          return;
        }
        if (actionButton.dataset.action === "remove-queued-attachment") {
          removeQueuedAttachment(actionButton.dataset.attachmentId);
          return;
        }
        if (actionButton.dataset.action === "reply-to-message") {
          startReplyToMessage(actionButton.dataset.messageId);
          return;
        }
        if (actionButton.dataset.action === "jump-to-message") {
          jumpToMessage(actionButton.dataset.messageId);
          return;
        }
        if (actionButton.dataset.action === "preview-attachment") {
          openAttachmentPreview(actionButton.dataset.messageId);
          return;
        }
        if (actionButton.dataset.action === "edit-webhook-token") {
          openWebhookTokenDialog(actionButton.dataset.channelId);
          return;
        }
        if (actionButton.dataset.action === "open-contact-identity-default") {
          openContactIdentityDefault(actionButton.dataset.contactId, actionButton.dataset.identityId);
          return;
        }
        if (actionButton.dataset.action === "open-contact-chat") {
          openContactChat(actionButton.dataset.contactId).catch((error) => {
            showToast("Conversation could not be opened", error?.message || "Try again.", true);
          });
          return;
        }
        if (actionButton.dataset.action === "choose-contact-identity-route") {
          chooseContactIdentityRoute(actionButton.dataset.contactId, actionButton.dataset.identityId, actionButton);
          return;
        }
        if (actionButton.dataset.action === "choose-contact-route") {
          const route = state.contactRouteMenu?.routes?.[Number(actionButton.dataset.routeIndex)];
          if (route) openContactRoute(route);
          return;
        }
        if (actionButton.dataset.action === "toggle-contact-platform-menu") {
          showContactPlatformMenu(actionButton);
          return;
        }
        if (actionButton.dataset.action === "choose-contact-platform-id") {
          addContactPlatformId(actionButton.dataset.platform);
          return;
        }
        const actions = {
          "toggle-composer-route-menu": toggleComposerRouteMenu,
          "toggle-user-menu": () => toggleUserMenu(),
          "toggle-notifications": () => toggleNotificationPanel(),
          "mark-all-notifications-read": () => { markAllPlatformNotificationsRead().catch(() => {}); },
          "open-platform-notification": () => {
            openPlatformNotification(actionButton.dataset.notificationId, actionButton.dataset.linkUrl).catch(() => {});
          },
          "open-profile": openProfileDialog,
          "close-profile": () => $("profileDialog").close(),
          "show-forgot-password": () => {
            setAuthPanel("forgot");
            setAuthAlert("");
            $("forgotEmail").value = $("loginEmail").value || "";
            $("forgotEmail").focus();
          },
          "show-password-login": () => {
            state.pendingResetToken = "";
            setAuthPanel("login");
            setAuthAlert("");
            $("loginEmail").focus();
          },
          "logout": logout,
          "toggle-details": toggleDetails,
          "edit-contact-from-details": editContactFromDetails,
          "toggle-conversation-menu": toggleConversationActionMenu,
          "delete-conversation": deleteSelectedConversation,
          "toggle-inbox-select": () => setInboxSelectMode(!state.inboxSelectMode),
          "bulk-close-conversations": () => { bulkCloseConversations().catch(() => {}); },
          "bulk-delete-conversations": () => { bulkDeleteConversations().catch(() => {}); },
          "toggle-contact-select": () => setContactSelectMode(!state.contactSelectMode),
          "bulk-delete-contacts": () => { bulkDeleteContacts().catch(() => {}); },
          "bulk-merge-contacts": () => { bulkMergeContacts().catch(() => {}); },
          "merge-contacts": () => { beginContactMergeFlow().catch(() => {}); },
          "open-channel": () => openChannelDialog(),
          "close-channel-dialog": () => $("channelDialog").close(),
          "delete-channel": deleteEditingChannel,
          "close-webhook-token": () => $("webhookTokenDialog").close(),
          "generate-webhook-token": () => {
            const input = $("webhookTokenInput");
            input.value = generatePrivateToken();
            input.focus();
          },
          "new-conversation": openContactDialog,
          "new-contact": openContactDialog,
          "export-contacts": () => exportContacts(actionButton),
          "close-contact-dialog": () => $("contactDialog").close(),
          "close-contact-editor": closeContactEditor,
          "delete-contact": deleteSelectedContact,
          "cancel-contact-edit": () => {
            const contact = state.contacts.find((item) => item.contactId === state.selectedContactId);
            if (contact) showContactEditor(contact);
            else closeContactEditor();
          },
          "choose-attachment": () => $("attachmentInput").click(),
          "cancel-reply": clearReplyTarget,
          "close-attachment-preview": closeAttachmentPreview,
          "open-template": openTemplateDialog,
          "close-template": closeTemplateDialog,
          "open-payment": openPaymentDialog,
          "close-payment": closePaymentDialog,
          "reload-payment-configs": () => state.paymentConversationId
            && loadConversationPaymentConfigurations(state.paymentConversationId),
          "open-note": openNoteDialog,
          "close-note": closeNoteDialog,
          "reload-templates": () => state.templateConversationId && loadConversationTemplates(state.templateConversationId, { refresh: true }),
          "toggle-emoji-picker": () => toggleEmojiPicker(),
          "toggle-composer-more": () => toggleComposerMoreMenu(),
          "insert-emoji": () => insertComposerEmoji(actionButton.dataset.emoji),
          "open-invite": openInviteDialog,
          "close-invite": () => $("inviteDialog").close(),
          "open-create-role": () => { $("createRoleForm").reset(); $("createRoleDialog").showModal(); },
          "close-create-role": () => $("createRoleDialog").close(),
          "save-role": () => { saveSelectedRole().catch(() => {}); },
          "delete-role": () => { deleteSelectedRole().catch(() => {}); },
          "invite-select-all-channels": toggleInviteSelectAllChannels,
          "automation-select-all-channels": () => toggleAutomationSelectAllChannels(actionButton.dataset.automationChannels || "greeting"),
          "copy-invite-link": copyInviteLink,
          "open-api-key": openApiKeyDialog,
          "close-api-key": closeApiKeyDialog,
          "open-create-whatsapp-template": () => {
            try {
              openCreateWhatsAppTemplateDialog();
              if (!state.whatsappTemplatesLoaded) loadWhatsAppTemplateLibrary().catch(() => {});
            } catch (error) {
              console.error("open-create-whatsapp-template failed", error);
              showToast("Could not open create template", error?.message || "Reload the page and try again.", true);
            }
          },
          "close-create-whatsapp-template": closeCreateWhatsAppTemplateDialog,
          "add-create-template-button": () => addCreateTemplateButtonRow(),
          "add-create-template-body-variable": () => insertCreateTemplateBodyVariable(),
          "remove-create-template-button": () => {
            const row = actionButton.closest(".create-template-button-row");
            row?.remove();
            renderCreateTemplatePreview();
          },
          "copy-api-base": () => copyDeveloperApiValue($("developerApiBase").textContent, "API base URL copied"),
          "copy-api-key": () => copyDeveloperApiValue($("apiKeyOutput").value, "API key copied"),
          "copy-workspace-id": () => copyDeveloperApiValue($("workspaceId").value, "Workspace ID copied"),
          "cancel-confirmation": () => {
            if (state.confirmationBusy) return;
            finishConfirmation(false);
          },
        };
        actions[actionButton.dataset.action]?.();
      }
      const generateButton = event.target.closest("[data-generate-secret]");
      if (generateButton) {
        const input = $("channelForm").elements[generateButton.dataset.generateSecret];
        if (input) {
          input.value = generatePrivateToken();
          input.dispatchEvent(new Event("input", { bubbles: true }));
          showToast("Private token generated", "It is masked in the form and will be stored securely when you save.");
        }
      }
      const copySecretButton = event.target.closest("[data-copy-secret]");
      if (copySecretButton) {
        const input = $("channelForm").elements[copySecretButton.dataset.copySecret];
        if (!input?.value) {
          showToast("Generate or enter a token first", "The token field is currently empty.", true);
        } else {
          Promise.resolve().then(() => navigator.clipboard.writeText(input.value))
            .then(() => showToast("Verify token copied", "Paste it into Meta's webhook setup before saving."))
            .catch(() => showToast("Copy was blocked", "Select the token and copy it manually.", true));
        }
      }
      if (!event.target.closest(".user-menu-wrap")) toggleUserMenu(false);
    });

    document.addEventListener("focusin", (event) => {
      const input = event.target.closest?.(".secret-field[data-saved-credential='true']");
      if (!input || input.value !== SAVED_SECRET_MASK) return;
      input.value = "";
      input.classList.remove("is-saved");
      input.placeholder = "Paste a replacement value";
    });

    document.addEventListener("focusout", (event) => {
      const input = event.target.closest?.(".secret-field[data-saved-credential='true']");
      if (!input || input.value) return;
      input.value = SAVED_SECRET_MASK;
      input.classList.add("is-saved");
      input.placeholder = input.dataset.defaultPlaceholder || "";
    });

    $("conversationList").addEventListener("click", (event) => {
      const item = event.target.closest("[data-conversation-id]");
      if (!item) return;
      if (state.inboxSelectMode) {
        toggleConversationSelection(item.dataset.conversationId);
        return;
      }
      selectConversation(item.dataset.conversationId);
    });
    $("inboxSelectAll")?.addEventListener("click", (event) => {
      event.preventDefault();
      toggleInboxSelectAll();
    });
    $("contactSelectAll")?.addEventListener("click", (event) => {
      // Keep this a controlled checkbox: ignore the native toggle and drive
      // checked state from selection so the mark does not lag or flicker.
      event.preventDefault();
      toggleContactSelectAll();
    });
    $("contactSelectAll")?.addEventListener("change", (event) => {
      event.preventDefault();
      syncContactSelectAllCheckbox();
    });
    $("conversationList").addEventListener("scroll", () => {
      // Resume auto-load after a tab-focus pause once the user scrolls again.
      if (state.conversationObserverPaused) {
        state.conversationObserverPaused = false;
        queueConversationListFill();
      }
    }, { passive: true });

    let replySwipe = null;
    const messageThread = $("messageThread");
    messageThread.addEventListener("scroll", () => {
      if (messageThreadNearBottom(messageThread)) resetNewMessagesBelow(state.selectedConversationId);
      else renderMessageJumpButton();
    }, { passive: true });
    $("messageJumpButton").addEventListener("click", () => {
      messageThread.scrollTop = messageThread.scrollHeight;
      resetNewMessagesBelow(state.selectedConversationId);
    });
    messageThread.addEventListener("pointerdown", (event) => {
      const row = event.target.closest(".message-row[data-replyable='true']");
      if (!row || event.button > 0 || event.target.closest("button,a,input,video,audio")) return;
      replySwipe = { row, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, offset: 0, horizontal: false };
      row.setPointerCapture?.(event.pointerId);
    });
    messageThread.addEventListener("pointermove", (event) => {
      if (!replySwipe || replySwipe.pointerId !== event.pointerId) return;
      const dx = event.clientX - replySwipe.startX;
      const dy = event.clientY - replySwipe.startY;
      if (!replySwipe.horizontal && Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (!replySwipe.horizontal && Math.abs(dy) > Math.abs(dx)) {
        replySwipe = null;
        return;
      }
      replySwipe.horizontal = true;
      replySwipe.offset = Math.max(0, Math.min(72, dx));
      replySwipe.row.style.setProperty("--reply-swipe", `${replySwipe.offset}px`);
      replySwipe.row.classList.toggle("is-swipe-ready", replySwipe.offset >= 52);
    });
    const finishReplySwipe = (event) => {
      if (!replySwipe || (event.pointerId !== undefined && replySwipe.pointerId !== event.pointerId)) return;
      const { row, offset } = replySwipe;
      row.style.removeProperty("--reply-swipe");
      row.classList.remove("is-swipe-ready");
      replySwipe = null;
      if (offset >= 52) startReplyToMessage(row.dataset.messageId);
    };
    messageThread.addEventListener("pointerup", finishReplySwipe);
    messageThread.addEventListener("pointercancel", finishReplySwipe);

    $("contactTableBody").addEventListener("click", (event) => {
      if (event.target.closest("[data-action]")) return;
      const row = event.target.closest("tr[data-contact-id]");
      if (!row) return;
      if (state.contactSelectMode) {
        toggleContactSelection(row.dataset.contactId);
        return;
      }
      selectContact(row.dataset.contactId);
    });
    $("contactTableBody").addEventListener("keydown", (event) => {
      if (!['Enter', ' '].includes(event.key)) return;
      if (event.target.closest("[data-action]")) return;
      const row = event.target.closest("tr[data-contact-id]");
      if (!row) return;
      event.preventDefault();
      if (state.contactSelectMode) {
        toggleContactSelection(row.dataset.contactId);
        return;
      }
      selectContact(row.dataset.contactId);
    });

    $("conversationFilters").addEventListener("click", (event) => {
      const button = event.target.closest("[data-filter]");
      if (!button) return;
      toggleConversationFilter(button.dataset.filter);
    });
    $("conversationFilterMenu").addEventListener("change", (event) => {
      const input = event.target.closest("[data-conversation-filter-option]");
      if (input) toggleConversationFilter(input.value);
    });

    let conversationSearchTimer = 0;
    $("conversationSearch").addEventListener("input", (event) => {
      const nextQuery = event.target.value;
      const queryChanged = nextQuery.trim() !== state.search.trim();
      state.search = nextQuery;
      if (state.inboxFocusConversationId) {
        clearDeepLinkedConversationList();
        renderConversationFilterControls();
      }
      // Drop stale unfiltered rows as soon as the query changes so All/Open do not
      // keep painting unrelated chats during the debounce window.
      if (queryChanged) {
        state.conversationSearchActive = Boolean(nextQuery.trim());
        state.conversationsSearching = true;
        state.conversations = [];
        applyConversationPageMeta("");
        renderConversationList();
        renderCounts();
      }
      window.clearTimeout(conversationSearchTimer);
      conversationSearchTimer = window.setTimeout(() => {
        refreshInboxCatalogue({ reset: true });
      }, 250);
    });
    let contactSearchTimer = 0;
    bindContactListFilters();
    $("contactSearch").addEventListener("input", (event) => {
      state.contactSearch = event.target.value;
      window.clearTimeout(contactSearchTimer);
      contactSearchTimer = window.setTimeout(() => {
        refreshContactsCatalogue({ reset: true });
      }, 250);
    });
    const goContactPage = (delta) => {
      if (state.contactsLoadingMore) return;
      const nextPage = state.contactPage + delta;
      if (nextPage < 1) return;
      if (delta > 0 && !contactHasNextPage()) return;
      loadContactsPage(nextPage);
    };
    $("contactPrevPage")?.addEventListener("click", () => goContactPage(-1));
    $("contactNextPage")?.addEventListener("click", () => goContactPage(1));
    $("contactPagination")?.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button || button.disabled) return;
      if (button.id === "contactPrevPage") goContactPage(-1);
      if (button.id === "contactNextPage") goContactPage(1);
    });
    $("whatsappTemplateSearch").addEventListener("input", (event) => {
      state.whatsappTemplateSearch = event.target.value;
      renderWhatsAppTemplateResults();
    });
    $("whatsappTemplatesRoute").addEventListener("input", (event) => {
      const type = event.target.dataset.templateFilterSearch;
      if (type) renderTemplateFilterOptions(type, event.target.value);
    });
    $("whatsappTemplatesRoute").addEventListener("change", (event) => {
      const type = event.target.dataset.templateFilterOption;
      if (!type || !state.whatsappTemplateFilters[type]) return;
      if (event.target.checked) state.whatsappTemplateFilters[type].add(event.target.value);
      else state.whatsappTemplateFilters[type].delete(event.target.value);
      renderWhatsAppTemplateResults();
    });
    $("refreshButton").addEventListener("click", () => state.route === "whatsapp-templates"
      ? loadWhatsAppTemplateLibrary({ refresh: true })
      : state.route === "whatsapp-payments" ? renderWhatsAppPaymentSettingsPage()
      : state.route === "import-chat" ? renderImportChatPage()
      : state.route === "workspace" ? loadWorkspaceProfile({ force: true })
      : state.route === "automation" ? loadAutomationSettings({ force: true }) : loadAll());
    $("mobileMenu").addEventListener("click", openMobileMenu);
    $("mobileScrim").addEventListener("click", closeMobileMenu);
    $("mobileBack").addEventListener("click", () => clearSelectedConversation());

    $("messageForm").addEventListener("submit", (event) => { event.preventDefault(); });
    $("sendButton").addEventListener("click", sendCurrentMessage);
    $("messageInput").addEventListener("input", resizeComposer);
    $("messageInput").addEventListener("keydown", handleComposerKeydown);
    $("attachmentInput").addEventListener("change", (event) => queueCurrentAttachments(event.target.files));
    $("pushNotificationsToggle").addEventListener("click", (event) => setBrowserNotifications(event.target.checked));
    $("workspaceProfileForm").addEventListener("submit", (event) => {
      event.preventDefault();
      saveWorkspaceProfile(event.currentTarget);
    });
    $("automationForm").addEventListener("submit", (event) => {
      event.preventDefault();
      saveAutomationSettings(event.currentTarget);
    });
    $("profileForm").addEventListener("submit", (event) => {
      event.preventDefault();
      saveProfile(event.currentTarget);
    });
    $("passwordForm").addEventListener("submit", (event) => {
      event.preventDefault();
      savePassword(event.currentTarget);
    });
    $("passwordLoginForm").addEventListener("submit", (event) => {
      event.preventDefault();
      submitPasswordLogin(event.currentTarget);
    });
    $("forgotPasswordForm").addEventListener("submit", (event) => {
      event.preventDefault();
      submitForgotPassword(event.currentTarget);
    });
    $("resetPasswordForm").addEventListener("submit", (event) => {
      event.preventDefault();
      submitResetPassword(event.currentTarget);
    });
    $("invitePasswordForm").addEventListener("submit", (event) => {
      event.preventDefault();
      submitInvitePassword(event.currentTarget);
    });
    ["profilePhoneCountryCode", "profilePhoneNumber"].forEach((id) => {
      $(id).addEventListener("input", (event) => {
        event.target.setCustomValidity("");
      });
    });
    ["resetPasswordConfirm", "invitePasswordConfirm", "profileNewPasswordConfirm"].forEach((id) => {
      $(id).addEventListener("input", (event) => {
        event.target.setCustomValidity("");
      });
    });
    $("workspaceGstin").addEventListener("input", (event) => {
      event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
      event.target.setCustomValidity("");
    });
    $("whatsappPaymentsForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      saveWhatsAppPaymentSettings();
    });
    $("whatsappPaymentChannelSelect")?.addEventListener("change", (event) => {
      loadWhatsAppPaymentSettings(event.target.value, { force: true }).catch((error) => {
        setWhatsAppPaymentStatus(`Payment setup could not be loaded: ${error.message}`, true);
      });
    });
    $("whatsappPaymentAddProduct")?.addEventListener("click", addWhatsAppPaymentProduct);
    $("whatsappPaymentReset")?.addEventListener("click", () => {
      loadWhatsAppPaymentSettings($("whatsappPaymentChannelSelect")?.value || "", { force: true }).catch((error) => {
        setWhatsAppPaymentStatus(`Payment setup could not be loaded: ${error.message}`, true);
      });
    });
    $("importChatForm").addEventListener("submit", runImportChat);
    $("campaignCreateForm")?.addEventListener("submit", submitCampaign);
    $("campaignSchedule")?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      scheduleCampaign().catch((error) => {
        showToast("Schedule failed", error?.message || "Unable to open the schedule picker.", true);
      });
    });
    $("campaignChannelTrigger")?.addEventListener("click", (event) => {
      event.preventDefault();
      document.querySelectorAll("[data-campaign-filter], [data-campaign-history-filter]").forEach((host) => {
        host.classList.remove("is-open");
        const menu = host.querySelector(".campaign-multi-filter-menu");
        const filterTrigger = host.querySelector(".campaign-multi-filter-trigger");
        if (menu) menu.hidden = true;
        if (filterTrigger) filterTrigger.setAttribute("aria-expanded", "false");
      });
      state.campaigns.channelMenuOpen = !state.campaigns.channelMenuOpen;
      renderCampaignChannelPicker();
      if (state.campaigns.channelMenuOpen) {
        queueMicrotask(() => $("campaignChannelSearch")?.focus());
      }
    });
    $("campaignChannelSearch")?.addEventListener("input", (event) => {
      state.campaigns.channelSearch = event.target.value || "";
      state.campaigns.channelMenuOpen = true;
      renderCampaignChannelPicker();
      const search = $("campaignChannelSearch");
      if (search) {
        search.focus();
        const end = search.value.length;
        search.setSelectionRange(end, end);
      }
    });
    $("campaignChannelSearch")?.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        hideCampaignRecipientMessage();
        event.preventDefault();
        closeCampaignChannelMenu();
        $("campaignChannelTrigger")?.focus();
      }
    });
    $("campaignChannelMenu")?.addEventListener("click", (event) => {
      event.stopPropagation();
    });
    document.querySelectorAll("[data-campaign-filter] .campaign-multi-filter-trigger, [data-campaign-history-filter] .campaign-multi-filter-trigger").forEach((trigger) => {
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        const host = trigger.closest("[data-campaign-filter], [data-campaign-history-filter]");
        const menu = host?.querySelector(".campaign-multi-filter-menu");
        if (!host || !menu) return;
        const willOpen = menu.hidden;
        document.querySelectorAll("[data-campaign-filter], [data-campaign-history-filter]").forEach((other) => {
          other.classList.remove("is-open");
          const otherMenu = other.querySelector(".campaign-multi-filter-menu");
          const otherTrigger = other.querySelector(".campaign-multi-filter-trigger");
          if (otherMenu) otherMenu.hidden = true;
          if (otherTrigger) otherTrigger.setAttribute("aria-expanded", "false");
        });
        state.campaigns.channelMenuOpen = false;
        const channelMenu = $("campaignChannelMenu");
        if (channelMenu) channelMenu.hidden = true;
        $("campaignChannelTrigger")?.setAttribute("aria-expanded", "false");
        if (willOpen) {
          host.classList.add("is-open");
          menu.hidden = false;
          trigger.setAttribute("aria-expanded", "true");
          menu.querySelector(".campaign-multi-filter-search")?.focus();
        }
      });
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest("#campaignChannelPicker") && state.campaigns.channelMenuOpen) {
        closeCampaignChannelMenu();
      }
      if (!event.target.closest("[data-campaign-filter], [data-campaign-history-filter]")) {
        document.querySelectorAll("[data-campaign-filter], [data-campaign-history-filter]").forEach((host) => {
          host.classList.remove("is-open");
          const menu = host.querySelector(".campaign-multi-filter-menu");
          const filterTrigger = host.querySelector(".campaign-multi-filter-trigger");
          if (menu) menu.hidden = true;
          if (filterTrigger) filterTrigger.setAttribute("aria-expanded", "false");
        });
      }
    });
    document.querySelectorAll('input[name="campaignAudience"]').forEach((input) => {
      input.addEventListener("change", () => {
        if (!input.checked) return;
        state.campaigns.audienceSource = input.value === "upload" ? "upload" : "contacts";
        renderCampaignCreateForm();
      });
    });
    document.querySelectorAll('input[name="campaignUploadMode"]').forEach((input) => {
      input.addEventListener("change", () => {
        if (!input.checked) return;
        state.campaigns.uploadMode = input.value === "url" ? "url" : "file";
        renderCampaignCreateForm();
      });
    });
    $("campaignHistoryCreatedFrom")?.addEventListener("change", (event) => {
      state.campaigns.historyFilters.createdFrom = event.target.value || "";
      state.campaigns.historyPage = 1;
      renderCampaignHistory();
    });
    $("campaignHistoryCreatedTo")?.addEventListener("change", (event) => {
      state.campaigns.historyFilters.createdTo = event.target.value || "";
      state.campaigns.historyPage = 1;
      renderCampaignHistory();
    });
    $("campaignHistoryPageSize")?.addEventListener("change", (event) => {
      const value = event.target.value === "all" ? "all" : Number(event.target.value) || 20;
      state.campaigns.historyPageSize = value;
      state.campaigns.historyPage = 1;
      renderCampaignHistory();
    });
    $("campaignHistorySearch")?.addEventListener("input", (event) => {
      state.campaigns.historySearch = event.target.value || "";
      state.campaigns.historyPage = 1;
      renderCampaignHistory();
    });
    $("campaignSelectAll")?.addEventListener("change", (event) => {
      if (!hasPermission("campaigns.manage") || state.campaigns.bulkBusy) return;
      filteredCampaignHistory().forEach(item => {
        if (event.target.checked) state.campaigns.selectedIds.add(item.campaignId);
        else state.campaigns.selectedIds.delete(item.campaignId);
      });
      renderCampaignHistory();
    });
    $("campaignHistoryPanel")?.addEventListener("change", (event) => {
      if (event.target.matches("[data-campaign-selection]")) {
        if (!hasPermission("campaigns.manage") || state.campaigns.bulkBusy) return;
        const id = event.target.dataset.campaignSelection;
        if (event.target.checked) state.campaigns.selectedIds.add(id);
        else state.campaigns.selectedIds.delete(id);
        renderCampaignBulkControls();
        return;
      }
      const select = event.target.closest("[data-campaign-recipient-page-size]");
      if (!select) return;
      const value = select.value === "all" ? "all" : Number(select.value) || 20;
      state.campaigns.recipientPageSize = value;
      state.campaigns.recipientPage = 1;
      renderCampaignHistory();
    });
    $("campaignContactSearch")?.addEventListener("input", (event) => {
      state.campaigns.contactFilter = event.target.value || "";
      state.campaigns.contactPage = 1;
      renderCampaignContactPicker();
    });
    $("campaignAudienceSearch")?.addEventListener("input", (event) => {
      state.campaigns.audienceSearch = event.target.value || "";
      renderCampaignSelectedContacts();
    });
    $("campaignContactSelectAll")?.addEventListener("change", (event) => {
      const keys = (state.campaigns.contactCandidates || []).map((item) => item.rowKey || item.contactId).filter(Boolean);
      if (event.target.checked) keys.forEach((key) => state.campaigns.selectedContactIds.add(key));
      else keys.forEach((key) => state.campaigns.selectedContactIds.delete(key));
      renderCampaignContactPicker();
    });
    $("campaignContactList")?.addEventListener("change", (event) => {
      const input = event.target.closest("[data-campaign-row-key]");
      if (!input) return;
      const key = input.dataset.campaignRowKey;
      if (!key) return;
      if (input.checked) state.campaigns.selectedContactIds.add(key);
      else state.campaigns.selectedContactIds.delete(key);
      renderCampaignContactPicker();
    });
    $("campaignUploadFile")?.addEventListener("change", async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      try {
        await applyCampaignUploadFile(file);
      } catch (error) {
        showToast("Contact upload failed", error.message, true);
      }
    });
    $("campaignFieldMapping")?.addEventListener("change", (event) => {
      const select = event.target.closest("[data-campaign-csv-column]");
      if (!select) return;
      assignCampaignCsvColumnField(select.dataset.campaignCsvColumn, select.value || "");
      renderCampaignFieldMapping();
      renderCampaignUploadPreview();
      if (isWhatsAppCampaignChannel()) renderCampaignTemplateVariables();
      else renderCampaignTextVariables();
    });
    $("campaignTemplateCombobox")?.addEventListener("mousedown", (event) => {
      if (event.target.closest(".searchable-combobox-menu")) return;
      const menu = $("campaignTemplateOptions");
      const alreadyOpen = menu && !menu.hidden;
      const onToggle = Boolean(event.target.closest(".searchable-combobox-toggle"));
      if (onToggle) {
        event.preventDefault();
        if (alreadyOpen) {
          menu.hidden = true;
          $("campaignTemplateSearch")?.setAttribute("aria-expanded", "false");
        } else {
          openCampaignTemplateMenu();
        }
        return;
      }
      // Always open when clicking the field, even if a template is already selected.
      openCampaignTemplateMenu();
    });
    $("campaignTemplateSearch")?.addEventListener("focus", () => {
      openCampaignTemplateMenu();
    });
    $("campaignTemplateSearch")?.addEventListener("click", () => {
      openCampaignTemplateMenu();
    });
    $("campaignTemplateSearch")?.addEventListener("input", () => {
      renderCampaignTemplateOptions();
      $("campaignTemplateOptions").hidden = false;
      $("campaignTemplateSearch")?.setAttribute("aria-expanded", "true");
    });
    $("campaignMessageText")?.addEventListener("input", () => {
      renderCampaignTextVariables();
      renderCampaignMessagePreview();
    });
    $("importChatCancel").addEventListener("click", cancelImportChat);
    $("importChatSource").addEventListener("change", (event) => {
      state.importChat.source = event.target.value || "interakt";
    });
    $("importChatFile").addEventListener("change", async (event) => {
      try {
        await prepareImportChatFile(event.target.files?.[0] || null);
      } catch (error) {
        event.target.value = "";
        state.importChat.conversations = [];
        state.importChat.conversationCount = 0;
        state.importChat.messageCount = 0;
        state.importChat.availableFields = [];
        state.importChat.sourceAssignments = {};
        state.importChat.fieldMapping = { name: "", phone: "", company: "", tags: "" };
        renderImportChatPage();
        showToast("File not ready", error.message, true);
      }
    });

    $("conversationStatus").addEventListener("change", async (event) => {
      const conversation = selectedConversation();
      if (!conversation) return;
      const previous = conversation.status;
      const next = event.target.value;
      if (conversationStatusLeaveTimer) {
        clearTimeout(conversationStatusLeaveTimer);
        conversationStatusLeaveTimer = 0;
      }
      conversationStatusDeferClearId = "";
      event.target.disabled = true;
      try {
        // Mark before the API call so realtime conversation.updated does not clear the chat
        // before the toast under the status dropdown can be shown.
        if (["pending", "closed"].includes(next)) conversationStatusDeferClearId = conversation.conversationId;
        const result = await state.api.updateConversation(conversation.conversationId, { status: next });
        conversation.status = next;
        if (result?.statusEvent) {
          const eventMessage = normalizeMessage(result.statusEvent);
          upsertMessage(conversation.conversationId, eventMessage);
          if (conversation.conversationId === state.selectedConversationId) {
            upsertRenderedMessage(eventMessage, conversation.conversationId);
          }
        }
        renderCounts();
        const label = next === "closed" ? "Chat closed" : next === "pending" ? "Chat marked pending" : "Chat reopened";
        const detail = next === "closed"
          ? "This conversation is now closed."
          : next === "pending"
            ? "This conversation is waiting for follow-up."
            : "This conversation is open again.";
        showConversationStatusToast(label, detail);
        if (["pending", "closed"].includes(next)) {
          // Keep the chat open briefly so the status toast under the dropdown is readable.
          conversationStatusLeaveTimer = setTimeout(() => {
            conversationStatusLeaveTimer = 0;
            conversationStatusDeferClearId = "";
            hideConversationStatusToast();
            if (state.selectedConversationId === conversation.conversationId) clearSelectedConversation();
            else renderConversationList();
          }, 3000);
        } else {
          renderConversationList();
        }
      } catch (error) {
        conversationStatusDeferClearId = "";
        event.target.value = previous;
        showConversationStatusToast("Status was not updated", error.message, true);
      } finally {
        event.target.disabled = false;
      }
    });

    $("conversationAssignee").addEventListener("change", async (event) => {
      const conversation = selectedConversation();
      if (!conversation) return;
      const previous = conversation.assignedTo;
      const assignedTo = event.target.value || "Unassigned";
      conversation.assignedTo = assignedTo;
      renderCounts();
      renderConversationList();
      try { await state.api.updateConversation(conversation.conversationId, { assignedTo: event.target.value }); }
      catch (error) {
        conversation.assignedTo = previous;
        populateAssigneeSelect(conversation);
        renderCounts();
        renderConversationList();
        showToast("Assignee was not updated", error.message, true);
      }
    });

    $("channelForm").addEventListener("submit", (event) => { event.preventDefault(); saveChannel(event.currentTarget); });
    $("webhookTokenForm").addEventListener("submit", (event) => { event.preventDefault(); saveWebhookVerifyToken(event.currentTarget); });
    $("googleReviewsLocationForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      confirmGoogleReviewsLocation(event.currentTarget);
    });
    $("channelProvider").addEventListener("change", (event) => {
      state.providerSetupMode = "";
      const channelId = $("channelIdInput")?.value || "";
      const channel = state.channels.find((item) => item.channelId === channelId) || null;
      syncChannelForm(event.target.value, Boolean(channelId), channel?.setup || {}, channel?.config || {});
    });
    $("contactForm").addEventListener("submit", (event) => { event.preventDefault(); createContact(event.currentTarget); });
    $("contactEditForm").addEventListener("submit", (event) => { event.preventDefault(); saveContactEdits(event.currentTarget); });
    $("templateSearch").addEventListener("focus", (event) => {
      const query = event.target.value === event.target.dataset.selectedLabel ? "" : event.target.value;
      renderTemplateSelectOptions(query);
    });
    $("templateSearch").addEventListener("click", (event) => {
      const query = event.target.value === event.target.dataset.selectedLabel ? "" : event.target.value;
      renderTemplateSelectOptions(query);
    });
    $("templateSearch").addEventListener("input", (event) => {
      invalidateTemplateSelection(event.target);
      renderTemplateSelectOptions(event.target.value);
    });
    $("templateSearch").addEventListener("keydown", (event) => {
      searchableComboboxInputKeydown(event, event.currentTarget, $("templateOptions"));
    });
    $("templateOptions").addEventListener("click", (event) => {
      const option = event.target.closest(".searchable-combobox-option");
      if (option) chooseTemplateOption(option.dataset.value, option.dataset.label);
    });
    $("templateOptions").addEventListener("keydown", (event) => {
      if (event.target.matches(".searchable-combobox-option")) {
        searchableComboboxOptionKeydown(event, $("templateSearch"), $("templateOptions"));
      }
    });
    $("templateVariableFields").addEventListener("change", (event) => {
      const row = event.target.closest(".template-variable-row");
      if (row) syncTemplateVariableSource(row);
    });
    $("templateVariableFields").addEventListener("focusin", (event) => {
      if (!event.target.matches(".template-source-combobox-input")) return;
      const row = event.target.closest(".template-variable-row");
      const query = event.target.value === event.target.dataset.selectedLabel ? "" : event.target.value;
      filterTemplateSourceOptions(row, query);
    });
    $("templateVariableFields").addEventListener("click", (event) => {
      const option = event.target.closest(".template-source-menu .searchable-combobox-option");
      if (option) {
        chooseTemplateSource(option.closest(".template-variable-row"), option.dataset.value, option.dataset.label);
        return;
      }
      if (event.target.matches(".template-source-combobox-input")) {
        const row = event.target.closest(".template-variable-row");
        const query = event.target.value === event.target.dataset.selectedLabel ? "" : event.target.value;
        filterTemplateSourceOptions(row, query);
      }
    });
    $("templateVariableFields").addEventListener("input", (event) => {
      const row = event.target.closest(".template-variable-row");
      if (!row) return;
      if (event.target.matches(".template-source-combobox-input")) {
        invalidateTemplateSourceSelection(row, event.target);
        filterTemplateSourceOptions(row, event.target.value);
      }
      else syncTemplateVariableSource(row);
    });
    $("templateVariableFields").addEventListener("keydown", (event) => {
      const row = event.target.closest(".template-variable-row");
      if (!row) return;
      const input = row.querySelector(".template-source-combobox-input");
      const menu = row.querySelector(".template-source-menu");
      if (event.target === input) searchableComboboxInputKeydown(event, input, menu);
      else if (event.target.matches(".searchable-combobox-option")) searchableComboboxOptionKeydown(event, input, menu);
    });
    document.addEventListener("pointerdown", (event) => {
      if (event.target.closest(".searchable-combobox")) return;
      document.querySelectorAll(".searchable-combobox-input").forEach((input) => {
        const menu = document.getElementById(input.getAttribute("aria-controls"));
        input.value = input.dataset.selectedLabel || input.value;
        setSearchableComboboxOpen(input, menu, false);
      });
      if (!event.target.closest(".tag-input")) {
        document.querySelectorAll("[data-tag-input]").forEach((root) => setTagInputMenuOpen(root, false));
      }
    });
    bindCompanyPicker($("contactEditCompany"));
    bindCompanyPicker($("contactCreateCompany"));
    bindTagInput(tagInputRoot("edit"));
    bindTagInput(tagInputRoot("create"));
    renderTagInput(tagInputRoot("edit"), []);
    renderTagInput(tagInputRoot("create"), []);
    $("templateForm").addEventListener("submit", (event) => { event.preventDefault(); sendCurrentTemplate(event.currentTarget); });
    $("paymentForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      sendCurrentPaymentRequest(event.currentTarget);
    });
    $("paymentConfigSelect")?.addEventListener("change", syncPaymentSubmitState);
    $("paymentCurrency")?.addEventListener("change", () => syncPaymentFormDerivedFields({ forceBody: true }));
    const paymentItemName = $("paymentItemName");
    const paymentProductOptions = $("paymentProductOptions");
    const paymentProductToggle = $("paymentProductToggle");
    const paymentProductClear = $("paymentProductClear");
    const paymentProductCombobox = $("paymentProductCombobox");
    const paymentOrderId = $("paymentOrderId");
    paymentOrderId?.addEventListener("focus", () => selectPaymentFieldText(paymentOrderId));
    paymentOrderId?.addEventListener("click", () => selectPaymentFieldText(paymentOrderId));
    const openPaymentProductMenu = ({ query } = {}) => {
      const nextQuery = query == null
        ? (paymentItemName.value === paymentItemName.dataset.selectedLabel ? "" : paymentItemName.value)
        : query;
      populatePaymentProductOptions(selectedComposerRoute(selectedConversation()), { query: nextQuery, open: true });
    };
    // Select text for quick edit, but do not auto-open the menu on focus/click.
    // Open only via the chevron, typing, or ArrowDown so outside taps can dismiss it cleanly.
    paymentItemName?.addEventListener("focus", () => {
      selectPaymentFieldText(paymentItemName);
      syncPaymentProductClearVisibility();
    });
    paymentItemName?.addEventListener("click", () => {
      selectPaymentFieldText(paymentItemName);
      syncPaymentProductClearVisibility();
    });
    const dismissPaymentProductMenuIfOutside = (event) => {
      if (!$("paymentDialog")?.open) return;
      if (event.target.closest("#paymentProductCombobox")) return;
      closePaymentProductMenu();
    };
    // Capture on both the dialog and document so taps on non-input form areas always dismiss.
    $("paymentDialog")?.addEventListener("pointerdown", dismissPaymentProductMenuIfOutside, true);
    document.addEventListener("pointerdown", dismissPaymentProductMenuIfOutside, true);
    $("paymentForm")?.addEventListener("focusin", (event) => {
      if (event.target.closest("#paymentProductCombobox")) return;
      closePaymentProductMenu();
    });
    paymentItemName?.addEventListener("focusout", (event) => {
      const next = event.relatedTarget;
      if (next && paymentProductCombobox?.contains(next)) return;
      queueMicrotask(() => {
        if (paymentProductCombobox?.contains(document.activeElement)) return;
        if (document.activeElement === paymentItemName) return;
        closePaymentProductMenu();
        syncPaymentProductClearVisibility();
      });
    });
    paymentItemName?.addEventListener("input", () => {
      invalidatePaymentProductSelection(paymentItemName);
      const matched = paymentProductByLabel(paymentItemName.value);
      if (matched) {
        paymentItemName.dataset.selectedLabel = matched.label;
        paymentItemName.dataset.selectedProductId = matched.id;
        applyPaymentProductFields(matched, { forceBody: true });
      }
      populatePaymentProductOptions(selectedComposerRoute(selectedConversation()), {
        query: paymentItemName.value === paymentItemName.dataset.selectedLabel ? "" : paymentItemName.value,
        open: true,
      });
      syncPaymentProductClearVisibility();
      syncPaymentFormDerivedFields();
    });
    paymentItemName?.addEventListener("keydown", (event) => {
      const menu = paymentProductOptions;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        openPaymentProductMenu();
        menu?.querySelector(".searchable-combobox-option")?.focus();
      } else if (event.key === "Escape") {
        event.preventDefault();
        closePaymentProductMenu();
      }
    });
    paymentProductClear?.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    paymentProductClear?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!paymentItemName) return;
      paymentItemName.value = "";
      invalidatePaymentProductSelection(paymentItemName);
      closePaymentProductMenu();
      syncPaymentProductClearVisibility();
      syncPaymentFormDerivedFields({ forceBody: true });
      paymentItemName.focus();
    });
    paymentProductToggle?.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const shouldOpen = Boolean(paymentProductOptions?.hidden);
      if (shouldOpen) {
        openPaymentProductMenu({ query: "" });
        paymentItemName?.focus();
        selectPaymentFieldText(paymentItemName);
      } else {
        closePaymentProductMenu();
      }
    });
    paymentProductOptions?.addEventListener("click", (event) => {
      const option = event.target.closest(".searchable-combobox-option");
      if (!option) return;
      choosePaymentProduct(option.dataset.value, option.dataset.label || option.textContent);
    });
    paymentProductOptions?.addEventListener("keydown", (event) => {
      if (event.target.matches(".searchable-combobox-option")) {
        searchableComboboxOptionKeydown(event, paymentItemName, paymentProductOptions);
      }
    });
    for (const id of ["paymentAmount", "paymentQuantity", "paymentTax", "paymentCurrency"]) {
      $(id)?.addEventListener("input", () => syncPaymentFormDerivedFields());
    }
    for (const id of ["paymentQuantity", "paymentAmount", "paymentTax"]) {
      const field = $(id);
      field?.addEventListener("focus", () => selectPaymentFieldText(field));
      field?.addEventListener("click", () => selectPaymentFieldText(field));
    }
    $("paymentBodyText")?.addEventListener("input", () => {
      const body = $("paymentBodyText");
      if (body && body.value !== state.paymentAutoBodyText) {
        // Keep custom edits; auto-prefill resumes only after clearing the field.
      }
      syncPaymentSubmitState();
    });
    $("noteForm")?.addEventListener("submit", (event) => {
      event.preventDefault();
      saveConversationNote(event.currentTarget).catch(() => {});
    });
    $("createWhatsAppTemplateForm")?.addEventListener("submit", submitCreateWhatsAppTemplate);
    $("mapWhatsAppTemplatesForm")?.addEventListener("submit", submitMapWhatsAppTemplates);
    $("mapTemplateCombobox")?.addEventListener("mousedown", (event) => {
      if (event.target.closest(".searchable-combobox-menu")) return;
      const menu = $("mapTemplateOptions");
      const alreadyOpen = menu && !menu.hidden;
      const onToggle = Boolean(event.target.closest(".searchable-combobox-toggle"));
      if (onToggle) {
        event.preventDefault();
        openMapTemplateMenu({ toggle: true });
        return;
      }
      if (!alreadyOpen) openMapTemplateMenu();
    });
    $("mapTemplateSearch")?.addEventListener("click", () => {
      openMapTemplateMenu();
    });
    $("mapTemplateSearch")?.addEventListener("input", (event) => {
      // Typing clears the "selected label" shortcut so filtering is strict.
      if (event.target.dataset.selectedLabel && event.target.value !== event.target.dataset.selectedLabel) {
        delete event.target.dataset.selectedLabel;
      }
      filterMapTemplateOptions(event.target.value);
      setSearchableComboboxOpen(event.target, $("mapTemplateOptions"), true);
    });
    $("mapTemplateSearch")?.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" && $("mapTemplateOptions")?.hidden) {
        event.preventDefault();
        openMapTemplateMenu();
        return;
      }
      searchableComboboxInputKeydown(event, event.currentTarget, $("mapTemplateOptions"));
    });
    $("mapTemplateOptions")?.addEventListener("keydown", (event) => {
      if (!event.target.classList.contains("searchable-combobox-option")) return;
      searchableComboboxOptionKeydown(event, $("mapTemplateSearch"), $("mapTemplateOptions"));
    });
    $("mapWhatsAppTemplatesDialog")?.addEventListener("click", (event) => {
      if (event.target === event.currentTarget) closeMapWhatsAppTemplatesDialog();
    });
    document.addEventListener("click", (event) => {
      const search = $("mapTemplateSearch");
      const menu = $("mapTemplateOptions");
      if (!search || !menu || menu.hidden) return;
      if (event.target.closest("#mapTemplateCombobox")) return;
      setSearchableComboboxOpen(search, menu, false);
    });
    ["createTemplateHeaderFormat", "createTemplateHeaderText", "createTemplateHeaderMedia", "createTemplateBodyText", "createTemplateFooterText", "createTemplateParameterFormat"]
      .forEach((id) => {
        const node = $(id);
        if (!node) return;
        node.addEventListener("input", () => {
          if (id === "createTemplateHeaderFormat") syncCreateTemplateHeaderFields();
          else if (id === "createTemplateHeaderText") renderCreateTemplateHeaderExamples();
          else if (id === "createTemplateBodyText") renderCreateTemplateBodyExamples();
          else if (id === "createTemplateParameterFormat") {
            syncCreateTemplateBodyHint();
            renderCreateTemplatePreview();
          } else renderCreateTemplatePreview();
        });
        node.addEventListener("change", () => {
          if (id === "createTemplateHeaderFormat") syncCreateTemplateHeaderFields();
          else if (id === "createTemplateParameterFormat") {
            syncCreateTemplateBodyHint();
            renderCreateTemplatePreview();
          } else renderCreateTemplatePreview();
        });
      });
    $("templateDialog").addEventListener("close", () => {
      revokeTemplatePreviewUrl();
      state.templateConversationId = null;
    });
    $("attachmentPreviewDialog").addEventListener("close", () => {
      cleanupAttachmentPdfPreview();
      $("attachmentPreviewDialog").querySelectorAll("video,audio").forEach((media) => media.pause());
      $("attachmentPreviewBody").replaceChildren();
    });
    $("inviteForm").addEventListener("submit", (event) => { event.preventDefault(); inviteMember(event.currentTarget); });
    $("createRoleForm").addEventListener("submit", (event) => {
      event.preventDefault();
      createRoleFromForm(event.currentTarget).catch(() => {});
    });
    $("apiKeyForm").addEventListener("submit", (event) => { event.preventDefault(); createDeveloperApiKey(event.currentTarget); });
    $("confirmationForm").addEventListener("submit", (event) => {
      event.preventDefault();
      if (state.confirmationBusy) return;
      finishConfirmation(true);
    });
    $("confirmationDialog").addEventListener("cancel", (event) => {
      event.preventDefault();
      if (state.confirmationBusy) return;
      finishConfirmation(false);
    });
    $("confirmationDialog").addEventListener("close", () => {
      if (state.confirmationBusy) {
        state.confirmationBusy = false;
        state.confirmationKeepOpen = false;
      }
      if (state.confirmationResolve) finishConfirmation(false, { close: false });
    });
    $("inviteRole").addEventListener("change", updateInviteRoleHelp);
    $("inviteChannelOptions")?.addEventListener("change", (event) => {
      if (event.target?.matches?.('input[type="checkbox"]')) updateInviteSelectAllLabel();
    });
    $("automationGreetingChannelOptions")?.addEventListener("change", (event) => {
      if (event.target?.matches?.('input[type="checkbox"]')) updateAutomationSelectAllLabel("greeting");
    });
    $("automationOooChannelOptions")?.addEventListener("change", (event) => {
      if (event.target?.matches?.('input[type="checkbox"]')) updateAutomationSelectAllLabel("ooo");
    });
    $("roleListSearch")?.addEventListener("input", renderRolesPage);
    $("rolePermissionSearch")?.addEventListener("input", applyRolePermissionSearch);
    $("rolesList")?.addEventListener("click", (event) => {
      const button = event.target.closest("[data-select-role]");
      if (!button) return;
      selectRoleDraft(button.dataset.selectRole, { force: true });
      renderRolesPage();
    });
    $("roleNameInput")?.addEventListener("input", () => {
      if (!state.roles.draft) return;
      state.roles.draft.name = $("roleNameInput").value;
      markRoleDraftDirty();
    });
    $("roleDescriptionInput")?.addEventListener("input", () => {
      if (!state.roles.draft) return;
      state.roles.draft.description = $("roleDescriptionInput").value;
      markRoleDraftDirty();
    });
    $("rolesPermissionMatrix")?.addEventListener("change", (event) => {
      updateRoleDraftFromControls(event.target);
    });
    $("teamTableBody").addEventListener("change", (event) => {
      const select = event.target.closest("[data-member-role]");
      if (select) changeMemberRole(select.dataset.memberRole, select.value, select);
    });
    $("teamTableBody").addEventListener("click", (event) => {
      const deleteButton = event.target.closest("[data-delete-member]");
      if (deleteButton) {
        deleteTeamMember(deleteButton.dataset.deleteMember);
        return;
      }
      const toggleButton = event.target.closest("[data-toggle-member]");
      if (toggleButton) toggleMember(toggleButton.dataset.toggleMember);
    });
    $("invitationList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-cancel-invitation]");
      if (button) cancelInvitation(button.dataset.cancelInvitation);
    });
    window.addEventListener("hashchange", () => applyLocationRoute().catch(() => {}));
    window.addEventListener("focus", () => prepareBrowserPush().catch(() => {}));
    window.addEventListener("resize", positionContactRouteMenu);
    window.addEventListener("resize", positionContactPlatformMenu);
    window.addEventListener("resize", positionMessageStatusMenu);
    document.addEventListener("scroll", positionContactRouteMenu, true);
    document.addEventListener("scroll", positionMessageStatusMenu, true);
    document.addEventListener("scroll", positionContactPlatformMenu, true);
    for (const eventName of ["mouseover", "focusin"]) {
      document.addEventListener(eventName, (event) => {
        const button = event.target.closest?.(".campaign-recipient-info");
        if (button) showCampaignRecipientMessage(button.dataset.campaignId, button.dataset.recipientId, button);
      });
    }
    document.addEventListener("mouseout", (event) => {
      if (!event.target.closest?.(".campaign-recipient-info, #campaignRecipientMessageTooltip")) return;
      if (!event.relatedTarget?.closest?.(".campaign-recipient-info, #campaignRecipientMessageTooltip")) hideCampaignRecipientMessage();
    });
    document.addEventListener("focusout", (event) => {
      if (event.target.closest?.(".campaign-recipient-info")) hideCampaignRecipientMessage();
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest?.(".campaign-recipient-info, #campaignRecipientMessageTooltip")) hideCampaignRecipientMessage();
    });
    document.addEventListener("scroll", (event) => {
      if (!$("campaignRecipientMessageTooltip")?.contains(event.target)) hideCampaignRecipientMessage();
    }, true);
    window.addEventListener("resize", hideCampaignRecipientMessage);
    window.addEventListener("pagehide", () => state.disconnectRealtime?.());
    window.addEventListener("beforeunload", () => state.disconnectRealtime?.());
    window.addEventListener("helixcer:unauthorized", () => showSignedOut("Your session expired. Sign in again to continue."));
    document.addEventListener("keydown", (event) => {
      if (event.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) {
        event.preventDefault();
        setRoute("inbox");
        $("conversationSearch").focus();
      }
      if (event.key === "Escape") {
        closeMessageStatusMenu(true);
        closeContactRouteMenu({ restoreFocus: true });
        closeContactPlatformMenu({ restoreFocus: true });
        closeConversationActionMenu({ restoreFocus: true });
        closeComposerRouteMenu({ restoreFocus: true });
        closeEmojiPicker({ restoreFocus: true });
        closeComposerMoreMenu({ restoreFocus: true });
        closeTemplateFilterMenus("", { restoreFocus: true });
        closeConversationFilterMenu({ restoreFocus: true });
        closeMobileMenu();
      }
    });
    let resumeLiveWorkspaceTimer = 0;
    const resumeLiveWorkspace = () => {
      if (state.authStatus !== "authenticated") return;
      // Pause auto load-more so tab focus / pageshow reconcile does not flash
      // "Loading more…" when the sentinel is still in view.
      state.conversationObserverPaused = true;
      state.api?.ensureRealtimeConnected?.({ resume: true });
      window.clearTimeout(resumeLiveWorkspaceTimer);
      resumeLiveWorkspaceTimer = window.setTimeout(() => {
        if (state.authStatus !== "authenticated") return;
        if (state.loading || state.conversationsSearching || state.contactsLoadingMore) return;
        reconcileWorkspace().catch(() => {});
      }, 200);
    };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      prepareBrowserPush().catch(() => {});
      resumeLiveWorkspace();
    });
    window.addEventListener("focus", resumeLiveWorkspace);
    window.addEventListener("pageshow", resumeLiveWorkspace);
    window.addEventListener("online", resumeLiveWorkspace);
  }

  async function init() {
    bindEvents();
    updateComposerKeyboardHint();
    await initializeSession();
  }

  init();
})();
