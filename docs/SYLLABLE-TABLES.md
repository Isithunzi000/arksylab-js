# Syllable tables - working draft

Six tables of 64 syllables each, one per dialect. Shared rules:

- Every syllable is exactly 1 consonant + 1 vowel (CV), 2 letters, pure
  ASCII.
- 6 shared vowels: a e i o u y.
- 11 consonants x 6 vowels = 66, minus 2 dropped syllables = 64
  syllables (6 bits, indices 0-63).
- The letter "c" is excluded from all tables by definition.
- The syllable order in the array IS the index order (alphabetical) and
  is frozen - all clients must have the identical alphabet. Changing a
  table after publication = a frame version change.
- Content control: a scan of every 2- and 3-syllable product of each
  table against unwanted words - the result is clean in every table.
  The CV structure makes it impossible to build words with consonant
  clusters.
- The dialect ID travels in the frame header (bits 1-3); the receiver
  never guesses the table.

## Per-dialect selection rationale

| Dialect | ID | Consonants | Dropped | Character |
|---|---|---|---|---|
| ludzki | 0 | b d g k l m n r s t p | pa, su | Neutral, full set; the default. |
| elfi | 1 | l r m n s f v w h j z | jy, zy | Flowing, soft labials f/v/w, zero hard k/g/d/t/b; Aen Seidhe. |
| gnomi | 2 | k d g n m z t s p l r | pa, su | Own khazalid dialect; harder than ludzki, kin to krasnoludzki. |
| krasnoludzki | 3 | k g d t b r z h m n p | pa, hy | Guttural, back-palate k/g/h, zero soft l/s/w. |
| polelfi | 4 | l r m n s k w b d g t | su, wy | A deliberate mix: elfi core + ludzki hardeners + the elfi "w". |
| ogrzy | 5 | g k r d m h z b n t p | du, pa | The heaviest; no l/s/w, lots of g/k/r. |

IDs 6 and 7 are reserved for the future.

## File

`vectors/dialects.json` - dialect-name keys, each with the list of 64
syllables in index order 0-63. This is the source of truth for every
client implementation.

Status: working draft pending approval, then frozen in SPEC-FRAME.
