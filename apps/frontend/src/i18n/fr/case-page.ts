import type { Stamp } from '../../core/casebook';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { daily } from './daily';
import { figures, inWords, lampsLit, onDate, stops } from './numbers';
import { placeOf } from './places';
import { themes } from './themes';

type CasePage = Wording['casePage'];

const spots = (count: number) => figures(count, { one: 'endroit', other: 'endroits' });
const raidsOf = (count: number) => figures(count, { one: 'descente', other: 'descentes' });
const oldCases = (count: number) => figures(count, { one: 'vieille affaire jouée', other: 'vieilles affaires jouées' });
const longDate = (date: Date) => onDate(date, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const nameOf = (stop: Parameters<typeof placeOf>[0]) => capital(placeOf(stop).name);

function narrowed(before: number, after: number): string {
  if (after === 1) return 'Plus qu’une seule lampe allumée. Va le chercher.';
  if (before === after) return `Rien de neuf. Il en reste ${after}.`;
  return `Ça élimine ${spots(before - after)}. Il en reste ${after}.`;
}

const film: CasePage['film'] = {
  band: 'Fréquence de la police',
  dispatch: (hideout, caught) =>
    caught
      ? [
          'À toutes les unités, à toutes les unités.',
          `On le tient ${placeOf(hideout).where}.`,
          'Bon travail, détective.',
        ]
      : [
          'À toutes les unités, on remballe.',
          `Il était ${placeOf(hideout).where} depuis le début.`,
          'Il est déjà loin.',
        ],
  kicker: { caught: 'Pincé, Mister X', escaped: 'Il a filé' },
  near: (landmark) => `Près ${placeOf(landmark).de}`,
  caught: (raid, of) => `Attrapé à la descente ${raid} sur ${of}`,
  escaped: (raids) => `${raidsOf(raids)}, aucune arrestation`,
};

const verdict: CasePage['verdict'] = {
  title: (raids, caught) => (caught ? daily.evidence.caught(raids) : 'Il a filé'),
  hideout: (hideout, landmark) =>
    `Il se cachait ${placeOf(hideout).where}${landmark ? `, près ${placeOf(landmark).de}` : ''}.`,
  share: 'Partager ton résultat',
  copied: 'Copié. Colle-le où tu veux.',
  another: 'Jouer une autre affaire',
  watch: { caught: 'Voir l’arrestation', escaped: 'Voir la bande' },
  record: { played: 'Jouées', caught: 'Résolues', streak: 'Série', best: 'Record' },
  percent: (share) => `${share}\u00a0%`,
  spread: 'Arrestations par nombre de descentes',
  next: (hours, minutes) => ({
    before: 'Prochaine affaire dans ',
    strong: hours > 0 ? `${hours}\u00a0h\u00a0${minutes}\u00a0min` : `${minutes}\u00a0min`,
    after: '',
  }),
  filed: 'Déjà dans tes archives, telle que tu l’as laissée.',
  practice: 'C’est une affaire d’entraînement : elle ne compte pas dans ta série.',
  old: 'C’est une vieille affaire : elle ne compte pas dans ta série.',
  openCasebook: 'Ouvrir tes archives',
  fullGame: 'Le traquer pour de vrai, dans le grand jeu',
  dayBefore: 'Ouvrir l’affaire de la veille',
};

const stamps: Record<Stamp, string> = {
  caught: 'Arrêté',
  escaped: 'En fuite',
  unsolved: 'À résoudre',
  unfiled: 'Sans trace',
  open: 'En cours',
};

const inRaids = (raids: number) => `en ${raidsOf(raids)}`;

function summary(played: number, solved: number): string {
  if (played === 0) return 'Rien de résolu pour l’instant. Prends un dossier, n’importe lequel.';
  if (solved === 0) return 'Il mène au score. Fais quelque chose.';
  return solved === played ? 'Il ne t’a encore jamais échappé.' : 'Un seul homme, et beaucoup trop de chapeaux.';
}

const book: CasePage['book'] = {
  tab: 'Tes archives : Mister X du jour',
  title: 'Archives',
  notes: 'Ton bilan',
  summary,
  record: { played: 'Jouées', solved: 'Résolues', streak: 'Série', best: 'Record' },
  raids: ['Première descente', 'Deuxième descente', 'Troisième descente'],
  key: 'Le fil rouge relie les affaires d’une même série. Une vieille affaire n’y compte jamais.',
  late: (count) => `Les totaux comptent aussi ${oldCases(count)} après coup.`,
  unfiled: (count) =>
    `Les totaux comptent aussi ${figures(count, { one: 'résultat plus ancien', other: 'résultats plus anciens' })}, dont personne n’a noté le jour.`,
  empty: (first) => `La première affaire s’ouvre le ${longDate(first)}.`,
  stamps,
  inRaids,
  number: (number) => `Nº\u00a0${number}`,
  today: 'Aujourd’hui',
  date: (date) => onDate(date, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
  card: ({ number, date, stamp, raids, playable }) => {
    const result = stamps[stamp].toLowerCase() + (raids === null ? '' : ` ${inRaids(raids)}`);
    return `Affaire ${number}, ${longDate(date)} : ${result}.${playable ? ' Joue-la' : ''}`;
  },
};

export const casePage: CasePage = {
  home: 'Scotland Yard',
  today: 'L’affaire du jour',
  casebook: 'Archives',
  sound: { on: 'Son activé', off: 'Son coupé' },
  file: 'Dossier',
  justForFun: 'Pour le plaisir',
  longDate,
  title: 'Où est Mister X ?',
  brief: (start, tickets) => ({
    before: 'Vu pour la dernière fois ',
    strong: placeOf(start).where,
    after: `. Depuis, il a utilisé ${inWords(tickets)} tickets :`,
  }),
  ticket: (number, ticket) =>
    `Ticket ${number}, ${themes.classic.transportationShort[ticket]}. Voir où il a pu le mener`,
  follow: {
    taxi: 'Suivre le taxi',
    bus: 'Suivre le bus',
    underground: 'Suivre le métro',
    secret: 'Suivre le ticket secret',
  },
  pick: 'Touche une lampe pour y faire une descente',
  raid: (stop) => `Descente ${placeOf(stop).where}`,
  question: { first: 'Interroger un témoin', next: 'Interroger un autre témoin' },
  intro: 'Suis ses tickets pour allumer tous les endroits où il peut être.',
  followed: (lamps) => (lamps === 1 ? 'Il ne peut être qu’à un seul endroit.' : `Il peut être à ${spots(lamps)}.`),
  narrowed,
  missed: (before, after) => `Pas là. ${narrowed(before, after)}`,
  raidsLeft: (count) =>
    count === 1
      ? 'Plus qu’une descente. Rate-la, et il file.'
      : `Encore ${count} descentes. Rate-les toutes, et il file.`,
  list: 'Choisir un arrêt dans une liste',
  lamps: 'Lampes allumées',
  spot: (stop, landmark) => `${nameOf(stop)}${landmark ? `, près ${placeOf(landmark).de}` : ''}`,
  aboutPractice: 'Une affaire au hasard, qui ne compte pas dans ta série.',
  aboutDaily: 'Une affaire par jour, la même pour tous, et une nouvelle à minuit.',
  random: 'Jouer une affaire au hasard',
  empty: (stop, away) => `Personne ${placeOf(stop).where}. Il est à ${stops(away)}.`,
  quote: (words) => `«\u202f${words}\u202f»`,
  caseName: daily.evidence.caseName,
  film,
  verdict,
  picture: {
    name: 'Mister X du jour',
    alt: (caseName, outcome, dare) => `À partager : ${caseName}. ${outcome}. ${dare}`,
    share: 'Partager l’image',
    save: 'Enregistrer l’image',
    saved: 'Image enregistrée. Elle ne dévoile rien.',
  },
  map: { label: (lamps) => `Plan de Londres, ${lampsLit(lamps)}`, lastSeen: 'Dernier signe' },
  book,
};
