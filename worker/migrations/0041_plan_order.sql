-- Display order for the plan catalog. Lower numbers appear first.
ALTER TABLE plans ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

-- Keep the order the catalog already shows: active plans, then inactive, by name.
UPDATE plans
SET sort_order = (
  SELECT COUNT(*)
  FROM plans AS older
  WHERE older.status < plans.status
    OR (older.status = plans.status AND older.name COLLATE NOCASE < plans.name COLLATE NOCASE)
    OR (older.status = plans.status AND older.name = plans.name AND older.plan_id < plans.plan_id)
);
