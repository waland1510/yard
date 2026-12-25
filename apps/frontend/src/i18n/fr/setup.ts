import type { GameLength } from '@yard/shared-utils';
import type { Wording } from '../wording';
import { names } from './names';
import { allOf, roundsInFigures as rounds } from './numbers';
import { called } from './people';
import { cityOf } from './places';
import { themes } from './themes';

type Setup = Wording['setup'];

const play: Record<GameLength, string> = { quick: 'Partie rapide', full: 'Partie longue' };

/** The city comes in English, so it stands where no à, au or aux is needed. */
function welcome(name: string | null, city: string | null): string {
  if (name) return city ? `Te revoilà, ${name}. Quoi de neuf côté ${city} ?` : `Te revoilà, ${name}`;
  return city ? `Bienvenue, détective. ${city} dit grand bien de toi.` : 'Bienvenue, détective';
}

const title: Setup['title'] = {
  name: { first: 'Scotland', second: 'Yard' },
  welcome,
  line: 'Un fugitif. Cinq détectives. Tout Londres.',
  continue: 'Reprendre la partie',
  play,
  newGame: 'Nouvelle partie',
  today: 'L’affaire du jour',
  note: (length, about) => `${play[length]} : ${about}, contre l’IA.`,
  otherLength: (length, count) =>
    length === 'full'
      ? `Toute la nuit devant toi ? Joue les ${rounds(count)}`
      : `À la bourre ? Joue en ${rounds(count)}`,
  tour: 'Découvrir le jeu',
};

const world: Setup['world'] = {
  title: 'Choisis ton monde',
  about: 'Chaque monde a ses personnages, sa ville et sa façon de s’y déplacer.',
  cast: (theme) => `${themes[theme].culprit} contre ${allOf(themes[theme].detectives)}`,
};

const name: Setup['name'] = {
  title: 'Comment tu t’appelles ?',
  about: 'Les autres joueurs le verront. Mister X aussi.',
  label: 'Ton nom',
  example: 'Détective Alice',
  missing: 'Écris un nom pour continuer',
};

const role: Setup['role'] = {
  title: 'Choisis ton rôle',
  about: (culprit) =>
    `${culprit.theme === 'classic' ? 'Mister X' : `${culprit.name} (notre Mister X)`} se cache, et cinq détectives se lancent à ses trousses.`,
  choices: 'Choix du rôle',
  seat: ({ role, theme }) => (role === 'culprit' && theme === 'classic' ? 'Se cache' : names.seat(role)),
  missing: 'Choisis un rôle pour continuer',
};

const squad: Setup['squad'] = {
  title: 'Monte ton équipe',
  about: 'Qui prend les autres places ?',
  roster: { allies: 'Ton équipe', hunters: 'À tes trousses' },
  rosterHint: 'Touche un portrait pour le rebaptiser. Le nom lui restera.',
  shuffle: 'Noms farfelus',
  usual: 'Noms d’origine',
  choices: 'Choix de l’équipe',
  now: {
    name: 'Jouer tout de suite',
    about: 'L’IA joue les autres places. Tes amis pourront toujours en reprendre une en route.',
  },
  friends: {
    name: 'Réunir d’abord tes amis',
    about: 'Envoie un lien et commence quand tu veux. L’IA joue les places libres.',
  },
  length: 'Tu as combien de temps ?',
  lengths: 'Choix de la durée',
  start: 'Commencer la partie',
};

const launch: Setup['launch'] = {
  you: (who) => `Tu es ${called(who).le}`,
  goal: (you, culprit, count) =>
    you.role === 'culprit'
      ? `Cinq détectives sont en route. Reste en liberté pendant ${rounds(count)}.`
      : `Trouve ${culprit.name} en ${rounds(count)} au plus.`,
  refused: {
    title: 'Le Yard n’a pas pu ouvrir l’enquête',
    about: 'Le serveur a répondu, mais la partie n’a pas pu démarrer. Rien n’est perdu.',
  },
  toMenu: 'Retour au menu',
  retry: 'Réessayer',
};

const challenge: Setup['challenge'] = {
  wanted: 'Wanted',
  ran: (count, gotAway) =>
    gotAway
      ? { before: 'A semé tout le monde pendant ', strong: rounds(count), after: '' }
      : { before: 'A tenu ', strong: rounds(count), after: ' en cavale' },
  dare: { gotAway: 'Et toi, tu leur échappes ?', caught: 'Et toi, tu tiens plus longtemps ?' },
  terms: (you, count) =>
    `Tu es ${called(you).le}. Même arrêt de départ, mêmes cinq détectives aux trousses. Tiens ${rounds(count)} et ${cityOf(you.theme)} est à toi.`,
  length: (game, about) => `${game} : ${about}.`,
  name: 'Ton nom',
  start: 'Prendre la fuite',
  opening: 'On ouvre l’enquête…',
  menu: 'Menu principal',
  back: 'Retour',
  refused: 'Le Yard n’a pas pu ouvrir l’enquête. Réessaie.',
  broken: {
    title: 'La piste s’est refroidie',
    about: 'Ce lien de défi est incomplet. Demande qu’on te le renvoie, ou lance ta propre cavale.',
  },
};

const file: Setup['file'] = {
  title: 'Ton dossier',
  close: 'Fermer ton dossier',
  wardrobe: {
    open: 'Ouvrir la garde-robe',
    about: 'Déguisements pour Mister X, et peinture pour les taxis et les bus',
  },
  detective: 'Côté détective',
  fugitive: 'Côté fugitif',
  stats: {
    games: 'Parties jouées',
    captures: 'Arrestations',
    escapes: 'Évasions',
    bestStreak: 'Meilleure série de victoires',
    quickestCapture: 'Arrestation la plus rapide',
    longestRun: 'Plus longue cavale',
  },
  rounds,
  notYet: '–',
  medals: (won, of) => `Médailles : ${won} sur ${of}`,
  shelves: { fugitive: 'En cavale', detective: 'Dans l’équipe', daily: 'Affaire du jour' },
};

export const setup: Setup = {
  brand: { name: 'SCOTLAND YARD', about: 'vue subjective' },
  page: 'Préparation de la partie',
  sound: { turnOn: 'Activer le son', turnOff: 'Couper le son' },
  howToPlay: 'Règles du jeu',
  steps: {
    progress: 'Étapes de la préparation',
    names: { welcome: 'Briefing', theme: 'Monde', name: 'Identité', role: 'Rôle', options: 'Équipe' },
    done: (step) => `${step} : c’est fait`,
  },
  eyebrow: 'Avant la poursuite',
  footer: 'Attrape Mister X · ou sois Mister X',
  back: 'Retour',
  next: 'Suivant',
  newPlayer: 'Bleusaille',
  title,
  world,
  name,
  role,
  squad,
  launch,
  challenge,
  file,
};
