# Specyfikacja ramki i kodowania sylabowego ArkSylab (wersja robocza 0.2)

Stan na 2026-12-22. Dokument normatywny dla implementacji; kazda zmiana
wymaga wersji dokumentu i aktualizacji wektorow testowych.

Zmiany w 0.2: pole dialektu w naglowku (bity 1-3), 6 tabel sylabowych
zamiast 1, detekcja przez sume tabel.

## 1. Dialekty i alfabet sylabowy

Szesc tabel po 64 sylaby CV (dokladnie 2 litery, czysty ASCII).
Wielkosc liter NIEZNACZACA na drucie i przy dekodowaniu. Tabela jest
STALA i PUBLICZNA (zapisana w repo); haslo NIE permutuje tabeli.

| ID | Dialekt     | Charakter   | Spolgloski (szkic)      |
|----|-------------|-------------|-------------------------|
| 0  | ludzki      | neutralny   | b d k l m n r s t p     |
| 1  | elfi        | plynny      | l r m n w j s f         |
| 2  | gnomi       | twardszy    | k d g n m z t           |
| 3  | krasnoludzki| gardlowy    | k g d t b r z           |
| 4  | polelfi     | mieszany    | l r m n s k w           |
| 5  | ogrzy       | ciezki      | g k r d m h z           |

- Wspolny zestaw samoglosek dla wszystkich tabel: a e i o u y.
- ID 6-7 zarezerwowane na przyszlosc.
- Finalne tabele do zamrozenia po filtracji kazdej z osobna: brak
  przypadkowych wulgaryzmow po sklejeniu sylab w slowa (filtracja pod
  polski - publicznosc gry jest polskojezyczna), brak kolizji z bardzo
  czestymi realnymi slowami jako jedyna wymog (kolizje ze zwyklymi
  slowami sa ZALETA - podnosza wiarygodnosc kamuflazu).
- Indeks 63 (w kazdej tabeli) = sylaba dopełnienia; dekoder odrzuca ja
  po walidacji.

## 2. Ramka binarna

```
bajt 0      : wersja (4 bity, obecnie 0x1) + flagi
              bit 0 = tryb (0 = otwarty, 1 = haslowy)
              bity 1-3 = ID dialektu (0-7; patrz pkt 1)
bajty 1-2   : dlugosc ciala (big-endian)
cialo       : zalezy od trybu
dopełnienie : do granicy 6-bitowych indeksow, sylaba 63
```

- Tryb otwarty: cialo = jawne bajty tresci + 1 bajt CRC8 (wielomian
  do potwierdzenia przy implementacji).
- Tryb haslowy: cialo = nonce (12 B, losowy) + szyfrogram ChaCha20
  + tag Poly1305 (16 B). Klucz = scrypt(haslo UTF-8, sol stala z tego
  dokumentu, parametry do potwierdzenia przy implementacji, wyjscie
  32 B).

## 3. Kodowanie bajtow na sylaby

- Strumien bitowy ramki, paczki po 6 bitow, kazda paczka = indeks sylaby
  w tabeli dialektu wiadomosci.
- Grupowanie: 4 sylaby = 3 bajty; slowa oddzielane pojedyncza spacja;
  stale grupowanie (segmentacja jednoznaczna bez stanu).
- Brak znakow innych niz [a-z] i spacja w ladunku na drucie.

## 4. Dekodowanie (kolejnosc krokow, normatywna)

1. Wyciecie kandydata: skan punktow podzialu K = 1..8 od konca ladunku
   linii mowienia.
2. Normalizacja: male litery + odiciecie znakow koncowych spoza
   [a-z ] (autokorekta: kapitalizacja pierwszej litery, doklejana kropka).
3. Weryfikacja alfabetu: wszystkie tokeny to 2-literowe sylaby nalezace
   do sumy wszystkich tabel; sylaba dopełnienia dopuszczalna wylacznie
   na koncu.
4. Dla kolejnych tabel (od domyslnej dialektu odbiorcy, potem pozostale):
   sylaby -> indeksy 6-bitowe -> bajty ramki.
5. Walidacja naglowka: wersja obslugiwana, dlugosc ciala zgodna
   z rzeczywista.
6. Tryb otwarty: CRC8 zgodne. Tryb haslowy: odszyfrowanie + tag zgodny
   (przy ustawionym hasle; bez hasla proba konczy sie odrzutem).
7. Sukces = podmiana wyswietlania wg USTALENIA pkt 4; porazka =
   nastepna tabela albo nastepny punkt podzialu K, po wyczerpaniu =
   linia nietknieta.

## 5. Limity

- Ladunek na linie: max 3736 znakow (konwencja istniejacego transportu:
  sufit 3800 znakow minus przedrostek komendy i naglowek).
- Efektywnie: ~1245 B binarnych na linie; ~1200 B jawnych (otwarty),
  ~1175 B (haslowy, z nonce i tagiem). Powyzej: odmowa wysylki
  z komunikatem.

## 6. Wektory testowe

- Katalog `vectors/` w repo: zlote pary (dialekt, tresc, haslo
  opcjonalne, oczekiwany ciag sylabowy) w formacie JSON, wspoldzielone
  przez implementacje JS (Dargoth/WWW) i Lua (Mudlet).
- Pokrycie: kazdy dialekt x oba tryby x dlugosci graniczne
  (pusty/pelny ladunek, dopełnienie).
- Kazda zmiana tego dokumentu = aktualizacja wektorow i przejscie pelnej
  macierzy testow rdzenia w obu jezykach.
