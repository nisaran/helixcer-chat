PRAGMA foreign_keys = ON;

-- Per-user default inbox filters, so the same view follows the person on every device.
CREATE TABLE IF NOT EXISTS user_inbox_filters (
  user_id TEXT PRIMARY KEY,
  filters_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
