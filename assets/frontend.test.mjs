import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
const styles = await readFile(new URL("./styles.css", import.meta.url), "utf8");
const instagramLogo = await readFile(new URL("./provider-instagram.svg", import.meta.url), "utf8");
const whatsappLogo = await readFile(new URL("./provider-whatsapp.svg", import.meta.url), "utf8");
const apiDocs = await readFile(new URL("../api-docs.html", import.meta.url), "utf8");
const serviceWorker = await readFile(new URL("../sw.js", import.meta.url), "utf8");

test("all JavaScript DOM id references exist exactly once", () => {
  const htmlIds = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  const duplicates = htmlIds.filter((id, index) => htmlIds.indexOf(id) !== index);
  assert.deepEqual(duplicates, []);

  const referencedIds = [...app.matchAll(/\$\("([^"]+)"\)/g)].map((match) => match[1]);
  const missing = [...new Set(referencedIds)].filter((id) => !htmlIds.includes(id));
  assert.deepEqual(missing, []);
});

test("normal authentication uses a top-level link and cookie credentials", () => {
  assert.match(html, /<a[^>]+id="googleSignInLink"/);
  assert.match(html, /id="passwordLoginForm"/);
  assert.match(html, /id="forgotPasswordForm"/);
  assert.match(html, /id="resetPasswordForm"/);
  assert.match(html, /id="invitePasswordForm"/);
  assert.doesNotMatch(html, /data-action="open-password"/);
  assert.doesNotMatch(html, /id="passwordDialog"/);
  assert.match(html, /id="profileDialog"/);
  assert.match(html, /id="passwordForm"/);
  assert.match(html, /profile-password-section/);
  assert.match(app, /resetProfilePasswordSection\(\)/);
  assert.doesNotMatch(app, /openPasswordDialog|passwordDialog/);
  assert.doesNotMatch(html, /Sign in with your approved Google account/);
  assert.doesNotMatch(html, /Only workspace members can sign in/);
  assert.match(html, /name="helixcer-api-base" content="https:\/\/api\.chat\.helixcer\.com"/);
  assert.match(app, /if \(!returnTo\.pathname \|\| returnTo\.pathname === "\/"\) returnTo\.pathname = "\/inbox"/);
  assert.match(app, /searchParams\.set\("return_to", returnTo\.toString\(\)\)/);
  assert.match(app, /credentials:\s*"include"/);
  assert.match(app, /request\("\/api\/me"\)/);
  assert.match(app, /request\("\/auth\/login"/);
  assert.match(app, /request\("\/auth\/forgot-password"/);
  assert.match(app, /request\("\/api\/me\/password"/);
  assert.match(app, /meta\[name="helixcer-api-base"\]/);
  assert.match(app, /authParams\.get\("auth_error"\)/);
  assert.match(app, /authParams\.delete\("auth_error_code"\)/);
  assert.doesNotMatch(app, /STORAGE_KEY|LEGACY_API_BASES/);
});

test("refresh starts on a neutral session splash without flashing Google sign-in", () => {
  assert.match(html, /class="session-splash" id="sessionSplash" role="status"/);
  assert.match(html, /class="auth-gate" id="authGate"[^>]*hidden/);
  assert.doesNotMatch(html, /id="authChecking"/);
  assert.match(app, /showAuthChecking\(\)[\s\S]*?sessionSplash"\)\.hidden = false;[\s\S]*?authGate"\)\.hidden = true/);
  assert.match(app, /showApplication\(auth\)[\s\S]*?sessionSplash"\)\.hidden = true;[\s\S]*?authGate"\)\.hidden = true/);
  assert.match(styles, /\.session-splash \{/);
});

test("technical connection and recovery controls are not exposed in the UI", () => {
  assert.match(app, /sessionStorage\.getItem\(RECOVERY_TOKEN_KEY\)/);
  assert.doesNotMatch(html, /id="settingsDialog"|Connection settings|Worker API URL/i);
  assert.doesNotMatch(html, /Emergency recovery|recoveryTokenInput|authRecoveryToken/i);
  assert.doesNotMatch(html, /data-action="(?:open-settings|preview-demo|apply-auth-recovery|use-demo)"/i);
  assert.doesNotMatch(app, /localStorage\.getItem\([^)]*admin_token/i);
  assert.doesNotMatch(app, /url\.searchParams\.set\([^,]*token/i);
});

test("role-aware single-workspace UI includes team management and no billing surface", () => {
  assert.match(html, /data-route="team"/);
  assert.match(html, /data-route="roles"/);
  assert.match(html, /data-route="developer" data-permission="developer\.manage"/);
  assert.match(html, /id="teamTableBody"/);
  assert.match(html, /id="rolesPermissionMatrix"/);
  assert.match(app, /key: "integrations"/);
  assert.match(app, /key: "payments"/);
  assert.match(app, /key: "settings"/);
  assert.match(app, /key: "support"/);
  assert.match(app, /key: "view", label: "View workspace profile"/);
  assert.match(html, /id="inviteForm"/);
  assert.match(html, /id="inviteChannelAccess"/);
  assert.match(html, /id="inviteChannelOptions"/);
  assert.match(html, /data-action="invite-select-all-channels"/);
  assert.match(html, /id="createRoleForm"/);
  assert.match(app, /allowedChannelIds/);
  assert.match(app, /renderInviteChannelOptions/);
  assert.match(app, /selectedInviteChannelIds/);
  assert.match(app, /hasPermission\("roles\.manage"\)/);
  assert.match(app, /chatPermissionScope\("view"\)/);
  assert.match(app, /hasChatReplyAccess/);
  assert.doesNotMatch(html, /id="inviteRole"[^>]*>[\s\S]*?<option value="owner"/);
  assert.doesNotMatch(html, /data-route="billing"/i);
  assert.match(html, /data-action="open-bills"/);
  assert.match(html, /data-route-panel="bills"/);
  assert.doesNotMatch(html, /id="subscriptionDialog"/);
});

test("single workspace profile stores organisation, address, and GST details", () => {
  assert.match(html, /data-action="open-workspace"/);
  assert.doesNotMatch(html, /class="nav-button"[^>]*data-route="workspace"/);
  assert.match(html, /id="workspaceRoute" data-route-panel="workspace"/);
  assert.match(html, /Single workspace/);
  for (const field of ["workspaceId", "workspaceDisplayName", "workspaceRegisteredName", "workspaceAddressLine1", "workspaceAddressLine2", "workspaceCity", "workspaceState", "workspacePostalCode", "workspaceCountry", "workspaceGstin", "workspaceTaxDetails"]) {
    assert.match(html, new RegExp(`id="${field}"`));
  }
  assert.match(html, /id="workspaceId"[^>]*readonly[^>]*data-workspace-immutable/);
  assert.match(html, /data-action="copy-workspace-id"/);
  assert.match(app, /workspaceId: "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}"/);
  assert.match(app, /workspaceId: profile\.workspaceId/);
  assert.match(app, /field\.hasAttribute\("data-workspace-immutable"\)/);
  assert.match(app, /"copy-workspace-id": \(\) => copyDeveloperApiValue\(\$\("workspaceId"\)\.value/);
  const workspacePayload = app.slice(app.indexOf("async function saveWorkspaceProfile"), app.indexOf("function showAuthChecking"));
  assert.doesNotMatch(workspacePayload, /workspaceId\s*:/);
  assert.match(app, /getWorkspace\(\)[\s\S]*?request\("\/api\/workspace"\)/);
  assert.match(app, /updateWorkspace\(payload\)[\s\S]*?request\("\/api\/workspace", \{ method: "PATCH"/);
  assert.match(app, /loadWorkspaceProfile\(\)/);
  assert.match(app, /type === "workspace\.updated"[\s\S]*?updateWorkspaceIdentity/);
  assert.match(app, /if \(data\.workspace\)[\s\S]*?state\.workspaceProfileLoaded = true/);
  assert.match(app, /const editable = editablePermission && state\.workspaceProfileLoaded/);
  assert.match(html, /Only workspace owners and admins can edit these details/);
  assert.match(app, /const APP_ROUTES = \["inbox", "contacts", "campaigns", "channels", "whatsapp-templates", "whatsapp-payments", "import-chat", "integrations", "developer", "team", "roles", "workspace", "automation", "settings", "support", "subscription"\]/);
  assert.match(app, /function workspaceNeedsPlan\(\)/);
  assert.match(app, /user\.needsPlan === true \|\| user\.planBlocked === true/);
  assert.match(app, /workspaceNeedsPlan\(\) && route !== "subscription" && route !== "support"\) route = "subscription"/);
  assert.match(styles, /\.workspace-form-grid \{[^}]*grid-template-columns: repeat\(2/);
  assert.match(styles, /\.workspace-profile-form \.text-field\[readonly\]/);
  assert.doesNotMatch(`${html}\n${app}`, /createWorkspace|deleteWorkspace|workspaceSwitcher/i);
});

test("channel management supports multiple provider accounts without hardcoded credentials", () => {
  assert.match(html, /<h2 id="channelsTitle">Channels<\/h2>/);
  assert.match(html, /data-action="open-channel"/);
  assert.match(html, /id="channelDialog"/);
  assert.match(html, /class="modal viewport-fit-modal"[^>]*id="whatsappProfileDialog"/);
  assert.match(html, /id="whatsappProfileForm"/);
  assert.match(html, /id="whatsappProfilePictureInput"/);
  assert.match(html, /id="whatsappProfileVertical"/);
  assert.match(html, /id="whatsappProfileDescription"/);
  assert.match(html, /id="whatsappProfileAddress"/);
  assert.match(html, /id="whatsappProfileEmail"/);
  assert.match(html, /id="whatsappProfileWebsite"/);
  assert.match(html, /id="whatsappProfileLoading"/);
  assert.match(html, /id="whatsappProfileFields"/);
  assert.match(app, /edit-whatsapp-profile/);
  assert.match(app, /function openWhatsAppProfileDialog/);
  assert.match(app, /function saveWhatsAppProfile/);
  assert.match(app, /function setWhatsAppProfileLoading/);
  assert.match(app, /getWhatsAppBusinessProfile/);
  assert.match(app, /updateWhatsAppBusinessProfile/);
  assert.match(app, /uploadWhatsAppBusinessProfilePicture/);
  assert.match(app, /\/api\/channel-data\/whatsapp-business-profile/);
  assert.match(styles, /\.whatsapp-profile-picture-preview/);
  assert.match(styles, /\.whatsapp-profile-loading/);
  assert.match(styles, /\.whatsapp-profile-card\.is-loading/);
  assert.match(html, /id="channelForm"/);
  assert.match(html, /id="channelProvider"/);
  assert.match(html, /<option value="" selected>Select a provider<\/option>/);
  assert.match(html, /id="channelProviderTrigger"/);
  assert.match(html, /id="channelProviderMenu"/);
  assert.match(app, /function renderChannelProviderMenu/);
  assert.match(app, /providerLogo\(option\.value, "channel-provider-logo"\)/);
  assert.match(styles, /\.channel-provider-option\s*\{[^}]*display:\s*flex/);
  assert.match(html, /<option value="whatsapp_cloud">WhatsApp Cloud<\/option>/);
  assert.match(html, /<option value="telegram">Telegram Bot<\/option>/);
  assert.match(html, /<option value="instagram">Instagram<\/option>/);
  assert.match(html, /<option value="facebook_messenger">Facebook Messenger<\/option>/);
  assert.match(html, /data-provider-fields="whatsapp_cloud" hidden/);
  assert.match(html, /id="whatsappSetupChooser"/);
  assert.match(html, /data-action="provider-setup-manual"[^>]*data-provider="whatsapp_cloud"/);
  assert.match(html, /data-action="provider-setup-login"[^>]*data-provider="whatsapp_cloud"[^>]*disabled/);
  assert.match(html, /class="facebook-login-button provider-setup-option"/);
  assert.match(html, /facebook-login-button-spinner/);
  assert.match(html, /id="whatsappSetupFacebook"[\s\S]*?Login with Facebook/);
  assert.doesNotMatch(html, /facebook-login-button--image|bt_fb\.png/);
  assert.match(html, /id="whatsappEmbeddedSignupHelp"/);
  assert.match(app, /function setWhatsAppFacebookLoginBusy/);
  assert.match(app, /reconnect \? "Re-connect" : "Login with Facebook"/);
  assert.match(app, /Connecting…/);
  assert.match(styles, /\.facebook-login-button\.is-busy \.facebook-login-button-spinner/);
  assert.match(styles, /\.provider-setup-option\s*\{[^}]*height:\s*36px/);
  assert.match(styles, /\.facebook-login-button\s*\{[^}]*height:\s*36px/);
  assert.match(styles, /\.facebook-login-button\s*\{[^}]*min-height:\s*36px/);
  assert.match(styles, /\.facebook-login-button\s*\{[^}]*font-size:\s*12px/);
  assert.match(styles, /\.facebook-login-button\s*\{[^}]*background:\s*#1877f2/);
  assert.match(styles, /\.facebook-login-button\s*\{[^}]*color:\s*#fff/);
  assert.match(html, /id="whatsappManualFields" hidden/);
  assert.match(html, /id="instagramSetupChooser"/);
  assert.match(html, /data-action="provider-setup-manual"[^>]*data-provider="instagram"/);
  assert.match(html, /data-action="provider-setup-login"[^>]*data-provider="instagram"[^>]*disabled/);
  assert.match(html, /Login with Instagram/);
  assert.match(html, /class="instagram-login-button provider-setup-option"[^>]*id="instagramSetupLogin"/);
  assert.match(styles, /\.instagram-login-button\s*\{[^}]*linear-gradient\(45deg,\s*#f58529/);
  assert.match(styles, /\.instagram-login-button\s*\{[^}]*color:\s*#fff/);
  assert.match(html, /id="instagramSetupLogin"[^>]*>Login with Instagram<\/button>/);
  assert.match(html, /id="instagramLoginHelp" hidden/);
  assert.match(html, /id="instagramManualFields" hidden/);
  assert.match(app, /startInstagramLogin|\/api\/channels\/oauth\/instagram\/start/);
  assert.match(app, /consumeInstagramOAuthReturn/);
  assert.match(app, /instagramLoginConnectUrl/);
  assert.match(html, /id="messengerSetupChooser"/);
  assert.match(html, /data-action="provider-setup-manual"[^>]*data-provider="facebook_messenger"/);
  assert.match(html, /data-action="provider-setup-login"[^>]*data-provider="facebook_messenger"[^>]*disabled/);
  assert.match(html, /id="messengerLoginHelp" hidden/);
  assert.match(html, /id="messengerLoginDetails" hidden/);
  assert.match(html, /id="messengerManualFields" hidden/);
  assert.match(app, /messengerLoginConnectUrl/);
  assert.match(app, /startMessengerLogin/);
  assert.match(app, /consumeMessengerOAuthReturn/);
  assert.match(app, /showMessengerOauthReconnect/);
  assert.match(app, /authMode === "facebook_login"/);
  assert.match(app, /fillMessengerLoginDetails/);
  assert.match(app, /completeWhatsAppEmbeddedSignup|\/api\/channels\/oauth\/whatsapp-embedded\/complete/);
  assert.match(app, /WA_EMBEDDED_SIGNUP/);
  assert.match(app, /startWhatsAppEmbeddedSignup/);
  assert.match(app, /register-whatsapp-webhook/);
  assert.match(app, /registerWhatsAppWebhook|\/register-webhook/);
  assert.match(app, /embedded_signup/);
  assert.match(html, /Instagram User access token/);
  assert.match(html, /Facebook Page ID/);
  assert.match(html, /Page access token/);
  assert.match(html, /id="contactCreatePlatformIds"/);
  assert.doesNotMatch(html, /data-action="add-contact-create-identity"/);
  assert.match(app, /request\("\/api\/channels", \{ method: "POST"/);
  assert.match(app, /request\(`\/api\/channels\/\$\{encodeURIComponent\(channelId\)\}`, \{ method: "PATCH"/);
  assert.match(app, /\/api\/channels\/\$\{encodeURIComponent\(channelId\)\}\/verify/);
  assert.match(app, /whatsapp_cloud:\s*\{/);
  assert.match(app, /telegram:\s*\{/);
  assert.match(app, /instagram:\s*\{/);
  assert.match(app, /facebook_messenger:\s*\{/);
  assert.match(app, /apiVersion:\s*"v26\.0"/);
  assert.match(app, /authMode:\s*"instagram_login"/);
  assert.match(app, /data\.action = "verify-channel"|dataset\.action = "verify-channel"/);
  assert.match(app, /copy-webhook-callback/);
  assert.match(app, /\/webhooks\/instagram-app\/\$\{encodeURIComponent\(channel\.config\.appId\)\}/);
  assert.match(app, /\/webhooks\/facebook-messenger-app\/\$\{encodeURIComponent\(channel\.config\.appId\)\}/);
  assert.match(app, /register-instagram-webhook/);
  assert.match(app, /register-messenger-webhook/);
  assert.match(app, /registerMessengerWebhook/);
  assert.match(app, /Waiting for Messenger messages/);
  assert.match(app, /Page webhook subscription/);
  assert.match(app, /function appendChannelProviderDetails/);
  assert.match(app, /function isLoginConnectedChannel/);
  assert.match(app, /channel-provider-details/);
  assert.match(app, /WhatsApp Business Account ID/);
  assert.match(app, /Instagram account ID/);
  assert.match(app, /Facebook Page ID/);
  assert.match(app, /Location ID/);
  assert.match(html, /id="instagramLoginDetails" hidden/);
  assert.match(html, /id="googleReviewsDetails" hidden/);
  assert.match(app, /fillInstagramLoginDetails/);
  assert.match(app, /fillGoogleReviewsDetails/);
  assert.match(app, /Login with Instagram/);
  assert.match(app, /isInstagramLogin/);
  assert.match(app, /Helixcer routes messages by account ID/);
  assert.match(app, /Helixcer routes messages by Page ID/);
  assert.match(app, /function identityChannels\(platform, bindings = \[\]\)/);
  assert.match(app, /connectorPlatform\(channel\.connectorType\) === platform/);
  assert.match(app, /function setProviderSetupMode/);
  assert.match(app, /PROVIDER_SETUP_CHOOSERS/);
  assert.match(app, /providerSetupMode/);
  assert.match(app, /normalized === "manual" \|\| normalized === "facebook"/);
  assert.match(app, /setProviderSetupMode\("facebook"\);\s*startWhatsAppEmbeddedSignup\(\)/);
  assert.match(app, /fields\.hidden = !\(selectedProvider === providerKey && manualReady\)/);
  // WhatsApp-style chooser: Manual Setup hidden while editing; OAuth CTA shows Re-connect.
  assert.match(app, /PROVIDER_SETUP_CHOOSERS\.has\(button\.dataset\.provider\)\) button\.hidden = Boolean\(editing\)/);
  assert.match(app, /showMessengerLogin = selectedProvider === "facebook_messenger"/);
  assert.match(app, /showMessengerOauthReconnect/);
  assert.match(app, /showInstagramOauthReconnect/);
  assert.match(app, /instagramLoginButton\.textContent = showInstagramOauthReconnect \? "Re-connect" : "Login with Instagram"/);
  assert.match(app, /googleConnect\.textContent = googleConnected \? "Reconnect" : "Connect with Google"/);
  assert.match(html, /Use Reconnect only when you need to re-authorize/);
  assert.doesNotMatch(app, /\$\("channelProvider"\)\.value = channel\?\.connectorType \|\| "whatsapp_cloud"/);
  assert.doesNotMatch(app, /\$\{providerProfiles\[provider\]\?\.label \|\| "Channel"\} connection/);
  assert.doesNotMatch(app, /channelId:\s*"wa-main"/);
  assert.doesNotMatch(`${html}\n${app}`, /WA_MAIN_(?:ACCESS_TOKEN|APP_SECRET|VERIFY_TOKEN|PHONE_NUMBER_ID)/);
  assert.match(styles, /\.provider-setup-chooser/);
  assert.match(styles, /\.provider-setup-option\.is-active:not\(\.facebook-login-button\):not\(\.instagram-login-button\)/);
  assert.match(styles, /\.facebook-login-button\s*\{/);
  assert.match(styles, /\.instagram-login-button\s*\{/);
  assert.match(styles, /background:\s*#1877f2/);
});

test("Channel navigation is collapsed by default and nests the WhatsApp template library", () => {
  const channelNav = html.match(/<div class="nav-group" id="channelNavGroup"[\s\S]*?<button class="nav-button" type="button" data-route="integrations"/)?.[0] || "";
  assert.match(channelNav, /data-route="channels" data-permission="channels\.manage"/);
  assert.match(channelNav, /data-route="whatsapp-templates" data-permission="channels\.templates"/);
  assert.match(channelNav, /data-route="whatsapp-payments" data-permission="channels\.payments"/);
  assert.match(channelNav, /data-route="import-chat" data-permission="channels\.import"/);
  assert.match(channelNav, />Channel<\/span>/);
  assert.match(channelNav, /id="channelNavToggle"[^>]*aria-expanded="false"/);
  assert.match(channelNav, /id="channelNavChildren" hidden/);
  assert.match(channelNav, /data-route="channels"[\s\S]*?>Channels<\/span>/);
  assert.match(channelNav, />Channel Tools<\/span>/);
  assert.match(channelNav, /id="channelDataNavToggle"[^>]*aria-expanded="false"/);
  assert.match(channelNav, /id="channelDataNavChildren" hidden/);
  assert.match(channelNav, /data-route="whatsapp-templates"[\s\S]*?>WhatsApp Templates<\/span>/);
  assert.match(channelNav, /data-route="whatsapp-payments"[\s\S]*?>WhatsApp Payment<\/span>/);
  assert.match(html, /id="whatsappTemplatesRoute" data-route-panel="whatsapp-templates"/);
  assert.match(html, /id="whatsappPaymentsRoute" data-route-panel="whatsapp-payments"/);
  assert.match(html, /id="whatsappPaymentCurrencySelect"/);
  assert.match(html, /id="whatsappPaymentChannelGrid"/);
  assert.match(html, /id="whatsappPaymentEditor"[^>]*hidden/);
  assert.match(app, /function openWhatsAppPaymentChannel/);
  assert.match(app, /function renderWhatsAppPaymentChannelCards/);
  assert.match(app, /"whatsapp-templates": "WhatsApp Templates"/);
  assert.match(app, /if \(!hasPermission\("channels\.manage"\) && route === "channels"\)/);
  assert.match(app, /if \(!hasPermission\("channels\.templates"\) && route === "whatsapp-templates"\)/);
  assert.match(app, /if \(!hasPermission\("channels\.payments"\) && route === "whatsapp-payments"\)/);
  assert.match(app, /if \(!hasPermission\("channels\.import"\) && route === "import-chat"\)/);
  assert.match(app, /if \(!hasPermission\("integrations\.manage"\) && \(route === "integrations" \|\| integrationSlugFromRoute\(route\)\)\)/);
  assert.match(app, /if \(!hasPermission\("developer\.manage"\) && route === "developer"\)/);
  assert.match(app, /if \(!hasPermission\("team\.manage"\) && route === "team"\)/);
  assert.match(app, /if \(!hasPermission\("roles\.manage"\) && route === "roles"\)/);
  assert.match(app, /if \(state\.currentUser\) \{[\s\S]*?if \(!hasPermission\("roles\.manage"\) && route === "roles"\)/);
  assert.match(app, /if \(channelSectionActive\)[\s\S]*?channelNavToggle"\)\.setAttribute\("aria-expanded", "true"\)/);
  assert.match(app, /if \(route === "whatsapp-templates" \|\| route === "whatsapp-payments" \|\| route === "import-chat"\)[\s\S]*?channelDataNavToggle"\)\.setAttribute\("aria-expanded", "true"\)/);
  assert.match(styles, /\.nav-submenu/);
});

test("Website Widget integration builds a copyable WhatsApp snippet", async () => {
  const widget = await readFile(new URL("./whatsapp-widget.js", import.meta.url), "utf8");
  assert.match(html, /data-route="integration\/website-widget"/);
  assert.match(html, /id="integrationWebsiteWidgetRoute" data-route-panel="integration\/website-widget"/);
  assert.match(html, /id="websiteWidgetChannel"/);
  assert.match(html, /id="websiteWidgetPosition"/);
  assert.match(html, /id="websiteWidgetCode"/);
  assert.match(html, /id="websiteWidgetCopy"/);
  assert.match(html, /id="websiteWidgetIcon"/);
  assert.match(html, /id="websiteWidgetColor"/);
  assert.match(html, /<option value="purple">Purple<\/option>/);
  assert.match(html, /id="websiteWidgetFont"/);
  assert.match(html, /id="websiteWidgetSize"/);
  assert.match(html, /id="websiteWidgetMessage"/);
  assert.match(html, /id="websiteWidgetIconSize"/);
  assert.match(html, /id="websiteWidgetPositionMobile"/);
  assert.match(html, /id="websiteWidgetIconSizeMobile"/);
  assert.match(html, /id="websiteWidgetMessageMobile"/);
  assert.match(html, /class="website-widget-note"/);
  assert.match(html, /Paste this code before <code>&lt;\/body&gt;<\/code> on your website/);
  assert.doesNotMatch(html, /on the client website/);
  assert.match(html, /<option value="right">Bottom right<\/option>/);
  assert.match(html, /<option value="left">Bottom left<\/option>/);
  assert.match(html, /<option value="headset">Headset<\/option>/);
  assert.match(html, /<option value="georgia">Georgia<\/option>/);
  assert.match(html, /<option value="large">Large<\/option>/);
  assert.match(app, /"website-widget":\s*\{\s*label:\s*"Website Widget"/);
  assert.match(app, /integrationSlug === "website-widget"/);
  assert.match(styles, /\.website-widget-layout/);
  assert.match(styles, /\.website-widget-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1\.15fr\)\s+minmax\(300px,\s*0\.85fr\)/);
  assert.match(styles, /\.website-widget-note\s*\{[^}]*font-size:\s*16px/);
  assert.match(html, /id="websiteWidgetTitle"/);
  assert.match(html, /id="websiteWidgetLabel"/);
  assert.match(html, /id="websiteWidgetPrefill"/);
  assert.doesNotMatch(html, /same on desktop and mobile/);
  assert.doesNotMatch(html, /Set the button separately for desktop and mobile/);
  assert.match(styles, /\.website-widget-preview\s*\{[^}]*height:\s*420px/);
  assert.match(widget, /max-width: 640px/);
  assert.match(widget, /data-\$\{prefix\}/);
  assert.match(widget, /https:\/\/wa\.me\/\$\{phone\}/);
  assert.match(widget, /encodeURIComponent\(prefill\)/);
  assert.match(widget, /data-prefill/);
  assert.match(widget, /"position"/);
  assert.match(widget, /attachShadow/);
  assert.match(widget, /data-force-screen/);
  assert.match(widget, /forcedScreen === "mobile"/);
  assert.match(widget, /forcedScreen === "desktop"/);
  assert.match(app, /data-force-screen="\$\{previewScreen\}"/);
  assert.match(app, /websiteWidgetPreviewMode/);
  assert.match(app, /syncWebsiteWidgetCode\(\)/);
  assert.doesNotMatch(widget, /text-transform:\s*uppercase/);
  const start = app.indexOf("const WEBSITE_WIDGET_SCRIPT");
  const end = app.indexOf("function websiteWidgetPhone(", start);
  const { websiteWidgetSnippet, websiteWidgetPhoneDigits } = Function(`${app.slice(start, end)}\nreturn { websiteWidgetSnippet, websiteWidgetPhoneDigits };`)();
  assert.equal(websiteWidgetPhoneDigits("+91 62820 10794"), "916282010794");
  const right = websiteWidgetSnippet({ phone: "+91 62820 10794", position: "right" });
  assert.match(right, /data-phone="916282010794"/);
  assert.match(right, /data-position="right"/);
  assert.match(right, /https:\/\/app\.chat\.helixcer\.com\/assets\/whatsapp-widget\.js/);
  assert.match(right, /Paste before <\/body>/);
  assert.doesNotMatch(right, /data-force-screen=/);
  assert.match(websiteWidgetSnippet({ phone: "9199", position: "left" }), /data-position="left"/);
  const styled = websiteWidgetSnippet({
    phone: "916282010794",
    desktop: { position: "left", icon: "headset", font: "georgia", size: "large", iconSize: "large", color: "blue", message: 'Hello "team" & friends' },
    mobile: { position: "right", icon: "phone", font: "arial", size: "small", iconSize: "small", color: "purple", message: "Chat on mobile" },
  });
  assert.match(styled, /data-icon="headset"/);
  assert.match(styled, /data-color="blue"/);
  assert.match(styled, /data-font="georgia"/);
  assert.match(styled, /data-size="large"/);
  assert.match(styled, /data-icon-size="large"/);
  assert.match(styled, /data-message="Hello &quot;team&quot; &amp; friends"/);
  assert.match(styled, /data-mobile-position="right"/);
  assert.match(styled, /data-mobile-icon="phone"/);
  assert.match(styled, /data-mobile-icon-size="small"/);
  assert.match(styled, /data-mobile-color="purple"/);
  const prefilled = websiteWidgetSnippet({ phone: "916282010794", prefill: 'Hello "there" & team' });
  assert.match(prefilled, /data-prefill="Hello &quot;there&quot; &amp; team"/);
  assert.doesNotMatch(prefilled, /data-mobile-prefill/);
  assert.doesNotMatch(websiteWidgetSnippet({ phone: "9199", prefill: "   " }), /data-prefill=/);
  assert.match(websiteWidgetSnippet({ phone: "9199", icon: "nope", font: "comic", size: "huge", color: "pink" }), /data-icon="whatsapp"/);
  assert.match(websiteWidgetSnippet({ phone: "9199", icon: "nope", font: "comic", size: "huge", color: "pink" }), /data-color="green"/);
  assert.match(websiteWidgetSnippet({ phone: "9199", icon: "nope", font: "comic", size: "huge", color: "pink" }), /data-icon-size="medium"/);
  assert.match(widget, /whatsapp-widget\.png/);
  assert.match(widget, /data-icon/);
  assert.match(widget, /"font"/);
  assert.match(widget, /"icon-size"/);
});

test("Integration opens a grid page; TallyPrime card shows logo, detail, and connector download", () => {
  assert.match(html, /data-route="integrations"[^>]*data-permission="integrations\.manage"/);
  assert.doesNotMatch(html, /id="integrationNavGroup"/);
  assert.doesNotMatch(html, /toggle-integration-nav/);
  assert.match(html, /id="integrationsRoute" data-route-panel="integrations"/);
  assert.match(html, /class="integrations-grid"/);
  assert.match(html, /class="integration-card"[^>]*data-route="integration\/tallyprime"/);
  assert.match(html, /integration-tallyprime\.png/);
  assert.doesNotMatch(html, /integration-tallyprime\.svg/);
  assert.match(html, /id="integrationTallyPrimeRoute" data-route-panel="integration\/tallyprime"/);
  assert.match(html, /class="integration-back"[^>]*data-route="integrations"/);
  assert.match(html, /Download Helixcer TallyPrime connector/);
  assert.match(html, /api\.chat\.helixcer\.com\/downloads\/integrations\/tallyprime\/Helixcer-TallyPrime-Connector\.zip/);
  assert.doesNotMatch(html, /r2\.dev\/integrations\/tallyprime/);
  assert.match(html, /sale vouchers, receipt confirmations, outstanding reminders/);
  assert.match(app, /integrations: "Integration"/);
  assert.match(app, /tallyprime:\s*\{\s*label:\s*"TallyPrime"/);
  assert.match(app, /integrationRoute\(slug\)/);
  assert.match(app, /route === "integrations" \|\| Boolean\(integrationSlugFromRoute\(route\)\)/);
  assert.match(app, /#integration\/\$\{slug\}|integration\/\$\{slug\}/);
  assert.doesNotMatch(app, /integrationNavToggle/);
  assert.match(styles, /\.integrations-grid/);
  assert.match(styles, /\.integration-card/);
  assert.match(styles, /\.integration-surface/);
  assert.match(styles, /\.integration-logo/);
  assert.match(styles, /\.integration-card-logo\s*\{[^}]*background:\s*#fff/);
  assert.doesNotMatch(styles, /\.integration-card-logo\s*\{[^}]*background:\s*#000/);
  assert.match(whatsappLogo, /fill="#FFFFFF"/);
  assert.match(whatsappLogo, /fill="#25D366"/);
});

test("WhatsApp template library aggregates, previews, searches, and multi-filters every account", () => {
  assert.match(app, /request\("\/api\/channel-data\/whatsapp-templates"\)/);
  assert.match(app, /async function loadWhatsAppTemplateLibrary/);
  assert.match(app, /state\.whatsappTemplateErrors = asItems\(data\?\.errors\)/);
  assert.match(app, /state\.whatsappTemplateTruncatedChannels = asItems\(data\?\.truncatedChannels\)/);
  assert.match(app, /state\.whatsappTemplateFilterOptions = data\?\.filterOptions/);
  assert.match(html, /id="whatsappTemplateSearch"[^>]*type="search"/);
  for (const type of ["channel", "category", "status", "language"]) {
    assert.match(html, new RegExp(`data-template-filter="${type}"`));
    assert.match(html, new RegExp(`data-template-filter-search="${type}"`));
    assert.match(html, new RegExp(`data-template-filter-options="${type}"`));
  }
  assert.match(app, /input\.type = "checkbox"/);
  assert.match(app, /state\.whatsappTemplateFilters\[type\]\.add\(event\.target\.value\)/);
  assert.match(app, /templateLibrarySearchText\(template\)\.includes\(search\)/);
  assert.match(app, /function renderWhatsAppTemplatePreview/);
  assert.match(app, /function appendTemplatePreviewButton/);
  assert.match(app, /template-preview-button-url/);
  assert.match(styles, /\.template-preview-button-url\s*\{[^}]*font-size:\s*8px/);
  assert.match(app, /templateLibraryComponent\(template, "HEADER"\)/);
  assert.match(app, /Array\.isArray\(template\?\.variables\) && template\.variables\.length/);
  assert.match(app, /templateLibraryComponent\(template, "BODY"\)/);
  assert.match(app, /templateLibraryComponent\(template, "FOOTER"\)/);
  assert.match(app, /templateLibraryButtons\(template\)/);
  assert.match(app, /Templates from the remaining channels are shown/);
  assert.match(app, /providerDisplayName && providerDisplayName\.toLocaleLowerCase\(\) !== label\.toLocaleLowerCase\(\)/);
  assert.match(app, /closeTemplateFilterMenus\("", \{ restoreFocus: true \}\)/);
  assert.match(styles, /\.template-library-grid\s*\{/);
  assert.match(styles, /\.whatsapp-template-preview\s*\{/);
  assert.match(styles, /\.template-filter-menu\s*\{/);
  assert.match(styles, /\.template-filter:nth-child\(even\) \.template-filter-menu/);
});

test("create WhatsApp template text is Arial and can insert WhatsApp bold, italic, and variables", () => {
  assert.match(html, /data-action="format-create-template-body"[^>]*data-format="bold"/);
  assert.match(html, /data-action="format-create-template-body"[^>]*data-format="italic"/);
  assert.match(html, /data-action="add-create-template-header-variable"/);
  assert.match(app, /function applyCreateTemplateBodyFormat/);
  assert.match(app, /function appendWhatsAppFormattedText/);
  assert.equal((app.match(/function appendWhatsAppFormattedText\s*\(/g) || []).length, 1);
  assert.match(app, /const tag = isCode \? "code" : match\[2\] !== undefined \? "strong" : match\[3\] !== undefined \? "em" : "s"/);
  assert.match(app, /templatePreviewBody\(draft\.preview\.bodyText \|\| "Body text will appear here\."\)/);
  assert.match(styles, /\.template-preview-body strong\s*\{[^}]*font-weight:\s*700/);
  assert.match(styles, /\.template-preview-body em\s*\{[^}]*font-style:\s*italic/);
  assert.match(app, /const marker = format === "italic" \? "_" : "\*"/);
  assert.match(app, /function insertCreateTemplateHeaderVariable/);
  assert.match(app, /A text header may include at most one variable/);
  assert.match(app, /function insertCreateTemplateUrlVariable/);
  assert.match(app, /add-create-template-url-variable/);
  assert.match(styles, /#createTemplateBodyText,\s*\n#createTemplateHeaderText,\s*\n#createTemplateFooterText[\s\S]*font-family:\s*Arial,\s*sans-serif;\s*\n\s*font-style:\s*normal;\s*\n\s*font-weight:\s*400/);
});

test("create WhatsApp template name keeps lowercase letters, numbers, and underscores", () => {
  assert.match(html, /id="createTemplateName"[^>]*pattern="\[a-z0-9_\]\+"/);
  assert.match(html, /Spaces become underscores/);
  assert.match(app, /function sanitizeCreateTemplateName/);
  assert.match(app, /\.replace\(\/\\s\+\/g, "_"\)/);
  assert.match(app, /\.replace\(\/\[\^a-z0-9_\]\/g, ""\)/);
  assert.match(app, /normalizeCreateTemplateNameField\(event\.target\)/);
  assert.match(app, /name: sanitizeCreateTemplateName\(\$\("createTemplateName"\)\.value\)/);
});

test("create WhatsApp template dialog defaults language to English en", () => {
  assert.match(app, /\["en", "English"\], \["en_US", "English \(US\)"\]/);
  assert.match(app, /languageSelect\.value = "en";/);
  assert.match(html, /id="createTemplateLanguage"/);
});

test("channel secrets are masked, optional on edit, and never prefilled", () => {
  assert.match(html, /name="whatsappAccessToken" type="password"/);
  assert.match(html, /name="whatsappAppSecret" type="password"/);
  assert.match(html, /name="telegramBotToken" type="password"/);
  assert.match(html, /name="telegramWebhookSecret" type="password"/);
  assert.match(html, /name="instagramAccessToken" type="password"/);
  assert.match(html, /name="instagramAppSecret" type="password"/);
  assert.match(html, /name="messengerAccessToken" type="password"/);
  assert.match(html, /name="messengerAppSecret" type="password"/);
  assert.match(html, /data-generate-secret="telegramWebhookSecret"/);
  assert.doesNotMatch(html, /name="(?:whatsapp|instagram)VerifyToken"/);
  assert.match(html, /id="webhookTokenDialog"/);
  assert.match(html, /id="webhookTokenInput" name="verifyToken" type="password"/);
  assert.match(app, /setup\.credentialFields/);
  assert.match(app, /input\.required = fieldActive && !saved && input\.dataset\.defaultRequired === "true"/);
  assert.match(app, /input\.dataset\.defaultPlaceholder/);
  assert.match(app, /const SAVED_SECRET_MASK/);
  assert.match(app, /input\.value = SAVED_SECRET_MASK/);
  assert.match(app, /value === SAVED_SECRET_MASK \? "" : value/);
  assert.match(app, /focusin/);
  assert.match(app, /focusout/);
  assert.match(app, /\.filter\(\(\[, value\]\) => value\)/);
  assert.doesNotMatch(html, /type="password"[^>]+value=/);
  assert.doesNotMatch(app, /channel\?\.credentials|channel\.credentials/);
});

test("Meta verify tokens live beside their callback and can be safely replaced", () => {
  assert.match(app, /callback-token-block/);
  assert.match(app, /copy-webhook-token/);
  assert.match(app, /edit-webhook-token/);
  assert.match(app, /recentVerifyTokens: new Map\(\)/);
  assert.match(app, /updateChannel\(channelId, \{ credentials: \{ verifyToken \} \}\)/);
  assert.match(app, /state\.recentVerifyTokens\.set\(channelId, verifyToken\)/);
  assert.match(app, /state\.recentVerifyTokens\.clear\(\)/);
  assert.match(app, /It will be masked again after a refresh/);
});

test("saving a channel never runs provider verification and avoids duplicate creation", () => {
  assert.match(app, /savedChannelId = channelId \|\| String\(result\.channelId \|\| ""\)/);
  assert.match(app, /\$\("channelIdInput"\)\.value = savedChannelId/);
  const saveChannelBody = app.slice(app.indexOf("async function saveChannel"), app.indexOf("async function toggleChannel"));
  assert.doesNotMatch(saveChannelBody, /verifyChannel|Verifying|verification failed/i);
  assert.match(saveChannelBody, /was saved without running provider verification/);
  assert.match(app, /savedChannelId \? "Save changes" : "Save connection"/);
});

test("WhatsApp inbox supports rendered templates, queued attachments, and reply-window blocking", () => {
  assert.doesNotMatch(html, /id="replyWindowNotice"|The 24-hour WhatsApp reply window is closed/);
  assert.match(html, /id="attachmentInput" type="file" multiple/);
  assert.match(html, /id="templateDialog"/);
  assert.match(html, /id="paymentDialog"/);
  assert.match(html, /id="paymentButton"/);
  assert.match(html, /id="paymentOrderId"/);
  assert.doesNotMatch(html, /id="paymentOrderId"[^>]*readonly/);
  assert.match(html, /id="paymentProductClear"/);
  assert.match(html, /id="paymentProductCombobox"/);
  assert.match(html, /id="paymentItemName"/);
  assert.match(html, /id="paymentProductOptions"/);
  assert.match(html, /id="paymentProductHelp"/);
  assert.match(html, /id="paymentCurrency"/);
  assert.match(html, /id="paymentQuantity"/);
  assert.match(html, /id="paymentTax"/);
  assert.match(html, /id="paymentTotal"[^>]*readonly/);
  assert.match(html, /placeholder="Select or type a product \/ service"/);
  assert.match(app, /choosePaymentProduct/);
  assert.match(html, /id="composerMoreMenu"[^>]*role="menu"/);
  assert.match(html, /data-action="toggle-composer-more"/);
  assert.match(html, /data-action="open-payment"/);
  assert.match(html, /class="composer-more-item-icon payment-icon"/);
  assert.match(app, /openPaymentDialog/);
  assert.match(app, /sendCurrentPaymentRequest/);
  assert.match(app, /renderPaymentMessageTemplate/);
  assert.match(app, /applySelectedPaymentProduct/);
  assert.match(app, /formatPaymentCurrency/);
  assert.match(app, /getWhatsAppPaymentSettings|\/api\/channel-data\/whatsapp-payments/);
  assert.match(app, /buildPaymentOrderId/);
  assert.match(app, /syncPaymentFormDerivedFields/);
  assert.match(app, /paymentDefaultBodyText/);
  assert.match(app, /getPaymentConfigurations|\/payment-configurations/);
  assert.match(app, /sendPaymentRequest|\/payment-request/);
  assert.match(app, /paymentButton/);
  assert.match(app, /freeformAllowed/);
  assert.match(app, /\/api\/conversations\/\$\{encodeURIComponent\(conversationId\)\}\/templates/);
  assert.match(app, /\/api\/conversations\/\$\{encodeURIComponent\(conversationId\)\}\/template/);
  assert.match(app, /\/api\/conversations\/\$\{encodeURIComponent\(conversationId\)\}\/attachments/);
  assert.match(app, /The customer has not messaged on WhatsApp in the last 24 hours\. You can only send approved WhatsApp message templates"/);
  assert.match(app, /: "Message\.\.\."/);
  assert.match(html, /placeholder="Message\.\.\."/);
  assert.match(styles, /\.composer\.is-window-closed textarea::placeholder\s*\{[^}]*color:\s*#9a4f12[^}]*opacity:\s*1/);
  assert.match(styles, /\.composer\.is-window-closed \.composer-box[\s\S]*border-color:\s*#e7b67c;[^}]*background:\s*#f3f4f6;[^}]*box-shadow:\s*none/);
  assert.match(styles, /\.composer\.is-window-closed textarea\s*\{[^}]*background:\s*#f3f4f6/);
  assert.match(html, /id="templateSelect"/);
  assert.match(html, /id="templateVariableFields"/);
  assert.match(app, /parameter_name/);
  assert.match(app, /sub_type: descriptor\.subType/);
  assert.match(app, /\[descriptor\.mediaType\]: \{ link: value \}/);
  assert.match(app, /\[descriptor\.mediaType\]: \{ id: uploaded\.mediaId \}/);
  assert.match(app, /const request = \{ name, language: \{ code: languageCode \}, previewText \}/);
  assert.match(html, /class="modal viewport-fit-modal"[^>]*id="templateDialog"/);
  assert.match(html, /class="modal viewport-fit-modal"[^>]*id="paymentDialog"/);
  assert.match(styles, /\.viewport-fit-modal\s*\{[^}]*max-height:\s*calc\(var\(--vv-height, 100dvh\) - 24px\)[^}]*overflow:\s*hidden/);
  assert.match(styles, /\.viewport-fit-modal \.modal-card\s*\{[^}]*overflow-y:\s*auto[^}]*-webkit-overflow-scrolling:\s*touch/);
  assert.match(styles, /\.viewport-fit-modal \.modal-actions\s*\{[^}]*position:\s*sticky/);
  assert.match(app, /function syncVisualViewportInsets/);
  assert.match(app, /visualViewport\?\.addEventListener\("resize"/);
  assert.match(app, /function scrollViewportFitFieldIntoView/);
  assert.match(app, /\["", "Choose source"\]/);
  assert.match(app, /suggestedTemplateSource\(descriptor/);
  assert.match(app, /\["customer_name", "displayName"\]/);
  assert.match(app, /return sources\.get\(name\) \|\| ""/);
  assert.match(app, /refreshButton\.dataset\.action = "reload-templates"/);
  assert.match(app, /Payment requests need an open WhatsApp reply window/);
  assert.match(app, /function normalizePaymentRequest/);
  assert.match(app, /function renderPaymentRequestCard/);
  assert.match(app, /function renderPaymentRequestActions/);
  assert.match(app, /function openPaymentRequestReview/);
  assert.match(app, /bubble\.classList\.add\("is-payment-request"\)/);
  assert.match(app, /ORDER #\$\{payment\.referenceId\}/);
  assert.match(app, /payment\.status === "paid"/);
  assert.match(app, /classList\.add\("is-paid"\)/);
  assert.match(app, /message-paid-tag/);
  assert.match(app, /message-paid-check/);
  assert.match(app, /message-payment-info/);
  assert.match(app, /function paymentDetailsEntries/);
  assert.match(app, /function togglePaymentDetails/);
  assert.match(app, /toggle-payment-details/);
  assert.match(app, /Payment details/);
  assert.match(app, /function mergePaymentRequestStatus/);
  assert.match(app, /paymentBecamePaid/);
  assert.match(app, /paymentDetailsChanged/);
  assert.match(app, /Quantity \$\{payment\.quantity\}/);
  assert.match(app, /label: "Review and pay"/);
  assert.match(app, /label: "Pay now"/);
  assert.match(app, /dataset\.action = "review-payment-request"/);
  assert.match(app, /action\.addEventListener\("click"/);
  assert.match(app, /openPaymentRequestReview\(messageId, intent\)/);
  assert.match(app, /"close-payment-request-view"/);
  assert.doesNotMatch(app, /"copy-payment-request-order"/);
  assert.doesNotMatch(app, /"open-payment-request-whatsapp"/);
  assert.match(app, /\.message-payment-actions,\.message-template-actions/);
  assert.match(app, /Delay setPointerCapture until a horizontal swipe is confirmed/);
  assert.match(html, /id="paymentRequestViewDialog"/);
  assert.match(html, /data-action="close-payment-request-view">Close</);
  assert.doesNotMatch(html, /id="paymentRequestViewCopyOrder"|id="paymentRequestViewWhatsApp"/);
  assert.match(styles, /\.message-bubble\.is-payment-request\s*\{/);
  assert.match(styles, /\.message-payment-card\s*\{/);
  assert.match(styles, /\.message-payment-order\s*\{/);
  assert.match(styles, /\.message-paid-tag\s*\{/);
  assert.match(styles, /\.message-paid-check\s*\{/);
  assert.match(styles, /\.message-paid-row\s*\{/);
  assert.match(styles, /\.message-payment-info\s*\{/);
  assert.match(styles, /\.message-paid-tag\s*\{[^}]*text-transform:\s*none/);
  assert.match(styles, /\.message-payment-summary\s*\{/);
  assert.match(styles, /\.message-payment-total\s*\{/);
  assert.match(styles, /\.message-payment-action\s*\{/);
  assert.match(styles, /\.message-payment-action[^}]*color:\s*#3d4db7/);
  assert.match(styles, /\.message-payment-actions\s*\{[^}]*touch-action:\s*manipulation/);
  assert.match(styles, /\.message-payment-action\s*\{[^}]*min-height:\s*44px/);
  assert.match(styles, /button\.message-payment-action\.is-action/);
  assert.match(styles, /\.payment-request-view-grid\s*\{/);
});

test("chat renders WhatsApp formatting and template actions without unsafe HTML", () => {
  assert.match(app, /response\.item\.messageType = "template"/);
  assert.match(app, /function appendWhatsAppFormattedText\(host, value\)/);
  assert.match(app, /function appendTextWithLinks\(host, value\)/);
  assert.match(app, /appendTextWithLinks\(host, text\.slice\(cursor, index\)\)/);
  assert.match(app, /link\.target = "_blank"/);
  assert.match(app, /link\.rel = "noopener noreferrer"/);
  assert.match(app, /link\.className = "message-text-link"/);
  assert.match(app, /const tag = isCode \? "code" : match\[2\] !== undefined \? "strong"/);
  assert.match(app, /function appendChannelFormattedText\(host, value, conversation\)/);
  assert.match(app, /if \(isWhatsAppConversation\(conversation\)\) return appendWhatsAppFormattedText\(host, value\)/);
  assert.match(app, /return appendTextWithLinks\(host, value\)/);
  assert.match(app, /function channelPlainText\(value, conversation\)/);
  assert.match(app, /isWhatsAppConversation\(conversation\) \? whatsAppPlainText\(text\) : text/);
  assert.match(app, /function templateMessagePresentation\(message, value\)/);
  assert.match(app, /match\(\/\^\\s\*Actions:/);
  assert.match(app, /message\?\.template\?\.buttons/);
  assert.match(app, /function renderTemplateMessageActions\(buttons\)/);
  assert.match(app, /function safeTemplateActionUrl\(value\)/);
  assert.match(app, /type === "url" \? safeTemplateActionUrl\(button\?\.url\)/);
  assert.match(app, /action\.className = "message-template-action is-link"/);
  assert.match(app, /action\.rel = "noopener noreferrer"/);
  assert.match(app, /action\.setAttribute\("aria-disabled", "true"\)/);
  assert.match(styles, /a\.message-template-action\.is-link/);
  assert.match(styles, /\.message-text-link\s*\{/);
  assert.match(app, /function whatsAppPlainText\(value\)/);
  assert.match(app, /function conversationPreviewText\(value, messageType, conversation\)/);
  assert.match(app, /const isTemplate = String\(messageType \|\| ""\)[\s\S]*?=== "template"/);
  assert.match(app, /if \(isTemplate && last >= 0 && \/\^\\s\*Actions:/);
  assert.match(app, /conversation\.lastMessage, conversation\.lastMessageType, conversation/);
  assert.match(app, /const lastMessageType = String\(raw\.lastMessageType \|\| lastMessageObject\?\.messageType \|\| lastMessageObject\?\.attachment\?\.type \|\| ""\)/);
  assert.match(app, /function messagePlainText\(message, conversation\)/);
  assert.match(app, /Reply to \$\{messagePlainText\(message, conversation\)\}/);
  assert.match(app, /body: channelPlainText\(message\.text, conversation\)/);
  assert.match(app, /conversation\.lastMessageType = "template"/);
  assert.match(app, /conversation\.lastMessageType = String\(message\.messageType \|\| "text"\)/);
  const messageRenderer = app.slice(app.indexOf("function appendTextWithLinks"), app.indexOf("function messageThreadNearBottom"));
  assert.doesNotMatch(messageRenderer, /innerHTML|insertAdjacentHTML/);
  assert.match(styles, /\.message-template-actions\s*\{/);
  assert.match(styles, /\.message-template-action\s*\{/);
  assert.match(styles, /\.message-text strong\s*\{/);
});

test("template composer searches templates and variables, previews substitutions, and uploads media", () => {
  assert.match(html, /id="templateSearch" type="search"/);
  assert.match(html, /id="templateSearch"[^>]*role="combobox"/);
  assert.match(html, /type="hidden" name="templateId" id="templateSelect"/);
  assert.doesNotMatch(html, /<select[^>]+id="templateSelect"/);
  assert.match(html, /id="templateMessagePreview"/);
  assert.match(html, /id="templatePreviewText"/);
  assert.match(app, /function renderTemplateSelectOptions\(query = "", \{ open = true \} = \{\}\)/);
  assert.match(app, /function filterTemplateSourceOptions\(row, query\)/);
  assert.match(app, /function searchableComboboxOptions/);
  assert.match(app, /function chooseTemplateSource/);
  assert.match(app, /source\.type = "hidden"/);
  assert.match(app, /comboInput\.setAttribute\("role", "combobox"\)/);
  assert.match(app, /function replaceTemplatePlaceholders/);
  assert.match(app, /function renderTemplateComposerPreview/);
  assert.match(app, /template-media/);
  assert.match(app, /\[\["upload", "Upload a file"\], \["url", "Use media URL"\]\]/);
  assert.match(app, /source\.value = descriptor\.kind === "media" \? "upload"/);
  assert.match(app, /function revokeTemplatePreviewUrl\(\)/);
  assert.match(app, /templateDialog"\)\.addEventListener\("close"[\s\S]*?revokeTemplatePreviewUrl\(\)/);
  assert.match(app, /source === "upload" \? row\?\.querySelector\("\.template-media-file"\)/);
  assert.match(app, /model\.media\.type === "image" && model\.media\.previewUrl/);
  assert.match(app, /referrerPolicy = "no-referrer"/);
  assert.match(html, /img-src 'self' data: blob: https:; media-src 'self' blob: https:/);
  assert.doesNotMatch(app, /image\/jpeg,image\/png,image\/webp/);
  assert.match(app, /searchableComboboxInputKeydown/);
  assert.match(app, /event\.key === "Enter"/);
  assert.match(styles, /\.template-composer-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1\.15fr\) minmax\(300px, \.85fr\)/);
  assert.match(styles, /@media \(max-width: 830px\)[\s\S]*?\.template-composer-layout\s*\{\s*grid-template-columns:\s*1fr/);
  assert.match(app, /if \(mediaPreview\) request\.mediaPreview = mediaPreview/);
  assert.match(app, /model\.text = textParts\.join\("\\n"\)\.trim\(\) \|\|/);
  assert.doesNotMatch(app, /model\.text = [^\n]+\.slice\(0, 4096\)/);
  const templateSelectionInvalidation = app.slice(app.indexOf("function invalidateTemplateSelection"), app.indexOf("function renderTemplateSelectOptions"));
  assert.match(templateSelectionInvalidation, /select\.value = ""/);
  assert.match(templateSelectionInvalidation, /delete input\.dataset\.selectedLabel/);
  assert.match(templateSelectionInvalidation, /templateSubmit"\)\.disabled = true/);
  const sourceSelectionInvalidation = app.slice(app.indexOf("function invalidateTemplateSourceSelection"), app.indexOf("function searchableComboboxInputKeydown"));
  assert.match(sourceSelectionInvalidation, /source\.value = ""/);
  assert.match(sourceSelectionInvalidation, /syncTemplateVariableSource\(row\)/);
  assert.match(app, /invalidateTemplateSelection\(event\.target\);\s*renderTemplateSelectOptions\(event\.target\.value\)/);
  assert.match(app, /invalidateTemplateSourceSelection\(row, event\.target\);\s*filterTemplateSourceOptions\(row, event\.target\.value\)/);
});

test("attachments queue without auto-send and render provider-backed previews for WhatsApp and Telegram", () => {
  assert.match(html, /id="attachmentQueue"/);
  assert.match(app, /pendingAttachments: new Map\(\)/);
  assert.match(app, /function queueCurrentAttachments\(fileList\)/);
  assert.match(app, /async function sendQueuedAttachments/);
  assert.match(app, /while \(queue\.length\)/);
  assert.match(app, /supportsChatAttachments/);
  assert.match(app, /"telegram", "telegram_bot"/);
  assert.match(app, /"instagram", "instagram_messaging"/);
  assert.match(app, /WhatsApp, Telegram, Messenger, and Instagram/);
  assert.match(app, /localPreview: true/);
  assert.match(app, /rawMessage\.attachment === undefined/);
  assert.match(app, /rawUrl\.startsWith\("blob:"\) \|\| rawUrl\.startsWith\("data:"\)/);
  assert.match(app, /function renderMessageAttachment\(message\)/);
  assert.match(app, /image\.loading = "lazy"/);
  assert.match(app, /video\.preload = "metadata"/);
  assert.match(app, /download \? "\?download=1"/);
  assert.match(app, /function discardAttachmentQueue\(conversationId\)/);
  assert.match(app, /discardAttachmentQueue\(conversationId\);/);
  assert.match(app, /return 5 \* 1024 \* 1024/);
  assert.match(app, /WhatsApp image type not supported/);
  const attachmentRenderer = app.slice(app.indexOf("function renderMessageAttachment"), app.indexOf("function renderMessages"));
  for (const media of ["image", "video", "audio"]) {
    assert.ok(attachmentRenderer.indexOf(`${media}.crossOrigin = "use-credentials"`) >= 0);
    assert.ok(attachmentRenderer.indexOf(`${media}.crossOrigin = "use-credentials"`) < attachmentRenderer.indexOf(`${media}.src = url`));
  }
  const queueFunction = app.slice(app.indexOf("function queueCurrentAttachments"), app.indexOf("function removeQueuedAttachment"));
  assert.doesNotMatch(queueFunction, /sendAttachment\(/);
});

test("provider-native replies and in-page attachment previews are available in chat", () => {
  assert.match(html, /id="composerReply"[^>]*hidden/);
  assert.match(html, /id="attachmentPreviewDialog"/);
  assert.match(app, /replyToMessageId/);
  assert.match(app, /function startReplyToMessage\(messageId\)/);
  assert.match(app, /formData\.append\("replyToMessageId", replyToMessageId\)/);
  assert.match(app, /data\.action = "reply-to-message"|dataset\.action = "reply-to-message"/);
  assert.match(app, /offset >= 52/);
  assert.match(app, /function renderQuotedReply\(reply, conversation\)/);
  assert.match(app, /function openAttachmentPreview\(messageId\)/);
  const attachmentRenderer = app.slice(app.indexOf("function renderMessageAttachment"), app.indexOf("function messageDisplayText"));
  assert.doesNotMatch(attachmentRenderer, /target = "_blank"/);
  assert.match(styles, /\.message-quote \{/);
  assert.match(styles, /\.attachment-preview-body \{/);
  assert.match(styles, /dialog\.attachment-preview-dialog\s*\{[^}]*width:\s*min\(940px,[^}]*max-width:\s*none[^}]*overflow:\s*hidden/);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]*?dialog\.attachment-preview-dialog\s*\{[^}]*width:\s*100vw[^}]*height:\s*100dvh[^}]*margin:\s*0/);
  assert.match(styles, /\.attachment-preview-card\s*\{[^}]*width:\s*100%[^}]*max-width:\s*100%/);
});

test("realtime messages reconcile silently across resumed browsers", () => {
  const realtimeHandler = app.slice(app.indexOf("async function handleRealtimeEvent"), app.indexOf("function isIosDevice"));
  assert.match(realtimeHandler, /type === "connected"/);
  assert.match(realtimeHandler, /upsertRenderedMessage\(message, conversationId\)/);
  assert.doesNotMatch(realtimeHandler, /renderMessages\(\{ preserveScroll: true \}\)/);
  assert.doesNotMatch(realtimeHandler, /state\.messages\.delete\(state\.selectedConversationId\)/);
  assert.match(app, /ensureRealtimeConnected\?\.\(\{ resume: true \}\)/);
  assert.match(app, /window\.addEventListener\("pagehide", \(\) => state\.disconnectRealtime\?\.\(\)\)/);
  assert.match(app, /window\.addEventListener\("pageshow", resumeLiveWorkspace\)/);
  assert.match(app, /window\.addEventListener\("online", resumeLiveWorkspace\)/);
  assert.match(app, /conversationObserverPaused = true/);
  assert.match(app, /queueConversationListFill/);
  assert.match(app, /socket\.send\("ping"\)/);
});

test("reconnect reconciliation expires stale histories and marks only an actively viewed chat read", () => {
  const loadAll = app.slice(app.indexOf("async function loadAll"), app.indexOf("async function reconcileWorkspace"));
  const reconcile = app.slice(app.indexOf("async function reconcileWorkspace"), app.indexOf("function renderAll"));
  const realtimeHandler = app.slice(app.indexOf("async function handleRealtimeEvent"), app.indexOf("function isIosDevice"));
  assert.match(loadAll, /mergeConversationSnapshots\(fetchedConversations, realtimeRevisionAtStart\)/);
  assert.match(reconcile, /const realtimeRevisionAtStart = state\.realtimeRevision/);
  assert.match(reconcile, /mergeConversationSnapshots\(fetchedConversations, realtimeRevisionAtStart,\s*\{[\s\S]*?keepUnfetched:\s*true/);
  assert.match(realtimeHandler, /markConversationRealtimeMutation\(conversationId\)/);
  assert.match(realtimeHandler, /markConversationRealtimeMutation\(incoming\.conversationId\)/);
  assert.match(reconcile, /for \(const cachedConversationId of state\.messages\.keys\(\)\)/);
  assert.match(reconcile, /cachedConversationId !== activeSelectedId\) state\.messages\.delete\(cachedConversationId\)/);
  assert.match(reconcile, /selectedConversation\.unreadCount > 0 &&[\s\S]*?isConversationActivelyViewed\(activeSelectedId\)/);
  assert.match(reconcile, /if \(shouldMarkRead\) selectedConversation\.unreadCount = 0/);
  assert.match(reconcile, /updateConversation\(activeSelectedId, \{ markRead: true \}\)\.catch/);
  // Soft reconcile must not kick deep-linked / Closed-filter chats back to the empty inbox.
  assert.doesNotMatch(reconcile, /\["pending", "closed"\]\.includes\(selectedConversation\.status\)[\s\S]*?clearSelectedConversation/);
  assert.match(reconcile, /openPendingConversation\(\{ refreshIfMissing: true \}\)/);
  const helperStart = app.indexOf("function markConversationRealtimeMutation");
  const helperEnd = app.indexOf("function normalizeContact", helperStart);
  const localState = {
    realtimeRevision: 2,
    conversationRevisions: new Map([["changed", 2], ["new-live", 2]]),
    conversations: [
      { conversationId: "changed", lastMessage: "live", unreadCount: 2 },
      { conversationId: "new-live", lastMessage: "new", unreadCount: 1 },
    ],
  };
  const mergeConversations = Function("state", `${app.slice(helperStart, helperEnd)}\nreturn mergeConversationSnapshots;`)(localState);
  assert.deepEqual(mergeConversations([
    { conversationId: "changed", lastMessage: "stale", unreadCount: 1 },
    { conversationId: "steady", lastMessage: "stored", unreadCount: 0 },
  ], 1).map((item) => [item.conversationId, item.lastMessage]), [
    ["new-live", "new"], ["changed", "live"], ["steady", "stored"],
  ]);
  assert.deepEqual(mergeConversations([
    { conversationId: "changed", lastMessage: "stale", unreadCount: 1 },
  ], 1, { keepUnfetched: true }).map((item) => item.conversationId), [
    "new-live", "changed",
  ]);
});

test("background, unfocused, hidden-route, and contact-detail chats cannot acknowledge inbound messages", () => {
  const helperStart = app.indexOf("function isConversationActivelyViewed");
  const helperEnd = app.indexOf("function closeConversationActionMenu", helperStart);
  assert.ok(helperStart >= 0 && helperEnd > helperStart);
  const source = app.slice(helperStart, helperEnd);
  const evaluate = ({ route = "inbox", selected = "chat-1", detailsOpen = false, visibility = "visible", focused = true } = {}) => {
    const state = { route, selectedConversationId: selected, detailsOpen, conversations: [] };
    const document = { visibilityState: visibility, hasFocus: () => focused };
    return Function("state", "document", `${source}\nreturn isConversationActivelyViewed;`)(state, document)("chat-1");
  };
  assert.equal(evaluate(), true);
  assert.equal(evaluate({ visibility: "hidden" }), false);
  assert.equal(evaluate({ focused: false }), false);
  assert.equal(evaluate({ route: "contacts" }), false);
  assert.equal(evaluate({ detailsOpen: true }), false);
  assert.equal(evaluate({ selected: "chat-2" }), false);

  const realtimeHandler = app.slice(app.indexOf("async function handleRealtimeEvent"), app.indexOf("function isIosDevice"));
  assert.match(realtimeHandler, /if \(isConversationActivelyViewed\(conversationId\)\)[\s\S]*?markRead: true/);
  assert.doesNotMatch(realtimeHandler, /if \(conversationId === state\.selectedConversationId\) \{\s*conversation\.unreadCount = 0/);
  assert.match(app, /window\.addEventListener\("focus", resumeLiveWorkspace\)/);
});

test("realtime sockets ignore superseded close events and time out stalled handshakes", () => {
  const connect = app.slice(app.indexOf("connect(listener, onState)"), app.indexOf("ensureRealtimeConnected", app.indexOf("connect(listener, onState)")));
  assert.match(connect, /Realtime connection timed out/);
  assert.match(connect, /if \(this\.socket !== socket\) return;[\s\S]*?this\.socket = null/);
  assert.match(connect, /if \(this\.socket !== socket \|\| this\.closedByClient\) return;[\s\S]*?listener\(JSON\.parse\(event\.data\)\)/);
  assert.match(connect, /event\.code === 1008[\s\S]*?helixcer:unauthorized/);
});

test("settings expose permission-aware browser notifications", () => {
  assert.match(html, /data-route="settings"/);
  assert.match(html, /id="settingsRoute" data-route-panel="settings"/);
  assert.match(html, /id="pushNotificationsToggle"/);
  assert.match(app, /Notification\.requestPermission\(\)/);
  assert.match(app, /navigator\.serviceWorker\.register\(SERVICE_WORKER_URL, \{ scope: "\/" \}\)/);
  assert.match(app, /"serviceWorker" in navigator/);
  assert.match(app, /registration\.showNotification\(title, options\)/);
  assert.match(app, /registration\.pushManager\.subscribe\(\{ userVisibleOnly: true, applicationServerKey: expectedKey \}\)/);
  assert.match(app, /state\.api\.savePushSubscription/);
  assert.match(app, /\/api\/push\/subscriptions/);
  assert.match(app, /const enabledOnDevice = permission === "granted" && state\.notificationsEnabled && state\.pushSubscriptionReady/);
  assert.match(app, /pushNotificationsToggle"\)\.addEventListener\("click"/);
  assert.match(app, /subscription\?\.endpoint/);
  assert.match(app, /state\.notificationsEnabled = true;[\s\S]*?localStorage\.setItem\(NOTIFICATION_PREFERENCE_KEY, "true"\)/);
  assert.match(app, /state\.pushSubscriptionReady && document\.visibilityState !== "visible"/);
  assert.match(app, /Add Helixcer to your Home Screen/);
  assert.match(html, /Receive background alerts on this device/);
  assert.match(app, /site-controls icon beside the address bar/);
  assert.match(app, /Android Settings → Apps → Chrome → Notifications/);
  assert.match(app, /new Notification\(/);
  assert.match(app, /type === "webhook\.received"[\s\S]*?!event\.granular[\s\S]*?reconcileWorkspace/);
  assert.match(app, /type === "message\.created"[\s\S]*?notifyInboundMessage/);
  assert.match(app, /lastNotificationAt: new Map\(\)/);
});

test("notification clicks accept only inbox deep links and navigate an existing app window", () => {
  assert.match(serviceWorker, /function safeNotificationUrl\(value\)/);
  assert.match(serviceWorker, /safeNotificationUrl\(source\.url\)/);
  assert.match(serviceWorker, /await existing\.navigate\(targetUrl\)/);
  assert.match(serviceWorker, /self\.clients\.openWindow\(targetUrl\)/);
});

test("the unified inbox is person-first while route identity stays on messages and the composer", () => {
  assert.match(app, /expandedChannelIds: new Set\(\)/);
  assert.match(app, /data\.action = "toggle-channel-details"|dataset\.action = "toggle-channel-details"/);
  assert.match(app, /details\.hidden = !expanded/);
  assert.match(app, /"Connection name"/);
  assert.match(app, /"Provider display name"/);
  assert.match(app, /channel\.setup\?\.verifiedName \|\| channel\.setup\?\.verifiedUsername \|\| "Not available yet"/);
  assert.match(styles, /\.channel-provider-display-name/);
  assert.match(app, /provider-whatsapp\.svg/);
  assert.match(app, /providerLogoPaths[\s\S]*?whatsapp_cloud:\s*"\/assets\/provider-whatsapp\.svg/);
  assert.doesNotMatch(app, /providerLogoPaths[\s\S]*?"\.\/assets\//);
  assert.match(app, /provider-telegram\.svg/);
  assert.match(app, /provider-instagram\.svg/);
  assert.match(app, /provider-facebook\.svg/);
  assert.match(html, /id="chatChannelProfileId"[^>]*hidden/);
  assert.match(html, /id="chatChannelBadge"[^>]*hidden/);
  assert.match(html, /class="chat-contact-card"[^>]*data-action="toggle-details"/);
  assert.match(html, /id="detailsEditContact"[^>]*data-action="edit-contact-from-details"/);
  assert.match(app, /function editContactFromDetails/);
  assert.match(app, /"edit-contact-from-details": editContactFromDetails/);
  assert.match(html, /id="composerRouteButton"[^>]*data-action="toggle-composer-route-menu"/);
  assert.match(html, /id="composerRouteName"/);
  assert.match(html, /id="composerRouteMenu"[^>]*role="menu"/);
  assert.match(styles, /\.chat-contact-card\s*\{/);
  assert.match(styles, /\.message-route-meta\s*\{/);
  assert.match(styles, /\.message-route-logo\s*\{[^}]*width:\s*13px/);
  assert.match(instagramLogo, /stroke-width="2\.35"/);
  assert.match(instagramLogo, /instagram-gradient/);
  assert.match(styles, /\.composer-route-menu\s*\{/);
  assert.match(styles, /\.template-button\s*\{[^}]*color:\s*#5cbc8f/);
  assert.match(styles, /\.template-button::before\s*\{[^}]*border:\s*1\.5px solid currentColor;[^}]*border-radius:\s*50%/);
  assert.match(html, /class="composer-icon template-button"[^>]*>T</);
  assert.match(html, /id="composerMoreButton"[^>]*>\s*<svg[^>]*><path d="m7 14 5-5 5 5"\/><\/svg>/);
  assert.doesNotMatch(html, /id="composerMoreButton"[^>]*>\s*<svg[^>]*>[^<]*<circle/);
  assert.match(styles, /\.composer-icon\s*\{[^}]*width:\s*31px;[^}]*height:\s*31px/);
  assert.match(styles, /\.composer\s*\{[^}]*z-index:\s*4/);
  assert.match(styles, /\.composer-more-wrap\s*\{[^}]*z-index:\s*6/);
  assert.match(styles, /\.composer-more-menu\s*\{/);
  assert.match(styles, /\.composer-more-item-icon\.payment-icon\s*\{/);
  assert.match(app, /payment\.hidden = !whatsapp \|\| permissionBlocked;/);
  assert.match(app, /function toggleComposerMoreMenu/);
  assert.match(app, /"toggle-composer-more": \(\) => toggleComposerMoreMenu\(\)/);
  assert.match(styles, /\.composer-route-button\s*\{[^}]*height:\s*34px/);
  assert.match(app, /function unifiedConversations\(\)/);
  assert.match(app, /const key = conversation\.contactId \|\| `conversation:/);
  assert.match(app, /function createMessageFootMain\(/);
  assert.match(app, /function createMessageRouteMeta\(/);
  assert.match(app, /providerLogo\(route\.connectorType, "message-route-logo"\)/);
  assert.match(app, /element\("span", "message-route-channel", route\.channelName \|\| "Channel"\)/);
  assert.match(app, /element\("span", "message-route-dot", "·"\)/);
  assert.match(app, /createMessageFootMain\(route, message\.timestamp, outboundSender, statusCluster\)/);
  assert.match(app, /element\("div", "message-route-row"\)/);
  assert.match(app, /main\.append\(element\("time", "", formatClock\(timestamp\)\)\)/);
  assert.match(styles, /\.message-route-row\s*\{/);
  assert.match(styles, /\.message-foot-status\s*\{[^}]*margin-left:\s*auto/);
  assert.match(styles, /\.message-foot-main\s*\{/);
  assert.match(styles, /\.message-foot-main > time\s*\{/);
  const messageRowBody = app.slice(app.indexOf("function createMessageRow"), app.indexOf("function messageThreadNearBottom"));
  assert.doesNotMatch(messageRowBody, /stack\.append\(routeMeta\)/);
  assert.doesNotMatch(messageRowBody, /route\.channelProfileId/);
  const composerRouteBody = app.slice(app.indexOf("function renderComposerRouteControl"), app.indexOf("function renderComposerState"));
  assert.match(composerRouteBody, /name\.textContent = selectedRoute\?\.channelName \|\| ""/);
  assert.match(composerRouteBody, /copy\.append\(element\("strong", "", route\.channelName \|\| "Channel"\)\)/);
  assert.match(composerRouteBody, /`Sending channel: \$\{selectedRoute\.channelName \|\| "Channel"\}`/);
  assert.doesNotMatch(composerRouteBody, /channelProfileId|No profile ID/);
  const conversationsStart = app.indexOf("function renderConversationList()");
  const conversationsEnd = app.indexOf("async function selectConversation", conversationsStart);
  const renderConversationsBody = app.slice(conversationsStart, conversationsEnd);
  assert.match(renderConversationsBody, /providerLogo\(previewConnector, "conversation-preview-logo"\)/);
  assert.doesNotMatch(renderConversationsBody, /providerLogoPaths|channel-mini/);
  assert.match(renderConversationsBody, /conversation-time/);
  assert.match(renderConversationsBody, /unread-badge/);
  assert.match(renderConversationsBody, /loadMoreConversations|conversationNextCursor|conversation-load-more/);
  assert.match(renderConversationsBody, /conversationsSearching/);
  assert.match(renderConversationsBody, /conversation-load-sentinel/);
  assert.match(renderConversationsBody, /inboxSelectMode|selectedConversationIds/);
  assert.doesNotMatch(renderConversationsBody, /"Load more"/);
  assert.match(app, /refreshInboxCatalogue/);
  assert.match(app, /listConversations\(\{[\s\S]*?cursor/);
  assert.match(app, /IntersectionObserver/);
  assert.match(app, /queueConversationListFill/);
  assert.match(app, /conversationList"\)\.addEventListener\("scroll"/);
  assert.match(app, /bulkCloseConversations|bulkDeleteConversations|bulkDeleteContacts/);
  assert.match(app, /toggleContactSelectAll|toggleInboxSelectAll/);
  assert.match(app, /CONVERSATION_PAGE_SIZE = 100/);
  const contactsStart = app.indexOf("function renderContacts()");
  const contactsEnd = app.indexOf("function contactPlatformRoutes", contactsStart);
  const renderContactsBody = app.slice(contactsStart, contactsEnd);
  assert.doesNotMatch(renderContactsBody, /messaging ID/);
  assert.match(renderContactsBody, /contact-platforms-col/);
  assert.match(renderContactsBody, /contact-platform-logos/);
  assert.match(renderContactsBody, /contact-list-platform-logo/);
  assert.match(renderContactsBody, /providerLogo\(platformConnectorType\(platform\)/);
  assert.match(renderContactsBody, /columnCount = state\.contactSelectMode \? 8 : 7/);
  assert.match(renderContactsBody, /open-contact-chat/);
  assert.match(renderContactsBody, /contact-message-button/);
  assert.match(renderContactsBody, /Closed" : "Open"/);
  assert.doesNotMatch(renderContactsBody, /Inactive" : "Active"|providerLogoPaths|provider-(?:whatsapp|telegram|instagram)\.svg/);
  assert.doesNotMatch(renderContactsBody, /avatarPalettes|element\("span", "avatar"/);
  assert.match(renderContactsBody, /contactPageLabel|Page \$\{state\.contactPage\}/);
  assert.match(renderContactsBody, /contactHasNextPage/);
  assert.match(renderContactsBody, /contactSelectMode|selectedContactIds/);
  assert.match(app, /loadContactsPage/);
  assert.match(app, /resolveContactTotal/);
  assert.match(app, /refreshContactsCatalogue/);
  assert.match(app, /CONTACT_PAGE_SIZE = 100/);
  assert.match(html, /id="contactPrevPage"/);
  assert.match(html, /id="contactNextPage"/);
  assert.match(html, /id="contactPageLabel"/);
  assert.match(html, /<th>Contact<\/th><th>Company<\/th><th>Platforms<\/th><th>Tags<\/th>/);
  assert.match(html, /id="inboxSelectToggle"|data-action="toggle-inbox-select"/);
  assert.match(html, /id="contactSelectToggle"|data-action="toggle-contact-select"/);
  assert.match(html, /data-action="bulk-close-conversations"/);
  assert.match(html, /data-action="bulk-delete-conversations"/);
  assert.match(html, /data-action="bulk-delete-contacts"/);
  assert.match(html, /app\.js\?v=20261212-hash-guard/);
  assert.match(html, /id="chatCompany"/);
  assert.match(app, /\$\("chatCompany"\)/);
  assert.match(styles, /\.chat-company\s*\{/);
  assert.match(app, /function syncRolePermissionControls\(/);
  assert.match(app, /Update cascaded fields in place/);
  assert.match(app, /with this role were signed out/);
  assert.match(html, /id="noteButton"/);
  assert.match(html, /id="noteDialog"/);
  assert.match(html, /id="emojiPickerButton"[^>]*data-action="toggle-emoji-picker"/);
  assert.match(html, /id="emojiPickerPanel"/);
  assert.doesNotMatch(html, /data-action="insert-greeting"/);
  assert.match(app, /function createInternalNoteRow/);
  assert.match(app, /message-note-sep[\s\S]*?·/);
  assert.match(app, /function toggleEmojiPicker/);
  assert.match(app, /function insertComposerEmoji/);
  assert.match(app, /COMPOSER_EMOJI_OPTIONS/);
  assert.match(app, /\/api\/conversations\/\$\{encodeURIComponent\(conversationId\)\}\/notes/);
  assert.match(styles, /\.message-note-bubble\s*\{/);
  assert.match(styles, /\.message-note-foot\s*\{[^}]*color:\s*#8b8b8b/i);
  assert.match(styles, /\.message-note-foot\s*\{[^}]*font-size:\s*9px/i);
  assert.match(styles, /\.composer-emoji-picker\s*\{/);
  assert.match(styles, /\.roles-route\.content-route\s*\{/);
  assert.match(styles, /\.switch-control\s*\{[^}]*position:\s*relative/i);
  assert.doesNotMatch(html, /id="contactLoadMore"|id="contactLoadMoreButton"|id="contactPageSize"/);
  assert.doesNotMatch(html, /eyebrow">Audience<|>One person record with one ID for each messaging platform/);
  assert.match(styles, /\.contacts-heading h2/);
  assert.match(styles, /\.contact-pagination/);
  assert.match(styles, /\.conversation-load-more/);
  assert.match(styles, /\.select-mode-toggle|\.bulk-action-bar/);
});

test("conversation routes drive replies, templates, media, and every outbound API request", () => {
  assert.match(app, /composerRoutes: new Map\(\)/);
  assert.match(app, /function conversationRoutes\(conversation\)/);
  assert.match(app, /function defaultConversationRoute\(conversation\)/);
  assert.match(app, /sort\(\(a, b\) => new Date\(b\.lastInboundAt \|\| 0\) - new Date\(a\.lastInboundAt \|\| 0\)\)/);
  assert.match(app, /function selectedComposerRoute\(conversation = selectedConversation\(\)\)[\s\S]*?messageRoute\(replyMessage, conversation\)/);
  assert.match(app, /function promoteInboundConversationRoute\(conversation, message\)[\s\S]*?conversation\.defaultRoute = inboundRoute/);
  assert.match(app, /message\.direction === "inbound"[\s\S]*?promoteInboundConversationRoute\(conversation, message\)/);
  assert.match(app, /dataset\.action = "choose-composer-route"/);
  assert.match(app, /state\.api\.sendMessage\(conversation\.conversationId, text, replyToMessageId, route \|\| \{\}\)/);
  assert.match(app, /state\.api\.sendTemplate\(conversation\.conversationId, request, route \|\| \{\}\)/);
  assert.match(app, /formData\.append\("channelId", route\.channelId\)/);
  assert.match(app, /formData\.append\("identityId", route\.identityId\)/);
  assert.match(app, /getTemplates\(conversationId, route = \{\}\)[\s\S]*?query\.set\("channelId", route\.channelId\)[\s\S]*?query\.set\("identityId", route\.identityId\)/);
  assert.match(app, /function whatsappReplyWindow\(conversation = selectedConversation\(\), route = selectedComposerRoute\(conversation\)\)/);
  assert.match(app, /function selectRequestedComposerRoute\(conversationId, requestedRoute\)/);
  assert.match(app, /state\.composerRoutes\.set\(conversationId, conversationRouteKey\(selected\)\)/);
  assert.match(app, /The customer has not messaged on WhatsApp in the last 24 hours\. You can only send approved WhatsApp message templates"/);
  assert.doesNotMatch(app, /replyWindowNotice|replyWindowMessage/);
});

test("contacts use one flat ID per platform and open the exact saved channel route", () => {
  assert.match(html, /id="contactsWorkspace"/);
  assert.match(html, /id="contactEditor"/);
  assert.match(html, /id="contactEditName"/);
  assert.match(html, /id="contactEditPlatformIds"/);
  assert.match(html, /id="contactCreatePlatformIds"/);
  assert.doesNotMatch(html, /id="contactEditPlatformSelect"|<select[^>]+Platform to add/);
  assert.match(html, /id="contactEditPlatformAddButton"[^>]*data-action="toggle-contact-platform-menu"[^>]*aria-haspopup="menu"[^>]*aria-expanded="false"/);
  assert.doesNotMatch(html, /Add identity|add-contact-(?:create|edit)-identity/);
  assert.doesNotMatch(html, /id="contactPlatformActions"|Open a conversation/);
  assert.doesNotMatch(html, /id="contactRouteDialog"|contact-route-modal/);
  assert.doesNotMatch(html, /id="contactEditChannel(?:Help|ProfileId)?"/);
  assert.match(html, /id="contactEditCompany"/);
  assert.match(html, /id="contactEditTags"/);
  assert.match(html, /id="contactEditTagInput"[^>]*data-tag-input="edit"/);
  assert.match(html, /id="contactCreateTagInput"[^>]*data-tag-input="create"/);
  assert.match(html, /id="contactEditTagMenu"|id="contactCreateTagMenu"/);
  assert.match(styles, /\.tag-chip\s*\{/);
  assert.match(styles, /\.tag-chip-remove\s*\{/);
  assert.match(app, /function renderTagInput\(/);
  assert.match(app, /function addTagToInput\(/);
  assert.match(app, /function commitTagInputDraft\(/);
  assert.match(app, /workspaceTags:\s*\[\]/);
  assert.match(app, /if \(data\.tags\) state\.workspaceTags = normalizeWorkspaceTags\(data\.tags\)/);
  assert.match(app, /tags: readTagInputValues\(editTagInput\)/);
  assert.match(app, /tags: readTagInputValues\(createTagInput\)/);
  assert.match(app, /value\.includes\(","\) \|\| value\.includes\("\\n"\)/);
  assert.match(app, /request\(`\/api\/contacts\/\$\{encodeURIComponent\(contactId\)\}`\)/);
  assert.match(app, /request\(`\/api\/contacts\/\$\{encodeURIComponent\(contactId\)\}`, \{ method: "PATCH"/);
  assert.match(app, /whatsapp: \{ label: "WhatsApp", profileLabel: "WhatsApp ID", profilePlaceholder: "Phone number or WhatsApp username" \}/);
  assert.match(app, /telegram: \{ label: "Telegram", profileLabel: "Telegram ID"/);
  assert.match(app, /instagram: \{ label: "Instagram", profileLabel: "Instagram ID"/);
  assert.match(app, /facebook: \{ label: "Facebook", profileLabel: "Facebook ID"/);
  assert.match(app, /email: \{ label: "Email", profileLabel: "Email Address"/);
  assert.match(app, /google: \{ label: "Google", profileLabel: "Google Review ID"/);
  assert.match(app, /\["google", "google_reviews", "google_business", "gbp"\]\.includes\(normalized\)/);
  assert.match(app, /if \(platform === "google"\) return "google_reviews";/);
  const platformEditorBody = app.slice(
    app.indexOf("function renderContactPlatformIdFields"),
    app.indexOf("function contactIdentityDraftContext"),
  );
  assert.match(platformEditorBody, /Object\.entries\(identityPlatforms\)/);
  assert.match(platformEditorBody, /mode !== "edit" \|\| Boolean\(ids\[platform\]\) \|\| visiblePlatforms\.has\(platform\)/);
  assert.match(platformEditorBody, /dataset\.contactPlatformId = platform/);
  assert.match(platformEditorBody, /contact-platform-id-row/);
  assert.match(platformEditorBody, /dataset\.action = "open-contact-identity-default"/);
  assert.match(platformEditorBody, /dataset\.action = "choose-contact-identity-route"/);
  assert.doesNotMatch(platformEditorBody, /identity-platform-options|identityUsername|identityDisplayName|Username|Display name/);
  assert.match(app, /function identityHasHistory\(identity\)/);
  assert.match(platformEditorBody, /identityHasHistory\(identity\)/);
  assert.match(platformEditorBody, /Used by conversation history · locked/);
  assert.match(app, /function refreshContactPlatformAddControl\(\)/);
  assert.match(app, /filter\(\(\[platform\]\) => !shownPlatforms\.has\(platform\)\)/);
  assert.match(app, /function addContactPlatformId\(value\)/);
  assert.match(app, /visibleContactPlatformIdDraft\(host\)/);
  assert.match(app, /function showContactPlatformMenu\(trigger\)/);
  assert.match(app, /missingContactPlatforms\(\)/);
  assert.match(app, /providerLogo\(platformConnectorType\(platform\), "contact-route-provider-logo"\)/);
  assert.match(app, /profile\.profileLabel/);
  assert.match(app, /dataset\.action = "choose-contact-platform-id"/);
  assert.match(app, /showContactPlatformMenu\(actionButton\)/);
  assert.match(app, /addContactPlatformId\(actionButton\.dataset\.platform\)/);
  assert.match(app, /closeContactPlatformMenu\(\{ restoreFocus: true \}\)/);
  const platformMenuBody = app.slice(app.indexOf("function showContactPlatformMenu"),
    app.indexOf("function contactIdentityRouteContext"));
  assert.match(platformMenuBody, /document\.body\.append\(menu\)/);
  assert.match(platformMenuBody, /event\.key === "ArrowDown" \|\| event\.key === "ArrowUp"/);
  assert.match(platformMenuBody, /event\.key === "Escape"/);
  assert.match(app, /!state\.contactPlatformMenu\.menu\.contains\(event\.target\)/);
  assert.match(styles, /\.contact-platform-menu-add/);
  assert.match(app, /function validateContactPlatformIds\(ids\)/);
  assert.match(app, /Enter at least one WhatsApp, Telegram, Instagram, Facebook or Email ID/);
  assert.match(app, /row\.dataset\.contactId = contact\.contactId/);
  const saveContactBody = app.match(/async function saveContactEdits\(form\) \{([\s\S]*?)\n  \}/)?.[1] || "";
  assert.match(saveContactBody, /payload\.platformIds = platformIds/);
  assert.doesNotMatch(saveContactBody, /payload\.identities/);
  assert.match(app, /type === "contact\.updated"[\s\S]*?await reconcileWorkspace\(\)[\s\S]*?await selectContact/);
  assert.match(app, /JSON\.stringify\(\{ contactId, identityId, \.\.\.payload \}\)/);
  assert.match(app, /conversation\.channelId === channelId/);
  assert.match(app, /channelProfileId: binding\?\.scopedProfileId \|\| identity\.profileId/);
  assert.match(app, /"Default · Last used"/);
  assert.match(app, /`Last used \$\{relativeTime\(route\.lastUsedAt\)\}`/);
  const platformRoutesBody = app.slice(app.indexOf("function contactPlatformRoutes"),
    app.indexOf("async function openContactRoute"));
  assert.match(platformRoutesBody, /!identityId \|\| identity\.identityId === identityId/);
  assert.match(platformRoutesBody, /bindingByChannel\.has\(channel\.channelId\) \|\|\s*\(channel\.enabled !== false && channel\.health === "connected"\)/);
  assert.match(platformRoutesBody, /isBound: Boolean\(binding\)/);
  assert.match(platformRoutesBody, /Number\(b\.isBound\) - Number\(a\.isBound\)/);
  assert.match(app, /route\.isBound \? "Available" : "New"/);
  const openRouteBody = app.slice(app.indexOf("async function openContactRoute"),
    app.indexOf("function closeContactRouteMenu"));
  assert.match(openRouteBody, /route\.channelId \? \{ channelId: route\.channelId \} : \{\}/);
  assert.match(openRouteBody, /selectRequestedComposerRoute\(route\.conversationId, route\)/);
  assert.match(openRouteBody, /selectRequestedComposerRoute\(conversationId, route\)/);
  assert.match(app, /function openContactIdentityDefault\(contactId, identityId\)/);
  assert.match(app, /function chooseContactIdentityRoute\(contactId, identityId, trigger\)/);
  assert.match(app, /context\.routes\.find\(\(item\) => item\.eligible\)/);
  assert.match(app, /const eligibleRoutes = context\.routes\.filter\(\(route\) => route\.eligible\)/);
  assert.match(app, /showContactRouteMenu\(trigger, context\.contact, context\.identity\.platform, eligibleRoutes\)/);
  assert.match(app, /setAttribute\("aria-haspopup", "menu"\)/);
  assert.match(app, /setAttribute\("aria-expanded", "false"\)/);
  assert.match(app, /document\.body\.append\(menu\)/);
  assert.match(app, /providerLogo\(route\.connectorType, "contact-route-provider-logo"\)/);
  assert.match(app, /route\.scopedProfileId \|\| route\.profileId/);
  assert.match(app, /event\.key === "ArrowDown" \|\| event\.key === "ArrowUp"/);
  assert.match(app, /event\.key === "Escape"/);
  assert.match(app, /!state\.contactRouteMenu\.menu\.contains\(event\.target\)/);
  assert.match(styles, /\.contact-route-menu \{ position: fixed; z-index: 90;/);
  assert.match(styles, /\.contact-route-menu-option \{ display: grid;/);
  assert.match(styles, /\.contact-route-provider-logo/);
  const createContactBody = app.match(/async function createContact\(form\) \{([\s\S]*?)\n  \}/)?.[1] || "";
  assert.match(createContactBody, /platformIds/);
  assert.doesNotMatch(createContactBody, /channelId\s*:|channelProfileId\s*:/);
  assert.match(createContactBody, /setRoute\("contacts"\);[\s\S]*?closeContactEditor\(\)/);
  assert.doesNotMatch(createContactBody, /selectContact\(/);
  assert.match(html, /data-action="export-contacts"/);
  assert.match(app, /\/api\/contacts\/export\.csv/);
  assert.match(app, /"WhatsApp ID", "Telegram ID", "Instagram ID", "Facebook ID", "Email ID"/);
  assert.match(app, /Each contact is one CSV row with a separate column for every platform ID/);
});

test("conversation and contact lists provide compact press feedback and breathing room", () => {
  assert.match(styles, /\.conversation-item\s*\{[^}]*min-height:\s*72px[^}]*padding:\s*15px 14px/s);
  assert.match(styles, /\.conversation-item:active\s*\{[^}]*background:\s*#edf0ed/s);
  assert.match(styles, /\.contact-table td\s*\{[^}]*padding:\s*7px 14px/s);
  assert.match(styles, /\.contact-table tbody tr:active\s*\{[^}]*background:\s*#edf0ed/s);
});

test("conversation previews truncate to the panel width without a horizontal scrollbar", () => {
  assert.match(styles, /\.conversation-list\s*\{[^}]*overflow-x:\s*hidden[^}]*overflow-y:\s*auto/s);
  assert.match(styles, /\.conversation-item\s*\{[^}]*min-width:\s*0[^}]*overflow:\s*hidden/s);
  assert.match(styles, /\.conversation-copy\s*\{[^}]*min-width:\s*0[^}]*overflow:\s*hidden/s);
  assert.match(styles, /\.conversation-preview\s*\{[^}]*display:\s*flex[^}]*align-items:\s*center/s);
  assert.match(styles, /\.conversation-preview-text\s*\{[^}]*text-overflow:\s*ellipsis[^}]*white-space:\s*nowrap/s);
  assert.match(styles, /\.conversation-preview-logo/);
  assert.match(app, /function conversationPreviewConnectorType/);
  assert.match(app, /conversation-preview-logo/);
  assert.match(styles, /\.contact-platforms-col/);
  assert.match(styles, /\.contact-platform-logos/);
  assert.match(styles, /\.contact-list-platform-logo/);
});

test("every message carries an exact local date and time without date-divider pills", () => {
  assert.doesNotMatch(html, /date-divider/);
  assert.doesNotMatch(styles, /\.date-divider/);
  assert.doesNotMatch(app, /element\("div", "date-divider"/);
  assert.match(styles, /\.message-foot-main > time\s*\{\s*display:\s*block;\s*font-size:\s*9px/);
  const start = app.indexOf("function formatClock");
  const end = app.indexOf("function formatCalendarDate", start);
  const formatClock = Function(`${app.slice(start, end)}\nreturn formatClock;`)();
  const currentYear = new Date().getFullYear();
  assert.equal(formatClock(new Date(currentYear, 9, 27, 7, 5)), "27 Oct · 07:05 am");
  assert.equal(formatClock(new Date(currentYear - 2, 9, 27, 19, 5)), `27 Oct ${currentYear - 2} · 07:05 pm`);
});

test("expanded channel cards expose the internal channel ID with a copy action", () => {
  assert.match(app, /channel-id-block/);
  assert.match(app, /"Channel ID"/);
  assert.match(app, /dataset\.action = "copy-channel-id"/);
  assert.match(app, /dataset\.copyValue = channel\.channelId/);
  assert.match(app, /setAttribute\("aria-label", "Copy Channel ID"\)/);
  assert.match(app, /copyDeveloperApiValue\(actionButton\.dataset\.copyValue, "Channel ID copied"\)/);
  // Expand also lists provider names/IDs for every connected channel type.
  assert.match(app, /appendChannelProviderDetails\(setup, channel\)/);
  assert.match(app, /!isGoogleReviews && !loginConnected/);
  assert.match(app, /"Provider details"/);
  assert.match(app, /Waiting for Instagram messages/);
  assert.match(app, /Messenger → Instagram Settings → Webhooks/);
});

test("outbound messages expose sent, delivered, read, retry, and failure states for every provider", () => {
  assert.match(app, /function outboundDeliveryStatus\(value\)/);
  assert.match(app, /Delivered ✓✓/);
  assert.match(app, /Read ✓✓/);
  assert.match(app, /Submitted ✓/);
  assert.match(app, /Retrying/);
  assert.match(app, /Message status:/);
  assert.match(styles, /\.delivery-status\.is-delivered/);
  assert.match(styles, /\.delivery-status\.is-read/);
});

test("delivery status realtime updates patch only the existing message status", () => {
  const realtimeHandler = app.slice(app.indexOf("async function handleRealtimeEvent"), app.indexOf("function isIosDevice"));
  assert.match(app, /function updateRenderedMessageStatus\(message\)/);
  assert.match(app, /querySelector\("\.delivery-status, \.message-failed"\)/);
  assert.match(realtimeHandler, /if \(!event\.granular\) await reconcileWorkspace\(\)/);
  assert.match(realtimeHandler, /const statusOnly = type === "message\.updated"/);
  assert.match(realtimeHandler, /if \(statusOnly\)[\s\S]*?updateRenderedMessageStatus\(message\);[\s\S]*?return/);
  assert.match(realtimeHandler, /senderName: rawMessage\.senderName \|\| existingMessage\?\.senderName \|\| ""/);
  assert.match(realtimeHandler, /const replyBecameAvailable = Boolean\(existingMessage && !existingMessage\.channelMessageId && message\.channelMessageId\)/);
  assert.match(realtimeHandler, /if \(replyBecameAvailable\) upsertRenderedMessage\(message, conversationId\)/);
  const missingStatusFallback = realtimeHandler.slice(realtimeHandler.indexOf("if (!existingMessage"), realtimeHandler.indexOf("const statusOnly"));
  assert.doesNotMatch(missingStatusFallback, /loadAll\(\)/);
});

test("outbound status reconciliation is monotonic and permits explicit retry transitions", () => {
  const normalizeStart = app.indexOf("function normalizeMessageStatusHistory");
  const normalizeEnd = app.indexOf("function resolveMessageStatusHistory", normalizeStart);
  const start = app.indexOf("function mergeOutboundMessageStatus");
  const end = app.indexOf("function updateRenderedMessageStatus", start);
  assert.ok(normalizeStart >= 0 && normalizeEnd > normalizeStart && start >= 0 && end > start);
  const { mergeStatus, mergeSnapshots } = Function(`${app.slice(normalizeStart, normalizeEnd)}\n${app.slice(start, end)}\nreturn { mergeStatus: mergeOutboundMessageStatus, mergeSnapshots: mergeMessageSnapshots };`)();
  assert.equal(mergeStatus("submitted", "pending"), "submitted");
  assert.equal(mergeStatus("delivered", "sent"), "delivered");
  assert.equal(mergeStatus("read", "delivered"), "read");
  assert.equal(mergeStatus("pending", "failed"), "failed");
  assert.equal(mergeStatus("failed", "submitted"), "failed");
  assert.equal(mergeStatus("failed", "retrying"), "retrying");
  assert.equal(mergeStatus("retrying", "submitted"), "submitted");
  const merged = mergeSnapshots(
    [{ messageId: "live", direction: "outbound", status: "delivered", channelMessageId: "provider-live", senderName: "Nisar", statusHistory: { sentAt: "2026-10-21T08:00:00.000Z" } }],
    [{ messageId: "stored", direction: "inbound", status: "received" }, { messageId: "live", direction: "outbound", status: "sent", senderName: "", statusHistory: { deliveredAt: "2026-10-21T08:01:00.000Z" } }],
  );
  assert.deepEqual(merged.map((item) => item.messageId), ["stored", "live"]);
  assert.equal(merged.find((item) => item.messageId === "live").status, "delivered");
  assert.equal(merged.find((item) => item.messageId === "live").channelMessageId, "provider-live");
  assert.equal(merged.find((item) => item.messageId === "live").senderName, "Nisar");
  assert.equal(merged.find((item) => item.messageId === "live").statusHistory.sentAt, "2026-10-21T08:00:00.000Z");
  assert.equal(merged.find((item) => item.messageId === "live").statusHistory.deliveredAt, "2026-10-21T08:01:00.000Z");
});

test("desktop Enter sends while mobile Enter and Shift+Enter insert a newline", () => {
  assert.match(html, /<textarea id="messageInput"[^>]*enterkeyhint="enter"/);
  assert.match(html, /<button class="send-button" id="sendButton" type="button"/);
  assert.match(html, /<span class="send-hint" id="sendHint">Use Send to send<\/span>/);
  assert.match(app, /\$\("sendButton"\)\.addEventListener\("click", sendCurrentMessage\)/);
  assert.match(app, /function usesMobileComposerKeyboard\(\)[\s\S]*?userAgentData\?\.mobile[\s\S]*?pointer: coarse/);
  assert.match(app, /function handleComposerKeydown\(event\)[\s\S]*?event\.key !== "Enter" \|\| event\.shiftKey \|\| event\.isComposing \|\| usesMobileComposerKeyboard\(\)[\s\S]*?event\.preventDefault\(\)[\s\S]*?sendCurrentMessage\(\)/);
  assert.match(app, /\$\("messageInput"\)\.addEventListener\("keydown", handleComposerKeydown\)/);
  assert.match(app, /"Enter to send · Shift\+Enter for a new line"/);
});

test("pending and closed status updates clear the selected chat only after the server accepts them", () => {
  const statusHandler = app.slice(app.indexOf('$("conversationStatus").addEventListener'), app.indexOf('$("conversationAssignee").addEventListener'));
  assert.match(statusHandler, /await state\.api\.updateConversation/);
  assert.match(statusHandler, /\["pending", "closed"\]\.includes\(next\)\) conversationStatusDeferClearId = conversation\.conversationId/);
  assert.match(statusHandler, /await state\.api\.updateConversation/);
  assert.match(statusHandler, /clearSelectedConversation\(\)/);
  assert.ok(statusHandler.indexOf("await state.api.updateConversation") < statusHandler.indexOf("clearSelectedConversation()"));
  assert.match(app, /state\.selectedConversationId = null;[\s\S]*?classList\.remove\("chat-open", "has-details"\)/);
  assert.match(app, /event\.conversationId \|\| rawConversation\.conversationId/);
  assert.match(app, /incoming\.conversationId === state\.selectedConversationId[\s\S]*?\["pending", "closed"\]\.includes\(incoming\.status\)[\s\S]*?clearSelectedConversation\(\)/);
});

test("opening a conversation clears its unread badge before the first list render", () => {
  const selectHandler = app.slice(app.indexOf("async function selectConversation"), app.indexOf("function renderSelectedConversation"));
  assert.match(selectHandler, /const shouldMarkRead = markRead && unreadCount > 0 && isConversationActivelyViewed\(conversationId\)/);
  assert.match(selectHandler, /conversation\.unreadCount = 0;[\s\S]*?renderCounts\(\);[\s\S]*?renderConversationList\(\)/);
  assert.ok(selectHandler.indexOf("conversation.unreadCount = 0") < selectHandler.indexOf("renderConversationList()"));
  assert.match(selectHandler, /if \(shouldMarkRead\) \{[\s\S]*?updateConversation\(conversationId, \{ markRead: true \}\)/);
  assert.ok(selectHandler.indexOf("updateConversation(conversationId, { markRead: true })") < selectHandler.indexOf("await state.api.getMessages(conversationId)"));
});

test("opening unread conversations preserves a WhatsApp-style unread divider until the chat changes or an outbound message is sent", () => {
  const selectHandler = app.slice(app.indexOf("async function selectConversation"), app.indexOf("function renderSelectedConversation"));
  const messageRenderer = app.slice(app.indexOf("function renderMessages"), app.indexOf("function isWhatsAppConversation"));
  const clearHandler = app.slice(app.indexOf("function clearSelectedConversation"), app.indexOf("function contactFor"));
  assert.match(app, /unreadMarker:\s*null/);
  assert.match(selectHandler, /const unreadCount = Math\.max\(0, Number\(conversation\.unreadCount\) \|\| 0\)/);
  assert.match(selectHandler, /changingConversation[\s\S]*?state\.unreadMarker = markRead && unreadCount > 0/);
  assert.match(messageRenderer, /marker\.count > inboundIndexes\.length \? 0/);
  assert.match(messageRenderer, /inboundIndexes[\s\S]*?inboundIndexes\.length - marker\.count/);
  assert.match(messageRenderer, /`\$\{marker\.count\} unread message\$\{marker\.count === 1 \? "" : "s"\}`/);
  assert.match(messageRenderer, /element\("div", "unread-divider", label\)/);
  assert.match(clearHandler, /state\.unreadMarker = null/);
  const clearAfterOutbound = app.slice(app.indexOf("function clearUnreadMarkerAfterOutbound"), app.indexOf("function upsertRenderedMessage"));
  assert.match(clearAfterOutbound, /message\?\.direction !== "outbound"/);
  assert.match(clearAfterOutbound, /state\.unreadMarker = null/);
  assert.match(clearAfterOutbound, /querySelector\("\.unread-divider"\)\?\.remove\(\)/);
  assert.match(app, /clearUnreadMarkerAfterOutbound\(message, conversationId\)/);
  const sendText = app.slice(app.indexOf("async function sendCurrentMessage"), app.indexOf("function templatePlaceholders"));
  const sendTemplate = app.slice(app.indexOf("async function sendCurrentTemplate"), app.indexOf("function attachmentSizeLimit"));
  const sendAttachments = app.slice(app.indexOf("async function sendQueuedAttachments"), app.indexOf("async function uploadCurrentAttachment"));
  [sendText, sendTemplate, sendAttachments].forEach((handler) => {
    assert.match(handler, /clearUnreadMarkerAfterOutbound\(\{ direction: "outbound" \}, conversation\.conversationId\)/);
  });
  assert.match(styles, /\.unread-divider \{/);
});

test("the chat header shows a live reply-window countdown for WhatsApp, Facebook, and Instagram routes", () => {
  assert.match(html, /class="reply-window-bar"[^>]*id="whatsappReplyCountdown"[^>]*role="timer"[^>]*hidden/);
  assert.doesNotMatch(html, /assets\/whatsapp-window-timer\.png/);
  assert.match(html, /id="whatsappReplyCountdownText"/);
  assert.match(html, /<\/header>\s*<div class="reply-window-bar"/);
  assert.match(styles, /\.reply-window-bar\s*\{/);
  assert.doesNotMatch(styles, /\.whatsapp-reply-countdown\s*\{/);
  assert.match(styles, /\.reply-window-bar\s*\{[^}]*min-height:\s*28px;[^}]*font:\s*750 12px\/1/);
  assert.match(styles, /\.reply-window-bar\[hidden\]\s*\{\s*display:\s*none/);

  const formatterStart = app.indexOf("function replyWindowCountdownText");
  const formatterEnd = app.indexOf("function selectedRouteReplyWindow", formatterStart);
  const { replyWindowCountdownText, replyWindowUrgency } = Function(`${app.slice(formatterStart, formatterEnd)}\nreturn { replyWindowCountdownText, replyWindowUrgency };`)();
  const now = Date.parse("2026-10-29T00:00:00.000Z");
  assert.equal(replyWindowCountdownText(new Date(now + ((18 * 3600 + 45 * 60 + 23) * 1000)).toISOString(), now), "18:45:23");
  assert.equal(replyWindowCountdownText(new Date(now - 1000).toISOString(), now), "00:00:00");
  assert.equal(replyWindowCountdownText("not-a-date", now), "");
  assert.equal(replyWindowUrgency(new Date(now + 18 * 3600 * 1000).toISOString(), now), "");
  assert.equal(replyWindowUrgency(new Date(now + 12 * 3600 * 1000 + 1000).toISOString(), now), "");
  assert.equal(replyWindowUrgency(new Date(now + 12 * 3600 * 1000).toISOString(), now), "orange");
  assert.equal(replyWindowUrgency(new Date(now + 8 * 3600 * 1000).toISOString(), now), "orange");
  assert.equal(replyWindowUrgency(new Date(now + 5 * 3600 * 1000 + 1000).toISOString(), now), "orange");
  assert.equal(replyWindowUrgency(new Date(now + 5 * 3600 * 1000).toISOString(), now), "red");
  assert.equal(replyWindowUrgency(new Date(now + 30 * 60 * 1000).toISOString(), now), "red");
  assert.equal(replyWindowUrgency(new Date(now).toISOString(), now), "");
  assert.equal(replyWindowUrgency(new Date(now - 1000).toISOString(), now), "");
  assert.match(timerSource(), /const urgency = expired \? ""/);
  assert.match(styles, /\.reply-window-bar\[data-expired="true"\]\s*\{[^}]*background:\s*#f3f5f3/);
  assert.match(styles, /\.reply-window-bar\[data-urgency="orange"\]/);
  assert.match(styles, /\.reply-window-bar\[data-urgency="red"\]/);
  assert.match(timerSource(), /host\.dataset\.urgency = urgency/);

  function timerSource() {
    return app.slice(app.indexOf("function stopWhatsAppReplyCountdown"), app.indexOf("function closeComposerRouteMenu"));
  }

  assert.match(app, /function isTimedReplyRoute/);
  assert.match(app, /function selectedRouteReplyWindow/);
  assert.match(app, /facebook_messenger[\s\S]*instagram/);
  const resolver = app.slice(app.indexOf("function selectedRouteReplyWindow"), app.indexOf("function stopWhatsAppReplyCountdown"));
  assert.match(resolver, /selectedComposerRoute\(conversation\)/);
  assert.match(resolver, /isTimedReplyRoute\(route\)/);
  assert.match(resolver, /route\.replyWindowExpiresAt/);
  assert.match(resolver, /inboundAt \+ WHATSAPP_REPLY_WINDOW_MS/);

  const timer = app.slice(app.indexOf("function stopWhatsAppReplyCountdown"), app.indexOf("function closeComposerRouteMenu"));
  assert.match(timer, /clearInterval\(whatsappReplyCountdownTimer\)/);
  assert.match(timer, /conversation\.conversationId}:\$\{windowState\.routeKey}:\$\{windowState\.expiresAt \|\| 0}/);
  assert.match(timer, /setInterval\(update, 1000\)/);
  assert.match(timer, /textHost\.textContent = remaining \|\| "00:00:00"/);
  assert.match(timer, /stopWhatsAppReplyCountdown\(\{ hide: true \}\)/);
  assert.doesNotMatch(timer, /renderSelectedConversation|renderMessages|renderComposerState/);
  assert.match(app, /renderAttachmentQueue\(\);\s*syncWhatsAppReplyCountdown\(conversation\);/);
  assert.match(app, /timedRoute && !windowState\.allowed/);
  assert.match(app, /has not messaged on \$\{providerLabel\} in the last 24 hours/);
});

test("new inbound messages below the viewport are counted on a jump-to-latest control", () => {
  assert.match(html, /id="messageJumpButton"[^>]*aria-label="Jump to latest message"[^>]*hidden/);
  assert.match(html, /id="messageJumpCount"[^>]*hidden/);
  assert.match(app, /newMessagesBelow:\s*\{\s*conversationId:\s*"",\s*count:\s*0\s*\}/);
  const upsert = app.slice(app.indexOf("function upsertRenderedMessage"), app.indexOf("function renderMessages"));
  assert.match(upsert, /const existing = host\.querySelector/);
  assert.match(upsert, /const isNewInbound = !existing && message\.direction === "inbound"/);
  assert.match(upsert, /if \(!stayAtBottom && isNewInbound\)/);
  assert.match(upsert, /count: previousCount \+ 1/);
  assert.match(app, /messageThread\.addEventListener\("scroll"[\s\S]*?messageThreadNearBottom[\s\S]*?resetNewMessagesBelow/);
  assert.match(app, /\$\("messageJumpButton"\)\.addEventListener\("click"[\s\S]*?scrollTop = messageThread\.scrollHeight[\s\S]*?resetNewMessagesBelow/);
  assert.match(styles, /\.message-jump-count\s*\{/);
  assert.match(styles, /\.message-jump-button\[hidden\]\s*\{\s*display:\s*none/);
});

test("attachment-only conversation previews use a human media type", () => {
  const start = app.indexOf("function attachmentPreviewLabel");
  const end = app.indexOf("function safeMessageHttpUrl", start);
  const helpers = Function(`${app.slice(start, end)}\nreturn { attachmentPreviewLabel, conversationMessagePreview };`)();
  assert.equal(helpers.conversationMessagePreview({ messageType: "image", attachment: { type: "image" } }), "Photo");
  assert.equal(helpers.conversationMessagePreview({ messageType: "document", attachment: { mimeType: "application/pdf" } }), "Document");
  assert.equal(helpers.conversationMessagePreview({ messageType: "audio", attachment: { type: "voice" } }), "Audio");
  assert.equal(helpers.conversationMessagePreview({ messageType: "video", attachment: { type: "video" } }), "Video");
  assert.equal(helpers.conversationMessagePreview({ messageType: "video", attachment: { mimeType: "video\/mpeg" } }), "Video");
  assert.equal(helpers.conversationMessagePreview({ messageType: "file", attachment: { filename: "archive.bin" } }), "File");
  assert.equal(helpers.conversationMessagePreview({ messageType: "image", text: "[WhatsApp image received]", attachment: { type: "image" } }), "Photo");
  assert.equal(helpers.conversationMessagePreview({ messageType: "image", text: "[image: IMG-20261030-WA0015.jpg]", attachment: { type: "image", filename: "IMG-20261030-WA0015.jpg" } }), "Photo");
  assert.equal(helpers.conversationMessagePreview({ text: "[video: clip.mp4]" }), "Video");
  assert.equal(helpers.conversationMessagePreview({ text: "[document: invoice.pdf]" }), "Document");
  assert.match(app, /conversation\.lastMessage = conversationMessagePreview\(message\)/);
  assert.match(app, /generatedMediaPreviewMatch\(text\)/);
  assert.match(app, /message-media-spinner/);
  assert.match(app, /function isAwaitingMediaPreview\(message\)/);
  assert.match(app, /awaitingPreview \? "Media is uploading"/);
  assert.match(styles, /\.message-media-spinner\s*\{/);
  assert.match(styles, /\.message-media-loading\s*\{/);
  assert.match(html, /assets\/app\.js\?v=20261212-hash-guard/);
  assert.match(html, /assets\/styles\.css\?v=20261212-hash-guard/);
  assert.match(html, /connect\.facebook\.net/);
  assert.match(html, /frame-src[^"]*https:\/\/www\.facebook\.com/);
  assert.doesNotMatch(html, /Bulk messaging/);
  assert.doesNotMatch(html, /Send one message to many contacts, then track delivery in history\./);
  assert.doesNotMatch(html, /Choose a channel, build the audience, then compose the message\./);
  assert.match(styles, /\.campaigns-route\s*\{[\s\S]*padding-top:\s*12px/);
  assert.match(styles, /\.campaigns-heading h2/);
  assert.match(styles, /\.campaign-contact-table/);
  assert.match(styles, /\.campaign-contact-head/);
  assert.match(styles, /\.campaign-filter-toolbar/);
  assert.match(html, /class="campaign-panel campaign-create-panel"/);
  assert.match(styles, /\.campaign-panel\s*\{[\s\S]*background:\s*transparent/);
  assert.match(styles, /\.campaign-contact-list,\s*\.campaign-audience-rows\s*\{[\s\S]*max-height:\s*260px/);
  assert.match(styles, /\.campaign-contact-list,\s*\.campaign-audience-rows\s*\{[\s\S]*overflow:\s*auto/);
  assert.match(styles, /\.campaign-page-chip/);
  assert.match(styles, /\.campaign-contact-item:has\(input:checked\)/);
  assert.match(styles, /\.campaign-fieldset\s*\{[\s\S]*border:\s*1px solid/);
  assert.match(styles, /\.campaign-channel-picker/);
  assert.match(styles, /\.campaign-channel-search/);
  assert.match(styles, /\.campaign-multi-filter/);
  assert.match(styles, /\.campaign-message-layout/);
  assert.match(styles, /\.campaign-audience-table/);
  assert.match(styles, /\.campaign-message-preview/);
  assert.match(app, /stripOutboundSenderAttribution/);
  assert.match(app, /is-outbound-sender/);
  // Inbound customer names must not render on the bubble; only outbound sender_name on the route line.
  assert.doesNotMatch(app, /direction === "inbound" && message\.senderName/);
  assert.match(app, /element\("span", "message-sender is-outbound-sender", sender\)/);
  assert.match(styles, /\.message-route-meta \.message-sender\.is-outbound-sender/);
  assert.match(styles, /\.message-route-meta \.message-sender\.is-outbound-sender \{[\s\S]*color: var\(--chat-meta\)/);
  assert.match(styles, /\.message-route-meta \.message-sender\.is-outbound-sender \{[\s\S]*font-weight: 400/);
  assert.doesNotMatch(styles, /^\.message-sender \{/m);
  assert.match(app, /composerDrafts: new Map\(\)/);
  assert.match(app, /function saveComposerDraft\(/);
  assert.match(app, /function restoreComposerDraft\(/);
  assert.match(app, /saveComposerDraft\(state\.selectedConversationId\)/);
  assert.match(app, /restoreComposerDraft\(conversationId\)/);
  assert.match(app, /saveComposerDraft\(conversationId\)/);
  assert.doesNotMatch(app, /discardAttachmentQueue\(conversationId\);\s*if \(state\.templateConversationId/);
});

test("the first opened chat restores the composer after the panel is visible", () => {
  const selectHandler = app.slice(app.indexOf("async function selectConversation"), app.indexOf("function renderSelectedConversation"));
  assert.ok(selectHandler.indexOf("renderSelectedConversation()") < selectHandler.indexOf("restoreComposerDraft(conversationId)"));
  assert.match(app, /function scheduleComposerResize\(\)/);
  assert.match(app, /if \(next > 0\) input\.style\.height = `\$\{next\}px`/);
  assert.match(app, /scheduleComposerResize\(\)/);
  assert.match(styles, /\.composer textarea\s*\{[^}]*min-height:\s*36px/);
});

test("message history opens at the latest message without an animated top-to-bottom flash", () => {
  const messageRenderer = app.slice(app.indexOf("function renderMessages"), app.indexOf("function isWhatsAppConversation"));
  assert.match(messageRenderer, /host\.scrollTop = stayAtBottom \? host\.scrollHeight/);
  assert.doesNotMatch(messageRenderer, /requestAnimationFrame/);
  assert.match(styles, /\.message-thread \{[^}]*scroll-behavior: auto/);
  assert.doesNotMatch(styles, /\.message-thread \{[^}]*scroll-behavior: smooth/);
});

test("desktop and mobile chats share the Android light chat palette", () => {
  const rootTheme = styles.match(/:root\s*\{[\s\S]*?\}/)?.[0] || "";
  assert.match(rootTheme, /--chat-canvas:\s*#efeae2\s*;/i);
  assert.match(rootTheme, /--chat-incoming:\s*#fff(?:fff)?\s*;/i);
  assert.match(rootTheme, /--chat-outgoing:\s*#d9fdd3\s*;/i);

  assert.match(styles, /\.chat-panel\s*\{[^}]*background:\s*var\(--chat-canvas\)/i);
  assert.match(styles, /\.message-bubble\s*\{[^}]*background:\s*var\(--chat-incoming\)/i);
  assert.match(styles, /\.message-row\.is-outbound \.message-bubble\s*\{[^}]*background:\s*var\(--chat-outgoing\)/i);

  const mobileStart = styles.indexOf("@media (max-width: 640px)");
  const mobileEnd = styles.indexOf("@media (prefers-reduced-motion: reduce)", mobileStart);
  const mobileStyles = styles.slice(mobileStart, mobileEnd);
  assert.ok(mobileStart >= 0, "the mobile chat breakpoint must remain present");
  assert.match(mobileStyles, /\.message-stack\s*\{[^}]*max-width:\s*86%/i);
  assert.match(mobileStyles, /\.message-bubble\s*\{[^}]*max-width:\s*100%/i);
  assert.doesNotMatch(mobileStyles, /\.message-bubble\s*\{[^}]*(?:background|background-color)\s*:/i);
  assert.doesNotMatch(mobileStyles, /\.chat-panel\s*\{[^}]*(?:background|background-color)\s*:/i);
});

test("chat history fills the available viewport without covering the composer", () => {
  assert.match(styles, /\.app-shell\s*\{[^}]*height:\s*100dvh[^}]*overflow:\s*hidden/i);
  assert.match(styles, /\.main\s*\{[^}]*grid-template-rows:\s*50px minmax\(0, 1fr\)[^}]*height:\s*100%[^}]*overflow:\s*hidden/i);
  assert.match(styles, /\.route\s*\{[^}]*height:\s*100%[^}]*overflow:\s*hidden/i);
  assert.match(styles, /\.inbox-grid\s*\{[^}]*height:\s*100%[^}]*overflow:\s*hidden/i);
  assert.match(styles, /\.chat-content\s*\{[^}]*display:\s*flex[^}]*flex-direction:\s*column[^}]*height:\s*100%[^}]*overflow:\s*hidden/i);
  assert.match(styles, /\.chat-header\s*\{[^}]*min-height:\s*52px[^}]*padding:\s*5px 12px/i);
  assert.match(styles, /\.chat-title\s*\{[^}]*font:\s*720 14px\/1\.2/i);
  assert.match(styles, /\.message-thread\s*\{[^}]*flex:\s*1 1 0[^}]*min-height:\s*0[^}]*overflow-y:\s*auto[^}]*overscroll-behavior:\s*contain/i);
  assert.match(styles, /\.composer\s*\{[^}]*flex:\s*0 0 auto[^}]*padding:[^;}]*env\(safe-area-inset-bottom\)/i);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]*?\.main\s*\{\s*grid-template-rows:\s*52px minmax\(0, 1fr\)[\s\S]*?\.chat-header\s*\{[\s\S]*?padding:\s*6px 8px[\s\S]*?\.chat-title\s*\{\s*font-size:\s*15px/i);
});

test("mobile inbox and contacts keep key controls visible without wide table overflow", () => {
  const mobileStart = styles.indexOf("@media (max-width: 640px)");
  const mobileEnd = styles.indexOf("@media (prefers-reduced-motion: reduce)", mobileStart);
  const mobileStyles = styles.slice(mobileStart, mobileEnd);
  assert.match(mobileStyles, /\.contacts-heading \.route-heading-actions\s*\{[^}]*flex-direction:\s*row/i);
  assert.match(mobileStyles, /\.contact-table\s*\{[^}]*min-width:\s*0/i);
  assert.match(mobileStyles, /\.contact-table thead\s*\{\s*display:\s*none/i);
  assert.match(mobileStyles, /\.contact-tags-col,\s*\.contact-activity-col\s*\{\s*display:\s*none/i);
  assert.match(mobileStyles, /\.filter-row\s*\{[^}]*display:\s*flex/i);
  assert.match(mobileStyles, /\.composer-tools\s*\{[^}]*flex-wrap:\s*nowrap/i);
  assert.match(mobileStyles, /\.send-group\s*\{[^}]*width:\s*auto/i);
  assert.match(mobileStyles, /\.message-error\s*\{[^}]*overflow-wrap:\s*anywhere/i);
  assert.match(mobileStyles, /\.assignee-select\s*\{[^}]*display:\s*inline-flex/i);
  assert.doesNotMatch(mobileStyles, /\.assignee-select\s*\{\s*display:\s*none/i);
  assert.match(mobileStyles, /\.reply-window-bar\s*\{/);
  assert.match(app, /contact-name-col/);
  assert.match(app, /contact-company-col/);
  assert.match(app, /contact-status-col/);
});

test("conversation filters are multi-selectable with responsive desktop and mobile controls", () => {
  assert.match(app, /filters:\s*new Set\(\["open"\]\)/);
  assert.match(html, /id="conversationFilterToggle"[^>]*aria-controls="conversationFilterMenu"/);
  assert.doesNotMatch(html, /data-conversation-filter-option[^>]*value="mine"|value="mine"[^>]*data-conversation-filter-option/);
  assert.doesNotMatch(html, /data-filter="mine"/);
  assert.match(html, /class="filter-chip is-active"[^>]*data-filter="open"/);
  assert.match(app, /conversationFilterOptions = \["unassigned", "open", "unread", "closed"\]/);
  assert.match(app, /function isAllConversationFilters/);
  assert.match(app, /function selectAllConversationFilters/);
  assert.match(app, /function clearConversationFilters/);
  assert.match(app, /if \(filter === "all"\) \{[\s\S]*?if \(isAllConversationFilters\(\)\) clearConversationFilters\(\);[\s\S]*?else selectAllConversationFilters\(\);/);
  assert.match(app, /clearConversationFilters\(\)/);
  assert.match(html, /data-action="clear-conversation-filters">None</);
  assert.doesNotMatch(html, /Show all conversations/);
  const clearFiltersStart = app.indexOf('actionButton.dataset.action === "clear-conversation-filters"');
  const clearFiltersEnd = app.indexOf("if (actionButton.dataset.action ===", clearFiltersStart + 1);
  const clearFiltersBody = app.slice(clearFiltersStart, clearFiltersEnd);
  assert.match(clearFiltersBody, /clearConversationFilters\(\)/);
  assert.match(clearFiltersBody, /renderConversationList\(\)/);
  assert.doesNotMatch(clearFiltersBody, /closeConversationFilterMenu/);
  assert.match(app, /viewScope === "none" \|\| \(selected\.size === 0 && !searchActive\)\) return \[\]/);
  assert.ok(app.includes("const showingAll = searchActive || selected.size === 0 || isAllConversationFilters(selected)"));
  assert.match(app, /input\.checked = input\.value === "all" \? showingAll : selected\.has\(input\.value\)/);
  assert.match(app, /const statusFilters = showingAll \? \[\] : \["open", "closed"\]\.filter/);
  assert.match(app, /const unassignedOnly = !showingAll && selected\.has\("unassigned"\)/);
  assert.match(app, /!showingAll && selected\.has\("unread"\)/);
  assert.match(app, /toggleConversationFilter\(button\.dataset\.filter\)/);
  assert.match(styles, /\.conversation-filter-desktop \{/);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]*?\.conversation-filter-desktop \{ display: none; \}[\s\S]*?\.filter-row \{ display: flex; \}/);
  assert.match(html, /id="inboxFilterSettingsToggle"[^>]*aria-controls="inboxFilterSettings"/);
  assert.match(html, /data-action="save-inbox-default-filters">Save default</);
  assert.match(html, /data-inbox-default-option/);
  assert.match(app, /function readInboxDefaultFilters/);
  assert.match(app, /function writeInboxDefaultFilters/);
  assert.match(app, /async function saveInboxDefaultFilters/);
  assert.match(app, /updateInboxDefaultFilters/);
  assert.match(app, /\/api\/me\/inbox-filters/);
  assert.match(app, /state\.filters = readInboxDefaultFilters\(\)/);
  assert.match(app, /inboxDefaultFilters: normalizeStoredInboxDefault\(user\.inboxDefaultFilters\)/);
  assert.match(app, /helixcer_inbox_default_filters/);
});

test("inbox search clears stale rows and ignores unfiltered bootstrap while searching", () => {
  const refresh = app.slice(app.indexOf("async function refreshInboxCatalogue"), app.indexOf("function inboxSearchActive"));
  assert.match(refresh, /state\.conversations = \[\]/);
  assert.match(refresh, /listConversations\(\{[\s\S]*?q/);
  assert.match(app, /function inboxSearchActive\(\)/);
  assert.match(app, /function upsertConversationDuringSearch\(incoming\)/);
  const reconcile = app.slice(app.indexOf("async function reconcileWorkspace"), app.indexOf("function renderAll"));
  assert.match(reconcile, /if \(!inboxSearchActive\(\)\) \{/);
  assert.match(reconcile, /keepUnfetched:\s*true/);
  assert.match(app, /else if \(!inboxSearchActive\(\)\) state\.conversations\.unshift/);
  const loadAll = app.slice(app.indexOf("async function loadAll"), app.indexOf("async function reconcileWorkspace"));
  assert.match(loadAll, /if \(searchQuery\) \{/);
  assert.match(loadAll, /if \(searchQuery\) await refreshInboxCatalogue\(\{ reset: true \}\)/);
  const searchInput = app.slice(app.indexOf('$("conversationSearch").addEventListener("input"'), app.indexOf('let contactSearchTimer'));
  assert.match(searchInput, /if \(queryChanged\) \{/);
  assert.match(searchInput, /state\.conversationsSearching = true/);
  assert.match(searchInput, /state\.conversations = \[\]/);
});

test("opening an inbox search hit focuses the matching message content", () => {
  assert.match(app, /searchMessageHits:\s*new Map\(\)/);
  assert.match(app, /function focusInboxSearchMessage\(conversationId\)/);
  assert.match(app, /function indexSearchMessageHits\(/);
  assert.match(app, /function ensureSearchHitMessageLoaded\(/);
  assert.match(app, /searchMessages\(\{[\s\S]*?textOnly:\s*true/);
  assert.match(app, /jumpToMessage\(hit\.messageId\)/);
  assert.match(app, /setTimeout\(\(\) => row\.classList\.remove\("is-located"\), 4500\)/);
  assert.match(styles, /located-message 4\.5s ease/);
  assert.match(app, /changingConversation && state\.search\.trim\(\)/);
  assert.match(app, /focusInboxSearchMessage\(conversationId\)/);
  assert.match(app, /async searchMessages\(/);
  assert.match(app, /getMessages\(conversationId, \{ before/);
});

test("the inbox opens on the Open conversation filter without selecting a chat", () => {
  assert.match(app, /filters:\s*new Set\(\["open"\]\)/);
  assert.match(app, /selectedConversationId:\s*null/);
});

test("conversation URLs deep-link safely without auto-selecting plain inbox", () => {
  assert.match(app, /function conversationPath\(conversationId\)/);
  assert.match(app, /`\/inbox\/\$\{encodeURIComponent\(conversationId\)\}`/);
  assert.match(app, /function parseAppLocation\(/);
  assert.match(app, /function isLegacyAppHash\(/);
  assert.match(app, /Facebook's `#_=_`/);
  assert.match(app, /\^\[A-Za-z0-9_-\]\{1,100\}\$/);
  assert.match(app, /await applyLocationRoute\(\)/);
  assert.match(app, /selectConversation\(conversationId, \{ updateUrl: false \}\)/);
  assert.match(app, /data: \{ url: conversationUrl\(conversation\.conversationId\)/);
  assert.match(app, /const title = conversation\.subject/);
  assert.match(app, /markRead: false, updateUrl: false/);
  assert.match(app, /clearSelectedConversation\(\{ updateUrl: false \}\);[\s\S]*?replaceAppPath\("\/inbox"\)/);
  assert.match(app, /mobileBack[\s\S]*?clearSelectedConversation\(\)/);
  const reconcile = app.slice(app.indexOf("async function reconcileWorkspace"), app.indexOf("function renderAll"));
  assert.match(reconcile, /keepUnfetched:\s*true/);
  assert.doesNotMatch(reconcile, /\["pending", "closed"\]\.includes\(selectedConversation\.status\)/);
  assert.match(reconcile, /routedId === activeSelectedId[\s\S]*?openPendingConversation\(\{ refreshIfMissing: true \}\)/);
});

test("Automation menu configures greeting and out of office replies", () => {
  assert.match(html, /data-route="automation" data-permission="automation\.manage"/);
  assert.match(html, /id="automationRoute" data-route-panel="automation"/);
  assert.match(html, /id="automationForm"/);
  assert.match(html, /id="automationGreetingEnabled"/);
  assert.match(html, /id="automationGreetingMessage"/);
  assert.match(html, /id="automationGreetingInterval"/);
  assert.match(html, /id="automationGreetingChannelOptions"/);
  assert.match(html, /id="automationOooEnabled"/);
  assert.match(html, /id="automationOooMessage"/);
  assert.match(html, /id="automationOooTimezone"/);
  assert.match(html, /id="automationOooStart"/);
  assert.match(html, /id="automationOooEnd"/);
  assert.match(html, /id="automationOooChannelOptions"/);
  assert.match(html, /data-action="automation-select-all-channels"[^>]*data-automation-channels="greeting"/);
  assert.match(html, /data-action="automation-select-all-channels"[^>]*data-automation-channels="ooo"/);
  assert.match(app, /"automation-select-all-channels": \(\) => toggleAutomationSelectAllChannels\(actionButton\.dataset\.automationChannels/);
  assert.match(html, /\{\{name\}\}/);
  assert.match(app, /getAutomation\(\)[\s\S]*?request\("\/api\/automation"\)/);
  assert.match(app, /updateAutomation\(payload\)[\s\S]*?request\("\/api\/automation", \{ method: "PATCH"/);
  assert.match(app, /async function loadAutomationSettings/);
  assert.match(app, /async function saveAutomationSettings/);
  assert.match(app, /greetingChannelIds: selectedAutomationChannelIds\("greeting"\)/);
  assert.match(app, /oooChannelIds: selectedAutomationChannelIds\("ooo"\)/);
  assert.match(app, /function renderAutomationChannelOptions/);
  assert.match(app, /if \(route === "automation"\) loadAutomationSettings/);
  assert.match(app, /if \(!hasPermission\("automation\.manage"\) && route === "automation"\) route = "inbox"/);
  assert.match(styles, /\.automation-surface/);
  assert.match(styles, /\.automation-time-grid/);
  assert.match(styles, /\.automation-channel-access/);
});

test("roles path survives reload and stays aligned with setRoute", () => {
  const parseRoute = app.slice(app.indexOf("function parseAppRouteString"), app.indexOf("async function openPendingConversation"));
  assert.match(parseRoute, /APP_ROUTES\.includes\(requestedRoute\)/);
  assert.match(parseRoute, /integration\\\/\(\[a-z0-9-\]\+\)/);
  assert.match(parseRoute, /integration-\(\[a-z0-9-\]\+\)/);
  const setRouteFn = app.slice(app.indexOf("function setRoute"), app.indexOf("function whatsappImportChannels"));
  assert.match(setRouteFn, /if \(!isAppRoute\(route\)\) route = "inbox"/);
  assert.match(setRouteFn, /if \(!hasPermission\("roles\.manage"\) && route === "roles"\) route = "inbox"/);
});

test("integration detail paths use /integration/<slug> and keep legacy #integration-<slug>", () => {
  const parseRoute = app.slice(app.indexOf("function parseAppRouteString"), app.indexOf("async function openPendingConversation"));
  assert.match(parseRoute, /INTEGRATION_DETAILS\[slug\]/);
  assert.match(parseRoute, /integrationRoute\(slug\)/);
  assert.match(app, /tallyprime:\s*\{\s*label:\s*"TallyPrime"/);
  assert.match(html, /data-route="integration\/tallyprime"/);
  assert.match(html, /data-route-panel="integration\/tallyprime"/);
  const applyRoute = app.slice(app.indexOf("async function applyLocationRoute"), app.indexOf("function setRoute"));
  assert.match(applyRoute, /parseAppLocation\(\)/);
  assert.match(applyRoute, /replaceAppPath\(canonical\)/);
});

test("session restore applies the location route before revealing the shell", () => {
  const initFn = app.slice(app.indexOf("async function init("), app.indexOf("init();"));
  assert.doesNotMatch(initFn, /await applyLocationRoute\(\);\s*await initializeSession/);
  assert.match(initFn, /await initializeSession\(\)/);
  const session = app.slice(app.indexOf("async function initializeSession"), app.indexOf("function asItems"));
  assert.match(session, /await applyLocationRoute\(\{ openConversation: false \}\);[\s\S]*?showApplication\(auth\)/);
  assert.match(session, /showApplication\(auth\)[\s\S]*?await applyLocationRoute\(\)/);
  const setRouteFn = app.slice(app.indexOf("function setRoute"), app.indexOf("function whatsappImportChannels"));
  assert.match(setRouteFn, /if \(state\.currentUser\) \{/);
  assert.match(setRouteFn, /chatPermissionScope\("view"\) === "none" && route === "inbox"\) route = permissionFallbackRoute\(\)/);
  assert.match(app, /function permissionFallbackRoute\(/);
});

test("direct chat URLs show only the visited conversation with filters cleared", () => {
  assert.match(app, /inboxFocusConversationId:\s*null/);
  assert.match(app, /function enterDeepLinkedConversationList/);
  assert.match(app, /function clearDeepLinkedConversationList/);
  const applyRoute = app.slice(app.indexOf("async function applyLocationRoute"), app.indexOf("function setRoute"));
  assert.match(applyRoute, /enterDeepLinkedConversationList\(target\.conversationId\)/);
  const enterFocus = app.slice(
    app.indexOf("function enterDeepLinkedConversationList"),
    app.indexOf("function clearDeepLinkedConversationList"),
  );
  assert.match(enterFocus, /state\.filters = new Set\(\)/);
  assert.doesNotMatch(enterFocus, /selectAllConversationFilters/);
  assert.match(app, /if \(state\.inboxFocusConversationId\) \{[\s\S]*?item\.conversationId === state\.inboxFocusConversationId/);
  assert.match(app, /toggleConversationFilter\(filter\) \{[\s\S]*?clearDeepLinkedConversationList\(\)/);
  assert.match(app, /conversationSearch[\s\S]*?clearDeepLinkedConversationList\(\)/);
});

test("Helixcer mark brands the login, sidebar, and favicon", () => {
  assert.match(html, /rel="icon" href="\/assets\/helixcer-chat-32\.png\?v=/);
  assert.match(html, /class="auth-brand-logo" src="\/assets\/helixcer-chat-192\.png\?v=[^"]+" alt="Helixcer"/);
  assert.match(html, /class="brand-mark"[^>]*>[\s\S]*?src="\/assets\/helixcer-chat-192\.png\?v=/);
});

test("Developer API keys are managed by admins and shown only once", () => {
  assert.match(html, /id="developerApiTitle">Developer API</);
  assert.match(html, /id="developerRoute" data-route-panel="developer"/);
  assert.match(html, /id="apiKeyTableBody"/);
  assert.match(html, /id="apiKeyDialog"/);
  assert.match(html, /id="apiKeyOutput"[^>]*readonly/);
  assert.match(html, /Server-to-server only/);
  assert.match(html, /complete secret is shown once/i);
  assert.match(html, /href="api-docs\.html"/);
  assert.match(app, /request\("\/api\/developer\/api-keys"\)/);
  assert.match(app, /request\("\/api\/developer\/api-keys", \{ method: "POST"/);
  assert.match(app, /`\/api\/developer\/api-keys\/\$\{encodeURIComponent\(apiKeyId\)\}`/);
  assert.match(app, /developer: "Developer API"/);
  assert.doesNotMatch(html, /Allowed WhatsApp connections|apiKeyChannelOptions/);
  assert.doesNotMatch(app, /renderApiKeyChannelOptions/);
  assert.doesNotMatch(app, /createDeveloperApiKey[\s\S]{0,800}allowedChannelIds/);
  const developerRoute = html.match(/<section class="route content-route" id="developerRoute"[\s\S]*?<\/section>\s*<section class="route content-route" id="teamRoute"/)?.[0] || "";
  const apiKeyDialog = html.match(/<dialog class="modal" id="apiKeyDialog"[\s\S]*?<\/dialog>/)?.[0] || "";
  assert.doesNotMatch(developerRoute, /WhatsApp/i);
  assert.doesNotMatch(apiKeyDialog, /WhatsApp/i);
  assert.match(app, /\$\("apiKeyOutput"\)\.value = ""/);
  assert.doesNotMatch(app, /localStorage\.(?:setItem|getItem)\([^)]*api.?key/i);
});

test("destructive workspace actions use one in-app confirmation dialog", () => {
  assert.match(html, /id="confirmationDialog"[^>]*aria-labelledby="confirmationTitle"/);
  assert.match(html, /id="confirmationForm"/);
  assert.match(html, /class="conversation-menu-wrap"[^>]*data-permission="chats\.delete"/);
  assert.match(html, /id="conversationMenuButton"[^>]*aria-controls="conversationActionMenu"/);
  assert.match(html, /id="conversationActionMenu"[^>]*role="menu"[^>]*hidden/);
  assert.match(html, /id="conversationStatus"[\s\S]*?class="conversation-menu-wrap"[\s\S]*?data-action="toggle-details"/);
  assert.match(html, /data-action="delete-conversation"/);
  assert.match(html, /id="contactDeleteButton"[^>]*data-action="delete-contact"/);
  assert.match(html, /id="channelDeleteButton"[^>]*data-action="delete-channel"[^>]*hidden/);
  assert.match(app, /function requestConfirmation\(/);
  assert.match(app, /function finishConfirmation\(/);
  assert.doesNotMatch(app, /window\.confirm\s*\(/);
  assert.match(app, /deleteConversation\(conversationId\)[\s\S]*?method: "DELETE"/);
  assert.match(app, /deleteContact\(contactId\)[\s\S]*?method: "DELETE"/);
  assert.match(app, /deleteChannel\(channelId\)[\s\S]*?method: "DELETE"/);
  assert.match(app, /deleteApiKey\(apiKeyId\)[\s\S]*?method: "DELETE"/);
  assert.match(app, /deleteMember\(membershipId\)[\s\S]*?method: "DELETE"/);
  assert.match(app, /attachment media from Helixcer so that storage can be reused/);
  assert.match(app, /closeAttachmentPreview\(\);[\s\S]*?deleteConversation\(/);
  assert.match(app, /Only Helixcer data will be deleted\.[\s\S]*?provider-side message history will not be changed/);
  assert.match(app, /clearSelectedConversation\(\);[\s\S]*?Conversation deleted/);
  assert.match(app, /type === "conversation\.deleted"[\s\S]*?state\.conversations = state\.conversations\.filter/);
  assert.match(app, /type === "contact\.deleted"[\s\S]*?state\.contacts = state\.contacts\.filter/);
  assert.match(app, /data\.deleteMember|dataset\.deleteMember/);
  assert.match(styles, /\.conversation-action-menu\s*\{/);
  assert.match(styles, /\.danger-button\s*\{/);
  assert.match(styles, /\.confirmation-modal\s*\{/);
});

test("Developer API documentation is channel-organized and keeps the send contract complete", () => {
  assert.match(apiDocs, /<h1>Connect your apps to the Helixcer inbox\.<\/h1>/);
  assert.doesNotMatch(apiDocs, /<h1>[^<]*WhatsApp/i);
  assert.match(apiDocs, /<p class="nav-label">Channels<\/p>[\s\S]*?<p class="nav-channel">WhatsApp<\/p>[\s\S]*?<a href="#send">Template messages<\/a>[\s\S]*?<a href="#templates">List templates<\/a>[\s\S]*?<a href="#template">Fetch template<\/a>/);
  const sendSection = apiDocs.match(/<section id="send">[\s\S]*?<\/section>/)?.[0] || "";
  assert.match(sendSection, /<h2>Send a template message<\/h2>/);
  assert.match(sendSection, /POST<\/span><code>https:\/\/api\.chat\.helixcer\.com\/api\/v1\/whatsapp\/template-messages<\/code>/);
  assert.match(apiDocs, /X-Workspace-Id: b0963871-a454-4fb8-94eb-80464e2358b0/);
  assert.match(sendSection, /<code>contact<\/code>[\s\S]*?Omitted fields keep their existing values/);
  assert.match(sendSection, /<code>contact\.name<\/code>/);
  assert.match(sendSection, /<code>contact\.company<\/code>/);
  assert.match(sendSection, /<code>contact\.tags<\/code>/);
  const listSection = apiDocs.match(/<section id="templates">[\s\S]*?<\/section>/)?.[0] || "";
  assert.match(listSection, /<h2>List all templates<\/h2>/);
  assert.match(listSection, /GET<\/span><code>https:\/\/api\.chat\.helixcer\.com\/api\/v1\/whatsapp\/templates\?channelId=/);
  const fetchSection = apiDocs.match(/<section id="template">[\s\S]*?<\/section>/)?.[0] || "";
  assert.match(fetchSection, /<h2>Fetch template<\/h2>/);
  assert.match(fetchSection, /GET<\/span><code>https:\/\/api\.chat\.helixcer\.com\/api\/v1\/whatsapp\/templates\/order_confirmation\?channelId=/);
  assert.doesNotMatch(apiDocs, /Idempotency-Key|id="idempotency"|href="#idempotency"/i);
  assert.match(apiDocs, /"status": true/);
  assert.match(apiDocs, /"messageStatus": "pending"/);
  assert.match(apiDocs, /"messageStatus": "delivered"/);
  assert.match(apiDocs, /"channelMessageId": ""/);
  assert.match(apiDocs, /"channelMessageId": "wamid\./);
  assert.doesNotMatch(apiDocs, /"providerMessageId"/);
  assert.match(apiDocs, /"status": false/);
  assert.match(apiDocs, /status<\/code> reports whether the API request succeeded/);
  assert.doesNotMatch(apiDocs, /"ok": (?:true|false)/);
  const bulkStatusSection = apiDocs.match(/<section id="bulk-status">[\s\S]*?<\/section>/)?.[0] || "";
  assert.match(bulkStatusSection, /<h2>Read many message states at once<\/h2>/);
  assert.match(bulkStatusSection, /POST<\/span><code>https:\/\/api\.chat\.helixcer\.com\/api\/v1\/messages\/status<\/code>/);
  assert.match(bulkStatusSection, /"missingMessageIds"/);
  assert.match(bulkStatusSection, /"messageIds"/);
});

test("WhatsApp credential guidance distinguishes the three Meta secrets", () => {
  assert.match(html, /Paste only the token value from WhatsApp → API setup/);
  assert.match(html, /App settings → Basic → App secret/);
  assert.match(html, /not the Client Token/);
  assert.match(html, /Messaging account ID in Meta/);
  assert.match(html, /Shown directly below the selected From number/);
  assert.match(html, /After saving, copy the new token beside the callback URL/);
});

test("modal errors render inside the open dialog where the top layer cannot hide them", () => {
  assert.match(app, /document\.querySelector\("dialog\[open\]"\)/);
  assert.match(app, /modalCard\.prepend\(region\)/);
  assert.match(app, /region\.classList\.add\("is-modal-toast"\)/);
  assert.match(app, /toast\.setAttribute\("role", isError \? "alert" : "status"\)/);
  assert.match(app, /isError \? 12000 : 4500/);
});

test("Import Chat shows post-import stats and supports cancel mid-run", () => {
  assert.match(html, /id="importChatCancel"/);
  assert.match(html, />Cancel import</);
  assert.match(html, /id="importChatResult"/);
  assert.match(html, /id="importChatProgress"/);
  assert.match(app, /abortController:\s*null/);
  assert.match(app, /lastSummary:\s*null/);
  assert.match(app, /function cancelImportChat\(/);
  assert.match(app, /new AbortController\(\)/);
  assert.match(app, /signal:\s*abortController\.signal|signal: abortController\.signal/);
  assert.match(app, /importChatCancel"\)\.addEventListener\("click", cancelImportChat\)/);
  assert.match(app, /\["Messages imported"/);
  assert.match(app, /\["Messages updated"/);
  assert.match(app, /\["Messages skipped"/);
  assert.match(app, /\["Contacts created"/);
  assert.match(app, /\["Contacts reused"/);
  assert.match(app, /\["Conversations created"/);
  assert.match(app, /\["Conversations reused"/);
  assert.match(app, /summary\.cancelled/);
  assert.match(app, /Import cancelled/);
  assert.match(app, /batchesCompleted/);
  assert.match(app, /batchesTotal/);
  assert.match(styles, /\.import-chat-result-status/);
  assert.match(styles, /\.import-chat-action-buttons/);
});

test("Import Chat lists failed conversations and downloads only issue cases as CSV", () => {
  const helperStart = app.indexOf("function csvEscapeCell");
  const downloadStart = app.indexOf("function downloadImportChatIssues");
  const downloadEnd = app.indexOf("function showImportChatResult", downloadStart);
  assert.ok(helperStart >= 0 && helperStart < downloadStart);
  assert.ok(downloadStart >= 0 && downloadEnd > downloadStart);
  const downloadBody = app.slice(helperStart, downloadEnd);
  assert.match(app, /function importChatIssueRows/);
  assert.match(downloadBody, /helixcer-import-issues-.*\.csv/);
  assert.match(downloadBody, /text\/csv;charset=utf-8/);
  assert.match(downloadBody, /\["index", "phone", "external_id", "error"\]/);
  assert.match(downloadBody, /csvEscapeCell/);
  assert.doesNotMatch(downloadBody, /application\/json|JSON\.stringify|messagesImported|contactsCreated|conversationsCreated/);
  assert.match(app, /download-import-issues/);
  assert.match(app, /Download issues/);
  assert.match(app, /Failed conversations/);
  assert.match(styles, /\.import-chat-issues/);
  assert.match(styles, /\.import-chat-issues-list/);
});

test("Import Chat result stays in progress while batches are still running", () => {
  const titleStart = app.indexOf("function importChatResultTitle");
  const titleEnd = app.indexOf("function importChatIssueRows", titleStart);
  assert.ok(titleStart >= 0 && titleEnd > titleStart);
  const titleBody = app.slice(titleStart, titleEnd);
  assert.match(titleBody, /state\.importChat\.importing/);
  assert.match(titleBody, /Import in progress/);
  assert.match(titleBody, /Import finished/);
  assert.ok(titleBody.indexOf("Import in progress") < titleBody.indexOf("Import finished"));

  const showStart = app.indexOf("function showImportChatResult");
  const showEnd = app.indexOf("function cancelImportChat", showStart);
  assert.ok(showStart >= 0 && showEnd > showStart);
  const showBody = app.slice(showStart, showEnd);
  assert.match(showBody, /state\.importChat\.lastSummary = null/);
  assert.match(showBody, /Processed \$\{batchesDone\} of \$\{batchesTotal\} batches/);
  assert.match(showBody, /Completed \$\{batchesDone\} of \$\{batchesTotal\} batches/);

  const runStart = app.indexOf("async function runImportChat");
  const runEnd = app.indexOf("function toggleSidebarNavigation", runStart);
  assert.ok(runStart >= 0 && runEnd > runStart);
  const runBody = app.slice(runStart, runEnd);
  assert.match(runBody, /state\.importChat\.lastSummary = summary;\s*showImportChatResult\(summary\);\s*renderImportChatPage\(\);/);
  assert.match(runBody, /summary\.batchesCompleted = index \+ 1;\s*state\.importChat\.lastSummary = summary;\s*showImportChatResult\(summary\);/);
  assert.match(runBody, /state\.importChat\.importing = false;\s*if \(summary\.cancelled\)/);
});

test("Import Chat preserves Interakt delivered and read timestamps", () => {
  assert.match(app, /delivered_at_utc/);
  assert.match(app, /seen_at_utc/);
  assert.match(app, /normalizeMessageStatusHistory/);
  assert.match(app, /messageStatusHistoryTitle/);
  assert.match(app, /messageStatusHistoryEntries/);
  assert.match(app, /\["Seen", history\.readAt\]/);
  assert.match(app, /\["Delivered", history\.deliveredAt\]/);
  assert.match(app, /\$\{entry\.label\}:\\u00a0/);
});

test("outbound messages expose a status-history info popup with exact local timestamps", () => {
  assert.match(app, /message-status-info/);
  assert.match(app, /toggle-message-status-history/);
  assert.match(app, /function formatStatusHistoryTime/);
  assert.match(app, /function toggleMessageStatusHistory/);
  assert.match(app, /message-status-menu-label/);
  assert.match(app, /message-status-menu-time/);
  assert.match(styles, /\.message-status-info/);
  assert.match(styles, /\.message-status-menu-label[^}]*font-weight:\s*750/s);
  assert.match(styles, /\.message-status-menu-time[^}]*font-weight:\s*400/s);
  assert.match(styles, /\.message-status-menu-label[^}]*font-size:\s*10px/s);
  assert.match(styles, /\.message-status-menu-time[^}]*font-size:\s*10px/s);
  assert.match(styles, /\.message-status-menu-title[^}]*font-size:\s*8px/s);
  const start = app.indexOf("function formatStatusHistoryTime");
  const end = app.indexOf("function formatCalendarDate", start);
  const formatStatusHistoryTime = Function(`${app.slice(start, end)}\nreturn formatStatusHistoryTime;`)();
  assert.equal(formatStatusHistoryTime(new Date(2026, 9, 21, 13, 30, 45)), "21-Oct-2026 · 01:30:45 pm");
  assert.equal(formatStatusHistoryTime(new Date(2026, 0, 5, 0, 5, 9)), "05-Jan-2026 · 12:05:09 am");
  const entryEnd = app.indexOf("function messageStatusHistoryTitle");
  const resolveStart = app.indexOf("function resolveMessageStatusHistory");
  const normalizeStart = app.indexOf("function normalizeMessageStatusHistory");
  const normalizeEnd = app.indexOf("function resolveMessageStatusHistory", normalizeStart);
  const { entriesFor } = Function(`${app.slice(normalizeStart, normalizeEnd)}\n${app.slice(resolveStart, entryEnd)}\n${app.slice(start, end)}\nreturn { entriesFor: messageStatusHistoryEntries };`)();
  const rows = entriesFor({
    status: "delivered",
    timestamp: "2026-10-31T07:16:53.000Z",
    statusHistory: {
      sentAt: "2026-10-31T07:16:53.000Z",
      deliveredAt: "2026-10-31T07:16:54.000Z",
    },
  });
  assert.deepEqual(rows.map((row) => [row.label, row.when]), [
    ["Sent", formatStatusHistoryTime("2026-10-31T07:16:53.000Z")],
    ["Delivered", formatStatusHistoryTime("2026-10-31T07:16:54.000Z")],
  ]);
  assert.equal(rows.some((row) => row.label === "Seen"), false);
});

test("Campaign page supports create flow, contact/upload audiences, and expandable history", () => {
  assert.match(html, /data-route="campaigns"/);
  assert.match(html, />Campaign<\/span>/);
  assert.match(html, /id="campaignsRoute" data-route-panel="campaigns"/);
  assert.match(html, /id="campaignHistoryPanel"/);
  assert.match(html, /id="campaignCreatePanel"/);
  assert.match(html, /name="campaignAudience"/);
  assert.match(html, /name="campaignUploadMode"/);
  assert.match(html, /id="campaignContactList"/);
  assert.match(html, /id="campaignContactLoading"/);
  assert.match(styles, /\.campaign-contact-loading/);
  assert.match(styles, /\.campaign-contact-pagination\[hidden\]/);
  assert.match(styles, /\.campaign-contact-footer #campaignAddSelected[\s\S]*grid-column:\s*3/);
  assert.match(app, /campaignContactLoading/);
  assert.match(html, /id="campaignFieldMapping"/);
  assert.match(html, /id="campaignVariableFields"/);
  assert.match(html, /id="campaignChannelPicker"/);
  assert.match(html, /id="campaignAudienceInput"/);
  assert.match(html, /id="campaignAudienceTags"/);
  assert.match(html, /id="campaignChannelSearch"/);
  assert.match(html, /id="campaignMessagePreview"/);
  assert.match(html, /id="campaignContactPagination"/);
  assert.match(html, /id="campaignAddSelected"/);
  assert.match(html, /id="campaignContactSelectAll"/);
  assert.match(html, /id="campaignAudienceSearch"/);
  assert.match(html, /id="campaignTemplateToggle"/);
  assert.match(html, /campaign-contact-head/);
  assert.match(html, /campaign-audience-action-head/);
  assert.match(html, /campaign-filter-search/);
  assert.match(html, /data-action="campaign-clear-filters"/);
  assert.match(html, /data-action="campaign-clear-audience"/);
  assert.match(html, /data-campaign-filter="platforms"[\s\S]*data-campaign-filter="channels"/);
  assert.match(html, /data-campaign-filter="companies"/);
  assert.match(html, /data-campaign-filter="tags"/);
  assert.match(app, /campaigns: "Campaign"/);
  assert.match(app, /request\("\/api\/campaigns"\)/);
  assert.match(app, /request\("\/api\/campaigns", \{\s*method:\s*"POST"/);
  assert.match(app, /\/api\/campaigns\/template-media/);
  assert.match(app, /async function submitCampaign/);
  assert.match(app, /function renderCampaignHistory/);
  assert.match(app, /function filteredCampaignHistory/);
  assert.match(app, /function campaignHistoryChannelInfo/);
  assert.match(app, /function campaignHistoryChannelMarkup/);
  assert.match(app, /function clearCampaignHistoryFilters/);
  assert.match(styles, /\.campaign-history-channel/);
  assert.match(styles, /\.campaign-history-channel-logo/);
  assert.match(app, /function campaignChannelIdentifier/);
  assert.match(app, /function filteredCampaignContacts/);
  assert.match(app, /function renderCampaignMessagePreview/);
  assert.match(app, /function bindCampaignConstantAutoSelect/);
  assert.match(app, /function campaignSendConfirmationDetails/);
  assert.match(app, /"Send this campaign\?"/);
  assert.match(app, /\/\/ Cancel only closes the confirm dialog and keeps the draft inputs\/filters\.\s*if \(!confirmed\) return;/);
  assert.doesNotMatch(app, /if \(!confirmed\) \{\s*resetCampaignCreateForm\(\);\s*return;\s*\}/);
  assert.match(app, /function clearCampaignContactFilters/);
  assert.match(app, /function addSelectedContactsToCampaign/);
  assert.match(app, /function ensureCampaignContactCatalogue/);
  assert.match(app, /CAMPAIGN_CONTACT_PAGE_SIZE = 100/);
  assert.match(app, /CAMPAIGN_CATALOGUE_PAGE_SIZE = 200/);
  assert.match(app, /function campaignContactPlatformRows/);
  assert.match(app, /function filteredCampaignContactRows/);
  assert.match(app, /Add \$\{count\.toLocaleString\(\)\} Contact/);
  assert.match(app, /selected across all pages/);
  assert.match(app, /useCursor/);
  assert.match(html, />Platform</);
  assert.match(html, /data-campaign-history-filter="platforms"/);
  assert.match(html, /data-campaign-history-filter="channels"/);
  assert.match(html, /id="campaignHistoryCreatedFrom"/);
  assert.match(html, /id="campaignHistoryCreatedTo"/);
  assert.match(html, /id="campaignHistoryLoading"/);
  assert.match(html, /id="campaignHistoryPageSize"/);
  assert.match(html, /data-action="campaign-history-prev"/);
  assert.match(html, /data-action="campaign-history-next"/);
  assert.match(html, /data-action="campaign-clear-history-filters"/);
  assert.match(app, /data-action="campaign-recipient-prev"/);
  assert.match(app, /data-action="campaign-recipient-next"/);
  assert.match(app, /historyPageSize/);
  assert.match(app, /recipientPageSize/);
  assert.match(app, /function renderCampaignHistoryMultiFilters/);
  assert.match(app, /historyFilterQueries/);
  assert.match(app, /campaign-expand-label/);
  assert.match(styles, /\.campaign-contact-platform/);
  assert.match(styles, /\.campaign-history-loading/);
  assert.match(styles, /\.campaign-history-filters/);
  assert.match(styles, /\.campaign-history-footer/);
  assert.match(styles, /\.campaign-recipient-footer/);
  assert.match(styles, /\.campaign-expand-label/);
  assert.doesNotMatch(app, /MAX_CAMPAIGN_RECIPIENTS = 100/);
  assert.match(app, /requestConfirmation\(/);
  assert.match(app, /campaignSourceUsesContactField/);
  assert.match(html, /Select all filtered contacts/);
  assert.match(app, /function openCampaignTemplateMenu/);
  assert.match(app, /campaign-mapping-table/);
  assert.match(app, /Map CSV columns to contact fields/);
  assert.match(app, /data-campaign-csv-column/);
  assert.match(app, /function assignCampaignCsvColumnField/);
  assert.match(app, /Messaging ID \/ Phone is required/);
  assert.match(app, /includeEmpty:\s*true/);
  assert.match(app, /label: "Select…"/);
  assert.match(app, /value: "upload", label: "Upload file"/);
  assert.match(app, /source = source === "url" \? "url" : "upload"/);
  assert.match(app, /contact\$\{rows\.length === 1 \? "" : "s"\} ready\./);
  assert.match(app, /audienceSearch/);
  assert.doesNotMatch(app, /Shared across every recipient/);
  assert.doesNotMatch(app, /Mapped per recipient/);
  assert.doesNotMatch(app, /Showing the first/);
  assert.match(app, /type === "campaign\.updated"/);
  assert.match(html, /Existing chats keep their open or closed status/);
  assert.match(styles, /\.campaign-table/);
  assert.match(styles, /\.campaign-recipient-table/);
  assert.match(styles, /\.campaign-variable-row/);
  assert.match(styles, /\.campaign-audience-row/);
  assert.match(styles, /\.campaign-mapping-table/);
  assert.match(styles, /\.campaign-contact-footer/);
  assert.match(styles, /\.campaign-channel-option-copy\.is-inline/);
  assert.match(styles, /\.searchable-combobox-toggle/);
  assert.match(styles, /\.confirmation-note\.is-info/);
  assert.match(styles, /\.confirmation-modal\s*\{[^}]*max-height:\s*calc\(100dvh - 32px\)/);
  assert.match(styles, /\.confirmation-card\s*\{[^}]*display:\s*flex[^}]*overflow:\s*hidden/);
  assert.match(styles, /\.confirmation-note\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(styles, /\.confirmation-card > \.modal-actions/);
  assert.match(html, /id="campaignTemplateSearch"[^>]*type="text"/);
  assert.match(app, /inline: true/);
  assert.match(styles, /\.campaign-contact-footer\s*\{[\s\S]*margin-top:\s*14px/);
});

test("timeline events render opened, closed, and assigned divider text with date and time", () => {
  assert.match(app, /function createAssignmentEventRow/);
  assert.match(app, /className = "message-event-time"/);
  assert.match(app, /formatClock\(message\.timestamp\)/);
  assert.match(app, /Chat assigned to \$\{assignedName\}\./);
  assert.match(app, /Chat opened by \$\{actorName\}\./);
  assert.match(app, /Chat closed by \$\{actorName\}\./);
  assert.match(app, /!\s*\/\[\.!\?\]\$\/\.test\(text\)/);
  assert.match(app, /assignmentSilent/);
  assert.match(app, /notifyAssignmentToCurrentUser/);
  assert.match(app, /function applyLocalAssignment/);
  assert.match(app, /showAssignmentNotification/);
  assert.match(app, /result\?\.statusEvent/);
  assert.match(styles, /\.message-event\s*\{/);
  assert.match(styles, /\.message-event::before/);
  assert.match(styles, /\.message-event::after/);
  assert.match(styles, /border-top:\s*1px solid/);
  assert.doesNotMatch(styles, /\.message-event::before[\s\S]*?border-top:\s*1px dashed/);
  assert.match(styles, /\.message-event-copy\s*\{/);
  assert.match(styles, /\.message-event-text\s*\{[^}]*font-size:\s*10px/);
  assert.match(styles, /\.message-event-time\s*\{[^}]*font-size:\s*9px/);
  assert.doesNotMatch(styles, /\.message-event\s*\{[^}]*border-radius:\s*999px/);
  assert.doesNotMatch(styles, /\.message-event\s*\{[^}]*background:\s*linear-gradient/);
  const eventBody = app.slice(app.indexOf("function createAssignmentEventRow"), app.indexOf("function applyLocalAssignment"));
  assert.match(eventBody, /message-event/);
  assert.match(eventBody, /message-event-copy/);
  assert.match(eventBody, /message-event-text/);
  assert.match(eventBody, /message-event-time/);
  const assignedHandler = app.slice(app.indexOf('if (type === "conversation.assigned")'),
    app.indexOf('if (type === "conversation.updated"'));
  assert.match(assignedHandler, /if \(!event\.assignmentSilent\) notifyAssignmentToCurrentUser\(incoming\)/);
  const normalizeStart = app.indexOf("function normalizeMessage(raw)");
  const normalizeEnd = app.indexOf("function normalizeMessageStatusHistory");
  const normalizeBody = app.slice(normalizeStart, normalizeEnd);
  assert.match(normalizeBody, /raw\.direction === "internal"/);
  assert.match(normalizeBody, /assignedToName/);
  assert.match(normalizeBody, /actorName/);
});

test("Amazon Last inbound falls back to latest conversation time", () => {
  assert.match(app, /latestConversationAt/);
  assert.match(app, /latestConversationAt \? relativeTime\(latestConversationAt\) : "Waiting"/);
});
