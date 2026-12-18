PRAGMA foreign_keys = ON;

-- Confirmation auto-replies when a contact sends an opt-in / opt-out phrase.
ALTER TABLE workspace_message_opt_in ADD COLUMN whatsapp_opt_in_auto_reply_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE workspace_message_opt_in ADD COLUMN whatsapp_opt_in_auto_reply_message TEXT NOT NULL DEFAULT '';
ALTER TABLE workspace_message_opt_in ADD COLUMN whatsapp_opt_out_auto_reply_enabled INTEGER NOT NULL DEFAULT 0;
ALTER TABLE workspace_message_opt_in ADD COLUMN whatsapp_opt_out_auto_reply_message TEXT NOT NULL DEFAULT '';
