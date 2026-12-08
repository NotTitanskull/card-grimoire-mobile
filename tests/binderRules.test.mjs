/**
 * @file Node tests for binder-name validation, duplicate handling, saved-data round trips, and
 * rejection of corrupt data.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { addBinder, parseBinders } from '../src/domain/binderRules.js';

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
