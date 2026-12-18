PRAGMA foreign_keys = ON;

-- Per-channel Message Opt-In settings (replaces workspace-level config).
CREATE TABLE IF NOT EXISTS channel_message_opt_in (
  workspace_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 0,
  opt_in_phrases_json TEXT NOT NULL DEFAULT '["START"]',
  opt_out_phrases_json TEXT NOT NULL DEFAULT '["STOP"]',
  updated_at TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (workspace_id, channel_id)
);

CREATE INDEX IF NOT EXISTS idx_channel_message_opt_in_workspace
  ON channel_message_opt_in (workspace_id);

-- Copy any existing workspace settings onto each WhatsApp channel in that workspace.
INSERT OR IGNORE INTO channel_message_opt_in
  (workspace_id, channel_id, enabled, opt_in_phrases_json, opt_out_phrases_json, updated_at, updated_by)
SELECT
  c.workspace_id,
  c.channel_id,
  COALESCE(w.whatsapp_enabled, 0),
  COALESCE(NULLIF(w.whatsapp_opt_in_phrases_json, ''), '["START"]'),
  COALESCE(NULLIF(w.whatsapp_opt_out_phrases_json, ''), '["STOP"]'),
  COALESCE(NULLIF(w.updated_at, ''), ''),
  COALESCE(NULLIF(w.updated_by, ''), '')
FROM channels c
LEFT JOIN workspace_message_opt_in w ON w.workspace_id = c.workspace_id
WHERE c.connector_type = 'whatsapp_cloud';
