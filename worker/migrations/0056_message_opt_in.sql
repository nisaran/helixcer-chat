PRAGMA foreign_keys = ON;

-- Workspace-level Message Opt-In settings (WhatsApp platform for now).
CREATE TABLE IF NOT EXISTS workspace_message_opt_in (
  workspace_id TEXT PRIMARY KEY,
  whatsapp_enabled INTEGER NOT NULL DEFAULT 0,
  whatsapp_opt_in_phrases_json TEXT NOT NULL DEFAULT '[]',
  whatsapp_opt_out_phrases_json TEXT NOT NULL DEFAULT '["STOP"]',
  updated_at TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT ''
);

-- Contact WhatsApp consent: '' | 'Opt-In' | 'Opt-Out'
ALTER TABLE contacts ADD COLUMN whatsapp_opt_in TEXT NOT NULL DEFAULT '';
ALTER TABLE contacts ADD COLUMN whatsapp_opt_in_updated_at TEXT NOT NULL DEFAULT '';
ALTER TABLE contacts ADD COLUMN whatsapp_opt_in_source TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_contacts_workspace_whatsapp_opt_in
  ON contacts (workspace_id, whatsapp_opt_in);
