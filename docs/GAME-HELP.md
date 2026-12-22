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
command is shortened with a quote mark without a space.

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
