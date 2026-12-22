import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  FRAME_VERSION, CRC8_POLY, crc8,
  encodeFrame, decodeFrame,
  MAX_WIRE_CHARS, maxContentBytes,
} from '../src/frame.js';
import { deriveKey } from '../src/crypto.js';
import { loadDialects, bytesToSyllables } from '../src/syllables.js';

const here = dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(readFileSync(join(here, '..', '..', '..', 'vectors', 'dialects.json'), 'utf8'));

function rngSeq(seed) {
  let s = seed >>> 0;
  return (n) => {
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      // xorshift32, deterministic
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      out[i] = s & 0xff;
    }
    return out;
  };
}

test('crc8 known vectors (poly 0x07, init 0x00, msb-first)', () => {
  // check value of the MSB-first CRC-8 with these parameters
  assert.equal(crc8(new TextEncoder().encode('123456789')), 0xf4);
  assert.equal(CRC8_POLY, 0x07);
  assert.equal(crc8(new Uint8Array(0)), 0x00);
  assert.equal(crc8(new Uint8Array([0xff])), crc8tableCheck(0xff));
});

function crc8tableCheck(b) {
  let crc = 0;
  crc ^= b;
  for (let i = 0; i < 8; i++) crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
  return crc;
}

test('frame constants', () => {
  assert.equal(FRAME_VERSION, 1);
  assert.ok(MAX_WIRE_CHARS > 0);
  assert.ok(maxContentBytes('open') > maxContentBytes('keyed'));
});

test('open frame layout: version nibble, dialect bits, mode bit, BE length', () => {
  const frame = encodeFrame({ dialectId: 3, mode: 'open', content: new Uint8Array([1, 2, 3]) });
  assert.equal(frame[0] >>> 4, FRAME_VERSION);
  assert.equal(frame[0] & 1, 0); // open
  assert.equal((frame[0] >> 1) & 7, 3); // dialect
  const bodyLen = (frame[1] << 8) | frame[2];
  assert.equal(bodyLen, 4); // 3 content + 1 crc
  assert.equal(frame.length, 3 + 4);
});

test('keyed frame layout: nonce 12 + ciphertext + tag 16', () => {
  const key = deriveKey('test-passphrase');
  const content = new TextEncoder().encode('secret content');
  const rng = rngSeq(42);
  const frame = encodeFrame({ dialectId: 5, mode: 'keyed', content, key, rng });
  assert.equal(frame[0] & 1, 1);
  assert.equal((frame[0] >> 1) & 7, 5);
  const bodyLen = (frame[1] << 8) | frame[2];
  assert.equal(bodyLen, 12 + content.length + 16);
  assert.equal(frame.length, 3 + bodyLen);
});

test('open frame round trip', () => {
  for (const dialectId of [0, 1, 2, 3, 4, 5, 6, 7]) {
    const content = new TextEncoder().encode(`content for ${dialectId}`);
    const frame = encodeFrame({ dialectId, mode: 'open', content });
    const dec = decodeFrame(frame, {});
    assert.ok(dec, `dialect ${dialectId}`);
    assert.equal(dec.dialectId, dialectId);
    assert.equal(dec.mode, 'open');
    assert.equal(dec.version, FRAME_VERSION);
    assert.deepEqual(dec.content, content);
  }
});

test('keyed frame round trip with derived key', () => {
  const key = deriveKey('shared secret');
  const content = new TextEncoder().encode('keyed payload');
  const rng = rngSeq(7);
  const frame = encodeFrame({ dialectId: 2, mode: 'keyed', content, key, rng });
  const dec = decodeFrame(frame, { key });
  assert.ok(dec);
  assert.equal(dec.mode, 'keyed');
  assert.deepEqual(dec.content, content);
});

test('keyed frame without a key fails closed', () => {
  const key = deriveKey('shared secret');
  const frame = encodeFrame({ dialectId: 2, mode: 'keyed',
    content: new TextEncoder().encode('x'), key, rng: rngSeq(7) });
  assert.equal(decodeFrame(frame, {}), null);
});

test('tampered frames fail: crc flip, tag flip, length lie, version lie', () => {
  const open = encodeFrame({ dialectId: 0, mode: 'open',
    content: new TextEncoder().encode('hello arkadia') });
  const badCrc = open.slice();
  badCrc[badCrc.length - 1] ^= 0xff;
  assert.equal(decodeFrame(badCrc, {}), null);

  const key = deriveKey('k');
  const keyed = encodeFrame({ dialectId: 1, mode: 'keyed',
    content: new TextEncoder().encode('hello arkadia'), key, rng: rngSeq(3) });
  const badTag = keyed.slice();
  badTag[badTag.length - 1] ^= 1;
  assert.equal(decodeFrame(badTag, { key }), null);
  const badLen = keyed.slice();
  badLen[2] += 1; // body length lie (and header AAD now mismatches)
  assert.equal(decodeFrame(badLen, { key }), null);
  const badVer = keyed.slice();
  badVer[0] = (0x2 << 4) | (badVer[0] & 0x0f);
  assert.equal(decodeFrame(badVer, { key }), null);
});

test('truncated or overlong frames are rejected', () => {
  const open = encodeFrame({ dialectId: 0, mode: 'open',
    content: new TextEncoder().encode('hello arkadia') });
  assert.equal(decodeFrame(open.slice(0, open.length - 2), {}), null);
  const tooLong = new Uint8Array(open.length + 1);
  tooLong.set(open);
  assert.equal(decodeFrame(tooLong, {}), null);
  assert.equal(decodeFrame(new Uint8Array([0x10, 0x00]), {}), null); // < 3 bytes
});

test('empty content is legal in both modes', () => {
  const open = encodeFrame({ dialectId: 0, mode: 'open', content: new Uint8Array(0) });
  const dec = decodeFrame(open, {});
  assert.ok(dec);
  assert.equal(dec.content.length, 0);
  const key = deriveKey('k2');
  const keyed = encodeFrame({ dialectId: 0, mode: 'keyed',
    content: new Uint8Array(0), key, rng: rngSeq(9) });
  const dec2 = decodeFrame(keyed, { key });
  assert.ok(dec2);
  assert.equal(dec2.content.length, 0);
});

test('wrong dialect id round trip: decode does not depend on expected dialect', () => {
  const content = new TextEncoder().encode('x');
  const frame = encodeFrame({ dialectId: 4, mode: 'open', content });
  const dec = decodeFrame(frame, {});
  assert.equal(dec.dialectId, 4); // header carries the truth
});

test('content size limits: exact max fits, max+1 refuses', () => {
  const openMax = maxContentBytes('open');
  const a = encodeFrame({ dialectId: 0, mode: 'open',
    content: new Uint8Array(openMax) });
  assert.ok(decodeFrame(a, {}));
  assert.throws(() => encodeFrame({ dialectId: 0, mode: 'open',
    content: new Uint8Array(openMax + 1) }), /too large/);
  const key = deriveKey('k3');
  const keyedMax = maxContentBytes('keyed');
  const b = encodeFrame({ dialectId: 0, mode: 'keyed',
    content: new Uint8Array(keyedMax), key, rng: rngSeq(1) });
  assert.ok(decodeFrame(b, { key }));
  assert.throws(() => encodeFrame({ dialectId: 0, mode: 'keyed',
    content: new Uint8Array(keyedMax + 1), key, rng: rngSeq(1) }), /too large/);
});

test('wire fit: max frame encodes within MAX_WIRE_CHARS syllable chars', () => {
  const t = loadDialects(raw);
  const openMax = maxContentBytes('open');
  const frame = encodeFrame({ dialectId: 0, mode: 'open', content: new Uint8Array(openMax) });
  const wire = bytesToSyllables(frame, t.byId[0]);
  assert.ok(wire.length <= MAX_WIRE_CHARS,
    `wire ${wire.length} > ${MAX_WIRE_CHARS}`);
});
