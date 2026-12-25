import * as at from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Stop, Words } from '../facts';
import { uncapital } from '../grammar';
import type { Wording } from '../wording';
import { de, slots } from './grammar';

const landmarks: Wording['places']['landmarks'] = {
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
  [at.NATURAL_HISTORY_MUSEUM]: 'Musée d’histoire naturelle',
  [at.BUCKINGHAM_PALACE]: 'Palais de Buckingham',
  [at.SOMERSET_HOUSE]: 'Somerset House',
  [at.MILE_END]: 'Mile End',
  [at.WESTMINSTER]: 'Westminster',
  [at.TOWER_BRIDGE]: 'Tower Bridge',
  [at.TOWER_HILL]: 'Tower Hill',
  [at.ST_PAULS]: 'Cathédrale Saint-Paul',
  [at.BANK]: 'Bank',
  [at.LIVERPOOL_STREET]: 'Liverpool Street',
  [at.WATERLOO]: 'Waterloo',
  [at.BOND_STREET]: 'Bond Street',
  [at.BATTERSEA]: 'Battersea',
  [at.HOLBORN]: 'Holborn',
};

const toronto: Wording['places']['landmarks'] = {
  [at.REGENTS_PARK]: 'High Park',
  [at.MARYLEBONE]: 'Avenue Danforth',
  [at.BAKER_STREET]: 'Mirvish Village',
  [at.CAMDEN_MARKET]: 'Kensington Market',
  [at.KINGS_CROSS]: 'Union Station',
  [at.NOTTING_HILL]: 'Cabbagetown',
  [at.HYDE_PARK]: 'Centre Island',
  [at.OXFORD_CIRCUS]: 'Yonge-Bloor',
  [at.CHINATOWN]: 'Chinatown',
  [at.PICCADILLY_CIRCUS]: 'Sankofa Square',
  [at.TRAFALGAR_SQUARE]: 'Nathan Phillips Square',
  [at.COVENT_GARDEN]: 'Marché St. Lawrence',
  [at.LEICESTER_SQUARE]: 'King West',
  [at.NATURAL_HISTORY_MUSEUM]: 'Musée royal de l’Ontario',
  [at.BUCKINGHAM_PALACE]: 'Casa Loma',
  [at.SOMERSET_HOUSE]: 'Harbourfront',
  [at.MILE_END]: 'Distillery District',
  [at.WESTMINSTER]: 'Ancien hôtel de ville',
  [at.TOWER_BRIDGE]: 'Pont de Cherry Street',
  [at.TOWER_HILL]: 'Fort York',
  [at.ST_PAULS]: 'SkyDome',
  [at.BANK]: 'Bay Street',
  [at.LIVERPOOL_STREET]: 'Station Eglinton',
  [at.WATERLOO]: 'Expo',
  [at.BOND_STREET]: 'Yorkville',
  [at.BATTERSEA]: 'Centrale Hearn',
  [at.HOLBORN]: 'Osgoode Hall',
};

const landmarksIn = (theme: ThemeName) => (theme === 'toronto' ? toronto : landmarks);

const streets: Wording['places']['streets'] = {
  city: {
    100: 'Rue des Gros-Sous',
    103: 'Rue Pas-un-Radis',
    110: 'Rue de la Mallette',
    112: 'Impasse du Découvert',
    113: 'Rue des Petites-Lignes',
    114: 'Rue de la Paperasse',
    116: 'Rue En-Trois-Exemplaires',
    117: 'Rue du Coup-de-Tampon',
    124: 'Place de la Tirelire',
    125: 'Rue du Coffre-Fort',
    126: 'Rue des Bons-Comptes',
    127: 'Rue du Déjeuner-d’Affaires',
    130: 'Cour du Chapeau-Melon',
    131: 'Rue des Bottes-de-Cuir',
    132: 'Cour du Sou-Perdu',
    133: 'Rue de la Petite-Monnaie',
    134: 'Rue du Chèque-en-Bois',
    138: 'Avenue des Dividendes',
    139: 'Rue de la File-d’Attente',
    141: 'Rue du Magot',
    152: 'Rue de la Mauvaise-File',
    155: 'Rue Costard-Cravate',
    156: 'Rue de la Note-de-Frais',
    157: 'Quai des Fonds-Perdus',
    169: 'Rue du Parachute-Doré',
  },
  soho: {
    39: 'Rue du Saxo-Fêlé',
    40: 'Rue de la Coulisse',
    41: 'Impasse du Contretemps',
    49: 'Rue du Néon',
    50: 'Rue du Néon-qui-Cligne',
    51: 'Rue de l’Ampoule-Grillée',
    52: 'Rue du Troisième-Rappel',
    53: 'Rue du Rideau-Coincé',
    54: 'Rue de la Doublure',
    55: 'Rue du Trou-de-Mémoire',
    65: 'Rue du Coup-de-Cymbale',
    66: 'Rue du Mirliton',
    68: 'Cour de la Contrebasse',
    69: 'Rue du Violon-d’Ingres',
    71: 'Passage du Souffleur',
    81: 'Rue du Haut-de-Forme',
    82: 'Rue des Claquettes',
    83: 'Rue Ni-Vu-Ni-Connu',
    84: 'Rue du Vide-Poches',
    85: 'Rue des Postiches',
    86: 'Passage de la Moustache',
    101: 'Rue du Kebab-de-Minuit',
    105: 'Rue du Dernier-Métro',
  },
  kensington: {
    43: 'Avenue du Caniche-Royal',
    44: 'Rue du Corgi-en-Chef',
    57: 'Place du Baise-Main',
    58: 'Rue du Petit-Doigt-Levé',
    60: 'Rue du Concombre-Masqué',
    61: 'Rue du Pain-sans-Croûte',
    73: 'Rue Madame-est-Servie',
    74: 'Rue du Monocle-Embué',
    75: 'Rue du Second-Majordome',
    76: 'Rue de l’Argenterie',
    77: 'Rue de la Petite-Cuillère',
    78: 'Rue du Napperon',
    80: 'Rue du Scone-Tiède',
    92: 'Allée du Croquet',
    94: 'Rue de la Lavallière',
    95: 'Rue du Froufrou',
    96: 'Rue des Vieux-Fossiles',
    97: 'Rue Défense-de-Toucher',
    98: 'Rue du Porte-Clés',
    99: 'Rue du Cake-au-Citron',
    109: 'Rue du Chien-à-sa-Mémère',
    120: 'Cour du Chauffeur',
    121: 'Allée du Buis-Frisé',
    122: 'Allée du Paon-Satisfait',
    123: 'Rue du Pain-au-Chocolat',
    137: 'Rue de la Chocolatine',
  },
  east: {
    72: 'Rue du Moteur-Trafiqué',
    90: 'Rue Tombé-du-Camion',
    91: 'Rue Bouche-Cousue',
    106: 'Rue de la Sauvette',
    107: 'Rue du Bulot-Mayo',
    119: 'Rue Anguille-sous-Roche',
    129: 'Rue du Pied-de-Biche',
    135: 'Rue de l’Escampette',
    136: 'Rue de la Corne-de-Brume',
    142: 'Rue de la Marinière',
    143: 'Rue du Passe-Partout',
    158: 'Rue du Vélo-Volé',
    160: 'Rue de l’Alibi',
    161: 'Rue de l’Alibi-Bancal',
    162: 'Rue des Doigts-Collants',
    171: 'Quai des Bigorneaux',
    172: 'Quai de l’Ancre-Rouillée',
    173: 'Rue de la Botte-Trempée',
    174: 'Quai de la Mouette-Râleuse',
    175: 'Quai des Brumes',
  },
  southbank: {
    144: 'Rue du Crachin',
    145: 'Rue Encore-du-Crachin',
    146: 'Rue de la Flaque',
    147: 'Rue de la Flaque-sans-Fond',
    148: 'Rue du Ciré-Jaune',
    149: 'Rue Chaussette-Mouillée',
    150: 'Cimetière des Parapluies',
    151: 'Rue de l’Éclaircie',
    154: 'Rue Attention-à-la-Marche',
    163: 'Rue du Léger-Retard',
    164: 'Rue des Feuilles-Mortes',
    166: 'Rue du Bagage-Oublié',
    167: 'Quai d’en Face',
    168: 'Rue du Thé-Froid',
    170: 'Rue du Thé-Trop-Infusé',
    176: 'Avenue des Pigeons',
    177: 'Rue du Gros-Pigeon',
    178: 'Rue du Pigeon-Arrogant',
    179: 'Rue du Pigeon-Vengeur',
    180: 'Rue de la Frite-Tombée',
    181: 'Rue de la Frite-Molle',
    182: 'Rue du Cornet-Renversé',
    183: 'Rue de la Barbe-à-Papa',
    184: 'Rue de la Crème-Anglaise',
    186: 'Rue du Petit-Beurre',
    187: 'Rue du Biscuit-Trempé',
    188: 'Rue du Biscuit-Naufragé',
    189: 'Rue du Vélo-sans-Freins',
    190: 'Rue du Casse-Cou',
    191: 'Rue du Genou-Écorché',
    193: 'Rue de la Fausse-Note',
    194: 'Quai de la Corde-Raide',
    195: 'Rue du Mime',
    196: 'Rue du Mime-Bavard',
    197: 'Rue du Mur-Invisible',
    198: 'Rue du Jongleur-Distrait',
    200: 'Rue de l’Entracte',
  },
  north: {
    5: 'Rue de la Courgette',
    6: 'Rue de la Courgette-Géante',
    7: 'Rue de la Courgette-d’Or',
    8: 'Allée des Manchots',
    9: 'Rue de la Loutre-en-Fuite',
    15: 'Quai de la Péniche',
    16: 'Quai du Père-Peinard',
    17: 'Rue du Compost',
    18: 'Rue du Lama-Fâché',
    19: 'Rue de la Girafe-Peignée',
    20: 'Rue de la Peau-de-Banane',
    25: 'Rue de la Crête-Punk',
    26: 'Rue de la Chemise-Criarde',
    27: 'Rue de la Cornemuse',
    28: 'Rue des Boules-Quies',
    29: 'Rue de la Concierge',
    30: 'Rue du Nain-de-Jardin',
    31: 'Rue de l’Oie-Mal-Lunée',
    32: 'Rue du Canard-en-Cavale',
    42: 'Rue du Nain-Libéré',
    45: 'Rue du Croûton',
    56: 'Rue du Chat-qui-Boude',
  },
  bloomsbury: {
    2: 'Rue Ibidem',
    4: 'Rue du Livre-en-Retard',
    10: 'Rue du Point-Virgule',
    11: 'Rue de la Virgule',
    12: 'Rue du Point-Final',
    21: 'Rue de la Fausse-Piste',
    22: 'Rue du Coup-de-Théâtre',
    23: 'Rue À-Suivre',
    24: 'Rue C’est-le-Majordome',
    33: 'Passage de la Loupe',
    34: 'Rue du Pâté-d’Encre',
    35: 'Rue des Coudes-en-Tweed',
    36: 'Rue Chut',
    37: 'Rue J’ai-Dit-Chut',
    38: 'Rue du Rat-de-Bibliothèque',
    47: 'Rue de l’Indice',
    48: 'Rue de l’Indice-qui-Tue',
    63: 'Rue du Poète-Maudit',
    64: 'Rue du Poète-Mal-Dit',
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
    first: ['Rue', 'Allée', 'Impasse', 'Chemin', 'Passage', 'Escalier', 'Ruelle', 'Cour'],
    last: [
      'du Chaudron-Fêlé',
      'de la Pleine-Lune',
      'du Crapaud-Songeur',
      'de la Bave-de-Triton',
      'du Hibou-en-Retard',
      'de la Chandelle',
      'du Balai-Tordu',
      'de la Chauve-Souris',
      'de l’Araignée-Timide',
      'de la Potion-Ratée',
      'de la Baguette',
      'du Sortilège',
      'du Mauvais-Sort',
      'du Chat-Noir',
      'du Corbeau-Bavard',
      'du Gobelet',
      'de la Cape-Mitée',
      'de l’Énigme',
      'du Grimoire',
      'de la Mandragore',
      'de la Lanterne',
      'du Chardon',
      'du Dragon-Enrhumé',
      'de la Citrouille',
      'de la Verrue',
    ],
  },
  barbie: {
    first: ['Avenue', 'Rue', 'Allée', 'Promenade', 'Place', 'Boulevard', 'Plage', 'Esplanade'],
    last: [
      'des Paillettes',
      'du Flamant-Rose',
      'des Sequins',
      'du Sorbet',
      'du Chewing-Gum',
      'du Plein-Soleil',
      'des Rollers',
      'de la Sucette',
      'du Ruban',
      'de la Boule-Disco',
      'du Strass',
      'de la Guimauve',
      'du Cupcake',
      'des Palmiers',
      'du Couchant',
      'du Pompon',
      'de l’Arc-en-Ciel',
      'du Coquillage',
      'du Milk-Shake',
      'de l’Étoile-de-Mer',
      'de la Pêche-Melba',
      'des Talons-Hauts',
      'du Pop-Corn',
      'du Doux-Rêve',
      'des Confettis',
    ],
  },
  'hunger-games': {
    first: ['Avenue', 'Rue', 'Place', 'Allée', 'Boulevard', 'Passage', 'Impasse', 'Esplanade'],
    last: [
      'du Geai-Moqueur',
      'du Sureau-Mortel',
      'de la Primevère',
      'du Tessera',
      'de l’Abondance',
      'du Tribut-Volontaire',
      'du Vainqueur',
      'de la Braise',
      'du Geai-Bavard',
      'de la Moisson',
      'du Sponsor-Distrait',
      'du Parachute',
      'du Haut-Juge',
      'de la Rose-Blanche',
      'du Pacificateur',
      'de la Plaque',
      'de la Veine',
      'du Pré',
      'du Trident',
      'du Collet',
      'du Pissenlit',
      'de l’Arène',
      'de l’Hymne',
      'du Char-en-Feu',
      'du Pain-Brûlé',
    ],
  },
  toronto: {
    first: ['Rue', 'Avenue', 'Allée', 'Chemin', 'Ruelle', 'Place', 'Passage', 'Cour'],
    last: [
      'du Raton-Laveur',
      'du Bonnet-à-Pompon',
      'du Sirop-d’Érable',
      'du Détour-Obligatoire',
      'du Ravin',
      'du Nid-de-Poule',
      'du Dollar-à-Plumes',
      'des Deux-Dollars',
      'du Glaçon-qui-Goutte',
      'de la Tour-de-Trop',
      'de la Terrasse-Givrée',
      'du Chalet-au-Lac',
      'du Bacon-Pané',
      'de la Poutine-Tiède',
      'de la Gadoue',
      'du Canoë-Percé',
      'du Palet-Baladeur',
      'des Mille-Excuses',
      'de la Pelle-à-Neige',
      'du Gardien-de-But',
      'de l’Arrêté-Municipal',
      'de la Moufle-Unique',
      'de la Doudoune',
      'du Curling',
      'du Castor-Débordé',
    ],
  },
};

function street(node: number, theme: ThemeName): string {
  if (theme === 'classic') return LONDON[node] ?? `Carrefour #${node}`;
  const { first, last } = PARTS[theme];
  return `${first[node % first.length]} ${last[node % last.length]}`;
}

/** What goes in front of a name. French says "il est rue de Rivoli", but "il est dans la cour" and "sur le quai". */
interface Openings {
  le: string;
  de: string;
  a: string;
  where: string;
}

const feminine = (where = ''): Openings => ({ le: 'la ', de: 'de la ', a: 'à la ', where });
const masculine = (where = ''): Openings => ({ le: 'le ', de: 'du ', a: 'au ', where });
const elided = (where = ''): Openings => ({ le: 'l’', de: 'de l’', a: 'à l’', where });

const KINDS: Readonly<Record<string, Openings>> = {
  rue: feminine(),
  ruelle: feminine('dans la '),
  cour: feminine('dans la '),
  place: feminine(),
  promenade: feminine('sur la '),
  plage: feminine('sur la '),
  avenue: elided(),
  allée: elided(),
  impasse: elided('dans l’'),
  escalier: elided('dans l’'),
  esplanade: elided('sur l’'),
  quai: masculine('sur le '),
  passage: masculine('dans le '),
  boulevard: masculine(),
  chemin: masculine(),
  cimetière: masculine('au '),
  carrefour: masculine('au '),
  musée: masculine('au '),
  palais: masculine('au '),
  cathédrale: feminine('à la '),
  ancien: elided('à l’'),
  centrale: feminine('à la '),
  marché: masculine('au '),
  pont: masculine('sur le '),
  station: feminine('à la '),
};

const WITH_ARTICLE: Readonly<Record<string, Openings>> = {
  'Distillery District': masculine('dans le '),
  Expo: elided('à l’'),
  SkyDome: masculine('au '),
};

const STOOD_ON: ReadonlySet<string> = new Set(['Tower Bridge', 'Bay Street', 'King West', 'Centre Island']);

/** A place as a sentence needs it. `name` goes without an article, `where` answers "où ?". */
export interface PlaceForms {
  name: string;
  le: string;
  de: string;
  a: string;
  where: string;
}

/** With its number beside it, or nobody could find the street on the board. */
function named(stop: Stop, numbered: boolean): PlaceForms {
  const landmark = landmarksIn(stop.theme)[stop.node];
  const label = landmark ?? street(stop.node, stop.theme);
  const kind = KINDS[label.split(' ')[0].toLowerCase()];
  const openings = kind ?? WITH_ARTICLE[label];
  const name = `${kind ? uncapital(label) : label}${numbered && !landmark ? ` #${stop.node}` : ''}`;
  if (openings) {
    const { le, de, a, where } = openings;
    return { name, le: le + name, de: de + name, a: a + name, where: where + name };
  }
  return { name, le: name, de: de(name), a: `à ${name}`, where: `${STOOD_ON.has(name) ? 'sur' : 'à'} ${name}` };
}

export const placeOf = (stop: Stop) => named(stop, false);
export const placeOnTheBoard = (stop: Stop) => named(stop, true);

/** `{place}`, `{place.le}`, `{place.de}` and `{place.a}`. */
export const placeSlots = (key: string, { name, le, de, a }: PlaceForms): Words => slots(key, { '': name, le, de, a });

const labelOf = (stop: Stop): string =>
  landmarksIn(stop.theme)[stop.node] ?? `${street(stop.node, stop.theme)} #${stop.node}`;

export const cityOf = (theme: ThemeName) => (theme === 'toronto' ? 'Toronto' : 'Londres');

export const places: Wording['places'] = {
  landmarks,
  landmarksIn,
  streets,
  street,
  number: (node) => `#${node}`,
  labelOf,
  whereIs: (stop) => placeOf(stop).where,
  whereOnTheBoard: (stop) => placeOnTheBoard(stop).where,
};
