-- Track unused-balance credit on plan changes, and cancel-at-period-end.
ALTER TABLE workspace_subscriptions ADD COLUMN credit_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE workspace_subscriptions ADD COLUMN cancel_at_period_end INTEGER NOT NULL DEFAULT 0;
ALTER TABLE workspace_subscriptions ADD COLUMN replaces_subscription_id TEXT NOT NULL DEFAULT '';
