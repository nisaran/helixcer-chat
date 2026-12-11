-- Special clients can have an admin-applied plan renew without payment.
-- Normal assignments stay at 0 and expire on their normal end date.
ALTER TABLE workspace_plans ADD COLUMN auto_renew INTEGER NOT NULL DEFAULT 0;
