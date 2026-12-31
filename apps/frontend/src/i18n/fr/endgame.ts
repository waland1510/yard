import type { ThemeName } from '../../core/theme-registry';
import type { ChaseFacts, Ending } from '../en/endgame';
import type { Person } from '../facts';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { figures, onDate, roundsInFigures as rounds } from './numbers';
import { called, fugitiveGender, peopleSlots } from './people';
import { cityOf, placeOnTheBoard, places } from './places';
import { rideForms, ticketForms } from './tickets';

type Endgame = Wording['endgame'];

const KM_PER_MILE = 1.609344;
const distance = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const amount = new Intl.NumberFormat('fr-FR');
const onDay = (date: Date) => onDate(date, { day: 'numeric', month: 'long', year: 'numeric' });

const kilometres = (miles: number) => `${distance.format(miles * KM_PER_MILE)}\u00a0km`;
const points = (count: number) => figures(count, { one: 'point', other: 'points' });

/** "pincée par Hermione": the hunter's world says who was being hunted. */
const agreed = (hunter: Person, he: string, she: string) => (fugitiveGender(hunter.theme) === 'f' ? she : he);
const by = (hunter: Person, he: string, she: string) => `${agreed(hunter, he, she)} par ${called(hunter).le}`;

const page: Endgame['page'] = {
  cornered: 'Dos au mur !',
  victory: 'Victoire',
  wins: (winner) => `${called(winner).opening} gagne`,
  share: 'Partager la une',
  challenge: 'Défier un ami',
  watch: 'Revoir la cavale',
  next: 'Rejouer contre l’IA',
  play: 'Rejouer',
  switchSides: 'Changer de camp',
  raise: 'Monter la difficulté',
  highest: 'Niveau maximal',
  rookie: 'Débutant',
  again: 'Nouvelle partie',
  medals: 'Médailles gagnées',
  saved: 'La une est enregistrée',
  notPrinted: 'Bourrage papier à l’imprimerie. Pas de une cette fois.',
  challengeCopied: 'Défi copié. Il n’y a plus qu’à le coller à un ami.',
  challengeFailed: 'Impossible de partager le défi',
};

const verdict: Endgame['verdict'] = {
  won: 'Victoire',
  lost: 'Défaite',
  title: ({ kind }, fugitive) => {
    if (kind === 'cornered') return 'Dos au mur !';
    if (kind === 'escaped') return 'En fuite !';
    return fugitiveGender(fugitive.theme) === 'f' ? 'Attrapée !' : 'Attrapé !';
  },
  story: ({ ending, fugitive, at, round, by }) => {
    const who = called(fugitive);
    const where = places.whereIs(at);
    if (ending.kind === 'escaped')
      return `Après ${rounds(round)}, ${who.le} court toujours. Dernier arrêt : ${places.labelOf(at)}.`;
    if (ending.kind === 'cornered')
      return `Tour ${round}. ${who.opening} est dos au mur ${where} : ${peopleSlots('wall', ending.wall).wall} ${ending.wall.length === 1 ? 'bouche' : 'bouchent'} toutes les issues.`;
    const ride = by ? ` ${rideForms(fugitive.theme, by).en}` : '';
    return `Tour ${round}. ${called(ending.captor).opening} arrive${ride} et attrape ${who.le} ${where}.`;
  },
  film: 'Un petit film de toute la poursuite, coups secrets compris.',
};

const film: Endgame['film'] = {
  label: 'Le film de la cavale',
  skip: 'Aller à la une',
  suspect: 'Suspect',
  opening: {
    kicker: (ending, fugitive) => `${verdict.title(ending, fugitive)} Voici comment ça s’est passé.`,
    title: 'La Cavale',
    route: (fugitive) => `Le vrai trajet ${called(fugitive).de}, images inédites`,
  },
  finale: {
    facts: ({ rounds: lasted, miles, ending }) => {
      const end =
        ending.kind === 'cornered'
          ? `plus d’issue, merci ${peopleSlots('wall', ending.wall)['wall.a']}`
          : ending.kind === 'caught'
            ? by(ending.captor, 'pincé', 'pincée')
            : 'toujours en fuite';
      return `${rounds(lasted)} · ${kilometres(miles)} · ${end}`;
    },
  },
  recording: 'Rec',
  camera: (number, at) =>
    `Cam ${number} · ${places.landmarksIn(at.theme)[at.node] ?? places.street(at.node, at.theme)}`,
  round: (round) => `Tour ${round}`,
  ride: (theme: ThemeName, kind, secretly) => {
    const { le, en } = rideForms(theme, kind);
    return secretly ? `${capital(ticketForms(theme, ['secret']).name)} · c’était ${le}` : capital(en);
  },
  close: (gap) => (gap === 1 ? 'À un arrêt' : 'À deux arrêts'),
  unaware: (hunter) => `${called(hunter).opening} n’en savait rien`,
};

const ENDED: Record<Ending['kind'], string> = { cornered: 'Impasse', caught: 'Menottes', escaped: 'Envol' };

function chartFacts({ rounds: lasted, miles, sightings, ending }: ChaseFacts, date: Date): string {
  const end =
    ending.kind === 'escaped'
      ? 'toujours en fuite'
      : ending.kind === 'caught'
        ? by(ending.captor, 'pincé', 'pincée')
        : by(ending.wall[0], 'coincé', 'coincée');
  const seen = figures(sightings, { one: 'apparition', other: 'apparitions' });
  return [rounds(lasted), kilometres(miles), seen, end, onDay(date)].join('  ·  ');
}

const seenAndEnded = (seen: readonly number[], ended: Ending['kind'] | null) =>
  [
    ...(seen.length ? [`${seen.length === 1 ? 'tour' : 'tours'} ${seen.join(', ')}`] : []),
    ...(ended ? [ENDED[ended]] : []),
  ].join(' · ');

const stickersOf = (earned: number, of: number) =>
  `${figures(earned, { one: 'autocollant', other: 'autocollants' })} sur ${of}`;

const keepsake: Endgame['keepsake'] = {
  chart: { open: 'Voir ta carte du ciel', title: 'Carte du ciel' },
  album: { open: 'Ouvrir ton album d’autocollants', title: 'Album d’autocollants' },
  score: { open: 'Voir la note des Juges', title: 'La note des Juges' },
  save: 'Enregistrer l’image',
  saved: 'Image enregistrée',
  failed: 'Impossible d’enregistrer l’image',
  close: 'Fermer',
  stars: {
    kicker: 'UNE NOUVELLE CONSTELLATION',
    drawnBy: (fugitive) => `Tracée au-dessus de ${cityOf(fugitive.theme)} par ${fugitive.name}`,
    star: seenAndEnded,
    facts: chartFacts,
    label: (name, fugitive, facts) =>
      `${name} : la constellation que ${fugitive.name} a tracée au-dessus de ${cityOf(fugitive.theme)}. ${facts}.`,
  },
  stickers: {
    title: (fugitive) => `La folle nuit ${called(fugitive).de}`,
    tally: (earned, of, lasted, date) => `${stickersOf(earned, of)}  ·  ${rounds(lasted)}  ·  ${onDay(date)}`,
    label: (fugitive, of, earned) =>
      `Album ${called(fugitive).de}, ${stickersOf(earned.length, of)} : ${earned.map(({ title, note }) => `${title}, ${note}`).join(' ; ')}.`,
  },
  scorecard: {
    kicker: 'LA NOTE DES JUGES',
    title: 'Président de Panem, en cavale',
    outOf: (top) => `sur ${top}`,
    spot: seenAndEnded,
    judge: (name) => `${name}\u00a0:`,
    facts: ({ rounds: lasted, miles, ending }, date) => {
      const end =
        ending.kind === 'escaped'
          ? 'toujours en fuite'
          : ending.kind === 'caught'
            ? agreed(ending.captor, 'rattrapé', 'rattrapée')
            : agreed(ending.wall[0], 'acculé', 'acculée');
      return [rounds(lasted), kilometres(miles), end, onDay(date)].join('  ·  ');
    },
    label: (fugitive, score, top, facts) => `Les Juges accordent ${score} sur ${top} à ${fugitive.name}. ${facts}.`,
  },
};

const medal: Endgame['medal'] = {
  fresh: 'Inédit',
  label: (name, how, fresh) => `${name}, ${fresh ? 'nouvelle médaille' : 'médaille gagnée'}. ${how}`,
  locked: 'Pas encore gagnée :',
  how: 'Comment tu l’as gagnée',
  close: 'Fermer la médaille',
};

const career: Endgame['career'] = {
  label: 'Ta carrière',
  promotion: 'Promotion',
  points,
  gained: (gained) => `+${points(gained)}`,
  top: 'Tout en haut de l’échelle',
  toNext: (left, title) => `${amount.format(left)} avant ${title}`,
  warrantCard: 'Carte de police',
  promoted: 'Galon gagné',
  wanted: 'Wanted',
  alias: (fugitive) => `${fugitive.name}, alias`,
  reward: 'Récompense',
};

const orders: Endgame['orders'] = {
  label: 'Ordres scellés',
  done: 'Ordre exécuté',
  allDone: 'Carton plein',
  tally: (count, of) => `${figures(count, { one: 'ordre exécuté', other: 'ordres exécutés' })} sur ${of}`,
  earned: (seal) => `Sceau obtenu : ${seal}. Il est classé au dossier.`,
  share: 'Partager ton sceau',
  copied: 'Copié. Colle-le où tu veux.',
};

const wardrobe: Endgame['wardrobe'] = {
  label: 'Du nouveau dans ta garde-robe',
  newOutfit: 'Déguisement neuf',
  newVehicle: 'Véhicule neuf',
  wear: 'Enfiler',
  use: 'Prendre',
  worn: 'Choisi',
  outfitOn: 'Et maintenant, revois la cavale.',
  vehicleOn: 'À toi dès la prochaine partie où tu joues Mister X.',
};

const reviewMap: Endgame['reviewMap'] = {
  motto: 'après la poursuite',
  piece: (who, at) => `${called(who).opening}, ${places.labelOf(at)}`,
  setOut: (who, from) => `${called(who).opening}, au départ ${placeOnTheBoard(from).de}`,
};

export const endgame: Endgame = { page, verdict, film, keepsake, medal, career, orders, wardrobe, reviewMap };
