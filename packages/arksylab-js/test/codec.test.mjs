import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createCodec } from '../src/index.js';
import { matchSpeakingLine } from '../src/detect.js';
import { loadDialects } from '../src/syllables.js';
import { deriveKey } from '../src/crypto.js';
import { arkadiaProfile } from '../src/profile/arkadia.js';

const here = dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(readFileSync(join(here, '..', '..', '..', 'vectors', 'dialects.json'), 'utf8'));

function rngSeq(seed) {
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

function makeCodec() {
  return createCodec({ tables: loadDialects(raw), profile: arkadiaProfile });
}

test('encodeForSend: open mode wire decodes back', () => {
  const codec = makeCodec();
  const { wire, dialectId, mode } = codec.encodeForSend('czesc stary przyjacielu', {
    mode: 'open', dialectId: 0,
  });
  assert.equal(mode, 'open');
  assert.equal(dialectId, 0);
  assert.match(wire, /^[a-z]+( [a-z]+)*$/);
  const dec = codec.decodePayload(wire, {});
  assert.ok(dec);
  assert.equal(dec.text, 'czesc stary przyjacielu');
  assert.equal(dec.mode, 'open');
  assert.equal(dec.dialectId, 0);
});

test('encodeForSend: keyed mode needs a key, wire decodes with the same key', () => {
  const codec = makeCodec();
  const key = deriveKey('tajne haslo');
  const { wire } = codec.encodeForSend('spotkajmy sie u wrota', {
    mode: 'keyed', dialectId: 2, key, rng: rngSeq(11),
  });
  const dec = codec.decodePayload(wire, { key });
  assert.ok(dec);
  assert.equal(dec.text, 'spotkajmy sie u wrota');
  assert.equal(dec.mode, 'keyed');
  assert.equal(dec.dialectId, 2);
  // wrong key or no key: nothing
  assert.equal(codec.decodePayload(wire, {}), null);
  assert.equal(codec.decodePayload(wire, { key: deriveKey('zle haslo') }), null);
});

test('encodeForSend: dialect mismatch decodes via header truth', () => {
  const codec = makeCodec();
  const { wire } = codec.encodeForSend('abc', { mode: 'open', dialectId: 3 });
  const dec = codec.decodePayload(wire, { defaultDialectId: 0 });
  assert.ok(dec);
  assert.equal(dec.dialectId, 3);
  assert.equal(dec.text, 'abc');
});

test('encodeForSend: over-limit content refuses', () => {
  const codec = makeCodec();
  assert.throws(() => codec.encodeForSend('x'.repeat(5000), { mode: 'open', dialectId: 0 }),
    /too large/);
});

test('processLine: foreign open line is replaced, prefix preserved', () => {
  const codec = makeCodec();
  const { wire } = codec.encodeForSend('spelnione zadanie', { mode: 'open', dialectId: 1 });
  const line = `Woznica mowi do ciebie: ${wire}`;
  const res = codec.processLine(line, {});
  assert.ok(res.matched);
  assert.equal(res.line, 'Woznica mowi do ciebie: w ArkSylab dialekt elf: spelnione zadanie');
  assert.equal(res.mode, 'open');
});

test('processLine: keyed line gets the (haslo) marker', () => {
  const codec = makeCodec();
  const key = deriveKey('haslo dnia');
  const { wire } = codec.encodeForSend('tajna wiadomosc', {
    mode: 'keyed', dialectId: 5, key, rng: rngSeq(5),
  });
  const res = codec.processLine(`Jakis mezczyzna szepcze do ciebie: ${wire}`, { key });
  assert.ok(res.matched);
  assert.equal(res.line,
    'Jakis mezczyzna szepcze do ciebie: w ArkSylab dialekt ogr (haslo): tajna wiadomosc');
});

test('processLine: space-before-colon variant preserved', () => {
  const codec = makeCodec();
  const { wire } = codec.encodeForSend('abc', { mode: 'open', dialectId: 0 });
  const res = codec.processLine(`Kapitan krzyczy : ${wire}`, {});
  assert.ok(res.matched);
  assert.equal(res.line, `Kapitan krzyczy : w ArkSylab dialekt czlowiek: abc`);
});

test('processLine: recipient prefix inside the payload is skipped', () => {
  const codec = makeCodec();
  const { wire } = codec.encodeForSend('do zobaczenia', { mode: 'open', dialectId: 4 });
  const res = codec.processLine(`Y mowi: do alabaster ${wire}`, {});
  assert.ok(res.matched);
  assert.equal(res.line, 'Y mowi: w ArkSylab dialekt polelf: do zobaczenia');
  assert.equal(res.skipTokens, 2);
});

test('processLine: ppowiedz adverb prefix is skipped', () => {
  const codec = makeCodec();
  const { wire } = codec.encodeForSend('hej', { mode: 'open', dialectId: 0 });
  const res = codec.processLine(`Ktos krzyczy wesolo: ${wire}`, {});
  assert.ok(res.matched);
  assert.equal(res.line, 'Ktos krzyczy wesolo: w ArkSylab dialekt czlowiek: hej');
});

test('processLine: natural speech and foreign protocols pass untouched', () => {
  const codec = makeCodec();
  assert.deepEqual(codec.processLine('Straznik szepcze do ciebie: Nie tu!', {}),
    { matched: false });
  // ArkSzept base32-ish payload (digits, not in the syllable alphabet)
  assert.deepEqual(codec.processLine('X mowi: 123ABC456DEF7890', {}), { matched: false });
  // quoted natural speech with apostrophes
  assert.deepEqual(
    codec.processLine(`X mowi: "it's a trap."`, {}), { matched: false });
});

test('processLine: corrupted wire passes untouched', () => {
  const codec = makeCodec();
  const { wire } = codec.encodeForSend('nic nie znaczy', { mode: 'open', dialectId: 0 });
  const broken = wire.slice(0, wire.length - 2) + 'qq';
  const res = codec.processLine(`X mowi: ${broken}`, {});
  assert.deepEqual(res, { matched: false });
});

test('processLine: keyed line without a key passes untouched', () => {
  const codec = makeCodec();
  const key = deriveKey('jakies haslo');
  const { wire } = codec.encodeForSend('zamkniete', {
    mode: 'keyed', dialectId: 0, key, rng: rngSeq(2),
  });
  assert.deepEqual(codec.processLine(`X mowi: ${wire}`, {}), { matched: false });
});

test('processLine: own echo is replaced identically', () => {
  const codec = makeCodec();
  const { wire } = codec.encodeForSend('do siebie', { mode: 'open', dialectId: 0 });
  const res = codec.processLine(`Mowisz: ${wire}`, {});
  assert.ok(res.matched);
  assert.equal(res.line, 'Mowisz: w ArkSylab dialekt czlowiek: do siebie');
});

test('processLine: autocorrected payload (capitalized + dot) still decodes', () => {
  const codec = makeCodec();
  const { wire } = codec.encodeForSend('abc', { mode: 'open', dialectId: 0 });
  const autocorrected = wire.charAt(0).toUpperCase() + wire.slice(1) + '.';
  const res = codec.processLine(`X mowi: ${autocorrected}`, {});
  assert.ok(res.matched);
  assert.equal(res.line, 'X mowi: w ArkSylab dialekt czlowiek: abc');
});

test('processLine: empty payload lines are ignored', () => {
  const codec = makeCodec();
  assert.deepEqual(codec.processLine('X mowi:', {}), { matched: false });
});

test('processLine: open frame decoded with a non-default table matching frame dialectId', () => {
  // Regression: dialect tables 3 and 5 share 63 of 64 syllables. When the
  // receiver default is 5 and sender used 3, the table-5 decode can pass
  // header length + CRC-8 with corrupted body bytes unless the table used
  // is checked against the dialectId carried in the frame header.
  const codec = makeCodec();
  const textFor = (k) =>
    `wiadomosc numer ${k} o tresci ${(k * 7919) % 100000} znakow ${String.fromCharCode(65 + (k % 26))}`;
  for (const k of [176, 186, 196, 264, 297]) {
    const text = textFor(k);
    const { wire } = codec.encodeForSend(text, { mode: 'open', dialectId: 3 });
    const res = codec.processLine(`Mowisz: ${wire}`, { defaultDialectId: 5 });
    assert.ok(res.matched, `k=${k} must decode`);
    assert.equal(res.content, text, `k=${k} must decode exact content`);
  }
});

test('processLine: open mode decodes exact content for all 64 sender/default pairs', () => {
  const codec = makeCodec();
  let checked = 0;
  for (let d = 0; d < 8; d++) {
    for (let r = 0; r < 8; r++) {
      for (let k = 0; k < 120; k++) {
        const len = [1, 3, 9, 17, 31, 58, 95, 180][k % 8];
        const base = `w${d}r${r}k${k}:`;
        const text = (base.repeat(Math.ceil(len / base.length) + 1)).slice(0, len);
        const { wire } = codec.encodeForSend(text, { mode: 'open', dialectId: d });
        const res = codec.processLine(`Mowisz do Zedara: ${wire}`, { defaultDialectId: r });
        assert.ok(res.matched, `d=${d} r=${r} k=${k} matched`);
        assert.equal(res.content, text, `d=${d} r=${r} k=${k} content`);
        checked++;
      }
    }
  }
  assert.equal(checked, 7680);
});

test('CRLF hardening: matchSpeakingLine and processLine handle raw telnet CR and LF endings', () => {
  const codec = makeCodec();
  const text = 'linia z surowego telnetu crlf';
  const { wire } = codec.encodeForSend(text, { mode: 'open', dialectId: 3 });
  const raw = `Arahi mowi do ciebie: ${wire}`;
  for (const suffix of ['\r', '\r\n']) {
    const m = matchSpeakingLine(raw + suffix);
    assert.ok(m, `matchSpeakingLine must match with suffix ${JSON.stringify(suffix)}`);
    assert.equal(m.kto, 'Arahi');
    assert.equal(m.payload, wire);
    const res = codec.processLine(raw + suffix, {});
    assert.ok(res.matched, 'processLine must decode CRLF raw line');
    assert.equal(res.content, text);
    assert.ok(!res.line.includes('\r'), 'output line must not contain stray CR');
    assert.equal(res.line, `Arahi mowi do ciebie: w ArkSylab dialekt krasnolud: ${text}`);
  }
});
