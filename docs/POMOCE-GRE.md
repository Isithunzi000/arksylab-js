# Pomoce komend gry istotne dla ArkSylab

Fragmenty pomocy gry (publiczne), na ktorych opiera sie projekt.
Zapisane bez znakow diakrytycznych, zgodnie z konwencja gry.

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
    ppowiedz - rozbudowane komunikowanie sie z innymi w tej samej lokacji

SKLADNIA
    ppowiedz [jak] <tekst>
    "[jak] <tekst>

    ppowiedz [jak] do <kogo> <tekst>
    "[jak] do <kogo> <tekst>
```

`[jak]` - opcjonalny przyslowek okreslajacy sposob mowienia.
Komenda skracana cudzyslowem bez spacji.

## krzyknij / pkrzyknij

```
SKLADNIA
    krzyknij <tekst>
    pkrzyknij <jak> <tekst>
```

Krzyk slyszany w lokacji i lokacjach sasiednich; `pkrzyknij` daje
opcjonalny przyslowek.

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

Znaczenie dla pluginu: transformacja po stronie serwera, zalezna od
opcji NADAWCY; odbiorca musi akceptowac oba warianty przez normalizacje
(USTALENIA pkt 6). Sylabowy ladunek nigdy nie konczy sie na
`. ? ! , ;`, wiec przy wlaczonej opcji dostaje doklejana kropke,
a pierwsza sylaba zostaje skapitalizowana - oba stany sa odwracalne
przez `male litery + odiciecie koncowej interpunkcji`.
