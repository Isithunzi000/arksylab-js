# Live GMCP session findings

Verified against the production server on 2026-12-22 with a raw telnet
probe (minimal telnet negotiation, zlib handling for MCCP2). One login
session; no personal data recorded - protocol facts only.

## Connection facts

- Endpoint: `arkadia.rpg.pl` port 23. Port 4000 does not serve the game.
- The server speaks first: a banner, then asks for the login name.
- The server offers MCCP2 compression (telnet `WILL 86`, option 86):
  when compression is active, everything after `IAC SB 86 IAC SE` is a
  zlib stream and must be inflated (with `IAC IAC` unescaping in the
  compressed byte stream). Verified live 2026-12-22: replying to
  `IAC WILL 86` with `IAC DONT 86` (and `WONT 86` to `DO 86`) keeps the
  entire session uncompressed - prompts, lines and GMCP arrive as
  plain text, so decompression is required only if MCCP2 was accepted.
- Password prompt shape: `Witaj, <Name>. Podaj swe haslo: `.
- Session restore: reconnecting within ~10 minutes reattaches to the
  in-game character automatically.
- Logout command: `zakoncz` ("Nagrywam postac." ... server closes the
  connection). `wyjdz`/`q` are NOT logout commands.

## GMCP modules observed (one live session)

Enabled via `IAC DO 201` (or client `IAC WILL 201`); the server answers
`IAC WILL 201` / `IAC DO 201` and pushes:

Wire framing of a GMCP request (used by library `buildGmcpRequest`):
bytes `IAC SB 201 <package> IAC SE` - for example `IAC SB 201 char.info IAC SE`.
Telnet option 201 IS GMCP; there is **no literal "GMCP" text token** on
the wire (the package name starts immediately after byte 201). A plain
request has no JSON body. Packages on the wire are lowercase; match
them case-insensitively when handling events.

- `Char.Info` - **sent automatically right after login** (no extra
  package request needed). Observed fields:
  `{"race":"gnom","new_player":true,"name":"...","object_num":N,
  "id":N,"gender":"male"}`.
- `Char.Info` - **also served on request** (verified 2026-12-22, second
  session): sending `IAC SB 201 char.info IAC SE` (request name works
  both lowercase and CamelCase) returns a fresh `char.info` package.
  The game commands `stan` and `odswiez` do NOT resend it. This request
  is the `dialect auto` data source for the Arkadia profile.
- On the wire the package name is lowercase (`char.info`, `room.info`),
  case-insensitive on request.
- `Char.State` - hp, mana, fatigue, intox, encumbrance, ...
- `Char.Options.Info` / `Char.Options` - character options; notably
  includes **`autocorrect`** (0/1) and `echo` (0/1) - the plugin can
  read the OWN character's autocorrect state from GMCP instead of
  guessing.
- `Char.Colors` - the character's color configuration (talk, whisper,
  shout, enemy, team, ...).
- `Room.Time`, `Room.Info` - on the wire `room.time` / `room.info`.
  Live `room.info` shape (verified 2026-12-22, pushed on room change
  and on GMCP request): `{"map":{"x":64,"y":40,"name":"Oxenfurt","domain":"Ishtar","id":53},"exits":["dol"]}`
  - map coordinates are nested in `map.x` / `map.y` (with `map.name`,
  `map.domain`, `map.id`) and `exits` is an array of Polish exit command
  strings. Exit commands must match the game keywords exactly: from
  the Oxenfurt login corridor `(64,40)` the downward exit is `dol` (to
  `(64,42)`), and the return exit up is `gora` (`gore` is NOT a valid
  command - server answers `Slucham?`).

## Race values (the missing piece for dialect auto-pick)

- **Verified live:** `Char.Info.race` = `"gnom"` for a gnomish character.
  Short lowercase code, not a Polish noun phrase, not "gnome".
- **Verified via the Dargoth client source:** `czlowiek` (fixture in
  `Delwing/arkadia-web-client-extension`, `e2e/character-plaque.spec.ts`).
- **Owner-confirmed 2026-12-22 (GMCP nominatives, all eight):**
  `czlowiek`, `elf`, `polelf`, `ogr`, `halfling`, `gnom`, `krasnolud`,
  `mutant`. The Arkadia profile maps exactly these; the table is closed.
- Source check 2026-12-22: the Dargoth client has **no race dictionary** -
  the character plaque (`src/shared/dom/charPlaque.ts`) renders
  `capitalize(info.race)` as-is, no pattern of all races anywhere in the
  client; `tjurczyk/arkadia` Mudlet scripts hold no race mapping either
  (their GMCP updater handles `char.state` only). The mapping table is
  ours to maintain.

## Implications for the Arkadia profile

- Race mapping: exact-string, case-insensitive, the eight verified codes
  above, fallback `czlowiek`. Unknown means fallback, never a guess.
- The `autocorrect` GMCP field can drive the send-side echo
  normalization decision; receiver-side normalization stays idempotent
  for both option states (DECISIONS sec. 6).
- Raw-transport notes (MCCP2, login flow) matter only for custom
  clients; Dargoth/WWW and Mudlet handle telnet negotiation themselves.

## Char.Options and `screen_width` (verified live 2026-12-22)

- Wire package name is lowercase (`char.options`); match GMCP package
  names case-insensitively (clients may surface `Char.Options`).
- Sending a GMCP request for `char.options` (`IAC SB 201 char.options
  IAC SE`) makes the server send a fresh, full options object (includes
  `screen_width` and `autocorrect`). A bare game command `opcje szerokosc`
  without a value prints text (`SZEROKOSC ekranu: ...`) and does NOT push
  GMCP.
- Game command `opcje szerokosc <N>` applies immediately, is saved on the
  character persistently on the server and pushes a GMCP `char.options`
  update containing ONLY the changed field (for example
  `{"screen_width":80}` without `autocorrect`). Consequently width logic
  must react only when the payload has its own `screen_width` property
  and must not assume other option fields are present.
- Allowed `screen_width` values on Arkadia (`char.options.info`):
  `0, 40, 60, 80, 100, 150, 200` (`0` = word wrapping disabled).
- Live wrapping behavior (whispers to an NPC, restored afterwards):
  - `szerokosc 0`: no server line splitting observed even for a
    3756-char speech line (full 1241 B open frame wire).
  - `szerokosc` 40/80/100/150: server splits speech at spaces into
    multiple lines (first line with the `Szepczesz do ...:` prefix cut to
    fit the width, continuation lines without a prefix holding plain
    syllable words). Wires longer than one wrapped line (for example 148
    chars at width 80) do not decode through single-line `processLine`.
