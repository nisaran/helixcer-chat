-- Public client sign-up stays pending until the email link or code is confirmed.
-- plan_choice is empty for workspaces created by an admin. "required" means the
-- owner must pick a plan on first sign-in. "support:<planId>" is a paid plan
-- waiting for support. Billing collection is not connected.
CREATE TABLE IF NOT EXISTS signup_verifications (
  signup_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  company_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  consumed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_signup_verifications_email
  ON signup_verifications (email, created_at);

ALTER TABLE workspaces ADD COLUMN plan_choice TEXT NOT NULL DEFAULT '';
