'use strict';

const API_BASE = (document.querySelector('meta[name="helixcer-api-base"]')?.content || '').replace(/\/$/, '');
const state = {
  me: null,
  clients: [],
  detail: null,
  tab: 'clients',
  notifications: [],
  notificationWorkspaces: [],
  bills: {
    items: [],
    page: 1,
    pageSize: '100',
    total: 0,
    totalPages: 1,
    loading: false,
    clientIds: [],
    paymentStatuses: [],
    clientOptions: [],
    clientFilterReady: false,
    paymentFilterReady: false
  }
};
const $ = id => document.getElementById(id);

function showGate(message) {
  $('gate').hidden = false;
  $('shell').hidden = true;
  const alertBox = $('gateAlert');
  alertBox.hidden = !message;
  alertBox.textContent = message || '';
  $('signInLink').href = loginHref();
}

function showShell(me) {
  $('gate').hidden = true;
  $('shell').hidden = false;
  $('meEmail').textContent = me.user?.email || '';
}

const PAGES = {
  overview: { path: '/overview', title: 'Overview' },
  clients: { path: '/clients', title: 'Clients' },
  bills: { path: '/bills', title: 'Bills' },
  plans: { path: '/plans', title: 'Plans' },
  'billing-config': { path: '/billing-config', title: 'Billing Config' },
  'razorpay-config': { path: '/razorpay-config', title: 'Razorpay Config' },
  notifications: { path: '/notifications', title: 'Notification' },
  admins: { path: '/admins', title: 'Platform admin' }
};

function currentPath() {
  return String(location.pathname || '/').replace(/\/+$/, '') || '/';
}

function pageFromPath(pathname = currentPath()) {
  const path = String(pathname || '/').replace(/\/+$/, '') || '/';
  return Object.keys(PAGES).find(tab => PAGES[tab].path === path) || '';
}

function loginHref() {
  const url = new URL('/auth/google/start', API_BASE || location.origin);
  const tab = pageFromPath() || 'clients';
  url.searchParams.set('return_to', `${location.origin}${PAGES[tab].path}`);
  return url.toString();
}

async function api(path, options = {}) {
  const headers = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof payload.error === 'string'
      ? payload.error
      : payload.error?.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return payload;
}

function handleError(error) {
  if (error?.status === 401) {
    showGate('Your session expired. Sign in again to continue.');
    return;
  }
  toast(error?.message || 'Something went wrong.', true);
}

function toast(message, isError = false) {
  const element = document.createElement('div');
  element.className = `toast${isError ? ' is-error' : ''}`;
  element.textContent = message;
  $('toastRegion').append(element);
  setTimeout(() => element.remove(), isError ? 6000 : 3500);
}

function displayDate(value) {
  const text = String(value || '').trim();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dateOnly = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateOnly) return text;
  const month = monthNames[Number(dateOnly[2]) - 1];
  return month ? `${dateOnly[3]}-${month}-${dateOnly[1]}` : text;
}

function when(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 0) return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h ago`;
  if (seconds < 7 * 86400) return `${Math.round(seconds / 86400)}d ago`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function cell(text, className) {
  const element = document.createElement('td');
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function statusChip(status) {
  const chip = document.createElement('span');
  chip.className = `chip${status === 'suspended' ? ' is-suspended' : ''}`;
  chip.textContent = status || 'active';
  return chip;
}

async function withBusy(button, task) {
  if (button) button.disabled = true;
  try { return await task(); }
  finally { if (button) button.disabled = false; }
}

function setButtonBusy(button, busy, label = '') {
  if (!button) return;
  if (!button.dataset.idleLabel) button.dataset.idleLabel = button.textContent || label || 'Continue';
  const text = label || button.dataset.idleLabel || 'Continue';
  button.disabled = Boolean(busy);
  button.classList.toggle('is-busy', Boolean(busy));
  button.setAttribute('aria-busy', busy ? 'true' : 'false');
  button.replaceChildren();
  if (busy) {
    const spinner = document.createElement('span');
    spinner.className = 'button-spinner';
    spinner.setAttribute('aria-hidden', 'true');
    button.append(spinner, document.createTextNode(text));
  } else {
    button.textContent = text;
    delete button.dataset.idleLabel;
  }
}

/* Navigation */
document.querySelectorAll('[data-tab]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    setTab(link.dataset.tab);
  });
});

window.addEventListener('popstate', () => {
  if ($('shell').hidden) return;
  setTab(pageFromPath() || 'clients', { historyMode: 'none' });
});

function setTab(tab, { historyMode = 'push' } = {}) {
  if (!PAGES[tab]) tab = 'clients';
  state.tab = tab;
  document.title = `${PAGES[tab].title} · Helixcer Admin`;
  document.querySelectorAll('[data-tab]').forEach(link => {
    const active = link.dataset.tab === tab;
    link.classList.toggle('is-active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-panel]').forEach(panel => {
    panel.hidden = panel.dataset.panel !== tab;
  });
  const next = PAGES[tab].path;
  if (currentPath() !== next) {
    const url = `${next}${location.search}`;
    if (historyMode === 'push') history.pushState({ tab }, '', url);
    else if (historyMode === 'replace') history.replaceState({ tab }, '', url);
  } else if (historyMode === 'replace') {
    history.replaceState({ tab }, '', `${next}${location.search}`);
  }
  if (tab === 'overview') loadOverview();
  if (tab === 'admins') loadAdmins();
  if (tab === 'clients') loadClients();
  if (tab === 'bills') loadBillsPage();
  if (tab === 'notifications') loadNotifications();
  if (tab === 'plans') loadPlans();
  if (tab === 'billing-config') loadBillingConfig();
  if (tab === 'razorpay-config') loadRazorpayConfig();
}

/* Overview */
async function loadOverview() {
  try {
    const data = await api('/api/platform/overview');
    const stats = [
      ['Clients', data.stats.clients, `${data.stats.activeClients} active · ${data.stats.suspendedClients} suspended`],
      ['New clients', data.stats.newClients, 'in the last 30 days'],
      ['Members', data.stats.members, 'across client workspaces'],
      ['Channels', data.stats.channels, 'connected by clients'],
      ['Conversations', data.stats.conversations, 'across client workspaces']
    ];
    $('stats').replaceChildren(...stats.map(([label, value, hint]) => {
      const card = document.createElement('div');
      card.className = 'stat';
      const name = document.createElement('span');
      name.textContent = label;
      const count = document.createElement('strong');
      count.textContent = String(value);
      const note = document.createElement('small');
      note.textContent = hint;
      card.append(name, count, note);
      return card;
    }));
    const rows = $('recentRows');
    rows.replaceChildren();
    (data.recent || []).forEach(item => {
      const row = document.createElement('tr');
      const company = cell(item.name, 'name');
      const identifier = document.createElement('span');
      identifier.className = 'sub';
      identifier.textContent = item.workspaceId;
      company.append(identifier);
      const owner = cell(item.owner.email || '—');
      const status = document.createElement('td');
      status.append(statusChip(item.status));
      row.append(company, owner, status, cell(when(item.createdAt)));
      row.className = 'is-clickable';
      row.addEventListener('click', () => openClient(item.workspaceId));
      rows.append(row);
    });
  } catch (error) {
    handleError(error);
  }
}

/* Clients */
let searchTimer;
$('search').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadClients, 250);
});
$('statusFilter').addEventListener('change', loadClients);

async function loadClients() {
  try {
    const params = new URLSearchParams();
    const query = $('search').value.trim();
    const status = $('statusFilter').value;
    if (query) params.set('q', query);
    if (status) params.set('status', status);
    const suffix = params.toString() ? `?${params}` : '';
    const data = await api(`/api/platform/clients${suffix}`);
    state.clients = data.items || [];
    renderClients();
  } catch (error) {
    handleError(error);
  }
}

function renderClients() {
  const rows = $('clientRows');
  rows.replaceChildren();
  $('clientsEmpty').hidden = state.clients.length > 0;
  state.clients.forEach(item => {
    const row = document.createElement('tr');
    const company = cell(item.name, 'name');
    const identifier = document.createElement('span');
    identifier.className = 'sub';
    identifier.textContent = item.workspaceId;
    company.append(identifier);
    if (item.kind === 'internal') {
      const badge = document.createElement('span');
      badge.className = 'chip is-internal';
      badge.textContent = 'Internal';
      company.append(badge);
    }
    const planLine = planSummary(item.plan, item.kind);
    if (planLine) {
      const plan = document.createElement('span');
      plan.className = 'sub';
      plan.textContent = planLine;
      company.append(plan);
    }
    const owner = cell(item.owner.email || '—');
    if (item.owner.displayName) {
      const name = document.createElement('span');
      name.className = 'sub';
      name.textContent = item.owner.displayName;
      owner.append(name);
    }
    const status = document.createElement('td');
    status.append(statusChip(item.status));
    const members = cell(String(item.counts.members), 'num');
    const channels = cell(String(item.counts.channels), 'num');
    const chats = cell(String(item.counts.conversations), 'num');
    const activity = cell(when(item.lastActivity));
    const actions = document.createElement('td');
    actions.className = 'row-actions';
    const manage = document.createElement('button');
    manage.type = 'button';
    manage.className = 'button button-secondary mini';
    manage.textContent = 'Manage';
    manage.addEventListener('click', () => openClient(item.workspaceId));
    actions.append(manage);
    row.append(company, owner, status, members, channels, chats, activity, actions);
    rows.append(row);
  });
}

$('newClient').addEventListener('click', () => {
  $('createForm').reset();
  $('createFields').hidden = false;
  $('createResult').hidden = true;
  $('createSubmit').hidden = false;
  $('createDialog').showModal();
});

$('createForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = $('createSubmit');
  await withBusy(button, async () => {
    try {
      const values = Object.fromEntries(new FormData(form).entries());
      const result = await api('/api/platform/clients', { method: 'POST', body: values });
      $('createFields').hidden = true;
      $('createResult').hidden = false;
      $('createSubmit').hidden = true;
      const message = $('createResult').querySelector('p');
      $('createResult').querySelector('.copy-row').hidden = false;
      $('createInviteUrl').value = result.inviteUrl;
      message.textContent = 'Copy this sign-in link and send it to the owner. It opens this workspace and expires in 7 days.';
      toast('Client workspace created.');
      await Promise.all([loadClients(), loadOverview()]);
    } catch (error) {
      handleError(error);
    }
  });
});

/* Client detail */
async function openClient(workspaceId) {
  try {
    if (!state.plansLoaded) await loadPlans();
    const data = await api(`/api/platform/clients/${encodeURIComponent(workspaceId)}`);
    state.detail = data;
    renderDetail(data);
    clearDetailError();
    $('deleteConfirm').value = '';
    $('inviteResult').hidden = true;
    $('inviteForm').reset();
    $('clientDialog').showModal();
  } catch (error) {
    handleError(error);
  }
}

async function reloadDetail() {
  if (!state.detail) return;
  const data = await api(`/api/platform/clients/${encodeURIComponent(state.detail.item.workspaceId)}`);
  state.detail = data;
  renderDetail(data);
}

function renderDetail(data) {
  const item = data.item;
  const isInternal = item.kind === 'internal';
  $('clientTitle').textContent = item.name;
  $('clientSlug').textContent = isInternal ? `${item.slug} · internal workspace` : item.slug;
  const chip = $('clientStatusChip');
  chip.textContent = item.status;
  chip.className = `chip${item.status === 'suspended' ? ' is-suspended' : ''}`;
  const form = $('clientForm');
  form.querySelector('select[name="status"]').closest('.field').hidden = isInternal;
  $('clientDialog').querySelector('.danger-zone').hidden = isInternal;
  form.name.value = item.name;
  form.status.value = item.status;
  form.registeredName.value = item.profile.registeredName;
  form.gstin.value = item.profile.gstin;
  form.addressLine1.value = item.profile.addressLine1;
  form.addressLine2.value = item.profile.addressLine2;
  form.city.value = item.profile.city;
  form.state.value = item.profile.state;
  form.postalCode.value = item.profile.postalCode;
  form.country.value = item.profile.country;
  form.taxDetails.value = item.profile.taxDetails;
  form.notes.value = item.notes;
  renderClientPlan(data);
  renderMembers(data.members || []);
  renderPendingInvites(data.invitations || []);
}

function renderMembers(members) {
  const list = $('memberRows');
  list.replaceChildren();
  if (!members.length) {
    const empty = document.createElement('li');
    empty.className = 'copy';
    empty.textContent = 'No members yet.';
    list.append(empty);
    return;
  }
  const workspaceId = state.detail.item.workspaceId;
  members.forEach(member => {
    const row = document.createElement('li');
    row.className = 'member-item';
    const identity = document.createElement('div');
    identity.className = 'member-id';
    const name = document.createElement('strong');
    name.textContent = member.displayName || member.email;
    const email = document.createElement('small');
    email.textContent = `${member.email} · ${member.status}`;
    identity.append(name, email);
    const controls = document.createElement('div');
    controls.className = 'member-controls';

    const role = document.createElement('select');
    role.className = 'input select';
    ['owner', 'admin', 'agent'].forEach(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value.charAt(0).toUpperCase() + value.slice(1);
      option.selected = member.role === value;
      role.append(option);
    });
    role.addEventListener('change', () => patchMember(workspaceId, member.membershipId, { role: role.value }));

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'button button-secondary mini';
    toggle.textContent = member.status === 'active' ? 'Disable' : 'Enable';
    toggle.addEventListener('click', () => patchMember(workspaceId, member.membershipId, {
      status: member.status === 'active' ? 'disabled' : 'active'
    }));

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'button button-quiet mini';
    remove.textContent = 'Remove';
    remove.addEventListener('click', () => removeMember(workspaceId, member));

    controls.append(role, toggle, remove);
    row.append(identity, controls);
    list.append(row);
  });
}

function renderPendingInvites(invitations) {
  const container = $('pendingInvites');
  container.replaceChildren();
  const workspaceId = state.detail.item.workspaceId;
  invitations.forEach(invite => {
    const row = document.createElement('div');
    row.className = 'pending-item';
    const label = document.createElement('span');
    label.textContent = `${invite.email} · ${invite.role} · expires ${when(invite.expiresAt)}`;
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'button button-quiet mini';
    cancel.textContent = 'Cancel invite';
    cancel.addEventListener('click', async () => {
      await withBusy(cancel, async () => {
        try {
          await api(`/api/platform/clients/${encodeURIComponent(workspaceId)}/invitations/${encodeURIComponent(invite.invitationId)}`, { method: 'DELETE' });
          toast('Invitation cancelled.');
          await reloadDetail();
        } catch (error) { handleError(error); }
      });
    });
    row.append(label, cancel);
    container.append(row);
  });
}

async function patchMember(workspaceId, membershipId, body) {
  try {
    const result = await api(`/api/platform/clients/${encodeURIComponent(workspaceId)}/members/${encodeURIComponent(membershipId)}`, {
      method: 'PATCH', body
    });
    toast(result.item?.status === 'disabled' ? 'Member disabled and signed out.' : 'Member updated.');
    clearDetailError();
    await reloadDetail();
    await loadClients();
  } catch (error) {
    showDetailError(error.message);
    await reloadDetail();
  }
}

function showDetailError(message) {
  const element = $('memberError');
  element.textContent = message;
  element.hidden = false;
}

function clearDetailError() {
  $('memberError').hidden = true;
}

async function removeMember(workspaceId, member) {
  if (!confirm(`Remove ${member.email} from this workspace?`)) return;
  try {
    await api(`/api/platform/clients/${encodeURIComponent(workspaceId)}/members/${encodeURIComponent(member.membershipId)}`, { method: 'DELETE' });
    toast('Member removed.');
    clearDetailError();
    await reloadDetail();
    await loadClients();
  } catch (error) {
    showDetailError(error.message);
  }
}

$('clientForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector('button[type="submit"]');
  await withBusy(button, async () => {
    try {
      const result = await api(`/api/platform/clients/${encodeURIComponent(state.detail.item.workspaceId)}`, {
        method: 'PATCH', body: values
      });
      toast(result.suspended ? 'Client suspended. Active sessions were signed out.' : 'Changes saved.');
      await reloadDetail();
      await Promise.all([loadClients(), loadOverview()]);
    } catch (error) {
      handleError(error);
    }
  });
});

$('inviteForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector('button[type="submit"]');
  await withBusy(button, async () => {
    try {
      const result = await api(`/api/platform/clients/${encodeURIComponent(state.detail.item.workspaceId)}/invitations`, {
        method: 'POST', body: values
      });
      $('memberInviteUrl').value = result.inviteUrl;
      $('inviteResult').hidden = false;
      toast('Invitation created. Copy the link for the teammate.');
      form.reset();
      await reloadDetail();
    } catch (error) {
      handleError(error);
    }
  });
});

$('deleteClient').addEventListener('click', async () => {
  const item = state.detail?.item;
  if (!item) return;
  const confirmation = $('deleteConfirm').value.trim();
  if (confirmation !== item.slug) {
    toast(`Type "${item.slug}" to confirm deletion.`, true);
    return;
  }
  if (!confirm(`Permanently delete ${item.name}? All members, channels, conversations and messages will be removed.`)) return;
  await withBusy($('deleteClient'), async () => {
    try {
      await api(`/api/platform/clients/${encodeURIComponent(item.workspaceId)}`, {
        method: 'DELETE', body: { confirmSlug: confirmation }
      });
      $('clientDialog').close();
      state.detail = null;
      toast('Workspace permanently deleted.');
      await Promise.all([loadClients(), loadOverview()]);
    } catch (error) {
      handleError(error);
    }
  });
});

/* Notifications */
function audienceLabel(item) {
  if (item.audience === 'workspace') return `Workspace · ${item.workspaceId || '—'}`;
  if (item.audience === 'email') {
    return item.workspaceId
      ? `Email · ${item.targetEmail} · ${item.workspaceId}`
      : `Email · ${item.targetEmail || '—'}`;
  }
  return 'All active users';
}

function syncNotificationAudienceFields() {
  const audience = $('notificationAudience')?.value || 'all';
  const workspaceField = $('notificationWorkspaceField');
  const emailField = $('notificationEmailField');
  if (workspaceField) workspaceField.hidden = audience === 'all';
  if (emailField) emailField.hidden = audience !== 'email';
  const workspace = $('notificationWorkspace');
  if (workspace) workspace.required = audience === 'workspace';
  const email = $('notificationEmail');
  if (email) email.required = audience === 'email';
}

async function ensureNotificationWorkspaces() {
  if (state.notificationWorkspaces.length) return state.notificationWorkspaces;
  const data = await api('/api/platform/clients');
  state.notificationWorkspaces = data.items || [];
  const select = $('notificationWorkspace');
  if (!select) return state.notificationWorkspaces;
  select.replaceChildren();
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = 'Select workspace';
  select.append(blank);
  state.notificationWorkspaces.forEach(item => {
    const option = document.createElement('option');
    option.value = item.workspaceId;
    option.textContent = `${item.name} (${item.slug})`;
    select.append(option);
  });
  return state.notificationWorkspaces;
}

async function loadNotifications() {
  try {
    await ensureNotificationWorkspaces();
    syncNotificationAudienceFields();
    const data = await api('/api/platform/notifications');
    state.notifications = data.items || [];
    const rows = $('notificationRows');
    rows.replaceChildren();
    $('notificationsEmpty').hidden = state.notifications.length > 0;
    state.notifications.forEach(item => {
      const row = document.createElement('tr');
      const title = cell(item.title, 'name');
      const preview = document.createElement('span');
      preview.className = 'sub';
      preview.textContent = item.body;
      title.append(preview);
      row.append(title);
      row.append(cell(audienceLabel(item)));
      const status = document.createElement('td');
      const chip = document.createElement('span');
      chip.className = `chip${item.status === 'sent' ? '' : ' is-muted'}`;
      chip.textContent = item.status;
      status.append(chip);
      row.append(status);
      row.append(cell(String(item.recipientCount || 0), 'num'));
      row.append(cell(when(item.sentAt || item.createdAt)));
      const actions = document.createElement('td');
      actions.className = 'row-actions';
      if (item.status !== 'sent') {
        const push = document.createElement('button');
        push.type = 'button';
        push.className = 'button button-primary mini';
        push.textContent = 'Push';
        push.addEventListener('click', () => pushNotification(item));
        actions.append(push);
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'button button-quiet mini';
      remove.textContent = 'Delete';
      remove.addEventListener('click', () => deleteNotification(item));
      actions.append(remove);
      row.append(actions);
      rows.append(row);
    });
  } catch (error) {
    handleError(error);
  }
}

async function pushNotification(item) {
  if (!confirm(`Push “${item.title}” to matching users now?`)) return;
  try {
    const result = await api(`/api/platform/notifications/${encodeURIComponent(item.notificationId)}/send`, {
      method: 'POST', body: {}
    });
    toast(`Pushed to ${result.recipientCount || 0} recipient(s).`);
    await loadNotifications();
  } catch (error) {
    handleError(error);
  }
}

async function deleteNotification(item) {
  if (!confirm(`Delete notification “${item.title}”?`)) return;
  try {
    await api(`/api/platform/notifications/${encodeURIComponent(item.notificationId)}`, { method: 'DELETE' });
    toast('Notification deleted.');
    await loadNotifications();
  } catch (error) {
    handleError(error);
  }
}

$('notificationAudience')?.addEventListener('change', syncNotificationAudienceFields);

$('notificationForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitter = event.submitter;
  const intent = submitter?.value || 'draft';
  const values = Object.fromEntries(new FormData(form).entries());
  const payload = {
    title: values.title,
    body: values.body,
    linkUrl: values.linkUrl || '',
    audience: values.audience || 'all',
    workspaceId: values.workspaceId || '',
    targetEmail: values.targetEmail || '',
    send: intent === 'send'
  };
  if (payload.audience === 'all') {
    payload.workspaceId = '';
    payload.targetEmail = '';
  }
  if (payload.audience === 'workspace') payload.targetEmail = '';
  await withBusy(submitter, async () => {
    try {
      const result = await api('/api/platform/notifications', { method: 'POST', body: payload });
      toast(result.item?.status === 'sent'
        ? `Notification pushed to ${result.recipientCount || result.item?.recipientCount || 0} recipient(s).`
        : 'Draft saved.');
      form.reset();
      syncNotificationAudienceFields();
      await loadNotifications();
    } catch (error) {
      handleError(error);
    }
  });
});

/* Platform admins */
async function loadAdmins() {
  try {
    const data = await api('/api/platform/admins');
    const rows = $('adminRows');
    rows.replaceChildren();
    (data.items || []).forEach(admin => {
      const row = document.createElement('tr');
      row.append(cell(admin.email, 'name'));
      const status = document.createElement('td');
      const chip = document.createElement('span');
      chip.className = `chip${admin.status === 'active' ? '' : ' is-muted'}`;
      chip.textContent = admin.status;
      status.append(chip);
      row.append(status);
      row.append(cell(admin.isBootstrap ? 'Bootstrap owner' : admin.hasAccount ? 'Google account' : 'Invited — no account yet'));
      const actions = document.createElement('td');
      actions.className = 'row-actions';
      if (!admin.isBootstrap) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'button button-quiet mini';
        remove.textContent = 'Remove access';
        remove.addEventListener('click', () => removeAdmin(admin));
        actions.append(remove);
      }
      row.append(actions);
      rows.append(row);
    });
  } catch (error) {
    handleError(error);
  }
}

$('adminForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form).entries());
  const button = form.querySelector('button[type="submit"]');
  await withBusy(button, async () => {
    try {
      const result = await api('/api/platform/admins', { method: 'POST', body: values });
      $('adminInvite').hidden = !result.inviteUrl;
      if (result.inviteUrl) $('adminInviteUrl').value = result.inviteUrl;
      toast(result.inviteUrl ? 'Platform admin added. Send them the invite link.' : 'Platform admin added.');
      form.reset();
      await loadAdmins();
    } catch (error) {
      handleError(error);
    }
  });
});

async function removeAdmin(admin) {
  if (!confirm(`Remove platform administrator access for ${admin.email}?`)) return;
  try {
    await api(`/api/platform/admins/${encodeURIComponent(admin.adminId)}`, { method: 'DELETE' });
    toast('Platform administrator removed.');
    await loadAdmins();
  } catch (error) {
    handleError(error);
  }
}

/* Shared behaviour */
document.addEventListener('click', event => {
  const close = event.target.closest('[data-close]');
  if (close) {
    const dialog = document.getElementById(close.dataset.close);
    if (dialog) dialog.close();
  }
  const copy = event.target.closest('[data-copy]');
  if (copy) {
    const input = document.getElementById(copy.dataset.copy);
    if (!input) return;
    const text = input.value;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => toast('Copied.')).catch(() => fallbackCopy(input));
    } else {
      fallbackCopy(input);
    }
  }
});

function fallbackCopy(input) {
  input.focus();
  input.select();
  try {
    document.execCommand('copy');
    toast('Copied.');
  } catch {
    toast('Select the link and copy it manually.', true);
  }
}

$('signOut').addEventListener('click', async () => {
  try { await api('/api/logout', { method: 'POST', body: {} }); } catch { /* sign out locally anyway */ }
  showGate('You have been signed out.');
});

const PLAN_FEATURES = [
  ['chat', 'Chat'],
  ['contacts', 'Contacts'],
  ['campaigns', 'Campaigns'],
  ['channels', 'Channels'],
  ['templates', 'WhatsApp templates'],
  ['payments', 'WhatsApp payments'],
  ['importChat', 'Import chat'],
  ['integrations', 'Integrations'],
  ['api', 'Developer API'],
  ['team', 'Team'],
  ['automation', 'Automation'],
  ['customAutomations', 'Custom automations']
];
const PLAN_LIMITS = [
  ['members', 'Team members'],
  ['channels', 'Channels'],
  ['contacts', 'Contacts'],
  ['campaigns', 'Campaigns'],
  ['customAutomations', 'Custom automations']
];

function planSummary(plan, kind) {
  if (kind === 'client' && !plan?.currentName) {
    if (plan?.expiredOn) return `${plan.expiredName} ended ${plan.expiredOn} · blocked`;
    if (plan?.scheduledName) return `Blocked until ${plan.scheduledFrom} · ${plan.scheduledName}`;
    return 'No plan · blocked';
  }
  if (!plan) return '';
  const current = plan.currentThrough ? `${plan.currentName} through ${plan.currentThrough}` : plan.currentName;
  if (current && plan.scheduledName) return `${current} · ${plan.scheduledName} from ${plan.scheduledFrom}`;
  if (current) return current;
  if (plan.scheduledName) return `${plan.scheduledName} from ${plan.scheduledFrom}`;
  return '';
}

function indiaDate(offsetDays = 0) {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date());
  const [year, month, day] = today.split('-').map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + offsetDays));
  return next.toISOString().slice(0, 10);
}

function buildPlanFields() {
  const features = $('planFeatures');
  const limits = $('planLimits');
  if (!features || features.childElementCount) return;
  PLAN_FEATURES.forEach(([key, label]) => {
    const field = document.createElement('label');
    field.className = 'plan-check';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = `feature-${key}`;
    input.checked = true;
    field.append(input, document.createTextNode(label));
    features.append(field);
  });
  PLAN_LIMITS.forEach(([key, label]) => {
    const field = document.createElement('label');
    field.className = 'field';
    field.append(document.createTextNode(label));
    const input = document.createElement('input');
    input.className = 'input';
    input.name = `limit-${key}`;
    input.type = 'number';
    input.min = '0';
    input.step = '1';
    input.placeholder = 'No limit';
    field.append(input);
    limits.append(field);
  });
}

function roundRupee(paise) {
  return Math.round((Number(paise) || 0) / 100) * 100;
}

function planMoney(baseAmount, taxPercent) {
  const base = roundRupee(Math.round((Number(baseAmount) || 0) * 100));
  const rate = Math.round((Number(taxPercent) || 0) * 100);
  const tax = Math.round(base * rate / 10000);
  const format = (paise) => `${Math.floor(paise / 100)}.${String(paise % 100).padStart(2, '0')}`;
  return { taxAmount: format(tax), totalAmount: format(base + tax) };
}

function periodAmount(monthly, months, discountPercent) {
  const paise = roundRupee(Math.round((Number(monthly) || 0) * 100));
  const discount = Math.round((Number(discountPercent) || 0) * 100);
  const base = roundRupee(paise * months * (10000 - Math.min(10000, Math.max(0, discount))) / 10000);
  const perMonth = roundRupee(base / months);
  const rupees = (value) => String(value / 100);
  return { amount: rupees(base), perMonth: rupees(perMonth) };
}

function refreshPlanPrice() {
  const form = $('planForm');
  if (!form) return;
  const price = planMoney(form.baseAmount.value, form.taxPercent.value);
  form.taxAmount.value = price.taxAmount;
  form.totalAmount.value = price.totalAmount;
  const preview = $('planPeriodPreview');
  if (form.monthlyBillingDescription) form.monthlyBillingDescription.disabled = !form.offerMonthly?.checked;
  if (form.quarterlyDiscount) form.quarterlyDiscount.disabled = !form.offerQuarterly?.checked;
  if (form.quarterlyBillingDescription) form.quarterlyBillingDescription.disabled = !form.offerQuarterly?.checked;
  if (form.halfYearlyDiscount) form.halfYearlyDiscount.disabled = !form.offerHalfYearly?.checked;
  if (form.halfYearlyBillingDescription) form.halfYearlyBillingDescription.disabled = !form.offerHalfYearly?.checked;
  if (form.yearlyDiscount) form.yearlyDiscount.disabled = !form.offerYearly?.checked;
  if (form.yearlyBillingDescription) form.yearlyBillingDescription.disabled = !form.offerYearly?.checked;
  if (!preview) return;
  const parts = [];
  if (form.offerMonthly?.checked) parts.push(`Monthly ₹${form.baseAmount.value || '0'}`);
  if (form.offerQuarterly?.checked) {
    const quarterly = periodAmount(form.baseAmount.value, 3, form.quarterlyDiscount.value);
    parts.push(`Quarterly ₹${quarterly.amount} (₹${quarterly.perMonth} / month)`);
  }
  if (form.offerHalfYearly?.checked) {
    const halfYearly = periodAmount(form.baseAmount.value, 6, form.halfYearlyDiscount.value);
    parts.push(`Half yearly ₹${halfYearly.amount} (₹${halfYearly.perMonth} / month)`);
  }
  if (form.offerYearly?.checked) {
    const yearly = periodAmount(form.baseAmount.value, 12, form.yearlyDiscount.value);
    parts.push(`Yearly ₹${yearly.amount} (₹${yearly.perMonth} / month)`);
  }
  preview.hidden = parts.length === 0;
  preview.textContent = parts.length ? `${parts.join('. ')}. Tax is added on top.` : '';
}

function readPlanForm() {
  const form = $('planForm');
  const features = {};
  PLAN_FEATURES.forEach(([key]) => { features[key] = form.querySelector(`[name="feature-${key}"]`).checked; });
  const limits = {};
  PLAN_LIMITS.forEach(([key]) => {
    const value = form.querySelector(`[name="limit-${key}"]`).value.trim();
    if (value !== '') limits[key] = Number(value);
  });
  refreshPlanPrice();
  return {
    name: form.name.value.trim(),
    description: form.description.value.trim(),
    hsnSac: form.hsnSac.value.trim(),
    status: form.status.value,
    notes: form.notes.value.trim(),
    baseAmount: form.baseAmount.value,
    taxPercent: form.taxPercent.value,
    validityDays: form.validityDays.value.trim(),
    offerMonthly: Boolean(form.offerMonthly.checked),
    offerQuarterly: Boolean(form.offerQuarterly.checked),
    offerHalfYearly: Boolean(form.offerHalfYearly.checked),
    offerYearly: Boolean(form.offerYearly.checked),
    quarterlyDiscount: form.quarterlyDiscount.value,
    halfYearlyDiscount: form.halfYearlyDiscount.value,
    yearlyDiscount: form.yearlyDiscount.value,
    monthlyBillingDescription: form.monthlyBillingDescription.value.trim(),
    quarterlyBillingDescription: form.quarterlyBillingDescription.value.trim(),
    halfYearlyBillingDescription: form.halfYearlyBillingDescription.value.trim(),
    yearlyBillingDescription: form.yearlyBillingDescription.value.trim(),
    features,
    limits
  };
}

function fillPlanForm(plan) {
  const form = $('planForm');
  form.name.value = plan?.name || '';
  form.description.value = plan?.description || '';
  form.hsnSac.value = plan?.hsnSac || '';
  form.status.value = plan?.status || 'active';
  form.notes.value = plan?.notes || '';
  PLAN_FEATURES.forEach(([key]) => {
    form.querySelector(`[name="feature-${key}"]`).checked = plan ? plan.features[key] !== false : true;
  });
  PLAN_LIMITS.forEach(([key]) => {
    const value = plan?.limits?.[key];
    form.querySelector(`[name="limit-${key}"]`).value = value === undefined || value === null ? '' : String(value);
  });
  form.baseAmount.value = plan?.price?.baseAmount || '0.00';
  form.taxPercent.value = plan?.price?.taxPercent || '0.00';
  form.validityDays.value = plan?.validityDays ? String(plan.validityDays) : '';
  const periods = plan?.periods || [];
  const monthly = periods.find(item => item.key === 'monthly');
  const quarterly = periods.find(item => item.key === 'quarterly');
  const halfYearly = periods.find(item => item.key === 'halfyearly');
  const yearly = periods.find(item => item.key === 'yearly');
  form.offerMonthly.checked = periods.some(item => item.key === 'monthly');
  form.monthlyBillingDescription.value = monthly?.billingDescription || '';
  form.quarterlyBillingDescription.value = quarterly?.billingDescription || '';
  form.halfYearlyBillingDescription.value = halfYearly?.billingDescription || '';
  form.yearlyBillingDescription.value = yearly?.billingDescription || '';
  form.offerQuarterly.checked = Boolean(quarterly);
  form.offerHalfYearly.checked = Boolean(halfYearly);
  form.offerYearly.checked = Boolean(yearly);
  form.quarterlyDiscount.value = quarterly?.discountPercent || '0';
  form.halfYearlyDiscount.value = halfYearly?.discountPercent || '0';
  form.yearlyDiscount.value = yearly?.discountPercent || '0';
  refreshPlanPrice();
  state.editingPlanId = plan?.planId || '';
  $('planSave').textContent = plan ? 'Save plan' : 'Add plan';
}

function enabledFeatureLabels(features) {
  return PLAN_FEATURES.filter(([key]) => features?.[key] !== false).map(([, label]) => label).join(', ') || 'None';
}

function limitLabels(limits) {
  const parts = PLAN_LIMITS
    .filter(([key]) => limits?.[key] !== undefined && limits?.[key] !== null)
    .map(([key, label]) => `${label} ${limits[key]}`);
  return parts.join(' · ') || 'No limits';
}

async function loadPlans() {
  buildPlanFields();
  try {
    const data = await api('/api/platform/plans');
    state.plans = data.items || [];
    state.plansLoaded = true;
    renderPlans();
  } catch (error) {
    handleError(error);
  }
}

function renderPlans() {
  const rows = $('planRows');
  rows.replaceChildren();
  $('plansEmpty').hidden = state.plans.length > 0;
  state.plans.forEach((plan, index) => {
    const row = document.createElement('tr');
    const status = document.createElement('td');
    const chip = document.createElement('span');
    chip.className = `chip${plan.status === 'inactive' ? ' is-muted' : ''}`;
    chip.textContent = plan.status;
    status.append(chip);
    const actions = document.createElement('td');
    actions.className = 'row-actions';
    const up = document.createElement('button');
    up.type = 'button';
    up.className = 'button button-quiet mini';
    up.textContent = 'Up';
    up.disabled = index === 0;
    up.setAttribute('aria-label', `Move ${plan.name} up`);
    up.addEventListener('click', () => movePlanRow(plan, 'up'));
    const down = document.createElement('button');
    down.type = 'button';
    down.className = 'button button-quiet mini';
    down.textContent = 'Down';
    down.disabled = index === state.plans.length - 1;
    down.setAttribute('aria-label', `Move ${plan.name} down`);
    down.addEventListener('click', () => movePlanRow(plan, 'down'));
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'button button-secondary mini';
    edit.textContent = 'Edit';
    edit.addEventListener('click', () => fillPlanForm(plan));
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'button button-quiet mini';
    toggle.textContent = plan.status === 'active' ? 'Inactivate' : 'Activate';
    toggle.addEventListener('click', () => setPlanStatus(plan, plan.status === 'active' ? 'inactive' : 'active'));
    actions.append(up, down, edit, toggle);
    const amount = document.createElement('td');
    const offered = plan.periods || [];
    const shown = offered.find(item => item.key === 'monthly') || offered[0];
    amount.textContent = shown
      ? `₹${shown.price?.baseAmount || plan.price?.baseAmount || '0.00'}${shown.suffix ? ` / ${shown.suffix}` : ''}`
      : `₹${plan.price?.totalAmount || '0.00'}`;
    const taxNote = document.createElement('span');
    taxNote.className = 'sub';
    taxNote.textContent = `Base ₹${plan.price?.baseAmount || '0.00'} · Tax ${plan.price?.taxPercent || '0.00'}%`;
    amount.append(taxNote);
    const validity = document.createElement('td');
    validity.textContent = plan.validityDays ? 'Expires' : 'Does not expire';
    const planName = document.createElement('td');
    planName.className = 'name';
    planName.append(document.createTextNode(plan.name));
    if (plan.description) {
      const sub = document.createElement('span');
      sub.className = 'sub';
      sub.textContent = plan.description;
      planName.append(sub);
    }
    if (plan.hsnSac) {
      const sub = document.createElement('span');
      sub.className = 'sub';
      sub.textContent = `SAC ${plan.hsnSac}`;
      planName.append(sub);
    }
    row.append(planName, status, amount, validity, cell(enabledFeatureLabels(plan.features)), cell(limitLabels(plan.limits)), actions);
    rows.append(row);
  });
}

async function movePlanRow(plan, direction) {
  try {
    const data = await api(`/api/platform/plans/${encodeURIComponent(plan.planId)}/move`, {
      method: 'POST',
      body: { direction }
    });
    state.plans = data.items || [];
    state.plansLoaded = true;
    renderPlans();
  } catch (error) {
    handleError(error);
  }
}

async function setPlanStatus(plan, status) {
  try {
    await api(`/api/platform/plans/${encodeURIComponent(plan.planId)}`, { method: 'PATCH', body: { status } });
    toast(status === 'inactive' ? 'Plan inactivated. Clients already on it are unchanged.' : 'Plan activated.');
    await loadPlans();
  } catch (error) {
    handleError(error);
  }
}

buildPlanFields();
['baseAmount', 'taxPercent', 'quarterlyDiscount', 'halfYearlyDiscount', 'yearlyDiscount'].forEach(name => {
  $('planForm')?.querySelector(`[name="${name}"]`)?.addEventListener('input', refreshPlanPrice);
});
['offerMonthly', 'offerQuarterly', 'offerHalfYearly', 'offerYearly'].forEach(name => {
  $('planForm')?.querySelector(`[name="${name}"]`)?.addEventListener('change', refreshPlanPrice);
});
refreshPlanPrice();
$('planReset')?.addEventListener('click', () => fillPlanForm(null));
$('planForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('planSave');
  await withBusy(button, async () => {
    try {
      const body = readPlanForm();
      if (state.editingPlanId) {
        await api(`/api/platform/plans/${encodeURIComponent(state.editingPlanId)}`, { method: 'PATCH', body });
        toast('Plan saved. Clients already on this plan use the updated functions, limits, and validity.');
      } else {
        await api('/api/platform/plans', { method: 'POST', body });
        toast('Plan added.');
      }
      fillPlanForm(null);
      await loadPlans();
    } catch (error) {
      handleError(error);
    }
  });
});

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const INDIAN_GST_STATES = [
  ['Jammu and Kashmir', '01'], ['Himachal Pradesh', '02'], ['Punjab', '03'], ['Chandigarh', '04'],
  ['Uttarakhand', '05'], ['Haryana', '06'], ['Delhi', '07'], ['Rajasthan', '08'], ['Uttar Pradesh', '09'],
  ['Bihar', '10'], ['Sikkim', '11'], ['Arunachal Pradesh', '12'], ['Nagaland', '13'], ['Manipur', '14'],
  ['Mizoram', '15'], ['Tripura', '16'], ['Meghalaya', '17'], ['Assam', '18'], ['West Bengal', '19'],
  ['Jharkhand', '20'], ['Odisha', '21'], ['Chhattisgarh', '22'], ['Madhya Pradesh', '23'], ['Gujarat', '24'],
  ['Dadra and Nagar Haveli and Daman and Diu', '26'], ['Maharashtra', '27'], ['Andhra Pradesh', '37'],
  ['Karnataka', '29'], ['Goa', '30'], ['Lakshadweep', '31'], ['Kerala', '32'], ['Tamil Nadu', '33'],
  ['Puducherry', '34'], ['Andaman and Nicobar Islands', '35'], ['Telangana', '36'], ['Ladakh', '38']
].map(([name, code]) => ({ name, code }));

const BILLING_COUNTRIES = [
  'India', 'Afghanistan', 'Australia', 'Bahrain', 'Bangladesh', 'Bhutan', 'Canada', 'China', 'France', 'Germany',
  'Hong Kong', 'Indonesia', 'Ireland', 'Israel', 'Italy', 'Japan', 'Kenya', 'Kuwait', 'Malaysia', 'Maldives',
  'Nepal', 'Netherlands', 'New Zealand', 'Oman', 'Philippines', 'Qatar', 'Saudi Arabia', 'Singapore', 'South Africa',
  'South Korea', 'Spain', 'Sri Lanka', 'Switzerland', 'Thailand', 'United Arab Emirates', 'United Kingdom',
  'United States', 'Vietnam'
];

function isIndiaCountryClient(country) {
  const text = String(country || '').trim().toLowerCase();
  return text === 'india' || text === 'in';
}

function normalizeIndianStateNameClient(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function findIndianStateClient(stateName) {
  const key = normalizeIndianStateNameClient(stateName);
  if (!key) return null;
  return INDIAN_GST_STATES.find((row) => normalizeIndianStateNameClient(row.name) === key)
    || INDIAN_GST_STATES.find((row) => {
      const name = normalizeIndianStateNameClient(row.name);
      return name.startsWith(key) || key.startsWith(name);
    })
    || null;
}

function filterComboboxOptions(options, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return options;
  return options.filter((label) => String(label).toLowerCase().includes(q));
}

function renderSearchableComboboxMenu(menu, options, { activeIndex = 0, onPick } = {}) {
  if (!menu) return;
  menu.replaceChildren();
  if (!options.length) {
    const empty = document.createElement('span');
    empty.className = 'searchable-combobox-empty';
    empty.textContent = 'No matches';
    menu.append(empty);
    return;
  }
  options.forEach((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'searchable-combobox-option';
    button.textContent = label;
    if (index === activeIndex) button.classList.add('is-active');
    button.addEventListener('mousedown', (event) => {
      event.preventDefault();
      onPick?.(label);
    });
    menu.append(button);
  });
}

function mountSearchableCombobox(input, menu, options, { onChange } = {}) {
  if (!input || !menu) return;
  let open = false;
  const show = () => {
    open = true;
    menu.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    renderSearchableComboboxMenu(menu, filterComboboxOptions(options, input.value), {
      onPick: (label) => {
        input.value = label;
        close();
        onChange?.(label);
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  };
  const close = () => {
    open = false;
    menu.hidden = true;
    input.setAttribute('aria-expanded', 'false');
  };
  input.addEventListener('focus', show);
  input.addEventListener('input', () => {
    if (!open) show();
    else renderSearchableComboboxMenu(menu, filterComboboxOptions(options, input.value), {
      onPick: (label) => {
        input.value = label;
        close();
        onChange?.(label);
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
  });
  input.addEventListener('blur', () => { window.setTimeout(close, 120); });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
  });
}

function syncBillingIndianStateCode() {
  const stateCode = $('billingStateCodeInput');
  const country = $('billingCountryInput')?.value || '';
  if (!isIndiaCountryClient(country) || !stateCode) return;
  const row = findIndianStateClient($('billingStateInput')?.value || '');
  stateCode.value = row?.code || '';
}

function syncBillingLocaleFields() {
  const india = isIndiaCountryClient($('billingCountryInput')?.value || '');
  const comboWrap = $('billingStateCombobox');
  const manual = $('billingStateManualInput');
  const comboInput = $('billingStateInput');
  const stateCode = $('billingStateCodeInput');
  const hint = $('billingStateHint');
  if (comboWrap) comboWrap.hidden = !india;
  if (manual) manual.hidden = india;
  if (hint) {
    hint.textContent = india
      ? 'Choose an Indian state. GST state code fills automatically. Place of supply on invoices uses the customer billing state.'
      : 'Enter the state or region. Place of supply on invoices uses the customer billing state.';
  }
  if (stateCode) {
    stateCode.readOnly = india;
    stateCode.classList.toggle('readonly-preview', india);
    $('billingStateCodeHint').textContent = india
      ? 'Filled automatically for Indian states.'
      : 'Optional tax jurisdiction code for non-India addresses.';
  }
  if (!india && comboInput && manual) {
    manual.value = manual.value || comboInput.value;
  }
  if (india && comboInput && manual) {
    comboInput.value = comboInput.value || manual.value;
    syncBillingIndianStateCode();
  }
}

function initBillingLocaleComboboxes() {
  const countryInput = $('billingCountryInput');
  const countryMenu = $('billingCountryMenu');
  const stateInput = $('billingStateInput');
  const stateMenu = $('billingStateMenu');
  mountSearchableCombobox(countryInput, countryMenu, BILLING_COUNTRIES, {
    onChange: () => syncBillingLocaleFields()
  });
  mountSearchableCombobox(stateInput, stateMenu, INDIAN_GST_STATES.map((row) => row.name), {
    onChange: () => syncBillingIndianStateCode()
  });
  countryInput?.addEventListener('change', syncBillingLocaleFields);
  stateInput?.addEventListener('change', syncBillingIndianStateCode);
  stateInput?.addEventListener('input', syncBillingIndianStateCode);
  $('billingStateManualInput')?.addEventListener('input', () => {
    if (!isIndiaCountryClient(countryInput?.value || '')) $('billingStateCodeInput').value = '';
  });
  syncBillingLocaleFields();
}

function readBillingStateValue() {
  if (isIndiaCountryClient($('billingCountryInput')?.value || '')) {
    return $('billingStateInput')?.value.trim() || '';
  }
  return $('billingStateManualInput')?.value.trim() || '';
}

function fillBillingStateValue(value) {
  const text = String(value || '');
  $('billingStateInput').value = text;
  $('billingStateManualInput').value = text;
  syncBillingIndianStateCode();
}

const INVOICE_TEMPLATE_VAR = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;

function pad2Invoice(value) {
  return String(Math.max(0, Number(value) || 0)).padStart(2, '0');
}

function isLeapYearClient(year) {
  const value = Number(year);
  return (value % 4 === 0 && value % 100 !== 0) || value % 400 === 0;
}

function effectiveCalendarDayClient(month, day, year) {
  const monthNumber = Number(month) || 0;
  const dayNumber = Number(day) || 0;
  if (monthNumber === 2 && dayNumber === 29 && !isLeapYearClient(year)) return 28;
  return dayNumber;
}

function daysInMonthClient(month) {
  const days = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[Number(month) - 1] || 31;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function billingField(form, name) {
  return form?.elements?.namedItem(name) || form?.querySelector(`[name="${name}"]`);
}

function fillMonthSelect(select, allowOff) {
  if (!select) return;
  const current = select.value;
  select.replaceChildren();
  if (allowOff) select.add(new Option('Off', '0'));
  MONTH_NAMES.forEach((label, index) => select.add(new Option(label, String(index + 1))));
  if ([...select.options].some(option => option.value === current)) select.value = current;
}

function fillDaySelect(select, month, allowOff, selected) {
  if (!select) return;
  const wanted = selected === undefined ? select.value : String(selected);
  const monthNumber = Number(month) || 0;
  const max = monthNumber >= 1 ? daysInMonthClient(monthNumber) : 31;
  select.replaceChildren();
  if (allowOff) select.add(new Option('Off', '0'));
  for (let day = 1; day <= max; day += 1) select.add(new Option(String(day), String(day)));
  if (allowOff && (wanted === '0' || wanted === '')) select.value = '0';
  else if (Number(wanted) >= 1) select.value = String(Math.min(Number(wanted), max));
  else select.value = allowOff ? '0' : '1';
}

function syncDayMonthPair(form, monthName, dayName, allowOff) {
  const monthSelect = billingField(form, monthName);
  const daySelect = billingField(form, dayName);
  if (!monthSelect || !daySelect) return;
  if (!monthSelect.options.length) fillMonthSelect(monthSelect, allowOff);
  fillDaySelect(daySelect, monthSelect.value, allowOff);
}

function setDayMonthPair(form, monthName, dayName, month, day, allowOff) {
  const monthSelect = billingField(form, monthName);
  const daySelect = billingField(form, dayName);
  if (!monthSelect || !daySelect) return;
  fillMonthSelect(monthSelect, allowOff);
  const monthValue = String(Number(month) || (allowOff ? 0 : 1));
  monthSelect.value = [...monthSelect.options].some(option => option.value === monthValue)
    ? monthValue
    : (allowOff ? '0' : '1');
  fillDaySelect(daySelect, monthSelect.value, allowOff, Number(day) || (allowOff ? 0 : 1));
}

function initBillingDateDropdowns() {
  const form = $('billingConfigForm');
  if (!form) return;
  setDayMonthPair(form, 'financialYearStartMonth', 'financialYearStartDay', 4, 1, false);
  setDayMonthPair(form, 'financialYearEndMonth', 'financialYearEndDay', 3, 31, false);
  setDayMonthPair(form, 'invoiceResetMonth', 'invoiceResetDay', 0, 0, true);
}

function onBillingDateChange(event) {
  const form = $('billingConfigForm');
  const name = event.target?.name;
  if (!form || !name) return;
  const pairs = [
    ['financialYearStartMonth', 'financialYearStartDay', false],
    ['financialYearEndMonth', 'financialYearEndDay', false],
    ['invoiceResetMonth', 'invoiceResetDay', true]
  ];
  const pair = pairs.find(([monthName, dayName]) => monthName === name || dayName === name);
  if (!pair) return;
  const [monthName, dayName, allowOff] = pair;
  const monthSelect = billingField(form, monthName);
  const daySelect = billingField(form, dayName);
  if (allowOff && name === monthName && monthSelect.value === '0') {
    fillDaySelect(daySelect, 0, true, 0);
    return;
  }
  if (allowOff && name === dayName && daySelect.value === '0') {
    monthSelect.value = '0';
    fillDaySelect(daySelect, 0, true, 0);
    return;
  }
  if (allowOff && name === monthName && daySelect.value === '0') {
    fillDaySelect(daySelect, monthSelect.value, true, 1);
    return;
  }
  if (allowOff && name === dayName && monthSelect.value === '0') {
    monthSelect.value = '1';
    fillDaySelect(daySelect, 1, true, daySelect.value === '0' ? 1 : daySelect.value);
    return;
  }
  if (name === monthName) fillDaySelect(daySelect, monthSelect.value, allowOff, daySelect.value === '0' ? 1 : daySelect.value);
}

function financialYearStartYearClient(config, date) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const startMonth = Math.min(12, Math.max(1, Number(config.financialYearStartMonth) || 4));
  const startDay = effectiveCalendarDayClient(
    startMonth,
    Math.min(31, Math.max(1, Number(config.financialYearStartDay) || 1)),
    year
  );
  const onOrAfter = month > startMonth || (month === startMonth && day >= startDay);
  return onOrAfter ? year : year - 1;
}

function financialYearLabelClient(config, date) {
  const startYear = financialYearStartYearClient(config, date);
  return `${String(startYear).slice(-2)}${String(startYear + 1).slice(-2)}`;
}

function financialYearLabelLongClient(config, date) {
  const startYear = financialYearStartYearClient(config, date);
  return `${startYear}${String(startYear + 1).slice(-2)}`;
}

function invoiceNumberVariablesClient(config, date = new Date()) {
  const padding = Math.min(8, Math.max(1, Number(config.invoiceNumberPadding) || 4));
  const next = Math.max(1, Number(config.invoiceNextNumber) || 1);
  const seq = String(next).padStart(padding, '0');
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return {
    NO: seq,
    SEQ: seq,
    FY: financialYearLabelClient(config, date),
    FY_LONG: financialYearLabelLongClient(config, date),
    YYYY: String(year),
    YY: String(year).slice(-2),
    MM: pad2Invoice(month),
    DD: pad2Invoice(day)
  };
}

function renderInvoiceTemplateClient(template, variables) {
  return String(template ?? '').replace(INVOICE_TEMPLATE_VAR, (_match, key) => {
    const normalized = String(key || '').toUpperCase();
    return Object.prototype.hasOwnProperty.call(variables, normalized) ? String(variables[normalized]) : '';
  });
}

function formatInvoiceNumberClient(config, date = new Date()) {
  const variables = invoiceNumberVariablesClient(config, date);
  const prefix = String(config.invoicePrefix ?? '');
  const suffix = String(config.invoiceSuffix ?? '');
  const combined = `${prefix}${suffix}`;
  let result = renderInvoiceTemplateClient(prefix, variables) + renderInvoiceTemplateClient(suffix, variables);
  if (!/\{\{\s*(NO|SEQ)\s*\}\}/i.test(combined)) {
    result += variables.NO;
  }
  return result;
}

function invoiceItemLabelClient(config, plan = {}) {
  const source = config.invoiceItemSource || 'plan_name';
  if (source === 'plan_description') {
    return String(plan.billingDescription || plan.description || plan.name || '').trim() || 'Subscription';
  }
  if (source === 'custom') {
    return String(config.invoiceItemCustom || plan.name || 'Subscription').trim() || 'Subscription';
  }
  return String(plan.name || 'Subscription').trim() || 'Subscription';
}

function samplePlanForInvoicePreview() {
  const active = (state.plans || []).find(plan => plan.status === 'active');
  if (active) return active;
  return {
    name: 'Basic',
    description: 'Helixcer Chat Basic subscription',
    hsnSac: '998314',
    price: { baseAmount: '199.00', taxPercent: '18.00', taxAmount: '35.82', totalAmount: '234.82' }
  };
}

function sellerAddressLines(config) {
  if (!config.showAddress) return [];
  const lines = [];
  if (config.addressLine1) lines.push(config.addressLine1);
  if (config.addressLine2) lines.push(config.addressLine2);
  const cityLine = [config.city, config.state, config.postalCode].filter(Boolean).join(', ');
  if (cityLine) lines.push(cityLine);
  if (config.country) lines.push(config.country);
  if (config.showGstin && config.gstin) lines.push(`GSTIN: ${config.gstin}`);
  if (config.stateCode) lines.push(`State Code: ${config.stateCode}`);
  return lines;
}

function invoiceGstComponentsPreview(config, buyerState, buyerCountry, taxAmount) {
  const tax = Number(taxAmount);
  if (!Number.isFinite(tax) || tax <= 0) return { sgst: '0.00', cgst: '0.00', igst: '0.00' };
  const india = (value) => /^(india|in)$/i.test(String(value || '').trim());
  if (india(config.country) && india(buyerCountry)) {
    const normalize = (value) => String(value || '').trim().toLowerCase();
    const intrastate = normalize(config.state) === normalize(buyerState);
    if (intrastate) {
      const half = (tax / 2).toFixed(2);
      return { sgst: half, cgst: half, igst: '0.00' };
    }
  }
  return { sgst: '0.00', cgst: '0.00', igst: tax.toFixed(2) };
}

function renderBillingInvoicePreview() {
  const mount = $('invoiceLivePreview');
  const form = $('billingConfigForm');
  if (!mount || !form) return;
  const config = readBillingConfigForm();
  const sample = samplePlanForInvoicePreview();
  const previewPeriod = (sample.periods || []).find(item => item.key === 'monthly') || (sample.periods || [])[0];
  const plan = { ...sample, billingDescription: String(previewPeriod?.billingDescription || sample.billingDescription || '').trim() };
  const invoiceNo = formatInvoiceNumberClient(config);
  const title = config.invoiceTitle || 'Tax Invoice';
  const currency = config.currency || 'INR';
  const amounts = {
    baseAmount: plan.price?.baseAmount || '199.00',
    taxPercent: plan.price?.taxPercent || '18.00',
    taxAmount: plan.price?.taxAmount || '35.82',
    totalAmount: plan.price?.totalAmount || '234.82'
  };
  const lineTitle = invoiceItemLabelClient(config, plan);
  const subtitle = String(plan.billingDescription || plan.description || '').trim();
  const showSubtitle = subtitle && subtitle !== lineTitle;
  const hsnLabel = config.hsnSacLabel || 'SAC';
  const hsnValue = config.showHsn ? (plan.hsnSac || '—') : '—';
  const taxLabel = config.taxLabel || 'GST';
  const today = new Date();
  const invoiceMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const invoiceDate = `${String(today.getDate()).padStart(2, '0')}-${invoiceMonths[today.getMonth()]}-${today.getFullYear()}`;
  const sellerLines = sellerAddressLines(config);
  const buyerGstin = '—';
  const previewBuyerState = 'Karnataka';
  const gst = invoiceGstComponentsPreview(config, previewBuyerState, 'India', amounts.taxAmount);
  mount.innerHTML = `
    <header class="invoice-doc-header">
      <div class="invoice-doc-brand">
        <strong>${escapeHtml(config.companyName || config.tradeName || 'Your company')}</strong>
        <p>${escapeHtml(sellerLines.join('\n') || 'Add seller company details on the left.')}</p>
      </div>
      <div class="invoice-doc-title-wrap">
        <h3 class="invoice-doc-title">${escapeHtml(title)}</h3>
      </div>
    </header>
    <div class="invoice-doc-columns">
      <div class="invoice-doc-block">
        <h4 class="invoice-doc-bill-to">Bill To:</h4>
        <p>${escapeHtml('Sample Customer Pvt Ltd\n12 MG Road\nBengaluru, Karnataka 560001\nIndia')}\nGSTIN: ${escapeHtml(buyerGstin)}\nState Code: 29</p>
        <p style="margin-top:8px">Place Of Supply: Karnataka</p>
      </div>
      <div class="invoice-doc-dates">
        <div class="invoice-doc-meta">Invoice No. ${escapeHtml(invoiceNo)}</div>
        <div>Invoice Date : ${escapeHtml(invoiceDate)}</div>
        <div>Service period: 08-Dec-2026 To 07-Jan-2027</div>
      </div>
    </div>
    <table class="invoice-doc-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Item &amp; Description</th>
          <th class="num">${escapeHtml(taxLabel)} %</th>
          <th class="num">${escapeHtml(hsnLabel)}</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1</td>
          <td>
            <div class="invoice-doc-item-title">${escapeHtml(lineTitle)}</div>
            ${showSubtitle ? `<div class="invoice-doc-item-desc">${escapeHtml(subtitle)}</div>` : ''}
          </td>
          <td class="num">${escapeHtml(amounts.taxPercent)}%</td>
          <td class="num">${escapeHtml(hsnValue)}</td>
          <td class="num">${currency} ${escapeHtml(amounts.baseAmount)}</td>
        </tr>
      </tbody>
    </table>
    <div class="invoice-doc-totals">
      <div><span>Sub Total</span><span>${currency} ${escapeHtml(amounts.baseAmount)}</span></div>
      ${Number(gst.igst) > 0
        ? `<div><span>IGST</span><span>${currency} ${escapeHtml(gst.igst)}</span></div>`
        : `${Number(gst.sgst) > 0 ? `<div><span>SGST</span><span>${currency} ${escapeHtml(gst.sgst)}</span></div>` : ''}${Number(gst.cgst) > 0 ? `<div><span>CGST</span><span>${currency} ${escapeHtml(gst.cgst)}</span></div>` : ''}`}
      <div class="invoice-doc-grand"><span>Total</span><span>${currency} ${escapeHtml(amounts.totalAmount)}</span></div>
    </div>
    ${config.footerNote || config.terms ? `
      <div class="invoice-doc-notes">
        ${config.footerNote ? `<h4>Notes</h4><p>${escapeHtml(config.footerNote)}</p>` : ''}
        ${config.terms ? `<h4>Terms &amp; Conditions</h4><p>${escapeHtml(config.terms)}</p>` : ''}
      </div>` : ''}
  `;
}

function refreshInvoiceNumberPreview() {
  const form = $('billingConfigForm');
  const preview = $('invoiceNumberPreview');
  if (!form || !preview) return;
  preview.textContent = formatInvoiceNumberClient(readBillingConfigForm());
  renderBillingInvoicePreview();
}

function syncInvoiceItemCustomField() {
  const form = $('billingConfigForm');
  const field = $('invoiceItemCustomField');
  if (!form || !field) return;
  field.hidden = form.invoiceItemSource.value !== 'custom';
}

function fillBillingConfigForm(item = {}) {
  const form = $('billingConfigForm');
  if (!form) return;
  const values = {
    companyName: item.companyName || '',
    tradeName: item.tradeName || '',
    gstin: item.gstin || '',
    phone: item.phone || '',
    email: item.email || '',
    website: item.website || '',
    addressLine1: item.addressLine1 || '',
    addressLine2: item.addressLine2 || '',
    city: item.city || '',
    state: item.state || '',
    postalCode: item.postalCode || '',
    country: item.country || 'India',
    stateCode: item.stateCode || '',
    invoiceTitle: item.invoiceTitle || 'Tax Invoice',
    currency: item.currency || 'INR',
    invoicePrefix: item.invoicePrefix || 'HC{{NO}}',
    invoiceSuffix: item.invoiceSuffix || '',
    invoiceNextNumber: item.invoiceNextNumber || 1,
    invoiceNumberPadding: item.invoiceNumberPadding || 4,
    financialYearStartDay: item.financialYearStartDay || 1,
    financialYearStartMonth: item.financialYearStartMonth || 4,
    financialYearEndDay: item.financialYearEndDay || 31,
    financialYearEndMonth: item.financialYearEndMonth || 3,
    invoiceResetDay: Number(item.invoiceResetDay) || 0,
    invoiceResetMonth: Number(item.invoiceResetMonth) || 0,
    taxLabel: item.taxLabel || 'GST',
    hsnSacLabel: item.hsnSacLabel || 'SAC',
    invoiceItemSource: item.invoiceItemSource || 'plan_name',
    invoiceItemCustom: item.invoiceItemCustom || '',
    footerNote: item.footerNote || '',
    terms: item.terms || ''
  };
  setDayMonthPair(form, 'financialYearStartMonth', 'financialYearStartDay', values.financialYearStartMonth, values.financialYearStartDay, false);
  setDayMonthPair(form, 'financialYearEndMonth', 'financialYearEndDay', values.financialYearEndMonth, values.financialYearEndDay, false);
  setDayMonthPair(form, 'invoiceResetMonth', 'invoiceResetDay', values.invoiceResetMonth, values.invoiceResetDay, true);
  Object.entries(values).forEach(([name, value]) => {
    if (name === 'state') fillBillingStateValue(value);
    else if (name === 'country' && form.country) form.country.value = value;
    else if (name.startsWith('financialYear') || name.startsWith('invoiceReset')) return;
    else {
      const field = billingField(form, name);
      if (field) field.value = value;
    }
  });
  syncBillingLocaleFields();
  form.showGstin.checked = item.showGstin !== false;
  form.showHsn.checked = item.showHsn !== false;
  form.showAddress.checked = item.showAddress !== false;
  form.showBuyerGstin.checked = item.showBuyerGstin !== false;
  const saved = $('billingConfigSaved');
  if (saved) saved.textContent = item.updatedAt ? `Last saved ${when(item.updatedAt)}` : '';
  syncInvoiceItemCustomField();
  refreshInvoiceNumberPreview();
  renderBillingInvoicePreview();
}

async function loadBillingConfig() {
  try {
    if (!state.plansLoaded) await loadPlans();
    const data = await api('/api/platform/billing-config');
    fillBillingConfigForm(data.item || {});
  } catch (error) {
    handleError(error);
  }
}

function readBillingConfigForm() {
  const form = $('billingConfigForm');
  return {
    companyName: form.companyName.value.trim(),
    tradeName: form.tradeName.value.trim(),
    gstin: form.gstin.value.trim().toUpperCase(),
    phone: form.phone.value.trim(),
    email: form.email.value.trim(),
    website: form.website.value.trim(),
    addressLine1: form.addressLine1.value.trim(),
    addressLine2: form.addressLine2.value.trim(),
    city: form.city.value.trim(),
    state: readBillingStateValue(),
    postalCode: form.postalCode.value.trim(),
    country: form.country.value.trim() || 'India',
    stateCode: form.stateCode.value.trim(),
    invoiceTitle: form.invoiceTitle.value.trim() || 'Tax Invoice',
    currency: form.currency.value.trim() || 'INR',
    invoicePrefix: form.invoicePrefix.value.trim() || 'HC{{NO}}',
    invoiceSuffix: form.invoiceSuffix.value.trim(),
    invoiceNextNumber: Number(form.invoiceNextNumber.value) || 1,
    invoiceNumberPadding: Number(form.invoiceNumberPadding.value) || 4,
    financialYearStartDay: Number(billingField(form, 'financialYearStartDay')?.value) || 1,
    financialYearStartMonth: Number(billingField(form, 'financialYearStartMonth')?.value) || 4,
    financialYearEndDay: Number(billingField(form, 'financialYearEndDay')?.value) || 31,
    financialYearEndMonth: Number(billingField(form, 'financialYearEndMonth')?.value) || 3,
    invoiceResetDay: Number(billingField(form, 'invoiceResetDay')?.value) || 0,
    invoiceResetMonth: Number(billingField(form, 'invoiceResetMonth')?.value) || 0,
    taxLabel: form.taxLabel.value.trim() || 'GST',
    hsnSacLabel: form.hsnSacLabel.value,
    invoiceItemSource: form.invoiceItemSource.value,
    invoiceItemCustom: form.invoiceItemCustom.value.trim(),
    footerNote: form.footerNote.value.trim(),
    terms: form.terms.value.trim(),
    showGstin: form.showGstin.checked,
    showHsn: form.showHsn.checked,
    showAddress: form.showAddress.checked,
    showBuyerGstin: form.showBuyerGstin.checked
  };
}

initBillingLocaleComboboxes();
initBillingDateDropdowns();

const billingConfigForm = $('billingConfigForm');
['invoicePrefix', 'invoiceSuffix', 'invoiceNextNumber', 'invoiceNumberPadding',
  'financialYearStartDay', 'financialYearStartMonth', 'financialYearEndDay', 'financialYearEndMonth',
  'invoiceResetDay', 'invoiceResetMonth'].forEach(name => {
  billingConfigForm?.querySelector(`[name="${name}"]`)?.addEventListener('input', refreshInvoiceNumberPreview);
});
billingConfigForm?.addEventListener('input', () => {
  refreshInvoiceNumberPreview();
});
billingConfigForm?.addEventListener('change', event => {
  onBillingDateChange(event);
  syncInvoiceItemCustomField();
  refreshInvoiceNumberPreview();
});
$('invoiceItemSource')?.addEventListener('change', syncInvoiceItemCustomField);
$('billingConfigForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('billingConfigSave');
  if (button) button.disabled = false;
  await withBusy(button, async () => {
    try {
      const payload = readBillingConfigForm();
      const data = await api('/api/platform/billing-config', {
        method: 'PUT',
        body: payload
      });
      const saved = data.item || {};
      fillBillingConfigForm(saved);
      if (Number(saved.invoiceResetDay) !== Number(payload.invoiceResetDay)
        || Number(saved.invoiceResetMonth) !== Number(payload.invoiceResetMonth)) {
        toast('Invoice number reset date was not saved.', true);
        return;
      }
      toast('Billing config saved.');
    } catch (error) {
      handleError(error);
    }
  });
});

async function loadRazorpayConfig() {
  try {
    const data = await api('/api/platform/razorpay-config');
    state.razorpayMappings = data.items || [];
    renderRazorpayConfig();
  } catch (error) {
    handleError(error);
  }
}

function renderRazorpayConfig() {
  const rows = $('razorpayMappingRows');
  if (!rows) return;
  rows.replaceChildren();
  const items = state.razorpayMappings || [];
  let count = 0;
  items.forEach(plan => {
    (plan.periods || []).forEach(period => {
      count += 1;
      const row = document.createElement('tr');
      row.dataset.planId = plan.planId;
      row.dataset.periodKey = period.key;
      const planCell = document.createElement('td');
      planCell.className = 'name';
      planCell.append(document.createTextNode(plan.name));
      if (plan.status === 'inactive') {
        const chip = document.createElement('span');
        chip.className = 'chip is-muted';
        chip.textContent = 'inactive';
        planCell.append(chip);
      }
      const periodCell = document.createElement('td');
      periodCell.textContent = period.label || period.key;
      const amountCell = document.createElement('td');
      amountCell.textContent = `₹${period.price?.totalAmount || '0.00'}`;
      const inputCell = document.createElement('td');
      const input = document.createElement('input');
      input.className = 'input';
      input.name = `rzp-${plan.planId}-${period.key}`;
      input.value = period.razorpayPlanId || '';
      input.placeholder = 'plan_XXXXXXXX';
      input.maxLength = 64;
      input.autocomplete = 'off';
      inputCell.append(input);
      row.append(planCell, periodCell, amountCell, inputCell);
      rows.append(row);
    });
  });
  $('razorpayConfigEmpty').hidden = count > 0;
  const saved = $('razorpayConfigSaved');
  if (saved) saved.textContent = count ? `${count} period mapping${count === 1 ? '' : 's'}` : '';
}

$('razorpayConfigForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('razorpayConfigSave');
  await withBusy(button, async () => {
    try {
      const mappings = [...$('razorpayMappingRows').querySelectorAll('tr')].map(row => ({
        planId: row.dataset.planId,
        periodKey: row.dataset.periodKey,
        razorpayPlanId: row.querySelector('input')?.value.trim() || ''
      }));
      const data = await api('/api/platform/razorpay-config', {
        method: 'PUT',
        body: { mappings }
      });
      state.razorpayMappings = data.items || [];
      renderRazorpayConfig();
      toast('Razorpay plan mapping saved.');
    } catch (error) {
      handleError(error);
    }
  });
});

function renderClientPlan(data) {
  const panel = $('clientPlanPanel');
  const internal = data.item.kind === 'internal';
  panel.hidden = internal;
  if (internal) return;
  const plan = data.plan || {};
  const current = plan.current;
  const scheduled = plan.scheduled;
  const expired = plan.expired;
  const lines = [];
  if (current) {
    const until = current.validThrough
      ? ` Valid through ${displayDate(current.validThrough)}.`
      : ' This plan does not expire.';
    const renew = current.autoRenew ? ' Auto renew without payment is on.' : '';
    lines.push(`In effect: ${current.name} since ${displayDate(current.effectiveFrom)}.${until}${renew}`);
  } else if (expired?.validThrough) {
    lines.push(`${expired.name} ended on ${displayDate(expired.validThrough)}. This client is blocked.`);
  } else {
    lines.push('No plan is in effect. This client is blocked until a plan starts.');
  }
  if (scheduled) {
    const until = scheduled.validThrough ? `, valid through ${displayDate(scheduled.validThrough)}` : ', and it does not expire';
    const renew = scheduled.autoRenew ? ' Auto renew without payment is on.' : '';
    lines.push(`${scheduled.name} starts ${displayDate(scheduled.effectiveFrom)}${until}.${renew}`);
  }
  $('clientPlanCurrent').textContent = lines.join(' ');
  const history = $('clientPlanHistory');
  history.replaceChildren();
  const items = plan.history || [];
  history.hidden = items.length === 0;
  const statusLabel = { in_effect: 'In effect', scheduled: 'Scheduled', ended: 'Ended', replaced: 'Replaced' };
  items.forEach(item => {
    const row = document.createElement('li');
    const text = document.createElement('span');
    const period = item.periodLabel ? ` · ${item.periodLabel}` : '';
    const through = item.validThrough ? ` to ${displayDate(item.validThrough)}` : '';
    text.textContent = `${item.name}${period} · ${displayDate(item.effectiveFrom)}${through}`;
    const chip = document.createElement('span');
    chip.className = item.status === 'in_effect' ? 'chip' : 'chip is-muted';
    chip.textContent = statusLabel[item.status] || 'Ended';
    row.append(text, chip);
    history.append(row);
  });
  const select = $('clientPlanSelect');
  const active = (state.plans || []).filter(item => item.status === 'active');
  select.replaceChildren();
  if (!active.length) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'Add an active plan first';
    select.append(option);
  }
  active.forEach(item => {
    if (item.periods?.length) {
      item.periods.forEach(period => {
        const option = document.createElement('option');
        option.value = `${item.planId}|${period.key}`;
        option.textContent = `${item.name} · ${period.label} · ₹${period.price?.baseAmount || '0.00'}`;
        select.append(option);
      });
      return;
    }
    const option = document.createElement('option');
    option.value = item.planId;
    option.textContent = item.name;
    select.append(option);
  });
  const date = $('clientPlanDate');
  const today = indiaDate(0);
  date.min = today;
  const scheduledFrom = scheduled?.effectiveFrom && scheduled.effectiveFrom >= today ? scheduled.effectiveFrom : '';
  date.value = scheduledFrom || indiaDate(1);
}

$('clientPlanForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!state.detail) return;
  const form = event.currentTarget;
  const button = form.querySelector('button');
  await withBusy(button, async () => {
    try {
      if (form.effectiveFrom.value < indiaDate(0)) {
        toast('Choose today or a later date. A plan cannot start in the past.', true);
        return;
      }
      const [planId, periodKey = ''] = String(form.planId.value || '').split('|');
      await api(`/api/platform/clients/${encodeURIComponent(state.detail.item.workspaceId)}/plan`, {
        method: 'POST',
        body: { planId, periodKey, effectiveFrom: form.effectiveFrom.value, autoRenew: form.autoRenew?.checked === true }
      });
      if (form.autoRenew) form.autoRenew.checked = false;
      toast('Plan saved. Earlier plans stay in this client’s history.');
      await Promise.all([reloadDetail(), loadClients()]);
    } catch (error) {
      handleError(error);
    }
  });
});

/* Bills */
function formatBillDate(value) {
  const text = String(value || '').trim();
  if (!text) return '—';
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  const named = text.match(/^(\d{2})-([A-Za-z]{3})-(\d{4})$/);
  if (named) {
    const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
    const month = months.indexOf(named[2].toLowerCase()) + 1;
    if (month > 0) return `${named[1]}-${String(month).padStart(2, '0')}-${named[3]}`;
  }
  return text;
}

function formatBillAmount(item) {
  const currency = String(item?.currency || 'INR').toUpperCase() === 'INR' ? '₹' : `${item.currency || ''} `;
  return `${currency}${item?.totalAmount || '0.00'}`;
}

function billsQuery() {
  const params = new URLSearchParams();
  (state.bills.clientIds || []).forEach((workspaceId) => {
    if (workspaceId) params.append('workspaceId', workspaceId);
  });
  (state.bills.paymentStatuses || []).forEach((paymentStatus) => {
    if (paymentStatus) params.append('paymentStatus', paymentStatus);
  });
  const dateFrom = $('billsDateFrom')?.value || '';
  const dateTo = $('billsDateTo')?.value || '';
  if (dateFrom) params.set('dateFrom', dateFrom);
  if (dateTo) params.set('dateTo', dateTo);
  params.set('page', String(state.bills.page || 1));
  params.set('pageSize', String(state.bills.pageSize || '100'));
  return params;
}

function multiFilterLabel(root, selectedValues, options) {
  const placeholder = root?.dataset.placeholder || 'All';
  if (!selectedValues.length) return placeholder;
  if (selectedValues.length === 1) {
    const match = options.find((item) => item.value === selectedValues[0]);
    return match?.label || selectedValues[0];
  }
  return `${selectedValues.length} selected`;
}

function closeMultiFilter(root) {
  if (!root) return;
  const panel = root.querySelector('.multi-filter-panel');
  const trigger = root.querySelector('.multi-filter-trigger');
  const search = root.querySelector('.multi-filter-search');
  if (panel) panel.hidden = true;
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
  if (search) search.value = '';
  root.classList.remove('is-open');
}

function renderMultiFilterOptions(root, options, selectedValues, query = '') {
  const menu = root?.querySelector('.multi-filter-options');
  if (!menu) return;
  menu.replaceChildren();
  const needle = String(query || '').trim().toLowerCase();
  const filtered = options.filter((item) => {
    if (!needle) return true;
    return String(item.label || '').toLowerCase().includes(needle)
      || String(item.value || '').toLowerCase().includes(needle);
  });
  if (!filtered.length) {
    const empty = document.createElement('div');
    empty.className = 'multi-filter-empty';
    empty.textContent = 'No matches';
    menu.append(empty);
    return;
  }
  filtered.forEach((item) => {
    const option = document.createElement('label');
    option.className = 'multi-filter-option';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = item.value;
    checkbox.checked = selectedValues.includes(item.value);
    checkbox.addEventListener('change', () => {
      const next = new Set(selectedValues);
      if (checkbox.checked) next.add(item.value);
      else next.delete(item.value);
      const values = options.map((row) => row.value).filter((value) => next.has(value));
      root.dispatchEvent(new CustomEvent('multi-filter-change', { detail: { values }, bubbles: true }));
    });
    const text = document.createElement('span');
    text.textContent = item.label;
    option.append(checkbox, text);
    menu.append(option);
  });
}

function syncMultiFilter(root, options, selectedValues) {
  if (!root) return;
  const label = root.querySelector('.multi-filter-label');
  if (label) label.textContent = multiFilterLabel(root, selectedValues, options);
  const search = root.querySelector('.multi-filter-search');
  renderMultiFilterOptions(root, options, selectedValues, search?.value || '');
}

function mountMultiFilter(root, {
  getOptions,
  getSelected,
  setSelected
} = {}) {
  if (!root || root.dataset.mounted === '1') return;
  const trigger = root.querySelector('.multi-filter-trigger');
  const panel = root.querySelector('.multi-filter-panel');
  const search = root.querySelector('.multi-filter-search');
  if (!trigger || !panel) return;
  const refresh = () => syncMultiFilter(root, getOptions?.() || [], getSelected?.() || []);
  trigger.addEventListener('click', () => {
    const open = panel.hidden;
    document.querySelectorAll('.multi-filter.is-open').forEach((node) => {
      if (node !== root) closeMultiFilter(node);
    });
    if (open) {
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      root.classList.add('is-open');
      refresh();
      search?.focus();
    } else {
      closeMultiFilter(root);
    }
  });
  search?.addEventListener('input', () => {
    renderMultiFilterOptions(root, getOptions?.() || [], getSelected?.() || [], search.value);
  });
  root.addEventListener('multi-filter-change', (event) => {
    setSelected?.(event.detail?.values || []);
    refresh();
  });
  document.addEventListener('click', (event) => {
    if (!root.contains(event.target)) closeMultiFilter(root);
  });
  root.dataset.mounted = '1';
  refresh();
}

function ensureBillsFilterWidgets() {
  mountMultiFilter($('billsClientFilter'), {
    getOptions: () => state.bills.clientOptions || [],
    getSelected: () => state.bills.clientIds || [],
    setSelected: (values) => { state.bills.clientIds = values; }
  });
  mountMultiFilter($('billsPaymentStatusFilter'), {
    getOptions: () => ([
      { value: 'paid', label: 'Paid' },
      { value: 'unpaid', label: 'Unpaid' }
    ]),
    getSelected: () => state.bills.paymentStatuses || [],
    setSelected: (values) => { state.bills.paymentStatuses = values; }
  });
  state.bills.paymentFilterReady = true;
}

async function ensureBillsClientOptions() {
  ensureBillsFilterWidgets();
  if (state.bills.clientFilterReady) {
    syncMultiFilter($('billsClientFilter'), state.bills.clientOptions, state.bills.clientIds);
    syncMultiFilter($('billsPaymentStatusFilter'), [
      { value: 'paid', label: 'Paid' },
      { value: 'unpaid', label: 'Unpaid' }
    ], state.bills.paymentStatuses);
    return;
  }
  const data = await api('/api/platform/clients');
  state.bills.clientOptions = (data.items || []).map((item) => ({
    value: item.workspaceId,
    label: item.name || item.workspaceId
  }));
  state.bills.clientIds = (state.bills.clientIds || []).filter((id) => (
    state.bills.clientOptions.some((item) => item.value === id)
  ));
  state.bills.clientFilterReady = true;
  syncMultiFilter($('billsClientFilter'), state.bills.clientOptions, state.bills.clientIds);
  syncMultiFilter($('billsPaymentStatusFilter'), [
    { value: 'paid', label: 'Paid' },
    { value: 'unpaid', label: 'Unpaid' }
  ], state.bills.paymentStatuses);
}

function renderBills() {
  const rows = $('billsRows');
  const wrap = $('billsTableWrap');
  const empty = $('billsEmpty');
  const pagination = $('billsPagination');
  const chip = $('billsCountChip');
  if (!rows) return;
  rows.replaceChildren();
  const items = state.bills.items || [];
  if (chip) chip.textContent = String(state.bills.total || 0);
  if (!items.length) {
    if (wrap) wrap.hidden = true;
    if (pagination) pagination.hidden = true;
    if (empty) empty.hidden = false;
    return;
  }
  if (empty) empty.hidden = true;
  if (wrap) wrap.hidden = false;
  items.forEach(item => {
    const row = document.createElement('tr');
    const invoice = cell(item.invoiceNumber || 'Invoice', 'name');
    if (item.periodStart || item.periodEnd) {
      const period = document.createElement('span');
      period.className = 'sub';
      period.textContent = `Service ${formatBillDate(item.periodStart)} – ${formatBillDate(servicePeriodEnd(item.periodEnd))}`;
      invoice.append(period);
    }
    const company = cell(item.companyName || item.clientName || 'Company');
    const contact = cell(item.clientName || item.companyName || 'Contact', 'name');
    const contactBits = [item.contactEmail, item.contactPhone].map(value => String(value || '').trim()).filter(Boolean);
    if (contactBits.length) {
      const detail = document.createElement('span');
      detail.className = 'sub';
      detail.textContent = contactBits.join(' | ');
      contact.append(detail);
    }
    const payment = document.createElement('td');
    const paymentChip = document.createElement('span');
    paymentChip.className = `chip${item.paymentStatus === 'paid' ? ' is-paid' : ' is-unpaid'}`;
    paymentChip.textContent = item.paymentStatus === 'paid' ? 'Paid' : 'Unpaid';
    payment.append(paymentChip);
    const actions = document.createElement('td');
    actions.className = 'row-actions';
    const preview = document.createElement('button');
    preview.type = 'button';
    preview.className = 'button button-secondary';
    preview.textContent = 'Preview';
    preview.addEventListener('click', () => previewBill(item.invoiceId));
    const download = document.createElement('button');
    download.type = 'button';
    download.className = 'button button-secondary';
    download.textContent = 'Download';
    download.addEventListener('click', () => downloadBill(item, download));
    actions.append(preview, download);
    row.append(invoice, company, contact, cell(formatBillDate(item.invoiceDate)), payment, cell(formatBillAmount(item), 'num'), actions);
    rows.append(row);
  });
  if (pagination) pagination.hidden = false;
  const pageSize = state.bills.pageSize;
  const total = state.bills.total || 0;
  const page = state.bills.page || 1;
  const totalPages = state.bills.totalPages || 1;
  const start = total ? ((page - 1) * (pageSize === 'all' ? total : Number(pageSize) || 100)) + 1 : 0;
  const end = start ? start + items.length - 1 : 0;
  const meta = $('billsPageMeta');
  if (meta) meta.textContent = total ? `${start}–${end} of ${total}` : '0 bills';
  const label = $('billsPageLabel');
  if (label) label.textContent = `Page ${page} of ${totalPages}`;
  const prev = $('billsPrevPage');
  const next = $('billsNextPage');
  if (prev) prev.disabled = page <= 1 || pageSize === 'all';
  if (next) next.disabled = page >= totalPages || pageSize === 'all';
  const size = $('billsPageSize');
  if (size && size.value !== String(pageSize)) size.value = String(pageSize);
}

function servicePeriodEnd(periodEnd) {
  const raw = String(periodEnd || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const [year, month, day] = raw.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
}

async function loadBills({ keepPage = false } = {}) {
  if (!keepPage) state.bills.page = 1;
  const loading = $('billsLoading');
  const error = $('billsError');
  const wrap = $('billsTableWrap');
  const empty = $('billsEmpty');
  const pagination = $('billsPagination');
  if (error) {
    error.hidden = true;
    error.textContent = '';
  }
  if (empty) empty.hidden = true;
  if (wrap) wrap.hidden = true;
  if (pagination) pagination.hidden = true;
  if (loading) loading.hidden = false;
  state.bills.loading = true;
  try {
    await ensureBillsClientOptions();
    const data = await api(`/api/platform/bills?${billsQuery()}`);
    state.bills.items = data.items || [];
    state.bills.page = Number(data.page) || 1;
    state.bills.pageSize = data.pageSize === 'all' ? 'all' : String(data.pageSize || '100');
    state.bills.total = Number(data.total) || 0;
    state.bills.totalPages = Number(data.totalPages) || 1;
    renderBills();
  } catch (loadError) {
    handleError(loadError);
    if (error) {
      error.hidden = false;
      error.textContent = loadError.message || 'Bills could not be loaded.';
    }
  } finally {
    state.bills.loading = false;
    if (loading) loading.hidden = true;
  }
}

function loadBillsPage() {
  loadBills({ keepPage: true }).catch(() => {});
}

function previewBill(invoiceId) {
  if (!invoiceId) return;
  window.open(`${API_BASE}/api/platform/bills/${encodeURIComponent(invoiceId)}`, '_blank', 'noopener,noreferrer');
}

async function downloadBill(item, button) {
  if (!item?.invoiceId || button?.disabled || button?.classList.contains('is-busy')) return;
  const idleLabel = button?.textContent || 'Download';
  setButtonBusy(button, true, 'Downloading…');
  try {
    const response = await fetch(`${API_BASE}/api/platform/bills/${encodeURIComponent(item.invoiceId)}?download=1`, {
      credentials: 'include',
      headers: { Accept: 'application/pdf' }
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      throw Object.assign(new Error(payload.error?.message || payload.error || `Download failed (${response.status})`), {
        status: response.status
      });
    }
    const blob = await response.blob();
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `${String(item.invoiceNumber || 'invoice').replace(/[^\w.-]+/g, '_')}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(href);
    toast('Invoice downloaded.');
  } catch (error) {
    handleError(error);
  } finally {
    setButtonBusy(button, false, idleLabel);
  }
}

const BILLS_EXPORT_HEADERS = [
  'bill_no',
  'bill_date',
  'client_company',
  'client_address_1',
  'client_address_2',
  'client_city',
  'client_state',
  'client_postal_code',
  'client_country',
  'client_state_code',
  'client_gst_reg_type',
  'client_gstin',
  'place_of_supply',
  'plan_name',
  'plan_description',
  'plan_from',
  'plan_to',
  'plan_base_amount',
  'plan_tax_type',
  'plan_tax_rate',
  'sgt_amount',
  'cgt_amount',
  'igst_amount',
  'vat_amount',
  'cess_amount',
  'total_tax_amount',
  'sac',
  'total_bill_amount',
  'payment_gateway',
  'payment_id',
  'subscription_id'
];

function billsExportMoney(value) {
  const text = String(value ?? '').trim();
  if (!text) return '0';
  const amount = Number(text);
  return Number.isFinite(amount) ? String(amount) : '0';
}

function billsExportDate(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const formatted = formatBillDate(text);
  return formatted === '—' ? '' : formatted;
}

function billsExportRow(item = {}) {
  return [
    item.invoiceNumber || '',
    billsExportDate(item.invoiceDate),
    item.clientCompany || item.companyName || '',
    item.clientAddress1 || '',
    item.clientAddress2 || '',
    item.clientCity || '',
    item.clientState || '',
    item.clientPostalCode || '',
    item.clientCountry || '',
    item.clientStateCode || '',
    item.clientGstRegType || (String(item.clientGstin || '').trim() ? 'Regular' : 'Unregistered/Consumer'),
    item.clientGstin || '',
    item.placeOfSupply || '',
    item.planName || '',
    item.planDescription || '',
    billsExportDate(item.planFrom || item.periodStart),
    billsExportDate(item.planTo || servicePeriodEnd(item.periodEnd)),
    billsExportMoney(item.planBaseAmount || item.baseAmount),
    item.planTaxType || '',
    billsExportMoney(item.planTaxRate || item.taxPercent),
    billsExportMoney(item.sgtAmount),
    billsExportMoney(item.cgtAmount),
    billsExportMoney(item.igstAmount),
    billsExportMoney(item.vatAmount),
    billsExportMoney(item.cessAmount),
    billsExportMoney(item.totalTaxAmount || item.taxAmount),
    item.sac || '',
    billsExportMoney(item.totalBillAmount || item.billTotalAmount || item.totalAmount),
    item.paymentGateway || '',
    item.paymentId || '',
    item.subscriptionId || ''
  ];
}

function xmlEscape(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function excelCellRef(colIndex, rowIndex) {
  let cellRef = '';
  let n = colIndex;
  do {
    cellRef = String.fromCharCode(65 + (n % 26)) + cellRef;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return `${cellRef}${rowIndex + 1}`;
}

function billsSheetXml(rows) {
  const body = rows.map((row, rowIndex) => {
    const cells = row.map((value, colIndex) => {
      const cellRef = excelCellRef(colIndex, rowIndex);
      const text = String(value ?? '');
      if (text !== '' && /^-?\d+(\.\d+)?$/.test(text)) {
        return `<c r="${cellRef}"><v>${xmlEscape(text)}</v></c>`;
      }
      return `<c r="${cellRef}" t="inlineStr"><is><t>${xmlEscape(text)}</t></is></c>`;
    }).join('');
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`
    + `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
    + `<sheetData>${body}</sheetData></worksheet>`;
}

function crc32Table() {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let value = i;
    for (let bit = 0; bit < 8; bit += 1) value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
    table[i] = value >>> 0;
  }
  return table;
}

const CRC32_TABLE = crc32Table();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function u16(value) {
  const out = new Uint8Array(2);
  out[0] = value & 0xff;
  out[1] = (value >>> 8) & 0xff;
  return out;
}

function u32(value) {
  const out = new Uint8Array(4);
  out[0] = value & 0xff;
  out[1] = (value >>> 8) & 0xff;
  out[2] = (value >>> 16) & 0xff;
  out[3] = (value >>> 24) & 0xff;
  return out;
}

function concatBytes(parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  parts.forEach(part => {
    out.set(part, offset);
    offset += part.length;
  });
  return out;
}

function zipStore(files) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  files.forEach(file => {
    const nameBytes = encoder.encode(file.name);
    const data = typeof file.data === 'string' ? encoder.encode(file.data) : file.data;
    const crc = crc32(data);
    const local = concatBytes([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(nameBytes.length),
      u16(0),
      nameBytes,
      data
    ]);
    localParts.push(local);
    centralParts.push(concatBytes([
      u32(0x02014b50),
      u16(20),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(data.length),
      u32(data.length),
      u16(nameBytes.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(0),
      u32(offset),
      nameBytes
    ]));
    offset += local.length;
  });
  const central = concatBytes(centralParts);
  const end = concatBytes([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(files.length),
    u16(files.length),
    u32(central.length),
    u32(offset),
    u16(0)
  ]);
  return concatBytes([...localParts, central, end]);
}

function downloadBillsXlsx(rows, filename) {
  const sheet = billsSheetXml(rows);
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`
    + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
    + `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>`
    + `<Default Extension="xml" ContentType="application/xml"/>`
    + `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>`
    + `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    + `</Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`
    + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>`
    + `</Relationships>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`
    + `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
    + `<sheets><sheet name="Bills" sheetId="1" r:id="rId1"/></sheets></workbook>`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>`
    + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
    + `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>`
    + `</Relationships>`;
  const bytes = zipStore([
    { name: '[Content_Types].xml', data: contentTypes },
    { name: '_rels/.rels', data: rels },
    { name: 'xl/workbook.xml', data: workbook },
    { name: 'xl/_rels/workbook.xml.rels', data: workbookRels },
    { name: 'xl/worksheets/sheet1.xml', data: sheet }
  ]);
  const blob = new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(href);
}

async function exportBillsExcel(button) {
  if (button?.disabled) return;
  await withBusy(button, async () => {
    await ensureBillsClientOptions();
    const params = billsQuery();
    params.set('page', '1');
    params.set('pageSize', 'all');
    const data = await api(`/api/platform/bills?${params}`);
    const items = data.items || [];
    if (!items.length) throw new Error('No bills match these filters.');
    const rows = [BILLS_EXPORT_HEADERS, ...items.map(billsExportRow)];
    const stamp = new Date().toISOString().slice(0, 10);
    downloadBillsXlsx(rows, `helixcer-bills-${stamp}.xlsx`);
    toast(`Exported ${items.length} bill${items.length === 1 ? '' : 's'}.`);
  }).catch(handleError);
}

$('billsApplyFilters')?.addEventListener('click', () => loadBills());
$('billsExport')?.addEventListener('click', event => {
  exportBillsExcel(event.currentTarget).catch(() => {});
});
$('billsClearFilters')?.addEventListener('click', () => {
  state.bills.clientIds = [];
  state.bills.paymentStatuses = [];
  if ($('billsDateFrom')) $('billsDateFrom').value = '';
  if ($('billsDateTo')) $('billsDateTo').value = '';
  closeMultiFilter($('billsClientFilter'));
  closeMultiFilter($('billsPaymentStatusFilter'));
  syncMultiFilter($('billsClientFilter'), state.bills.clientOptions, state.bills.clientIds);
  syncMultiFilter($('billsPaymentStatusFilter'), [
    { value: 'paid', label: 'Paid' },
    { value: 'unpaid', label: 'Unpaid' }
  ], state.bills.paymentStatuses);
  loadBills();
});
$('billsPageSize')?.addEventListener('change', event => {
  const value = String(event.currentTarget.value || '100');
  state.bills.pageSize = ['100', '500', '1000', 'all'].includes(value) ? value : '100';
  loadBills();
});
$('billsPrevPage')?.addEventListener('click', () => {
  if (state.bills.page <= 1) return;
  state.bills.page -= 1;
  loadBills({ keepPage: true });
});
$('billsNextPage')?.addEventListener('click', () => {
  state.bills.page += 1;
  loadBills({ keepPage: true });
});

(async function boot() {
  $('inboxLink').href = 'https://app.chat.helixcer.com';
  try {
    const me = await api('/api/platform/me');
    state.me = me;
    state.plans = [];
    state.editingPlanId = '';
    buildPlanFields();
    showShell(me);
    setTab(pageFromPath() || 'clients', { historyMode: 'replace' });
  } catch (error) {
    if (error.status === 403) showGate('This Google account is not a Helixcer platform administrator.');
    else if (error.status === 401) showGate('');
    else showGate(error.message);
  }
})();
