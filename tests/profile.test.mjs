import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  arkadiaProfile, genericProfile, createGenericProfile,
} from '../packages/arksylab-js/src/index.js';
import { buildGmcpRequest } from '../packages/arksylab-js/src/commands.js';
import { translate, MESSAGES } from '../packages/arksylab-js/src/messages.js';

test('arkadia profile reads char info from a gmcp request', () => {
  assert.deepEqual(arkadiaProfile.charInfoSource,
    { type: 'gmcp', request: 'char.info' });
});

test('generic profile defaults to the same gmcp request source', () => {
  assert.deepEqual(genericProfile.charInfoSource,
    { type: 'gmcp', request: 'char.info' });
});

test('generic profile char info source is overridable per mud', () => {
  const p = createGenericProfile({
    charInfoSource: { type: 'command', command: 'look self', gag: true },
  });
  assert.deepEqual(p.charInfoSource,
    { type: 'command', command: 'look self', gag: true });
  const none = createGenericProfile({ charInfoSource: { type: 'none' } });
  assert.deepEqual(none.charInfoSource, { type: 'none' });
});

test('buildGmcpRequest returns exact wire bytes', () => {
  const bytes = buildGmcpRequest('char.info');
  assert.ok(bytes instanceof Uint8Array);
  const expected = Buffer.concat([
    Buffer.from([255, 250, 201]),
    Buffer.from('char.info', 'utf8'),
    Buffer.from([255, 240]),
  ]);
  assert.deepEqual([...bytes], [...expected]);
});

test('buildGmcpRequest refuses an empty package name', () => {
  assert.throws(() => buildGmcpRequest(''), /empty/);
  assert.throws(() => buildGmcpRequest('  '), /empty/);
});

test('auto dialect fallback message exists in both locales', () => {
  assert.ok('dialect.fallback' in MESSAGES.en);
  assert.ok('dialect.fallback' in MESSAGES.pl);
  const en = translate('dialect.fallback', { dialect: 'human' }, 'en');
  assert.ok(en.includes('human'));
  const pl = translate('dialect.fallback', { dialect: 'czlowiek' }, 'pl');
  assert.ok(pl.includes('czlowiek'));
});

test('profile locale is fixed per host; adverb carriers are declared', () => {
  assert.equal(arkadiaProfile.locale, 'pl');
  assert.equal(genericProfile.locale, 'en');
  assert.deepEqual([...arkadiaProfile.adverbCarriers], ['ppowiedz', 'pkrzyknij', '"']);
  assert.deepEqual([...genericProfile.adverbCarriers], ['psay', 'pshout', '"']);
});

test('keyed display markers carry the pass tag in both host profiles', () => {
  assert.equal(arkadiaProfile.markers.open, 'w ArkSylab:');
  assert.equal(arkadiaProfile.markers.keyed, 'w ArkSylab (haslo):');
  assert.equal(genericProfile.markers.open, 'in ArkSylab:');
  assert.equal(genericProfile.markers.keyed, 'in ArkSylab (pass):');
});

test('adverb parser profile parameters exist and generic defaults never strip words', () => {
  assert.equal(arkadiaProfile.adverbMinAbbrLength, 3);
  assert.equal(arkadiaProfile.adverbNoneToken, '.');
  assert.equal(arkadiaProfile.adverbs.length, 1274);
  assert.deepEqual([...genericProfile.adverbs], []);
  assert.equal(genericProfile.adverbNoneToken, null);
});
