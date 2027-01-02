import type { ThemeName } from '../../core/theme-registry';
import type { Wording } from '../wording';
import { count } from './numbers';

const ranks: Wording['career']['ranks'] = {
  detective: [
    { title: 'Posterunkowy', remark: 'Na stanie: jeden gwizdek i jedna mapa.' },
    { title: 'Młodszy detektyw', remark: 'Dostaje notes. A nawet ołówek.' },
    { title: 'Sierżant', remark: 'Parzy herbatę. Zakłada kajdanki.' },
    { title: 'Inspektor', remark: 'Ma długi płaszcz i przeczucie.' },
    { title: 'Nadinspektor', remark: 'Pracuje w pojedynkę. W pięć osób.' },
    { title: 'Superintendent', remark: 'Większe biurko. Herbata ta sama, zimna.' },
    { title: 'Komendant', remark: 'Mówi „zamknąć mosty” i mosty się zamykają.' },
    { title: 'Zastępca szefa Yardu', remark: 'Wie, gdzie wczoraj była każda taksówka.' },
    { title: 'Szef Scotland Yardu', remark: 'Londyn śpi, bo ty nie śpisz.' },
  ],
  fugitive: [
    { title: 'Kieszonkowiec', remark: 'Zawsze wie, która godzina. Z twojego zegarka.' },
    { title: 'Gapowicz', remark: 'Wisi metru jednego pensa.' },
    { title: 'Włamywacz-dachowiec', remark: 'Zawsze spada na cztery łapy.' },
    { title: 'Kasiarz', remark: 'Umie słuchać. Zwłaszcza sejfów.' },
    { title: 'Mistrz ucieczek', remark: 'Nigdy nie czeka na resztę.' },
    { title: 'Mistrz kamuflażu', remark: 'Możliwe, że ten plakat to też przebranie.' },
    { title: 'Jubiler Korony', remark: 'Klejnoty? Wzięte tylko do czyszczenia.' },
    { title: 'Wróg publiczny nr\u00a01', remark: 'Nie podchodzić. I tak się nie uda.' },
    { title: 'Duch Londynu', remark: 'Żadne zdjęcie nigdy nie wyszło.' },
  ],
};

const themedTitles: Wording['career']['themedTitles'] = {
  'harry-potter': {
    detective: [
      'Prefekt',
      'Kandydat na aurora',
      'Auror',
      'Starszy auror',
      'Łowca czarnoksiężników',
      'Szef aurorów',
      'Szef Prawa Czarodziejów',
      'Starszy podsekretarz',
      'Minister magii',
    ],
    fugitive: [
      'Zwędzacz różdżek',
      'Złodziej mioteł',
      'Przemytnik eliksirów',
      'Bywalec Nokturnu',
      'Włamywacz od Gringotta',
      'Tajny animag',
      'Zbieg z Azkabanu',
      'Niepożądany nr\u00a01',
      'Duch z Nokturnu',
    ],
  },
  barbie: {
    detective: [
      'Patrol plażowy',
      'Młodszy tropiciel',
      'Supertropiciel',
      'Inspektor stylu',
      'Kapitan Poszlaka',
      'Szef brokatu',
      'Komendant blasku',
      'Dyrekcja Domu Marzeń',
      'Szef wszystkich szefów',
    ],
    fugitive: [
      'Gość bez zaproszenia',
      'Amator cudzych okularów',
      'Brokatowy bandyta',
      'Postrach garderoby',
      'Zbieg z wybiegu',
      'Królowa przebrań',
      'Kolekcjoner tiar',
      'Zabójczy szyk',
      'Różowa Zjawa',
    ],
  },
  'hunger-games': {
    detective: [
      'Trybut z dożynek',
      'Rekrut',
      'Sojusznik',
      'Strzelec wyborowy',
      'Zwycięzca igrzysk',
      'Mentor',
      'Dowódca oddziału',
      'Komendant rebeliantów',
      'Kosogłos',
    ],
    fugitive: [
      'Intruz na bankiecie',
      'Złodziej astragali',
      'Naciągacz sponsorów',
      'Zbiegły Strażnik Pokoju',
      'Stylista na gigancie',
      'Główny organizator igrzysk',
      'Mistrz ceremonii',
      'Wróg dystryktów',
      'Duch Kapitolu',
    ],
  },
  toronto: {
    detective: [
      'Zbieracz żetonów',
      'Młodszy kontroler',
      'Badacz opóźnień',
      'Detektyw peronowy',
      'Specjalista od przesiadek',
      'Weteran nocnych linii',
      'Główny szopolog',
      'Strażnik rozkładu jazdy',
      'Burmistrz linii 501',
    ],
    fugitive: [
      'Uchylacz pokryw',
      'Pasażer bez biletu',
      'Włamywacz do kubłów',
      'Dziki lokator strychu',
      'Baron z szopy',
      'Król kompostu',
      'Postrach ogródków',
      'Utrapienie miasta nr\u00a01',
      'Duch z Queen Street',
    ],
  },
};

const issuers: Wording['career']['issuers'] = {
  classic: 'Scotland Yard',
  'harry-potter': 'Ministerstwo Magii',
  barbie: 'Centrala Domu Marzeń',
  'hunger-games': 'Dowództwo 13. Dystryktu',
  toronto: 'Straż Szopia',
};

const POUNDS = { one: 'funt', few: 'funty', many: 'funtów', other: 'funta' };
const GALLEONS = { one: 'galeon', few: 'galeony', many: 'galeonów', other: 'galeona' };
const DOLLARS = { one: 'dolar', few: 'dolary', many: 'dolarów', other: 'dolara' };

const CURRENCY: Partial<Record<ThemeName, typeof POUNDS>> = { 'harry-potter': GALLEONS, toronto: DOLLARS };

export const career: Wording['career'] = {
  honors: {
    overview: 'Rangi i rekordy',
    awards: 'Osiągnięcia',
    allWorlds: 'Wszystkie światy',
    shared: 'Obie rangi są wspólne dla pięciu światów. Poniższe rekordy zależą od wyboru świata.',
    legacy: 'Starsze gry bez przypisanego świata widać tylko w opcji „Wszystkie światy”.',
    path: 'Rangi i nagrody',
    streak: 'Obecna seria zwycięstw',
    highScore: 'Najwięcej punktów w grze',
    pinHelp: 'Zdobądź odznakę i przypnij ją do swojego portretu na tym urządzeniu.',
    wear: 'Przypnij',
    remove: 'Odepnij',
    unlocked: 'Zdobyta odznaka',
    record: 'Rekord osobisty',
    first: 'Wygraj grę w tym świecie.',
    versatile: 'Podwójny agent',
    versatileGoal: 'Wygraj po obu stronach.',
    chain: 'Zwycięska trójka',
    chainGoal: 'Wygraj trzy gry z rzędu.',
    hard: 'Wbrew szansom',
    hardGoal: 'Wygraj na trudnym poziomie.',
    inspector: 'Tarcza inspektora',
    inspectorGoal: 'Zdobądź 350 punktów jako detektyw.',
    all: 'Obieżyświat',
    allGoal: 'Wygraj we wszystkich pięciu światach.',
  },

  ranks,
  themedTitles,
  issuers,
  reward: (amount, theme) => count(amount, CURRENCY[theme] ?? POUNDS),
  atTheYard: (title) => `W Scotland Yardzie: ${title}`,
};
