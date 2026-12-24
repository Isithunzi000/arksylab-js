# arksylab-js

ArkSylab protocol core: syllabic steganographic speech encoding for MUD
clients. Pure ESM, zero dependencies, Node.js >= 18 and modern
browsers. Host-agnostic: the wire protocol is fixed, the host surface
(speaking commands, line shapes, marker strings) comes from a profile.

## What it does

Text meant for a speaking command is packed into a binary frame
(versioned header, dialect id, open or keyed mode), the frame is
encoded as a stream of 2-letter CV syllables from a racial dialect
table (64 syllables, 6 bits each, 4 syllables = 3 bytes), and the
stream travels inside the game line looking like a foreign language.
The receiver recognizes the speaking-line shape, scores the payload
against the union of all dialect tables, scans the possible split
points (a recipient phrase or an adverb may precede the frame), and
validates the frame hard (CRC-8 in open mode, ChaCha20-Poly1305 in
keyed mode). Anything that does not validate leaves the line
untouched.

- Open mode: plaintext content + CRC-8. The disguise is the format,
  not a cipher - anyone with the table reads it.
- Keyed mode: ChaCha20-Poly1305 (RFC 8439), key = scrypt(passphrase,
  fixed salt, N=32768 r=8 p=1), random 12-byte nonce per message, the
  3-byte frame header as additional authenticated data.
- Message catalog: `en` (default) and `pl` (opt-in) locales, machine-
  stable keys, `{param}` substitution, CLDR plural; Polish texts are
  ASCII-only (game convention). The adapter picks the locale, the
  library owns the wording.
- Command vocabulary: the `/arksylab` subcommand names in both
  locales (canonical English, Polish always accepted too); the adapter
  never hardcodes a name. `parseColorsArgs` turns color input into a
  machine action - no hex argument means the adapter opens the native
  color picker, a valid `#rrggbb` sets the color directly, `colors
  reset` restores both defaults.
- Send validation helpers: carrier check, passphrase requirement,
  exact byte-limit check; refusals are frozen machine codes from
  `SEND_ERRORS`, the adapter maps a code to a catalog message.
  `buildSendLine` places a player-typed `adverb` before the recipient,
  only for carriers listed in `profile.adverbCarriers` (never generated).
  `buildSendLine` returns a line starting with `as ` (open) or `ash `
  (keyed): those are a local plugin alias prefix, NOT game commands.
  The adapter must strip the leading `as `/`ash ` prefix before sending
  the game command to the MUD (sending a raw `as powiedz ...` to Arkadia
  gets `Slucham?`). On Arkadia `szepnij` expects its target in the
  dative case (`szepnij <komu> <co>`).
- Screen width control (`profile.widthControl`): servers with word
  wrapping (Arkadia `szerokosc`) split long syllable streams across
  several lines. For profiles with a non-null `widthControl` (Arkadia
  ships one; generic defaults to `null`) `src/width.js` provides a pure
  state machine that sets width `0` in default `auto` mode, stores and
  restores the original width on `width reset` (`szerokosc reset`),
  respects and reports manual changes, and attaches an EN/PL warning
  about line wrapping whenever width is non-zero or unknown. Adapters
  run the effects (GMCP request, game command, durable per-character
  storage) and render notices with `renderWidthNotice`. Use `buildHelp`
  to get localized help including the width section only when enabled.
- Line input must be plain text without ANSI sequences; pass strings
  stripped of ANSI to `processLine` (stripping changes nothing else -
  autocorrect capitalization and the trailing dot are normalized).
- Display safety (adapter invariant, DECISIONS sec. 4): decoded
  content is untrusted input - anyone in open mode can encode HTML
  tags and quotes with a valid CRC-8 and no passphrase. Render
  `content`, `line` and `prefix` as DOM text nodes / `textContent`,
  never `innerHTML` (or tag-parsing helpers in Mudlet).
- Host conventions: `profile.locale` (`pl` for Arkadia, `en` otherwise)
  selects the catalog locale; passphrases are stored by the adapter
  per character in durable storage, never generated or held in memory
  by the library.

The normative wire description: [docs/SPEC-FRAME.md](https://github.com/Isithunzi000/arksylab-js/blob/main/docs/SPEC-FRAME.md)
in the repository root. The golden vectors consumed by the ports:
[vectors/golden.json](https://github.com/Isithunzi000/arksylab-js/blob/main/vectors/golden.json).

## API

The eight dialect tables are bundled inside the npm package -- an
installed `arksylab-js` works out of the box with no external files:

```js
import {
  createCodec, loadDefaultDialects, arkadiaProfile, deriveKey,
} from 'arksylab-js';

const codec = createCodec({ tables: loadDefaultDialects(), profile: arkadiaProfile });
// keyed mode: derive the key once per passphrase and keep the bytes in memory
// (deriveKey runs scrypt - do NOT run it on every message)
const key = deriveKey('shared passphrase');

// sending
const { wire } = codec.encodeForSend('czesc', { mode: 'open', dialectId: 0 });
// -> the syllable stream to place after the carrier command
const { wire: keyedWire } = codec.encodeForSend('tajne', { mode: 'keyed', dialectId: 1, key });

// receiving
const res = codec.processLine(`Woznica mowi do ciebie: ${wire}`, { key });
// SECURITY: res.content / res.line are untrusted text from peers - insert ONLY
// via textContent / DOM text nodes (never innerHTML) so embedded markup never runs.
// -> { matched: true, line: 'Woznica mowi do ciebie: w ArkSylab dialekt czlowiek: czesc', content: 'czesc', ... }
// or { matched: false } - the line stays untouched
```

Custom or externally loaded tables still work through `loadDialects(raw)`. `buildSpeechMarker(profile, mode, dialectId, tables)` returns the dialect marker used by `processLine` (adapters use it for fail-closed verification). For the local raw speech preview command, `parseEchoArgs(tokens)` parses `[]` -> `status`, `on`/`off` -> `set` and anything else -> `error` (`UNKNOWN_ECHO_ARG`); `buildHelp` includes the `/arksylab echo` help lines. Showing the raw server line before the decoded line (two lines instead of one) is an adapter behavior controlled per character by `/arksylab echo on` (default `on`); `/arksylab echo off` switches to one decoded line and bare `/arksylab echo` prints the current state.

Send-side validation and alias expansion (what an adapter does with `as`/`ash`):

```js
import { checkSend, buildSendLine } from 'arksylab-js';

const check = checkSend({
  profile: arkadiaProfile, carrier: 'powiedz', text: 'czesc',
  mode: 'open', hasPassphrase: true,
});
if (check.ok) {
  const aliasLine = buildSendLine({
    profile: arkadiaProfile, mode: 'open', carrier: 'powiedz', wire,
  });
  // aliasLine is 'as powiedz <wire>' - strip the local plugin alias prefix
  // 'as ' (or 'ash ') and send only the game command to the MUD:
  const gameCommand = aliasLine.startsWith('ash ')
    ? aliasLine.slice(4)
    : aliasLine.slice(3);
  // adapter.sendToGame(gameCommand); e.g. szepnij target must be dative
}
```

`processLine` expects plain text with ANSI sequences already removed
(by the adapter); line breaks (`\r` and `\n`) are stripped internally
since version 1.1.1.

Screen width controller (pure state machine, adapter executes effects):

```js
import {
  createWidthState, reduceWidth, renderWidthNotice, parseWidthArgs, buildHelp,
} from 'arksylab-js';

let st = createWidthState(arkadiaProfile, { mode: 'auto', originalWidth: null });
// after parsing `/arksylab szerokosc auto` (parseWidthArgs gives the action):
const r = reduceWidth(st, { type: 'command', action: 'auto' });
st = r.state;
for (const e of r.effects) {
  if (e.type === 'persist') { /* save { mode: e.mode, originalWidth: e.originalWidth } per character */ }
  if (e.type === 'send-command') { /* send e.command to the game */ }
  if (e.type === 'gmcp-request' && e.package) { /* send GMCP request for e.package, arm timeout */ }
  if (e.type === 'notify') { /* print renderWidthNotice(e) to the player */ }
}
// feed GMCP replies with { type: 'gmcp', package: pkgName, payload } and timer
// callbacks with { type: 'read-timeout' } / { type: 'set-timeout' }
const helpText = buildHelp(arkadiaProfile, 'pl');
```

Lower-level modules are exported for adapters that need pieces:
`crypto.js` (sha256, hmac, scrypt, chacha20-poly1305), `frame.js`
(encodeFrame/decodeFrame, crc8, limits), `syllables.js` (table
loading, byte packing), `detect.js` (line pattern, normalization,
candidate scan). Profiles: `arkadiaProfile` (Polish, the Arkadia
deployment) and `genericProfile` / `createGenericProfile` (English
defaults, overridable) for any other MUD.

## Dialects

Eight tables of 64 CV syllables (bundled in the package via
`loadDefaultDialects()`, generated from `vectors/dialects.json` in the
repository root -- the cross-language source of truth; CI and tests
enforce sync with `src/dialects-data.js`):

| ID | key      | Arkadia race (GMCP) |
|----|----------|---------------------|
| 0  | human    | czlowiek            |
| 1  | elf      | elf                 |
| 2  | gnome    | gnom                |
| 3  | dwarf    | krasnolud           |
| 4  | halfelf  | polelf              |
| 5  | ogre     | ogr                 |
| 6  | halfling | halfling            |
| 7  | mutant   | mutant              |

The tables are fixed and public; the passphrase never permutes them.
Letter case is irrelevant on the wire; the receiver never guesses the
table (the id travels in the header), it only tries tables to recover
6-bit indices, and matching dialectId plus CRC/tag validation pick
the winner.


## Speech adverb and recipient parser (1.3.0)

`parseSpeechFrame(profile, argsText)` and `matchAdverbPrefix(profile, tokens)` use
the profile's sorted `adverbs` vocabulary (1274 ASCII entries in Arkadia),
`adverbMinAbbrLength` (3), `adverbNoneToken` (`.`) and `adverbOptionalCarriers`
(`ppowiedz` and `"` for Arkadia). Prefix matching tries 2-word phrases before
1-word tokens with binary lower-bound search (`O(log N)`), passes the player's
typed abbreviation (or `.`) through as `adverb`, and falls back to whole plain
text for `ppowiedz` when a matched adverb has no content after it. `pkrzyknij`
requires non-empty text after a matched adverb and never parses `do` recipients.
Default `genericProfile` has an empty `adverbs` list, so it never strips words.

`pickTarget` takes only pure data callbacks (`deps.getObjects`,
`deps.getOdmianaForms`) and returns `{ target, content }` or `{ error: 'missing' }`.
It combines the inflected phrase pool with passive `desc` span matching on GMCP
data when no manual `odmien` cache exists. Example (imports only public exports):

```js
import { arkadiaProfile, parseSpeechFrame, matchAdverbPrefix } from 'arksylab-js';

const frame = parseSpeechFrame(arkadiaProfile, 'ppowiedz skr witaj');
const prefix = matchAdverbPrefix(arkadiaProfile, ['przez', 'r', 'czesc']);
```

## Rules

- Zero sensitive data, zero profanity (enforced by repository tests).
- Content maintained at a safe-to-publish standard; MIT license.
- Current package version: 1.3.0. Version 1.0.0 established this engine as stable and independent of client adapter stages.
