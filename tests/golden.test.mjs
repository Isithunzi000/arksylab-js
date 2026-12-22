import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildGolden, VECTOR_PASSPHRASE } from '../scripts/generate_vectors.mjs';
import { loadDialects, syllablesToBytes } from '../packages/arksylab-js/src/syllables.js';
import { decodeFrame } from '../packages/arksylab-js/src/frame.js';
import { deriveKey } from '../packages/arksylab-js/src/crypto.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const raw = JSON.parse(readFileSync(join(root, 'vectors', 'dialects.json'), 'utf8'));
const tables = loadDialects(raw);
const golden = JSON.parse(readFileSync(join(root, 'vectors', 'golden.json'), 'utf8'));

const unhex = (s) => new Uint8Array(Buffer.from(s, 'hex'));

test('golden.json is in sync with the generator', () => {
  const fresh = buildGolden();
  assert.deepEqual(fresh, golden);
});

test('every golden vector decodes: wire -> frame -> content', () => {
  const key = deriveKey(VECTOR_PASSPHRASE);
  for (const v of golden.vectors) {
    const tab = tables.byId[v.dialectId];
    const { bytes } = syllablesToBytes(v.wire, tab);
    assert.deepEqual(bytes, unhex(v.frameHex),
      `wire mismatch ${v.dialect}/${v.mode}/${v.label}`);
    const frame = decodeFrame(bytes, { key: v.mode === 'keyed' ? key : null });
    assert.ok(frame, `frame rejected ${v.dialect}/${v.mode}/${v.label}`);
    assert.equal(frame.dialectId, v.dialectId);
    assert.equal(frame.mode, v.mode);
    assert.deepEqual(frame.content, unhex(v.contentHex),
      `content mismatch ${v.dialect}/${v.mode}/${v.label}`);
  }
});

test('golden vectors cover every dialect x mode and boundary lengths', () => {
  for (let id = 0; id < 8; id++) {
    for (const mode of ['open', 'keyed']) {
      const subset = golden.vectors.filter((v) => v.dialectId === id && v.mode === mode);
      assert.ok(subset.length >= 4, `dialect ${id} ${mode}: only ${subset.length}`);
      assert.ok(subset.some((v) => v.contentHex === ''));
      assert.ok(subset.some((v) => v.contentHex.length === 2));
    }
  }
  assert.ok(golden.vectors.some((v) => v.label === 'max-open'));
  assert.ok(golden.vectors.some((v) => v.label === 'max-keyed'));
  assert.equal(new Set(golden.vectors.map((v) => v.wire)).size, golden.vectors.length);
});
