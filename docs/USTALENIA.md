# Ustalenia projektowe ArkSylab (normatywne)

Stan na 2026-12-22. Niniejszy dokument zastepuje ustalenia z czatu;
wszystkie decyzje sa zamkniete, chyba ze oznaczono inaczej.

## 1. Zakres

- Komendy objete: `szepnij`, `powiedz`, `ppowiedz`, `krzyknij`, `pkrzyknij`
  (rowniez skroty apostrofowe: `'tekst` = powiedz, `"tekst` = ppowiedz).
- Telepatia: poza zakresem (domena ArkSzeptu).
- Zero kolizji z ArkSzeptem: markery `123ABC`/`123ABD` zawieraja cyfry,
  alfabet sylabowy ich nie zawiera; zbiory rozpoznawcze sa rozlaczne.

## 2. Komendy pluginu

```
/arksylab haslo <haslo>        ustawia haslo w pamieci sesji
/arksylab haslo reset          czysci haslo (powrot do trybu otwartego)
/arksylab kolory               lista aktualnych kolorow
/arksylab kolory otwarte <kolor>
/arksylab kolory haslowe <kolor>
/arksylab status               stan: haslo tak/nie, kolory, statystyka
/arksylab pomoc | help         pelna pomoc (oba aliasy, identyczna tresc)
```

- Haslo trzymane wylacznie w pamieci sesji (decyzja: bez zapisu trwalego).
- Kolory: dwa (otwarte, haslowe); nazwy z palety klienta, adapter mapuje;
  brak konfiguracji per-kanal (zero grafiki, prosty model).
- Nieznana nazwa koloru = komunikat bledu + lista poprawnych nazw.
- Nieznana komenda `/arksylab ...` = wypisanie skroconej pomocy.

## 3. Wysylka

```
as <komenda mowienia> <tresc>     kodowanie otwarte
ash <komenda mowienia> <tresc>    kodowanie haslowe
```

- Plugin waliduje pierwszy token po prefiksie; musi byc jedna z komend
  mowienia (rowniez `'` i `"`). Nieznany token = odmowa z komunikatem,
  nic nie jest wysylane do gry.
- Forma apostrofowa zachowuje sie 1:1: `as 'co tam` wysyla `'bubabaka ...`.
- ppowiedz: opcjonalny przyslowek przechodzi nietkniety:
  `ash "wesolo do elfa czesc` -> `"wesolo bubabaka ...`.
- Granica odbiorca/tresc przy komendach z odbiorca (`szepnij X ...`,
  `powiedz do X ...`): dopasowanie do istot znanych z lokacji (GMCP/obiekty
  pokoju), najdluzszy pasujacy przedrostek; brak dopasowania = odmowa
  z komunikatem. Bez zgadywania.
- Limit dlugosci: ok. 1175 znakow jawnych w trybie haslowym, ok. 1200
  w otwartym, na jedna linie gry. Powyzej = odmowa z komunikatem.
  Wariant wielolinijkowy: brak (decyzja na v1).

## 4. Odbior i wyswietlanie (inwarianty)

- Regula podmiany: przedrostek gry zostaje bajt w bajcie (rowniez wariant
  ze spacja przed dwukropkiem), ladunek zastepuje znacznik + tresc:
  - tryb otwarty: `X mowi: w ArkSylab: <tresc>`
  - tryb haslowy: `X mowi: w ArkSylab (haslo): <tresc>`
- Kolory: przedrostek w kolorze domyslnym, znacznik i tresc w kolorze
  trybu (`/arksylab kolory`).
- Echo wlasne identycznie, np. `Szepczesz do X: w ArkSylab (haslo): <tresc>`.
- **Inwariant jednej linii:** zero gagow, zero doklejanych linii, zero
  tooltipow. Plugin nigdy nie zmienia liczby linii gry.
- Nieudana proba dekodowania (cudze haslo, brak hasla, uszkodzony ciag):
  linia przechodzi nietknieta ("jak nie umie, to nie"). Opcjonalny subtelny
  marker `[ArkSylab?]` pod przełacznikiem - domyslnie wylaczony (punkt
  otwarty, pkt 8).

## 5. Model kryptograficzny

- Tryb haslowy: ChaCha20-Poly1305; klucz = scrypt(haslo, sol stala
  udokumentowana, parametry do potwierdzenia przy implementacji);
  losowy nonce 12 B na wiadomosc.
- Tryb otwarty: jawne bajty + suma kontrolna (CRC8) w ramce.
- Slownik 64 sylab CV (2 litery, czysty ASCII) jest STALY i PUBLICZNY;
  haslo NIE permutuje tabeli. Haslo karmi wylacznie szyfr.
- Bit trybu w pierwszym bajcie ramki (0 = otwarty, 1 = haslowy); odbiorca
  odczytuje tryb zamiast zgadywac. Tag AEAD / CRC sa twarda walidacja.
- Brak PFS; wyciek hasla = cala historia. W dokumentacji uzytkowej
  wyjasnione bez owijania.
- Tryb otwarty = jawny tekst w przebraniu; ostrzezenie wielkimi literami
  w pomocy pluginu i README.

## 6. Detekcja i dekodowanie

- Wzorzec linii: subjekt (1-60 znakow, wielowyrazowy dozwolony) + czasownik
  (`mowi|szepcze|krzyczy`) + segment srodkowy 0-4 slowa (do ciebie /
  komplement lokacyjny / przyslowek) + dwukropek (opcjonalna spacja przed)
  + ladunek. Dopasowanie bez uwzglednienia wielkosci liter.
- Kandydat: >= 80% tokenow ladunku to 2-literowe sylaby ze slownika.
- Nieznana granica odbiorca/tresc (odbior wielowyrazowy, komplementy
  lokacyjne): skan punktow podzialu K = 1..8 od konca ladunku; pierwsza
  proba, ktora przejdzie walidacje (CRC/tag), wygrywa.
- Normalizacja przed parsowaniem: male litery + odiciecie koncowej
  interpunkcji (autokorekta gracza moze kapitalizowac pierwsza litere
  i doklejac kropke; normalizacja jest idempotentna dla obu stanow opcji).
- Kolejnosc prob: normalizacja -> parsowanie sylab -> walidacja.

## 7. Pojemnosc i koszty (twarde liczby z kodu istniejacego transportu)

- Limit wejscia gry: 4096 B/komenda; sufit protokolowy 3800 znakow.
- Na linie: przedrostek (~18 znakow) + naglowek ramki (do uzgodnienia
  z formatem) + 3736 znakow ladunku.
- Kodowanie sylabowe: 4 sylaby = 3 bajty, spacja co grupe; ~3,0 znaku
  na bajt (czyste CV); ~1245 B binarnych na linie; po narzucie ramki
  ~1200 B jawnych (otwarty) / ~1175 B (haslowy).
- Dla porownania: base32 (transport ArkSzeptu) 1,6 znaku/bajt, ~2335 B
  binarnych na linie. Sylabowy format kosztuje ~50% pojemnosci - cena
  wejscia na kanaly publiczne, na ktorych base32 nie wchodzi w gre.

## 8. Punkty otwarte (do decyzji przed/poza etapem 1)

1. Znacznik trybu haslowego: `w ArkSylab (haslo):` (rekomendacja) czy samo
   `w ArkSylab:` z rozroznieniem wylacznie kolorem?
2. Po nieudanej probie: czysta linia (rekomendacja) czy marker `[ArkSylab?]`
   domyslnie wylaczony?
3. Trwalosc hasla: potwierdzic pamiec sesji jako jedyny wariant.
4. Losowy przyslowek w ppowiedz (slot `[jak]`) jako kosmetyka: etap 2.
