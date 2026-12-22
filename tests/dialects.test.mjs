import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const raw = JSON.parse(readFileSync(join(root, 'vectors', 'dialects.json'), 'utf8'));

const VOWELS = new Set('aeiouy'.split(''));
const BANNED = ['cipa', 'dupa', 'jeb', 'suka', 'ciota', 'kupa', 'cycki', 'gej'];

test('dialects.json schema and key set', () => {
  assert.equal(raw.schemaVersion, 1);
  assert.equal(raw.vowels, 'aeiouy');
  const expected = ['human', 'elf', 'gnome', 'dwarf', 'halfelf', 'ogre', 'halfling', 'mutant'];
  assert.deepEqual(Object.keys(raw.dialects).sort(), expected.sort());
});

test('8 tables, ids 0-7 unique, plCodes unique', () => {
  const ids = Object.values(raw.dialects).map((d) => d.id);
  assert.deepEqual([...ids].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  const pls = Object.values(raw.dialects).map((d) => d.plCode);
  assert.equal(new Set(pls).size, 8);
  for (const d of Object.values(raw.dialects)) {
    assert.match(d.plCode, /^[a-z]+$/);
  }
});

test('every table: 64 unique CV syllables, ascii, no letter c', () => {
  for (const [key, d] of Object.entries(raw.dialects)) {
    assert.equal(d.syllables.length, 64, key);
    assert.equal(new Set(d.syllables).size, 64, key);
    for (const s of d.syllables) {
      assert.match(s, /^[a-z]{2}$/, `${key}/${s}`);
      assert.ok(!s.includes('c'), `${key}/${s}`);
      assert.ok(VOWELS.has(s[1]), `${key}/${s} is not CV`);
      assert.ok(!VOWELS.has(s[0]), `${key}/${s} double vowel`);
    }
  }
});

test('the union of all tables is exactly 100 syllables', () => {
  // tables deliberately share syllables; the receiver-side table try
  // (CRC/tag decides) does not require disjoint alphabets
  const all = Object.values(raw.dialects).flatMap((d) => d.syllables);
  assert.equal(new Set(all).size, 100);
});

test('content control: no banned products of 2 or 3 syllables per table', () => {
  for (const [key, d] of Object.entries(raw.dialects)) {
    const products = new Set();
    for (const a of d.syllables) {
      for (const b of d.syllables) {
        products.add(a + b);
        for (const c of d.syllables) products.add(a + b + c);
      }
    }
    for (const p of products) {
      for (const b of BANNED) {
        assert.ok(!p.includes(b), `${key}: "${p}" contains "${b}"`);
      }
    }
  }
});
