PRAGMA foreign_keys = ON;

-- Draft-only custom automation flows for workspaces (builder MVP; not executed yet).
ALTER TABLE workspace_automation_settings
  ADD COLUMN custom_automations_json TEXT NOT NULL DEFAULT '[]';
