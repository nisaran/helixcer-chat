-- Billing contact fields used for Razorpay subscriptions; saved with workspace profile.
ALTER TABLE workspaces ADD COLUMN billing_name TEXT NOT NULL DEFAULT '';
ALTER TABLE workspaces ADD COLUMN phone TEXT NOT NULL DEFAULT '';
