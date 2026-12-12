import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activePaymentConfigurations,
  buildWhatsAppPaymentInteractive,
  extractMetaPaymentDetails,
  findActivePaymentConfiguration,
  formatInrPreview,
  isGatewayPaymentProvider,
  lookupWhatsAppPaymentStatus,
  normalizePaymentConfigurations,
  parsePaymentAmountRupees,
  validatePaymentRequestInput
} from '../src/whatsapp-payments.js';

test('normalizePaymentConfigurations flattens Meta nested payment_configurations', () => {
  const rows = normalizePaymentConfigurations({
    data: [{
      payment_configurations: [
        {
          configuration_name: 'razor-main',
          status: 'Active',
          provider_name: 'RazorPay',
          provider_mid: 'mid-1'
        },
        {
          configuration_name: 'Federal_3250_UPI',
          status: 'Active',
          provider_name: 'upi_vpa',
          merchant_vpa: 'helixcer1@fbl'
        },
        {
          configuration_name: 'pending-payu',
          status: 'Needs_Connecting',
          provider_name: 'payu'
        }
      ]
    }]
  });
  assert.equal(rows.length, 3);
  assert.equal(rows[0].providerType, 'razorpay');
  assert.equal(rows[1].providerType, 'upi_vpa');
  const active = activePaymentConfigurations(rows);
  assert.equal(active.length, 2);
  assert.deepEqual(active.map((row) => row.configurationName).sort(), [
    'Federal_3250_UPI',
    'razor-main'
  ]);
});

test('parsePaymentAmountRupees converts INR to Meta value/offset units', () => {
  assert.equal(parsePaymentAmountRupees('420'), 42000);
  assert.equal(parsePaymentAmountRupees('12.34'), 1234);
  assert.equal(formatInrPreview(21000), '₹210.00');
  assert.throws(() => parsePaymentAmountRupees('0'), /greater than zero/i);
  assert.throws(() => parsePaymentAmountRupees('12.345'), /2 decimal/i);
});

test('validatePaymentRequestInput and interactive payload include mandatory tax and item', () => {
  const request = validatePaymentRequestInput({
    configurationName: 'razor-main',
    providerType: 'razorpay',
    amount: '100.00',
    quantity: 2,
    tax: '18.00',
    itemName: 'Service Charge',
    bodyText: 'Please pay ₹218.00 for Service Charge.'
  });
  assert.equal(request.amountValue, 10000);
  assert.equal(request.quantity, 2);
  assert.equal(request.taxValue, 1800);
  assert.equal(request.subtotalValue, 20000);
  assert.equal(request.totalValue, 21800);
  assert.equal(request.goodsType, 'digital-goods');
  assert.match(request.referenceId, /^pay-/);

  const interactive = buildWhatsAppPaymentInteractive(request);
  assert.equal(interactive.type, 'order_details');
  assert.equal(interactive.action.name, 'review_and_pay');
  assert.equal(interactive.action.parameters.currency, 'INR');
  assert.equal(interactive.action.parameters.total_amount.value, 21800);
  assert.equal(interactive.action.parameters.order.tax.value, 1800);
  assert.equal(interactive.action.parameters.order.subtotal.value, 20000);
  assert.equal(interactive.action.parameters.order.items.length, 1);
  assert.equal(interactive.action.parameters.order.items[0].name, 'Service Charge');
  assert.equal(interactive.action.parameters.order.items[0].quantity, 2);
  assert.equal(interactive.action.parameters.order.items[0].amount.value, 10000);
  assert.deepEqual(interactive.action.parameters.order.items[0].importer_address, {
    address_line1: 'India',
    city: 'India',
    zone_code: 'DL',
    postal_code: '110001',
    country_code: 'IN'
  });
  assert.equal(interactive.action.parameters.order.items[0].country_of_origin, 'India');
  assert.equal(interactive.action.parameters.order.items[0].importer_adress, undefined);
  assert.equal(
    interactive.action.parameters.payment_settings[0].payment_gateway.configuration_name,
    'razor-main'
  );
  assert.equal(
    interactive.action.parameters.total_amount.value,
    interactive.action.parameters.order.subtotal.value
      + interactive.action.parameters.order.tax.value
  );
  assert.equal(interactive.body.text, 'Please pay ₹218.00 for Service Charge.');
});

test('gateway providers support Meta payment lookup; UPI intent does not', () => {
  assert.equal(isGatewayPaymentProvider('razorpay'), true);
  assert.equal(isGatewayPaymentProvider('payu'), true);
  assert.equal(isGatewayPaymentProvider('upi_vpa'), false);
});

test('extractMetaPaymentDetails reads payment id and method from Meta payloads', () => {
  assert.deepEqual(extractMetaPaymentDetails({
    transaction: {
      id: 'order_1',
      pg_transaction_id: 'pay_1',
      type: 'razorpay',
      method: { type: 'upi' }
    }
  }), {
    paymentId: 'pay_1',
    gatewayOrderId: 'order_1',
    paymentMethod: 'upi',
    gatewayType: 'razorpay'
  });
  assert.deepEqual(extractMetaPaymentDetails({
    transactions: [
      { id: 'failed', status: 'failed', method: { type: 'card' } },
      { id: 'order_ok', pg_transaction_id: 'pay_ok', status: 'success', type: 'razorpay', method: { type: 'card' } }
    ]
  }), {
    paymentId: 'pay_ok',
    gatewayOrderId: 'order_ok',
    paymentMethod: 'card',
    gatewayType: 'razorpay'
  });
});

test('lookupWhatsAppPaymentStatus calls Meta payments endpoint', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url: String(url), auth: init?.headers?.Authorization || '', hasSignal: Boolean(init?.signal) });
    return {
      ok: true,
      json: async () => ({
        reference_id: 'pay-mxhpw4hq1fd76432',
        status: 'captured',
        transactions: [{
          id: 'order_ABC',
          pg_transaction_id: 'pay_XYZ123',
          type: 'razorpay',
          status: 'success',
          method: { type: 'upi' }
        }]
      })
    };
  };
  const result = await lookupWhatsAppPaymentStatus(
    { META_GRAPH_API_VERSION: 'v26.0' },
    { config: { phoneNumberId: 'pn-1', apiVersion: 'v26.0' } },
    { accessToken: 'token-1' },
    { configurationName: 'Razorpay_Helixcer', referenceId: 'pay-mxhpw4hq1fd76432' },
    fetchImpl
  );
  assert.deepEqual(result, {
    referenceId: 'pay-mxhpw4hq1fd76432',
    status: 'captured',
    paymentId: 'pay_XYZ123',
    gatewayOrderId: 'order_ABC',
    paymentMethod: 'upi',
    gatewayType: 'razorpay'
  });
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    'https://graph.facebook.com/v26.0/pn-1/payments/Razorpay_Helixcer/pay-mxhpw4hq1fd76432'
  );
  assert.equal(calls[0].auth, 'Bearer token-1');
  assert.equal(calls[0].hasSignal, typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function');
});

test('UPI VPA configs use payment_type and payment_configuration', () => {
  const request = validatePaymentRequestInput({
    configurationName: 'Federal_3250_UPI',
    providerType: 'upi_vpa',
    amount: '100.00',
    itemName: 'Payment'
  });
  const interactive = buildWhatsAppPaymentInteractive(request);
  assert.equal(interactive.action.parameters.payment_type, 'upi');
  assert.equal(interactive.action.parameters.payment_configuration, 'Federal_3250_UPI');
  assert.equal(interactive.action.parameters.payment_settings, undefined);
});

test('non-INR currencies are validated but BRL is rejected for the current India flow', () => {
  assert.throws(() => validatePaymentRequestInput({
    configurationName: 'Federal_3250_UPI',
    providerType: 'upi_vpa',
    currency: 'BRL',
    amount: '100.00',
    itemName: 'Service Charge'
  }), /BRL is not implemented/i);
});

test('normalizePaymentConfigurations accepts upi_vpa field aliases and RazorPay casing', () => {
  const rows = normalizePaymentConfigurations({
    data: [
      {
        configuration_name: 'primary-upi',
        status: 'ACTIVE',
        provider_name: 'upi_vpa',
        upi_vpa: 'helixcer1@fbl'
      },
      {
        payment_configurations: [
          {
            configuration_name: 'razor-main',
            status: 'Active',
            provider_name: 'RazorPay',
            provider_mid: 'mid-1'
          }
        ]
      }
    ]
  });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].providerType, 'upi_vpa');
  assert.equal(rows[0].merchantVpa, 'helixcer1@fbl');
  assert.equal(rows[1].providerType, 'razorpay');
  const active = activePaymentConfigurations(rows);
  assert.equal(active.length, 2);
});

test('findActivePaymentConfiguration matches exact Active VPA config among multiples', () => {
  const rows = normalizePaymentConfigurations({
    data: [{
      payment_configurations: [
        {
          configuration_name: 'Federal_3250_UPI',
          status: 'Active',
          provider_name: 'upi_vpa',
          merchant_vpa: 'helixcer1@fbl'
        },
        {
          configuration_name: 'Second_VPA',
          status: 'Active',
          provider_name: 'upi_vpa',
          merchant_vpa: 'helixcer2@fbl'
        },
        {
          configuration_name: 'pending-vpa',
          status: 'Needs_Connecting',
          provider_name: 'upi_vpa',
          merchant_vpa: 'pending@fbl'
        }
      ]
    }]
  });
  const match = findActivePaymentConfiguration(rows, 'Second_VPA');
  assert.equal(match?.configurationName, 'Second_VPA');
  assert.equal(match?.merchantVpa, 'helixcer2@fbl');
  assert.equal(findActivePaymentConfiguration(rows, 'pending-vpa'), null);
  assert.equal(findActivePaymentConfiguration(rows, 'missing'), null);
});
