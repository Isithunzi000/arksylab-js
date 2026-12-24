# ArkSylab design decisions (normative)

Status: 2026-12-22. Current package version: 1.3.0. This document
supersedes chat agreements; all decisions are closed unless marked
otherwise. Translated to English in
the wave 0.5 language pass; the Polish game-domain literals (commands,
dialect names, marker strings) are wire constants and stay unchanged.

## 1. Scope

- Covered commands: `szepnij`, `powiedz`, `ppowiedz`, `krzyknij`,
  `pkrzyknij` (also apostrophe shortcuts: `'text` = powiedz, `"text`
  = ppowiedz).
- Telepathy: out of scope (ArkSzept's domain).
- Zero collision with ArkSzept: markers `123ABC`/`123ABD` contain
  digits, the syllable alphabet has none; the recognition sets are
  disjoint.

## 2. Plugin commands

The subcommand vocabulary is bilingual (owner decision 2026-12-22):
the English form is the canonical one, Polish stays accepted for the
Arkadia players. Both forms are ALWAYS accepted regardless of the UI
locale (a player may mix languages); the locale only decides which
form help and messages display. The vocabulary lives in the library
(`src/commands.js`), the adapter never hardcodes a name.

```
/arksylab pass <pass>          (pl: haslo)  sets the passphrase for this character
/arksylab pass reset           (pl: haslo reset)  clears the passphrase
/arksylab dialect auto         (pl: dialekt)  default dialect = character race from GMCP
/arksylab dialect human|elven|gnomish|dwarven|half-elven|ogrish|halfling|mutant
/arksylab colors               (pl: kolory)  lists current colors
/arksylab colors open|keyed    (pl: otwarte|haslowe)  opens the NATIVE color picker
/arksylab colors open|keyed <#rrggbb>      sets the color directly (hex fallback)
/arksylab colors reset         (pl: kolory reset)  back to the defaults
/arksylab echo on|off          local raw speech preview (default: on; bare /arksylab echo shows state; off selects one line)
/arksylab width auto|reset     (pl: szerokosc auto|reset)  screen width auto (default) or restore original
/arksylab status               state: passphrase, dialect, colors, width (if configured)
/arksylab help                 (pl: pomoc)  full help
```

- The passphrase is stored PER CHARACTER in durable client storage,
  just like the dialect and the colors (owner decision 2026-12-22,
  superseding session memory: nobody should retype it every game
  session). `pass reset` deletes the stored value. Storage lives in
  the adapter; the library holds no passphrase state. Consequence:
  the passphrase sits as plain text in the client's local storage on
  the player's machine.
- Colors: the picker is the primary input (owner decision: no RGB
  typing unless the player wants precision); a hex argument sets the
  color directly and is the fallback path. `colors reset` restores
  both defaults. The library's `parseColorsArgs` returns a machine
  action (`list` | `picker` | `set` | `reset` | error code); opening
  a picker is the adapter's job.
- The dialect is chosen per character (`api.storage.character`); `auto`
  maps the character race from the GMCP `Char.Info.race` package through
  a mapping table. Unknown race = `czlowiek` (graceful fallback). The
  accepted names after `/arksylab dialect` are exactly the raw GMCP
  nominatives (owner decision: the simplest mental model - the player
  copies what the game reports). All eight codes verified (GMCP-NOTES.md).
  Auto dialect is LAZY (owner decision 2026-12-22): the adapter sends
  the profile's `charInfoSource` request when auto needs the race, it
  does not depend on the login burst alone. Verified online: the Arkadia
  game command `stan` does NOT resend char.info, but a GMCP request
  (`IAC SB 201 char.info IAC SE` - telnet option 201 followed directly
  by the package name, with no literal "GMCP" text token on the wire;
  exact bytes come from `buildGmcpRequest`) DOES get a char.info reply -
  that is
  the Arkadia source. If the request goes unanswered (timeout) or the
  race is unknown, auto falls back to `human`/`czlowiek` with a
  `dialect.fallback` message; a manually set dialect always wins over
  auto. Other profiles define their own `charInfoSource`: `{type:
  'gmcp', request}` (default), `{type: 'command', command, gag?}` for a
  game command the adapter may gag, or `{type: 'none'}` when auto is
  unavailable.
- The universal (non-Arkadia) profile of the library accepts the
  English nominatives: human, elven, gnomish, dwarven, half-elven,
  ogrish, halfling, mutant (SYLLABLE-TABLES sec. "Names").
- On the Arkadia profile the dialect argument is a raw GMCP nominative
  (`/arksylab dialekt <mianownik GMCP>`): `czlowiek`, `elf`, `polelf`,
  `ogr`, `gnom`, `krasnolud`, `halfling`, `mutant` (owner decision;
  SYLLABLE-TABLES sec. "Names"). The `human|elven|gnomish|...` spelling
  in the block above is the canonical form for the universal English
  profile; subcommand names `dialekt` and `dialect` are both accepted.
- Colors: exactly two per character (open, keyed), each a #rrggbb hex
  stored per character; no per-channel configuration (zero graphics,
  simple model).
- Unknown color/dialect name = error message + list of valid ones.
- Unknown `/arksylab ...` command = short help is printed.
- Screen width management (`profile.widthControl`, `src/width.js`,
  owner decision 2026-12-22): on Arkadia the server wraps speech lines
  longer than `szerokosc` across multiple physical lines (verified live:
  widths 40/80/100/150 split even ~150-char wires), which breaks
  single-line decoding. Instead of multi-line reassembly, the plugin
  manages the game option via a pure state machine (`createWidthState`,
  `reduceWidth`, `renderWidthNotice`; zero I/O in the library).
  - `profile.widthControl` is either `null` or a frozen object
    `{ gmcpPackage, field, request, setCommand, autoValue }` validated by
    `validateWidthControl` (`setCommand` must contain `{value}`). Arkadia
    profile: `char.options`, `screen_width`, `char.options` request,
    `opcje szerokosc {value}`, `autoValue: 0`. Generic profile defaults to
    `null`: width section is hidden from help, and `/arksylab width` (or
    `szerokosc`) answers with `width.unavailable` in the profile locale.
    All width messages exist in EN and PL from 1.1.0.
  - `auto` is the default per-character mode: after reading the current
    width via GMCP it sets `autoValue` once per session (and on explicit
    `width auto`). Never blind-set when the current width is unknown:
    initial GMCP read retries once on timeout (~2 s, adapter timer),
    then reports `width.readFailed` with the wrap warning and leaves the
    game option unchanged.
  - Durable per-character storage holds `{ mode, originalWidth }` only
    (`mode: 'auto' | 'off'`, default `'auto'`; `originalWidth` integer or
    `null`). `originalWidth` is written ONLY while it is `null` - never
    overwritten by a later session's current `0` when the previous
    session ended without `reset`. A single `persist` effect is emitted
    first (before `send-command`) whenever either durable field changes.
  - Manual changes win within a session: `auto` never reverts a manual
    width change made after its initial application, and emits a
    localized notice (`width.external`) on every genuine external width
    change (own GMCP echoes of plugin commands and unchanged refreshes
    are ignored; values arriving during an unconfirmed internal set are
    held until confirmation or set-timeout to avoid false notices).
  - `reset` persists `mode: 'off'`, restores `originalWidth` if one was
    saved, clears `originalWidth` to `null` and emits `width.restored`;
    without a saved original it sends NO game command and emits
    `width.noOriginal`. In `'off'` mode later manual changes are not
    nagged. Empty `width` (`szerokosc`) emits `width.status`.
  - Wrap warning (`width.wrapWarn`): appended whenever the relevant
    width is non-zero or unknown - on `width.external` (new width != 0),
    `width.restored` (original != 0), `width.noOriginal` (current != 0 or
    unknown), `width.status` (current != 0 or unknown), `width.readFailed`
    (always), plus once per session at startup when `mode === 'off'` and
    GMCP reports a non-zero width. Never shown for a confirmed width 0.
  - Help and status: `help.full` and `status.line` are unchanged;
    `buildHelp(profile, locale)` appends the width section only when
    `profile.widthControl` is set (unknown subcommand arguments show
    `buildWidthHelpBlock` for profiles that support it).
- UI locale is fixed per profile (`profile.locale`): `pl` for the
  Arkadia profile, `en` for the generic profile and other MUDs (owner
  decision 2026-12-22: no language-switch command). The international
  npm package keeps both locales in the catalog; the adapter simply
  always passes `profile.locale`. The subcommand names of BOTH locales
  stay accepted regardless.
- Message catalog: lives in the library (`src/messages.js`), machine-
  stable keys, `{param}` substitution, CLDR plural. Two locales: `en`
  (default) and `pl` (opt-in per call, with `en` fallback for missing
  keys). Polish texts are ASCII-only (game convention, see
  LINE-FORMATS sec. 3); the adapter only picks the locale.

## 3. Sending

```
as <speaking command> <content>     open encoding
ash <speaking command> <content>    keyed encoding
```

- The speaking commands are profile-defined (owner decision 2026-12-22):
  the Arkadia profile carries the Polish set (`szepnij`, `powiedz`,
  `ppowiedz`, `krzyknij`, `pkrzyknij` plus the apostrophe shortcuts
  `'` and `"`, the double quote); the generic profile carries the
  English mirror (`whisper`, `say`, `psay`, `shout`, `pshout`, `'`,
  `"`) - each MUD ships its own list, the library never guesses. Help
  lists the ACTIVE profile's carriers dynamically (`{carriers}`
  placeholder in `help.full`, the adapter fills it from the profile).
- The plugin validates the first token after the prefix; it must be one
  of the speaking commands (also `'` and `"`). Unknown token = refusal
  with a message, nothing is sent to the game.
- The apostrophe form behaves 1:1: `as 'co tam` sends `'bubabaka ...`.
- Mandatory adapter execution of `buildSendLine` output: `as` and
  `ash` are a LOCAL PLUGIN ALIAS prefix, not MUD commands. Sending a
  literal `as powiedz ...` to the server fails on Arkadia (verified
  live on 1.1.1: server answers `Slucham?`). `buildSendLine` returns a
  string starting with `as ` (open) or `ash ` (keyed); the adapter MUST
  strip that leading `as `/`ash ` prefix (or expand it via its local
  alias system) and send the remaining game command (`<carrier> ...
  <wire>`) to the game. Validate with `checkSend` first.
- Arkadia `szepnij` target case (verified live from `?szepnij` and
  probes on 1.1.1): game syntax `szepnij <komu> <co>` expects `<komu>`
  in the DATIVE case (help example `szepnij czlowiekowi ...`). A
  nominative or wrongly guessed non-dative form is refused with
  `Szepnij komu co?`, whereas the role-noun dative `karczmarzowi`
  succeeded. The adapter passes the player-typed target phrase as
  given (or matches known room beings per the boundary rule below)
  and MUST NOT synthesize Polish dative endings naively (blind `+owi`
  fails on many nouns). Own whisper echo to an NPC uses a genitive
  phrase after `do`, e.g. `Szepczesz do brodatego bystrookiego
  mezczyzny:` (`mid` 36 chars, inside the 0-200 cap; 16/16 verified).
- Adverb (`[jak]` slot): passed through EXACTLY as typed, never
  generated or randomized (owner decision 2026-12-22, game help
  syntax): carriers with the slot (`profile.adverbCarriers` = Arkadia
  `ppowiedz`, `pkrzyknij`, `"`) may have it; `powiedz`, `krzyknij`,
  `szepnij`, `'` have no adverb slot. Slot position: BEFORE the
  recipient - `ash "wesolo do elfa czesc` -> `"wesolo bubabaka ...`.
  `buildSendLine` takes `adverb` and throws on an adverb for a carrier
  outside `adverbCarriers`.
- Recipient/content boundary in commands with a recipient (`szepnij X
  ...`, `powiedz do X ...`): matching against beings known from the
  location (GMCP/room objects), longest matching prefix; no match =
  refusal with a message. No guessing.
- The encoding dialect = the dialect configured for the character
  (sec. 2); the ID travels in the frame header (SPEC-FRAME sec. 2).
- Length limit: exact UTF-8 byte budgets from SPEC-FRAME 0.4 (open
  1241 bytes, keyed 1214 bytes content). Above that = refusal with a
  message. Multi-line variant: none (v1 decision).
- Send validation lives in the library (`src/sendcheck.js`): carrier
  check, passphrase requirement, exact byte-limit check (exact numbers
  in SPEC-FRAME), refusal = machine code from the frozen `SEND_ERRORS`
  set; the adapter maps the code to a catalog message.

## 4. Reception and display (invariants)

- Replacement rule: the game prefix stays byte for byte (including the
  space-before-colon variant), the payload is replaced by the marker +
  content:
  - open mode (PL): `X mowi: w ArkSylab dialekt <nazwa PL>: <content>`
  - keyed mode (PL): `X mowi: w ArkSylab dialekt <nazwa PL> (haslo): <content>`
  - English markers (generic profile): `in ArkSylab dialect <en name>: <content>`
    and `in ArkSylab dialect <en name> (pass): <content>`.
  The `<nazwa PL>`/`<en name>` comes from `profile.dialectNames[tables.byId[dialectId].key]`
  (fallback to `tab.key` when a name is missing, or to the classic
  `profile.markers` string `w ArkSylab:` / `w ArkSylab (haslo):` /
  `in ArkSylab:` / `in ArkSylab (pass):` when `dialectId` has no table entry).
  Adapters and `codec.processLine` build the marker with the shared pure
  helper `buildSpeechMarker(profile, mode, dialectId, tables)` (also exposed
  on the codec instance). The `(haslo)`/`(pass)` tag ALWAYS stays in text
  alongside the mode color (owner decision 2026-12-22: never color-only;
  only the receiver who decoded the message sees the marker at all,
  because a failed decode leaves the line untouched).
- Colors: prefix in the default color, marker and content in the mode
  color (`/arksylab kolory`).
- Own echo identically, e.g. `Szepczesz do X: w ArkSylab dialekt czlowiek (haslo): <content>`.
- **Raw speech preview by default (`/arksylab echo on`, the default for any
  character without a saved `echo` choice; stored per character locally):**
  for every successfully decoded speech line (own echoes and other speakers
  alike) the adapter shows two lines in strict order: first the raw server
  line with syllables rendered by the native client path, then the decoded
  line with the dialect marker and mode color. Undecoded (`pass`) lines and
  learner `mask` lines still render exactly once. This setting never sends
  `echo +/-` to the game server: own echoes only arrive when server echo is
  enabled. `/arksylab echo` without arguments prints the current state (it
  does not toggle). An explicit saved choice (`on` or `off`) in adapter storage
  always wins over this default. No gag, appended line or tooltip is added
  for lines that do not decode.
- **One-line mode (`/arksylab echo off`):** explicit `/arksylab echo off` switches
  a character to one decoded line per decoded speech line (the dialect marker
  and content replace only the syllable payload), with zero appended lines and
  zero tooltips; `/arksylab echo on` switches back to two lines.
- A failed decode attempt (foreign passphrase, no passphrase set,
  corrupted stream): the line passes through untouched ("if it cannot
  decode it, it does not") - owner decision 2026-12-22: never any
  `[ArkSylab?]` marker, never any hint, no switch for one. A clean line
  stays a clean line.
- **Display safety - decoded content is untrusted input:** in open
  mode anyone can encode arbitrary text (including `<script>` or
  `<img onerror=...>` and quotes) with a valid CRC-8 and no
  passphrase; keyed content also comes from peers. Adapters render
  decoded `content`, `line` and `prefix` strictly as text. In HTML
  clients (Dargoth, browser client) build DOM text nodes or assign
  `textContent` (if a string-based HTML API is unavoidable, apply
  full entity escaping of `&`, `<`, `>`, `"`, `'`), never `innerHTML`,
  `outerHTML` or `insertAdjacentHTML` with decoded strings. Decoded
  strings never go into event-handler attributes, `href`/`src` URLs
  or script/style blocks. In Mudlet (Lua) render literal text with
  no color-tag or markup parsing of the decoded string. This rule
  applies to both open and keyed decodes and is not configurable.

## 5. Cryptographic model and dialects

- Keyed mode: ChaCha20-Poly1305 (RFC 8439); key = scrypt(UTF-8
  passphrase, salt = ASCII `arksylab-js:v1-scrypt-salt`, N = 32768,
  r = 8, p = 1, dkLen = 32) - parameters frozen (SPEC-FRAME sec. 2);
  a random 12-byte nonce per message.
- Open mode: plaintext bytes + a checksum (CRC8) in the frame.
- **Racial dialects (8 tables):** `human` (ID 0, default), `elf` (1),
  `gnome` (2), `dwarf` (3), `halfelf` (4), `ogre` (5), `halfling` (6),
  `mutant` (7). Each table: 64 CV syllables, 2 letters, pure ASCII;
  shared vowel set (a e i o u y), differentiation through consonants
  (SPEC-FRAME sec. 1). The cryptographic parameters are frozen in
  SPEC-FRAME 0.4 sec. 2 (CRC-8 poly 0x07 init 0x00; scrypt with the
  documented salt, N=32768 r=8 p=1; ChaCha20-Poly1305 with the frame
  header as AAD).
- The table is FIXED and PUBLIC; the passphrase does NOT permute the
  table. The passphrase feeds only the cipher; the dialect ID travels
  in plaintext in the header (the dialect is not secret - it is the RP
  layer).
- Line detection: the normalized payload must pass candidateScore
  >= 0.8, then split points are scanned as skip counts `S = 0..8` of
  leading whitespace tokens from the start of the payload (never from
  the end); for each candidate and each table `tab` (default dialect
  first, then the rest by ID) the tables are tried in order. A
  candidate is accepted from table `tab` only when
  the decoded header's `dialectId` equals `tab.id` AND CRC-8 (open) or
  the Poly1305 tag (keyed) verifies. The `dialectId` check is normative
  (SPEC-FRAME sec. 4 step 6): tables 3 and 5 share 63 of 64 syllables,
  so without it a wrong default table could pass CRC-8 with corrupted
  plaintext (found in extended testing of 1.0.1, fixed in 1.0.2).
- No PFS; a leaked passphrase = the whole history. Explained plainly in
  the user-facing documentation.
- Open mode = plaintext in disguise; a capital-letter warning in the
  plugin help and README.

## 6. Detection and decoding

- Line-break hardening (1.1.1): `matchSpeakingLine` and `processLine`
  strip `\r` and `\n` characters before matching (in JS neither `.`
  nor `$` tolerates trailing CR/LF, so raw telnet `\r\n` lines or
  CRLF log lines would otherwise fail `.+$`). Output `line` prefix is
  computed on the line-break-free string. `processLine` still expects
  ANSI-stripped input (adapters strip ANSI).
- Line pattern (`LINE_PATTERN` in `src/detect.js`, verified on both
  session log archives): optional subject `kto` (1-120 chars, multi-
  word allowed; observed max 87) + verb from the six forms longest-
  first (`mowisz|mowi|szepczesz|szepcze|krzyczysz|krzyczy`) with a
  word boundary after it (`\b`, so participles like `mowiac` do not
  match) + optional middle segment `mid` of 0-200 non-colon chars
  (observed max 170: recipient, adverb, locative, or the partial-
  language phrase `po ..., ale udaje ci sie zrozumiec tylko czesc`) +
  colon (optional following space) + payload. Case-insensitive.
  Measured on 140k+ log speech lines: 100% of canonical speech shapes
  matched, zero false-positive decodes (open or keyed).
- Candidate gate: `candidateScore` >= 0.8 - the number of valid
  2-letter syllable units (in the union of all tables) divided by the
  total unit count, where each non-syllable token adds 1 unit to the
  denominator (`src/detect.js`).
- Unknown recipient/content boundary (multi-word recipients, locative
  complements, adverbs before the frame): scan skip counts `S = 0..8`
  of leading whitespace tokens from the start of the normalized
  payload. Each remainder must consist of 8-letter wire words (only
  the final word may be 2, 4 or 6 letters) of union syllables. The
  first candidate x table passing frame and table validation wins.
- Normalization before parsing: lowercase + stripping trailing
  punctuation (a player's autocorrect may capitalize the first letter
  and append a dot; normalization is idempotent for both option
  states).
- Order of attempts: line match -> normalization -> candidate gate ->
  split-point scan -> syllable-to-byte parse -> frame validation (exact
  byte length, version, CRC-8/Poly1305 tag) plus `dialectId === tab.id`
  check -> success or next candidate/table (SPEC-FRAME sec. 4).

## 7. Capacity and costs (hard numbers from the existing transport code)

- Game input limit: 4096 B per command; protocol ceiling 3800 chars.
- Per line: prefix (~18 chars) + frame header + 3736 chars of payload.
- Syllabic encoding: 4 syllables = 3 bytes, one space per group; ~3.0
  chars per byte (pure CV); ~1245 binary bytes per line; after frame
  overhead ~1200 bytes of plaintext (open) / ~1175 bytes (keyed).
- For comparison: base32 (ArkSzept's transport) is 1.6 chars/byte, ~2335
  binary bytes per line. The syllabic format costs ~50% of capacity -
  the price of entering public channels where base32 is not an option.

## 8. Engine versioning and adapter independence

All design points closed. Version `1.0.0` marks the library as a stable,
independent engine (owner decision 2026-12-22: this repository is its own
repo and engine, NOT coupled to the client adapter stages). Client adapter
stages live in their own repositories.

## 9. Display colors (approved 2026-12-22)

- Mode distinction NEVER relies on color alone - the textual marker
  `w ArkSylab dialekt <nazwa>:` / `w ArkSylab dialekt <nazwa> (haslo):` stays the mandatory layer
  (normative, see sec. 4).
- Default colors: open `#35c4ff` (bright cyan), keyed `#b48cff`
  (lavender). Red/green/yellow are avoided - taken by combat UI, HP
  and gold. One pair to start; a light theme only on request.
- Storage: two hex values per character (Dargoth: api.storage.character;
  www and Mudlet: equivalents), one shared format across all clients.

### The /arksylab kolory window design

- Dargoth and www: native `<input type="color">` picker + a hex field
  (both editing paths), live preview of two example lines (synthetic
  content, no data from logs), reset to the default pair. `#rrggbb`
  validation; a malformed value blocks saving.
- Mudlet: a Geyser panel on the proven pattern from
  `Isithunzi000/arkadia-mudlet-pasek_czas` (PALETA KOLOROW section):
  24 swatches (including both defaults), preview of two lines, the
  target switching between "otwarty" and "haslo", the alpha slider
  hidden (text is always opaque). Beside it a hex command:
  `/arksylab kolory otwarte|haslowe #rrggbb` (EN `open|keyed`).
- Technical lessons from the bar plugin (to carry over): `setFgColor`
  on a label is a silent no-op, the text color goes through the
  `fgColor` property set BEFORE the echo; build widgets lazily (the
  name registry rejects duplicates); preview text contrast via
  luminance.

### 1.3.0 speech frame and recipient parser (normative, supersedes positional adverb guess)

- Adverb matching is vocabulary-based (`matchAdverbPrefix`): longest token span
  `S` from 2 down to 1, binary `lower_bound` on sorted ASCII `profile.adverbs`
  with plain `startsWith` prefix check; `S=1` requires `adverbMinAbbrLength` (3)
  or exact `adverbNoneToken` (`.`). Returned `phrase` is the typed token span
  joined by one space (or `.`), passed unchanged on the wire so the server
  expands it (`przez` -> `przez lzy`).
- `parseSpeechFrame` never guesses `tokens[1]` as adverb. On `ppowiedz` and `"`
  a matched adverb followed by nothing falls back to the whole `restText` as
  plain text (`adverb = null`); on `pkrzyknij` a matched adverb with no following
  text refuses locally (plugins encode only non-empty content). `do` is a target
  marker on `ppowiedz`/`"` only at token 0 or immediately after a matched
  adverb. `powiedz`/`'` and `krzyknij` never take adverbs.
- `pickTarget` (pure callbacks, no GMCP I/O, zero `odmien` commands) keeps Layer A
  (`ob_<num>`, optional `@` shortcut resolution via `options.allowShortcuts`,
  longest inflected pool phrase with `preferCase` tie-break, immediate refusal
  on empty content after pool hit), adds Layer B (longest `k <= min(n, typed)`
  span ending on strict `wordsMatch` noun match with preceding typed words as an
  ordered subsequence of `desc` adjectives via relaxed `adjectiveWordsMatch`;
  global max `k` then fewer skipped adjectives then first GMCP index; empty
  content after chosen `k` refuses and never shrinks `k`), and keeps Layer C
  (first-token fallback for alias keywords). Word prefix lengths are measured
  in UTF-16 code units identically in JS and Lua ports.
- Passive `odmien` only: plugins pass the existing RAM LRU cache callbacks and
  never send `odmien` to query objects.
