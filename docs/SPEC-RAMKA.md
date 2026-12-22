# Specyfikacja ramki i kodowania sylabowego ArkSylab (wersja robocza 0.1)

Stan na 2026-12-22. Dokument normatywny dla implementacji; kazda zmiana
wymaga wersji dokumentu i aktualizacji wektorow testowych.

## 1. Alfabet sylabowy

- 64 sylaby CV, dokladnie 2 litery kazda, czysty ASCII (gra nie uzywa
  znakow diakrytycznych).
- Wielkosc liter NIEZNACZACA na drucie i przy dekodowaniu.
- Tabela stala i publiczna (zapisana w repo). Haslo NIE permutuje tabeli.
- Finalna tabela do zamrozenia po filtracji: brak przypadkowych wulgaryzmow
  po sklejeniu sylab w slowa, brak kolizji z bardzo czestymi realnymi
  slowami. Reguly doboru: wymowne spolgloski i samogloski, brak znakow
  specjalnych.
- Indeks 63 = sylaba dopełnienia (wypelnia koncowke strumienia do pelnej
  grupy; dekoder odrzuca ja po walidacji).

## 2. Ramka binarna

```
bajt 0      : wersja (4 bity, obecnie 0x1) + flagi; bit 0 = tryb
              (0 = otwarty, 1 = haslowy)
bajty 1-2   : dlugosc ciala (big-endian)
cialo       : zalezy od trybu
dopełnienie : do granicy 6-bitowych indeksow sylaba 63
```

- Tryb otwarty: cialo = jawne bajty tresci + 1 bajt CRC8 (wielomian
  do potwierdzenia przy implementacji).
- Tryb haslowy: cialo = nonce (12 B, losowy) + szyfrogram ChaCha20
  + tag Poly1305 (16 B). Klucz = scrypt(haslo UTF-8, sol stala z tego
  dokumentu, parametry do potwierdzenia przy implementacji, wyjscie 32 B).

## 3. Kodowanie bajtow na sylaby

- Strumien bitowy ramki, paczki po 6 bitow, kazda paczka = indeks sylaby.
- Grupowanie: 4 sylaby = 3 bajty; slowa oddzielane pojedyncza spacja;
  stale grupowanie (segmentacja jednoznaczna bez stanu).
- Brak znakow innych niz [a-z] i spacja w ladunku na drucie.

## 4. Dekodowanie (kolejnosc krokow, normatywna)

1. Wyciecie kandydata: skan punktow podzialu K = 1..8 od konca ladunku
   linii mowienia.
2. Normalizacja: male litery + odiciecie znakow koncowych spoza
   [a-z ] (autokorekta: kapitalizacja pierwszej litery, doklejana kropka).
3. Weryfikacja alfabetu: wszystkie tokeny to 2-literowe sylaby ze slownika;
   sylaba dopełnienia dopuszczalna wylacznie na koncu.
4. Sylaby -> indeksy 6-bitowe -> bajty ramki.
5. Walidacja naglowka: wersja obslugiwana, dlugosc ciala zgodna
   z rzeczywista.
6. Tryb otwarty: CRC8 zgodne. Tryb haslowy: odszyfrowanie + tag zgodny
   (przy ustawionym hasle; bez hasla proba konczy sie odrzutem).
7. Sukces = podmiana wyswietlania wg USTALENIA pkt 4; porazka = nastepny
   punkt podzialu K, po wyczerpaniu = linia nietknieta.

## 5. Limity

- Ladunek na linie: max 3736 znakow (konwencja istniejacego transportu:
  sufit 3800 znakow minus przedrostek komendy i naglowek).
- Efektywnie: ~1245 B binarnych na linie; ~1200 B jawnych (otwarty),
  ~1175 B (haslowy, z nonce i tagiem). Powyzej: odmowa wysylki
  z komunikatem.

## 6. Wektory testowe

- Katalog `vectors/` w repo: zlote pary (tresc jawna, haslo opcjonalne,
  oczekiwany ciag sylabowy) w formacie JSON, wspoldzielone przez
  implementacje JS (Dargoth/WWW) i Lua (Mudlet).
- Kazda zmiana tego dokumentu = aktualizacja wektorow i przejscie pelnej
  macierzy testow rdzenia w obu jezykach.
