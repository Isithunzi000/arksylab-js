import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildDialectsDataSource } from '../scripts/build_dialects_data.mjs';
import {
  loadDefaultDialects, loadDialects, createCodec, arkadiaProfile, deriveKey,
} from '../packages/arksylab-js/src/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rawFile = readFileSync(join(root, 'vectors', 'dialects.json'), 'utf8');
const dataFile = readFileSync(
  join(root, 'packages', 'arksylab-js', 'src', 'dialects-data.js'), 'utf8');

test('bundled dialects-data.js is byte-identical with the generator', () => {
  assert.equal(dataFile, buildDialectsDataSource());
});

test('bundled dialect tables equal loadDialects on vectors/dialects.json', () => {
  const bundled = loadDefaultDialects();
  const fromFile = loadDialects(JSON.parse(rawFile));
  assert.equal(bundled.byId.length, 8);
  assert.equal(bundled.union.size, fromFile.union.size);
  for (let i = 0; i < 8; i++) {
    assert.deepEqual(bundled.byId[i].syllables, fromFile.byId[i].syllables);
  }
});

test('a codec built purely from bundled defaults round-trips (npm consumer case)', () => {
  const codec = createCodec({ tables: loadDefaultDialects(), profile: arkadiaProfile });
  for (const mode of ['open', 'keyed']) {
    const key = mode === 'keyed' ? deriveKey('bundle-test-pass') : null;
    const { wire } = codec.encodeForSend('Bundled tables work.', { mode, dialectId: 3, key });
    const res = codec.processLine(`Ktos mowi: ${wire}`, { key, defaultDialectId: 0 });
    assert.equal(res.matched, true);
    assert.equal(res.content, 'Bundled tables work.');
  }
});

test('bundled module is pure ASCII and contains no non-deterministic input', () => {
  assert.match(dataFile, /^[\x00-\x7F]*$/);
  assert.ok(!dataFile.includes('Date('));
});
