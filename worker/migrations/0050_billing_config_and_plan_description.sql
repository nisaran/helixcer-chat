-- Platform billing/invoice seller config, plan invoice description,
-- and keep Razorpay plan IDs editable from admin (column already on plan_periods).

ALTER TABLE plans ADD COLUMN description TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS billing_config (
  config_id TEXT PRIMARY KEY,
  company_name TEXT NOT NULL DEFAULT '',
  trade_name TEXT NOT NULL DEFAULT '',
  address_line1 TEXT NOT NULL DEFAULT '',
  address_line2 TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT 'India',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  place_of_supply_state TEXT NOT NULL DEFAULT '',
  state_code TEXT NOT NULL DEFAULT '',
  invoice_title TEXT NOT NULL DEFAULT 'Tax Invoice',
  invoice_prefix TEXT NOT NULL DEFAULT 'HC',
  invoice_next_number INTEGER NOT NULL DEFAULT 1,
  invoice_number_padding INTEGER NOT NULL DEFAULT 4,
  invoice_item_source TEXT NOT NULL DEFAULT 'plan_name'
    CHECK (invoice_item_source IN ('plan_name', 'plan_description', 'custom')),
  invoice_item_custom TEXT NOT NULL DEFAULT '',
  hsn_sac TEXT NOT NULL DEFAULT '',
  hsn_sac_label TEXT NOT NULL DEFAULT 'SAC',
  tax_label TEXT NOT NULL DEFAULT 'GST',
  currency TEXT NOT NULL DEFAULT 'INR',
  footer_note TEXT NOT NULL DEFAULT '',
  terms TEXT NOT NULL DEFAULT '',
  show_gstin INTEGER NOT NULL DEFAULT 1,
  show_hsn INTEGER NOT NULL DEFAULT 1,
  show_address INTEGER NOT NULL DEFAULT 1,
  show_buyer_gstin INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT '',
  updated_by TEXT NOT NULL DEFAULT ''
);

INSERT OR IGNORE INTO billing_config (config_id, country, invoice_title, invoice_prefix, invoice_next_number,
  invoice_number_padding, invoice_item_source, hsn_sac_label, tax_label, currency,
  show_gstin, show_hsn, show_address, show_buyer_gstin, updated_at)
VALUES ('default', 'India', 'Tax Invoice', 'HC', 1, 4, 'plan_name', 'SAC', 'GST', 'INR', 1, 1, 1, 1, '');
