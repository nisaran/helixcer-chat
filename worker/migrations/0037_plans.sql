PRAGMA foreign_keys = ON;

-- Catalog of commercial plans. Inactive plans cannot be newly assigned.
-- Clients already on a plan keep that assignment, so retiring a plan does not
-- change who is working today.
CREATE TABLE IF NOT EXISTS plans (
  plan_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  features_json TEXT NOT NULL DEFAULT '{}',
  limits_json TEXT NOT NULL DEFAULT '{}',
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_plans_status_name ON plans (status, name);

-- One row per workspace and effective date. The row in force is the latest
-- effective_from that is on or before today in Asia/Kolkata. A later date
-- waits and does not change current access.
CREATE TABLE IF NOT EXISTS workspace_plans (
  assignment_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  effective_from TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by_email TEXT NOT NULL DEFAULT '',
  UNIQUE (workspace_id, effective_from),
  FOREIGN KEY (plan_id) REFERENCES plans(plan_id)
);

CREATE INDEX IF NOT EXISTS idx_workspace_plans_lookup
  ON workspace_plans (workspace_id, effective_from);
