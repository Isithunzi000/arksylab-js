# Game help excerpts relevant to ArkSylab

Fragments of the game's public help the design is based on. Stored
without diacritics, per the game's convention.

## powiedz

```
KOMENDA
    powiedz - komunikowanie sie z innymi w tej samej lokacji

SKLADNIA
    powiedz <tekst>
    '<tekst>

    powiedz do <kogo> <tekst>
    'do <kogo> <tekst>
```

## ppowiedz

```
KOMENDA
    ppowiedz - rozbudowane komunikowanie sie z innymi w tej samej
    lokacji

SKLADNIA
    ppowiedz [jak] <tekst>
    "[jak] <tekst>

    ppowiedz [jak] do <kogo> <tekst>
    "[jak] do <kogo> <tekst>
```

`[jak]` - an optional adverb describing the manner of speaking. The
game help writes the shortcut glued to the next token (`'<tekst>`,
`"[jak] <tekst>`), but the server also accepts a single space after the
quote mark (verified live on Arkadia: `' <wire>` and `" <wire>` both
pass and decode 100%). Without an adverb the `"` shortcut renders to
other players as `mowi` (same verb as `powiedz`); with an adverb it
renders as `mowi <przyslowek>` (live-measured on 1.1.1).

## krzyknij / pkrzyknij

```
SKLADNIA
    krzyknij <tekst>
    pkrzyknij <jak> <tekst>
```

The shout is heard in the location and the neighboring ones; `pkrzyknij`
adds an optional adverb.

## szepnij

```
KOMENDA
    szepnij - wyszeptanie komus czegos

SKLADNIA
    szepnij <komu> <co>

UWAGA
    Jest to jedyna komenda, ktorej mozna uzyc do przekazania innym
    graczom dowolnej wiadomosci (rowniez takiej, ktora nie miesci
    sie w granicach odgrywania postaci).
```

Live-verified on Arkadia (2026-12-22): `<komu>` must be in the
**dative** case (`szepnij czlowiekowi ...` from game help; role-noun
example `szepnij karczmarzowi ...`). A nominative or wrongly guessed
non-dative target was refused by the game with `Szepnij komu co?`,
whereas the dative noun form `karczmarzowi` worked (16/16 whisper
decodes on engine 1.1.1). Own echo is `Szepczesz do <cel>: <tresc>`
with `<cel>` in the genitive phrase; for an NPC without a spoken
name it can be a multi-word appearance description such as
`Szepczesz do brodatego bystrookiego mezczyzny:` (`mid` 36 chars).
Do not automate Polish dative endings naively.

## opcje - autokorekta

```
autokorekta <wlacz/wylacz/+/->
        - po wlaczeniu opcji kazdy tekst powiedziany, wykrzyczany
          lub wyszeptany przez postac zostanie poprawiony -
          pierwsza litera zostanie zamieniona na wielka, a na koncu
          zostanie dodana kropka (o ile ostatnim znakiem nie byla
          kropka, znak zapytania, wykrzyknik, przecinek lub srednik).
```

Meaning for the plugin: a server-side transformation that depends on
the SENDER's option; the receiver must accept both variants through
normalization (DECISIONS sec. 6). A syllabic payload never ends with
`. ? ! , ;`, so with the option enabled it gets a dot appended and its
first syllable capitalized - both states are reversible via `lowercase
+ stripping trailing punctuation`.
