import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  normalizePayload, matchSpeakingLine, candidateScore, extractFrameCandidates,
} from '../src/detect.js';
import { loadDialects } from '../src/syllables.js';

const here = dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(readFileSync(join(here, '..', '..', '..', 'vectors', 'dialects.json'), 'utf8'));
const tables = loadDialects(raw);

test('normalizePayload: lowercase, strips trailing non [a-z ] chars, idempotent', () => {
  assert.equal(normalizePayload('Bababa Baba.'), 'bababa baba');
  assert.equal(normalizePayload('Bababa Baba'), 'bababa baba');
  assert.equal(normalizePayload('bababa baba...'), 'bababa baba');
  assert.equal(normalizePayload('bababa baba!'), 'bababa baba');
  assert.equal(normalizePayload(normalizePayload('Bababa Baba.')), 'bababa baba');
  // interior characters are not touched
  assert.equal(normalizePayload('ba-baba baba'), 'ba-baba baba');
});

test('matchSpeakingLine: foreign line shapes', () => {
  const m1 = matchSpeakingLine('Jakis mezczyzna krzyczy na barce: bubabaka bubabaka');
  assert.ok(m1);
  assert.equal(m1.kto, 'Jakis mezczyzna');
  assert.equal(m1.verb, 'krzyczy');
  assert.equal(m1.mid, ' na barce');
  assert.equal(m1.payload, 'bubabaka bubabaka');

  const m2 = matchSpeakingLine('Straznik szepcze do ciebie: Nie tu!');
  assert.equal(m2.verb, 'szepcze');
  assert.equal(m2.payload, 'Nie tu!');

  const m3 = matchSpeakingLine('Kapitan krzyczy : Zywiej machac wioslami!');
  assert.equal(m3.verb, 'krzyczy');
  assert.equal(m3.payload, 'Zywiej machac wioslami!');

  const m4 = matchSpeakingLine('Glos polelfki mowi z nilfgaardzkim akcentem: cos');
  assert.equal(m4.verb, 'mowi');
  assert.equal(m4.mid, ' z nilfgaardzkim akcentem');
});

test('matchSpeakingLine: own echoes', () => {
  const e1 = matchSpeakingLine('Mowisz: bubabaka');
  assert.ok(e1);
  assert.equal(e1.verb, 'mowisz');
  assert.equal(e1.payload, 'bubabaka');
  const e2 = matchSpeakingLine('Szepczesz do alabaster: bubabaka');
  assert.equal(e2.verb, 'szepczesz');
  assert.equal(e2.mid, ' do alabaster');
  const e3 = matchSpeakingLine('Krzyczysz: hej');
  assert.equal(e3.verb, 'krzyczysz');
});

test('matchSpeakingLine rejects non-speaking lines', () => {
  assert.equal(matchSpeakingLine('Nie tu!'), null);
  assert.equal(matchSpeakingLine('On macha reka: cos'), null);
  // no payload at all
  assert.equal(matchSpeakingLine('X mowi:'), null);
  // a bare verb line still matches by shape; the syllable score gate
  // (>= 0.8) is what rejects natural speech later
  const m = matchSpeakingLine('X mowi: za krotko');
  assert.ok(m);
  assert.equal(m.payload, 'za krotko');
});

test('candidateScore: fraction of payload tokens in the union', () => {
  const human = tables.byKey.get('human');
  const wire = human.syllables[0].repeat(4) + ' ' + human.syllables[0].repeat(2);
  assert.equal(candidateScore(wire, tables.union), 1);
  // 'bubabaka' = 4 syllable units, 'nie' and 'qqqx' = one unit each
  assert.equal(candidateScore('bubabaka nie qqqx', tables.union), 4 / 6);
  assert.equal(candidateScore('Nie tu!', tables.union), 0);
  // single syllable-looking tokens count individually
  assert.ok(candidateScore('ba ba ba xx', tables.union) < 0.8);
});

test('extractFrameCandidates: split-point scan from the payload start', () => {
  const human = tables.byKey.get('human');
  const frameTokens = human.syllables[0].repeat(4); // 4 syllables = 6 bytes
  const withPrefix = 'do alabaster ' + frameTokens;
  const cands = extractFrameCandidates(withPrefix, tables);
  // S=0 fails (prefix tokens are not all syllables), S=2 (skip 'do alabaster') succeeds
  const ok = cands.filter((c) => c.frameText === frameTokens);
  assert.equal(ok.length, 1);
  assert.equal(ok[0].skipTokens, 2);
});

test('extractFrameCandidates: pure payload, no prefix', () => {
  const elf = tables.byKey.get('elf');
  const frameText = elf.syllables[1].repeat(4);
  const cands = extractFrameCandidates(frameText, tables);
  assert.equal(cands.length, 1);
  assert.equal(cands[0].skipTokens, 0);
  assert.equal(cands[0].frameText, frameText);
});

test('extractFrameCandidates: nothing to find', () => {
  assert.equal(extractFrameCandidates('Nie tu!', tables).length, 0);
  assert.equal(extractFrameCandidates('', tables).length, 0);
});
