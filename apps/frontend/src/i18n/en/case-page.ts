import type { Stamp } from '../../core/casebook';
import type { Ticket as AnyTicket, Stop } from '../facts';
import { daily } from './daily';
import { nameOf, whereIs } from './places';
import { themes } from './themes';

type Ticket = Exclude<AnyTicket, 'river' | 'double'>;

const spots = (count: number) => (count === 1 ? '1 place' : `${count} places`);
const away = (stops: number) => (stops === 1 ? 'one stop away' : `${stops} stops away`);
const inRaids = (raids: number) => (raids === 1 ? 'in 1 raid' : `in ${raids} raids`);
const day = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
const longDate = (date: Date) => day(date, { weekday: 'long', day: 'numeric', month: 'long' });

/** How many lamps went out after a witness or a raid. */
function narrowed(before: number, after: number): string {
  if (after === 1) return 'Only one lamp still burning. Go and get him.';
  if (before === after) return `Nothing new there. Still ${after} left.`;
  return `That rules out ${spots(before - after)}. ${after} left.`;
}

/** Tickets in a trail: three to five of them. */
const HOW_MANY = ['no', 'one', 'two', 'three', 'four', 'five'];

const follow: Record<Ticket, string> = {
  taxi: 'Follow the taxi',
  bus: 'Follow the bus',
  underground: 'Follow the Tube',
  secret: 'Follow the secret ticket',
};

/** The newsreel that plays when the case closes. `dispatch` is read out over the radio, a breath per line. */
const film = {
  band: 'Police band',
  dispatch: (hideout: Stop, caught: boolean) =>
    caught
      ? ['All units, all units.', `We have him ${whereIs(hideout)}.`, 'Good work, detective.']
      : ['All units, stand down.', `He was ${whereIs(hideout)} all along.`, 'He’s in the wind.'],
  /** Over the frozen picture: about 16 letters. */
  kicker: { caught: 'Gotcha, Mr. X', escaped: 'He got away' },
  near: (landmark: Stop) => `Near ${nameOf(landmark)}`,
  caught: (raid: number, of: number) => `Caught on raid ${raid} of ${of}`,
  escaped: (raids: number) => `${raids} raids, no arrest`,
};

/** After the case is closed. */
const verdict = {
  title: (raids: number, caught: boolean) => (caught ? `Got him in ${raids}` : 'He got away'),
  hideout: (hideout: Stop, landmark: Stop | null) =>
    `He was hiding ${whereIs(hideout)}${landmark ? `, near ${nameOf(landmark)}` : ''}.`,
  share: 'Share your result',
  copied: 'Copied. Paste it anywhere.',
  another: 'Play another case',
  watch: { caught: 'Watch the arrest', escaped: 'Watch the tape' },
  /** Four in a row under big figures: about 9 letters each. */
  record: { played: 'Played', caught: 'Caught', streak: 'Streak', best: 'Best' },
  percent: (share: number) => `${share}%`,
  spread: 'Arrests by number of raids',
  /** Counts down to midnight. `strong` is in bold. */
  next: (hours: number, minutes: number) => ({
    before: 'Next case in ',
    strong: hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`,
    after: '',
  }),
  filed: 'Already in your casebook, exactly as you left it.',
  practice: 'A practice case, so it doesn’t count towards your streak.',
  old: 'An old case, so it doesn’t count towards your streak.',
  openCasebook: 'Open your casebook',
  fullGame: 'Chase him for real in the full game',
  dayBefore: 'Open the case before this one',
};

/** The picture a player shares, and the buttons under it. */
const picture = {
  /** Top right of the picture, beside the case's name: about 20 letters. */
  name: 'Daily Mr. X',
  alt: (caseName: string, outcome: string, dare: string) => `To share: ${caseName}. ${outcome}. ${dare}`,
  share: 'Share the picture',
  save: 'Save the picture',
  saved: 'Picture saved. It gives nothing away.',
};

/** On the board. */
const map = {
  label: (lamps: number) => `Map of London with ${lamps} ${lamps === 1 ? 'lamp' : 'lamps'} lit`,
  /** Under the stop where the trail starts: about 14 letters. */
  lastSeen: 'Last seen',
};

/** Rubber stamps across a small photograph: about 10 letters. */
const stamps: Record<Stamp, string> = {
  caught: 'Caught',
  escaped: 'Escaped',
  unsolved: 'Unsolved',
  unfiled: 'No record',
  open: 'Open',
};

interface Card {
  number: number;
  date: Date;
  stamp: Stamp;
  /** Null when he wasn't caught, or nobody wrote down how. */
  raids: number | null;
  playable: boolean;
}

function summary(played: number, solved: number): string {
  if (played === 0) return 'Nothing solved yet. Pick a file, any file.';
  if (solved === 0) return 'He is winning. Do something about it.';
  return solved === played ? 'He has yet to get past you.' : 'One man, a great many hats.';
}

const book = {
  tab: 'Your casebook: Daily Mr. X',
  title: 'Casebook',
  notes: 'Your record',
  summary,
  /** Four in a row under big figures: about 9 letters each. */
  record: { played: 'Played', solved: 'Solved', streak: 'Streak', best: 'Best' },
  raids: ['First raid', 'Second raid', 'Third raid'],
  key: 'Red thread ties a streak together. An old case never adds to it.',
  late: (count: number) =>
    `The totals include ${count === 1 ? '1 old case' : `${count} old cases`} played after the day.`,
  unfiled: (count: number) =>
    count === 1
      ? '1 earlier result counts in the totals, but its day was never written down.'
      : `${count} earlier results count in the totals, but their days were never written down.`,
  empty: (first: Date) => `The first case opens on ${longDate(first)}.`,
  stamps,
  /** Small, under the stamp. */
  inRaids,
  number: (number: number) => `No. ${number}`,
  today: 'Today',
  /** "Mon 21 Dec", on a small card. */
  date: (date: Date) => day(date, { weekday: 'short', day: 'numeric', month: 'short' }),
  /** Read aloud for the whole card. */
  card: ({ number, date, stamp, raids, playable }: Card) => {
    const result = stamps[stamp].toLowerCase() + (raids === null ? '' : ` ${inRaids(raids)}`);
    return `Case ${number}, ${longDate(date)}: ${result}.${playable ? ' Play it' : ''}`;
  },
};

/** The daily puzzle and the casebook that keeps its results. `Stop`s here are always in Classic London. */
export const casePage = {
  home: 'Scotland Yard',
  today: 'Today’s case',
  casebook: 'Casebook',
  sound: { on: 'Sound on', off: 'Sound off' },
  file: 'Case file',
  justForFun: 'Just for fun',
  longDate,
  title: 'Where is Mr. X?',
  /** Then his tickets, in a row. `strong` is in bold. */
  brief: (start: Stop, tickets: number) => ({
    before: 'Last seen at ',
    strong: nameOf(start),
    after: `. Since then he has used ${HOW_MANY[tickets] ?? tickets} tickets:`,
  }),
  ticket: (number: number, ticket: Ticket) =>
    `Ticket ${number}, ${themes.classic.transportationShort[ticket]}. Show where it could have taken him`,
  follow,
  /** The big button before a lamp is picked. */
  pick: 'Tap a lit lamp to raid it',
  raid: (stop: Stop) => `Raid ${nameOf(stop)}`,
  /** The first witness, then every one after. */
  question: { first: 'Question a witness', next: 'Question another witness' },
  intro: 'Follow his tickets to light up everywhere he could be.',
  followed: (lamps: number) => `He could be in ${spots(lamps)}.`,
  narrowed,
  missed: (before: number, after: number) => `Not there. ${narrowed(before, after)}`,
  raidsLeft: (count: number) =>
    count === 1 ? 'One raid left. Miss this one and he’s gone.' : `${count} raids left. Lose them all and he’s gone.`,
  list: 'Choose a stop from a list',
  lamps: 'Lit lamps',
  /** One line of that list. The landmark is missing when the stop is one itself. */
  spot: (stop: Stop, landmark: Stop | null) => (landmark ? `${nameOf(stop)}, near ${nameOf(landmark)}` : nameOf(stop)),
  aboutPractice: 'A random case that doesn’t count towards your streak.',
  aboutDaily: 'One case a day, the same for everyone, with a new one at midnight.',
  random: 'Play a random case',
  empty: (stop: Stop, stops: number) => `${nameOf(stop)} was empty. He’s ${away(stops)}.`,
  quote: (words: string) => `“${words}”`,
  caseName: daily.evidence.caseName,
  film,
  verdict,
  picture,
  map,
  book,
};
