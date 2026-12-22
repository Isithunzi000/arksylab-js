# arksylab-js

**arksylab-js** is the protocol core of ArkSylab  -  steganographic,
syllable-based speech camouflage for MUD games  -  packaged as a universal
JavaScript library. It carries the complete wire protocol (6-bit syllabic
encoding, six racial dialect tables, optional ChaCha20-Poly1305 keyed
mode, speaking-line detection and decoding) with zero dependencies, as
pure ESM for Node.js >= 18 and modern browsers.

The package is host-agnostic: it ships with a ready-made profile for the
MUD Arkadia  -  a Polish-speaking game, so carrier commands, speaking-line
shapes and marker strings are Polish domain constants  -  and adapts to
any other game through a host profile (carrier commands, line patterns,
marker strings, per-carrier limits). Frame constants (markers, syllable
tables, frame layout) are a fixed interoperability contract between
communicating clients.

## Idea

The content of speaking commands (`szepnij`, `powiedz`, `ppowiedz`,
`krzyknij`, `pkrzyknij`) is converted into a syllable stream that reads
like a foreign in-game language (fantasy flavor), and the plugin on the
receiver's side decodes it back into plain text. Six racial dialects
(`ludzki`, `elfi`, `gnomi`, `krasnoludzki`, `polelfi`, `ogrzy`)  -  by
default the dialect is picked automatically from the character race
(GMCP `Char.Info`). Two modes:

- **open** (`as <command> ...`) - fixed public syllable dictionary; the
  content is PLAINTEXT, the format is a disguise, not a cipher;
- **keyed** (`ash <command> ...`) - ChaCha20-Poly1305 with a key derived
  from a shared passphrase; the syllables are armor for the ciphertext.

Telepathy stays exclusively in ArkSzept's domain - ArkSylab does not
touch it.

## Status

Wave 0 completed (2026-12-22): repository switched to the
library-vendor model (this repo is the protocol source of truth; one
repo per client). Next: stage 1 - core package and tests in this repo.
All design decisions: [docs/DECISIONS.md](docs/DECISIONS.md).
Work plan: [docs/STAGE-PLAN.md](docs/STAGE-PLAN.md).

## Repositories

- `Isithunzi000/arksylab-js` (this repo) - protocol core, normative
  documents, syllable tables, tests;
- `Isithunzi000/arkadia-dargoth-arksylab` - Dargoth client plugin;
- `Isithunzi000/www-arkadia_arksylab` - WWW client plugin;
- `Isithunzi000/arkadia-mudlet-arksylab` - Lua port for Mudlet 5.0.1.

Flow details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Documents

- [docs/DECISIONS.md](docs/DECISIONS.md) - design decisions (normative)
- [docs/SPEC-FRAME.md](docs/SPEC-FRAME.md) - frame format and syllabic
  encoding
- [docs/SYLLABLE-TABLES.md](docs/SYLLABLE-TABLES.md) - syllable table
  composition rules and per-dialect lore rationale
- [docs/LINE-FORMATS.md](docs/LINE-FORMATS.md) - in-game speaking line
  shapes (mined from session logs, anonymized)
- [docs/GAME-HELP.md](docs/GAME-HELP.md) - game help excerpts relevant
  to the plugin
- [docs/GMCP-NOTES.md](docs/GMCP-NOTES.md) - live-verified GMCP facts
  (modules, race codes, connection notes)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) - repositories, vendor
  model, publication chains
- [docs/STAGE-PLAN.md](docs/STAGE-PLAN.md) - work stages and open points

## Repository rules

- Zero sensitive data: player names and nicknames from logs never enter
  the repo (examples in the documents are generic or synthetic).
- Zero profanity in content and messages.
- Content is maintained at a "safe to publish" standard; repository
  visibility is the owner's call.
- Publication to external services (Dargoth catalog, AMO, Mudlet package
  service) only on the owner's explicit order.
