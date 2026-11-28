import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./app.js", import.meta.url), "utf8");
const styles = await readFile(new URL("./styles.css", import.meta.url), "utf8");

test("permission toggles sync controls in place instead of rebuilding the roles page", () => {
  const start = source.indexOf("  function syncRolePermissionControls(");
  const end = source.indexOf("  async function saveSelectedRole()", start);
  assert.ok(start > 0 && end > start);

  const slice = source.slice(start, end);
  assert.match(slice, /syncRolePermissionControls\(state\.roles\.draft\.permissions\)/);
  assert.doesNotMatch(slice, /renderRolesPage\(\)/);

  const checkbox = {
    type: "checkbox",
    checked: false,
    dataset: { permissionGroup: "contacts", permissionField: "view" },
  };
  const select = {
    type: "select-one",
    value: "all",
    dataset: { permissionGroup: "chats", permissionField: "reply" },
  };
  const draft = {
    roleKey: "agent",
    isLocked: false,
    permissions: {
      chats: { view: "assigned", reply: "all", assign: true, delete: false },
      contacts: { view: true, create: true, edit: true, delete: false },
      campaigns: { view: true, manage: false },
      channels: { manage: false, templates: false, import: false },
      developer: { manage: false },
      team: { manage: false },
      roles: { manage: false },
      workspace: { edit: false },
      automation: { manage: false },
    },
  };
  const saveButton = { disabled: true };
  const saveState = { textContent: "", classList: { toggle() {} } };
  const context = vm.createContext({
    state: { roles: { draft, dirty: false, saving: false } },
    document: {
      querySelectorAll: () => [checkbox, select],
    },
    $: (id) => {
      if (id === "saveRoleButton") return saveButton;
      if (id === "rolesSaveState") return saveState;
      return null;
    },
  });

  const normalizeStart = source.indexOf("  function defaultRolePermissions(");
  const normalizeEnd = source.indexOf("  function demoRolesSeed()", normalizeStart);
  vm.runInContext(source.slice(normalizeStart, normalizeEnd), context);
  const saveStateStart = source.indexOf("  function updateRoleSaveState()");
  const saveStateEnd = source.indexOf("  function applyRolePermissionSearch()", saveStateStart);
  vm.runInContext(source.slice(saveStateStart, saveStateEnd), context);
  vm.runInContext(
    source.slice(
      source.indexOf("  function markRoleDraftDirty()"),
      source.indexOf("  function syncRolePermissionControls(")
    ) + slice,
    context
  );

  context.updateRoleDraftFromControls({
    type: "checkbox",
    checked: false,
    dataset: { permissionGroup: "contacts", permissionField: "view" },
  });
  assert.equal(draft.permissions.contacts.view, false);
  assert.equal(checkbox.checked, false);
  assert.equal(context.state.roles.dirty, true);

  context.updateRoleDraftFromControls({
    type: "select-one",
    value: "none",
    dataset: { permissionGroup: "chats", permissionField: "view" },
  });
  assert.equal(draft.permissions.chats.view, "none");
  assert.equal(draft.permissions.chats.reply, "none");
  assert.equal(select.value, "none");
});

test("roles route CSS keeps the editor scrollable and switch inputs contained", () => {
  assert.match(styles, /\.roles-route\.content-route\s*\{[^}]*overflow-y:\s*auto/i);
  assert.match(styles, /\.roles-route\s+\.roles-editor-surface\s*\{[^}]*overflow:\s*visible/i);
  assert.match(styles, /\.roles-route\s+\.roles-layout\s*\{[^}]*min-height:\s*min-content/i);
  assert.match(styles, /\.switch-control\s*\{[^}]*position:\s*relative/i);
});
