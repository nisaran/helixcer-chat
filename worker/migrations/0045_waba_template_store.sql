-- Templates and payment configurations belong to the WhatsApp Business Account.
-- Every phone number on that account uses the same saved copy.
CREATE TABLE whatsapp_templates_waba (
  workspace_id TEXT NOT NULL,
  waba_id TEXT NOT NULL,
  template_id TEXT NOT NULL,
  name TEXT NOT NULL,
  language_code TEXT NOT NULL,
  status TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  components_json TEXT NOT NULL DEFAULT '[]',
  variables_json TEXT NOT NULL DEFAULT '[]',
  synced_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, waba_id, template_id)
);

INSERT OR IGNORE INTO whatsapp_templates_waba (
  workspace_id, waba_id, template_id, name, language_code, status, category,
  components_json, variables_json, synced_at
)
SELECT workspace_id, waba_id, template_id, name, language_code, status, category,
  components_json, variables_json, synced_at
FROM whatsapp_templates
WHERE waba_id != '';

DROP TABLE whatsapp_templates;
ALTER TABLE whatsapp_templates_waba RENAME TO whatsapp_templates;

CREATE INDEX IF NOT EXISTS idx_whatsapp_templates_lookup
  ON whatsapp_templates (workspace_id, waba_id, name, language_code);

DROP TABLE whatsapp_template_syncs;
CREATE TABLE whatsapp_template_syncs (
  workspace_id TEXT NOT NULL,
  waba_id TEXT NOT NULL,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, waba_id)
);

CREATE TABLE whatsapp_payment_configurations_waba (
  workspace_id TEXT NOT NULL,
  waba_id TEXT NOT NULL,
  configuration_name TEXT NOT NULL,
  provider_type TEXT NOT NULL DEFAULT '',
  provider_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  merchant_vpa TEXT NOT NULL DEFAULT '',
  provider_mid TEXT NOT NULL DEFAULT '',
  created_timestamp INTEGER NOT NULL DEFAULT 0,
  updated_timestamp INTEGER NOT NULL DEFAULT 0,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, waba_id, configuration_name)
);

INSERT OR IGNORE INTO whatsapp_payment_configurations_waba (
  workspace_id, waba_id, configuration_name, provider_type, provider_name, status,
  merchant_vpa, provider_mid, created_timestamp, updated_timestamp, synced_at
)
SELECT workspace_id, waba_id, configuration_name, provider_type, provider_name, status,
  merchant_vpa, provider_mid, created_timestamp, updated_timestamp, synced_at
FROM whatsapp_payment_configurations
WHERE waba_id != '';

DROP TABLE whatsapp_payment_configurations;
ALTER TABLE whatsapp_payment_configurations_waba RENAME TO whatsapp_payment_configurations;

CREATE INDEX IF NOT EXISTS idx_whatsapp_payment_configurations_waba
  ON whatsapp_payment_configurations (workspace_id, waba_id, status);
