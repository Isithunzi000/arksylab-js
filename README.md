# arksylab-js

**arksylab-js** is the protocol core of ArkSylab  -  steganographic,
syllable-based speech camouflage for MUD games  -  packaged as a universal
JavaScript library. It carries the complete wire protocol (6-bit syllabic
encoding, eight racial dialect tables, optional ChaCha20-Poly1305 keyed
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
receiver's side decodes it back into plain text. Eight racial dialects
(`human`, `elf`, `gnome`, `dwarf`, `halfelf`, `ogre`, `halfling`,
`mutant`)  -  by default the dialect is picked automatically from the
character race (GMCP `Char.Info`). Two modes:

- **open** (`as <command> ...`) - fixed public syllable dictionary; the
  content is PLAINTEXT, the format is a disguise, not a cipher;
- **keyed** (`ash <command> ...`) - ChaCha20-Poly1305 with a key derived
  from a shared passphrase; the syllables are armor for the ciphertext.

`as` and `ash` above are a local plugin alias prefix, not game commands.
The adapter takes the string from `buildSendLine` (which starts with
`as ` or `ash `), strips that leading `as `/`ash ` alias prefix and
sends only the remaining game command (`powiedz ...`, `szepnij ...`,
etc.) to the MUD; sending a literal `as powiedz ...` to the server
fails (Arkadia answers `Slucham?`). On Arkadia `szepnij <komu> <co>`
also expects the target `<komu>` in the dative case (see
`docs/GAME-HELP.md` and `docs/DECISIONS.md` sec. 3).

## Packages

| Package | Contents |
|---|---|
| [`arksylab-js`](packages/arksylab-js/README.md) | Protocol core: syllabic encoding, the frame (open/keyed modes), ChaCha20-Poly1305 + scrypt, line detection, the codec facade, host profiles, the `en`/`pl` message catalog, the bilingual `/arksylab` command vocabulary, send validation helpers, screen-width auto/reset state machine (`widthControl`), dialect-aware display markers (`buildSpeechMarker`) and raw speech preview argument parsing (`parseEchoArgs`). Usage examples and the dialect table. |

Current package version: 1.2.0.

This repository is an npm workspaces monorepo; the syllable tables and
the golden cross-language vectors live in `vectors/` and are the source
of truth for every client port.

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

## Adapter safety

Decoded text from remote players is untrusted input: in open mode
anyone can encode arbitrary characters (including HTML tags and
quotes) with a valid checksum and no passphrase. Client adapters
render `content`, `line` and `prefix` strictly as text - DOM text
nodes or `textContent` in HTML clients, never `innerHTML` (and never
markup interpreters in Mudlet). Normative details: section 4 of
[docs/DECISIONS.md](docs/DECISIONS.md).

## License

MIT (c) Isithunzi, see [LICENSE](LICENSE).
