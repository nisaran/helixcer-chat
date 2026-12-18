-- Active custom-automation conversation sessions (TTL after outbound automation messages).
CREATE TABLE IF NOT EXISTS automation_sessions (
  session_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  conversation_id TEXT NOT NULL,
  automation_id TEXT NOT NULL,
  waiting_node_id TEXT NOT NULL DEFAULT '',
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (workspace_id, conversation_id)
);

CREATE INDEX IF NOT EXISTS idx_automation_sessions_conversation
  ON automation_sessions (workspace_id, conversation_id);

CREATE INDEX IF NOT EXISTS idx_automation_sessions_expires
  ON automation_sessions (expires_at);
