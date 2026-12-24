

## Live-verified server adverb parsing (2026-12-24, 60 in-game commands)

Measured on production Arkadia via the official web client (60 test
commands plus markers; model reproduced all 45 `ppowiedz`/`"` outputs
and all 9 `pkrzyknij` outputs with zero mismatches).

Rules confirmed for `ppowiedz` and `"`:

1. Adverb matching uses the game adverb vocabulary above. Matching tries
   the longest input token span first (phrases in the list have at most
   2 words):
   - `S = 2`: the two-token phrase matches as a plain string prefix of a
     multi-word list entry (so both `z podziwem` and abbreviated last word
     `z podz` match `z podziwem` and consume 2 input tokens).
   - `S = 1`: token `.` means "no adverb" (dot suppressed); otherwise a
     token of length >= 3 matches the first alphabetical list entry that
     starts with it. Two-letter tokens (`sk`) never abbreviate.
   - A matched adverb is accepted ONLY if non-empty text remains after
     it (for the `do` form: `do <target> <text>` with non-empty text).
     Otherwise parsing falls back to treating the ENTIRE input as plain
     text with no adverb and no recipient. Examples:
     - `ppowiedz wesolo` -> `Mowisz: Wesolo.` (adverb alone -> plain text)
     - `ppowiedz .` -> `Mowisz: .`
     - `ppowiedz . czesc` -> `Mowisz: Czesc.`
2. After a valid adverb (or `.`), an immediately following `do <cel>
   <tekst>` is parsed as recipient. Without a matched adverb, `do` is
   treated as a recipient ONLY when it is the very first input token.
   Examples:
   - `ppowiedz wesolo witaj` -> `Mowisz wesolo: Witaj.`
   - `ppowiedz przez lzy witaj` -> `Mowisz przez lzy: Witaj.`
   - `ppowiedz przez witaj` -> `Mowisz przez lzy: Witaj.` (`przez`
     abbreviates list entry `przez lzy`; 1 input token consumed)
   - `ppowiedz skr witaj` -> `Mowisz skromnie: Witaj.`
   - `ppowiedz prz witaj` -> `Mowisz przeapetycznie: Witaj.`
   - `ppowiedz sk witaj` -> `Mowisz: Sk witaj.`
   - `ppowiedz czesc do siebie witaj` -> `Mowisz: Czesc do siebie witaj.`
     (`czesc` is not an adverb -> whole string plain speech, `do siebie`
     NOT used as recipient)
   - `ppowiedz wesolo do siebie wesolo` -> `Mowisz wesolo do siebie: Wesolo.`
   - Additional micro-probes confirmed 2026-12-24:
     `ppowiedz bez witaj` -> `Mowisz bez ceregieli: Witaj.`,
     `ppowiedz z podz witaj` -> `Mowisz z podziwem: Witaj.`.
     With plain string-prefix matching for S=1 and S=2 (longest S first)
     the model reproduces 47/47 observed `ppowiedz`/`"` outputs.
3. For `pkrzyknij` (`Krzyczysz`):
   - Same adverb matcher at start; non-matching first token means whole
     input is plain text without adverb (`pkrzyknij czesc witaj` ->
     `Krzyczysz: Czesc witaj.`).
   - `.` in adverb slot -> `pkrzyknij . witaj` -> `Krzyczysz: Witaj.`
   - Multi-word adverbs work (`pkrzyknij przez lzy witaj` ->
     `Krzyczysz przez lzy: Witaj.`).
   - Valid adverb with no following text prints `Krzyczysz <adverb>.`
     (`pkrzyknij wesolo` -> `Krzyczysz wesolo.`). `do` after an adverb in
     `pkrzyknij` is plain text: `pkrzyknij wesolo do siebie czesc` ->
     `Krzyczysz wesolo: Do siebie czesc.`.

Known plugin mismatch consequences (Mudlet `send.lua`, www `send.js`,
Dargoth `send.ts` - all share the same old `decideSend` parser):
- Plugin never validated candidate adverbs against the list. For an
  input like `ppowiedz czesc do kogo tekst` the plugin puts `czesc` as
  `adverb` and `do kogo` as recipient and encrypts `tekst`, whereas the
  game treats the whole string as plain text without recipient - so the
  raw encoded syllables can be spoken publicly as plain unencrypted text.
  Same leak path exists in `pkrzyknij` with an invalid first word.
- Plugin only checks `do` at token index 0 or 1 of `rest` (so multi-word
  adverbs before `do` encrypt `do ...` into text and lose the recipient)
  and misses valid single/multi-word adverbs or abbreviations without
  `do` (`ppowiedz wesolo witaj`, `przez lzy witaj`, `przez witaj`).
- Plugin puts `. czesc` inside the wire for `ppowiedz . czesc` without
  `do`, whereas the game suppresses the adverb and speaks `czesc`.
