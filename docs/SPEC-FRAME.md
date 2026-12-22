# ArkSylab frame and syllabic encoding specification (draft 0.3)

Status: 2026-12-22. Normative implementation document; every change
requires a document version bump and test-vector updates.

Changes in 0.3: document translated to English (language pass); no
normative content changed.
Changes in 0.2: dialect field in the header (bits 1-3), 6 syllable
tables instead of 1, detection via the table union.

## 1. Dialects and the syllable alphabet

Six tables of 64 CV syllables each (exactly 2 letters, pure ASCII).
Letter case is IRRELEVANT on the wire and at decode time. The table is
FIXED and PUBLIC (stored in the repo); the passphrase does NOT permute
the table.

| ID | Dialect      | Character    | Consonants (sketch)     |
|----|--------------|--------------|-------------------------|
| 0  | ludzki       | neutral      | b d k l m n r s t p     |
| 1  | elfi         | flowing      | l r m n w j s f         |
| 2  | gnomi        | harder       | k d g n m z t           |
| 3  | krasnoludzki | guttural     | k g d t b r z           |
| 4  | polelfi      | mixed        | l r m n s k w           |
| 5  | ogrzy        | heavy        | g k r d m h z           |

- Shared vowel set for all tables: a e i o u y.
- IDs 6-7 reserved for the future.
- Final tables are frozen after per-table filtering: no accidental
  profanities when syllables are joined into words (filtering targets
  Polish - the game's community is Polish-speaking), and no collisions
  with very common real words as the only hard requirement (collisions
  with ordinary words are a BENEFIT - they raise the camouflage
  plausibility).
- Index 63 (in every table) = padding syllable; the decoder discards it
  after validation.

## 2. Binary frame

```
byte 0      : version (4 bits, currently 0x1) + flags
              bit 0 = mode (0 = open, 1 = keyed)
              bits 1-3 = dialect ID (0-7; see sec. 1)
bytes 1-2   : body length (big-endian)
body        : depends on the mode
padding     : to the 6-bit index boundary, syllable 63
```

- Open mode: body = plaintext content bytes + 1 CRC8 byte (polynomial
  to be confirmed at implementation time).
- Keyed mode: body = nonce (12 bytes, random) + ChaCha20 ciphertext
  + Poly1305 tag (16 bytes). Key = scrypt(UTF-8 passphrase, fixed salt
  from this document, parameters to be confirmed at implementation
  time, 32-byte output).

## 3. Encoding bytes into syllables

- The frame's bit stream, packed into 6-bit chunks; each chunk is a
  syllable index in the message's dialect table.
- Grouping: 4 syllables = 3 bytes; words separated by a single space;
  fixed grouping (unambiguous segmentation without state).
- No characters other than [a-z] and space in the wire payload.

## 4. Decoding (normative step order)

1. Candidate extraction: scan of split points K = 1..8 from the end of
   the speaking line's payload.
2. Normalization: lowercase + stripping trailing characters outside
   [a-z ] (autocorrect: first-letter capitalization, appended dot).
3. Alphabet check: all tokens are 2-letter syllables belonging to the
   union of all tables; the padding syllable is allowed only at the
   end.
4. For each table (the receiver's default dialect first, then the
   rest): syllables -> 6-bit indices -> frame bytes.
5. Header validation: supported version, body length consistent with
   the actual bytes.
6. Open mode: CRC8 matches. Keyed mode: decryption + tag matches
   (with a passphrase set; without one the attempt ends in rejection).
7. Success = display replacement per DECISIONS sec. 4; failure = next
   table or next split point K; when exhausted = the line stays
   untouched.

## 5. Limits

- Payload per line: max 3736 chars (convention of the existing
  transport: 3800-char ceiling minus the command prefix and header).
- Effectively: ~1245 binary bytes per line; ~1200 bytes of plaintext
  (open), ~1175 bytes (keyed, with nonce and tag). Above: send refusal
  with a message.

## 6. Test vectors

- The `vectors/` directory in this repo: golden pairs (dialect,
  content, optional passphrase, expected syllable stream) in JSON,
  shared by the JS implementations (Dargoth/WWW) and the Lua one
  (Mudlet).
- Coverage: every dialect x both modes x boundary lengths (empty/full
  payload, padding).
- Every change to this document = vector update and a full core test
  matrix pass in both languages.
