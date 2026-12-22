# ArkSylab frame and syllabic encoding specification (0.4)

Status: 2026-12-22. Normative implementation document; every change
requires a document version bump and test-vector updates.

Changes in 0.4: all implementation-time parameters frozen (CRC-8,
scrypt, AAD, exact capacity, padding bit rule); six dialect tables
became eight (halfling, mutant) with canonical English keys and the
Arkadia GMCP nominatives; the split-point scan wording aligned with
the implementation (skip count from the payload start); the padding
rule made precise (bitstream padded with 1-bits; index 63 is ordinary
data anywhere in the stream).
Changes in 0.3: document translated to English (language pass); no
normative content changed.
Changes in 0.2: dialect field in the header (bits 1-3), 6 syllable
tables instead of 1, detection via the table union.

## 1. Dialects and the syllable alphabet

Eight tables of 64 CV syllables each (exactly 2 letters, pure ASCII).
Letter case is IRRELEVANT on the wire and at decode time. The tables
are FIXED and PUBLIC (stored in the repo as
`vectors/dialects.json`); the passphrase does NOT permute the tables.

| ID | Key      | Arkadia race (GMCP `Char.Info.race`) | Character  |
|----|----------|--------------------------------------|------------|
| 0  | human    | czlowiek                             | neutral    |
| 1  | elf      | elf                                  | flowing    |
| 2  | gnome    | gnom                                 | harder     |
| 3  | dwarf    | krasnolud                            | guttural   |
| 4  | halfelf  | polelf                               | mixed      |
| 5  | ogre     | ogr                                  | heavy      |
| 6  | halfling | halfling                             | light      |
| 7  | mutant   | mutant                               | harsh      |

- Shared vowel set for all tables: a e i o u y.
- The tables deliberately share syllables; the union of all tables is
  100 syllables. The receiver never guesses the table - the ID travels
  in the header - it tries the tables to recover the 6-bit indices, and
  matching `dialectId` plus CRC/tag validation pick the winner.
- Content control: a scan of every 2- and 3-syllable product of each
  table against unwanted words is clean in every table (enforced by a
  repository test). The CV structure makes consonant clusters
  impossible.

## 2. Binary frame

```
byte 0      : version (high 4 bits, currently 0x1) + flags
              bit 0 = mode (0 = open, 1 = keyed)
              bits 1-3 = dialect ID (0-7; see sec. 1)
bytes 1-2   : body length (big-endian)
body        : depends on the mode (below)
```

- Open mode: body = plaintext content bytes + 1 CRC-8 byte.
  CRC-8: polynomial 0x07, init 0x00, MSB-first (no reflection, no
  final xor). Check value for "123456789": 0xF4.
- Keyed mode: body = nonce (12 bytes, random per message) +
  ChaCha20 ciphertext + Poly1305 tag (16 bytes).
  - Cipher: ChaCha20-Poly1305 per RFC 8439.
  - Key: scrypt(UTF-8 passphrase, salt = the ASCII string
    `arksylab-js:v1-scrypt-salt`, N = 32768, r = 8, p = 1,
    dkLen = 32), RFC 7914.
  - Additional authenticated data: the 3-byte frame header (the
    dialect ID, mode and body length are integrity-protected).

## 3. Encoding bytes into syllables

- The frame's bytes are a bitstream packed into 6-bit chunks, MSB
  first; each chunk is an index into the message's dialect table.
- The bitstream is padded with 1-bits to the next 6-bit boundary; the
  final chunk holds the leftover data bits in its high positions and
  1s in its low positions (it equals index 63 exactly when the
  leftover bits were all 1s). Index 63 is otherwise ORDINARY DATA and
  may appear anywhere in the stream.
- Grouping: 4 syllables = 3 bytes, words separated by a single space,
  fixed grouping (unambiguous segmentation without state). The final
  word may be 1-3 syllables long (2, 4 or 6 letters); every other
  word is exactly 8 letters.
- No characters other than [a-z] and space in the wire payload.
- Decode: the trailing 2-4 padding bits MUST read as all ones; a zero
  there means a corrupted or foreign stream and the attempt fails.

## 4. Decoding (normative step order)

1. Line match: the speaking-line pattern (DECISIONS sec. 6; subject,
   verb mowi|szepcze|krzyczy + own echoes mowisz|szepczesz|krzyczysz,
   middle segment, colon with or without a preceding space, payload).
2. Normalization: lowercase + stripping trailing characters outside
   [a-z ] (autocorrect: first-letter capitalization, appended dot;
   the normalization is idempotent for both option states).
3. Candidate gate: at least 80% of the payload's 2-letter units are
   syllables of the union of all tables.
4. Split-point scan: a recipient phrase or a ppowiedz adverb may
   precede the frame. For S = 0..8 skipped leading whitespace tokens
   of the payload, the remainder is a candidate when every token is a
   wire word (2-8 even letters, all 2-letter units in the union,
   full 8-letter words except possibly the final one).
5. For each candidate in scan order, for each table `tab` (the
   receiver's default dialect first, then the rest by ID):
   syllables -> 6-bit indices -> frame bytes. Exact-fit rule: the
   decoded byte count must equal 3 (header) + the header's body
   length; anything else rejects the candidate without further work.
   A table whose conversion or frame parse fails moves to the next
   table (never aborts the whole scan).
6. Validation, in this order: (a) table-identity check - the
   header's `dialectId` MUST equal `tab.id` of the table `tab` that
   produced these bytes; a mismatch rejects this table and moves to
   the next table. Reason: neighbouring tables can share almost all
   syllables (tables 3 and 5 share 63 of 64), so a wrong table can
   still yield parseable bytes whose corrupted body occasionally
   passes CRC-8. Then (b) open mode - CRC-8 matches; keyed mode -
   decryption + tag matches (with a passphrase set; without one the
   attempt ends in rejection).
7. Success = display replacement per DECISIONS sec. 4. Failure = next
   table or next split point; when exhausted = the line stays
   untouched.

## 5. Limits (exact values)

- Wire payload per line: at most 3736 chars (convention of the
  existing transport: 3800-char ceiling minus the command prefix and
  header).
- The syllabic encoding costs 9 chars per 3 bytes (8 letters + 1
  space per group; the last group carries no trailing space), so the
  largest frame that fits is floor(3737 / 9) * 3 = 1245 bytes.
- Content limits: open mode 1241 bytes (1245 - 3 header - 1 CRC);
  keyed mode 1214 bytes (1245 - 3 header - 12 nonce - 16 tag).
- Above the limit: send refusal with a message; nothing is sent.

## 6. Test vectors

- `vectors/golden.json` in this repo: golden pairs (dialect, mode,
  content, passphrase, nonce, frame bytes, syllable stream) generated
  deterministically by `scripts/generate_vectors.mjs`; shared by the
  JS implementations (Dargoth/WWW) and the Lua one (Mudlet), where
  the file is hash-pinned.
- Coverage: every dialect x both modes x boundary lengths (empty,
  1-5 bytes, 100-byte pattern, the maximum frame for both modes).
- The repository test suite regenerates the file in memory and
  requires it to be byte-identical to the committed one; CI fails on
  drift.
- Every change to this document = vector update and a full core test
  matrix pass in both languages.
