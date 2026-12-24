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
  witch: { name: 'Szata na północ', line: 'Miotła jest na czarną godzinę. I do kątów.' },
  pink: { name: 'Ucieczka w różu', line: 'Nie możesz się ukryć? Dobierz dodatki.' },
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
  disguisesNote: 'Widzisz je tylko ty. Dla detektywów to zawsze trencz.',
  vehicles: 'Pojazdy',
  fleet: 'Twoja flota do ucieczek',
  garage: { taxi: 'Taksówki', bus: 'Autobusy', underground: 'Metro', river: 'Rzeka' },
  fleetNote: 'Jeżdżą po ulicach, gdy grasz Misterem X. Detektywi dostają zwykłe.',
};

export const wardrobe: Wording['wardrobe'] = { outfits, vehicles, room };
