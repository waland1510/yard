import * as at from '../../core/landmark-nodes';
import type { Show } from '../../core/radio-lines';

/** Nothing {mate} does is in the past tense: it may be a nickname whose gender nobody knows. */
const script: Show['script'] = {
  opening: [
    ['Uwaga, podróżni. Na teren stacji wtargnął szop bez ważnego biletu.', 'A więc to na niego są te bramki.'],
    ['Dobry wieczór. Wszystkie linie kursują zgodnie z rozkładem.', 'Szybko, niech ktoś zrobi zdjęcie.'],
    ['Witamy na pokładzie. Nie odnotowano żadnych opóźnień.', 'Coś się stało. Oni nigdy tak nie mówią.'],
    ['Uwaga. Mały pasażer jedzie pod siedzeniem.', 'Ktoś wreszcie znalazł miejsce.'],
    ['Prosimy pilnować drugiego śniadania.', 'Spóźniliście się o kanapkę.'],
    ['Sprawdzamy stukanie przy bramkach.', 'Cztery łapy. Jeden bilet. Uczciwie.'],
  ],
  taxi: [
    ['Podejrzany oddalił się rowerem miejskim.', 'Nie sięga do pedałów. I tak wyprzedza tramwaj.'],
    ['Ze stacji zniknął jeden rower.', 'Tylko szop umiał znaleźć ten, który ma oba pedały.'],
    ['Drogę rowerową blokuje zaparkowana furgonetka.', 'Zawsze ta sama. Przychodzi już do niej poczta.'],
    ['Podróżnym, którym się spieszy, polecamy rower.', 'Pierwszy szczery komunikat od lat.'],
    ['Prosimy odstawić rowery do stacji.', 'Wytłumacz to komuś, kto mieszka na drzewie.'],
  ],
  bus: [
    ['Następny tramwaj przyjedzie za dwie minuty.', 'Te dwie minuty trwają od wtorku.'],
    ['Ten tramwaj jedzie teraz w przeciwną stronę. Dziękujemy za elastyczność.', 'Miałem jeden przystanek do domu.'],
    ['Podejrzany wsiadł do tramwaju.', 'Dajcie mu godzinę. Będzie stał na tych samych światłach.'],
    ['Stoimy za samochodem, który skręca w lewo.', 'Obchodziłem już za nim urodziny. Dwa razy.'],
    ['Tramwaj jedzie wyjątkowo szybko.', 'Ktoś go pcha?'],
  ],
  underground: [
    [
      'Czekamy na stacji, żeby pociąg przed nami poczuł się doceniony.',
      'Też bym się chętnie poczuł doceniony. W domu.',
    ],
    ['Przyczyną opóźnienia jest wcześniejsze opóźnienie.', 'Jak cofać się dość długo, winny okaże się koń.'],
    ['Podejrzany jedzie metrem. Prosimy odsunąć się od drzwi.', 'To on je trzyma. Ogonem.'],
    ['Pociąg pojedzie dalej z prędkością pieszego.', 'Właśnie pomachała nam pani z wózkiem. Wyprzedzając.'],
    ['Proszę stać za żółtą linią.', 'A można to po szopiemu?'],
  ],
  streak: [
    ['Ponownie {ride}. To już {n} razy z rzędu.', '{N}! Mnie wystarczyłby jeden raz.'],
    ['Podejrzany {n} razy z rzędu wybiera {ride.acc}.', 'A zapłacił raz. Przesiadka jest ważna dwie godziny.'],
    ['{Ride}, {ride} i {ride}. Dziękujemy mu za lojalność.', 'Ja jestem lojalny od 1986 roku. Nikt nie dziękował.'],
  ],
  secret: [
    ['Kursują autobusy zastępcze. Nie możemy powiedzieć dokąd.', 'Jechałem takim. Też nie umiem powiedzieć.'],
    ['Podejrzany wsiadł do autobusu zastępczego.', 'Czyli nie wie, dokąd jedzie. Jak my wszyscy.'],
    ['Autobusy zastępcze zatrzymują się po drugiej stronie ulicy.', 'Ulica zawsze ma jakąś drugą stronę.'],
    [
      'Straciliśmy podejrzanego z oczu.',
      'Spytajcie w rzeczach znalezionych. Czynne w czwartki, mniej więcej do czwartku.',
    ],
    ['Do autobusu zastępczego prowadzą strzałki.', 'Jedną ktoś przykleił do gołębia.'],
    ['Brak informacji o trasie.', 'Czyli ma tę samą aplikację co my.'],
  ],
  double: [
    ['Na przystanek wjeżdżają dwa tramwaje.', 'Czterdzieści minut nic, a teraz oba naraz.'],
    ['Podejrzany wykonał dwa ruchy w jednej turze.', 'Normalne. Do pierwszego nie dało się wsiąść.'],
    ['Oto następny tramwaj. A oto następny po następnym.', 'I to by było na tyle do wiosny.'],
    ['Pasażer zdążył na dwie przesiadki.', 'Może mnie nauczy?'],
  ],
  sighting: [
    ['Ruch wstrzymany {where}. Przyczyna: szop na torach.', 'Ma pierwszeństwo.'],
    ['Widziano {x.acc} {where}. Prosimy nie dokarmiać.', 'Za późno. Ma już moją kanapkę.'],
    ['Szop przebywający {where} proszony jest do kasy biletowej.', 'Już tam był. Zjadł bilety.'],
    [
      '{X} jest {where}. Należy spodziewać się opóźnień.',
      'Spodziewaliśmy się. Spodziewamy się. Będziemy się spodziewać.',
    ],
    ['Podejrzany jest {where}. Ma na sobie czarną maskę.', 'To jego twarz.'],
    ['Widziano pasiasty ogon {where}.', 'A co z resztą szopa?'],
    ['Pasażer prosi o pomoc {where}.', 'Jeśli poprosi o frytki, odmów.'],
  ],
  arrive: [
    ['{Mate} dociera do celu. Przystanek: {place}.', 'Ktoś dotarł do celu? Zapiszcie to.'],
    ['Właśnie przyjeżdża {mate}. Przystanek: {place}.', 'Punktualnie? W tym mieście? Sprawdźcie dokumenty.'],
    ['{Mate} jest {where}. Brak dalszych połączeń.', 'Nigdy ich nie ma. Łączę się tylko z domem. Myślami.'],
    ['{Mate} już {where}. Dziękujemy za cierpliwość.', 'Nigdy nie mówiłem, że jestem cierpliwy.'],
  ],
  'last-ticket': [
    ['{Mate} ma jeszcze jeden bilet na {ride.acc}.', 'Tylko go nie zaginać. Automat bierze to do siebie.'],
    ['Ostatni bilet na {ride.acc} ma {mate}.', 'Ja bym go oprawił w ramkę.'],
  ],
  'out-of-tickets': [
    ['{Mate} nie ma już biletów na {ride.acc}. Do nabycia w każdym czynnym automacie.', 'Czyli nigdzie.'],
    ['Koniec biletów na {ride.acc}. {Mate} idzie dalej pieszo.', 'Tak jest szybciej. Ścigałem się. Dwa razy.'],
  ],
  quiet: [
    ['Podejrzanego nie widziano od {n.rounds.gen}.', 'Autobusu też nie.'],
    ['W tej chwili nie mamy nowych informacji.', '{N.rounds} bez nowych informacji. To jest ta informacja.'],
    ['{N.rounds} bez śladu szopa. Dziękujemy za cierpliwość.', 'Przestańcie dziękować, bo się przyzwyczaję.'],
  ],
  soon: [
    ['Podejrzany będzie widoczny na następnym przystanku.', 'Uwierzę, jak zobaczę ogon w paski.'],
    ['Zbliża się szop. Prosimy nie podchodzić do krawędzi peronu.', 'I pilnować kanapek.'],
    ['Najbliższy przyjazd: jeden szop, za dwie minuty.', 'Czyli w czwartek.'],
  ],
  late: [
    ['Do końca kursowania: {rounds}.', 'A kiedy się zaczęło?'],
    ['To ostatni pociąg. {Left}.', 'Potem już tylko nocny autobus. Weźcie koc.'],
    ['{Left}. Prosimy zabrać rzeczy osobiste.', 'Mam czapkę z pomponem, zimną kawę i parę uwag.'],
    ['Zbliżamy się do ostatniego przystanku. {Left}.', 'Odkąd ruszyliśmy, zapuściłem wąsy.'],
  ],
  idle: [
    ['Schody ruchome na tej stacji pełnią obecnie funkcję zwykłych schodów.', 'Pełniły ją już na moim weselu.'],
    ['Stacja będzie nieczynna w ten weekend. I w następny.', 'Podajcie lepiej, kiedy będzie czynna. To krótsza lista.'],
    ['Prace budowlane zakończą się wiosną.', 'Zauważcie, że nigdy nie mówią którą.'],
    ['Prosimy przechodzić w głąb pojazdu.', 'Tej głębi nikt jeszcze nie widział. Tam mogą mieszkać ludzie.'],
    ['Przypominamy o uprzejmości wobec współpasażerów.', 'Dziś rano przeprosiłem drzwi.'],
    ['Państwa opinia jest dla nas ważna.', 'Wysłałem ją w 1994 roku. Jedzie tramwajem.'],
    ['W biurze rzeczy znalezionych czeka rękawiczka.', 'Lewa. Zawsze jest lewa.'],
    ['Tej zimy spodziewany jest śnieg.', 'Tylko nie mówcie tramwajom. Lubią być zaskoczone.'],
    ['Jest godzina 8:52.', 'Godzinę temu też była 8:52.'],
    ['Kolejny komunikat już wkrótce.', 'To mój ulubiony komunikat.'],
  ],
};

const places: Show['places'] = {
  [at.REGENTS_PARK]: [['High Park. Wiśnie są w pełnym rozkwicie.', 'Były wczoraj. Zawsze były wczoraj.']],
  [at.MARYLEBONE]: [['Danforth. Ogródki kawiarniane już otwarte.', 'Cztery stopnie. Wszyscy w krótkich spodenkach.']],
  [at.BAKER_STREET]: [['Mirvish Village. Dwa tysiące żarówek na jednym sklepie.', 'A na moim przystanku ciemno.']],
  [at.CAMDEN_MARKET]: [
    ['Kensington Market. Prosimy nie przestawiać zaparkowanego auta.', 'Nie da się. Rośnie w nim drzewo.'],
  ],
  [at.KINGS_CROSS]: [['Union Station. Prosimy iść za tymczasowymi znakami.', 'Poszedłem za nimi. Znowu tu jestem.']],
  [at.NOTTING_HILL]: [
    ['Cabbagetown, czyli Kapuściane Miasto. Dzielnica zabytkowa.', 'Pytałem o kapustę. Mają już tylko jarmuż.'],
  ],
  [at.HYDE_PARK]: [
    ['Centre Island. Prosimy nie spóźnić się na ostatni prom.', 'Mój wujek się spóźnił. Jest tam teraz latarnikiem.'],
  ],
  [at.OXFORD_CIRCUS]: [
    ['Yonge i Bloor. Prosimy najpierw wypuścić wysiadających.', 'Nikt tu nie wysiada. Zamieniamy się miejscami.'],
  ],
  [at.CHINATOWN]: [
    ['Chinatown. Przesiadka na tramwaj jadący Spadiną.', 'Zamówcie pierożki. Na deser też wystarczy czasu.'],
  ],
  [at.PICCADILLY_CIRCUS]: [
    [
      'Sankofa Square. Dawniej ten plac nazywał się inaczej.',
      'Ja mówię po staremu. W moim wieku uczysz się placu tylko raz.',
    ],
  ],
  [at.TRAFALGAR_SQUARE]: [
    ['Nathan Phillips Square. Wielki napis głosi: TORONTO.', 'Żeby tramwaje wiedziały, gdzie stanąć.'],
  ],
  [at.COVENT_GARDEN]: [
    ['St. Lawrence Market. Bułka z bekonem na ciepło.', 'Zamawiasz i jest. Jedyna taka rzecz w tym mieście.'],
  ],
  [at.LEICESTER_SQUARE]: [
    [
      'King West. Festiwal filmowy zaprasza na „Długie opóźnienie”.',
      'Cztery godziny. Myślałem, że to film dokumentalny.',
    ],
  ],
  [at.NATURAL_HISTORY_MUSEUM]: [
    ['Muzeum ROM. Szkielet w holu to płetwal błękitny.', 'Myślałem, że to ostatni z kolejki.'],
  ],
  [at.BUCKINGHAM_PALACE]: [
    [
      'Casa Loma. Zamek o dziewięćdziesięciu ośmiu pokojach.',
      'Właścicielowi zabrakło na opłaty i musiał się wyprowadzić. Całe Toronto.',
    ],
  ],
  [at.SOMERSET_HOUSE]: [
    ['Harbourfront. Lodowisko jest otwarte.', 'Rolba to jedyny pojazd w mieście, który jeździ według rozkładu.'],
  ],
  [at.MILE_END]: [
    ['Stara Gorzelnia. Prosimy uważać na bruk.', 'Jedenaście ślubów dziennie, a zdjęcie wszędzie to samo.'],
  ],
  [at.WESTMINSTER]: [
    ['Stary Ratusz. Prosimy ustawić zegarki według wieży.', 'Ustawiłem. Byłem w pracy przed czasem. O tydzień.'],
  ],
  [at.TOWER_BRIDGE]: [['Most Cherry Street jest podniesiony, bo płynie statek.', 'Statek przepłynął we wtorek.']],
  [at.TOWER_HILL]: [['Fort York. Oblężony od 1813 roku.', 'Przez deweloperów.']],
  [at.ST_PAULS]: [['SkyDome. Stadion ma już nowszą nazwę.', 'Tak? Nikt nic nie wspominał.']],
  [at.BANK]: [['Bay Street. Giełda jest już zamknięta.', 'Winda też.']],
  [at.LIVERPOOL_STREET]: [
    ['Eglinton. Nowa linia jest już otwarta.', 'Kiedy zaczynali kopać, urodził mi się syn. Dziś się goli.'],
  ],
  [at.WATERLOO]: [
    ['Lunapark Ex. Przy diabelskim młynie sprzedają smażone masło.', 'Jeden kęs i czuć, że lato się kończy.'],
  ],
  [at.BOND_STREET]: [
    ['Yorkville. Prosimy nie opierać się o sportowe samochody.', 'Kupiłem tu kiedyś kawę. Jeszcze ją spłacam.'],
  ],
  [at.BATTERSEA]: [['Elektrownia Hearn. Pusta, z bardzo wysokim kominem.', 'Ktoś ma na nią pomysł. Zawsze ktoś ma.']],
  [at.HOLBORN]: [['Osgoode Hall. Tę bramę zbudowano, żeby nie wchodziły krowy.', 'No, prawie się udało.']],
};

/** The guest is always a character, so `{mate:…|…}` may agree with them. */
const sofa: Show['sofa'] = [
  [
    '{Mate.voc}, jak {mate:ocenia pan|ocenia pani} dzisiejsze aresztowanie?',
    'Cztery gwiazdki. Trochę się na nie czekało.',
  ],
  ['Gdzie doszło do zatrzymania podejrzanego?', '{Where}. Też czekał na tramwaj.'],
  ['Czy szop był punktualny?', 'Był przed czasem. Nikt nie wiedział, co robić.'],
  ['Co powiedział podejrzany?', 'Zapytał, czy przesiadka jest jeszcze ważna.'],
  ['Czy {mate:poleciłby pan|poleciłaby pani} ten pościg znajomym?', 'Tylko tym z samochodem.'],
  ['Czy nasze znaki były pomocne?', 'Znaleźliśmy jeden. Wskazywał ścianę.'],
  ['Czy w skrzynce na skargi i wnioski coś jest?', 'On. Mieszka tam.'],
  ['Prosimy podać przyczynę opóźnienia.', 'Szop.'],
  ['Po czym go poznać?', 'Mył łapy w mojej kawie.'],
  ['Rada dla pasażerów?', 'Torbę z babeczkami wiążcie na dwa supły.'],
];

const standBy: Show['standBy'] = {
  title: 'Zjazd do zajezdni',
  notes: [
    'Przepraszamy za utrudnienia. Szop nie przeprasza.',
    'Detektywów odwiozą do domu autobusy zastępcze. Kiedyś.',
    'Ostatnio widziano go w tramwaju, więc daleko nie zajechał.',
    'Prosimy zajrzeć do zielonego kubła. A potem sprawdzić, kto trzyma pokrywę.',
    'Dziękujemy za cierpliwość. Zużyliśmy już całą.',
    'Pościg zostanie wznowiony za dwie minuty. Czas ten może ulec zmianie.',
  ],
};

export const transit: Show = {
  live: 'UWAGA',
  host: 'Megafon',
  foil: 'Gord',
  channel: 'Komunikaty na stacji',
  sofaTitle: 'Ankieta satysfakcji pasażera',
  sofa,
  standBy,
  script,
  places,
};
