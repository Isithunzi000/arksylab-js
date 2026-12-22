# Architektura - ArkSylab

Stan: 2026-12-22. Przepisane pod wzorzec library-vendor (wczesniej:
monorepo z katalogami per klient). Dokument opisuje przeplywy; decyzje
projektowe w USTALENIA, format ramki w SPEC-RAMKA.

## Repozytoria

1. `arksylab-js` (to repo) - zrodlo prawdy o protokole: dokumenty
   normatywne, tabele sylab (`vectors/`), rdzen biblioteczny
   (`packages/arksylab-js` - od etapu 1), testy, CI. Wydania rdzenia
   jako tagi semver (`vX.Y.Z`).
2. `arkadia-dargoth-arksylab` - plugin klienta Dargoth: cienki adapter +
   vendoring pinowanego rdzenia + testy straznicze.
3. `www-arkadia_arksylab` - plugin klienta WWW: analogicznie.
4. `arkadia-mudlet-arksylab` - port Lua (Mudlet 5.0.1, Lua 5.1.5);
   implementuje protokol od nowa 1:1 przeciw zamrozonym wektorom
   binarnym, pinowanym haszami.

## Wzorzec vendor (na sprawdzonym wzorcu arkszept-js)

- Rdzen rozwijany WYLACZNIE w `arksylab-js`. Kazde wydanie rdzenia to tag.
- Repo klienta trzyma `LIBRARY-PIN.json` (tag, commit, sha256 kazdego
  vendoringowanego pliku) oraz `scripts/vendor_library.py`: pobiera
  tarball taga (codeload), weryfikuje sha256 kazdego pliku PRZED zapisem
  (fail-closed - przy braku zgodnosci nic nie nadpisuje), kopiuje pliki
  rdzenia do repo. Idempotentne: ten sam pin + ten sam tag = te same bajty.
- Testy straznicze w repo klienta pilnuja zgodnosci vendoringu z pinem
  (na wzorzec `library_vendor.test.mjs` i `shared_core_files.test.mjs`
  z portu ArkSzeptu). Klient nigdy nie edytuje vendoringowanego rdzenia
  lokalnie - zmiana idzie przez tag w bibliotece.
- Przeplyw aktualizacji: tag w `arksylab-js` -> podbicie pina w repo
  klienta -> re-vendor -> zielone testy -> wydanie klienta.

## Dlaczego tak

- Klienci Dargoth i WWW dziela rdzen JS 1:1 - jedna implementacja
  kryptografii i kodowania, dwa cienkie adaptery (GMCP, storage, UI).
- Mudlet (Lua) nie konsumuje JS - osobna implementacja protokolu w Lua,
  rozwijana wylacznie przeciw wektorom testowym z biblioteki; wektory
  trzymane w repo Mudlet z pinow haszami, wiec rozjazd miedzy JS a Lua
  wykrywa CI, nie gracz w polu.
- Maszyneria wydawnicza per klient jest identyczna ze sprawdzonym
  wzorcem ArkSzeptu (pin, vendor, guard testy, release chain) - zero
  nowego wynalazku.

## Lancuchy publikacji (zweryfikowane wczesniej)

- Dargoth: `arkadia-package-publish` (OIDC), zip z assetow GitHub
  Release; wersja zip == PLUGIN_VERSION == plugin.json.
- WWW: xpi/zip przez AMO/Pages (wzorzec `www-arkadia_cal`).
- Mudlet: wpis `sources.json` -> packages.mudlet.org trusted publishing.
- Publikacja na kazdym kanale wylacznie na jawne polecenie wlasciciela;
  wersja robocza konczy sie na GitHub Release. Jedna wersja `vX.Y.Z`
  na wszystkie artefakty; tag i release tworzone w repo klienta.

## Zasady wspolne dla wszystkich repo

- Zero danych wrazliwych i wulgaryzmow (reguly stale, patrz README).
- Zawartosc utrzymywana w standardzie bezpiecznym do upublicznienia.
- Red->green: dowod RED lokalnie, nigdy przez CI; CI tylko potwierdza.
- Wiadomosci commitow ASCII, krotkie, bez slangu.
