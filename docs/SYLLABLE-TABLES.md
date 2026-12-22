# Syllable tables

Eight tables of 64 syllables each, one per dialect. Shared rules:

- Every syllable is exactly 1 consonant + 1 vowel (CV), 2 letters, pure
  ASCII.
- 6 shared vowels: a e i o u y.
- 11 consonants x 6 vowels = 66, minus 2 dropped syllables = 64
  syllables (6 bits, indices 0-63).
- The letter "c" is excluded from all tables by definition.
- The syllable order in the array IS the index order (alphabetical) and
  is frozen - all clients must have the identical alphabet. Changing a
  table after publication = a frame version change.
- The tables deliberately share syllables; the union of all eight is
  100 syllables. Sharing is not a conflict: the dialect ID travels in
  the frame header, the receiver-side table try only recovers 6-bit
  indices and CRC/tag validation picks the winner.
- Content control: a scan of every 2- and 3-syllable product of each
  table against unwanted words - the result is clean in every table
  (enforced by a repository test). The CV structure makes it
  impossible to build words with consonant clusters.

## Per-dialect selection rationale

| Dialect  | ID | Consonants            | Dropped  | Character |
|----------|----|-----------------------|----------|-----------|
| human    | 0  | b d g k l m n r s t p | pa, su   | Neutral, full set; the default. |
| elf      | 1  | l r m n s f v w h j z | jy, zy   | Flowing, soft labials f/v/w, zero hard k/g/d/t/b; Aen Seidhe. |
| gnome    | 2  | k d g n m z t s p l r | pa, su   | Own khazalid dialect; harder than human, kin to dwarf. |
| dwarf    | 3  | k g d t b r z h m n p | pa, hy   | Guttural, back-palate k/g/h, zero soft l/s/w. |
| halfelf  | 4  | l r m n s k w b d g t | su, wy   | A deliberate mix: elf core + human hardeners + the elf "w". |
| ogre     | 5  | g k r d m h z b n t p | du, pa   | The heaviest; no l/s/w, lots of g/k/r. |
| halfling | 6  | b d l m n r s w f t p | pa, su   | Light and quick; soft, no k/g/hard stops. |
| mutant   | 7  | g h z d k r b n m t v | du, ku   | Harsh sibilants and fricatives; the twisted sound. |

## Names

- Canonical keys (English, used in `vectors/dialects.json` and the
  library API): human, elf, gnome, dwarf, halfelf, ogre, halfling,
  mutant.
- Arkadia profile (the `/arksylab dialekt` command accepts the raw
  GMCP nominatives): czlowiek, elf, gnom, krasnolud, polelf, ogr,
  halfling, mutant.
- Universal profile (English nominatives): human, elven, gnomish,
  dwarven, half-elven, ogrish, halfling, mutant.

## File

`vectors/dialects.json` - dialect-key entries (`id`, `plCode`,
`syllables`: the 64 syllables in index order 0-63). This is the
source of truth for every client implementation; the golden binary
vectors live in `vectors/golden.json`.

Status: frozen in SPEC-FRAME 0.4.
