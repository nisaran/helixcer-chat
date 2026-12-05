-- Billing periods on a plan. The plan amount stays the monthly reference.
-- Each period stores the discounted amount for that whole term.
CREATE TABLE IF NOT EXISTS plan_periods (
  period_id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  period_key TEXT NOT NULL,
  months INTEGER NOT NULL,
  discount_bps INTEGER NOT NULL DEFAULT 0,
  base_amount_paise INTEGER NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (plan_id, period_key)
);

CREATE INDEX IF NOT EXISTS idx_plan_periods_plan ON plan_periods (plan_id, sort_order);

-- An assignment remembers the period the client chose. validity_days 0
-- means "use the plan validity".
ALTER TABLE workspace_plans ADD COLUMN period_key TEXT NOT NULL DEFAULT '';
ALTER TABLE workspace_plans ADD COLUMN validity_days INTEGER NOT NULL DEFAULT 0;
