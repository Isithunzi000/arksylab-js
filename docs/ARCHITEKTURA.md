# Architektura repo i mechanizmy dystrybucji

Stan na 2026-12-22. Wszystkie mechanizmy zweryfikowane na zywo w istniejacych
repozytoriach wlasciciela.

## 1. Struktura (jedno repo, trzy klientow)

```
arkadia-arksylab/
  docs/        dokumenty projektowe (zrodlo prawdy o ustaleniach)
  vectors/     zlote wektory testowe (JSON) wspoldzielone JS + Lua
  dargoth/     plugin Dargoth: plugin.json, src/, build -> zip
  www/         rozszerzenie WWW: build -> zip chrome + xpi firefox
  mudlet/      pakiet Mudlet: config.lua, lua/ -> arksylab.mpackage
  tests/       macierz CI z guardem zmian per katalog
```

Dlaczego jedno repo: rdzen (slownik sylab, ramka, scrypt, ChaCha20)
musi istniec w dwoch jezykach - JS (Dargoth/WWW) i Lua (Mudlet, brak
runtime JS). Wspolny docs/ + vectors/ zamraza kompatybilnosc
miedzyklientowa testami.

## 2. Lancuchy autoaktualizacji (zweryfikowane)

### Dargoth

1. Release `vX.Y.Z` w tym repo z assetem `arksylab_X_Y_Z.zip`
   (konwencja nazw: `arkbieg_1_0_23.zip`).
2. arkadia-package-publish: workflow reczny pobiera zip z assetow
   release'u, guard wersji (nazwa zip == PLUGIN_VERSION ==
   plugin.json.metadata.version), publikacja do katalogu tokenem OIDC
   (zero sekretow w repo), obowiazkowy audyt verify po publikacji.
3. Klient Dargoth: plugin zainstalowany z katalogu sledzi najnowsze
   wydanie i wczytuje nowa wersje sam przy kolejnym uruchomieniu.
4. Dodanie pluginu = nowy wiersz w tabeli zrodel arkadia-package-publish.

### WWW (przegladarkowy)

1. Wzorzec z www-arkadia_cal: scripts/build.js + make_release_zip.py
   produkuja `arkadia_arksylab_X_Y_Z.zip` + `.xpi` w releases/.
2. Dystrybucja: AMO (Firefox, podpisane xpi) + GitHub Pages (Chrome zip);
   bez tagow/release'ow GitHub (decyzja obowiazujaca dla linii WWW).
3. **Punkt do rozstrzygniecia na starcie etapu 2:** system pluginow
   ES Module obejmuje zarowno Dargoth jak i klient WWW - jesli klient
   WWW przyjmie ten sam bundle z katalogu/adresu, katalog www/ moze
   byc zbedny, a build dargoth/ pokrywa oba klienty. Decyzja przed
   pisaniem kodu www/.

### Mudlet

1. mudlet/ buduje `arksylab.mpackage` jako asset release'u tego repo.
2. arkadia-mpackage (aggregator): wpis w sources.json
   (mpackage: arksylab, source_repo: Isithunzi000/arkadia-arksylab,
   asset: arksylab.mpackage). Sync waliduje wpisy per nazwa asseta;
   wspoldzielenie repo zrodlowego przez wiele wpisow jest dopuszczalne.
3. Reczny workflow sync-publish: pobiera pakiet z najnowszego release'u,
   doklada pole created (wymog serwisu), skada deterministyczny wariant,
   publikuje na packages.mudlet.org metoda trusted publishing (OIDC;
   serwis otwiera PR przechodzacy walidacje i auto-merge).
4. Klient Mudlet aktualizuje pakiet przez menedzer pakietow.
5. Ponowne uruchomienie bez nowych wersji = brak zmian (idempotentnosc),
   przerwany run wznawia sie od ostatniego ukonczonego kroku (state.json).

## 3. Wersjonowanie

Jedna wersja na wszystkie trzy artefakty: tag `vX.Y.Z` = zip Dargoth +
zip/xpi WWW + mpackage w jednym release'u. Jedno zrodlo prawdy o wersji,
etapy atomowe. Wersje per klient tylko przy rozjazdzie rytmow wydan.

## 4. CI

Guard zmian per katalog (wzorzec z arkadia-dargoth-testy): zmiana
w dargoth/ odpala testy dargoth, zmiana w mudlet/ - testy mudlet,
zmiana w vectors/ lub docs/SPEC-RAMKA.md - pelna macierz rdzenia
w obu jezykach. Testy negatywne pisane przeciw STAREMU kodowi,
dowod negatywny lokalnie (nigdy przez CI); CI tylko potwierdza.

## 5. Bramki publikacji (wiazace)

- Katalog Dargoth (arkadia-package-publish), AMO/Pages, packages.mudlet.org:
  wylacznie na jawne polecenie wlasciciela.
- Do momentu publikacji: instalacja reczna (zip z URL / mpackage
  z pliku) - plugin dziala, autoaktualizacja nie.
