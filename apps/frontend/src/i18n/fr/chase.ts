import { KINGS_CROSS } from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Wording } from '../wording';
import { que } from './grammar';
import { inWords, rounds } from './numbers';
import { called, fugitiveGender } from './people';
import { placeOf, placeOnTheBoard } from './places';
import { themes } from './themes';
import { takes, takesWithDouble } from './tickets';

const orders = [
  'Intervenez !',
  'Surveillez les sorties.',
  'Surveillez la foule.',
  'Resserrez le filet.',
  'Gardez la piste.',
];

const hails: Record<ThemeName, readonly string[]> = {
  classic: [
    'À toutes les unités, à toutes les unités.',
    'Central à toutes les voitures.',
    'Contact visuel.',
    'Libérez la fréquence.',
    'Ouvrez l’œil, Londres.',
  ],
  'harry-potter': [
    'À tous les Aurors, à tous les Aurors.',
    'Message du ministère.',
    'Baguettes en main.',
    'Aurors, fin du silence radio.',
    'La trace réapparaît.',
  ],
  barbie: [
    'Toute l’équipe sur le pont !',
    'À vous de jouer, les amis !',
    'Alerte rose !',
    'Baissez vos lunettes de soleil !',
    'Appareils prêts ?',
  ],
  'hunger-games': [
    'À tous les districts, à tous les districts.',
    'Nous interrompons le défilé.',
    'Panem, regardez bien.',
    'Retour au direct.',
    'Bulletin du Capitole.',
  ],
  toronto: [
    'Mesdames et messieurs les voyageurs, votre attention, s’il vous plaît.',
    'Ici le centre de contrôle.',
    'Info trafic.',
    'Au personnel des stations.',
    'Toronto, attention à la marche.',
  ],
};

const spotted = (theme: ThemeName) => (fugitiveGender(theme) === 'f' ? 'repérée' : 'repéré');

const feed: Wording['chase']['feed'] = {
  moved: (who, by, to) => `${called(who).opening} ${takes(who.theme, by)}, direction ${placeOnTheBoard(to).name}`,
  spottedAtKingsCross: (who, round) =>
    `${who.name} ${spotted(who.theme)} ${placeOf({ node: KINGS_CROSS, theme: who.theme }).where} · Tour ${round}`,
  surfaced: (who, at, round) => `${who.name} refait surface ${placeOnTheBoard(at).where} (tour ${round})`,
  used: (who, by, double) => `${called(who).opening} ${double ? takesWithDouble(who.theme, by) : takes(who.theme, by)}`,
  joined: (character, player) =>
    player ? `${player} incarne ${called(character).le}` : `${called(character).opening} est de la partie`,
  covered: (character, player) => `${player} s’absente : l’IA reprend le rôle ${called(character).de}`,
  renamed: (who, name) => `On ne dit plus ${who.name}, on dit ${name}`,
  pinned: (who, fugitive, at) => `D’après ${called(who).le}, ${fugitive.name} est ${placeOnTheBoard(at).where}`,
};

const callingCard: Wording['chase']['callingCard'] = {
  kicker: (finder, suspect, reader) => {
    if (reader === 'fugitive') return `${called(finder).opening} a trouvé ta carte`;
    return reader === 'finder'
      ? `${suspect.name} t’a laissé une carte`
      : `${called(finder).opening} a trouvé une carte`;
  },
  clue: (suspect, round, reader) => {
    if (reader === 'fugitive')
      return `L’équipe sait maintenant que tu ${round === 0 ? 'as commencé ici' : `étais ici au tour ${round}`}.`;
    return `${suspect.name} ${round === 0 ? 'a commencé ici' : `était ici au tour ${round}`}.`;
  },
};

const sightings: Wording['chase']['sightings'] = (suspect, at, near) => {
  const location = `${placeOf(at).where}${near ? `, près ${placeOf(near).de}` : ''}`;
  return [
    `${suspect.name} ${spotted(suspect.theme)} ${location}.`,
    `On a ${called(suspect).le} en vue ${location}.`,
    `Voilà ${called(suspect).le}, ${location}.`,
    `${called(suspect).opening} refait surface ${location}.`,
    `C’est confirmé. ${called(suspect).opening} est ${location}.`,
  ];
};

const distances: Wording['chase']['distances'] = (stopsAway) => {
  const gap = stopsAway === 1 ? 'un arrêt' : `${inWords(stopsAway)} arrêts`;
  return [
    `Unité la plus proche à ${gap}.`,
    `Notre équipe la plus proche est à ${gap}.`,
    `À peine ${gap} jusqu’à la première patrouille.`,
    `Première unité, vous êtes à ${gap}.`,
    `On a une patrouille à ${gap} de là.`,
  ];
};

const closeCall: Wording['chase']['closeCall'] = {
  narrow: (hunter) => ({
    kicker: 'Chaud devant',
    headline: `${called(hunter).opening} était à un arrêt`,
    line: 'Tu as filé juste à temps.',
  }),
  behind: (hunter, at) => ({
    kicker: 'Juste derrière toi',
    headline: `${called(hunter).opening} est ${placeOf(at).where}`,
    line: 'Tu y étais il y a un tour.',
  }),
};

const net: Wording['chase']['net'] = {
  cornered: (suspect, at, reader) => ({
    title: 'Plus nulle part où se cacher',
    detail:
      reader === 'fugitive'
        ? `Ils savent que tu es ${placeOnTheBoard(at).where}`
        : `${suspect.name} est forcément ${placeOnTheBoard(at).where}`,
  }),
  tight: (from, to) => ({
    title: `Plus que ${to} cachettes possibles`,
    detail: `Le filet se resserre : de ${from} à ${to}`,
  }),
  closing: (from, to) => `Le filet se resserre : de ${from} à ${to}`,
};

const lasted = (name: string, at: number, free: boolean) =>
  free ? `${name} court toujours` : `${name} tombe au tour ${at}`;

const duel: Wording['chase']['duel'] = {
  dare: (lastedFor, theme, free) =>
    free
      ? `J’ai filé à l’anglaise dans la peau de ${themes[theme].culprit}. Et toi ?`
      : `J’ai tenu ${rounds(lastedFor)} dans la peau de ${themes[theme].culprit}. Tu fais mieux ?`,
  won: (rival, by) => `Tu as tenu ${rounds(by)} de plus ${que(rival)}`,
  lost: (rival, by) => `${rival} a tenu ${rounds(by)} de plus que toi`,
  bothFree: (rival) => `Toi et ${rival}, vous courez toujours`,
  level: (rival) => `Égalité parfaite avec ${rival}`,
  headline: (rival, player) => {
    const other = rival.name === player.name ? `L’autre ${rival.name}` : rival.name;
    return `${lasted(other, rival.rounds, rival.free)}. ${lasted(player.name, player.rounds, player.free)}.`;
  },
};

export const chase: Wording['chase'] = { feed, callingCard, hails, orders, sightings, distances, closeCall, net, duel };
