import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as lib from '../packages/arksylab-js/src/index.js';

const {
  createCodec, loadDefaultDialects,
  arkadiaProfile, genericProfile, createGenericProfile,
  commandName, matchCommand, buildHelp, translate, deriveKey,
} = lib;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tables = loadDefaultDialects();

test('buildSpeechMarker: PL open and keyed names for all eight dialects', () => {
  const plOpen = ['czlowiek', 'elf', 'gnom', 'krasnolud', 'polelf', 'ogr', 'halfling', 'mutant'];
  for (let id = 0; id < 8; id++) {
    assert.equal(
      lib.buildSpeechMarker(arkadiaProfile, 'open', id, tables),
      `w ArkSylab dialekt ${plOpen[id]}:`,
    );
    assert.equal(
      lib.buildSpeechMarker(arkadiaProfile, 'keyed', id, tables),
      `w ArkSylab dialekt ${plOpen[id]} (haslo):`,
    );
  }
});

test('buildSpeechMarker: EN open and keyed names from generic profile dialectNames', () => {
  for (let id = 0; id < 8; id++) {
    const key = tables.byId[id].key;
    const enName = genericProfile.dialectNames[key];
    assert.ok(enName, `missing EN dialect name for ${key}`);
    assert.equal(
      lib.buildSpeechMarker(genericProfile, 'open', id, tables),
      `in ArkSylab dialect ${enName}:`,
    );
    assert.equal(
      lib.buildSpeechMarker(genericProfile, 'keyed', id, tables),
      `in ArkSylab dialect ${enName} (pass):`,
    );
  }
  assert.equal(
    lib.buildSpeechMarker(genericProfile, 'keyed', 4, tables),
    'in ArkSylab dialect half-elven (pass):',
  );
});

test('buildSpeechMarker: deterministic fallbacks for unknown dialectId, missing tables or missing name', () => {
  for (const badId of [undefined, -1, 99, NaN, '0']) {
    assert.equal(lib.buildSpeechMarker(arkadiaProfile, 'open', badId, tables), arkadiaProfile.markers.open);
    assert.equal(lib.buildSpeechMarker(arkadiaProfile, 'keyed', badId, tables), arkadiaProfile.markers.keyed);
  }
  assert.equal(lib.buildSpeechMarker(arkadiaProfile, 'open', 0, null), arkadiaProfile.markers.open);
  assert.equal(lib.buildSpeechMarker(arkadiaProfile, 'keyed', 0, {}), arkadiaProfile.markers.keyed);
  assert.equal(lib.buildSpeechMarker(genericProfile, 'open', 2, null), genericProfile.markers.open);

  const noNames = { ...arkadiaProfile, dialectNames: undefined };
  assert.equal(lib.buildSpeechMarker(noNames, 'open', 4, tables), 'w ArkSylab dialekt halfelf:');
  const partialNames = createGenericProfile({ dialectNames: {} });
  assert.equal(lib.buildSpeechMarker(partialNames, 'keyed', 4, tables), 'in ArkSylab dialect halfelf (pass):');
});

test('processLine uses the dialect marker and preserves wire prefix byte for byte', () => {
  const codec = createCodec({ tables, profile: arkadiaProfile });
  const { wire } = codec.encodeForSend('czesc', { mode: 'open', dialectId: 2 });
  for (const prefix of [
    'Mowisz: ', 'Szepczesz do krasnoluda: ', 'X mowi : ', 'Y mowi do ciebie: ', 'Z krzyczy wesolo: ',
  ]) {
    const res = codec.processLine(`${prefix}${wire}`, {});
    assert.equal(res.matched, true);
    assert.equal(res.line, `${prefix}w ArkSylab dialekt gnom: czesc`);
    assert.equal(res.mode, 'open');
    assert.equal(res.dialectId, 2);
    assert.equal(res.content, 'czesc');
  }
  const key = deriveKey('dialekt-haslo');
  const kw = codec.encodeForSend('szept', { mode: 'keyed', dialectId: 6, key });
  const kres = codec.processLine(`Mowisz: ${kw.wire}`, { key });
  assert.equal(kres.line, 'Mowisz: w ArkSylab dialekt halfling (haslo): szept');
  assert.equal(typeof codec.buildSpeechMarker, 'function');
  assert.equal(codec.buildSpeechMarker('keyed', 6), 'w ArkSylab dialekt halfling (haslo):');
});

test('processLine on generic profile emits English dialect marker', () => {
  const codec = createCodec({ tables, profile: genericProfile });
  const { wire } = codec.encodeForSend('hello', { mode: 'open', dialectId: 1 });
  const res = codec.processLine(`Borin mowi: ${wire}`, {});
  assert.equal(res.matched, true);
  assert.equal(res.line, 'Borin mowi: in ArkSylab dialect elven: hello');
});

test('command vocabulary exposes echo in EN and PL and matchCommand works', () => {
  assert.equal(lib.COMMAND_NAMES.en.echo, 'echo');
  assert.equal(lib.COMMAND_NAMES.pl.echo, 'echo');
  assert.equal(commandName('echo', 'pl'), 'echo');
  assert.equal(commandName('echo', 'en'), 'echo');
  assert.ok(matchCommand('echo', 'ECHO'));
  assert.ok(!matchCommand('echo', 'echoo'));
});

test('parseEchoArgs parses status, set on/off (case-insensitive) and deterministic errors', () => {
  assert.deepEqual(lib.parseEchoArgs([]), { action: 'status' });
  assert.deepEqual(lib.parseEchoArgs(['on']), { action: 'set', enabled: true });
  assert.deepEqual(lib.parseEchoArgs(['ON']), { action: 'set', enabled: true });
  assert.deepEqual(lib.parseEchoArgs(['Off']), { action: 'set', enabled: false });
  assert.deepEqual(lib.parseEchoArgs(['off']), { action: 'set', enabled: false });
  assert.deepEqual(lib.parseEchoArgs(['maybe']), { action: 'error', code: 'UNKNOWN_ECHO_ARG', token: 'maybe' });
  assert.deepEqual(lib.parseEchoArgs(['on', 'extra']), { action: 'error', code: 'UNKNOWN_ECHO_ARG', token: 'on extra' });
});

test('echo and help messages render cleanly in EN and PL with no leftover placeholders', () => {
  for (const loc of ['en', 'pl']) {
    const st = translate('echo.status', { state: 'on' }, loc);
    assert.ok(st.includes('on') && !st.includes('{'), `${loc} echo.status`);
    const err = translate('error.unknownEchoArg', { token: 'badtoken' }, loc);
    assert.ok(err.includes('badtoken') && err.includes('on') && err.includes('off') && !err.includes('{'), `${loc} error`);
  }
  const plHelp = buildHelp(arkadiaProfile, 'pl');
  assert.ok(plHelp.includes('/arksylab echo') && plHelp.includes('on|off') && !plHelp.includes('{'));
  const enHelp = buildHelp(genericProfile, 'en');
  assert.ok(enHelp.includes('/arksylab echo') && !enHelp.includes('{'));
  assert.ok(!enHelp.includes('width') && !enHelp.includes('szerokosc'));
});

test('DECISIONS section 4 and package README document the dialect marker and default-on echo preview', () => {
  const t = readFileSync(join(root, 'docs/DECISIONS.md'), 'utf8').replace(/\s+/g, ' ');
  assert.ok(t.includes('w ArkSylab dialekt '), 'DECISIONS missing PL dialect marker');
  assert.ok(t.includes('in ArkSylab dialect '), 'DECISIONS missing EN dialect marker');
  assert.ok(t.includes('/arksylab echo on') && t.includes('/arksylab echo off'), 'DECISIONS missing echo on/off doc');
  assert.ok(t.includes('default: on'), 'DECISIONS summary should state default: on');
  assert.ok(t.includes('Raw speech preview by default'), 'DECISIONS sec. 4 missing default-on raw preview heading');
  assert.ok(t.includes('One-line mode (`/arksylab echo off`)'), 'DECISIONS sec. 4 missing explicit one-line mode');
  assert.ok(!t.includes('default: off') && !t.includes('Default one-line invariant') && !t.includes('Opt-in raw speech preview'),
    'DECISIONS still describes echo preview as default off or opt-in');

  const r = readFileSync(join(root, 'packages/arksylab-js/README.md'), 'utf8').replace(/\s+/g, ' ');
  assert.ok(r.includes('default `on`'), 'package README should document default `on`');
  assert.ok(!r.includes('(default `off`)') && !r.includes('opt-in adapter behavior'),
    'package README still describes raw preview as opt-in with default off');
});
