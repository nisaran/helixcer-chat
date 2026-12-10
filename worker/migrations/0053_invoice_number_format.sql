-- Invoice prefix/suffix templates, financial year bounds, and annual sequence reset.

ALTER TABLE billing_config ADD COLUMN invoice_suffix TEXT NOT NULL DEFAULT '';
ALTER TABLE billing_config ADD COLUMN financial_year_start_day INTEGER NOT NULL DEFAULT 1;
ALTER TABLE billing_config ADD COLUMN financial_year_start_month INTEGER NOT NULL DEFAULT 4;
ALTER TABLE billing_config ADD COLUMN financial_year_end_day INTEGER NOT NULL DEFAULT 31;
ALTER TABLE billing_config ADD COLUMN financial_year_end_month INTEGER NOT NULL DEFAULT 3;
ALTER TABLE billing_config ADD COLUMN invoice_reset_day INTEGER NOT NULL DEFAULT 0;
ALTER TABLE billing_config ADD COLUMN invoice_reset_month INTEGER NOT NULL DEFAULT 0;
ALTER TABLE billing_config ADD COLUMN invoice_sequence_key TEXT NOT NULL DEFAULT '';