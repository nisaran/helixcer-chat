/**
 * WhatsApp Official Business Account (OBA, "blue tick") helpers.
 * Docs: GET /{PHONE_NUMBER_ID}?fields=is_official_business_account
 *       POST /{PHONE_NUMBER_ID}/official_business_account
 */

export const OBA_STATUSES = Object.freeze(['none', 'pending', 'approved', 'rejected']);

const MAX_SUPPORTING_LINKS = 5;

function asText(value) {
  return String(value ?? '').trim();
}

function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  return error;
}

function requiredText(value, label, maximum) {
  const text = asText(value);
  if (!text) throw invalid(`${label} is required.`);
  if (text.length > maximum) throw invalid(`${label} may be at most ${maximum} characters.`);
  return text;
}

function optionalText(value, label, maximum) {
  const text = asText(value);
  if (text.length > maximum) throw invalid(`${label} may be at most ${maximum} characters.`);
  return text;
}

function httpsUrl(value, label) {
  const text = asText(value);
  let url;
  try {
    url = new URL(text);
  } catch {
    throw invalid(`${label} must be a valid https:// link.`);
  }
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw invalid(`${label} must be a valid https:// link.`);
  }
  if (text.length > 512) throw invalid(`${label} may be at most 512 characters.`);
  return url.toString();
}

export function validateWhatsAppObaRequest(input = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const rawLinks = Array.isArray(source.supportingLinks)
    ? source.supportingLinks
    : asText(source.supportingLinks).split(/\r?\n/);
  const links = [...new Set(rawLinks.map(asText).filter(Boolean))];
  if (links.length > MAX_SUPPORTING_LINKS) {
    throw invalid(`Add at most ${MAX_SUPPORTING_LINKS} supporting links.`);
  }
  return {
    businessWebsiteUrl: httpsUrl(source.businessWebsiteUrl, 'Business website'),
    primaryCountryOfOperation: requiredText(source.primaryCountryOfOperation, 'Country of operation', 80),
    primaryLanguage: requiredText(source.primaryLanguage, 'Primary language', 80),
    parentBusinessOrBrand: optionalText(source.parentBusinessOrBrand, 'Parent business or brand', 160),
    additionalSupportingInformation: optionalText(source.additionalSupportingInformation, 'Additional information', 1000),
    supportingLinks: links.map((link, index) => httpsUrl(link, `Supporting link ${index + 1}`))
  };
}

export function whatsAppObaRequestBody(request) {
  const body = {
    business_website_url: request.businessWebsiteUrl,
    primary_country_of_operation: request.primaryCountryOfOperation,
    primary_language: request.primaryLanguage
  };
  if (request.parentBusinessOrBrand) body.parent_business_or_brand = request.parentBusinessOrBrand;
  if (request.additionalSupportingInformation) {
    body.additional_supporting_information = request.additionalSupportingInformation;
  }
  if (request.supportingLinks.length) body.supporting_links = request.supportingLinks;
  return body;
}

function statusFromMeta(value) {
  const text = asText(value).toLowerCase();
  if (!text) return '';
  if (text.includes('approved') || text === 'verified') return 'approved';
  if (text.includes('reject') || text.includes('denied') || text.includes('declined')) return 'rejected';
  if (text.includes('pending') || text.includes('review') || text.includes('progress') || text.includes('submitted')) {
    return 'pending';
  }
  if (text.includes('not_started') || text === 'none') return 'none';
  return '';
}

/**
 * Resolve the OBA status from a phone-number node response. Meta reports the
 * approved flag reliably; a detailed request status is used when it is present.
 */
export function parseWhatsAppObaStatus(data, { requested = false } = {}) {
  const source = data && typeof data === 'object' ? data : {};
  if (source.is_official_business_account === true) return 'approved';
  const nested = source.official_business_account;
  const detailed = statusFromMeta(
    typeof nested === 'string' ? nested : (nested?.oba_status || nested?.status)
  );
  if (detailed === 'approved' || detailed === 'rejected') return detailed;
  if (detailed === 'pending') return 'pending';
  if (requested) return 'pending';
  return 'none';
}

export function publicWhatsAppObaState(config = {}) {
  const status = OBA_STATUSES.includes(config.obaStatus) ? config.obaStatus : '';
  return {
    obaStatus: status,
    obaCheckedAt: asText(config.obaCheckedAt),
    obaRequestedAt: asText(config.obaRequestedAt)
  };
}
