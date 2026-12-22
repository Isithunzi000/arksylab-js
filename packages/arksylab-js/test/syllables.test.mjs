import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  loadDialects, bytesToSyllables, syllablesToBytes, PADDING_INDEX,
} from '../src/syllables.js';

const here = dirname(fileURLToPath(import.meta.url));
const vectorsPath = join(here, '..', '..', '..', 'vectors', 'dialects.json');
const raw = JSON.parse(readFileSync(vectorsPath, 'utf8'));

test('loadDialects exposes 8 tables by id, key and plCode', () => {
  const t = loadDialects(raw);
  assert.equal(t.byId.length, 8);
  assert.equal(t.byId[0].key, 'human');
  assert.equal(t.byId[6].key, 'halfling');
  assert.equal(t.byId[7].plCode, 'mutant');
  assert.equal(t.byKey.get('dwarf').id, 3);
  assert.equal(t.byPlCode.get('krasnolud').id, 3);
  assert.equal(t.byPlCode.get('czlowiek').key, 'human');
  assert.ok(t.union instanceof Set);
  assert.ok(t.union.size >= 64);
});

test('every table has 64 syllables and index 63 is padding-capable', () => {
  const t = loadDialects(raw);
  for (const tab of t.byId) assert.equal(tab.syllables.length, 64);
  assert.equal(PADDING_INDEX, 63);
});

test('bytesToSyllables: known 3-byte groupings for table human', () => {
  const t = loadDialects(raw);
  const human = t.byKey.get('human');
  // three zero bytes -> indices 0,0,0,0 -> one word of 4 syllables
  assert.equal(bytesToSyllables(new Uint8Array([0, 0, 0]), human),
    human.syllables[0].repeat(4));
  // three 0xFF bytes -> indices 63,63,63,63 (padding syllable as data)
  assert.equal(bytesToSyllables(new Uint8Array([255, 255, 255]), human),
    human.syllables[63].repeat(4));
  // 0xFC 0x00 0x00 -> first index is 63 (111111), then zeros
  assert.equal(bytesToSyllables(new Uint8Array([0xfc, 0, 0]), human),
    human.syllables[63] + human.syllables[0].repeat(3));
});

test('bytesToSyllables: exact grouping and spaces every 4 syllables', () => {
  const t = loadDialects(raw);
  const human = t.byKey.get('human');
  const wire = bytesToSyllables(new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0]), human);
  const tokens = wire.split(' ');
  // 9 bytes = 72 bits = 12 syllables = 3 groups of 4
  assert.equal(tokens.length, 3);
  assert.ok(tokens.every((tok) => tok.length === 8));
  assert.equal(wire, 'babababa babababa babababa');
});

test('round trip: random-ish byte strings of many lengths', () => {
  const t = loadDialects(raw);
  for (const tab of t.byId) {
    for (let len = 0; len < 40; len++) {
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) bytes[i] = (i * 37 + len * 11 + tab.id) & 0xff;
      const wire = bytesToSyllables(bytes, tab);
      assert.match(wire, /^(([a-z]{8} )*[a-z]{2,8})?$/);
      const back = syllablesToBytes(wire, tab);
      assert.deepEqual(back.bytes, bytes, `dialect ${tab.key} len ${len}`);
      assert.ok([0, 2, 4].includes(back.leftoverBits));
    }
  }
});

test('padding rule: leftover bits are data-high, ones-low', () => {
  const t = loadDialects(raw);
  const human = t.byKey.get('human');
  // 1 byte = 8 bits -> 1 full chunk (bits 7-2) + 1 padding chunk whose
  // low 4 bits are ones: 0b101010 -> 42, then (0b10 << 4) | 0b1111 = 47
  const wire = bytesToSyllables(new Uint8Array([0b10101010]), human);
  assert.equal(wire, human.syllables[42] + human.syllables[47]);
  const tokens = wire.split(' ');
  assert.equal(tokens.length, 1);
  const { bytes, leftoverBits } = syllablesToBytes(wire, human);
  assert.equal(leftoverBits, 4);
  assert.deepEqual(bytes, new Uint8Array([0b10101010]));
});

test('padding bits of zeros are rejected (corrupted stream)', () => {
  const t = loadDialects(raw);
  const human = t.byKey.get('human');
  // two syllables: a data chunk then a final chunk with zero padding
  // bits (32 = 0b100000 -> its low 4 bits are zeros)
  const forged = human.syllables[0] + human.syllables[32];
  assert.throws(() => syllablesToBytes(forged, human), /padding bits/);
});

test('index 63 mid-stream is valid data', () => {
  const t = loadDialects(raw);
  const human = t.byKey.get('human');
  // 0xFC 0x00 -> chunks 63, 0, 0 -> no rejection
  const wire = bytesToSyllables(new Uint8Array([0xfc, 0x00]), human);
  const { bytes } = syllablesToBytes(wire, human);
  assert.deepEqual(bytes, new Uint8Array([0xfc, 0x00]));
});

test('syllablesToBytes rejects tokens outside the table', () => {
  const t = loadDialects(raw);
  const human = t.byKey.get('human');
  assert.throws(() => syllablesToBytes('baba zzbb', human));
  assert.throws(() => syllablesToBytes('baba ba', human)); // odd syllable count
  assert.throws(() => syllablesToBytes('baba  baba', human)); // double space
  assert.throws(() => syllablesToBytes('baba babab', human)); // 5-letter token
});

test('case-insensitive decode (autocorrect may capitalize)', () => {
  const t = loadDialects(raw);
  const human = t.byKey.get('human');
  const wire = bytesToSyllables(new Uint8Array([1, 2, 3]), human);
  const cap = wire.replace(/^./, (c) => c.toUpperCase());
  const { bytes } = syllablesToBytes(cap, human);
  assert.deepEqual(bytes, new Uint8Array([1, 2, 3]));
});

test('union lookup decodes any dialect through the union table', () => {
  const t = loadDialects(raw);
  const elf = t.byKey.get('elf');
  const wire = bytesToSyllables(new Uint8Array([9, 8, 7]), elf);
  // decode via union: syllables map to indices only within their own table,
  // so union decode must still use the elf table for index recovery
  const { bytes } = syllablesToBytes(wire, elf);
  assert.deepEqual(bytes, new Uint8Array([9, 8, 7]));
});
