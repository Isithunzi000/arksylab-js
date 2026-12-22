# Stage plan - ArkSylab

Status: 2026-12-22. Aligned with the repository split (library-vendor
model, see ARCHITECTURE). Decisions: DECISIONS.

## Stage 0 - analysis (closed)

Speaking line formats mined from session logs (LINE-FORMATS), game
help excerpts (GAME-HELP), frame specification (SPEC-FRAME), design
decisions (DECISIONS), syllable tables of the six dialects
(SYLLABLE-TABLES, `vectors/dialects.json`).

## Stage 1 - arksylab-js: the core (repo: arksylab-js) - closed 2026-12-22

- Package skeleton `packages/arksylab-js` (ES module, zero deps,
  node --test, CI on Node 20/22/24 + commit-message lint).
- Modules (all RFC-vector verified): crypto (SHA-256, HMAC, scrypt
  RFC 7914, ChaCha20-Poly1305 RFC 8439), syllables (table loading,
  6-bit packing), frame (header, open/keyed modes, CRC-8), detect
  (line pattern, normalization, split-point scan), codec facade
  (`createCodec`) + the Arkadia and generic profiles.
- Cross-language golden vectors: `vectors/golden.json` (98 pairs,
  dialect x mode x boundary lengths, deterministic generator; the
  file must stay byte-identical with the generator output, CI-enforced).
- All 8 GMCP race codes verified (GMCP-NOTES); SPEC-FRAME bumped to
  0.4 with every implementation parameter frozen.
- Message catalog `en`/`pl` (machine-stable keys, CLDR plural, ASCII
  Polish texts) + send validation helpers (frozen `SEND_ERRORS` codes,
  exact byte limits); re-exported from the package index, so a client
  adapter is a thin shell over the library.
- Bilingual `/arksylab` subcommand vocabulary (`src/commands.js`, both
  forms always accepted) + `parseColorsArgs` (no hex = the adapter
  opens the native picker, hex = direct set, `colors reset` restores
  defaults). Generic profile: English carrier set (whisper/say/psay/
  shout/pshout); help lists the active profile's carriers dynamically.
- `dialect auto` data source per profile (`charInfoSource`): a GMCP
  request by default (`buildGmcpRequest`; verified online that Arkadia
  answers `char.info` on request while `stan`/`odswiez` do not resend
  it), overridable per MUD (game command + gag, or none); unanswered =
  fallback to human with a `dialect.fallback` message.
- Red->green locally throughout; the v1.0.0 tag only after stage 4
  closes (not earlier).

## Stage 2 - arkadia-dargoth-arksylab

- Vendor machinery: LIBRARY-PIN.json + scripts/vendor_library.py +
  guard tests (patterns from the ArkSzept port).
- Dargoth adapter: speaking triggers, GMCP, per-character storage,
  /arksylab commands, the color window (native picker + hex + live
  preview).
- GitHub Release (no catalog publication - a separate order).

## Stage 3 - www-arkadia_arksylab

- The same pinned JS core + the www adapter; the color window as in
  Dargoth.
- The xpi/zip release via AMO/Pages on order.

## Stage 4 - arkadia-mudlet-arksylab

- A Lua 1:1 implementation against the hash-pinned vectors (toolchain
  from the ArkSzept port: Mudlet 5.0.1, Lua 5.1.5, native-XML
  package.preload).
- The color panel on the proven Geyser pattern from
  `arkadia-mudlet-pasek_czas` (PALETA KOLOROW section) + the hex
  command.
- Release via packages.mudlet.org on order.

## Stage 5 - closure

In-game verification on the three clients (including cross-client
interop), the core v1.0.0 tag, the 1.0.0 client releases.

## Open points (to decide - DECISIONS sec. 8)

1. The `(haslo)` marker in text vs color only (recommendation: text).
2. An `[ArkSylab?]` marker after a failed decode (recommendation:
   clean line).
3. Passphrase = session memory (to be confirmed).
4. Random adverb in ppowiedz - cosmetics for stage 2/3.

## Risks

- A JS/Lua divergence at byte level - mitigated by vector pinning and
  guard tests in every client repo.
- Variance of in-game line formats - mitigated by union-table
  detection and hard CRC/tag validation; a non-matching line stays
  untouched.

