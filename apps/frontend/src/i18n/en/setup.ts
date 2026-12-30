import type { Difficulty, GameLength } from '@yard/shared-utils';
import type { MedalSide } from '../../core/medals';
import type { Person } from '../facts';
import { names } from './names';
import { rounds } from './numbers';
import { cityOf } from './places';

/** Buttons on the title screen: about 16 letters. */
const play: Record<GameLength, string> = { quick: 'Quick play', full: 'Full game' };

/** `city` is a guess from the player's address, in English and always as it stands. */
function welcome(name: string | null, city: string | null): string {
  if (name) return city ? `Welcome back, ${name}. How’s ${city}?` : `Welcome back, ${name}`;
  return city ? `Welcome, detective. ${city} speaks highly of you.` : 'Welcome, detective';
}

const title = {
  /** The name of the game on two lines, in enormous letters: about 9 on each. */
  name: { first: 'Scotland', second: 'Yard' },
  welcome,
  line: 'One fugitive. Five detectives. All of London.',
  continue: 'Continue game',
  play,
  newGame: 'New game',
  today: 'Today’s case',
  /** `about` says "12 rounds, about 8 minutes". */
  note: (length: GameLength, about: string) => `${play[length]}: ${about}, against the AI.`,
  tour: 'See what’s in the game',
};

const world = {
  title: 'Choose your world',
};

const name = {
  title: 'What’s your name?',
};

const role = {
  title: 'Pick your role',
  about: (culprit: Person) =>
    `${culprit.theme === 'classic' ? 'Mr. X' : `${culprit.name} (our Mr. X)`} hides, and five detectives go looking.`,
  /** Under the character's name: their seat or, for Mr. X himself, what he does. About 14 letters. */
  seat: ({ role, theme }: Person) => (role === 'culprit' && theme === 'classic' ? 'Hides' : names.seat(role)),
};

const squad = {
  about: 'Who’s taking the other seats?',
  rename: 'Rename the detectives',
  /** Over the portraits of the detectives the player isn't, up to 24 letters each. */
  roster: { allies: 'Your squad', hunters: 'Hot on your heels' },
  /** Under them, up to 60 letters. */
  rosterHint: 'Tap a face to rename it. The names stay for next time.',
  /** Two small buttons side by side, up to 18 letters each. */
  shuffle: 'Silly names',
  usual: 'Usual names',
  now: { name: 'Play now', about: 'AI plays the other seats. Friends can still join later and take one over.' },
  friends: {
    name: 'Gather friends first',
    about: 'Share a link and start when you’re ready. AI plays any seat nobody takes.',
  },
  length: 'How long have you got?',
  start: 'Start game',
};

/** How well the AI plays against the player. */
const difficulty = {
  title: 'How good should the AI be?',
  /** Three small buttons side by side, up to 10 letters each. */
  names: { easy: 'Easy', normal: 'Normal', hard: 'Hard' } satisfies Record<Difficulty, string>,
  /** For whoever plays Mr. X. One line, like the next ones: up to 75 letters. */
  detectives: {
    easy: 'The detectives stop to look in shop windows.',
    normal: 'The detectives know what they’re doing.',
    hard: 'The detectives work together and cut off every way out.',
  } satisfies Record<Difficulty, string>,
  /** For the detectives. */
  fugitive: (level: Difficulty, { name: who }: Person): string =>
    ({
      easy: `${who} gets careless and leaves a trail.`,
      normal: `${who} knows the city and thinks ahead.`,
      hard: `${who} hardly ever makes a mistake.`,
    })[level],
};

const launch = {
  you: (who: Person) => `You are ${who.name}`,
  goal: (you: Person, culprit: Person, count: number) =>
    you.role === 'culprit'
      ? `Five detectives are on their way. Stay free for ${rounds(count)}.`
      : `Find ${culprit.name} within ${rounds(count)}.`,
  refused: {
    title: 'The Yard couldn’t open your case',
    about: 'The server answered, but it couldn’t start a game. Nothing was lost.',
  },
  toMenu: 'Back to the menu',
  retry: 'Try again',
};

/** A friend's result, sent as a link: "beat that". The poster shows their name in the middle. */
const challenge = {
  /** In large capitals across a poster: about 10 letters. */
  wanted: 'Wanted',
  /** Reads on from the friend's name above it. `strong` is in bold. */
  ran: (count: number, gotAway: boolean) =>
    gotAway
      ? { before: 'Got clean away after ', strong: rounds(count), after: '' }
      : { before: 'On the run for ', strong: rounds(count), after: '' },
  dare: { gotAway: 'Can you get away too?', caught: 'Can you last longer?' },
  terms: (you: Person, count: number) =>
    `You are ${you.name}. Same starting stop, same five detectives on your tail. Survive ${rounds(count)} and ${cityOf(you.theme)} is yours.`,
  /** "Quick game: 12 rounds, about 8 minutes." */
  length: (name: string, about: string) => `${name}: ${about}.`,
  name: 'Your name',
  start: 'Start running',
  opening: 'Opening your case…',
  menu: 'Main menu',
  back: 'Back',
  refused: 'The Yard couldn’t open your case. Please try again.',
  broken: {
    title: 'The trail has gone cold',
    about: 'This challenge link is incomplete. Ask your friend to send it again, or start a chase of your own.',
  },
};

const shelves: Record<MedalSide, string> = {
  fugitive: 'On the run',
  detective: 'On the squad',
  daily: 'Daily case',
};

/** The player's own file: ranks, seals and medals. */
const file = {
  title: 'Your file',
  close: 'Close your file',
  wardrobe: { open: 'Open the wardrobe', about: 'Disguises for Mr. X, and paint for the taxis and buses' },
  detective: 'As a detective',
  fugitive: 'As the fugitive',
  stats: {
    games: 'Games played',
    captures: 'Captures',
    escapes: 'Escapes',
    bestStreak: 'Best winning streak',
    quickestCapture: 'Quickest capture',
    longestRun: 'Longest run',
  },
  rounds,
  notYet: '–',
  medals: (won: number, of: number) => `Medals: ${won} of ${of}`,
  shelves,
};

export const setup = {
  /** In the corner of every page, small and in capitals. */
  brand: { name: 'SCOTLAND YARD', about: 'first-person' },
  page: 'Game setup',
  sound: { turnOn: 'Turn sound on', turnOff: 'Turn sound off' },
  howToPlay: 'How to play',
  back: 'Back',
  /** Whoever plays without giving a name. */
  newPlayer: 'Rookie',
  title,
  world,
  name,
  role,
  squad,
  difficulty,
  launch,
  challenge,
  file,
};
