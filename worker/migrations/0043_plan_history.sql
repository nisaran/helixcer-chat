-- Each time a plan is applied it stays in the client's history.
-- A later application on the same start date does not erase the earlier one.
CREATE TABLE workspace_plans_next (
  assignment_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  effective_from TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by_email TEXT NOT NULL DEFAULT '',
  period_key TEXT NOT NULL DEFAULT '',
  validity_days INTEGER NOT NULL DEFAULT 0
);

INSERT INTO workspace_plans_next (
  assignment_id, workspace_id, plan_id, effective_from, created_at, created_by_email, period_key, validity_days
)
SELECT assignment_id, workspace_id, plan_id, effective_from, created_at, created_by_email, period_key, validity_days
FROM workspace_plans;

DROP TABLE workspace_plans;

ALTER TABLE workspace_plans_next RENAME TO workspace_plans;

CREATE INDEX IF NOT EXISTS idx_workspace_plans_lookup
  ON workspace_plans (workspace_id, effective_from, created_at);
