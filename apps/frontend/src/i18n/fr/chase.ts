import { KINGS_CROSS } from '../../core/landmark-nodes';
import type { ThemeName } from '../../core/theme-registry';
import type { Wording } from '../wording';
import { que } from './grammar';
import { inWords, rounds } from './numbers';
import { called, fugitiveGender } from './people';
import { placeOf, placeOnTheBoard } from './places';
import { themes } from './themes';
import { takes, takesWithDouble } from './tickets';

const HAILS: Record<ThemeName, string> = {
  classic: 'À toutes les unités, à toutes les unités.',
  'harry-potter': 'À tous les Aurors, à tous les Aurors.',
  barbie: 'Toute l’équipe sur le pont !',
  'hunger-games': 'À tous les districts, à tous les districts.',
  toronto: 'Mesdames et messieurs les voyageurs, votre attention, s’il vous plaît.',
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

const dispatch: Wording['chase']['dispatch'] = (suspect, at, near, stopsAway) => [
  HAILS[suspect.theme],
  `${suspect.name} ${spotted(suspect.theme)} ${placeOf(at).where}${near ? `, près ${placeOf(near).de}` : ''}.`,
  ...(stopsAway === null
    ? []
    : [
        stopsAway <= 1
          ? 'Unité la plus proche : à un arrêt. Foncez, foncez, foncez !'
          : `Unité la plus proche : à ${inWords(stopsAway)} arrêts. Allez-y !`,
      ]),
];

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

export const chase: Wording['chase'] = { feed, callingCard, dispatch, closeCall, net, duel };
