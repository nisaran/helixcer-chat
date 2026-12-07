-- Link Helixcer plan periods to Razorpay Subscription Plan IDs, and track
-- one Razorpay subscription lifecycle per workspace for self-serve billing.

ALTER TABLE plan_periods ADD COLUMN razorpay_plan_id TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS workspace_subscriptions (
  subscription_row_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  period_key TEXT NOT NULL,
  razorpay_plan_id TEXT NOT NULL,
  razorpay_subscription_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL,
  grace_until TEXT NOT NULL DEFAULT '',
  current_start TEXT NOT NULL DEFAULT '',
  current_end TEXT NOT NULL DEFAULT '',
  last_payment_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_workspace_subscriptions_workspace
  ON workspace_subscriptions (workspace_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_workspace_subscriptions_grace
  ON workspace_subscriptions (status, grace_until);

-- Map live catalog periods to the Razorpay plans created for Helixcer Chat.
UPDATE plan_periods
SET razorpay_plan_id = 'plan_U9EflVHGyB7zAT'
WHERE period_key = 'quarterly'
  AND plan_id = (SELECT plan_id FROM plans WHERE name = 'Basic' LIMIT 1);

UPDATE plan_periods
SET razorpay_plan_id = 'plan_U9Ehmen3gkpiYt'
WHERE period_key = 'yearly'
  AND plan_id = (SELECT plan_id FROM plans WHERE name = 'Basic' LIMIT 1);

UPDATE plan_periods
SET razorpay_plan_id = 'plan_U9EjBGrxD2F1pf'
WHERE period_key = 'monthly'
  AND plan_id = (SELECT plan_id FROM plans WHERE name = 'Advanced' LIMIT 1);

UPDATE plan_periods
SET razorpay_plan_id = 'plan_U9El9fmpsn3AN0'
WHERE period_key = 'quarterly'
  AND plan_id = (SELECT plan_id FROM plans WHERE name = 'Advanced' LIMIT 1);

UPDATE plan_periods
SET razorpay_plan_id = 'plan_U9EmPB1vVbEjWm'
WHERE period_key = 'yearly'
  AND plan_id = (SELECT plan_id FROM plans WHERE name = 'Advanced' LIMIT 1);

UPDATE plan_periods
SET razorpay_plan_id = 'plan_U9EopzTNghouOa'
WHERE period_key = 'monthly'
  AND plan_id = (SELECT plan_id FROM plans WHERE name = 'Unlimited' LIMIT 1);

UPDATE plan_periods
SET razorpay_plan_id = 'plan_U9Es4j9F9MiMrX'
WHERE period_key = 'quarterly'
  AND plan_id = (SELECT plan_id FROM plans WHERE name = 'Unlimited' LIMIT 1);

UPDATE plan_periods
SET razorpay_plan_id = 'plan_U9EvNyaFHpUrgO'
WHERE period_key = 'yearly'
  AND plan_id = (SELECT plan_id FROM plans WHERE name = 'Unlimited' LIMIT 1);
