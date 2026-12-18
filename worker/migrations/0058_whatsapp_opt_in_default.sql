PRAGMA foreign_keys = ON;

-- Unset WhatsApp Opt-In is treated as Opt-In. Persist that for existing contacts
-- and keep new creates aligned with the same default.
UPDATE contacts
SET
  whatsapp_opt_in = 'Opt-In',
  whatsapp_opt_in_updated_at = CASE
    WHEN COALESCE(whatsapp_opt_in_updated_at, '') = '' THEN datetime('now')
    ELSE whatsapp_opt_in_updated_at
  END,
  whatsapp_opt_in_source = CASE
    WHEN COALESCE(whatsapp_opt_in_source, '') = '' THEN 'default'
    ELSE whatsapp_opt_in_source
  END
WHERE COALESCE(whatsapp_opt_in, '') = '';
