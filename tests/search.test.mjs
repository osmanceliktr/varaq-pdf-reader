import test from 'node:test';
import assert from 'node:assert/strict';
import { findMatches, rangesForItems } from '../src/lib/pdf/search.ts';

test('finds Turkish case-insensitive occurrences and ignores empty searches', () => {
  assert.deepEqual(findMatches('İSTANBUL ve İstanbul', 'istanbul'), [{start: 0, end: 8}, {start: 12, end: 20}]);
  assert.deepEqual(findMatches('metin', '  '), []);
});

test('maps a match crossing PDF text items to both pieces', () => {
  const items = ['Mer', 'haba dünya'];
  assert.deepEqual(rangesForItems(items, findMatches(items.join(''), 'merhaba')), [[{start: 0, end: 3}], [{start: 0, end: 4}]]);
});

test('preserves UTF-16 offsets around supplementary characters', () => {
  assert.deepEqual(findMatches('😀 Abc 😀', 'abc'), [{start: 3, end: 6}]);
});
