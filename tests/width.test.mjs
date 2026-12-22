import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  arkadiaProfile, genericProfile, createGenericProfile,
} from '../packages/arksylab-js/src/index.js';
import {
  COMMAND_NAMES, commandName, matchCommand, parseWidthArgs,
} from '../packages/arksylab-js/src/commands.js';
import { MESSAGES, translate, LOCALES } from '../packages/arksylab-js/src/messages.js';
import {
  validateWidthControl, buildWidthSetCommand, readWidthFromGmcp,
  createWidthState, reduceWidth, renderWidthNotice,
  buildWidthHelpBlock, buildHelp, widthNeedsWarning,
} from '../packages/arksylab-js/src/width.js';

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

const notifyEffects = (effects) => effects.filter((e) => e.type === 'notify');
const textsOf = (effects) => notifyEffects(effects).map(renderWidthNotice);

// Helper: run start + first GMCP width reply, returning the transition result.
function bootWith(width, stored = {}, profile = arkadiaProfile) {
  const s0 = createWidthState(profile, stored);
  const r1 = reduceWidth(s0, { type: 'start' });
  const r2 = reduceWidth(r1.state, { type: 'gmcp', package: 'char.options', payload: { screen_width: width, autocorrect: 1 } });
  return { afterStart: r1, afterFirstGmcp: r2 };
}

// --- Command vocabulary and parser ---

test('width command names exist in both locales and match bilingually', () => {
  assert.equal(commandName('width', 'pl'), 'szerokosc');
  assert.equal(commandName('width', 'en'), 'width');
  assert.ok(matchCommand('width', 'szerokosc'));
  assert.ok(matchCommand('width', 'width'));
  assert.ok(matchCommand('width', 'SZEROKOSC'));
  assert.ok(matchCommand('width', 'WIDTH'));
  assert.ok(COMMAND_NAMES.en.width && COMMAND_NAMES.pl.width);
});

test('parseWidthArgs handles empty (status), auto, reset and unknown tokens', () => {
  assert.deepEqual(parseWidthArgs([]), { action: 'status' });
  assert.deepEqual(parseWidthArgs(['auto']), { action: 'auto' });
  assert.deepEqual(parseWidthArgs(['AUTO']), { action: 'auto' });
  assert.deepEqual(parseWidthArgs(['reset']), { action: 'reset' });
  assert.deepEqual(parseWidthArgs(['RESET']), { action: 'reset' });
  const bad = parseWidthArgs(['foo']);
  assert.equal(bad.action, 'error');
  assert.equal(bad.code, 'UNKNOWN_WIDTH_ARG');
  assert.equal(bad.token, 'foo');
});

// --- Profile widthControl validation and freezing ---

test('arkadia profile ships frozen widthControl; generic defaults to null', () => {
  assert.ok(arkadiaProfile.widthControl);
  assert.deepEqual(arkadiaProfile.widthControl, {
    gmcpPackage: 'char.options',
    field: 'screen_width',
    request: 'char.options',
    setCommand: 'opcje szerokosc {value}',
    autoValue: 0,
  });
  assert.ok(Object.isFrozen(arkadiaProfile.widthControl));
  assert.equal(genericProfile.widthControl, null);
  assert.equal(createGenericProfile().widthControl, null);
});

test('createGenericProfile accepts custom widthControl and validates it', () => {
  const custom = {
    gmcpPackage: 'char.status',
    field: 'wrap',
    request: null,
    setCommand: 'wrap {value}',
    autoValue: 1,
  };
  const p = createGenericProfile({ widthControl: custom });
  assert.deepEqual(p.widthControl, custom);
  assert.ok(Object.isFrozen(p.widthControl));
});

test('validateWidthControl rejects malformed configs and accepts null', () => {
  assert.equal(validateWidthControl(null), null);
  assert.equal(validateWidthControl(undefined), null);
  assert.throws(() => validateWidthControl('nope'));
  assert.throws(() => validateWidthControl({ field: 'w', setCommand: 'w {value}', autoValue: 0, gmcpPackage: '' }));
  assert.throws(() => validateWidthControl({ gmcpPackage: 'g', field: 'w', setCommand: 'setwidth', autoValue: 0 }));
  assert.throws(() => validateWidthControl({ gmcpPackage: 'g', field: 'w', setCommand: 'set {value}', autoValue: -1 }));
  assert.throws(() => validateWidthControl({ gmcpPackage: 'g', field: 'w', setCommand: 'set {value}', autoValue: 1.5 }));
  assert.throws(() => validateWidthControl({ gmcpPackage: 'g', field: 'w', setCommand: 'set {value}', autoValue: 0, request: 123 }));
});

test('buildWidthSetCommand and readWidthFromGmcp handle partial packets safely', () => {
  const cfg = arkadiaProfile.widthControl;
  assert.equal(buildWidthSetCommand(cfg, 80), 'opcje szerokosc 80');
  assert.equal(buildWidthSetCommand(cfg, 0), 'opcje szerokosc 0');
  assert.throws(() => buildWidthSetCommand(cfg, -5));
  assert.throws(() => buildWidthSetCommand(cfg, '0'));

  assert.equal(readWidthFromGmcp('char.options', { screen_width: 80 }, cfg), 80);
  assert.equal(readWidthFromGmcp('Char.Options', { screen_width: 0 }, cfg), 0);
  // partial packet for autocorrect has no screen_width
  assert.equal(readWidthFromGmcp('char.options', { autocorrect: 0 }, cfg), null);
  assert.equal(readWidthFromGmcp('char.options', { screen_width: '80' }, cfg), null);
  assert.equal(readWidthFromGmcp('char.options', { screen_width: -1 }, cfg), null);
  assert.equal(readWidthFromGmcp('char.info', { screen_width: 80 }, cfg), null);
  assert.equal(readWidthFromGmcp('char.options', null, cfg), null);
  assert.equal(readWidthFromGmcp('char.options', { screen_width: 80 }, null), null);
});

// --- Reducer: startup auto, own echo, duplicate packets, manual change + warning ---

test('startup auto saves original 80 once, sets 0, ignores own GMCP echo', () => {
  const { afterStart, afterFirstGmcp } = bootWith(80);
  assert.ok(afterStart.effects.some((e) => e.type === 'gmcp-request' && e.package === 'char.options'));
  const s = afterFirstGmcp.state;
  assert.equal(s.mode, 'auto');
  assert.equal(s.originalWidth, 80);
  assert.equal(s.pendingInternal, 0);
  assert.equal(s.lastKnownWidth, 80);
  const persist = afterFirstGmcp.effects.filter((e) => e.type === 'persist');
  assert.equal(persist.length, 1);
  assert.equal(persist[0].originalWidth, 80);
  assert.ok(afterFirstGmcp.effects.some((e) => e.type === 'send-command' && e.command === 'opcje szerokosc 0'));
  const applied = textsOf(afterFirstGmcp.effects);
  assert.equal(applied.length, 1);
  assert.ok(applied[0].includes('80'));
  assert.ok(!applied[0].includes('Warning') && !applied[0].includes('Ostrzezenie'), 'applied width is 0 so no wrap warning');

  // own GMCP confirmation
  const conf = reduceWidth(s, { type: 'gmcp', package: 'char.options', payload: { screen_width: 0 } });
  assert.equal(conf.state.pendingInternal, null);
  assert.equal(conf.state.lastKnownWidth, 0);
  assert.equal(conf.effects.length, 0, 'own GMCP echo produces no notice');

  // unrelated partial GMCP packet and unchanged refresh produce no notice
  const unrelated = reduceWidth(conf.state, { type: 'gmcp', package: 'char.options', payload: { autocorrect: 0 } });
  assert.deepEqual(unrelated.effects, []);
  const dup = reduceWidth(conf.state, { type: 'gmcp', package: 'char.options', payload: { screen_width: 0, autocorrect: 1 } });
  assert.deepEqual(dup.effects, []);
});

test('manual width change in auto mode emits notice and wrap warning, never reverts', () => {
  let s = bootWith(80).afterFirstGmcp.state;
  s = reduceWidth(s, { type: 'gmcp', package: 'char.options', payload: { screen_width: 0 } }).state;

  const m1 = reduceWidth(s, { type: 'gmcp', package: 'char.options', payload: { screen_width: 80 } });
  assert.equal(m1.state.originalWidth, 80, 'saved original never overwritten by external value');
  assert.equal(m1.state.externalOverride, true);
  assert.ok(!m1.effects.some((e) => e.type === 'send-command'), 'never reverts manual change');
  const t1 = textsOf(m1.effects);
  assert.equal(t1.length, 1);
  assert.ok(t1[0].includes('80'));
  assert.ok(t1[0].includes('Ostrzezenie: szerokosc inna niz 0'), 'PL wrap warning appended');

  const m2 = reduceWidth(m1.state, { type: 'gmcp', package: 'Char.Options', payload: { screen_width: 100 } });
  const t2 = textsOf(m2.effects);
  assert.equal(t2.length, 1);
  assert.ok(t2[0].includes('100') && t2[0].includes('Ostrzezenie'));

  // manual change to 0 emits notice WITHOUT wrap warning
  const m0 = reduceWidth(m2.state, { type: 'gmcp', package: 'char.options', payload: { screen_width: 0 } });
  const t0 = textsOf(m0.effects);
  assert.equal(t0.length, 1);
  assert.ok(!t0[0].includes('Ostrzezenie'), 'manual set to 0 has no wrap warning');
});

test('widthNeedsWarning treats non-zero and unknown as warning, zero as no warning', () => {
  assert.equal(widthNeedsWarning(0), false);
  assert.equal(widthNeedsWarning(40), true);
  assert.equal(widthNeedsWarning(null), true);
  assert.equal(widthNeedsWarning(undefined), true);
});

// --- Reducer: reset behavior and session-2 trap ---

test('session 2 trap: server kept width 0 without reset; stored original 80 survives and reset restores 80', () => {
  const s0 = createWidthState(arkadiaProfile, { mode: 'auto', originalWidth: 80 });
  reduceWidth(s0, { type: 'start' });
  const boot = reduceWidth(s0, { type: 'gmcp', package: 'char.options', payload: { screen_width: 0 } });
  assert.equal(boot.state.originalWidth, 80, 'originalWidth 80 never overwritten by current 0');
  assert.ok(!boot.effects.some((e) => e.type === 'send-command'), 'already at 0 so no set command');
  const texts = textsOf(boot.effects);
  assert.equal(texts.length, 1);
  assert.ok(texts[0].includes('80') && !texts[0].includes('Ostrzezenie'));

  const r = reduceWidth(boot.state, { type: 'command', action: 'reset' });
  assert.equal(r.state.mode, 'off');
  assert.equal(r.state.originalWidth, null);
  assert.ok(r.effects.some((e) => e.type === 'send-command' && e.command === 'opcje szerokosc 80'));
  assert.ok(r.effects.some((e) => e.type === 'persist' && e.mode === 'off' && e.originalWidth === null));
  const rt = textsOf(r.effects);
  assert.equal(rt.length, 1);
  assert.ok(rt[0].includes('80') && rt[0].includes('Ostrzezenie'), 'restored original 80 (non-zero!) -> warning IS expected');
});

test('reset restoring non-zero original attaches wrap warning; restoring 0 does not', () => {
  const st80 = createWidthState(arkadiaProfile, { mode: 'auto', originalWidth: 80 });
  st80.lastKnownWidth = 0; st80.baselineDone = true;
  const r80 = reduceWidth(deepFreeze(st80), { type: 'command', action: 'reset' });
  assert.ok(textsOf(r80.effects)[0].includes('Ostrzezenie'));

  const st0 = createWidthState(arkadiaProfile, { mode: 'auto', originalWidth: 0 });
  st0.lastKnownWidth = 0; st0.baselineDone = true;
  const r0 = reduceWidth(deepFreeze(st0), { type: 'command', action: 'reset' });
  assert.ok(!textsOf(r0.effects)[0].includes('Ostrzezenie'));
  assert.ok(r0.effects.some((e) => e.type === 'send-command' && e.command === 'opcje szerokosc 0'));
});

test('reset with no saved original sends no game command and warns only when width non-zero or unknown', () => {
  const sUnknown = createWidthState(arkadiaProfile, {});
  const rU = reduceWidth(sUnknown, { type: 'command', action: 'reset' });
  assert.equal(rU.state.mode, 'off');
  assert.ok(!rU.effects.some((e) => e.type === 'send-command'));
  assert.ok(textsOf(rU.effects)[0].includes('Ostrzezenie'));

  const sKnown80 = { ...sUnknown, lastKnownWidth: 80 };
  const r80 = reduceWidth(sKnown80, { type: 'command', action: 'reset' });
  assert.ok(textsOf(r80.effects)[0].includes('Ostrzezenie'));

  const sKnown0 = { ...sUnknown, lastKnownWidth: 0 };
  const r0 = reduceWidth(sKnown0, { type: 'command', action: 'reset' });
  assert.ok(!textsOf(r0.effects)[0].includes('Ostrzezenie'));
});

test('mode off persists across sessions; non-zero width at startup warns once without touching game option', () => {
  const { afterFirstGmcp } = bootWith(80, { mode: 'off', originalWidth: null });
  assert.equal(afterFirstGmcp.state.mode, 'off');
  assert.ok(!afterFirstGmcp.effects.some((e) => e.type === 'send-command'));
  const t = textsOf(afterFirstGmcp.effects);
  assert.equal(t.length, 1);
  assert.ok(t[0].startsWith('Ostrzezenie:'));

  // subsequent external changes in off mode are not nagged
  const m = reduceWidth(afterFirstGmcp.state, { type: 'gmcp', package: 'char.options', payload: { screen_width: 100 } });
  assert.equal(m.effects.length, 0);

  // width 0 at startup in off mode gives no warning at all
  const off0 = bootWith(0, { mode: 'off' }).afterFirstGmcp;
  assert.equal(textsOf(off0.effects).length, 0);

  // explicit auto turns management back on
  const a = reduceWidth(m.state, { type: 'command', action: 'auto' });
  assert.equal(a.state.mode, 'auto');
  assert.ok(a.effects.some((e) => e.type === 'persist' && e.mode === 'auto'));
  assert.ok(a.effects.some((e) => e.type === 'send-command' && e.command === 'opcje szerokosc 0'));
});

// --- Reducer: status, read timeouts, set timeouts, races ---

test('bare command (status) reports mode, current and original with warning iff width non-zero or unknown', () => {
  const { afterFirstGmcp } = bootWith(80);
  const sConfirmed = reduceWidth(afterFirstGmcp.state, { type: 'gmcp', package: 'char.options', payload: { screen_width: 0 } }).state;
  const st0 = reduceWidth(sConfirmed, { type: 'command', action: 'status' });
  const t0 = textsOf(st0.effects)[0];
  assert.ok(t0.includes('0') && !t0.includes('Ostrzezenie'));

  const st80 = reduceWidth({ ...sConfirmed, lastKnownWidth: 80 }, { type: 'command', action: 'status' });
  assert.ok(textsOf(st80.effects)[0].includes('Ostrzezenie'));

  const stNull = reduceWidth({ ...sConfirmed, lastKnownWidth: null }, { type: 'command', action: 'status' });
  assert.ok(textsOf(stNull.effects)[0].includes('Ostrzezenie'));
});

test('read timeout retries once then reports readFailed with warning and never blind-sets width', () => {
  const s0 = createWidthState(arkadiaProfile, {});
  const s1 = reduceWidth(s0, { type: 'start' });
  const t1 = reduceWidth(s1.state, { type: 'read-timeout' });
  assert.ok(t1.effects.some((e) => e.type === 'gmcp-request'), 'one retry issues a new GMCP request');
  assert.equal(textsOf(t1.effects).length, 0);
  const t2 = reduceWidth(t1.state, { type: 'read-timeout' });
  const tx = textsOf(t2.effects);
  assert.equal(tx.length, 1);
  assert.ok(tx[0].includes('GMCP') && tx[0].includes('Ostrzezenie'));
  assert.ok(!t2.effects.some((e) => e.type === 'send-command'), 'never blind-sets without known original');
  // further stale timeouts are ignored
  const t3 = reduceWidth(t2.state, { type: 'read-timeout' });
  assert.equal(t3.effects.length, 0);

  // late GMCP response after timeout still recovers baseline cleanly
  const late = reduceWidth(t2.state, { type: 'gmcp', package: 'char.options', payload: { screen_width: 60 } });
  assert.equal(late.state.originalWidth, 60);
  assert.ok(late.effects.some((e) => e.type === 'send-command' && e.command === 'opcje szerokosc 0'));
});

test('set-timeout triggers GMCP recheck and warns when width is still non-zero', () => {
  let s = bootWith(80).afterFirstGmcp.state; // pendingInternal = 0
  const to = reduceWidth(s, { type: 'set-timeout' });
  assert.equal(to.state.pendingInternal, null);
  assert.ok(to.effects.some((e) => e.type === 'gmcp-request'));
  const after = reduceWidth(to.state, { type: 'gmcp', package: 'char.options', payload: { screen_width: 80 } });
  const tx = textsOf(after.effects);
  assert.equal(tx.length, 1);
  assert.ok(tx[0].includes('Ostrzezenie'), 'width still 80 warns about wrapping');
});

test('external width change during pending internal set causes no false manual notice once own echo confirms', () => {
  const s = bootWith(80).afterFirstGmcp.state; // pendingInternal = 0
  const other = reduceWidth(s, { type: 'gmcp', package: 'char.options', payload: { screen_width: 120 } });
  assert.equal(textsOf(other.effects).length, 0, 'no premature false manual notice');
  const conf = reduceWidth(other.state, { type: 'gmcp', package: 'char.options', payload: { screen_width: 0 } });
  assert.equal(conf.effects.length, 0);
  assert.equal(conf.state.lastKnownWidth, 0);
});

test('explicit auto after manual override re-applies 0 without overwriting saved original; unknown current width requests GMCP first', () => {
  let s = bootWith(80).afterFirstGmcp.state;
  s = reduceWidth(s, { type: 'gmcp', package: 'char.options', payload: { screen_width: 0 } }).state;
  s = reduceWidth(s, { type: 'gmcp', package: 'char.options', payload: { screen_width: 100 } }).state;
  const a = reduceWidth(s, { type: 'command', action: 'auto' });
  assert.equal(a.state.originalWidth, 80);
  assert.equal(a.state.externalOverride, false);
  assert.ok(a.effects.some((e) => e.type === 'send-command' && e.command === 'opcje szerokosc 0'));

  const fresh = createWidthState(arkadiaProfile, { mode: 'off', originalWidth: null });
  const a2 = reduceWidth(fresh, { type: 'command', action: 'auto' });
  assert.ok(!a2.effects.some((e) => e.type === 'send-command'), 'unknown current width -> read first');
  assert.ok(a2.effects.some((e) => e.type === 'gmcp-request'));
});

test('widthControl null: reducer returns unavailable notice and never touches game or GMCP', () => {
  const s0 = createWidthState(genericProfile, {});
  const started = reduceWidth(s0, { type: 'start' });
  assert.equal(started.effects.length, 0, 'start with widthControl null is silent');
  for (const ev of [
    { type: 'command', action: 'auto' },
    { type: 'command', action: 'reset' },
    { type: 'command', action: 'status' },
  ]) {
    const r = reduceWidth(s0, ev);
    assert.ok(!r.effects.some((e) => e.type === 'send-command' || e.type === 'gmcp-request'));
    const t = textsOf(r.effects);
    assert.equal(t.length, 1);
    assert.ok(t[0].includes('not supported'));
  }
  const pl = reduceWidth(createWidthState(createGenericProfile({ locale: 'pl' })), { type: 'command', action: 'auto' });
  assert.ok(textsOf(pl.effects)[0].includes('nie jest obslugiwane'));
});

test('reducer never mutates its input state object', () => {
  const s = deepFreeze(createWidthState(arkadiaProfile, {}));
  const r = reduceWidth(s, { type: 'start' });
  assert.notEqual(r.state, s);
});

// --- Catalog EN/PL, warnings, help builder ---

const NEW_KEYS = [
  'width.applied', 'width.already', 'width.external', 'width.restored', 'width.noOriginal',
  'width.readFailed', 'width.unavailable', 'width.status', 'width.modeAuto', 'width.modeOff',
  'width.wrapWarn', 'help.width',
];

function placeholders(s) {
  return [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
}

test('all width message keys exist in EN and PL, pure ASCII, identical placeholders', () => {
  for (const k of NEW_KEYS) {
    assert.equal(typeof MESSAGES.en[k], 'string', `en missing ${k}`);
    assert.equal(typeof MESSAGES.pl[k], 'string', `pl missing ${k}`);
    for (const loc of LOCALES) assert.match(MESSAGES[loc][k], /^[\x20-\x7e\n]*$/, `${loc}/${k} non-ascii`);
    assert.deepEqual(placeholders(MESSAGES.en[k]), placeholders(MESSAGES.pl[k]), `placeholder mismatch ${k}`);
  }
});

test('every width message renders in EN and PL without leftover placeholders and warning appends correctly', () => {
  const params = { value: 80, original: 80, current: 80, cmd: '/arksylab', sub: 'szerokosc', mode: 'auto', autoValue: 0 };
  for (const k of NEW_KEYS) {
    for (const loc of LOCALES) {
      const out = translate(k, { ...params, sub: loc === 'pl' ? 'szerokosc' : 'width' }, loc);
      assert.ok(out.length > 0 && !out.includes('{') && !out.includes('}'), `${loc}/${k} leftover braces`);
    }
  }
  const effect = { key: 'width.external', params: { value: 80, original: 80, cmd: '/arksylab', sub: 'szerokosc' }, warn: true, locale: 'pl' };
  const withWarn = renderWidthNotice(effect);
  assert.ok(withWarn.includes('Ostrzezenie: szerokosc inna niz 0') && !withWarn.includes('{'));
  const enNoWarn = renderWidthNotice({ ...effect, warn: false, locale: 'en', params: { ...effect.params, sub: 'width' } });
  assert.ok(!enNoWarn.includes('Warning:') && enNoWarn.includes('80'));
});

test('buildHelp includes width section only when widthControl is configured, no braces left', () => {
  const enH = buildHelp(arkadiaProfile, 'en');
  assert.ok(enH.includes('/arksylab width') && !enH.includes('{'));
  const plH = buildHelp(arkadiaProfile, 'pl');
  assert.ok(plH.includes('/arksylab szerokosc') && !plH.includes('{'));
  const genH = buildHelp(genericProfile, 'en');
  assert.ok(!genH.includes('width') && !genH.includes('szerokosc') && !genH.includes('{'));
  assert.equal(genH, translate('help.full', { carriers: genericProfile.carrierCommands.join(', ') }, 'en'));
  const customP = createGenericProfile({ widthControl: { gmcpPackage: 'g', field: 'w', request: null, setCommand: 'w {value}', autoValue: 5 } });
  assert.ok(buildWidthHelpBlock(customP, 'en').includes('{autoValue}') === false);
  assert.ok(buildHelp(customP, 'en').includes('width auto'));
});

test('adapter-loop integration: persist before send, GMCP echo round-trip, manual notice, status and reset', () => {
  const game = { screen_width: 80 };
  const store = {};
  const sentCommands = [];
  const printed = [];
  let s = createWidthState(arkadiaProfile, store);
  const events = [{ type: 'start' }];

  function feed(ev) {
    events.push(ev);
    while (events.length) {
      const e0 = events.shift();
      const r = reduceWidth(s, e0);
      s = r.state;
      for (const e of r.effects) {
        if (e.type === 'persist') {
          store.mode = e.mode;
          store.originalWidth = e.originalWidth;
        } else if (e.type === 'send-command') {
          assert.equal(store.mode, s.mode, 'persist executed before send-command (mode)');
          assert.equal(store.originalWidth, s.originalWidth, 'persist executed before send-command (original)');
          sentCommands.push(e.command);
          game.screen_width = Number(e.command.match(/(\d+)$/)[1]);
          events.push({ type: 'gmcp', package: 'char.options', payload: { screen_width: game.screen_width } });
        } else if (e.type === 'gmcp-request') {
          events.push({ type: 'gmcp', package: 'char.options', payload: { screen_width: game.screen_width, autocorrect: 1 } });
        } else if (e.type === 'notify') {
          printed.push(renderWidthNotice(e));
        }
      }
    }
  }

  feed(events.shift()); // start

  assert.equal(game.screen_width, 0);
  assert.deepEqual(store, { mode: 'auto', originalWidth: 80 });
  assert.equal(s.pendingInternal, null);
  assert.equal(s.lastKnownWidth, 0);
  assert.deepEqual(sentCommands, ['opcje szerokosc 0']);
  assert.equal(printed.length, 1);
  assert.ok(!printed[0].includes('Ostrzezenie'));

  // user manually sets width 80 in game
  feed({ type: 'gmcp', package: 'char.options', payload: { screen_width: 80 } });
  assert.equal(printed.length, 2);
  assert.ok(printed[1].includes('Ostrzezenie:'));

  // bare `szerokosc` -> status with warning
  feed({ type: 'command', action: parseWidthArgs([]).action });
  assert.equal(printed.length, 3);
  assert.ok(printed[2].includes('80') && printed[2].includes('Ostrzezenie:'));

  // `szerokosc reset` restores original 80 and turns mode off
  feed({ type: 'command', action: parseWidthArgs(['reset']).action });
  assert.equal(game.screen_width, 80);
  assert.deepEqual(store, { mode: 'off', originalWidth: null });
  assert.ok(!buildHelp(arkadiaProfile, 'pl').includes('{'));
});
