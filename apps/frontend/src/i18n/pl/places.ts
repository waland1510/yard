import * as at from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Stop } from '../facts';
import type { Wording } from '../wording';

interface PlaceForms {
  name: string;
  /** "na ulicy Kieszonkowców" */
  where: string;
  /** "na ulicę Kieszonkowców" */
  to: string;
  /** "z ulicy Kieszonkowców" */
  from: string;
  /** After "niedaleko" and "od". */
  gen: string;
}

const upon = (name: string): PlaceForms => ({
  name,
  where: `na ${name}`,
  to: `na ${name}`,
  from: `z ${name}`,
  gen: name,
});
const inside = (name: string, gen = name, loc = gen): PlaceForms => ({
  name,
  where: `w ${loc}`,
  to: `do ${gen}`,
  from: `z ${gen}`,
  gen,
});

const LANDMARKS: Readonly<Record<number, PlaceForms>> = {
  [at.REGENTS_PARK]: inside('Regent’s Park', 'Regent’s Parku'),
  [at.MARYLEBONE]: inside('Marylebone'),
  [at.BAKER_STREET]: upon('Baker Street'),
  [at.CAMDEN_MARKET]: upon('Camden Market'),
  [at.KINGS_CROSS]: upon('King’s Cross'),
  [at.NOTTING_HILL]: inside('Notting Hill'),
  [at.HYDE_PARK]: inside('Hyde Park', 'Hyde Parku'),
  [at.OXFORD_CIRCUS]: upon('Oxford Circus'),
  [at.CHINATOWN]: inside('Chinatown'),
  [at.PICCADILLY_CIRCUS]: upon('Piccadilly Circus'),
  [at.TRAFALGAR_SQUARE]: upon('Trafalgar Square'),
  [at.COVENT_GARDEN]: inside('Covent Garden'),
  [at.LEICESTER_SQUARE]: upon('Leicester Square'),
  [at.NATURAL_HISTORY_MUSEUM]: inside('Muzeum Historii Naturalnej'),
  [at.BUCKINGHAM_PALACE]: {
    name: 'Pałac Buckingham',
    where: 'pod Pałacem Buckingham',
    to: 'pod Pałac Buckingham',
    from: 'spod Pałacu Buckingham',
    gen: 'Pałacu Buckingham',
  },
  [at.SOMERSET_HOUSE]: inside('Somerset House'),
  [at.MILE_END]: upon('Mile End'),
  [at.WESTMINSTER]: inside('Westminster', 'Westminsteru', 'Westminsterze'),
  [at.TOWER_BRIDGE]: upon('Tower Bridge'),
  [at.TOWER_HILL]: upon('Tower Hill'),
  [at.ST_PAULS]: {
    name: 'Katedra św. Pawła',
    where: 'pod Katedrą Świętego Pawła',
    to: 'pod Katedrę Świętego Pawła',
    from: 'spod Katedry Świętego Pawła',
    gen: 'Katedry Świętego Pawła',
  },
  [at.BANK]: {
    name: 'Bank Anglii',
    where: 'pod Bankiem Anglii',
    to: 'pod Bank Anglii',
    from: 'spod Banku Anglii',
    gen: 'Banku Anglii',
  },
  [at.LIVERPOOL_STREET]: upon('Liverpool Street'),
  [at.WATERLOO]: upon('Waterloo'),
  [at.BOND_STREET]: upon('Bond Street'),
  [at.BATTERSEA]: inside('Battersea'),
  [at.HOLBORN]: inside('Holborn'),
};

const TORONTO: Readonly<Record<number, PlaceForms>> = {
  [at.REGENTS_PARK]: inside('High Park', 'High Parku'),
  [at.MARYLEBONE]: upon('Danforth'),
  [at.BAKER_STREET]: inside('Mirvish Village'),
  [at.CAMDEN_MARKET]: upon('Kensington Market'),
  [at.KINGS_CROSS]: upon('Union Station'),
  [at.NOTTING_HILL]: inside('Cabbagetown'),
  [at.HYDE_PARK]: upon('Centre Island'),
  [at.OXFORD_CIRCUS]: {
    name: 'Yonge i Bloor',
    where: 'na rogu Yonge i Bloor',
    to: 'na róg Yonge i Bloor',
    from: 'z rogu Yonge i Bloor',
    gen: 'rogu Yonge i Bloor',
  },
  [at.CHINATOWN]: inside('Chinatown'),
  [at.PICCADILLY_CIRCUS]: upon('Sankofa Square'),
  [at.TRAFALGAR_SQUARE]: upon('Nathan Phillips Square'),
  [at.COVENT_GARDEN]: upon('St. Lawrence Market'),
  [at.LEICESTER_SQUARE]: upon('King West'),
  [at.NATURAL_HISTORY_MUSEUM]: inside('Muzeum ROM'),
  [at.BUCKINGHAM_PALACE]: inside('Casa Loma'),
  [at.SOMERSET_HOUSE]: upon('Harbourfront'),
  [at.MILE_END]: {
    name: 'Stara Gorzelnia',
    where: 'w Starej Gorzelni',
    to: 'do Starej Gorzelni',
    from: 'ze Starej Gorzelni',
    gen: 'Starej Gorzelni',
  },
  [at.WESTMINSTER]: {
    name: 'Stary Ratusz',
    where: 'pod Starym Ratuszem',
    to: 'pod Stary Ratusz',
    from: 'spod Starego Ratusza',
    gen: 'Starego Ratusza',
  },
  [at.TOWER_BRIDGE]: {
    name: 'Most Cherry Street',
    where: 'na Moście Cherry Street',
    to: 'na Most Cherry Street',
    from: 'z Mostu Cherry Street',
    gen: 'Mostu Cherry Street',
  },
  [at.TOWER_HILL]: inside('Fort York', 'Fortu York', 'Forcie York'),
  [at.ST_PAULS]: upon('SkyDome'),
  [at.BANK]: upon('Bay Street'),
  [at.LIVERPOOL_STREET]: {
    name: 'Eglinton',
    where: 'na stacji Eglinton',
    to: 'na stację Eglinton',
    from: 'ze stacji Eglinton',
    gen: 'stacji Eglinton',
  },
  [at.WATERLOO]: inside('Lunapark Ex', 'Lunaparku Ex'),
  [at.BOND_STREET]: inside('Yorkville'),
  [at.BATTERSEA]: {
    name: 'Elektrownia Hearn',
    where: 'pod Elektrownią Hearn',
    to: 'pod Elektrownię Hearn',
    from: 'spod Elektrowni Hearn',
    gen: 'Elektrowni Hearn',
  },
  [at.HOLBORN]: {
    name: 'Osgoode Hall',
    where: 'pod Osgoode Hall',
    to: 'pod Osgoode Hall',
    from: 'spod Osgoode Hall',
    gen: 'Osgoode Hall',
  },
};

const formsIn = (theme: ThemeName) => (theme === 'toronto' ? TORONTO : LANDMARKS);

const namesOf = (forms: Readonly<Record<number, PlaceForms>>): Record<number, string> =>
  Object.fromEntries(Object.entries(forms).map(([node, { name }]) => [node, name]));

const landmarks = namesOf(LANDMARKS);
const torontoLandmarks = namesOf(TORONTO);

/**
 * Every name opens with one of KINDS, which declines, and goes on with words that never change:
 * a genitive or a set phrase, not an adjective such as "Krótka".
 */
const streets: Wording['places']['streets'] = {
  city: {
    100: 'ul. Grubych Portfeli',
    103: 'ul. Dwóch Pensów',
    110: 'Aleja Teczek',
    112: 'Zaułek Debetu',
    113: 'ul. Drobnego Druku',
    114: 'ul. Okienka Obok',
    116: 'ul. Trzech Kopii',
    117: 'ul. Świętej Pieczątki',
    124: 'Plac Świnki Skarbonki',
    125: 'Zaułek Kasiarzy',
    126: 'ul. Winien i Ma',
    127: 'ul. Obiadu do Piątej',
    130: 'Skwer Meloników',
    131: 'ul. Pod Parasolem',
    132: 'Plac Zgubionego Pensa',
    133: 'Zaułek Drobniaków',
    134: 'ul. Czeku bez Pokrycia',
    138: 'Aleja Dywidendy',
    139: 'ul. Pan Tu Nie Stał',
    141: 'Zaułek Pełnego Wora',
    152: 'ul. Nie Tej Kolejki',
    155: 'Pasaż Prążków',
    156: 'ul. Na Koszt Firmy',
    157: 'Nabrzeże Utopionej Kasy',
    169: 'Plac Złotych Jajek',
  },
  soho: {
    39: 'ul. Smutnego Saksofonu',
    40: 'Zakręt Puzonisty',
    41: 'Zaułek Obok Rytmu',
    49: 'ul. Mrugającego Neonu',
    50: 'Zaułek Zwarcia',
    51: 'ul. Spalonej Żarówki',
    52: 'ul. Trzech Bisów',
    53: 'Pasaż Ostatnich Ukłonów',
    54: 'Zaułek Dublera',
    55: 'ul. Całego Tego Jazzu',
    65: 'ul. Cymbałów',
    66: 'ul. Fałszywej Nuty',
    68: 'Podwórko Kontrabasu',
    69: 'ul. Drugich Skrzypiec',
    71: 'Zaułek Suflera',
    81: 'ul. Królika z Kapelusza',
    82: 'ul. Dwóch Lewych Nóg',
    83: 'ul. Przebierańców',
    84: 'ul. Kieszonkowców',
    85: 'ul. Sztucznej Brody',
    86: 'Zaułek Krzywego Wąsa',
    101: 'ul. Nocnego Kebaba',
    105: 'ul. Ostatniego Autobusu',
  },
  kensington: {
    43: 'Promenada Pudli',
    44: 'Aleja Krótkich Łapek',
    57: 'Plac Ą i Ę',
    58: 'ul. Odgiętego Paluszka',
    60: 'ul. Kanapki z Ogórkiem',
    61: 'ul. Bułki przez Bibułkę',
    73: 'ul. Dyskretnego Kaszlu',
    74: 'Aleja Monokla',
    75: 'ul. Zapasowego Lokaja',
    76: 'ul. W Czepku Urodzonych',
    77: 'Plac Trzech Łyżeczek',
    78: 'ul. Babcinej Serwetki',
    80: 'ul. Ostatniego Ciastka',
    92: 'Aleja Krokieta',
    94: 'ul. Fularów',
    95: 'ul. Urażonej Falbanki',
    96: 'ul. Starej Skamieliny',
    97: 'ul. Proszę Nie Dotykać',
    98: 'ul. Magnesu na Lodówkę',
    99: 'ul. Babki Piaskowej',
    109: 'Aleja Psów z Rodowodem',
    120: 'Podwórko Szofera',
    121: 'Skwer Równego Żywopłotu',
    122: 'Skwer Dumnego Pawia',
    123: 'ul. Najpierw Dżem',
    137: 'ul. Najpierw Śmietanka',
  },
  east: {
    72: 'ul. Cofniętego Licznika',
    90: 'ul. Spadło z Ciężarówki',
    91: 'Zaułek bez Pytań',
    106: 'ul. Nówka Nieśmigana',
    107: 'ul. Śledzia w Gazecie',
    119: 'Zaułek Zimnych Nóżek',
    129: 'ul. Łomu i Latarki',
    135: 'ul. Nogi za Pas',
    136: 'ul. Zachrypniętej Syreny',
    142: 'ul. Koszulki w Paski',
    143: 'Zaułek Wytrycha',
    158: 'ul. Cudzego Roweru',
    160: 'ul. Żelaznego Alibi',
    161: 'ul. Byłem u Mamy',
    162: 'ul. Lepkich Palców',
    171: 'Nabrzeże Dziurawej Łajby',
    172: 'ul. Zardzewiałej Kotwicy',
    173: 'ul. Mokrego Buta',
    174: 'Nabrzeże Wrednej Mewy',
    175: 'ul. Mgły jak Mleko',
  },
  southbank: {
    144: 'ul. Mżawki',
    145: 'ul. Nadal Mży',
    146: 'ul. Kałuży',
    147: 'ul. Głębszej Kałuży',
    148: 'Plac Kaloszy',
    149: 'ul. Mokrej Skarpety',
    150: 'Cmentarz Parasoli',
    151: 'Plac Przejaśnień',
    154: 'ul. Uwaga na Odstęp',
    163: 'Peron Opóźnień',
    164: 'ul. Liści na Torach',
    166: 'ul. Awarii Semafora',
    167: 'Peron Pomyłek',
    168: 'ul. Zimnej Herbaty',
    170: 'ul. Drugiego Parzenia',
    176: 'Promenada Gołębi',
    177: 'ul. Grubego Gołębia',
    178: 'ul. Bezczelnego Gołębia',
    179: 'Zaułek Zemsty Gołębia',
    180: 'ul. Upuszczonej Frytki',
    181: 'ul. Sflaczałej Frytki',
    182: 'ul. Topniejących Lodów',
    183: 'Promenada Waty Cukrowej',
    184: 'ul. Budyniu z Kożuchem',
    186: 'ul. Herbatników',
    187: 'ul. Maczania w Herbacie',
    188: 'Zaułek Ciastka na Dnie',
    189: 'ul. Bez Trzymanki',
    190: 'Wzgórze Deskorolki',
    191: 'ul. Zdartego Kolana',
    193: 'Róg Ulicznego Grajka',
    194: 'Nabrzeże Mokrej Liny',
    195: 'Plac Mima',
    196: 'ul. Milczącego Mima',
    197: 'ul. Niewidzialnej Szyby',
    198: 'Zakręt Żonglera',
    200: 'ul. Antraktu',
  },
  north: {
    5: 'ul. Kabaczka',
    6: 'ul. Dużego Kabaczka',
    7: 'Plac Kabaczka z Medalem',
    8: 'Promenada Pingwinów',
    9: 'ul. Zbiegłej Wydry',
    15: 'Nabrzeże Wąskiej Barki',
    16: 'ul. Bez Pośpiechu',
    17: 'Zakątek Kompostu',
    18: 'ul. Plującej Lamy',
    19: 'Aleja Szyi Żyrafy',
    20: 'ul. Skórki od Banana',
    25: 'ul. Agrafki',
    26: 'ul. Krzykliwych Koszul',
    27: 'ul. Dudziarza',
    28: 'ul. Zatyczek do Uszu',
    29: 'ul. Zza Firanki',
    30: 'Aleja Krasnali',
    31: 'ul. Wściekłej Gęsi',
    32: 'ul. Kaczki na Gigancie',
    42: 'Zaułek bez Krasnala',
    45: 'ul. Wczorajszych Bułek',
    56: 'ul. Siedmiu Żyć',
  },
  bloomsbury: {
    2: 'ul. Przypisu Dolnego',
    4: 'ul. Oddam Jutro',
    10: 'ul. Średnika',
    11: 'ul. Zbędnego Przecinka',
    12: 'Plac Kropki nad I',
    21: 'ul. Fałszywego Tropu',
    22: 'Rondo Zwrotów Akcji',
    23: 'Wzgórze Wielokropka',
    24: 'ul. Zabił Kamerdyner',
    33: 'Zaułek Lupy',
    34: 'ul. Kleksa',
    35: 'ul. Łat na Łokciach',
    36: 'ul. Palca na Ustach',
    37: 'ul. Głośnego Ciii',
    38: 'Aleja Moli Książkowych',
    47: 'ul. Poszlaki',
    48: 'ul. Niezbitych Dowodów',
    63: 'ul. Kiepskiego Wiersza',
    64: 'ul. Rymów Częstochowskich',
  },
};

const LONDON: Readonly<Record<number, string>> = Object.assign({}, ...Object.values(streets));

interface NameParts {
  kinds: readonly string[];
  names: readonly string[];
}

/** The two lengths share no factor, so walking both lists at once names 200 stops without a repeat. */
const PARTS: Record<Exclude<ThemeName, 'classic'>, NameParts> = {
  'harry-potter': {
    kinds: ['ul.', 'Zaułek', 'Pasaż', 'Wzgórze', 'Dziedziniec', 'Plac', 'Skwer', 'Podwórko'],
    names: [
      'Pękniętego Kotła',
      'Pełni Księżyca',
      'Muchomorów',
      'Oka Traszki',
      'Sowiej Poczty',
      'Kapiącej Świecy',
      'Starej Miotły',
      'Nietoperza',
      'Pajęczyn',
      'Eliksirów',
      'Różdżkarzy',
      'Krzywego Komina',
      'Klątwy',
      'Czarnego Kota',
      'Kruka',
      'Pucharu',
      'Peleryny',
      'Zagadki',
      'Księgi Zaklęć',
      'Mandragory',
      'Lampionów',
      'Ostu',
      'Smoka',
      'Dyni',
      'Kurzajki',
    ],
  },
  barbie: {
    kinds: ['Aleja', 'Bulwar', 'Zaułek', 'Promenada', 'Plac', 'ul.', 'Plaża', 'Deptak'],
    names: [
      'Iskierek',
      'Flamingów',
      'Cekinów',
      'Oranżady',
      'Gumy Balonowej',
      'Słoneczka',
      'Wrotek',
      'Lizaków',
      'Kokardek',
      'Kuli Dyskotekowej',
      'Brokatu',
      'Pianek',
      'Babeczek',
      'Palm',
      'Zachodu Słońca',
      'Pomponów',
      'Tęczy',
      'Muszelek',
      'Szejków',
      'Rozgwiazd',
      'Brzoskwiń',
      'Szpilek',
      'Popcornu',
      'Snów na Jawie',
      'Konfetti',
    ],
  },
  'hunger-games': {
    kinds: ['Aleja', 'ul.', 'Plac', 'Róg', 'Bulwar', 'Zaułek', 'Rondo', 'Skwer'],
    names: [
      'Kosogłosa',
      'Łykołaków',
      'Prymulki',
      'Astragali',
      'Obfitości',
      'Trybutów',
      'Zwycięzców',
      'Igrania z Ogniem',
      'Głoskułek',
      'Dożynek',
      'Sponsorów',
      'Spadochronu',
      'Organizatorów',
      'Białej Róży',
      'Strażników Pokoju',
      'Ćwieka',
      'Złożyska',
      'Łąki',
      'Trójzębu',
      'Sideł',
      'Dmuchawców',
      'Areny',
      'Hymnu',
      'Rydwanów',
      'Przypalonego Chleba',
    ],
  },
  toronto: {
    kinds: ['ul.', 'Aleja', 'Zakręt', 'Skwer', 'Zaułek', 'Bulwar', 'Rondo', 'Podwórko'],
    names: [
      'Szopa Pracza',
      'Czapki z Pomponem',
      'Syropu Klonowego',
      'Wiecznego Objazdu',
      'Wąwozu',
      'Dziury w Jezdni',
      'Jednego Dolara',
      'Dwóch Dolarów',
      'Sopla',
      'Kawalerki za Milion',
      'Ogródka Piwnego',
      'Domku nad Jeziorem',
      'Bekonu w Bułce',
      'Frytek z Sosem',
      'Śnieżnej Brei',
      'Kanu',
      'Krążka',
      'Przepraszam',
      'Łopaty do Śniegu',
      'Bramkarza',
      'Paragrafu',
      'Jednej Rękawiczki',
      'Kurtki po Kolana',
      'Curlingu',
      'Zapracowanego Bobra',
    ],
  },
};

const KINDS: Readonly<Record<string, Omit<PlaceForms, 'name'>>> = {
  'ul.': { where: 'na ulicy', to: 'na ulicę', from: 'z ulicy', gen: 'ulicy' },
  Aleja: { where: 'w Alei', to: 'na Aleję', from: 'z Alei', gen: 'Alei' },
  Bulwar: { where: 'na Bulwarze', to: 'na Bulwar', from: 'z Bulwaru', gen: 'Bulwaru' },
  Cmentarz: { where: 'na Cmentarzu', to: 'na Cmentarz', from: 'z Cmentarza', gen: 'Cmentarza' },
  Deptak: { where: 'na Deptaku', to: 'na Deptak', from: 'z Deptaka', gen: 'Deptaka' },
  Dziedziniec: { where: 'na Dziedzińcu', to: 'na Dziedziniec', from: 'z Dziedzińca', gen: 'Dziedzińca' },
  Nabrzeże: { where: 'na Nabrzeżu', to: 'na Nabrzeże', from: 'z Nabrzeża', gen: 'Nabrzeża' },
  Pasaż: { where: 'w Pasażu', to: 'do Pasażu', from: 'z Pasażu', gen: 'Pasażu' },
  Peron: { where: 'na Peronie', to: 'na Peron', from: 'z Peronu', gen: 'Peronu' },
  Plac: { where: 'na Placu', to: 'na Plac', from: 'z Placu', gen: 'Placu' },
  Plaża: { where: 'na Plaży', to: 'na Plażę', from: 'z Plaży', gen: 'Plaży' },
  Podwórko: { where: 'na Podwórku', to: 'na Podwórko', from: 'z Podwórka', gen: 'Podwórka' },
  Promenada: { where: 'na Promenadzie', to: 'na Promenadę', from: 'z Promenady', gen: 'Promenady' },
  Rondo: { where: 'na Rondzie', to: 'na Rondo', from: 'z Ronda', gen: 'Ronda' },
  Róg: { where: 'na Rogu', to: 'na Róg', from: 'z Rogu', gen: 'Rogu' },
  Skrzyżowanie: {
    where: 'na Skrzyżowaniu',
    to: 'na Skrzyżowanie',
    from: 'ze Skrzyżowania',
    gen: 'Skrzyżowania',
  },
  Skwer: { where: 'na Skwerze', to: 'na Skwer', from: 'ze Skweru', gen: 'Skweru' },
  Wzgórze: { where: 'na Wzgórzu', to: 'na Wzgórze', from: 'ze Wzgórza', gen: 'Wzgórza' },
  Zakątek: { where: 'w Zakątku', to: 'do Zakątka', from: 'z Zakątka', gen: 'Zakątka' },
  Zakręt: { where: 'na Zakręcie', to: 'na Zakręt', from: 'z Zakrętu', gen: 'Zakrętu' },
  Zaułek: { where: 'w Zaułku', to: 'do Zaułka', from: 'z Zaułka', gen: 'Zaułka' },
};

function street(node: number, theme: ThemeName): string {
  if (theme === 'classic') return LONDON[node] ?? `Skrzyżowanie #${node}`;
  const { kinds, names } = PARTS[theme];
  return `${kinds[node % kinds.length]} ${names[node % names.length]}`;
}

export function placeForms({ node, theme }: Stop): PlaceForms {
  const landmark = formsIn(theme)[node];
  if (landmark) return landmark;
  const name = street(node, theme);
  const [kind] = name.split(' ');
  const rest = name.slice(kind.length);
  const { where, to, from, gen } = KINDS[kind];
  return { name, where: where + rest, to: to + rest, from: from + rest, gen: gen + rest };
}

/** The same with a street's number, without which nobody could find it on the board. */
export function boardForms(stop: Stop): PlaceForms {
  const forms = placeForms(stop);
  if (formsIn(stop.theme)[stop.node]) return forms;
  const numbered = (text: string) => `${text} #${stop.node}`;
  return {
    name: numbered(forms.name),
    where: numbered(forms.where),
    to: numbered(forms.to),
    from: numbered(forms.from),
    gen: numbered(forms.gen),
  };
}

export const nameOf = (stop: Stop): string => placeForms(stop).name;
export const labelOf = (stop: Stop): string => boardForms(stop).name;
export const whereIs = (stop: Stop): string => placeForms(stop).where;
export const whereOnTheBoard = (stop: Stop): string => boardForms(stop).where;

export const places: Wording['places'] = {
  landmarks,
  landmarksIn: (theme) => (theme === 'toronto' ? torontoLandmarks : landmarks),
  streets,
  street,
  number: (node) => `#${node}`,
  labelOf,
  whereIs,
  whereOnTheBoard,
};
