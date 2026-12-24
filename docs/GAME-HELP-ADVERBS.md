# Game help: Przyslowki (adverbs vocabulary)

Verbatim in-game `help przyslowki` output provided by the project owner on
2026-12-24. Stored without diacritics, exactly as the game prints it.

Summary of rules from this help (facts from the text, not guessed parser
internals):

- Adverbs form a fixed game vocabulary (the list below has 1274 distinct
  entries; 227 of them are multi-word phrases such as `przez lzy`,
  `z podziwem`, `bez zajakniecia`).
- Abbreviation is allowed: instead of the full adverb you may give its
  first letters (at least three). The server picks the first matching
  adverb in alphabetical order. Example from the help: `skr` resolves to
  `skromnie` (not `skrycie`), `skry` resolves to `skrycie`.
- If an emote accepts an adverb and none is given, the emote uses its own
  default adverb (different per emote; help example: `usmiechnij sie`
  renders `Usmiechasz sie wesolo.`). A single dot `.` suppresses the
  default adverb (`usmiechnij sie .` renders `Usmiechasz sie.`).
- Relevance to speech (`ppowiedz` / `"` and `pkrzyknij`): adverbs in the
  slot are passed through to the game outside the ArkSylab payload, so
  the game server resolves abbreviations and the `.` rule itself. Because
  multi-word adverbs exist and plain `ppowiedz [jak] <tekst>` has no `do`
  separator, splitting without a `do` separator cannot be done by blindly
  taking the first word as the adverb (that would turn plain text such as
  `as " czesc` into an adverb). Note also that a bare `prze` abbreviation
  resolves to `przeapetycznie`, not `przez`.

## Verbatim help text

```text
Przyslowki

OPIS
Wiele emocji moze byc uzywanych z przyslowkami. Dla wygody, mozesz
zamiast pelnego przyslowka uzyc tylko pierwszych kilku (co najmniej
trzech) liter. Zwroc jednak uwage, ze zostanie wtedy uzyty pierwszy
w kolejnosci alfabetycznej pasujacy przyslowek. Aby wiec uzyskac
przyslowek 'skrycie', nie wystarczy samo 'skr' - zostanie to
zinterpretowane jako 'skromnie' - ale juz 'skry' zadziala zgodnie
z oczekiwaniami.

Jesli emocja daje mozliwosc uzycia przyslowka, a ty z niej nie
skorzystasz, zostanie uzyty przyslowek standardowy (rozny dla
roznych emocji). Jesli w ogole nie chcesz przyslowka, uzyj kropki.

PRZYKLADY
usmiechnij sie drapieznie       - Usmiechasz sie drapieznie.

usmiechnij sie skr              - Usmiechasz sie skromnie.
usmiechnij sie skry             - Usmiechasz sie skrycie.

usmiechnij sie                  - Usmiechasz sie wesolo.
usmiechnij sie .                - Usmiechasz sie.

PATRZ TEZ
?emocje 

PRZYSLOWKI

abstrakcyjnie       anarchicznie        apoplektycznie      autokratycznie
agonalnie           anarchistycznie     arbitralnie         automatycznie
agresywnie          anegdotycznie       arogancko           autorytarnie
alergicznie         anielsko            artystycznie        autorytatywnie
aluzyjnie           antypatycznie       arystokratycznie    autystycznie
ambitnie            apatycznie          ascetycznie         
ambiwalentnie       apetycznie          atrakcyjnie         
amoralnie           apodyktycznie       autoironicznie      

bacznie                   bez zajakniecia           bezwiednie
badawczo                  bez zazenowania           bezwladnie
balamutnie                bez zrozumienia           bezwstydnie
banalnie                  bez zycia                 bezwzglednie
bandycko                  bezbarwnie                biegle
belkotliwie               bezblednie                blado
bez ceregieli             bezbronnie                blagalnie
bez emocji                bezceremonialnie          blogo
bez litosci               bezczelnie                blyskawicznie
bez oglady                bezczynnie                blyskotliwie
bez ogrodek               bezdusznie                bogobojnie
bez opamietania           bezglosnie                bohatersko
bez przebaczenia          bezinteresownie           bojazliwie
bez przekonania           bezkompromisowo           bojowo
bez przerwy               bezladnie                 bolesnie
bez sil                   bezlitosnie               bosko
bez skrepowania           bezmyslnie                bratersko
bez skrupulow             beznadziejnie             brawurowo
bez slow                  beznamietnie              brutalnie
bez szacunku              bezpiecznie               brzydko
bez urazy                 bezplciowo                bunczucznie
bez usmiechu              bezradnie                 buntowniczo
bez wyrazu                bezsilnie                 burkliwie
bez wzajemnosci           bezszelestnie             butnie
bez zainteresowania       beztrosko                 bystro

calkowicie          chmurnie            ciekawie            cnotliwie
ceremonialnie       chojracko           ciekawsko           cudacznie
chamsko             chorobliwie         cieplo              cudnie
chaotycznie         chrapliwie          cieplutko           cwaniacko
chciwie             chutliwie           cierpiaco           cynicznie
chelpliwie          chwacko             cierpko             czarownie
chetnie             chytrze             cierpliwie          czarujaco
chlodno             cicho               ciezko              czujnie
chlopieco           cichutko            ckliwie             czule

delikatnie          dobitnie            dostojnie           dyskretnie
delikatniutko       dobrodusznie        dotkliwie           dystyngowanie
demobilizujaco      dobrotliwie         dowcipnie           dziarsko
demonicznie         doceniajaco         dramatycznie        dziecinnie
demonstracyjnie     dociekliwie         drapieznie          dziekczynnie
denerwujaco         dojmujaco           drazliwie           dzielnie
deprecjonujaco      dojrzale            dretwo              dziewczeco
deprymujaco         dokladnie           druzgocaco          dziewiczo
desperacko          dokuczliwie         drwiaco             dziko
destruktywnie       dominujaco          drzaco              dziwacznie
dezorientujaco      domyslnie           dumnie              dziwnie
diabelsko           donosnie            durnie              dzwiecznie
diabolicznie        dosadnie            dwornie             
do tylu             doskonale           dwuznacznie         

efektownie          ekscentrycznie      ekstrawertycznie    entuzjastycznie
egocentrycznie      ekspansywnie        elegancko           erotycznie
egoistycznie        ekspresywnie        emocjonalnie        eterycznie
egzaltowanie        ekstatycznie        energicznie         euforycznie
eklektycznie        ekstrawagancko      enigmatycznie       ezoterycznie

fachowo             fatalistycznie      filuternie          frapujaco
falszywie           fatalnie            finezyjnie          frasobliwie
fanatycznie         figlarnie           flegmatycznie       frenetycznie
fantazyjnie         filozoficznie       formalnie           frywolnie

gapowato            glucho              goraco              groteskowo
gardlowo            glupawo             goraczkowo          groznie
gburowato           glupio              gorliwie            grubiansko
gderliwie           glupiutko           gorzko              grzecznie
genialnie           glupkowato          goscinnie           grzmiaco
gleboko             gniewnie            grobowo             gwaltownie
glosno              godnie              gromko              

halasliwie          harmonijnie         hojnie              humorystycznie
hardo               histerycznie        honorowo            

idiotycznie         insynuacyjnie       introwertycznie     irracjonalnie
imponujaco          intelektualnie      intrygujaco         irytujaco
impulsywnie         inteligentnie       intuicyjnie         
instynktownie       intensywnie         ironicznie          

jadowicie           jednoznacznie       jowialnie
jazgotliwie         jednym tchem        

kaprysnie           kojaco              konwencjonalnie     krwiozerczo
karcaco             kokieteryjnie       kordialnie          krytycznie
karnie              komicznie           koslawo             krzepiaco
kasliwie            kompetentnie        koszmarnie          krzykliwie
kataleptycznie      konkretnie          kpiaco              krzywo
kategorycznie       konserwatywnie      kpiarsko            kumotersko
katem oka           konspiracyjnie      kretynsko           kunktatorsko
klamliwie           konstruktywnie      krnabrnie           kuszaco
klotliwie           konsumpcyjnie       krotko              kwasno
kobieco             kontemplatywnie     krotochwilnie       
kochajaco           kontrolnie          krwawo              

ladnie              laskawie            lekliwie            logicznie
lagodnie            latwowiernie        leniwie             lubieznie
lajdacko            leciutko            litosciwie          lunatycznie
lakomie             lekcewazaco         lizusowsko          lzawo
lakonicznie         lekko               lobuzersko          
lapczywie           lekkomyslnie        lodowato            

machinalnie         marzycielsko        metodycznie         mistrzowsko
macierzynsko        masochistycznie     meznie              mistycznie
madrze              matczynie           mgliscie            mlodzienczo
majestatycznie      mdlaco              miarowo             mobilizujaco
makabrycznie        mdlo                miazdzaco           mocno
makiawelicznie      medrkowato          miekko              monotonnie
malkontentnie       megalomansko        milczaco            morderczo
malostkowo          melancholijnie      milo                mrocznie
maniakalnie         melodyjnie          milosnie            mrozaco
markotnie           mesko               milutko             mrukliwie
marnie              metafizycznie       mimochodem          msciwie
marudnie            metnie              mimowolnie          

na bezdechu         niechlujnie         niepochlebnie       nieugiecie
na bok              niecierpliwie       niepohamowanie      nieulekle
na boki             niecnie             niepokornie         nieumiarkowanie
na krzyz            nieczule            niepoprawnie        nieumiejetnie
na odleglosc        niedbale            nieporadnie         nieumyslnie
na odlew            niedojrzale         niepowaznie         nieuprzejmie
na oslep            niedoleznie         nieprawomyslnie     nieustepliwie
na pokaz            niedowierzajaco     nieprofesjonalnie   nieuwaznie
na powitanie        niedwuznacznie      nieprzekonujaco     niewesolo
na pozegnanie       niedyskretnie       nieprzychylnie      niewinnie
na probe            niefortunnie        nieprzyjaznie       niewolniczo
na przekor          niefrasobliwie      nieprzyjemnie       niewprawnie
na sile             niegodziwie         nieprzystojnie      niewygodnie
na wdechu           niegrzecznie        nieprzytomnie       niewyraznie
na zawolanie        niejasno            nieprzyzwoicie      niewzruszenie
naboznie            niejednoznacznie    nierozsadnie        niezauwazalnie
nachalnie           niekompetentnie     nierozwaznie        niezawodnie
nadopiekunczo       niekonkretnie       niesamowicie        niezdarnie
naglaco             niekontrolowanie    niesfornie          niezdecydowanie
nagle               niekonwencjonalnie  nieskrepowanie      niezdrowo
naiwnie             nieladnie           nieskromnie         niezgrabnie
nalogowo            niemadrze           niesmialo           niezlomnie
namietnie           niemelodyjnie       niespiesznie        nieznacznie
narcystycznie       niemilo             niespodziewanie     nieznosnie
nastrojowo          niemilosiernie      niespokojnie        niezobowiazujaco
natarczywie         niemoralnie         niestosownie        niezrecznie
naturalnie          niemozliwie         nieswiadomie        niezrozumiale
necaco              niemrawo            nieswojo            niezyczliwie
nedznie             nienaturalnie       niesympatycznie     nikczemnie
nerwowo             nienawistnie        nieszczerze         nimfomansko
neurastenicznie     nieobliczalnie      nieszczesliwie      nobliwie
neurotycznie        nieodpowiednio      nieszkodliwie       nonszalancko
niebezpiecznie      nieodpowiedzialnie  nietaktownie        nosowo
niecenzuralnie      nieoficjalnie       nietypowo           nostalgicznie
niechcacy           nieokielznanie      nieudolnie          nowobogacko
niechetnie          niepewnie           nieufnie            

obcesowo            oceniajaco          ogniscie            oschle
obelzywie           ochoczo             ohydnie             oskarzycielsko
obezwladniajaco     ochronnie           ojcowsko            osmielajaco
obiecujaco          ochryple            okropnie            osobliwie
oblakanczo          ociezale            okrutnie            ostatecznie
oblednie            oczekujaco          olewczo             ostentacyjnie
oblesnie            od niechcenia       olsniewajaco        ostro
obludnie            odkrywczo           omdlewajaco         ostroznie
obmierzle           odpowiednio         oniesmielajaco      ostrzegawczo
obojetnie           odpowiedzialnie     onirycznie          oszalamiajaco
obrazalsko          odpychajaco         opiekunczo          oszczednie
obrazliwie          odrazajaco          opornie             otrzezwiajaco
obrzydliwie         odruchowo           opryskliwie         otwarcie
obscenicznie        odstreczajaco       optymistycznie      ozieble
obsesyjnie          odwaznie            ordynarnie          
obszernie           oficjalnie          oryginalnie         
obyczajnie          oglednie            orzezwiajaco        

paranoicznie        pod presja          powatpiewajaco      przeobmierzle
paranoidalnie       podchwytliwie       powaznie            przeokropnie
parszywie           poddanczo           powitalnie          przeosobliwie
paskudnie           podejrzanie         powoli              przepieknie
patetycznie         podejrzliwie        powolnie            przepociesznie
patriotycznie       podle               powolutku           przepokornie
pazernie            podniecajaco        powsciagliwie       przepraszajaco
pedantycznie        podniosle           pozadliwie          przerazajaco
perfidnie           podstepnie          pozegnalnie         przerazliwie
perwersyjnie        poetycko            pozersko            przesadnie
pesymistycznie      pogardliwie         pracoholicznie      przeslicznie
pewnie              pogladowo           pracowicie          przesmiesznie
pieczolowicie       pogodnie            praktycznie         przesmiewczo
pieknie             pojednawczo         prawomyslnie        przespiesznie
pieprznie           pokornie            pretensjonalnie     przeszywajaco
pieszczotliwie      pokracznie          problematycznie     przeuroczo
pijacko             pokretnie           profesjonalnie      przewidujaco
pikantnie           pokrzepiajaco       promiennie          przewrotnie
pilnie              polgebkiem          proroczo            przez lzy
piorunujaco         polglosem           prostacko           przez ramie
piskliwie           polowicznie         prostodusznie       przez zeby
placzliwie          polprzytomnie       proszaco            przezabawnie
platonicznie        polszeptem          protekcjonalnie     przezornie
plebejsko           pompatycznie        prowokacyjnie       przyciagajaco
plochliwie          pomyslowo           prowokujaco         przygnebiajaco
plocho              ponaglajaco         proznie             przyjacielsko
plomiennie          ponetnie            prywatnie           przyjaznie
plugawie            poniewczasie        przeapetycznie      przyjemnie
plugawo             ponizajaco          przeatrakcyjnie     przykro
plynnie             ponuro              przebiegle          przymilnie
plytko              poprawnie           przeblagalnie       przynaglajaco
po omacku           porozumiewawczo     przebojowo          przypadkowo
po swojemu          poruszajaco         przebrzydle         przypochlebnie
po wojskowemu       porywajaco          przeciagle          przytakujaco
po zolniersku       porywczo            przecudacznie       przytlaczajaco
pobieznie           posepnie            przecudnie          przytomnie
poblazliwie         poslusznie          przecudownie        przyzwalajaco
poboznie            pospiesznie         przeczaco           przyzwoicie
pobudzajaco         posuwiscie          przedrzezniajaco    przyzywajaco
pochlebczo          poszukiwawczo       przejmujaco         psotnie
pochlebnie          potakujaco          przekonujaco        psychodelicznie
pochmurnie          potepienczo         przekornie          psychopatycznie
pochopnie           poteznie            przelotnie          psychotycznie
pochwalnie          potulnie            przemadrzale        purytansko
pociagajaco         potulniutko         przemyslnie         pusto
pocieszajaco        potwierdzajaco      przenikliwie        pyszalkowato
pociesznie          potwornie           przeoblednie        pysznie
pod nosem           pouczajaco          przeobludnie        pytajaco

racjonalnie         rozbrajajaco        rozrzutnie          ruchliwie
radosnie            rozdzierajaco       rozsmieszajaco      rycersko
raptownie           rozgrzewajaco       roztropnie          rykliwie
rasistowsko         rozkazujaco         rozumnie            rytmicznie
razno               rozkosznie          rozwaznie           rzeczowo
refleksyjnie        rozkoszniutko       rozweselajaco       rzesko
rezolutnie          rozpaczliwie        rozwlekle           rzetelnie
romantycznie        rozpraszajaco       rubasznie           

sadystycznie        skwapliwie          spontanicznie       swobodnie
samokrytycznie      slabo               sprezyscie          sykliwie
samolubnie          slabowicie          sprosnie            sympatycznie
samotnie            slicznie            sprytnie            systematycznie
sardonicznie        slodko              srodze              syto
sarkastycznie       slodziutko          srogo               szalenczo
sceptycznie         slonecznie          sromotnie           szalenie
schizofrenicznie    slono               stanowczo           szarmancko
scisle              sluzalczo           starannie           szatansko
sennie              sluzbiscie          starczo             szczerze
sentencjonalnie     sluzebnie           staro               szczesliwie
sentymentalnie      smetnie             stosownie           szczodrobliwie
serdecznie          smialo              strachliwie         szczodrze
serio               smiercionosnie      straszliwie         szelmowsko
siarczyscie         smiesznie           strasznie           szeroko
silnie              smutno              strofujaco          szlachetnie
skandalicznie       soczyscie           stronniczo          szorstko
skapo               solennie            subtelnie           szpetnie
sklerotycznie       sowizdrzalsko       sucho               sztucznie
skocznie            spazmatycznie       sugestywnie         sztywno
skromnie            spektakularnie      sumiennie           szybciutko
skromniutko         spiesznie           surowo              szybko
skrupulatnie        spiewnie            swarliwie           szyderczo
skrycie             spode lba           swiadomie           
skrzekliwie         spokojnie           swidrujaco          
skrzetnie           spolegliwie         swietoszkowato      

tajemniczo          tepo                tragikomicznie      trwoznie
taksujaco           tesknie             transcendentalnie   tubalnie
taktownie           tkliwie             triumfalnie         twardo
tchorzliwie         tolerancyjnie       troskliwie          twierdzaco
teatralnie          tragicznie          trwozliwie          

uciazliwie          ukradkowo           uporczywie          usluznie
uciesznie           ulegle              uprzejmie           uspokajajaco
uczciwie            ulotnie             uragliwie           ustepliwie
uczenie             umyslnie            uroczo              uszczypliwie
uczynnie            unizenie            uroczyscie          uwaznie
ufnie               uparcie             urywanie            uwodzicielsko
ugodowo             upiornie            urzedowo            
ukradkiem           upokarzajaco        usilnie             

w bezruchu          wiarolomnie         wprawnie            wygodnie
w obronie           wiarygodnie         wrednie             wykretnie
w odpowiedzi        wielkodusznie       wrogo               wylewnie
w skupieniu         wieloznacznie       wrzaskliwie         wymijajaco
w zadumie           wiernie             wscibsko            wymownie
w zamysleniu        wiernopoddanczo     wsciekle            wyniosle
w zasluchaniu       wilczo              wspanialomyslnie    wyraznie
walecznie           wilkiem             wspierajaco         wyrozumiale
wariacko            wladczo             wstretnie           wytwornie
watpiaco            wnieboglosy         wstrzasajaco        wyzywajaco
wbrew sobie         wnikliwie           wstrzemiezliwie     wzgardliwie
wbrew woli          wnioskujaco         wstydliwie          wzniosle
wdziecznie          wojowniczo          wulgarnie           
wesolo              wolniutko           wybrednie           
wesolutko           wolno               wyczekujaco         

z akcentem          z podirytowaniem    z wsciekloscia      zbywajaco
z apetytem          z podnieceniem      z wyrachowaniem     zdawkowo
z aprobata          z podziwem          z wyrzutem          zdecydowanie
z bolem             z pogarda           z wysilkiem         ze skrucha
z ciekawoscia       z politowaniem      z wyzszoscia        ze smakiem
z cierpieniem       z poplochem         z zaangazowaniem    ze smutkiem
z czcia             z pospiechem        z zachwytem         ze spokojem
z czuloscia         z potepieniem       z zaciekawieniem    ze strachem
z determinacja      z powaga            z zadowoleniem      ze swada
z dezaprobata       z powatpiewaniem    z zaduma            ze wspolczuciem
z dezorientacja     z pozadaniem        z zafrapowaniem     ze wstretem
z duma              z premedytacja      z zafrasowaniem     ze wstydem
z dystansem         z przechwalka       z zainteresowaniem  ze wzajemnoscia
z ekscytacja        z przejeciem        z zaklopotaniem     ze wzgarda
z emfaza            z przekasem         z zalem             ze wzruszeniem
z fantazja          z przekonaniem      z zaniepokojeniem   ze zdegustowaniem
z fascynacja        z przekora          z zapalem           ze zdumieniem
z fatalizmem        z przerazeniem      z zaskoczeniem      ze zdziwieniem
z frasunkiem        z przesada          z zawiscia          ze zgroza
z frustracja        z przestrachem      z zazenowaniem      ze zloscia
z godnoscia         z przygnebieniem    z zimna             ze zmieszaniem
z goraca            z przyjemnoscia     za siebie           ze znudzeniem
z gotowoscia        z przymusem         zabawnie            ze znuzeniem
z gracja            z pycha             zabobonnie          ze zrozumieniem
z grymasem          z radoscia          zabojczo            ze zwatpieniem
z humorem           z rezerwa           zaborczo            zebrzaco
z ironia            z rezygnacja        zachecajaco         zezujaco
z irytacja          z rozbawieniem      zachlannie          zgodnie
z konsternacja      z rozczarowaniem    zachwycajaco        zgorzkniale
z kpina             z rozdraznieniem    zaciekle            zgrabnie
z luboscia          z rozdygotaniem     zacnie              zgryzliwie
z miloscia          z rozgoryczeniem    zaczepnie           zimno
z moca              z rozkosza          zadziornie          zjadliwie
z naciskiem         z rozmarzeniem      zagadkowo           zlosliwie
z nadzieja          z rozpacza          zagorzale           zlowieszczo
z nagana            z rozrzewnieniem    zalosnie            zlowrogo
z namaszczeniem     z roztargnieniem    zalotnie            zlowrozbnie
z namyslem          z rozwaga           zamaszyscie         zmyslowo
z napieciem         z sarkazmem         zapalczywie         znaczaco
z niechecia         z satysfakcja       zapamietale         zniechecajaco
z niedowierzaniem   z sympatia          zapiekle            znienacka
z nienawiscia       z szacunkiem        zapobiegliwie       zniewalajaco
z niepokojem        z troska            zapraszajaco        zniewiesciale
z niesmakiem        z trudem            zaprzeczajaco       zrecznie
z niezadowoleniem   z trwoga            zarazliwie          zrozumiale
z niezdecydowaniem  z uczuciem          zarliwie            zrzedliwie
z niezrozumieniem   z ukontentowaniem   zarlocznie          zuchwale
z nostalgia         z ukosa             zarozumiale         zupelnie
z nudow             z ulga              zartobliwie         zwawo
z obawa             z uporem            zasadniczo          zwierzeco
z obrzydzeniem      z uraza             zasadnie            zwiezle
z oburzeniem        z usmiechem         zastanawiajaco      zwinnie
z ociaganiem        z usmieszkiem       zatrwazajaco        zwodniczo
z oddaniem          z uwaga             zauwazalnie         zwyciesko
z odraza            z uwielbieniem      zawadiacko          zwyczajnie
z odwaga            z uznaniem          zawistnie           zwyrodniale
z okrucienstwem     z wahaniem          zawodowo            zyczliwie
z oporem            z wdziecznoscia     zawziecie           zywiolowo
z ostentacja        z werwa             zazarcie            zywo
z ozywieniem        z wesoloscia        zazdrosnie          
z pasja             z wiara             zbereznie
```

---

## Live-verified server adverb parsing (2026-12-24, 60 in-game commands)

Measured on production Arkadia via the official web client (60 test
commands plus markers; model reproduced all 45 `ppowiedz`/`"` outputs
and all 9 `pkrzyknij` outputs with zero mismatches).

Rules confirmed for `ppowiedz` and `"`:

1. Adverb matching uses the game adverb vocabulary above. Matching tries
   the longest input token span first (phrases in the list have at most
   2 words):
   - `S = 2`: the two-token phrase matches as a plain string prefix of a
     multi-word list entry (so both `z podziwem` and abbreviated last word
     `z podz` match `z podziwem` and consume 2 input tokens).
   - `S = 1`: token `.` means "no adverb" (dot suppressed); otherwise a
     token of length >= 3 matches the first alphabetical list entry that
     starts with it. Two-letter tokens (`sk`) never abbreviate.
   - A matched adverb is accepted ONLY if non-empty text remains after
     it (for the `do` form: `do <target> <text>` with non-empty text).
     Otherwise parsing falls back to treating the ENTIRE input as plain
     text with no adverb and no recipient. Examples:
     - `ppowiedz wesolo` -> `Mowisz: Wesolo.` (adverb alone -> plain text)
     - `ppowiedz .` -> `Mowisz: .`
     - `ppowiedz . czesc` -> `Mowisz: Czesc.`
2. After a valid adverb (or `.`), an immediately following `do <cel>
   <tekst>` is parsed as recipient. Without a matched adverb, `do` is
   treated as a recipient ONLY when it is the very first input token.
   Examples:
   - `ppowiedz wesolo witaj` -> `Mowisz wesolo: Witaj.`
   - `ppowiedz przez lzy witaj` -> `Mowisz przez lzy: Witaj.`
   - `ppowiedz przez witaj` -> `Mowisz przez lzy: Witaj.` (`przez`
     abbreviates list entry `przez lzy`; 1 input token consumed)
   - `ppowiedz skr witaj` -> `Mowisz skromnie: Witaj.`
   - `ppowiedz prz witaj` -> `Mowisz przeapetycznie: Witaj.`
   - `ppowiedz sk witaj` -> `Mowisz: Sk witaj.`
   - `ppowiedz czesc do siebie witaj` -> `Mowisz: Czesc do siebie witaj.`
     (`czesc` is not an adverb -> whole string plain speech, `do siebie`
     NOT used as recipient)
   - `ppowiedz wesolo do siebie wesolo` -> `Mowisz wesolo do siebie: Wesolo.`
   - Additional micro-probes confirmed 2026-12-24:
     `ppowiedz bez witaj` -> `Mowisz bez ceregieli: Witaj.`,
     `ppowiedz z podz witaj` -> `Mowisz z podziwem: Witaj.`.
     With plain string-prefix matching for S=1 and S=2 (longest S first)
     the model reproduces 47/47 observed `ppowiedz`/`"` outputs.
3. For `pkrzyknij` (`Krzyczysz`):
   - Same adverb matcher at start; non-matching first token means whole
     input is plain text without adverb (`pkrzyknij czesc witaj` ->
     `Krzyczysz: Czesc witaj.`).
   - `.` in adverb slot -> `pkrzyknij . witaj` -> `Krzyczysz: Witaj.`
   - Multi-word adverbs work (`pkrzyknij przez lzy witaj` ->
     `Krzyczysz przez lzy: Witaj.`).
   - Valid adverb with no following text prints `Krzyczysz <adverb>.`
     (`pkrzyknij wesolo` -> `Krzyczysz wesolo.`). `do` after an adverb in
     `pkrzyknij` is plain text: `pkrzyknij wesolo do siebie czesc` ->
     `Krzyczysz wesolo: Do siebie czesc.`.

Known plugin mismatch consequences (Mudlet `send.lua`, www `send.js`,
Dargoth `send.ts` - all share the same old `decideSend` parser):
- Plugin never validated candidate adverbs against the list. For an
  input like `ppowiedz czesc do kogo tekst` the plugin puts `czesc` as
  `adverb` and `do kogo` as recipient and encrypts `tekst`, whereas the
  game treats the whole string as plain text without recipient - so the
  raw encoded syllables can be spoken publicly as plain unencrypted text.
  Same leak path exists in `pkrzyknij` with an invalid first word.
- Plugin only checks `do` at token index 0 or 1 of `rest` (so multi-word
  adverbs before `do` encrypt `do ...` into text and lose the recipient)
  and misses valid single/multi-word adverbs or abbreviations without
  `do` (`ppowiedz wesolo witaj`, `przez lzy witaj`, `przez witaj`).
- Plugin puts `. czesc` inside the wire for `ppowiedz . czesc` without
  `do`, whereas the game suppresses the adverb and speaks `czesc`.


Further B1 probes (`ppowiedz przez ra witaj` -> `Mowisz przez ramie: Witaj.`,
`ppowiedz przez r witaj` -> `Mowisz przez ramie: Witaj.`) brought the verified
`ppowiedz`/`"` coverage to 49/49 cases with zero model mismatches.
