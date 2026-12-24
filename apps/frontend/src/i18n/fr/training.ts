import * as at from '../../core/landmark-nodes';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { eitherOf, lampsLit } from './numbers';
import { placeOnTheBoard } from './places';
import { rideForms } from './tickets';

type Training = Wording['training'];

const welcome =
  'Première nuit ? Parfait. Votre prédécesseur est tombé dans la Tamise. Mister X court les rues de Londres, et vous allez me le coffrer.';

const briefing: Training['briefing'] = {
  taxi: {
    says: 'Vous êtes à Baker Street. Non, Sherlock n’est pas là. Mister X est quelque part en ville. Où ? Pas la moindre idée.',
    task: 'Prenez un taxi jusqu’à un arrêt cerclé de vert. C’est un arrêt de bus.',
  },
  tip: {
    says: 'Il sème ses tickets derrière lui, le cochon. Un taxi, puis le métro. Donc, maintenant, il est dans une station de métro.',
    task: 'Les stations de métro sont cerclées de rouge. Lequel de ces tuyaux peut être le bon ?',
  },
  bus: {
    says: 'Un seul témoin, ça ne suffit jamais. Chaque lampe rouge est un endroit où il peut être.',
    task: 'Prenez un bus jusqu’à un arrêt où brille une lampe.',
  },
  tube: {
    says: 'King’s Cross ! De temps en temps, il est bien obligé de montrer sa trombine. Rattrapez-le !',
    task: 'Prenez le métro jusqu’à un arrêt voisin du sien.',
  },
  secret: {
    says: 'Un ticket secret. Taxi, bus ou métro ? Monsieur fait des mystères. Alors on met une lampe au bout de chaque ligne qui part de King’s Cross.',
    task: 'Allez à un arrêt où brille une lampe. Soit il y est, soit elle s’éteint.',
  },
  arrest: {
    says: 'Le métro ! Deux lampes seulement avaient une station, et les deux lignes ramènent à King’s Cross. Il a dû y oublier son parapluie.',
    task: 'Il ne reste qu’une lampe. Allez me le chercher !',
  },
};

const praise: Training['praise'] = {
  taxi: 'Impeccable. Un déplacement, un ticket. Gardez le reçu.',
  tip: 'Ça pourrait être lui. Remarquez, là aussi. Et là. Et là.',
  bus: 'Pas ici, donc la lampe s’éteint. C’est ça, le métier.',
  tube: 'Attention à la marche. Et aux pigeons.',
  secret: 'Pas ici non plus. Dobbs, Pike, éteignez-moi des lampes !',
  arrest: 'Haut les mains, peau de lapin !',
};

const tipOffs: Training['tipOffs'] = {
  [at.CAMDEN_MARKET]: {
    report: 'Un homme insulte un pigeon',
    nudge: 'Cerclé de vert, pas de rouge, donc pas de métro. Laissez ce monsieur et son pigeon s’expliquer.',
  },
  [at.PICCADILLY_CIRCUS]: { report: 'Lunettes noires. À minuit', nudge: '' },
  [at.BUCKINGHAM_PALACE]: {
    report: 'Un garde a cligné des yeux',
    nudge: 'Le palais n’est pas cerclé de rouge, donc pas de métro. Et laissez ce pauvre garde cligner.',
  },
};

const wrongWay = 'Pas par là ! La lampe allumée. Il n’y en a qu’une.';

const wrongRide: Training['wrongRide'] = {
  taxi: {
    bus: 'Ça, c’est un bus. Les bus, c’est après. La route fine et jaune, je vous prie.',
    underground: 'Ça, c’est le métro. On apprend à marcher avant de creuser. La route fine et jaune.',
  },
  bus: {
    taxi: 'Encore un taxi ? Je ne suis pas la Banque d’Angleterre. La route verte, cette fois.',
    underground: 'Pas de métro cette fois. La route verte, détective.',
  },
  tube: {
    taxi: 'En taxi ? Il sera à la retraite avant votre arrivée. La grosse ligne rouge.',
    bus: 'En bus ? Il sera déjà au Brésil. La grosse ligne rouge.',
  },
  secret: { underground: 'Tout doux, c’est à perpète. Un taxi ou un bus suffira.' },
  arrest: { taxi: wrongWay, underground: wrongWay },
};

const wrongStop: Training['wrongStop'] = {
  taxi: {
    any: 'Pas de cercle vert, pas de bus. Vous y seriez encore mardi.',
    at: { [at.CAMDEN_MARKET]: 'Un arrêt de bus, bien vu. Mais ces bus-là vont du mauvais côté. Essayez l’autre.' },
  },
  bus: {
    any: 'Il y fait noir comme dans un four. Choisissez un arrêt avec une lampe rouge.',
    at: { [at.BAKER_STREET]: 'On en vient. Choisissez un arrêt avec une lampe rouge.' },
  },
  tube: {
    any: 'Ça vous éloigne de lui. Un grand classique des débuts.',
    at: {
      [at.BAKER_STREET]: 'Bien pensé, mais Pike s’en occupe. Prenez-le par l’autre côté.',
      [at.MILE_END]: 'Ça vous éloigne de lui. Il vous enverra une carte postale.',
    },
  },
  secret: {
    any: 'Pas de lampe là-bas. Vous iriez menotter un buisson.',
    at: { [at.KINGS_CROSS]: 'Il vient de quitter King’s Cross. C’est le seul endroit où il n’est pas.' },
  },
  arrest: { any: wrongWay },
};

const tooFar: Training['tooFar'] = [
  'On n’y va pas d’une traite. Suivez une route depuis l’endroit où vous êtes.',
  'Quelle ambition. Mais c’est une route à la fois, comme tout le monde.',
  'Aucune route n’y mène d’ici. Croyez-moi, je me suis perdu dans toutes.',
];

const hints: Training['hints'] = {
  taxi: 'Je vous ai entouré l’arrêt 23.',
  bus: 'Je vous ai entouré Oxford Circus.',
  tube: 'Je vous ai entouré Piccadilly Circus.',
  secret: 'Je vous ai entouré l’arrêt 78.',
  arrest: 'Je vous ai entouré King’s Cross.',
};

const map: Training['map'] = {
  label: (here, lit) => `Plan de Londres la nuit, ${lampsLit(lit)}. Tu es ${placeOnTheBoard(here).where}`,
  stop: (rides, stop, lit) =>
    `${capital(eitherOf(rides.map((ride) => rideForms('classic', ride).name)))} vers ${placeOnTheBoard(stop).le}${lit ? ', lampe allumée' : ''}`,
  you: 'Toi',
};

const ending: Training['ending'] = {
  title: 'Tu l’as coffré !',
  says: 'Cueilli à King’s Cross, et en bus, s’il vous plaît. Pas mal, la bleusaille. J’ai déjà raconté partout que je vous avais tout appris.',
  detective: {
    name: 'Jouer une vraie partie',
    about: 'Côté détectives, contre un Mister X plus rusé',
    busy: 'On appelle l’équipe…',
  },
  fugitive: {
    name: 'Jouer plutôt Mister X',
    about: 'Cinq détectives à tes trousses',
    busy: 'On prépare ton déguisement…',
  },
  refused: 'Le Yard n’a pas pu ouvrir l’enquête. Réessaie.',
  again: 'Rejouer l’affaire',
  toTitle: 'Écran titre',
  back: 'Retour',
};

export const training: Training = {
  title: 'Ta première affaire',
  home: 'Scotland Yard',
  sound: { on: 'Son activé', off: 'Son coupé' },
  radio: 'Radio de la police',
  step: (number, of) => `Étape ${number} sur ${of}`,
  start: 'Au rapport !',
  skip: 'Passer l’entraînement',
  chief: 'Inspecteur principal Mudge',
  colleagues: { detective2: 'Dobbs', detective3: 'Pike' },
  welcome,
  briefing,
  praise,
  tipOffs,
  wrongRide,
  wrongStop,
  tooFar,
  alreadyThere: 'Vous y êtes déjà. Excellent travail.',
  taken: 'Un seul détective par arrêt. Sinon, ça se chamaille.',
  hints,
  sighted: 'Mister X repéré',
  hisTickets: 'Les tickets de Mister X',
  surfaces: 'Se montre',
  yourTickets: 'Tes tickets',
  stamp: 'Coffré',
  map,
  ending,
  invitation: {
    newcomer: { name: 'Jamais joué ? Joue ta première affaire', about: 'Deux minutes, une arrestation' },
    again: 'Rejouer l’affaire d’entraînement',
  },
};
