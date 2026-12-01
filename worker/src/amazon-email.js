/**
 * Amazon Buyer-Seller Messaging mailboxes.
 * Each Helixcer Amazon channel uses {channelId}@{AMAZON_SELLER_EMAIL_DOMAIN}.
 */

const DEFAULT_AMAZON_SELLER_EMAIL_DOMAIN = 'chat.amazon.helixcer.com';

export function amazonSellerEmailDomain(env = {}) {
  const domain = String(env.AMAZON_SELLER_EMAIL_DOMAIN || DEFAULT_AMAZON_SELLER_EMAIL_DOMAIN)
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\.+$/, '');
  if (!domain || !domain.includes('.')) {
    throw new Error('AMAZON_SELLER_EMAIL_DOMAIN must be a hostname like chat.amazon.helixcer.com');
  }
  return domain;
}

export function amazonSellerMailbox(env, channelId) {
  const id = String(channelId || '').trim();
  if (!id) throw new Error('channelId is required for the Amazon seller mailbox.');
  if (!/^[A-Za-z0-9._+-]+$/.test(id)) {
    throw new Error('channelId has invalid characters for an email local-part.');
  }
  return `${id}@${amazonSellerEmailDomain(env)}`;
}
