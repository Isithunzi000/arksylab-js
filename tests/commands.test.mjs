import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COMMAND_NAMES, commandName, matchCommand, parseColorsArgs,
} from '../packages/arksylab-js/src/commands.js';
import { arkadiaProfile } from '../packages/arksylab-js/src/profile/arkadia.js';
import { genericProfile } from '../packages/arksylab-js/src/profile/generic.js';
import { LOCALES } from '../packages/arksylab-js/src/messages.js';

test('command vocabulary: en and pl expose the same keys', () => {
  const enKeys = Object.keys(COMMAND_NAMES.en).sort();
  const plKeys = Object.keys(COMMAND_NAMES.pl).sort();
  assert.deepEqual(plKeys, enKeys);
  assert.ok(enKeys.length >= 9);
  for (const locale of LOCALES) {
    for (const name of Object.values(COMMAND_NAMES[locale])) {
      assert.match(name, /^[a-z]+$/);
    }
  }
});

test('command names: polish equivalents of the owner vocabulary', () => {
  assert.equal(commandName('dialect', 'pl'), 'dialekt');
  assert.equal(commandName('dialect', 'en'), 'dialect');
  assert.equal(commandName('pass', 'pl'), 'haslo');
  assert.equal(commandName('pass', 'en'), 'pass');
  assert.equal(commandName('colors', 'pl'), 'kolory');
  assert.equal(commandName('colors', 'en'), 'colors');
  assert.equal(commandName('colorsOpen', 'pl'), 'otwarte');
  assert.equal(commandName('colorsOpen', 'en'), 'open');
  assert.equal(commandName('colorsKeyed', 'pl'), 'haslowe');
  assert.equal(commandName('colorsKeyed', 'en'), 'keyed');
  assert.equal(commandName('colorsReset', 'pl'), 'reset');
  assert.equal(commandName('help', 'pl'), 'pomoc');
  assert.equal(commandName('help', 'en'), 'help');
});

test('matchCommand accepts both locales, case-insensitive', () => {
  assert.ok(matchCommand('dialect', 'dialekt'));
  assert.ok(matchCommand('dialect', 'DIALEKT'));
  assert.ok(matchCommand('dialect', 'dialect'));
  assert.ok(!matchCommand('dialect', 'dialekty'));
  assert.ok(matchCommand('pass', 'haslo'));
  assert.ok(matchCommand('pass', 'PASS'));
  assert.ok(matchCommand('pass', 'pass'));
  assert.ok(!matchCommand('pass', 'hasla'));
  assert.ok(matchCommand('colors', 'KOLORY'));
  assert.ok(matchCommand('colorsReset', 'reset'));
  assert.ok(matchCommand('colorsOpen', 'otwarte'));
  assert.ok(matchCommand('colorsOpen', 'open'));
  assert.ok(matchCommand('help', 'pomoc'));
  assert.ok(!matchCommand('help', 'pomidor'));
});

test('parseColorsArgs: bare colors lists', () => {
  assert.deepEqual(parseColorsArgs([]), { action: 'list' });
});

test('parseColorsArgs: reset without any parameter', () => {
  assert.deepEqual(parseColorsArgs(['reset']), { action: 'reset' });
  assert.deepEqual(parseColorsArgs(['RESET']), { action: 'reset' });
});

test('parseColorsArgs: no hex opens the picker', () => {
  assert.deepEqual(parseColorsArgs(['otwarte']), { action: 'picker', scope: 'open' });
  assert.deepEqual(parseColorsArgs(['haslowe']), { action: 'picker', scope: 'keyed' });
  assert.deepEqual(parseColorsArgs(['open']), { action: 'picker', scope: 'open' });
  assert.deepEqual(parseColorsArgs(['keyed']), { action: 'picker', scope: 'keyed' });
});

test('parseColorsArgs: hex sets directly, normalized to lowercase', () => {
  assert.deepEqual(parseColorsArgs(['otwarte', '#A1B2C3']),
    { action: 'set', scope: 'open', hex: '#a1b2c3' });
  assert.deepEqual(parseColorsArgs(['keyed', '#35c4ff']),
    { action: 'set', scope: 'keyed', hex: '#35c4ff' });
});

test('parseColorsArgs: malformed hex and unknown scope are machine errors', () => {
  assert.deepEqual(parseColorsArgs(['otwarte', 'red']),
    { action: 'error', code: 'BAD_COLOR_HEX', color: 'red' });
  assert.deepEqual(parseColorsArgs(['otwarte', '#abc']),
    { action: 'error', code: 'BAD_COLOR_HEX', color: '#abc' });
  assert.deepEqual(parseColorsArgs(['zielone']),
    { action: 'error', code: 'UNKNOWN_COLOR_SCOPE', token: 'zielone' });
});

test('carrier commands are profile-defined; the arkadia profile stays polish', () => {
  assert.deepEqual([...arkadiaProfile.carrierCommands],
    ['szepnij', 'powiedz', 'ppowiedz', 'krzyknij', 'pkrzyknij', "'", '"']);
});

test('the generic profile uses the english carrier set', () => {
  assert.deepEqual([...genericProfile.carrierCommands],
    ['whisper', 'say', 'psay', 'shout', 'pshout', "'", '"']);
});
