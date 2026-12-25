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
  peacekeeper: { name: 'Biel Strażnika Pokoju', line: 'Jeden z dziesięciu tysięcy. Powodzenia w szukaniu.' },
  gamemaker: {
    name: 'Fiolet organizatora',
    line: 'Naciska guzik. Zwala na pogodę.',
    how: 'Zostań gapowiczem. Pociąg do Kapitolu jest darmowy tylko raz.',
  },
  stylist: {
    name: 'Ostatni krzyk Kapitolu',
    line: 'Niebieskie włosy, złote rzęsy. W tym tłumie to kamuflaż.',
    how: 'Zostań kasiarzem. Nikt szybciej nie otwiera szafy.',
  },
  victor: {
    name: 'Korona zwycięzcy',
    line: 'Wygrał raz. Od tamtej pory odcina kupony.',
    how: 'Zdobądź medal „Zniknąć przed świtem”. Zwycięzcą zostaje ten, kto doczeka świtu.',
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
