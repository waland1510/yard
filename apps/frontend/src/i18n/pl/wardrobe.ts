import type { Wording } from '../wording';
import { declined } from './people';
import { themes } from './themes';

const outfits: Wording['wardrobe']['outfits'] = {
  trench: { name: 'Trencz', line: 'Kołnierz postawiony. W teczce cudze papiery.' },
  tourist: { name: 'Zagubiony turysta', line: 'Pyta detektywów o drogę. Idzie w drugą stronę.' },
  jogger: {
    name: 'Nocny biegacz',
    line: 'Nikt nie zatrzymuje kogoś, kto akurat robi życiówkę.',
    how: 'Zostań gapowiczem. Biegnie, bo nie zapłacił.',
  },
  sweep: {
    name: 'Kominiarz',
    line: 'Wychodzi dachem. Przechodnie łapią się za guziki.',
    how: 'Zostań włamywaczem-dachowcem. Wciąż wpadają na siebie na tych samych dachach.',
  },
  gent: {
    name: 'Dżentelmen z City',
    line: 'Pod melonikiem mniejszy melonik.',
    how: 'Zdobądź medal „O włos”. Uwaga na wąsy.',
  },
  pearly: {
    name: 'Król Guzików',
    line: 'Cztery tysiące guzików i żaden nie umie być cicho.',
    how: 'Zostań mistrzem ucieczek. Tyle właśnie trwa przyszywanie guzików.',
  },
  beefeater: {
    name: 'Strażnik z Tower',
    line: 'Co noc liczy klejnoty koronne. Co noc o jeden mniej.',
    how: 'Zostań Jubilerem Korony. W Tower nie sprawdzają referencji.',
  },
  'phone-box': {
    name: 'Budka telefoniczna',
    line: 'Stoi nieruchomo, dopóki nie skończysz rozmawiać.',
    how: 'Zdobądź medal „Duch”. Na budkę nikt nie patrzy dwa razy.',
  },
  snowman: {
    name: 'Bałwan',
    line: 'Bez zarzutu do wpół do jedenastej. Potem wychodzi słońce.',
    how: 'Wykonaj „Miasto w światełkach”, zimową misję w Londynie. Marchewka we własnym zakresie.',
  },
  tulip: {
    name: 'Tulipan w doniczce',
    line: 'Stoi tam, gdzie go postawią. Ktoś go ciągle podlewa.',
    how: 'Wykonaj „Sezon na pyłki”, wiosenną misję w Londynie. Uwaga na pszczoły.',
  },
  'ice-cream': {
    name: 'Dwie gałki',
    line: 'Lodów nikt nie goni. Po lody stoi się w kolejce.',
    how: 'Wykonaj „Truskawki ze śmietaną”, letnią misję w Londynie. Trzymaj się cienia.',
  },
  bedsheet: {
    name: 'Duch z hotelu',
    line: 'Jedno prześcieradło, dwie dziury, zero wyobraźni. Działa za każdym razem.',
    how: 'Wykonaj „Spacer z duchami”, jesienną misję w Londynie. Hotel prosi o zwrot prześcieradła.',
  },
  'dark-robes': { name: 'Najczarniejsza szata', line: 'Śmieje się z własnych żartów. Nikt nie pyta, z których.' },
  witch: { name: 'Szata na północ', line: 'Miotła jest na czarną godzinę. I do kątów.' },
  prisoner: {
    name: 'Zeszłoroczne paski',
    line: 'Opuszcza wyspę bez wymeldowania.',
    how: 'Zostań gapowiczem. Za łódź też nikt nie zapłacił.',
  },
  seeker: {
    name: 'Rezerwowy szukający',
    line: 'Łapie wszystko, co małe i błyszczy. Czasem nawet na meczu.',
    how: 'Zostań kasiarzem. W obu fachach liczą się palce.',
  },
  armour: {
    name: 'Zbroja z korytarza',
    line: 'Stoi tak od wieków. Skrzypi tylko raz.',
    how: 'Zdobądź medal „Wycieczka objazdowa”. W każdym zamku zmieści się jeszcze jedna.',
  },
  stage: { name: 'Na bis', line: 'Prosto ze sceny. Na przebranie zabrakło czasu.' },
  pink: { name: 'Ucieczka w różu', line: 'Nie możesz się ukryć? Dobierz dodatki.' },
  roller: {
    name: 'Disco na wrotkach',
    line: 'Osiem kółek, zero hamulców.',
    how: 'Zostań gapowiczem. Na wrotki nie trzeba biletu.',
  },
  astronaut: {
    name: 'Różowy kosmos',
    line: 'Mały krok dla człowieka. Potem już tylko biegiem.',
    how: 'Zostań kasiarzem. Hełm zamyka się jak sejf.',
  },
  flamingo: {
    name: 'Impreza na basenie',
    line: 'Flaming nic nie widział.',
    how: 'Zdobądź medal „Podwójne kłopoty”. Połowa dla ciebie, połowa dla flaminga.',
  },
  president: { name: 'Prezydencka biel', line: 'Świeża róża w butonierce. Nie pytaj, co zagłusza.' },
  usher: { name: 'Pożyczony bileter', line: 'Biel i złoto, prosto z kosza na pranie z napisem XXL.' },
  'grand-wig': {
    name: 'Peruka z pierwszego rzędu',
    line: 'Przy takiej peruce nikt nie patrzy na brodę.',
    how: 'Zostań gapowiczem. Peruka potrzebuje osobnego miejsca.',
  },
  candelabra: {
    name: 'Ozdoba stołu',
    line: 'Trzy świece. Jedna zawsze poddaje się pierwsza.',
    how: 'Zostań kasiarzem. Sala bankietowa miała zaskakująco porządny zamek.',
  },
  weathercock: {
    name: 'Kurek z wieży ratusza',
    line: 'Zawsze wie, skąd wieje wiatr.',
    how: 'Zdobądź medal „Zniknąć przed świtem”. O świcie na dachu brakowało koguta.',
  },
  commuter: { name: 'Zwykły pasażer', line: 'Płaszcz, teczka, ogon. Proszę się rozejść.' },
  goalie: { name: 'Bramkarz z treningu', line: 'Maskę zakłada na maskę.' },
  inspector: {
    name: 'Inspektor w odblaskach',
    line: 'Nosi plik papierów. Żadne drzwi w mieście nie odważyły się o nic zapytać.',
    how: 'Zostań gapowiczem. Tego, kto sprawdza bilety, nikt nie sprawdza.',
  },
  'green-bin': {
    name: 'Zielony kubeł',
    line: 'Wywóz w środę. Znika już we wtorek.',
    how: 'Zostań kasiarzem. Sejf to nic, prawdziwym wyzwaniem jest pokrywa.',
  },
  stacked: {
    name: 'Trzech w płaszczu',
    line: 'Górny mówi. Dolny chodzi. Środkowy żałuje.',
    how: 'Zdobądź medal „Wycieczka objazdowa”. Mapę da się unieść tylko we trzech.',
  },
  'four-coats': {
    name: 'Cztery kurtki',
    line: 'Gotowy na styczeń. Ręce opuści dopiero w kwietniu.',
    how: 'Wykonaj „Łyżwy we własnym zakresie”, zimową misję w Toronto. Ubierz się na cebulkę. Całą.',
  },
  'cherry-tree': {
    name: 'Wiśnia w kwiatach',
    line: 'Cztery tysiące osób zrobiło mu zdjęcie. Trzeba było sprzedawać bilety.',
    how: 'Wykonaj „Pełny rozkwit”, wiosenną misję w Toronto. Ptaszek w zestawie.',
  },
  'traffic-cone': {
    name: 'Pachołek drogowy',
    line: 'Jedenaście tygodni na jednym rogu. Nikt nie zapytał dlaczego.',
    how: 'Wykonaj „Sezon na remonty”, letnią misję w Toronto. Kiedyś się skończy.',
  },
  pumpkin: {
    name: 'Dynia',
    line: 'Środek wyjadł osobiście. Zrobiłby to jeszcze raz.',
    how: 'Wykonaj „Zapasy na zimę”, jesienną misję w Toronto. Świeczkę trzymaj z dala od ogona.',
  },
};

const vehicles: Wording['wardrobe']['vehicles'] = {
  standard: {
    taxi: { name: 'Żółta taksówka', line: 'Łatwo ją zatrzymać. Łatwo ją opisać policji.' },
    bus: { name: 'Czerwony autobus', line: 'Zaraz przyjadą trzy naraz.' },
    underground: { name: 'Nowoczesna stacja', line: 'Uwaga na odstęp. I na kieszenie.' },
    river: { name: 'Tramwaj wodny', line: 'Zdąża na niego tylko Mister X.' },
  },
  black: { name: 'Czarna taksówka', line: 'Zna skrót. Dłuższy.' },
  jack: {
    name: 'Taksówka z Union Jackiem',
    line: 'Wtapia się w tłum na królewskich ślubach.',
    how: 'Zostań sierżantem. Do belek dodają flagę.',
  },
  wartime: {
    name: 'Autobus wojenny',
    line: 'Światła zgaszone, szyby zaklejone, spóźnienie jak zwykle.',
    how: 'Zostań inspektorem. Czeka na jakiegoś od 1941 roku.',
  },
  christmas: {
    name: 'Autobus świąteczny',
    line: 'Wszystkie lampki działają. Nikt nie może znaleźć dzwonka.',
    how: 'Zdobądź medal „Praca zespołowa”. Ktoś musi trzymać drabinę.',
  },
  steam: {
    name: 'Stacja z epoki pary',
    line: 'Otwarta w 1863 roku. Dym jeszcze nie zdążył wyjść.',
    how: 'Zostań młodszym detektywem. Nowi zaczynają od samego dołu.',
  },
  barge: {
    name: 'Barka królewska',
    line: 'Potrzeba ośmiu wioślarzy. Masz teczkę.',
    how: 'Zdobądź medal „Szczur rzeczny”. Szczury podróżują pierwszą klasą.',
  },
};

const room: Wording['wardrobe']['room'] = {
  title: 'Garderoba',
  close: 'Zamknij garderobę',
  worlds: 'Świat',
  world: (theme) => (theme === 'classic' ? 'Londyn' : themes[theme].name),
  inUse: 'W użyciu',
  owned: 'Twoje',
  locked: 'Jeszcze nie twoje',
  disguises: 'Przebrania',
  disguisesFor: (culprit) => `Przebrania dla ${declined(culprit).gen}`,
  disguisesNote: 'Widzisz je tylko ty. Detektywi zawsze widzą to pierwsze.',
  vehicles: 'Pojazdy',
  fleet: 'Twoja flota do ucieczek',
  garage: { taxi: 'Taksówki', bus: 'Autobusy', underground: 'Metro', river: 'Rzeka' },
  fleetNote: 'Jeżdżą po ulicach, gdy grasz Misterem X. Detektywi dostają zwykłe.',
};

export const wardrobe: Wording['wardrobe'] = { outfits, vehicles, room };
