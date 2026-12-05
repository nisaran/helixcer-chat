-- Saved WhatsApp templates and payment configurations.
-- The templates page and its Sync button refresh these rows from Meta.
-- Chat and campaigns read the saved rows.
CREATE TABLE IF NOT EXISTS whatsapp_templates (
  workspace_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  template_id TEXT NOT NULL,
  name TEXT NOT NULL,
  language_code TEXT NOT NULL,
  status TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  waba_id TEXT NOT NULL DEFAULT '',
  phone_number_id TEXT NOT NULL DEFAULT '',
  components_json TEXT NOT NULL DEFAULT '[]',
  variables_json TEXT NOT NULL DEFAULT '[]',
  synced_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, channel_id, template_id)
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_templates_lookup
  ON whatsapp_templates (workspace_id, channel_id, name, language_code);

CREATE TABLE IF NOT EXISTS whatsapp_template_syncs (
  workspace_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, channel_id)
);

CREATE TABLE IF NOT EXISTS whatsapp_payment_configurations (
  workspace_id TEXT NOT NULL,
  channel_id TEXT NOT NULL,
  configuration_name TEXT NOT NULL,
  provider_type TEXT NOT NULL DEFAULT '',
  provider_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  merchant_vpa TEXT NOT NULL DEFAULT '',
  provider_mid TEXT NOT NULL DEFAULT '',
  waba_id TEXT NOT NULL DEFAULT '',
  phone_number_id TEXT NOT NULL DEFAULT '',
  created_timestamp INTEGER NOT NULL DEFAULT 0,
  updated_timestamp INTEGER NOT NULL DEFAULT 0,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, channel_id, configuration_name)
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_payment_configurations_channel
  ON whatsapp_payment_configurations (workspace_id, channel_id, status);
