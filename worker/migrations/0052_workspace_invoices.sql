-- Tax invoices issued for successful Razorpay subscription payments.

CREATE TABLE IF NOT EXISTS workspace_invoices (
  invoice_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  invoice_number TEXT NOT NULL,
  razorpay_payment_id TEXT NOT NULL UNIQUE,
  razorpay_subscription_id TEXT NOT NULL DEFAULT '',
  plan_id TEXT NOT NULL DEFAULT '',
  period_key TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'INR',
  base_amount TEXT NOT NULL DEFAULT '0.00',
  tax_percent TEXT NOT NULL DEFAULT '0.00',
  tax_amount TEXT NOT NULL DEFAULT '0.00',
  total_amount TEXT NOT NULL DEFAULT '0.00',
  invoice_date TEXT NOT NULL DEFAULT '',
  period_start TEXT NOT NULL DEFAULT '',
  period_end TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_workspace_invoices_workspace
  ON workspace_invoices (workspace_id, invoice_date DESC, created_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_workspace_invoices_number
  ON workspace_invoices (invoice_number);