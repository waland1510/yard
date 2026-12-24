import { capital } from '../grammar';
import type { Wording } from '../wording';
import { placeOf } from './places';

/** Clues, so each has to be exact. */
const witness: Wording['daily']['witness'] = {
  north: (of) => `Il est au nord ${placeOf(of).de}. J’en mettrais ma main au feu.`,
  south: (of) => `Il est au sud ${placeOf(of).de}. Je le jure sur la tête de ma belle-mère.`,
  east: (of) => `Il a fini à l’est ${placeOf(of).de}.`,
  west: (of) => `Il a fini à l’ouest ${placeOf(of).de}.`,
  nearRiver: 'De là-bas, on sentait la Tamise. Et pas qu’un peu.',
  farFromRiver: 'Loin du fleuve, celui-là. Vraiment loin.',
  station: 'J’ai entendu un train sous le trottoir. C’est une station de métro.',
  busStop: 'Il était planté à un arrêt de bus.',
  taxisOnly: 'Pas un bus dans cette rue. Que des taxis.',
  nearest: (landmark) => `Le lieu connu le plus proche, c’est ${placeOf(landmark).le}.`,
};

const verdicts: Wording['daily']['verdicts'] = {
  caught: [
    [
      'Sherlock en serait jaloux.',
      'Une porte, un Mister X. La frime.',
      'Il n’avait même pas enlevé son chapeau.',
      'Le chef demande comment tu as fait. Il prend des notes.',
    ],
    [
      'Watson en ferait tout un chapitre.',
      'Mauvaise porte, mais fin limier.',
      'Il avait déjà une jambe par la fenêtre.',
      'Du travail propre. Le Yard offre le thé.',
    ],
    [
      'Lestrade appellerait ça un triomphe.',
      'Il était moins une.',
      'La troisième fut la bonne. On ne dira rien au chef.',
      'Dans le rapport, on écrira que c’était prévu.',
    ],
  ],
  escaped: [
    'Il t’a fait coucou depuis le bus.',
    'Il t’envoie ses amitiés, et une carte postale.',
    'Le chef voudrait te voir. Apporte ta plaque.',
    'Tu as tout fouillé à fond. Sauf le bon endroit.',
  ],
};

const days = (count: number) => `${count} jours de suite`;

const share: Wording['daily']['share'] = {
  title: (number) => (number === null ? 'Mister X, affaire d’entraînement' : `Mister X du jour nº\u00a0${number}`),
  caught: (raids, of) => `attrapé en ${raids}/${of}`,
  escaped: 'il a filé',
  streak: days,
};

const evidence: Wording['daily']['evidence'] = {
  caseName: (number) => (number === null ? 'Affaire d’entraînement' : `Affaire nº\u00a0${number}`),
  caught: (raids) => (raids === 1 ? 'Attrapé en une descente' : `Attrapé en ${raids} descentes`),
  escaped: 'Il a filé',
  streak: (count) => (count === 1 ? 'Premier jour d’une nouvelle série' : days(count)),
  dare: 'Et toi, tu l’attrapes ?',
  stamp: { caught: 'Arrêté', escaped: 'En fuite' },
};

export const daily: Wording['daily'] = {
  witness,
  verdicts,
  share,
  evidence,
  month: (date) => capital(date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' })),
};
