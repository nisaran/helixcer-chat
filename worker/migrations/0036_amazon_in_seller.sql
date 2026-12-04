PRAGMA foreign_keys = ON;

-- Rename Amazon Seller channels to Amazon India Seller (amazon_in_seller).
UPDATE channels
SET provider_type='amazon_in_seller',
    config_json=json_set(
      COALESCE(NULLIF(config_json,''),'{}'),
      '$.authMode',
      'amazon_in_seller_email'
    ),
    updated_at=datetime('now')
WHERE provider_type IN ('amazon_seller', 'amazon_in');

-- Expand flat contact platforms for Amazon India Seller buyer identities.
CREATE TABLE contact_platform_ids_0036 (
  workspace_id TEXT NOT NULL,
  contact_id TEXT NOT NULL REFERENCES contacts(contact_id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN (
    'whatsapp','telegram','instagram','facebook','email','google','amazon_in_seller'
  )),
  profile_id TEXT NOT NULL,
  identity_id TEXT NOT NULL REFERENCES contact_identities(identity_id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (workspace_id, contact_id, platform),
  UNIQUE (identity_id)
);

INSERT INTO contact_platform_ids_0036
  (workspace_id,contact_id,platform,profile_id,identity_id,created_at,updated_at)
SELECT workspace_id,contact_id,platform,profile_id,identity_id,created_at,updated_at
FROM contact_platform_ids;

DROP TABLE contact_platform_ids;
ALTER TABLE contact_platform_ids_0036 RENAME TO contact_platform_ids;

CREATE INDEX IF NOT EXISTS idx_contact_platform_ids_lookup
  ON contact_platform_ids(workspace_id, platform, profile_id);

-- Normalize any interim amazon_in identity rows if present.
UPDATE contact_identities
SET platform='amazon_in_seller', updated_at=datetime('now')
WHERE platform IN ('amazon_in', 'amazon_seller');
