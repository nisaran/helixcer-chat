-- How many calendar days a plan stays in effect, counted from the date it is
-- applied. The start date is day one. 0 means the plan does not expire.
-- A free trial is a plan with a number of days. Editing this value changes
-- clients already on the plan. Billing collection is not connected.
ALTER TABLE plans ADD COLUMN validity_days INTEGER NOT NULL DEFAULT 0;
