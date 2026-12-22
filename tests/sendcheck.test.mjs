import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkCarrier, checkSend, buildSendLine, SEND_ERRORS,
} from '../packages/arksylab-js/src/sendcheck.js';
import { arkadiaProfile } from '../packages/arksylab-js/src/profile/arkadia.js';
import { maxContentBytes } from '../packages/arksylab-js/src/frame.js';

test('checkCarrier accepts all profile carriers, case-insensitive', () => {
  for (const c of arkadiaProfile.carrierCommands) {
    assert.equal(checkCarrier(arkadiaProfile, c).ok, true, c);
    assert.equal(checkCarrier(arkadiaProfile, c.toUpperCase()).ok, true, c);
  }
});

test('checkCarrier rejects unknown tokens with the machine code', () => {
  const r = checkCarrier(arkadiaProfile, 'krzycz');
  assert.equal(r.ok, false);
  assert.equal(r.code, SEND_ERRORS.UNKNOWN_CARRIER);
  assert.equal(r.token, 'krzycz');
  assert.equal(r.valid, arkadiaProfile.carrierCommands.join(' '));
});

test('checkSend validates in order: carrier, passphrase, limit', () => {
  const small = 'x'.repeat(10);
  assert.deepEqual(
    checkSend({ profile: arkadiaProfile, carrier: 'powiedz', text: small, mode: 'open', hasPassphrase: false }),
    { ok: true });
  // unknown carrier first
  const bad = checkSend({ profile: arkadiaProfile, carrier: 'nope', text: small, mode: 'open', hasPassphrase: false });
  assert.equal(bad.code, SEND_ERRORS.UNKNOWN_CARRIER);
  // keyed without a passphrase
  const nopass = checkSend({ profile: arkadiaProfile, carrier: 'powiedz', text: small, mode: 'keyed', hasPassphrase: false });
  assert.equal(nopass.ok, false);
  assert.equal(nopass.code, SEND_ERRORS.KEYED_NEEDS_PASSPHRASE);
  // over the exact limit, both modes
  const openMax = maxContentBytes('open');
  const over = checkSend({
    profile: arkadiaProfile, carrier: 'powiedz',
    text: 'x'.repeat(openMax + 1), mode: 'open', hasPassphrase: false,
  });
  assert.equal(over.code, SEND_ERRORS.OVER_LIMIT);
  assert.equal(over.max, openMax);
  assert.equal(over.actual, openMax + 1);
  const keyedMax = maxContentBytes('keyed');
  const at = checkSend({
    profile: arkadiaProfile, carrier: 'powiedz',
    text: 'x'.repeat(keyedMax), mode: 'keyed', hasPassphrase: true,
  });
  assert.equal(at.ok, true);
});

test('buildSendLine assembles the full game command', () => {
  assert.equal(
    buildSendLine({ profile: arkadiaProfile, mode: 'open', carrier: 'powiedz', recipient: null, wire: 'bubabaka' }),
    'as powiedz bubabaka');
  assert.equal(
    buildSendLine({ profile: arkadiaProfile, mode: 'keyed', carrier: 'szepnij', recipient: 'alabaster', wire: 'bubabaka' }),
    'ash szepnij alabaster bubabaka');
});

test('buildSendLine passes a typed adverb before the recipient', () => {
  assert.equal(
    buildSendLine({ profile: arkadiaProfile, mode: 'open', carrier: 'ppowiedz', adverb: 'wesolo', recipient: 'do alabaster', wire: 'bubabaka' }),
    'as ppowiedz wesolo do alabaster bubabaka');
  assert.equal(
    buildSendLine({ profile: arkadiaProfile, mode: 'keyed', carrier: '"', adverb: 'cicho', wire: 'bubabaka' }),
    'ash " cicho bubabaka');
  assert.equal(
    buildSendLine({ profile: arkadiaProfile, mode: 'open', carrier: 'pkrzyknij', adverb: 'glosno', recipient: null, wire: 'bubabaka' }),
    'as pkrzyknij glosno bubabaka');
});

test('buildSendLine rejects an adverb for carriers without an adverb slot', () => {
  for (const carrier of ['powiedz', 'szepnij', 'krzyknij', "'", 'POWIEDZ']) {
    assert.throws(() => buildSendLine({
      profile: arkadiaProfile, mode: 'open', carrier, adverb: 'wesolo', wire: 'x',
    }), /adverb/);
  }
});

test('buildSendLine refuses an unknown mode', () => {
  assert.throws(() => buildSendLine({ profile: arkadiaProfile, mode: 'nope', carrier: 'powiedz', recipient: null, wire: 'x' }),
    /unknown mode/);
});
