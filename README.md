# ArkSylab

Biblioteka i pluginy tekstowe (zero grafiki, zero okienek) dla trzech
klientow Arkadii: Dargoth, WWW (przegladarkowy) i Mudlet.

Idea: tresc komend mowienia (`szepnij`, `powiedz`, `ppowiedz`, `krzyknij`,
`pkrzyknij`) jest zamieniana na sylabowy ciag wygladajacy jak obcy jezyk
(klimat fantasy), a plugin po stronie odbiorcy odkodowuje go z powrotem na
tekst jawny. Szesc dialektow rasowych (`ludzki`, `elfi`, `gnomi`,
`krasnoludzki`, `polelfi`, `ogrzy`) - domyslnie dialekt dobierany automatycznie
z rasy postaci (GMCP `Char.Info`). Dwa tryby:

- **otwarty** (`as <komenda> ...`) - staly publiczny slownik sylab; tresc
  jest JAWNA, format to przebranie, nie szyfr;
- **haslowy** (`ash <komenda> ...`) - ChaCha20-Poly1305 z klucza wyprowadzonego
  ze wspolnego hasla; sylaby to opancerzenie szyfrogramu.

Telepatia pozostaje wylacznie w domenie ArkSzeptu - ArkSylab jej nie dotyka.

## Status

Fala 0 zakonczona (2026-12-22): repozytorium przelaczone na wzorzec
library-vendor (to repo = zrodlo prawdy o protokole, osobne repo per klient).
Nastepny krok: etap 1 - pakiet rdzeniowy i testy w tym repo.
Wszystkie decyzje projektowe: [docs/USTALENIA.md](docs/USTALENIA.md).
Plan prac: [docs/PLAN-ETAPOW.md](docs/PLAN-ETAPOW.md).

## Repozytoria

- `Isithunzi000/arksylab-js` (to repo) - rdzen protokolu, dokumenty
  normatywne, tabele sylab, testy;
- `Isithunzi000/arkadia-dargoth-arksylab` - plugin klienta Dargoth;
- `Isithunzi000/www-arkadia_arksylab` - plugin klienta WWW;
- `Isithunzi000/arkadia-mudlet-arksylab` - port Lua dla Mudlet 5.0.1.

Szczegoly przeplywow: [docs/ARCHITEKTURA.md](docs/ARCHITEKTURA.md).

## Dokumenty

- [docs/USTALENIA.md](docs/USTALENIA.md) - decyzje projektowe (normatywne)
- [docs/SPEC-RAMKA.md](docs/SPEC-RAMKA.md) - format ramki i kodowanie sylabowe
- [docs/TABELE-SYLAB.md](docs/TABELE-SYLAB.md) - zasady skladu tabel sylab
  i uzasadnienie lore per dialekt
- [docs/LOGI-FORMATY.md](docs/LOGI-FORMATY.md) - ksztalty linii mowienia
  w grze (zebrane z logow sesji, zanonimizowane)
- [docs/POMOCE-GRE.md](docs/POMOCE-GRE.md) - pomoce komend gry istotne
  dla pluginu
- [docs/ARCHITEKTURA.md](docs/ARCHITEKTURA.md) - repozytoria, wzorzec
  vendor, lancuchy publikacji
- [docs/PLAN-ETAPOW.md](docs/PLAN-ETAPOW.md) - etapy prac i punkty otwarte

## Zasady repozytorium

- Zero danych wrazliwych: imiona i nicki graczy z logow nigdy nie trafiaja
  do repo (przyklady w dokumentach sa generyczne lub syntetyczne).
- Zero wulgaryzmow w tresci i komunikatach.
- Zawartosc utrzymywana w standardzie „bezpiecznym do upublicznienia";
  widocznosc repo decyduje wlasciciel.
- Publikacja na zewnetrznych serwisach (katalog Dargoth, AMO, serwis
  pakietow Mudlet) wylacznie na jawne polecenie wlasciciela.
