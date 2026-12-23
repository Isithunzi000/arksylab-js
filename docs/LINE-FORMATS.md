# In-game speaking line shapes (mined from session logs)

Source: two archives of client session logs (727 HTML files, about
1.26 GB of raw text). 2548 foreign speaking lines and 56757 own echos
were found. Data collected 2026-12-21/22.

**Sensitive data:** player names and nicknames from logs are sensitive
data (owner's decision) and NEVER enter the repo. The examples below
are anonymized or generic; raw logs do not go into the repository.

## 1. Foreign speaking lines (incoming)

| Shape | Counts | Example (anonymized) |
|---|---|---|
| `X krzyczy <2 slowa>: <tresc>` | 1261 | `Jakis mezczyzna krzyczy na barce:` |
| `X szepcze do ciebie: <tresc>` | 789 | `Straznik szepcze do ciebie: Nie tu!` |
| `X mowi do ciebie: <tresc>` | 524 | `Woznica mowi do ciebie: Wygladasz na nowego tutaj.` |
| `X krzyczy: <tresc>` | 469 | `Kapitan krzyczy : Zywiej machac wioslami!` |
| `X mowi: <tresc>` | 62 | `Ktos wewnatrz domu mowi : Gra pomyka ze stolika.` |
| `X krzyczy <1 slowo>: <tresc>` | 23 | `... woznica krzyczy glosno: Wkrotce wyruszamy!` |
| `X mowi <3 slowa>: <tresc>` | 7 | `Glos polelfki mowi z nilfgaardzkim akcentem:` |
| `X krzyczy <3-4 slowa>: <tresc>` | 13 | `Ktos krzyczy na brzegu po tileansku:` |
| `X mowi <4 slowa>: <tresc>` | 1 | `Glos polelfki mowi cicho z nilfgaardzkim akcentem:` |
| `X szepcze <1 slowo>: <tresc>` | 1 | `Ktos szepcze cicho: Kiedy przyjda rodzice...?` |

## 2. Own echo

| Shape | Counts |
|---|---|
| `Mowisz: <tresc>` | 54337 |
| `Szepczesz do <cel>: <tresc>` | 1300 |
| `Krzyczysz: <tresc>` | 628 |
| `Mowisz <przyslowek>: <tresc>` | 104 |
| `Mowisz do siebie: <tresc>` | 13 |

### Live-verified shapes on engine 1.1.1 (2026-12-22)

Measured on production Arkadia with engine 1.1.1 (commit 92ca296a);
anonymized with `X` for a foreign speaker and `<cel>` for a recipient.

Foreign third-person speech (48/48 payloads decoded byte for byte):
- `X mowi: ` (20 - includes `powiedz` air and shorthands `' ` and `" `
  without adverb: all three show `mowi:` to others);
- `X mowi do ciebie: ` (8);
- `X szepcze do ciebie: ` (8);
- `X krzyczy: ` (4);
- `X mowi spokojnie do ciebie: ` (4 - game order is verb + adverb +
  `do ciebie`);
- `X mowi spokojnie: ` (4).

Own echo (67/67 decoded exactly once, raw lines with trailing CR/LF
passed after ANSI stripping, receiver default dialect 2 vs wire
dialects 0-7, 0 false decodes on NPC speech in the room):
- `Mowisz: ` (26 - `powiedz`, `' `, `" ` without adverb);
- `Mowisz spokojnie: ` (8 - `ppowiedz` with adverb `spokojnie`);
- `Krzyczysz: ` (9 - `krzyknij` including the 1214 B max case);
- `Krzyczysz spokojnie: ` (8 - `pkrzyknij` with adverb `spokojnie`);
- `Szepczesz do <cel>: ` (16 - `szepnij <komu>` with `<komu>` in the
  dative case). Concrete verified prefix below has `mid` of 36 chars:
  `Szepczesz do brodatego bystrookiego mezczyzny: `
  (`mid` = ` do brodatego bystrookiego mezczyzny`; fits inside the
  0-200 `mid` limit with wide margin - on current code `mid` length
  200 matches and 201 fails).

## 3. Verification details that matter for the decoder

1. **The space before the colon appears interchangeably** with the
   no-space variant (`mowi:` next to `mowi :`). The matcher must accept
   both; display preserves the original.
2. **No diacritics** in game messages: always `mowi`, never `mówi`. The
   matching pattern targets pure ASCII.
3. **`ciebie` is always lowercase** (789/789).
4. The game **capitalizes** the first letter of natural content
   (`Nie tu!`) and does **not** append a dot to whisper payloads
   (confirmed with live frames encrypted with the existing protocol,
   ending in a base32 alphabet character, not `.`). With other senders
   autocorrect appends the dot - both states coexist; receiver-side
   normalization is idempotent (DECISIONS sec. 6). For ArkSylab
   frames with autocorrect enabled, the first syllable is capitalized
   and a trailing dot appended; `normalizePayload` removes both
   (verified live on 1.1.1 in both the 48/48 and 67/67 test sets).
5. **The locative complement after `krzyczy` is the rule, not the
   exception** (`na barce`, `z oddali`, `na tratwie` - 1261 cases,
   1-2 words). True ppowiedz adverbs are rare but exist: `glosno`,
   `wsciekle`, `rozpaczliwie`, `cicho`, `ochryple`,
   `z nilfgaardzkim akcentem`, `drzacym glosem`.
6. **The subject can be multi-word**: `Ktos wewnatrz parterowego domu`,
   `Siedzacy na kozle woznica`, `Glos polelfki`.
7. **The recipient in `do X` can be multi-word**: `do jednej z
   kelnerek`, `do nowoprzybylych gosci` - hence skipping up to 8
   leading tokens (S = 0..8 from the start, not 6).
8. Natural speech content can be wrapped in quotes ending with `".` and
   contain apostrophes (`m'indiquer`) - an ArkSylab candidate never
   contains those characters, so they are a safe rejection.

## 4. Detection pattern (normative, in `src/detect.js`)

```
^(?:(?<kto>.{1,120}?) )?(?<verb>mowisz|mowi|szepczesz|szepcze|krzyczysz|krzyczy)\b(?<mid>[^:]{0,200})?: ?(?<payload>.+)$
```

(case-insensitive; input `\r` and `\n` stripped in code (1.1.1) so raw
CRLF lines match; verb forms ordered longest-first so `mowi` never
matches inside `mowisz`; `\b` after the verb rejects participles like
`mowiac`; `kto` is optional for own echoes like `Mowisz:`; `kto` is
capped at 120 chars and `mid` at 200 chars including its leading space
(measured: 200 matches, 201 rejected); `mid` holds `do <cel>` /
locative / adverb / language phrase before the colon.)

Log-verified (1.0.1): the earlier `1-60` / `0-40` caps missed 2780 real
lines (~2%), mainly `po <language>, ale udaje ci sie zrozumiec tylko
czesc` middles and long parenthesized subject descriptions. Wider caps
plus `\b` recover them with zero false-positive decodes. Adapter note:
some speaking lines carry the client CSS class `other` rather than
`comm`, so adapters must pass text to the codec independent of CSS
class. Decoded content is untrusted input: adapters insert `content`
as DOM text nodes / `textContent`, never `innerHTML` (and render literal
text in Mudlet) - see DECISIONS sec. 4.

## 5. Mandatory golden fixtures for tests

- every shape from table 1 x open/keyed mode x autocorrect variant
  (yes/no): replacement in the `w ArkSylab dialekt <nazwa>[ (haslo)]:` format;
- negatives: frames of the existing protocol (marker `123ABC`/`123ABD`),
  natural NPC speech (`Nie tu!`), quotes, text with apostrophes;
- own echo of all shapes from table 2;
- multi-word subjects and recipients (pts 6-7);
- the space-before-colon variant (pt 1);
- send refusals: library `checkSend` refusals (unknown carrier,
  keyed without passphrase, exceeded byte limit from `SEND_ERRORS`)
  and adapter-side recipient refusal (`RECIPIENT_NOT_FOUND`, catalog
  `error.recipientNotFound`) against beings known in the location.

