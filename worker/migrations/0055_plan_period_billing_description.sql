-- Each billing period can have its own invoice item description.
-- Existing periods start with the plan description so current invoices stay the same
-- until a cycle description is edited.
ALTER TABLE plan_periods ADD COLUMN billing_description TEXT NOT NULL DEFAULT '';

UPDATE plan_periods
SET billing_description = COALESCE((
  SELECT description FROM plans WHERE plans.plan_id = plan_periods.plan_id
), '')
WHERE billing_description = '';
