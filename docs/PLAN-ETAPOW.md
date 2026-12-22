# Plan etapow - ArkSylab

Stan: 2026-12-22. Doprecyzowany pod podzial na repozytoria
(wzorzec library-vendor, patrz ARCHITEKTURA). Decyzje: USTALENIA.

## Etap 0 - analiza (zamkniety)

Formaty linii mowienia zebrane z logow sesji (LOGI-FORMATY), pomoce
komend (POMOCE-GRE), specyfikacja ramki (SPEC-RAMKA), decyzje projektowe
(USTALENIA), tabele sylab szesciu dialektow (TABELE-SYLAB,
`vectors/dialekty.json`).

## Etap 1 - arksylab-js: rdzen (repo: arksylab-js)

- Szkielet pakietu `packages/arksylab-js` (ES module, node --test +
  python unittest przy narzedziach, CI).
- Moduly: ramka (naglowek, tryby, dialekty), kodowanie sylabowe
  (64 CV, 4 sylaby = 3 bajty, padding), ChaCha20-Poly1305 + scrypt
  (klucz ze wspolnego hasla), detekcja i normalizacja linii.
- Wektory testowe krzyzowe: binarne zlote wektory JS, z ktorych
  korzystaja tez porty (pinowane haszami).
- Weryfikacja na zywo wartosci GMCP `Char.Info.race` (fallback ludzki).
- Red->green lokalnie; tag v1.0.0 po zamknieciu etapu 4 (nie wczesniej).

## Etap 2 - arkadia-dargoth-arksylab

- Maszyneria vendor: LIBRARY-PIN.json + scripts/vendor_library.py +
  testy straznicze (wzorce z portu ArkSzeptu).
- Adapter Dargoth: triggery mowienia, GMCP, storage per postac,
  komendy /arksylab, okno kolorow (natywny picker + hex + podglad).
- Wydanie na GitHub Release (bez publikacji w katalogu - osobny rozkaz).

## Etap 3 - www-arkadia_arksylab

- Ten sam pinowany rdzen JS + adapter www; okno kolorow jak w Dargoth.
- Wydanie xpi/zip przez AMO/Pages na rozkaz.

## Etap 4 - arkadia-mudlet-arksylab

- Implementacja Lua 1:1 przeciw pinowanym wektorom (toolchain z portu
  ArkSzeptu: Mudlet 5.0.1, Lua 5.1.5, native-XML package.preload).
- Panel kolorow na sprawdzonym wzorcu Geyser z
  `arkadia-mudlet-pasek_czas` (sekcja PALETA KOLOROW) + komenda hex.
- Release przez packages.mudlet.org na rozkaz.

## Etap 5 - zamkniecie

Weryfikacja w grze na trzech klientach (w tym interop miedzy klientami),
tag v1.0.0 rdzenia, wydania 1.0.0 klientow.

## Punkty otwarte (do decyzji - USTALENIA pkt 8)

1. Znacznik `(haslo)` w tekscie vs sam kolor (rekomendacja: tekst).
2. Marker `[ArkSylab?]` po nieudanym dekodowaniu (rekomendacja: czysta
   linia).
3. Trwalosc hasla = pamiec sesji (do potwierdzenia).
4. Losowy przyslowek w ppowiedz - etap 2/3 jako kosmetyka.

## Ryzyka

- Rozjazd implementacji JS/Lua na granicy bajtow - tlumi go pinowanie
  wektorow i guard testy w kazdym repo klienta.
- Zmiennosc formatow linii w grze - tlumiona detekcja przez sume tabel
  i twarda walidacja CRC/tag; linia niepasujaca zostaje nietknieta.
