# Ksztalty linii mowienia w grze (zebrane z logow sesji)

Zrodlo: dwa archiwa logow sesji klienta (727 plikow HTML, ok. 1,26 GB
surowego tekstu). Znaleziono 2548 linii cudzego mowienia i 56757 wlasnych
ech. Dane zebrane 2026-12-21/22.

**Dane wrazliwe:** imiona i nicki graczy z logow sa danymi wrazliwymi
(decyzja wlasciciela) i NIGDY nie trafiaja do repo. Ponizsze przyklady
zostaly zanonimizowane lub sa generyczne; surowe logi nie wchodza
do repozytorium.

## 1. Linie cudzego mowienia (incoming)

| Ksztalt | Liczniki | Przyklad (zanonimizowany) |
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

## 2. Wlasne echo

| Ksztalt | Liczniki |
|---|---|
| `Mowisz: <tresc>` | 54337 |
| `Szepczesz do <cel>: <tresc>` | 1300 |
| `Krzyczysz: <tresc>` | 628 |
| `Mowisz <przyslowek>: <tresc>` | 104 |
| `Mowisz do siebie: <tresc>` | 13 |

## 3. Szczegoly weryfikacyjne wazne dla dekodera

1. **Spacja przed dwukropkiem wystepuje naprzemiennie** z wariantem
   bez spacji (`mowi:` obok `mowi :`). Matcher musi akceptowac oba;
   wyswietlanie zachowuje oryginal.
2. **Brak znakow diakrytycznych** w komunikatach gry: zawsze `mowi`,
   nigdy `mówi`. Wzorzec dopasowuje na czysty ASCII.
3. **`ciebie` zawsze malymi literami** (789/789).
4. Gra **kapitalizuje** pierwsza litere naturalnej tresci (`Nie tu!`)
   i **nie dokleja kropki** do ladunku szeptu (potwierdzone zywymi
   ramkami zaszyfrowanymi istniejacym protokolem konczacymi sie znakiem
   alfabetu base32, nie `.`). U innych nadawcow autokorekta dokleja kropke
   - oba stany wspolistnieja; normalizacja po stronie odbiorcy jest
   idempotentna (USTALENIA pkt 6).
5. **Komplement lokacyjny po `krzyczy` jest regula, nie wyjatkiem**
   (`na barce`, `z oddali`, `na tratwie` - 1261 przypadkow, 1-2 slowa).
   Prawdziwe przyslowki ppowiedz rzadkie, ale istnieja: `glosno`,
   `wsciekle`, `rozpaczliwie`, `cicho`, `ochryple`,
   `z nilfgaardzkim akcentem`, `drzacym glosem`.
6. **Subjekt bywa wielowyrazowy**: `Ktos wewnatrz parterowego domu`,
   `Siedzacy na kozle woznica`, `Glos polelfki`.
7. **Odbiorca w `do X` bywa wielowyrazowy**: `do jednej z kelnerek`,
   `do nowoprzybylych gosci` - stad skan podzialu K = 1..8 (nie 6).
8. Tresc naturalnej mowy bywa w cudzyslowie z koncowka `".` i zawierac
   apostrofe (`m'indiquer`) - kandydat ArkSylab tych znakow nie zawiera,
   wiec sa bezpiecznym odrzutem.

## 4. Propozycja wzorca detekcyjnego (punkt wyjscia)

```
^(?<kto>.{1,60}?) (?<verb>mowi|szepcze|krzyczy)(?<mid>[^:]{0,40})?: ?(?<ladunek>.*)$
```

(dopasowanie bez uwzglednienia wielkosci liter; `mid` to 0-4 slowa:
`do <cel>` / komplement / przyslowek)

## 5. Fixtury zlote dla testow (lista obowiazkowa)

- kazdy ksztalt z tabeli 1 x tryb otwarty/haslowy x wariant autokorekty
  (tak/nie): podmiana w formacie `w ArkSylab[ (haslo)]:`;
- negatywy: ramki istniejacego protokolu (marker `123ABC`/`123ABD`),
  naturalna mowa NPC (`Nie tu!`), cudzyslowy, tekst z apostrofami;
- echo wlasne wszystkich ksztaltow z tabeli 2;
- wielowyrazowe subjekty i odbiorcy (pkt 6-7);
- wariant ze spacja przed dwukropkiem (pkt 1);
- odmowy wysylki: nieznany token po `as/ash`, przekroczony limit,
  nierozpoznany odbiorca.
