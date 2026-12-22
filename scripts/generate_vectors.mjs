// generate_vectors.mjs - builds vectors/golden.json, the cross-language
// golden vectors (SPEC-FRAME sec. 6). Deterministic: a fixed seed and a
// fixed passphrase; the output is committed and hash-pinned by the
// client repos (the Mudlet port consumes exactly this file).

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadDialects } from '../packages/arksylab-js/src/syllables.js';
import { encodeFrame, maxContentBytes } from '../packages/arksylab-js/src/frame.js';
import { bytesToSyllables } from '../packages/arksylab-js/src/syllables.js';
import { deriveKey } from '../packages/arksylab-js/src/crypto.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

export const RNG_SEED = 0x5eedc0de;
export const VECTOR_PASSPHRASE = 'vector-passphrase';

export function rngSeq(seed = RNG_SEED) {
  let s = seed >>> 0;
  return (n) => {
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      out[i] = s & 0xff;
    }
    return out;
  };
}

const hex = (b) => Buffer.from(b).toString('hex');

function sampleBytes(n) {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = (i * 31 + 7) & 0xff;
  return out;
}

export function buildGolden() {
  const raw = JSON.parse(readFileSync(join(root, 'vectors', 'dialects.json'), 'utf8'));
  const tables = loadDialects(raw);
  const vectors = [];
  const openCases = [
    { label: 'empty', bytes: new Uint8Array(0) },
    { label: 'one-a', bytes: new TextEncoder().encode('a') },
    { label: 'two-ab', bytes: new TextEncoder().encode('ab') },
    { label: 'three-abc', bytes: new TextEncoder().encode('abc') },
    { label: 'four-abcd', bytes: new TextEncoder().encode('abcd') },
    { label: 'five-abcde', bytes: new TextEncoder().encode('abcde') },
    { label: 'hundred-pattern', bytes: sampleBytes(100) },
  ];
  const keyedCases = [
    { label: 'empty', bytes: new Uint8Array(0) },
    { label: 'one-a', bytes: new TextEncoder().encode('a') },
    { label: 'short', bytes: new TextEncoder().encode('wiadomosc') },
    { label: 'sentence', bytes: new TextEncoder().encode('spotkajmy sie jutro') },
    { label: 'hundred-pattern', bytes: sampleBytes(100) },
  ];
  let caseIndex = 0;
  for (const tab of tables.byId) {
    for (const c of openCases) {
      const frame = encodeFrame({ dialectId: tab.id, mode: 'open', content: c.bytes });
      vectors.push({
        dialect: tab.key, dialectId: tab.id, mode: 'open', label: c.label,
        contentHex: hex(c.bytes), frameHex: hex(frame),
        wire: bytesToSyllables(frame, tab),
      });
    }
    const key = deriveKey(VECTOR_PASSPHRASE);
    for (const c of keyedCases) {
      const rng = rngSeq(RNG_SEED + tab.id * 65536 + caseIndex++);
      const nonce = rng(12);
      const frame = encodeFrame({
        dialectId: tab.id, mode: 'keyed', content: c.bytes, key,
        rng: () => nonce,
      });
      vectors.push({
        dialect: tab.key, dialectId: tab.id, mode: 'keyed', label: c.label,
        contentHex: hex(c.bytes), nonceHex: hex(nonce), frameHex: hex(frame),
        wire: bytesToSyllables(frame, tab),
      });
    }
  }
  // boundary: the largest frames that still fit one line (dwarf only)
  const dwarf = tables.byKey.get('dwarf');
  const openMax = maxContentBytes('open');
  const openFrame = encodeFrame({
    dialectId: dwarf.id, mode: 'open', content: sampleBytes(openMax),
  });
  vectors.push({
    dialect: 'dwarf', dialectId: dwarf.id, mode: 'open', label: 'max-open',
    contentHex: hex(sampleBytes(openMax)), frameHex: hex(openFrame),
    wire: bytesToSyllables(openFrame, dwarf),
  });
  const key = deriveKey(VECTOR_PASSPHRASE);
  const keyedMax = maxContentBytes('keyed');
  const keyedRng = rngSeq(RNG_SEED ^ 0xffff);
  const keyedNonce = keyedRng(12);
  const keyedFrame = encodeFrame({
    dialectId: dwarf.id, mode: 'keyed', content: sampleBytes(keyedMax),
    key, rng: () => keyedNonce,
  });
  vectors.push({
    dialect: 'dwarf', dialectId: dwarf.id, mode: 'keyed', label: 'max-keyed',
    contentHex: hex(sampleBytes(keyedMax)), nonceHex: hex(keyedNonce),
    frameHex: hex(keyedFrame),
    wire: bytesToSyllables(keyedFrame, dwarf),
  });
  return {
    schemaVersion: 1,
    rngSeed: RNG_SEED,
    passphrase: VECTOR_PASSPHRASE,
    vectors,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const golden = buildGolden();
  const out = join(root, 'vectors', 'golden.json');
  writeFileSync(out, JSON.stringify(golden, null, 1) + '\n');
  console.log(`wrote ${out}: ${golden.vectors.length} vectors`);
}
