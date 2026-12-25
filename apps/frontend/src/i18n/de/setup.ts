import type { Wording } from '../wording';
import { names } from './names';
import { allOf, rounds, roundsDative } from './numbers';
import { cityOf } from './places';
import { table } from './table';
import { themes } from './themes';

type Setup = Wording['setup'];

const play = table.length.names;
const refused = 'Der Yard kriegt deine Akte nicht auf';

const title: Setup['title'] = {
  name: { first: 'Scotland', second: 'Yard' },
  welcome: (name, city) => {
    if (name) return city ? `Willkommen zurück, ${name}. Was macht ${city}?` : `Willkommen zurück, ${name}`;
    return city ? `Willkommen beim Yard. ${city} hat dich wärmstens empfohlen.` : 'Willkommen beim Yard';
  },
  line: 'Eine Flucht. Fünf Detektive. Ganz London.',
  continue: 'Spiel fortsetzen',
  play,
  newGame: 'Neues Spiel',
  today: 'Fall des Tages',
  note: (length, about) => `${play[length]}: ${about}, gegen die KI.`,
  otherLength: (length, count) =>
    length === 'full' ? `Mehr Zeit? Spiel volle ${rounds(count)}` : `Keine Zeit? Spiel flotte ${rounds(count)}`,
  tour: 'Erst mal umsehen',
};

const world: Setup['world'] = {
  title: 'Wähl deine Welt',
  about: 'Jede Welt hat ihre eigene Besetzung, ihre eigene Stadt und ihren eigenen Nahverkehr.',
  cast: (theme) => `${themes[theme].culprit} gegen ${allOf(themes[theme].detectives)}`,
};

const name: Setup['name'] = {
  title: 'Wie heißt du?',
  about: 'Alle am Tisch sehen deinen Namen. Mister X auch.',
  label: 'Dein Name',
  example: 'Kommissar Zufall',
  missing: 'Ohne Namen geht’s nicht weiter',
};

const role: Setup['role'] = {
  title: 'Wähl deine Rolle',
  about: ({ theme, name: culprit }) =>
    `${culprit}${theme === 'classic' ? '' : ' (unser Mister X)'} versteckt sich, und fünf Detektive suchen.`,
  choices: 'Deine Rolle',
  seat: ({ role: seat, theme }) => (seat === 'culprit' && theme === 'classic' ? 'Versteckt sich' : names.seat(seat)),
  missing: 'Ohne Rolle geht’s nicht weiter',
};

const squad: Setup['squad'] = {
  title: 'Stell dein Team zusammen',
  about: 'Wer nimmt die anderen Plätze?',
  roster: { allies: 'An deiner Seite', hunters: 'Dir auf den Fersen' },
  rosterHint: 'Tipp ein Gesicht an und tauf es um. Der Yard merkt sich das.',
  shuffle: 'Alberne Namen',
  usual: 'Echte Namen',
  choices: 'Dein Team',
  now: {
    name: 'Sofort spielen',
    about: 'Die KI spielt die anderen Plätze. Freunde können später noch einen übernehmen.',
  },
  friends: {
    name: 'Erst Freunde holen',
    about: 'Verschick einen Link und starte, wann du willst. Freie Plätze spielt die KI.',
  },
  length: 'Wie viel Zeit hast du?',
  lengths: 'Spiellänge wählen',
  start: 'Spiel starten',
};

const launch: Setup['launch'] = {
  you: (who) => `Du bist ${who.name}`,
  goal: (you, culprit, count) =>
    you.role === 'culprit'
      ? `Fünf Detektive sind schon unterwegs. Bleib ${rounds(count)} lang auf freiem Fuß.`
      : `Finde ${culprit.name} in höchstens ${roundsDative(count)}.`,
  refused: {
    title: refused,
    about: 'Der Server hat geantwortet, konnte aber kein Spiel starten. Verloren ist nichts.',
  },
  toMenu: 'Zurück zum Menü',
  retry: 'Noch einmal',
};

const challenge: Setup['challenge'] = {
  wanted: 'Gesucht',
  ran: (count, gotAway) =>
    gotAway
      ? { before: 'Entkommen nach ', strong: roundsDative(count), after: '' }
      : { before: '', strong: rounds(count), after: ' auf der Flucht' },
  dare: { gotAway: 'Entkommst du auch?', caught: 'Hältst du länger durch?' },
  terms: (you, count) =>
    `Du bist ${you.name}. Gleicher Start, dieselben fünf Detektive im Nacken. Halte ${rounds(count)} durch, und ${cityOf(you.theme)} gehört dir.`,
  length: (game, about) => `${game}: ${about}.`,
  name: 'Dein Name',
  start: 'Nichts wie weg',
  opening: 'Dein Fall wird geöffnet…',
  menu: 'Hauptmenü',
  back: 'Zurück',
  refused: `${refused}. Bitte versuch es noch mal.`,
  broken: {
    title: 'Die Spur ist kalt',
    about: 'Von diesem Link fehlt ein Stück. Lass ihn dir noch mal schicken, oder starte deine eigene Jagd.',
  },
};

const file: Setup['file'] = {
  title: 'Deine Akte',
  close: 'Akte schließen',
  wardrobe: { open: 'Zum Kleiderschrank', about: 'Verkleidungen für Mister X und Lack für Taxis und Busse' },
  detective: 'Als Detektiv',
  fugitive: 'Als Mister X',
  stats: {
    games: 'Spiele',
    captures: 'Gefasst',
    escapes: 'Entkommen',
    bestStreak: 'Beste Siegesserie',
    quickestCapture: 'Schnellste Festnahme',
    longestRun: 'Längste Flucht',
  },
  rounds,
  notYet: '–',
  medals: (won, of) => `Medaillen: ${won} von ${of}`,
  shelves: { fugitive: 'Auf der Flucht', detective: 'Im Team', daily: 'Fall des Tages' },
};

export const setup: Setup = {
  brand: { name: 'SCOTLAND YARD', about: 'Ego-Perspektive' },
  page: 'Spiel einrichten',
  sound: { turnOn: 'Ton einschalten', turnOff: 'Ton ausschalten' },
  howToPlay: 'So geht’s',
  steps: {
    progress: 'Schritte bis zum Spiel',
    names: { welcome: 'Lage', theme: 'Welt', name: 'Deckname', role: 'Rolle', options: 'Team' },
    done: (step) => `${step}, erledigt`,
  },
  eyebrow: 'Mach dich bereit für die Jagd',
  footer: 'Fang Mister X · oder sei Mister X',
  back: 'Zurück',
  next: 'Weiter',
  newPlayer: 'Grünschnabel',
  title,
  world,
  name,
  role,
  squad,
  launch,
  challenge,
  file,
};
