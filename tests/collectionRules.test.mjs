/**
 * @file Node tests for immutable collection updates, variant metadata, valid
 * quantities/prices/finishes, and compatibility with older saved entries.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCard,
  parseCollection,
  purchasePriceMinor,
  removeCard,
  setQuantity,
} from '../src/domain/collectionRules.js';
const card = {
  id: 'printing-1',
  name: 'Lightning Bolt',
  typeLine: 'Instant',
  setName: 'Test',
  setCode: 'tst',
  collectorNumber: '1',
  rarity: 'common',
  manaCost: '{R}',
  faces: [{ name: 'Lightning Bolt', text: 'Deal 3 damage.' }],
};
test('adding a printing increments it; different printings remain separate', () => {
  const original = addCard([], card);
  const updated = addCard(original, card);
  assert.equal(original[0].quantity, 1);
  assert.equal(updated[0].quantity, 2);
  assert.equal(addCard(updated, { ...card, id: 'printing-2' }).length, 2);
});
test('invalid quantities are rejected without removing entries', () => {
  const entries = addCard([], card);
  for (const quantity of [0, -1, 1.5, NaN, 10000])
    assert.throws(() => setQuantity(entries, entries[0].id, quantity));
  assert.equal(setQuantity(entries, entries[0].id, 9)[0].quantity, 9);
  assert.deepEqual(removeCard(entries, entries[0].id), []);
});
test('collection survives a JSON round trip and corrupt data is rejected', () => {
  const entries = addCard([], card);
  assert.deepEqual(parseCollection(JSON.stringify({ version: 1, entries })), entries);
  assert.deepEqual(parseCollection(null), []);
  assert.throws(() => parseCollection('broken'));
  assert.throws(() => parseCollection(JSON.stringify({ version: 2, entries })));
  assert.throws(() =>
    parseCollection(JSON.stringify({ version: 1, entries: [...entries, ...entries] })),
  );
});

test('ownership variants retain quantity, finish, condition, price and flags independently', () => {
  const printing = { ...card, finishes: ['nonfoil', 'foil'] };
  const base = addCard([], printing, { quantity: 3 });
  const foil = addCard(base, printing, {
    quantity: 2,
    finish: 'foil',
    condition: 'Lightly Played',
    purchasePriceMinor: 450,
    favorite: true,
    availableForTrade: true,
  });
  assert.equal(foil.length, 2);
  assert.equal(foil[1].quantity, 2);
  assert.equal(foil[1].purchasePriceMinor, 450);
  assert.equal(foil[1].favorite, true);
  assert.equal(foil[1].availableForTrade, true);
  assert.equal(foil[0].quantity, 3);
  const updated = setQuantity(foil, foil[1].id, 4);
  assert.equal(updated[0].quantity, 3);
  assert.equal(updated[1].quantity, 4);
  assert.equal(removeCard(updated, updated[1].id).length, 1);
  assert.deepEqual(parseCollection(JSON.stringify({ version: 1, entries: foil })), foil);
});
test('older local entries migrate without losing cards, quantities or dates', () => {
  const old = { card, quantity: 7, addedAt: '2026-12-03T12:00:00.000Z' };
  const migrated = parseCollection(JSON.stringify({ version: 1, entries: [old] }));
  assert.equal(migrated[0].id, card.id);
  assert.equal(migrated[0].quantity, 7);
  assert.equal(migrated[0].addedAt, old.addedAt);
  assert.equal(migrated[0].condition, 'Near Mint');
  assert.equal(addCard(migrated, card)[0].quantity, 8);
});
test('purchase prices and unavailable finishes are validated', () => {
  assert.equal(purchasePriceMinor('4.50'), 450);
  assert.equal(purchasePriceMinor('0'), 0);
  assert.equal(purchasePriceMinor('  '), null);
  for (const value of ['-1', '1.234', 'abc', '1e3']) assert.throws(() => purchasePriceMinor(value));
  assert.throws(() => addCard([], { ...card, finishes: ['nonfoil'] }, { finish: 'foil' }));
  assert.throws(() => addCard([], card, { quantity: 0 }));
});
