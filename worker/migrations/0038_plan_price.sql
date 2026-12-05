-- Plan price is a base amount plus a tax percent. Tax amount and total are
-- derived from those two values. Amounts are stored in paise. The tax rate is
-- stored in basis points (18% = 1800). Billing collection is not connected.
ALTER TABLE plans ADD COLUMN base_amount_paise INTEGER NOT NULL DEFAULT 0;
ALTER TABLE plans ADD COLUMN tax_rate_bps INTEGER NOT NULL DEFAULT 0;
