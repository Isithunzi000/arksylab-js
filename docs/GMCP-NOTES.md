# Live GMCP session findings

Verified against the production server on 2026-12-22 with a raw telnet
probe (minimal telnet negotiation, zlib handling for MCCP2). One login
session; no personal data recorded - protocol facts only.

## Connection facts

- Endpoint: `arkadia.rpg.pl` port 23. Port 4000 does not serve the game.
- The server speaks first: a banner, then asks for the login name.
- Immediately after the login name the server starts **MCCP2** (telnet
  option 86): everything after `IAC SB 86 IAC SE` is a zlib stream. Any
  raw probe or custom client must decompress to see prompts and GMCP.
- Password prompt shape: `Witaj, <Name>. Podaj swe haslo: `.
- Session restore: reconnecting within ~10 minutes reattaches to the
  in-game character automatically.
- Logout command: `zakoncz` ("Nagrywam postac." ... server closes the
  connection). `wyjdz`/`q` are NOT logout commands.

## GMCP modules observed (one live session)

Enabled via `IAC DO 201`; the server answers `IAC WILL 201` and pushes:

- `Char.Info` - **sent automatically right after login** (no extra
  package request needed). Observed fields:
  `{"race":"gnom","new_player":true,"name":"...","object_num":N,
  "id":N,"gender":"male"}`
- `Char.State` - hp, mana, fatigue, intox, encumbrance, ...
- `Char.Options.Info` / `Char.Options` - character options; notably
  includes **`autocorrect`** (0/1) and `echo` (0/1) - the plugin can
  read the OWN character's autocorrect state from GMCP instead of
  guessing.
- `Char.Colors` - the character's color configuration (talk, whisper,
  shout, enemy, team, ...).
- `Room.Time`, `Room.Info` - map coords, domain, exits.

## Race values (the missing piece for dialect auto-pick)

- **Verified:** `Char.Info.race` = `"gnom"` for a gnomish character.
  Short lowercase code, not a Polish noun phrase, not "gnome".
- **Verified values: `gnom` (live session) and `czlowiek`** (fixture in
  the Dargoth client's own e2e suite, `Delwing/arkadia-web-client-extension`,
  `e2e/character-plaque.spec.ts`). The convention is Polish ASCII lowercase
  codes, so `ludzki` maps from `czlowiek`.
- Source check 2026-12-22: the Dargoth client has **no race dictionary** -
  the character plaque (`src/shared/dom/charPlaque.ts`) renders
  `capitalize(info.race)` as-is, no pattern of all races anywhere in the
  client; `tjurczyk/arkadia` Mudlet scripts hold no race mapping either
  (their GMCP updater handles `char.state` only). The mapping table is
  ours to maintain.
- Other race codes are NOT guessed in this repo; the Arkadia profile maps
  verified codes only and falls back to `ludzki` for anything unknown
  (unverified hints from the `kto` display: `elf`, `krasnolud`,
  `halfling`, `polelf`, `ogr`, `mutant`).

## Implications for the Arkadia profile

- Race mapping: exact-string, case-insensitive, observed-codes-only,
  fallback `ludzki`. Marked unverified entries are forbidden - unknown
  means fallback, never a guess.
- The `autocorrect` GMCP field can drive the send-side echo
  normalization decision; receiver-side normalization stays idempotent
  for both option states (DECISIONS sec. 6).
- Raw-transport notes (MCCP2, login flow) matter only for custom
  clients; Dargoth/WWW and Mudlet handle telnet negotiation themselves.
