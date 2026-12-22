import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCALES, resolveLocale, translate, plural, MESSAGES,
} from '../packages/arksylab-js/src/messages.js';

test('resolveLocale maps only exact pl, everything else to en', () => {
  assert.equal(resolveLocale('pl'), 'pl');
  assert.equal(resolveLocale('PL'), 'en');
  assert.equal(resolveLocale('en'), 'en');
  assert.equal(resolveLocale(undefined), 'en');
  assert.equal(resolveLocale('de'), 'en');
});

test('catalog parity: every key exists in en and pl, values are strings', () => {
  for (const key of Object.keys(MESSAGES.en)) {
    assert.equal(typeof MESSAGES.pl[key], 'string', `missing pl for ${key}`);
  }
  for (const key of Object.keys(MESSAGES.pl)) {
    assert.equal(typeof MESSAGES.en[key], 'string', `missing en for ${key}`);
  }
  assert.ok(Object.keys(MESSAGES.en).length >= 15);
});

test('catalog values are pure ascii (game convention, repository rule)', () => {
  for (const locale of LOCALES) {
    for (const [key, text] of Object.entries(MESSAGES[locale])) {
      assert.ok(/^[\x20-\x7e\n]*$/.test(text), `${locale}/${key} has non-ascii`);
    }
  }
});

test('translate resolves in en by default and in pl on request', () => {
  assert.match(translate('pass.set', {}, 'en'), /[Pp]assphrase/);
  assert.match(translate('pass.set', {}, 'pl'), /haslo/);
  assert.equal(translate('pass.set', {}), translate('pass.set', {}, 'en'));
});

test('translate substitutes {param} placeholders', () => {
  const en = translate('dialect.set', { dialect: 'elf' }, 'en');
  assert.ok(en.includes('elf'));
  const pl = translate('dialect.set', { dialect: 'gnom' }, 'pl');
  assert.ok(pl.includes('gnom'));
  // unknown params are left untouched, missing params left as-is
  assert.ok(translate('dialect.set', {}, 'en').includes('{dialect}'));
});

test('translate falls back pl -> en for a missing pl key, throws on unknown en key', () => {
  const saved = MESSAGES.pl['__probe'];
  MESSAGES.pl['__probe'] = undefined;
  delete MESSAGES.pl['__probe'];
  assert.equal(translate('__probe', {}, 'pl'), MESSAGES.en['__probe'] ?? null);
  assert.throws(() => translate('__nope', {}, 'en'), /unknown message key/);
  if (saved !== undefined) MESSAGES.pl['__probe'] = saved;
});

test('plural: english one/other, polish one/few/many', () => {
  assert.equal(plural('en', 1, ['message', 'messages']), 'message');
  assert.equal(plural('en', 2, ['message', 'messages']), 'messages');
  assert.equal(plural('pl', 1, ['wiadomosc', 'wiadomosci', 'wiadomosci']), 'wiadomosc');
  assert.equal(plural('pl', 2, ['wiadomosc', 'wiadomosci', 'wiadomosci']), 'wiadomosci');
  assert.equal(plural('pl', 5, ['wiadomosc', 'wiadomosci', 'wiadomosci']), 'wiadomosci');
  assert.equal(plural('pl', 12, ['x', 'y', 'z']), 'z');
  assert.equal(plural('pl', 22, ['x', 'y', 'z']), 'y');
});

test('send refusal messages carry their machine params', () => {
  const en = translate('error.overLimit', { mode: 'keyed', max: 1214, actual: 5000 }, 'en');
  assert.ok(en.includes('1214') && en.includes('5000'));
  const pl = translate('error.unknownCarrier', { token: 'krzycz', valid: 'szepnij ...' }, 'pl');
  assert.ok(pl.includes('krzycz'));
});

test('full help exists in both locales, localized command names, dynamic carriers', () => {
  const carriers = 'szepnij, powiedz';
  for (const locale of LOCALES) {
    const help = translate('help.full', { carriers }, locale);
    assert.ok(help.includes('/arksylab'));
    assert.ok(help.includes('as ') || help.includes(' as'));
    assert.ok(help.includes(carriers));
    assert.ok(!help.includes('{carriers}'));
    assert.ok(help.length > 200);
  }
  const en = translate('help.full', { carriers: 'x' }, 'en');
  const pl = translate('help.full', { carriers: 'x' }, 'pl');
  assert.ok(en.includes('/arksylab pass '));
  assert.ok(pl.includes('/arksylab haslo '));
  assert.ok(en.includes('colors reset'));
  assert.ok(pl.includes('kolory reset'));
});

test('passphrase texts describe per-character persistence, not session memory', () => {
  for (const locale of LOCALES) {
    const set = translate('pass.set', {}, locale);
    assert.ok(!/session|sesji/i.test(set));
    const help = translate('help.full', { carriers: 'x' }, locale);
    assert.ok(!/session memory|pamiec sesji/i.test(help));
  }
  assert.ok(translate('pass.set', {}, 'en').includes('character'));
  assert.ok(translate('pass.set', {}, 'pl').includes('postaci'));
});
