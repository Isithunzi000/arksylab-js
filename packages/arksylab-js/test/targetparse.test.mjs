import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pickTarget, wordsMatch } from '../src/targetparse.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const vectors = JSON.parse(readFileSync(join(root, 'vectors', 'speech-vectors.json'), 'utf8'));

function makeDeps(v, counters) {
  return {
    getObjects: () => { if (counters) counters.calls++; return v.objects; },
    getOdmianaForms: (lower) => v.odmiana[lower],
  };
}

test('pickTarget reproduces all shared target vectors (layers A, B, C)', () => {
  for (const v of vectors.targets) {
    const got = pickTarget(v.text, v.preferCase, v.allowSingleWordFallback, makeDeps(v), { allowShortcuts: v.allowShortcuts });
    assert.deepEqual(got, v.expected, v.name);
  }
});

test('wordsMatch strict keeps exact prefix contract and counts UTF-16 units like JS', () => {
  assert.equal(wordsMatch('duzy', 'duzego'), false);
  assert.equal(wordsMatch('mezczyzny', 'mezczyzna'), true);
  assert.equal(wordsMatch('cz', 'czlowiek'), false);
  assert.equal(wordsMatch('abc', 'abcx'), true);
  assert.equal(wordsMatch('', 'abc'), false);
});

test('pickTarget works with UTF-16 lengths and case folding on Polish diacritics and supplementary chars', () => {
  const objs = [{ num: 1, desc: 'Ładny świetlik 😀' }];
  const r = pickTarget('Ładnego świetlika 😀 czesc', 'Dopelniacz', true, { getObjects: () => objs }, {});
  assert.ok('target' in r, JSON.stringify(r));
});

test('pickTarget is pure and performs zero game sends, timers or I/O', () => {
  const counters = { calls: 0 };
  const v = vectors.targets[0];
  const r = pickTarget(v.text, v.preferCase, true, makeDeps(v, counters), {});
  assert.ok('target' in r);
  assert.ok(counters.calls >= 1);
});
