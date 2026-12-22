# Plan etapow ArkSylab

Stan na 2026-12-22. Kazdy etap = wlasne zlecenie; brak zgody = brak prac.

## Etap 0 - szkielet (repo, spec, wektory)

- Katalogi wg ARCHITEKTURA pkt 1.
- Finalizacja szesciu tabel sylab (filtracja kazdej osobno:
  wulgaryzmy po sklejeniu, kolizje z czestymi slowami), zamrozenie
  w SPEC-RAMKA.
- Weryfikacja na zywo wartosci `Char.Info.race` (mapowanie rasa ->
  dialekt dla trybu `auto`; nie wystepuja w logach sesji).
- Wektory zlote: pary (dialekt, tresc, haslo, oczekiwany ciag)
  generowane skryptem z referencyjnej implementacji; reczna kontrola
  czytelnosci.
- CI: guard zmian per katalog + macierz wektorow.

## Etap 1 - rdzen JS + adapter Dargoth

- Rdzen czysty JS (zero zaleznosci, ESM): slowniki 6 dialektow, ramka,
  scrypt, ChaCha20-Poly1305, opancerzenie sylabowe, parser komend
  mowienia (rowniez formy apostrofowe), detekcja linii (wzorzec z
  LOGI-FORMATY), skan podzialu K=1..8 po tabelach, normalizacja,
  podmiana wyswietlania (format: USTALENIA pkt 4).
- Komendy /arksylab (haslo, dialekt z trybem auto z rasy GMCP,
  kolory, status, pomoc|help).
- Dopasowanie odbiorcow wysylki do istot z lokacji (GMCP), odmowy.
- Testy wg listy fixtur LOGI-FORMATY pkt 5; dowod negatywny lokalnie.
- Build zip (guard wersji wg konwencji), release v1.0.0 z assetem.
- Publikacja do katalogu: wylacznie na polecenie.

## Etap 2 - klient WWW

- Rozstrzygniecie: wspolny bundle ES Module czy rozszerzenie
  (ARCHITEKTURA pkt 2 WWW). Potem implementacja wg ustalonego wzorca,
  build + dystrybucja AMO/Pages.

## Etap 3 - Mudlet

- Port rdzenia do Lua (te same wektory), pakiet mpackage, testy.
- Wpis w arkadia-mpackage/sources.json + publikacja: na polecenie.

## Etap 4 - zamkniecie

- README uzytkowe (wielkimi literami: tryb otwarty = jawny tekst),
  pomoc pluginu, sprzatanie dokumentow.

## Punkty otwarte (przeniesione z USTALENIA pkt 8)

1. Znacznik trybu haslowego: `w ArkSylab (haslo):` (rekomendacja)
   czy rozroznienie wylacznie kolorem?
2. Marker `[ArkSylab?]` po nieudanej probie: domyslnie wylaczony
   (rekomendacja) - potwierdzic.
3. Trwalosc hasla: pamiec sesji (rekomendacja) - potwierdzic.
4. Losowy przyslowek w ppowiedz (slot [jak]): kosmetyka na etap 2.

## Ryzyka zapisane

- Tryb otwarty = jawny tekst; dokumentacja musi to krzyczec.
- Brak PFS; wyciek hasla = cala historia.
- Kanaly publiczne sa IC: dlugie wiadomosci = spam; limit dlugosci
  i notka w README.
- Administrator gry widzi FAKT rozmowy w dialekcie niezależnie od
  formatu; kamuflaz ogranicza sie do wygladu na pierwszy rzut oka.
