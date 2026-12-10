import test from 'node:test';
import assert from 'node:assert/strict';
import { findIndianGstState, invoicePlaceOfSupply, isIndiaCountry } from '../src/india-gst-states.js';

test('indian state codes resolve from state names', () => {
  assert.equal(findIndianGstState('Kerala')?.code, '32');
  assert.equal(findIndianGstState('kerala')?.name, 'Kerala');
  assert.equal(isIndiaCountry('India'), true);
});

test('invoice place of supply follows customer state', () => {
  assert.equal(invoicePlaceOfSupply({ state: 'Karnataka' }), 'Karnataka');
  assert.equal(invoicePlaceOfSupply({ state: '' }), '');
});