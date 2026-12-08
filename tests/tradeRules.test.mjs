/**
 * @file Node tests for owned-quantity limits, independent receiving variants, inventory non-mutation,
 * and missing/zero/finish-specific prices.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addGiving,
  addReceiving,
  changeTradeQuantity,
  estimate,
  priceInCents,
} from '../src/domain/tradeRules.js';
const card = { id: 'card', finishes: ['nonfoil', 'foil'] };
test('giving quantities are bounded and never mutate the owned entry', () => {
  const owned = { id: 'entry', card, quantity: 2, finish: 'foil' };
  const draft = addGiving([], owned);
  assert.equal(draft[0].quantity, 1);
  assert.equal(owned.quantity, 2);
  assert.equal(addGiving(draft, owned).length, 1);
  assert.throws(() => changeTradeQuantity(draft, 'entry', 3, 2));
  assert.equal(changeTradeQuantity(draft, 'entry', 2, 2)[0].quantity, 2);
  assert.equal(owned.quantity, 2);
});
test('receiving keeps finishes separate and has no ownership side effects', () => {
  const foil = addReceiving([], card, { quantity: 2, condition: 'Near Mint', finish: 'foil' });
  const both = addReceiving(foil, card, { quantity: 1, condition: 'Near Mint', finish: 'nonfoil' });
  assert.equal(both.length, 2);
  assert.equal(foil.length, 1);
});
test('estimates distinguish zero, missing and different finishes', () => {
  const lines = [
    { card, finish: 'foil', quantity: 3 },
    { card: { id: 'missing' }, finish: 'nonfoil', quantity: 1 },
  ];
  assert.deepEqual(estimate(lines, { card: { nonfoil: 100, foil: 250 } }), {
    total: 750,
    missing: 1,
  });
  assert.deepEqual(estimate([lines[0]], { card: { foil: 0 } }), { total: 0, missing: 0 });
  assert.equal(priceInCents('4.50'), 450);
  assert.equal(priceInCents('0.00'), 0);
  assert.equal(priceInCents(null), null);
  assert.equal(priceInCents('-2'), null);
});
