import type { GameLength, RoleType } from '@yard/shared-utils';
import type { MedalSide } from '../../core/medals';
import type { ThemeName } from '../../core/theme-registry';
import type { Person } from '../facts';
import { allOf, rounds } from './numbers';
import { themes } from './themes';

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
  /** Offers whichever length the big button doesn't. */
  otherLength: (length: GameLength, count: number) =>
    length === 'full' ? `Got longer? Play the full ${rounds(count)}` : `In a hurry? Play a quick ${rounds(count)}`,
  tour: 'See what’s in the game',
};

const world = {
  title: 'Choose your world',
  about: 'Each world has its own cast, its own London and its own way to get about.',
  /** Under each world's name. */
  cast: (theme: ThemeName) =>
    theme === 'classic' ? 'Mr. X vs five detectives' : `${themes[theme].culprit} vs ${allOf(themes[theme].detectives)}`,
};

const name = {
  title: 'What’s your name?',
  about: 'The other players will see it. So will Mr. X.',
  label: 'Player name',
  example: 'Detective Alice',
  missing: 'Enter a name to continue',
};

const seatOf = (role: RoleType) =>
  role === 'culprit' ? themes.classic.culprit : themes.classic.detectives[Number(role.slice(-1)) - 1];

const role = {
  title: 'Pick your role',
  about: (culprit: Person) =>
    `${culprit.theme === 'classic' ? 'Mr. X' : `${culprit.name} (our Mr. X)`} hides, and five detectives go looking.`,
  choices: 'Choose your role',
  /** Under the character's name: their seat or, where the name is the seat, what they do. About 14 letters. */
  seat: ({ role, theme }: Person) => {
    if (theme !== 'classic') return seatOf(role);
    return role === 'culprit' ? 'Hides' : 'Pursues';
  },
  missing: 'Pick a role to continue',
};

const squad = {
  title: 'Assemble your squad',
  about: 'Who’s taking the other seats?',
  choices: 'Choose your squad',
  now: { name: 'Play now', about: 'AI plays the other seats. Friends can still join later and take one over.' },
  friends: {
    name: 'Gather friends first',
    about: 'Share a link and start when you’re ready. AI plays any seat nobody takes.',
  },
  length: 'How long have you got?',
  lengths: 'Choose how long to play',
  start: 'Start game',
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
    `You are ${you.name}. Same starting stop, same five detectives on your tail. Survive ${rounds(count)} and London is yours.`,
  /** "Quick game: 12 rounds, about 8 minutes." */
  length: (name: string, about: string) => `${name}: ${about}.`,
  name: 'Your name',
  start: 'Start running',
  opening: 'Opening London…',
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
  steps: {
    progress: 'Game setup progress',
    /** Five of them side by side at the top of a phone: about 9 letters each. */
    names: { welcome: 'Briefing', theme: 'World', name: 'Identity', role: 'Role', options: 'Squad' },
    done: (step: string) => `${step}, done`,
  },
  eyebrow: 'Prepare for the pursuit',
  footer: 'Catch Mr. X · or be Mr. X',
  back: 'Back',
  next: 'Next',
  /** Whoever plays without giving a name. */
  newPlayer: 'Rookie',
  title,
  world,
  name,
  role,
  squad,
  launch,
  challenge,
  file,
};
