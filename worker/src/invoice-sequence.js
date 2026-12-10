import { businessToday } from './plans.js';
import { formatInvoiceNumber, invoiceSequencePeriodKey } from './invoice-number.js';
import { getBillingConfig } from './billing-config.js';

function missingTable(error) {
  return /no such table|no such column/i.test(String(error?.message || error));
}

/** Apply annual reset (when configured) then allocate and persist the next invoice number. */
export async function allocateInvoiceNumber(env, { invoiceDate = businessToday() } = {}) {
  const config = (await getBillingConfig(env)).item;
  const periodKey = invoiceSequencePeriodKey(config, invoiceDate);
  let row;
  try {
    row = await env.DB.prepare(`SELECT invoice_next_number,invoice_sequence_key
      FROM billing_config WHERE config_id='default' LIMIT 1`).first();
  } catch (error) {
    if (missingTable(error)) {
      return formatInvoiceNumber(config, config.invoiceNextNumber || 1, invoiceDate);
    }
    throw error;
  }

  let nextNumber = Math.max(1, Number(row?.invoice_next_number) || 1);
  const storedKey = String(row?.invoice_sequence_key || '');
  if (periodKey !== 'all' && storedKey !== periodKey) {
    nextNumber = 1;
  }
  const assigned = nextNumber;
  const now = new Date().toISOString();
  await env.DB.prepare(`UPDATE billing_config
    SET invoice_next_number=?1, invoice_sequence_key=?2, updated_at=?3
    WHERE config_id='default'`).bind(assigned + 1, periodKey, now).run();
  return formatInvoiceNumber(config, assigned, invoiceDate);
}