import * as at from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Stop } from '../facts';
import { uncapital } from '../grammar';
import type { Wording } from '../wording';
import { type Declined, definite, type Genus } from './cases';

const landmarks: Record<number, string> = {
  [at.REGENTS_PARK]: 'Regent’s Park',
  [at.MARYLEBONE]: 'Marylebone',
  [at.BAKER_STREET]: 'Baker Street',
  [at.CAMDEN_MARKET]: 'Camden Market',
  [at.KINGS_CROSS]: 'King’s Cross',
  [at.NOTTING_HILL]: 'Notting Hill',
  [at.HYDE_PARK]: 'Hyde Park',
  [at.OXFORD_CIRCUS]: 'Oxford Circus',
  [at.CHINATOWN]: 'Chinatown',
  [at.PICCADILLY_CIRCUS]: 'Piccadilly Circus',
  [at.TRAFALGAR_SQUARE]: 'Trafalgar Square',
  [at.COVENT_GARDEN]: 'Covent Garden',
  [at.LEICESTER_SQUARE]: 'Leicester Square',
  [at.NATURAL_HISTORY_MUSEUM]: 'Naturkundemuseum',
  [at.BUCKINGHAM_PALACE]: 'Buckingham-Palast',
  [at.SOMERSET_HOUSE]: 'Somerset House',
  [at.MILE_END]: 'Mile End',
  [at.WESTMINSTER]: 'Westminster',
  [at.TOWER_BRIDGE]: 'Tower Bridge',
  [at.TOWER_HILL]: 'Tower Hill',
  [at.ST_PAULS]: 'St Paul’s',
  [at.BANK]: 'Bank',
  [at.LIVERPOOL_STREET]: 'Liverpool Street',
  [at.WATERLOO]: 'Waterloo',
  [at.BOND_STREET]: 'Bond Street',
  [at.BATTERSEA]: 'Battersea',
  [at.HOLBORN]: 'Holborn',
};

/** Toronto is another city, so London's landmarks have local ones standing in their places. */
const toronto: Record<number, string> = {
  [at.REGENTS_PARK]: 'High Park',
  [at.MARYLEBONE]: 'Danforth Avenue',
  [at.BAKER_STREET]: 'Mirvish Village',
  [at.CAMDEN_MARKET]: 'Kensington Market',
  [at.KINGS_CROSS]: 'Union Station',
  [at.NOTTING_HILL]: 'Cabbagetown',
  [at.HYDE_PARK]: 'Centre Island',
  [at.OXFORD_CIRCUS]: 'Yonge & Bloor',
  [at.CHINATOWN]: 'Chinatown',
  [at.PICCADILLY_CIRCUS]: 'Sankofa Square',
  [at.TRAFALGAR_SQUARE]: 'Nathan Phillips Square',
  [at.COVENT_GARDEN]: 'St. Lawrence Market',
  [at.LEICESTER_SQUARE]: 'King Street West',
  [at.NATURAL_HISTORY_MUSEUM]: 'Royal Ontario Museum',
  [at.BUCKINGHAM_PALACE]: 'Casa Loma',
  [at.SOMERSET_HOUSE]: 'Harbourfront',
  [at.MILE_END]: 'Distillery District',
  [at.WESTMINSTER]: 'Altes Rathaus',
  [at.TOWER_BRIDGE]: 'Cherry Street Bridge',
  [at.TOWER_HILL]: 'Fort York',
  [at.ST_PAULS]: 'SkyDome',
  [at.BANK]: 'Bay Street',
  [at.LIVERPOOL_STREET]: 'Eglinton Station',
  [at.WATERLOO]: 'Exhibition Place',
  [at.BOND_STREET]: 'Yorkville',
  [at.BATTERSEA]: 'Kraftwerk Hearn',
  [at.HOLBORN]: 'Osgoode Hall',
};

const landmarksIn = (theme: ThemeName) => (theme === 'toronto' ? toronto : landmarks);

export const cityOf = (theme: ThemeName) => (theme === 'toronto' ? 'Toronto' : 'London');

/** By the district each stop is drawn in, so the City gets bankers and Soho gets jazz. */
const streets: Wording['places']['streets'] = {
  city: {
    100: 'Geldsackgasse',
    103: 'Am Groschengrab',
    110: 'Aktentaschenweg',
    112: 'Dispogasse',
    113: 'Am Kleingedruckten',
    114: 'Amtsschimmelweg',
    116: 'Durchschlagstraße',
    117: 'Stempelkissenweg',
    124: 'Sparschweinplatz',
    125: 'Tresorstraße',
    126: 'Soll-und-Haben-Weg',
    127: 'Mittagspausenweg',
    130: 'Melonenhof',
    131: 'Unter den Schirmen',
    132: 'Zum Verlorenen Penny',
    133: 'Kleingeldgasse',
    134: 'Platzscheckplatz',
    138: 'Dividendenallee',
    139: 'Warteschlangenweg',
    141: 'Zum Diebesgut',
    152: 'Zur Falschen Schlange',
    155: 'Nadelstreifenweg',
    156: 'Spesenritterweg',
    157: 'Am Fass ohne Boden',
    169: 'Goldeselgasse',
  },
  soho: {
    39: 'Saxofonstraße',
    40: 'Posaunengasse',
    41: 'Taktlosenweg',
    49: 'Neonröhrengasse',
    50: 'Flackerweg',
    51: 'Wackelkontaktweg',
    52: 'Zugabestraße',
    53: 'Am Letzten Vorhang',
    54: 'Lampenfiebergasse',
    55: 'Jazzkellergasse',
    65: 'Paukenschlagweg',
    66: 'Blockflötenweg',
    68: 'Kontrabasshof',
    69: 'Zur Ersten Geige',
    71: 'Flüstertütengasse',
    81: 'Zylinderplatz',
    82: 'Steppschuhstieg',
    83: 'Inkognitostraße',
    84: 'Langfingergasse',
    85: 'Klebebartgasse',
    86: 'Schnurrbarthof',
    101: 'Zur Dönerdämmerung',
    105: 'Zum Letzten Bus',
  },
  kensington: {
    43: 'Pudelparade',
    44: 'Corgiallee',
    57: 'Hochnasenplatz',
    58: 'Zum Kleinen Finger',
    60: 'Gurkenhäppchenweg',
    61: 'Am Brot ohne Rinde',
    73: 'Zum Hüstelnden Butler',
    74: 'Monokelstraße',
    75: 'Ersatzbutlerweg',
    76: 'Silberlöffelgasse',
    77: 'Teelöffelzeile',
    78: 'Häkeldeckchenweg',
    80: 'Teegebäckring',
    92: 'Krocketallee',
    94: 'Halstuchgasse',
    95: 'Rüschengasse',
    96: 'Fossilienstraße',
    97: 'Nicht-anfassen-Weg',
    98: 'Andenkengasse',
    99: 'Marmorkuchenweg',
    109: 'Mopsfidelgasse',
    120: 'Chauffeurshof',
    121: 'Buchsbaumallee',
    122: 'Zum Eitlen Pfau',
    123: 'Milch-zuerst-Weg',
    137: 'Tee-zuerst-Weg',
  },
  east: {
    72: 'Klapperkistenweg',
    90: 'Lastergasse',
    91: 'Keine-Fragen-Gasse',
    106: 'Marktschreiergasse',
    107: 'Rollmopsweg',
    119: 'Aalglattgasse',
    129: 'Brecheisenstraße',
    135: 'Fersengeldstraße',
    136: 'Nebelhornweg',
    142: 'Ringelhemdgasse',
    143: 'Dietrichstraße',
    158: 'Zum Geklauten Rad',
    160: 'Alibistraße',
    161: 'Zum Wackligen Alibi',
    162: 'Franzbrötchenweg',
    171: 'Seepockenweg',
    172: 'Zum Rostigen Anker',
    173: 'Quietschstiefelweg',
    174: 'Zur Motzigen Möwe',
    175: 'Waschküchenweg',
  },
  southbank: {
    144: 'Nieselgasse',
    145: 'Immernochnieselweg',
    146: 'Pfützenstraße',
    147: 'Zur Tiefen Pfütze',
    148: 'Gummistiefelweg',
    149: 'Zum Nassen Socken',
    150: 'Am Schirmfriedhof',
    151: 'Heiter-bis-wolkig-Weg',
    154: 'An der Bahnsteigkante',
    163: 'Verspätungsstraße',
    164: 'Herbstlaubgasse',
    166: 'Signalstörungsweg',
    167: 'Am Falschen Gleis',
    168: 'Zum Kalten Tee',
    170: 'Teesatzgasse',
    176: 'Taubenparade',
    177: 'Zur Dicken Taube',
    178: 'Ruckediguweg',
    179: 'Zur Taubenrache',
    180: 'Pommesgasse',
    181: 'Matschpommesweg',
    182: 'Tropfeisgasse',
    183: 'Zuckerwattenweg',
    184: 'Puddingstraße',
    186: 'Keksstraße',
    187: 'Eintunkgasse',
    188: 'Kekskrümelweg',
    189: 'Wackelradweg',
    190: 'Rollbrettberg',
    191: 'Heftpflasterstraße',
    193: 'Wonderwall-Eck',
    194: 'Tauziehkai',
    195: 'Pantomimenstraße',
    196: 'Schweigeminutenweg',
    197: 'Zur Unsichtbaren Wand',
    198: 'Danebengreifweg',
    200: 'Pausensektstraße',
  },
  north: {
    5: 'Zucchinistraße',
    6: 'Riesenzucchiniweg',
    7: 'Geschenkzucchiniweg',
    8: 'Pinguinparade',
    9: 'Zum Entlaufenen Otter',
    15: 'Hausbootweg',
    16: 'Tuckergasse',
    17: 'Kompostwinkel',
    18: 'Zum Spuckenden Lama',
    19: 'Giraffenhalsweg',
    20: 'Bananenschalenweg',
    25: 'Sicherheitsnadelweg',
    26: 'Hawaiihemdgasse',
    27: 'Dudelsackgasse',
    28: 'Ohrstöpselstraße',
    29: 'Gardinenguckerweg',
    30: 'Gartenzwergzeile',
    31: 'Zur Wütenden Gans',
    32: 'Quietscheentenweg',
    42: 'Zum Vermissten Zwerg',
    45: 'Brot-von-gestern-Weg',
    56: 'Siebenlebengasse',
  },
  bloomsbury: {
    2: 'Fußnotenstraße',
    4: 'Mahngebührenweg',
    10: 'Strichpunktstraße',
    11: 'Kommagasse',
    12: 'Punktumgasse',
    21: 'Zur Falschen Fährte',
    22: 'Plötzlichgasse',
    23: 'Fortsetzung-folgt-Weg',
    24: 'Gärtner-war’s-Gasse',
    33: 'Lupenhof',
    34: 'Tintenklecksgasse',
    35: 'Cordsakkoweg',
    36: 'Pst-Straße',
    37: 'Pssssst-Gasse',
    38: 'Bücherwurmweg',
    47: 'Indizienstraße',
    48: 'Heiße-Spur-Gasse',
    63: 'Holperreimweg',
    64: 'Reim-dich-Gasse',
  },
};

const LONDON: Readonly<Record<number, string>> = Object.assign({}, ...Object.values(streets));

interface NameParts {
  first: readonly string[];
  last: readonly string[];
}

/** The two lengths share no factor, so walking both lists at once names 200 stops without a repeat. */
const PARTS: Record<Exclude<ThemeName, 'classic'>, NameParts> = {
  'harry-potter': {
    first: [
      'Kessel',
      'Mondschein',
      'Krötenschleim',
      'Molch',
      'Eulenpost',
      'Kerzen',
      'Besen',
      'Fledermaus',
      'Spinnweben',
      'Zaubertrank',
      'Zauberstab',
      'Schrumpfkopf',
      'Hexen',
      'Katzen',
      'Raben',
      'Kelch',
      'Umhang',
      'Rätsel',
      'Runen',
      'Alraunen',
      'Irrlicht',
      'Distel',
      'Drachen',
      'Kürbis',
      'Warzen',
    ],
    last: ['gasse', 'winkel', 'weg', 'steig', 'hof', 'straße', 'treppe', 'berg'],
  },
  barbie: {
    first: [
      'Glitzer',
      'Flamingo',
      'Pailletten',
      'Brause',
      'Kaugummi',
      'Sonnenschein',
      'Rollschuh',
      'Lolli',
      'Schleifen',
      'Disco',
      'Funkel',
      'Marshmallow',
      'Törtchen',
      'Palmen',
      'Abendrot',
      'Pompon',
      'Regenbogen',
      'Muschel',
      'Milchshake',
      'Seestern',
      'Pfirsich',
      'Stöckelschuh',
      'Popcorn',
      'Tagtraum',
      'Konfetti',
    ],
    last: ['allee', 'ring', 'weg', 'parade', 'platz', 'straße', 'strand', 'meile'],
  },
  'hunger-games': {
    first: [
      'Spotttölpel',
      'Nachtriegel',
      'Primel',
      'Tesserastein',
      'Füllhorn',
      'Tribut',
      'Sieger',
      'Glut',
      'Schnattertölpel',
      'Erntetag',
      'Sponsoren',
      'Fallschirm',
      'Spielmacher',
      'Weißrosen',
      'Friedenswächter',
      'Schwarzmarkt',
      'Kohlen',
      'Jägerwespen',
      'Dreizack',
      'Schlingen',
      'Löwenzahn',
      'Perücken',
      'Lammeintopf',
      'Streitwagen',
      'Zuckerwürfel',
    ],
    last: ['allee', 'zeile', 'ring', 'platz', 'hof', 'straße', 'treppe', 'weg'],
  },
  toronto: {
    first: [
      'Waschbären',
      'Pudelmützen',
      'Ahornsirup',
      'Umleitungs',
      'Schluchten',
      'Schlagloch',
      'Eistaucher',
      'Zweidollar',
      'Eiszapfen',
      'Baukran',
      'Heizpilz',
      'Blockhütten',
      'Speckbrötchen',
      'Bratensoßen',
      'Schneematsch',
      'Kanu',
      'Eishockey',
      'Entschuldigungs',
      'Schneeschaufel',
      'Torwart',
      'Ordnungsamts',
      'Fäustlings',
      'Parka',
      'Curling',
      'Biber',
    ],
    last: ['straße', 'allee', 'ring', 'weg', 'gasse', 'platz', 'steig', 'hof'],
  },
};

function street(node: number, theme: ThemeName): string {
  if (theme === 'classic') return LONDON[node] ?? `Kreuzung #${node}`;
  const { first, last } = PARTS[theme];
  return `${first[node % first.length]}${last[node % last.length]}`;
}

/** Everything a sentence can want from a place, each with its preposition or article: "in der", "zur", "von der". */
interface PlaceForms extends Declined {
  in: string;
  zu: string;
  von: string;
}

function forms(name: string, preposition: string, genus: Genus): PlaceForms {
  const [zu, von] = genus === 'f' ? ['zur', 'von der'] : ['zum', 'vom'];
  return { ...definite(genus, name), in: `${preposition} ${name}`, zu: `${zu} ${name}`, von: `${von} ${name}` };
}

/** Whole districts and islands have no article: "in Chinatown, nach Chinatown", "auf Centre Island". */
const district = (name: string, preposition = 'in'): PlaceForms => ({
  der: name,
  den: name,
  dem: name,
  in: `${preposition} ${name}`,
  zu: `nach ${name}`,
  von: `von ${name}`,
});

type Grammar = readonly [preposition: string, genus: Genus, noun?: string];

const LANDMARK_GRAMMAR: Readonly<Record<number, Grammar>> = {
  [at.REGENTS_PARK]: ['im', 'm'],
  [at.BAKER_STREET]: ['in der', 'f'],
  [at.CAMDEN_MARKET]: ['auf dem', 'm'],
  [at.KINGS_CROSS]: ['am', 'm', 'Bahnhof'],
  [at.HYDE_PARK]: ['im', 'm'],
  [at.OXFORD_CIRCUS]: ['am', 'm'],
  [at.PICCADILLY_CIRCUS]: ['am', 'm'],
  [at.TRAFALGAR_SQUARE]: ['am', 'm'],
  [at.LEICESTER_SQUARE]: ['am', 'm'],
  [at.NATURAL_HISTORY_MUSEUM]: ['am', 'n'],
  [at.BUCKINGHAM_PALACE]: ['am', 'm'],
  [at.SOMERSET_HOUSE]: ['am', 'n'],
  [at.TOWER_BRIDGE]: ['auf der', 'f'],
  [at.TOWER_HILL]: ['am', 'm'],
  [at.ST_PAULS]: ['an der', 'f', 'Kathedrale'],
  [at.BANK]: ['an der', 'f', 'Station'],
  [at.LIVERPOOL_STREET]: ['in der', 'f'],
  [at.WATERLOO]: ['am', 'm', 'Bahnhof'],
  [at.BOND_STREET]: ['in der', 'f'],
};

const TORONTO_GRAMMAR: Readonly<Record<number, Grammar>> = {
  [at.REGENTS_PARK]: ['im', 'm'],
  [at.MARYLEBONE]: ['auf der', 'f'],
  [at.KINGS_CROSS]: ['an der', 'f'],
  [at.OXFORD_CIRCUS]: ['an der', 'f', 'Kreuzung'],
  [at.PICCADILLY_CIRCUS]: ['am', 'm'],
  [at.TRAFALGAR_SQUARE]: ['am', 'm'],
  [at.COVENT_GARDEN]: ['auf dem', 'm'],
  [at.LEICESTER_SQUARE]: ['in der', 'f'],
  [at.NATURAL_HISTORY_MUSEUM]: ['am', 'n'],
  [at.BUCKINGHAM_PALACE]: ['am', 'n', 'Schloss'],
  [at.SOMERSET_HOUSE]: ['an der', 'f'],
  [at.MILE_END]: ['im', 'm'],
  [at.TOWER_BRIDGE]: ['auf der', 'f'],
  [at.TOWER_HILL]: ['am', 'n'],
  [at.ST_PAULS]: ['am', 'm'],
  [at.BANK]: ['in der', 'f'],
  [at.LIVERPOOL_STREET]: ['an der', 'f'],
  [at.WATERLOO]: ['am', 'm'],
  [at.BATTERSEA]: ['am', 'n'],
  [at.HOLBORN]: ['an der', 'f'],
};

const grammarIn = (theme: ThemeName) => (theme === 'toronto' ? TORONTO_GRAMMAR : LANDMARK_GRAMMAR);

/** Names that change or need another preposition than the tables give them. */
const TORONTO_FORMS: Readonly<Record<number, PlaceForms>> = {
  [at.HYDE_PARK]: district('Centre Island', 'auf'),
  [at.WESTMINSTER]: {
    ...definite('n', 'Alte Rathaus'),
    dem: 'dem Alten Rathaus',
    in: 'am Alten Rathaus',
    zu: 'zum Alten Rathaus',
    von: 'vom Alten Rathaus',
  },
};

const KINDS: readonly (readonly [RegExp, ...Grammar])[] = [
  [/(gasse|straße|zeile|allee)$/i, 'in der', 'f'],
  [/(parade|meile|treppe)$/i, 'auf der', 'f'],
  [/(weg|hof|winkel)$/i, 'im', 'm'],
  [/(platz|ring|berg|kai|steig|stieg|strand)$/i, 'am', 'm'],
  [/eck$/i, 'am', 'n'],
];

function streetForms(name: string): PlaceForms {
  // "Zum Nassen Socken" brings its own article, and as a subject it needs "Straße" in front.
  const [, opening, rest] = /^(Am|Zum|An der|Zur) (.+)$/.exec(name) ?? [];
  if (opening) {
    const feminine = opening === 'An der' || opening === 'Zur';
    const own = forms(rest, feminine ? 'an der' : 'am', feminine ? 'f' : 'm');
    return { ...own, der: `die Straße ${name}`, den: `die Straße ${name}` };
  }
  const [, preposition, genus] = KINDS.find(([ending]) => ending.test(name)) ?? [];
  if (preposition && genus) return forms(name, preposition, genus);
  if (name.startsWith('Kreuzung')) return forms(name, 'an der', 'f');
  return { ...forms(`Straße ${name}`, '', 'f'), in: uncapital(name) };
}

export const nameOf = ({ node, theme }: Stop): string => landmarksIn(theme)[node] ?? street(node, theme);

export function placeForms(stop: Stop): PlaceForms {
  const { node, theme } = stop;
  const name = nameOf(stop);
  if (!landmarksIn(theme)[node]) return streetForms(name);
  if (theme === 'toronto' && TORONTO_FORMS[node]) return TORONTO_FORMS[node];
  const [preposition, genus, noun] = grammarIn(theme)[node] ?? [];
  if (!preposition || !genus) return district(name);
  return forms(noun ? `${noun} ${name}` : name, preposition, genus);
}

/** A street's name needs its number beside it, or nobody could find it on the board. */
const numbered = ({ node, theme }: Stop, text: string) => (landmarksIn(theme)[node] ? text : `${text} #${node}`);

export const boardForms = (stop: Stop): PlaceForms => {
  const { der, den, dem, in: where, zu, von } = placeForms(stop);
  return {
    der: numbered(stop, der),
    den: numbered(stop, den),
    dem: numbered(stop, dem),
    in: numbered(stop, where),
    zu: numbered(stop, zu),
    von: numbered(stop, von),
  };
};

export const labelOf = (stop: Stop): string => numbered(stop, nameOf(stop));
export const whereIs = (stop: Stop): string => placeForms(stop).in;
export const whereOnTheBoard = (stop: Stop): string => boardForms(stop).in;

export const places: Wording['places'] = {
  landmarks,
  landmarksIn,
  streets,
  street,
  number: (node) => `#${node}`,
  labelOf,
  whereIs,
  whereOnTheBoard,
};
