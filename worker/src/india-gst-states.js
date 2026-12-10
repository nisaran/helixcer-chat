/** Indian states and union territories with GST state/UT codes (for billing config). */
export const INDIAN_GST_STATES = [
  { name: 'Jammu and Kashmir', code: '01' },
  { name: 'Himachal Pradesh', code: '02' },
  { name: 'Punjab', code: '03' },
  { name: 'Chandigarh', code: '04' },
  { name: 'Uttarakhand', code: '05' },
  { name: 'Haryana', code: '06' },
  { name: 'Delhi', code: '07' },
  { name: 'Rajasthan', code: '08' },
  { name: 'Uttar Pradesh', code: '09' },
  { name: 'Bihar', code: '10' },
  { name: 'Sikkim', code: '11' },
  { name: 'Arunachal Pradesh', code: '12' },
  { name: 'Nagaland', code: '13' },
  { name: 'Manipur', code: '14' },
  { name: 'Mizoram', code: '15' },
  { name: 'Tripura', code: '16' },
  { name: 'Meghalaya', code: '17' },
  { name: 'Assam', code: '18' },
  { name: 'West Bengal', code: '19' },
  { name: 'Jharkhand', code: '20' },
  { name: 'Odisha', code: '21' },
  { name: 'Chhattisgarh', code: '22' },
  { name: 'Madhya Pradesh', code: '23' },
  { name: 'Gujarat', code: '24' },
  { name: 'Dadra and Nagar Haveli and Daman and Diu', code: '26' },
  { name: 'Maharashtra', code: '27' },
  { name: 'Andhra Pradesh', code: '37' },
  { name: 'Karnataka', code: '29' },
  { name: 'Goa', code: '30' },
  { name: 'Lakshadweep', code: '31' },
  { name: 'Kerala', code: '32' },
  { name: 'Tamil Nadu', code: '33' },
  { name: 'Puducherry', code: '34' },
  { name: 'Andaman and Nicobar Islands', code: '35' },
  { name: 'Telangana', code: '36' },
  { name: 'Ladakh', code: '38' }
];

const BY_NAME = new Map(
  INDIAN_GST_STATES.map((row) => [normalizeIndianStateName(row.name), row])
);

function normalizeIndianStateName(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isIndiaCountry(country) {
  const text = String(country || '').trim().toLowerCase();
  return text === 'india' || text === 'in';
}

export function findIndianGstState(stateName) {
  const key = normalizeIndianStateName(stateName);
  if (!key) return null;
  const exact = BY_NAME.get(key);
  if (exact) return exact;
  const alias = INDIAN_GST_STATES.find((row) => {
    const name = normalizeIndianStateName(row.name);
    return name.startsWith(key) || key.startsWith(name);
  });
  return alias || null;
}

/** Place of supply for tax invoices follows the customer (billing) state. */
export function invoicePlaceOfSupply(buyer = {}) {
  return String(buyer.state || '').trim();
}