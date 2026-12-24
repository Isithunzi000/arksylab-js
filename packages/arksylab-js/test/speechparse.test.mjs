import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { arkadiaProfile, genericProfile, createGenericProfile } from '../src/index.js';
import { matchAdverbPrefix, parseSpeechFrame } from '../src/speechparse.js';
import { createCodec } from '../src/index.js';
import { loadDefaultDialects } from '../src/syllables.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const vectors = JSON.parse(readFileSync(join(root, 'vectors', 'speech-vectors.json'), 'utf8'));

test('adverb profile fields: arkadia vocabulary and safe generic defaults', () => {
  assert.ok(Array.isArray(arkadiaProfile.adverbs));
  assert.equal(arkadiaProfile.adverbs.length, 1274);
  assert.equal(new Set(arkadiaProfile.adverbs).size, 1274);
  assert.ok(Object.isFrozen(arkadiaProfile.adverbs));
  assert.equal(arkadiaProfile.adverbMinAbbrLength, 3);
  assert.equal(arkadiaProfile.adverbNoneToken, '.');
  assert.deepEqual([...arkadiaProfile.adverbOptionalCarriers], ['ppowiedz', '"']);

  assert.deepEqual([...genericProfile.adverbs], []);
  assert.equal(genericProfile.adverbNoneToken, null);
  assert.equal(genericProfile.adverbMinAbbrLength, 3);

  const caller = ['quietly', 'loudly'];
  const custom = createGenericProfile({ adverbs: caller, adverbNoneToken: '.' });
  assert.deepEqual([...custom.adverbs], ['loudly', 'quietly']);
  assert.deepEqual(caller, ['quietly', 'loudly'], 'caller array must not be sorted in place');
  assert.ok(Object.isFrozen(custom.adverbs));
});

test('matchAdverbPrefix matches longest phrase, prefix lower_bound, dot and min length rules', () => {
  const p = arkadiaProfile;
  assert.deepEqual(matchAdverbPrefix(p, ['przez', 'r', 'witaj']), { consumed: 2, phrase: 'przez r' });
  assert.deepEqual(matchAdverbPrefix(p, ['przez', 'witaj']), { consumed: 1, phrase: 'przez' });
  assert.deepEqual(matchAdverbPrefix(p, ['skr', 'witaj']), { consumed: 1, phrase: 'skr' });
  assert.deepEqual(matchAdverbPrefix(p, ['sk', 'witaj']), { consumed: 0, phrase: '' });
  assert.deepEqual(matchAdverbPrefix(p, ['.', 'witaj']), { consumed: 1, phrase: '.' });
  assert.deepEqual(matchAdverbPrefix(p, ['do', 'siebie']), { consumed: 0, phrase: '' });
  assert.deepEqual(matchAdverbPrefix(genericProfile, ['quietly', 'now']), { consumed: 0, phrase: '' });
  const gp = createGenericProfile({ adverbs: ['loudly', 'quietly'] });
  assert.deepEqual(matchAdverbPrefix(gp, ['qui', 'now']), { consumed: 1, phrase: 'qui' });
});

test('parseSpeechFrame reproduces every live game and safety vector', () => {
  for (const v of vectors.frames) {
    assert.deepEqual(parseSpeechFrame(arkadiaProfile, v.argsText), v.expected, v.argsText);
  }
});

test('generic profile never strips adverbs by default and supports custom vocabulary', () => {
  const def = parseSpeechFrame(genericProfile, 'psay quietly hello');
  assert.equal(def.mode, 'plain');
  assert.equal(def.adverb, '');
  assert.equal(def.text, 'quietly hello');
  const custom = createGenericProfile({ adverbs: ['quietly', 'loudly'], adverbOptionalCarriers: ['psay'] });
  const c = parseSpeechFrame(custom, 'psay qui hello');
  assert.equal(c.mode, 'plain');
  assert.equal(c.adverb, 'qui');
  assert.equal(c.text, 'hello');
});

test('wire payload round-trip for dot and adverb-like fallback text, and no wire token is an adverb prefix', () => {
  const tables = loadDefaultDialects();
  const codec = createCodec({ tables, profile: arkadiaProfile });
  for (const t of ['.', 'wesolo', 'przez lzy']) {
    const enc = codec.encodeForSend(t, { mode: 'open', dialectId: 0 });
    const dec = codec.decodePayload(enc.wire, {});
    assert.ok(dec, 'wire decodes for ' + t);
    assert.equal(dec.text, t);
    for (const tok of enc.wire.split(/\s+/)) {
      assert.equal(matchAdverbPrefix(arkadiaProfile, [tok]).consumed, 0, 'wire token matched adverb: ' + tok);
    }
  }
});
