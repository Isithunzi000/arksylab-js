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
   normalization is idempotent (DECISIONS sec. 6).
5. **The locative complement after `krzyczy` is the rule, not the
   exception** (`na barce`, `z oddali`, `na tratwie` - 1261 cases,
   1-2 words). True ppowiedz adverbs are rare but exist: `glosno`,
   `wsciekle`, `rozpaczliwie`, `cicho`, `ochryple`,
   `z nilfgaardzkim akcentem`, `drzacym glosem`.
6. **The subject can be multi-word**: `Ktos wewnatrz parterowego domu`,
   `Siedzacy na kozle woznica`, `Glos polelfki`.
7. **The recipient in `do X` can be multi-word**: `do jednej z
   kelnerek`, `do nowoprzybylych gosci` - hence the split-point scan
   K = 1..8 (not 6).
8. Natural speech content can be wrapped in quotes ending with `".` and
   contain apostrophes (`m'indiquer`) - an ArkSylab candidate never
   contains those characters, so they are a safe rejection.

## 4. Proposed detection pattern (starting point)

```
^(?<kto>.{1,60}?) (?<verb>mowi|szepcze|krzyczy)(?<mid>[^:]{0,40})?: ?(?<ladunek>.*)$
```

(case-insensitive matching; `mid` is 0-4 words: `do <cel>` / complement
/ adverb)

## 5. Mandatory golden fixtures for tests

- every shape from table 1 x open/keyed mode x autocorrect variant
  (yes/no): replacement in the `w ArkSylab[ (haslo)]:` format;
- negatives: frames of the existing protocol (marker `123ABC`/`123ABD`),
  natural NPC speech (`Nie tu!`), quotes, text with apostrophes;
- own echo of all shapes from table 2;
- multi-word subjects and recipients (pts 6-7);
- the space-before-colon variant (pt 1);
- send refusals: unknown token after `as/ash`, exceeded limit,
  unrecognized recipient.

