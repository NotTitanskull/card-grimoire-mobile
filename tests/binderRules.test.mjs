/**
 * @file Node tests for binder validation, saved-data compatibility, owned-copy allocations, and
 * reconciliation after collection changes. All tests preserve collection inputs.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addBinder,
  addCardsToBinder,
  availableBinderCopies,
  parseBinders,
  reconcileBinders,
  setBinderQuantity,
} from '../src/domain/binderRules.js';

test('binder creation trims names and rejects blank, long and duplicate names', () => {
  const first = addBinder([], '  Commander  ', 'one');
  assert.equal(first[0].name, 'Commander');
  assert.throws(() => addBinder(first, 'commander', 'two'), /already exists/);
  assert.throws(() => addBinder(first, 'Other', 'one'), /unique/);
  assert.throws(() => addBinder(first, '   ', 'two'), /name/);
  assert.throws(() => addBinder(first, 'a'.repeat(81), 'two'), /80/);
  assert.equal(addBinder(first, 'Modern', 'two').length, 2);
  assert.equal(first.length, 1);
});
test('binders round trip independently of cards; corrupt data is rejected', () => {
  const binders = addBinder([], 'Favorites', 'one');
  assert.deepEqual(parseBinders(null), []);
  assert.deepEqual(parseBinders(JSON.stringify({ version: 1, binders })), binders);
  assert.throws(() => parseBinders('broken'));
  assert.throws(() => parseBinders(JSON.stringify({ version: 2, binders })));
  assert.throws(() =>
    parseBinders(JSON.stringify({ version: 1, binders: [...binders, ...binders] })),
  );
});

/** Create two independent binder records for allocation tests. */
function binderPair() {
  return addBinder(addBinder([], 'First', 'one'), 'Second', 'two');
}

test('legacy named binders load with empty contents and keep their IDs and dates', () => {
  const legacy = { id: 'old', name: 'Favorites', createdAt: '2026-12-01T00:00:00.000Z' };
  const parsed = parseBinders(JSON.stringify({ version: 1, binders: [legacy] }));
  assert.deepEqual(parsed, [{ ...legacy, assignments: [] }]);
  assert.equal(legacy.assignments, undefined);
});

test('invalid or duplicate saved assignments are rejected instead of silently discarded', () => {
  const [binder] = binderPair();
  for (const assignments of [
    null,
    {},
    [{ entryId: '', quantity: 1 }],
    [{ entryId: 'card', quantity: 0 }],
    [{ entryId: 'card', quantity: -1 }],
    [{ entryId: 'card', quantity: 1.5 }],
    [{ entryId: 'card', quantity: 10000 }],
    [
      { entryId: 'card', quantity: 1 },
      { entryId: 'card', quantity: 2 },
    ],
  ]) {
    assert.throws(
      () => parseBinders(JSON.stringify({ version: 1, binders: [{ ...binder, assignments }] })),
      /assignment/,
    );
  }
});

test('adding and merging binder copies persists references without modifying owned inventory', () => {
  const owned = [{ id: 'foil-entry', quantity: 4 }];
  const before = structuredClone(owned);
  const empty = binderPair();
  const first = addCardsToBinder(empty, 'one', 'foil-entry', 2, owned);
  const merged = addCardsToBinder(first, 'one', 'foil-entry', 1, owned);
  assert.deepEqual(merged[0].assignments, [{ entryId: 'foil-entry', quantity: 3 }]);
  assert.deepEqual(empty[0].assignments, []);
  assert.equal(first[0].assignments[0].quantity, 2);
  assert.equal(merged[1], empty[1]);
  assert.deepEqual(owned, before);
  assert.deepEqual(parseBinders(JSON.stringify({ version: 1, binders: merged })), merged);
});

test('copies are shared across binders while ownership variants keep separate budgets', () => {
  const owned = [
    { id: 'foil-entry', quantity: 3 },
    { id: 'nonfoil-entry', quantity: 2 },
  ];
  let binders = addCardsToBinder(binderPair(), 'one', 'foil-entry', 2, owned);
  binders = addCardsToBinder(binders, 'two', 'foil-entry', 1, owned);
  binders = addCardsToBinder(binders, 'two', 'nonfoil-entry', 2, owned);
  assert.equal(availableBinderCopies(binders, owned).get('foil-entry'), 0);
  assert.equal(availableBinderCopies(binders, owned, 'one').get('foil-entry'), 2);
  assert.throws(() => addCardsToBinder(binders, 'two', 'foil-entry', 1, owned), /Only 1 copy/);
  assert.throws(() => addCardsToBinder(binders, 'one', 'missing-entry', 1, owned), /Only 0 copies/);
});

test('removing from a binder frees copies without deleting owned cards', () => {
  const owned = [{ id: 'owned', quantity: 2 }];
  const assigned = addCardsToBinder(binderPair(), 'one', 'owned', 2, owned);
  const removed = setBinderQuantity(assigned, 'one', 'owned', 0, owned);
  assert.deepEqual(removed[0].assignments, []);
  assert.equal(availableBinderCopies(removed, owned).get('owned'), 2);
  assert.equal(owned[0].quantity, 2);
  assert.equal(addCardsToBinder(removed, 'two', 'owned', 2, owned)[1].assignments[0].quantity, 2);
});

test('collection reductions trim later binder allocations and removals prune references', () => {
  const owned = [{ id: 'owned', quantity: 4 }];
  const first = addCardsToBinder(binderPair(), 'one', 'owned', 2, owned);
  const both = addCardsToBinder(first, 'two', 'owned', 2, owned);
  assert.equal(reconcileBinders(both, owned), both);
  const reduced = reconcileBinders(both, [{ id: 'owned', quantity: 3 }]);
  assert.equal(reduced[0], both[0]);
  assert.equal(reduced[1].assignments[0].quantity, 1);
  assert.equal(both[1].assignments[0].quantity, 2);
  const removed = reconcileBinders(reduced, []);
  assert.deepEqual(
    removed.map((binder) => binder.assignments),
    [[], []],
  );
  assert.equal(reconcileBinders(removed, owned), removed);
});

test('allocation limits are enforced against current ownership, including stale picker selections', () => {
  const owned = [{ id: 'owned', quantity: 2 }];
  const assigned = addCardsToBinder(binderPair(), 'one', 'owned', 2, owned);
  assert.throws(
    () => setBinderQuantity(assigned, 'one', 'owned', 2, [{ id: 'owned', quantity: 1 }]),
    /Only 1 copy/,
  );
  assert.throws(() => addCardsToBinder(assigned, 'one', 'owned', 1, []), /Only 0 copies/);
  assert.throws(
    () => setBinderQuantity(assigned, 'missing', 'owned', 1, owned),
    /could not be found/,
  );
  for (const quantity of [-1, 0.5, 10000])
    assert.throws(
      () => setBinderQuantity(assigned, 'one', 'owned', quantity, owned),
      /whole-number/,
    );
  assert.throws(() => addCardsToBinder(assigned, 'one', 'owned', 0, owned), /whole-number/);
});
