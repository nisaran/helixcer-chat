function missingTable(error) {
  return /no such table/i.test(String(error?.message || error));
}

function channelIdentity(channel) {
  return {
    workspaceId: String(channel?.workspaceId || '').trim(),
    channelId: String(channel?.channelId || '').trim(),
    wabaId: String(channel?.config?.wabaId || '').trim(),
    phoneNumberId: String(channel?.config?.phoneNumberId || '').trim()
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
    channelId: row.channel_id,
    wabaId: row.waba_id || '',
    phoneNumberId: row.phone_number_id || '',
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
    channelId: row.channel_id,
    wabaId: row.waba_id || '',
    phoneNumberId: row.phone_number_id || '',
    createdTimestamp: Number(row.created_timestamp) || 0,
    updatedTimestamp: Number(row.updated_timestamp) || 0,
    syncedAt: row.synced_at || ''
  };
}

export async function whatsAppTemplateSyncedAt(env, workspaceId, channelId) {
  try {
    const row = await env.DB.prepare(`SELECT synced_at FROM whatsapp_template_syncs
      WHERE workspace_id=?1 AND channel_id=?2`).bind(workspaceId, channelId).first();
    return row?.synced_at || '';
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
}

export async function listStoredWhatsAppTemplates(env, workspaceId, { channelId = '', approvedOnly = false } = {}) {
  try {
    const binds = [workspaceId];
    let sql = `SELECT workspace_id,channel_id,template_id,name,language_code,status,category,
        waba_id,phone_number_id,components_json,variables_json,synced_at
      FROM whatsapp_templates WHERE workspace_id=?1`;
    if (channelId) {
      binds.push(channelId);
      sql += ` AND channel_id=?${binds.length}`;
    }
    sql += ' ORDER BY name COLLATE NOCASE, language_code, channel_id';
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
  const { workspaceId, channelId } = channelIdentity(channel);
  if (!workspaceId || !channelId || !name) return null;
  try {
    const row = await env.DB.prepare(`SELECT workspace_id,channel_id,template_id,name,language_code,status,category,
        waba_id,phone_number_id,components_json,variables_json,synced_at
      FROM whatsapp_templates
      WHERE workspace_id=?1 AND channel_id=?2 AND name=?3 AND language_code=?4
      ORDER BY synced_at DESC LIMIT 1`)
      .bind(workspaceId, channelId, name, languageCode).first();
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
      (workspace_id,channel_id,template_id,name,language_code,status,category,waba_id,phone_number_id,
       components_json,variables_json,synced_at)
    VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)
    ON CONFLICT(workspace_id, channel_id, template_id) DO UPDATE SET
      name=excluded.name,
      language_code=excluded.language_code,
      status=excluded.status,
      category=excluded.category,
      waba_id=excluded.waba_id,
      phone_number_id=excluded.phone_number_id,
      components_json=excluded.components_json,
      variables_json=excluded.variables_json,
      synced_at=excluded.synced_at`)
    .bind(
      identity.workspaceId,
      identity.channelId,
      templateId,
      template.name,
      template.language?.code || '',
      template.status || '',
      template.category || '',
      identity.wabaId,
      identity.phoneNumberId,
      JSON.stringify(template.components || []),
      JSON.stringify(template.variables || []),
      syncedAt
    );
}

export async function replaceStoredWhatsAppTemplates(env, channel, templates) {
  const identity = channelIdentity(channel);
  if (!identity.workspaceId || !identity.channelId) return false;
  const syncedAt = new Date().toISOString();
  try {
    const statements = [
      env.DB.prepare('DELETE FROM whatsapp_templates WHERE workspace_id=?1 AND channel_id=?2')
        .bind(identity.workspaceId, identity.channelId),
      env.DB.prepare(`INSERT INTO whatsapp_template_syncs (workspace_id,channel_id,synced_at)
        VALUES (?1,?2,?3)
        ON CONFLICT(workspace_id, channel_id) DO UPDATE SET synced_at=excluded.synced_at`)
        .bind(identity.workspaceId, identity.channelId, syncedAt),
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
  if (!template?.name) return false;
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
  if (!identity.workspaceId || !identity.channelId) return false;
  try {
    await env.DB.prepare(`DELETE FROM whatsapp_templates
      WHERE workspace_id=?1 AND channel_id=?2
        AND (template_id=?3 OR (name=?4 AND (?5 = '' OR language_code=?5)))`)
      .bind(identity.workspaceId, identity.channelId, templateId, name, language).run();
    return true;
  } catch (error) {
    if (missingTable(error)) return false;
    throw error;
  }
}

export async function listStoredWhatsAppPaymentConfigurations(env, workspaceId, channelId) {
  try {
    const result = await env.DB.prepare(`SELECT workspace_id,channel_id,configuration_name,provider_type,provider_name,
        status,merchant_vpa,provider_mid,waba_id,phone_number_id,created_timestamp,updated_timestamp,synced_at
      FROM whatsapp_payment_configurations
      WHERE workspace_id=?1 AND channel_id=?2
      ORDER BY configuration_name COLLATE NOCASE`)
      .bind(workspaceId, channelId).all();
    return (result.results || []).map(storedPaymentConfigurationView).filter(Boolean);
  } catch (error) {
    if (missingTable(error)) return null;
    throw error;
  }
}

export async function replaceStoredWhatsAppPaymentConfigurations(env, channel, rows) {
  const identity = channelIdentity(channel);
  if (!identity.workspaceId || !identity.channelId) return false;
  const syncedAt = new Date().toISOString();
  try {
    const statements = [
      env.DB.prepare('DELETE FROM whatsapp_payment_configurations WHERE workspace_id=?1 AND channel_id=?2')
        .bind(identity.workspaceId, identity.channelId),
      ...(rows || []).filter(row => row?.configurationName).map(row => env.DB.prepare(`INSERT INTO whatsapp_payment_configurations
          (workspace_id,channel_id,configuration_name,provider_type,provider_name,status,merchant_vpa,provider_mid,
           waba_id,phone_number_id,created_timestamp,updated_timestamp,synced_at)
        VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13)`)
        .bind(
          identity.workspaceId,
          identity.channelId,
          row.configurationName,
          row.providerType || '',
          row.providerName || row.providerType || '',
          row.status || '',
          row.merchantVpa || '',
          row.providerMid || '',
          identity.wabaId,
          identity.phoneNumberId,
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
