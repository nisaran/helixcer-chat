function missingTable(error) {
  return /no such table/i.test(String(error?.message || error));
}

function channelIdentity(channel) {
  return {
    workspaceId: String(channel?.workspaceId || '').trim(),
    channelId: String(channel?.channelId || '').trim(),
    wabaId: String(channel?.config?.wabaId || '').trim()
  };
}

function parseJson(value, fallback) {
  try {
    const parsed = JSON.parse(value || '');
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

async function runBatch(env, statements) {
  if (!statements.length) return;
  if (typeof env.DB.batch === 'function') {
    for (let index = 0; index < statements.length; index += 40) {
      await env.DB.batch(statements.slice(index, index + 40));
    }
    return;
  }
  for (const statement of statements) await statement.run();
}

const TEMPLATE_COLUMNS = `workspace_id,waba_id,template_id,name,language_code,status,category,
  components_json,variables_json,synced_at`;

export function storedTemplateView(row) {
  if (!row) return null;
  const languageCode = String(row.language_code || '');
  return {
    templateId: row.template_id,
    id: row.template_id,
    name: row.name,
    language: { code: languageCode },
    status: row.status,
    category: row.category || '',
    components: parseJson(row.components_json, []),
    variables: parseJson(row.variables_json, []),
    wabaId: row.waba_id || '',
    syncedAt: row.synced_at || ''
  };
}

export function storedPaymentConfigurationView(row) {
  if (!row) return null;
  return {
    configurationName: row.configuration_name,
    providerType: row.provider_type || '',
    providerName: row.provider_name || row.provider_type || '',
    status: row.status || '',
    merchantVpa: row.merchant_vpa || '',
    providerMid: row.provider_mid || '',
    wabaId: row.waba_id || '',
    createdTimestamp: Number(row.created_timestamp) || 0,
    updatedTimestamp: Number(row.updated_timestamp) || 0,
    syncedAt: row.synced_at || ''
  };
}

export function templatesForWhatsAppChannel(templates, channel, { allowUntagged = false } = {}) {
  const wabaId = String(channel?.config?.wabaId || '').trim();
  const channelId = String(channel?.channelId || '').trim();
  return (templates || []).flatMap(template => {
    if (!template) return [];
    const templateWaba = String(template.wabaId || '').trim();
    if (templateWaba) {
      if (!wabaId || templateWaba !== wabaId) return [];
    } else if (!allowUntagged) {
      return [];
    }
    return [{
      ...template,
      wabaId: templateWaba || wabaId,
      channelId
    }];
  });
}

export function paymentConfigurationsForWhatsAppChannel(rows, channel, { allowUntagged = false } = {}) {
  const wabaId = String(channel?.config?.wabaId || '').trim();
  const channelId = String(channel?.channelId || '').trim();
  const phoneNumberId = String(channel?.config?.phoneNumberId || '').trim();
  return (rows || []).flatMap(row => {
    if (!row?.configurationName) return [];
    const rowWaba = String(row.wabaId || '').trim();
    if (rowWaba) {
      if (!wabaId || rowWaba !== wabaId) return [];
    } else if (!allowUntagged) {
      return [];
    }
    return [{
      ...row,
      wabaId: rowWaba || wabaId,
      channelId,
      phoneNumberId
    }];
  });
}

export async function whatsAppTemplateSyncedAt(env, workspaceId, wabaId) {
  if (!wabaId) return '';
  try {
    const row = await env.DB.prepare(`SELECT synced_at FROM whatsapp_template_syncs
      WHERE workspace_id=?1 AND waba_id=?2`).bind(workspaceId, wabaId).first();
    return row?.synced_at || '';
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
}

export async function listStoredWhatsAppTemplates(env, workspaceId, { wabaId = '', approvedOnly = false } = {}) {
  try {
    const binds = [workspaceId];
    let sql = `SELECT ${TEMPLATE_COLUMNS} FROM whatsapp_templates WHERE workspace_id=?1`;
    if (wabaId) {
      binds.push(wabaId);
      sql += ` AND waba_id=?${binds.length}`;
    }
    sql += ' ORDER BY name COLLATE NOCASE, language_code, waba_id';
    const result = await env.DB.prepare(sql).bind(...binds).all();
    return (result.results || [])
      .map(storedTemplateView)
      .filter(item => item && (!approvedOnly || item.status === 'APPROVED'));
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
}

export async function findStoredWhatsAppTemplate(env, channel, name, languageCode) {
  const { workspaceId, wabaId } = channelIdentity(channel);
  if (!workspaceId || !wabaId || !name) return null;
  try {
    const row = await env.DB.prepare(`SELECT ${TEMPLATE_COLUMNS} FROM whatsapp_templates
      WHERE workspace_id=?1 AND waba_id=?2 AND name=?3 AND language_code=?4
      ORDER BY synced_at DESC LIMIT 1`)
      .bind(workspaceId, wabaId, name, languageCode).first();
    return storedTemplateView(row);
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
}

function templateInsert(env, channel, template, syncedAt) {
  const identity = channelIdentity(channel);
  const templateId = String(template.templateId || template.id || `${template.name}:${template.language?.code || ''}`);
  return env.DB.prepare(`INSERT INTO whatsapp_templates
      (workspace_id,waba_id,template_id,name,language_code,status,category,components_json,variables_json,synced_at)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)
    ON CONFLICT(workspace_id, waba_id, template_id) DO UPDATE SET
      name=excluded.name,
      language_code=excluded.language_code,
      status=excluded.status,
      category=excluded.category,
      components_json=excluded.components_json,
      variables_json=excluded.variables_json,
      synced_at=excluded.synced_at`)
    .bind(
      identity.workspaceId,
      identity.wabaId,
      templateId,
      template.name,
      template.language?.code || '',
      template.status || '',
      template.category || '',
      JSON.stringify(template.components || []),
      JSON.stringify(template.variables || []),
      syncedAt
    );
}

export async function replaceStoredWhatsAppTemplates(env, channel, templates) {
  const identity = channelIdentity(channel);
  if (!identity.workspaceId || !identity.wabaId) return false;
  const syncedAt = new Date().toISOString();
  try {
    const statements = [
      env.DB.prepare('DELETE FROM whatsapp_templates WHERE workspace_id=?1 AND waba_id=?2')
        .bind(identity.workspaceId, identity.wabaId),
      env.DB.prepare(`INSERT INTO whatsapp_template_syncs (workspace_id,waba_id,synced_at)
        VALUES (?1,?2,?3)
        ON CONFLICT(workspace_id, waba_id) DO UPDATE SET synced_at=excluded.synced_at`)
        .bind(identity.workspaceId, identity.wabaId, syncedAt),
      ...(templates || []).filter(item => item?.name).map(item => templateInsert(env, channel, item, syncedAt))
    ];
    await runBatch(env, statements);
    return true;
  } catch (error) {
    if (missingTable(error)) return false;
    throw error;
  }
}

export async function upsertStoredWhatsAppTemplate(env, channel, template) {
  if (!template?.name || !channelIdentity(channel).wabaId) return false;
  try {
    await templateInsert(env, channel, template, new Date().toISOString()).run();
    return true;
  } catch (error) {
    if (missingTable(error)) return false;
    throw error;
  }
}

export async function deleteStoredWhatsAppTemplate(env, channel, { templateId = '', name = '', language = '' } = {}) {
  const identity = channelIdentity(channel);
  if (!identity.workspaceId || !identity.wabaId) return false;
  try {
    await env.DB.prepare(`DELETE FROM whatsapp_templates
      WHERE workspace_id=?1 AND waba_id=?2
        AND (template_id=?3 OR (name=?4 AND (?5 = '' OR language_code=?5)))`)
      .bind(identity.workspaceId, identity.wabaId, templateId, name, language).run();
    return true;
  } catch (error) {
    if (missingTable(error)) return false;
    throw error;
  }
}

export async function listStoredWhatsAppPaymentConfigurations(env, workspaceId, wabaId) {
  if (!wabaId) return [];
  try {
    const result = await env.DB.prepare(`SELECT workspace_id,waba_id,configuration_name,provider_type,provider_name,
        status,merchant_vpa,provider_mid,created_timestamp,updated_timestamp,synced_at
      FROM whatsapp_payment_configurations
      WHERE workspace_id=?1 AND waba_id=?2
      ORDER BY configuration_name COLLATE NOCASE`)
      .bind(workspaceId, wabaId).all();
    return (result.results || []).map(storedPaymentConfigurationView).filter(Boolean);
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
}

export async function replaceStoredWhatsAppPaymentConfigurations(env, channel, rows) {
  const identity = channelIdentity(channel);
  if (!identity.workspaceId || !identity.wabaId) return false;
  const syncedAt = new Date().toISOString();
  try {
    const statements = [
      env.DB.prepare('DELETE FROM whatsapp_payment_configurations WHERE workspace_id=?1 AND waba_id=?2')
        .bind(identity.workspaceId, identity.wabaId),
      ...(rows || []).filter(row => row?.configurationName).map(row => env.DB.prepare(`INSERT INTO whatsapp_payment_configurations
          (workspace_id,waba_id,configuration_name,provider_type,provider_name,status,merchant_vpa,provider_mid,
           created_timestamp,updated_timestamp,synced_at)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)`)
        .bind(
          identity.workspaceId,
          identity.wabaId,
          row.configurationName,
          row.providerType || '',
          row.providerName || row.providerType || '',
          row.status || '',
          row.merchantVpa || '',
          row.providerMid || '',
          Number(row.createdTimestamp) || 0,
          Number(row.updatedTimestamp) || 0,
          syncedAt
        ))
    ];
    await runBatch(env, statements);
    return true;
  } catch (error) {
    if (missingTable(error)) return false;
    throw error;
  }
}
