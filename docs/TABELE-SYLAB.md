# Tabele sylab — szkic roboczy

Szesc tabel po 64 sylaby, jedna na kazdy dialekt. Zasady wspolne:

- Kazda sylaba to dokladnie 1 spolgloska + 1 samogloska (CV), 2 litery, czyste ASCII.
- 6 samoglosek wspolnych: a e i o u y.
- 11 spolglosek x 6 samoglosek = 66, minus 2 wyrzucenia = 64 sylaby (6 bitow, indeks 0-63).
- Litera "c" wykluczona we wszystkich tabelach z definicji.
- Kolejnosc sylab w tablicy = kolejnosc indeksow (alfabetyczna) i jest zamrozona — wszystkie klienty musza miec identyczny alfabet. Zmiana tabeli po publikacji = zmiana wersji ramki.
- Kontrola tresci: skan wszystkich produktow 2- i 3-sylabowych kazdej tabeli pod katem niepozadanych slow — wynik czysty w kazdej tabeli. Struktura CV uniemozliwia zbudowanie slow ze skupionymi spolgloskami.
- Tabela niesie ID dialektu w naglowku ramki (bity 1-3), odbiorca nie zgaduje tabeli.

## Uzasadnienie doboru per dialekt

| Dialekt | ID | Spolgloski | Wyrzucenia | Charakter |
|---|---|---|---|---|
| ludzki | 0 | b d g k l m n r s t p | pa, su | Neutralny, pelny zestaw; domyslny. |
| elfi | 1 | l r m n s f v w h j z | jy, zy | Plynny, miekkie wargowe f/v/w, zero twardych k/g/d/t/b; Aen Seidhe. |
| gnomi | 2 | k d g n m z t s p l r | pa, su | Wlasny dialekt khazalid; twardszy niz ludzki, pokrewny krasnoludzkiemu. |
| krasnoludzki | 3 | k g d t b r z h m n p | pa, hy | Gardlowy, tylne podniebienie k/g/h, zero miekkich l/s/w. |
| polelfi | 4 | l r m n s k w b d g t | su, wy | Swiadomy miks: rdzen elfi + ludzkie twardziele + elfie "w". |
| ogrzy | 5 | g k r d m h z b n t p | du, pa | Najciezszy; brak l/s/w, duzo g/k/r. |

ID 6 i 7 zarezerwowane na przyszlosc.

## Plik

`vectors/dialekty.json` — klucze nazw dialektow, kazdy z lista 64 sylab
w kolejnosci indeksow 0-63. To zrodlo prawdy dla implementacji we
wszystkich klientach.

Status: szkic roboczy do zatwierdzenia, potem zamrozenie w SPEC-RAMKA.
