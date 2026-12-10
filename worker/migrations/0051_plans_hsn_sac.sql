-- SAC / HSN codes are configured per plan (invoice line item), not globally in billing config.

ALTER TABLE plans ADD COLUMN hsn_sac TEXT NOT NULL DEFAULT '';