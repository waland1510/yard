import type { Ending, MoveType, Player, RoleType } from '@yard/shared-utils';
import { issuerFor } from './career-ranks';
import type { CaseReview, CaseRound, CaseStep, DetectiveCredit, TurningPoint } from './case-review';
import { placeOf } from './chase-story';
import { castList, castName } from './front-page-copy';
import { characterFor, type Theme, transportLabel } from './theme-registry';

export interface Cast {
  /** The game's code. Every device chooses its words from it, so friends on a call read the same file. */
  channel: string;
  players: readonly Player[];
  theme: Theme;
}

export interface ReviewNote {
  title: string;
  text: string;
}

export interface CreditNote extends ReviewNote {
  role: RoleType;
  /** A human's own name, or the character's for an AI seat. */
  name: string;
  /** The part played. The same as `name` for an AI seat. */
  character: string;
}

interface Scene {
  /** The step of the review this moment is shown on. */
  step: number;
  round: number;
  /** Where the fugitive really was. */
  stop: number;
  /**
   * Lamps lit when it happened: before the detective's move for an arrest made, missed or out of
   * reach for want of a ticket, once the fugitive had moved for a search blown open or at its
   * widest, and at the end of the round otherwise.
   */
  lamps: number;
}

type Ride = Exclude<MoveType, 'river'>;

export type Moment = Scene &
  (
    | {
        kind: 'closest-call';
        detective: RoleType;
        gap: number;
        /** The round was the first half of a double move, so no detective had a turn in it. */
        passing: boolean;
      }
    | {
        kind: 'tightest-net';
        /** The squad won, and from the end of this round on never had more than FEW_LAMPS lit. */
        held: boolean;
        /** No round without a sighting ended with fewer lamps lit. */
        tightest: boolean;
      }
    | {
        /** For a double, `round` and `stop` are its second move's, when the squad could first reply. */
        kind: 'blown-open';
        by: 'secret' | 'double' | 'river' | Ride;
        /** Lamps lit going into the turn: fewer than `lamps`, which is more than FEW_LAMPS. */
        was: number;
      }
    | {
        kind: 'missed-arrest';
        detective: RoleType;
        /** One of these, which the detective held, led straight to `stop`. */
        ticket: Ride;
        elsewhere: number;
      }
    | {
        /** One ride from `stop`, and holding no ticket for any line that went there. */
        kind: 'no-ticket';
        detective: RoleType;
        needed: readonly Ride[];
      }
    | { kind: 'widest-search' }
    | { kind: 'caught'; detective: RoleType }
    | {
        kind: 'cornered';
        /** As `corneredBy` gives it: the last to arrive first. */
        wall: readonly RoleType[];
      }
    | {
        /** The nearest detective when the last round ended. */
        kind: 'escaped';
        detective: RoleType;
        gap: number;
      }
    | { kind: 'stranded' }
  );

export type Credit =
  | { kind: 'arrest' | 'door'; role: RoleType; round: number; stop: number }
  /**
   * Lamps ruled out by stepping onto a lit stop or by standing where one would have lit.
   * `lamps-out` is for the one detective who ruled out more than any other.
   */
  | { kind: 'lamps-out' | 'lamps-dark'; role: RoleType; lamps: number }
  /** `lead` counts rounds ended as the nearest detective, `heels` rounds ended one stop away. */
  | { kind: 'lead' | 'heels'; role: RoleType; rounds: number }
  /** `nearest` is for the one detective who came nearer than all the others, in a game without an arrest. */
  | { kind: 'nearest' | 'best-approach'; role: RoleType; round: number; gap: number }
  /** Never nearer than `gap`, which is three stops or more. */
  | { kind: 'far-side'; role: RoleType; gap: number }
  /** `next-door` counts the rounds ended one stop from a detective, `on-the-run` the rounds played. */
  | { kind: 'next-door' | 'on-the-run'; role: 'culprit'; rounds: number }
  /** Rounds that ended on a single lamp, the right one, with the chase still going. */
  | { kind: 'pinned'; role: 'culprit'; times: number }
  /** No detective came nearer than `gap`, which is three stops or more. */
  | { kind: 'out-of-reach'; role: 'culprit'; gap: number }
  /** The most lamps a round ended on once the fugitive had been seen, and more than FEW_LAMPS. */
  | { kind: 'widest-net'; role: 'culprit'; round: number; lamps: number };

export type MomentKey =
  | Exclude<Moment['kind'], 'tightest-net' | 'blown-open' | 'missed-arrest'>
  | 'closest-passing'
  | 'net-held'
  | 'net-best'
  | 'net-slipped'
  | 'blown-secret'
  | 'blown-double'
  | 'blown-river'
  | 'blown-ride'
  | 'missed-few'
  | 'missed-many';

interface Entry {
  title: string;
  lines: readonly string[];
}

/** The live caption calls a search this small tight: "Only 5 places left to hide". */
export const FEW_LAMPS = 5;
const FAR = 3;

/**
 * Words in braces are filled in per moment. A counted one ({lamps}, {was}, {gap}, {rounds}) may be
 * "one lamp" or "14 lamps", so it never opens a sentence and never governs a verb that would have
 * to agree with it. {count} is the bare number of lamps, for a search blown open, where it is
 * never one. {ticket} never follows "a" or "an". Nobody is he, she or you: both sides read the
 * same file, in every theme. A lamp count is the end of the round's, as the chart shows it, unless
 * the line says when it was taken.
 */
export const MOMENT_COPY: Record<MomentKey, Entry> = {
  'closest-call': {
    title: 'The closest call',
    lines: [
      'At the end of round {round} {detective} was {gap} from {fugitive}, who was {where}. No detective ended a round nearer without making an arrest.',
      'Round {round} ended with {fugitive} {where}, {detective} standing {gap} away and {lamps} lit. Short of an arrest, no round ended closer.',
      '{detective} finished round {round} standing {gap} from {fugitive}, with {lamps} to choose from. The right one was {stop}.',
      'Round {round} was the nearest miss on the chart. {detective} ended it {gap} short of {stop}, with {lamps} lit.',
    ],
  },
  'closest-passing': {
    title: 'The closest call',
    lines: [
      'Halfway through the {ticket} ticket in round {round}, {fugitive} was {where} and {detective} was {gap} away. The second move came before anyone could close in.',
      'Round {round} was the first of two moves on the {ticket} ticket. It left {fugitive} {where}, {gap} from {detective}, with the second move still to play.',
      '{fugitive} paused {where} in round {round}, between the two moves of the {ticket} ticket, {gap} from {detective}. No round ended closer without an arrest.',
    ],
  },
  'net-held': {
    title: 'The net held',
    lines: [
      'By round {round} the squad had it down to {lamps}. {fugitive} was {where}, and never got clear again.',
      'From round {round} the search stayed small: {lamps} lit, with {fugitive} {where}. The rest was legwork.',
      'Round {round}: {lamps} lit and {fugitive} {where}. The squad kept the net tight until it closed.',
    ],
  },
  'net-best': {
    title: 'Through the net',
    lines: [
      'Sightings aside, the search was never tighter than in round {round}: {lamps} lit, and {fugitive} {where}. Nobody got there.',
      'Round {round} was the squad’s best without a sighting: {lamps} lit, with {fugitive} {where}. The moment passed.',
      'No round without a sighting ended tighter than round {round}: {lamps} lit, and {fugitive} {where}, as the map said. That was as near as the lamps came.',
    ],
  },
  'net-slipped': {
    title: 'Through the net',
    lines: [
      'By round {round} the squad had it down to {lamps}. {fugitive} was {where}, just as the map said, and left before anyone arrived.',
      'Round {round} ended with {lamps} lit and {fugitive} {where}. Nobody got there.',
      'The squad closed round {round} with {lamps} lit. {fugitive} was {where}, and was gone a move later.',
    ],
  },
  'blown-secret': {
    title: 'The lamps came back',
    lines: [
      'The squad had {was} lit going into round {round}. One {ticket} ticket later it was {lamps}.',
      '{fugitive} showed the {ticket} ticket in round {round} and nothing else. The search went from {was} to {count}.',
      'Round {round}: no word on how {fugitive} travelled, so every stop within reach had to be lit. From {was} to {count}.',
      'From {was} to {count} on a single {ticket} ticket. {fugitive} had gone to {stop}, now one lamp in a crowd.',
    ],
  },
  'blown-double': {
    title: 'Twice in one turn',
    lines: [
      '{fugitive} played the {ticket} ticket and moved twice, in {span}, before the squad moved once. From {was} to {count}.',
      'Two moves, one turn. The squad had {was} lit going into {span}, and {lamps} by the time it could reply.',
      'The {ticket} ticket took up {span}. By the time a detective could answer, {fugitive} was {where} and {was} had become {lamps}.',
    ],
  },
  'blown-river': {
    title: 'Away by {ticket}',
    lines: [
      'No detective can follow by {ticket}. {fugitive} took it in round {round}, and the search went from {was} to {count}.',
      'The {ticket} is {fugitive}’s alone. In round {round} it led to {stop}, and {was} became {count}.',
      'Round {round}: a ride nobody saw, by a way nobody else could take. {fugitive} arrived {where}, and the squad lit {lamps} and hoped.',
    ],
  },
  'blown-ride': {
    title: 'One ride, {count} lamps',
    lines: [
      'The squad had {was} lit going into round {round}. One {ticket} ride later it was {lamps}.',
      'No trick to it. {fugitive} took the {ticket} in round {round}, in plain view, and the search went from {was} to {count}.',
      'Round {round}: one {ticket} ticket, and too many places it could lead. From {was} to {count}, with {fugitive} {where}.',
    ],
  },
  'missed-few': {
    title: 'There for the taking',
    lines: [
      'Round {round}, with {detective} to move: {lamps} lit, and {fugitive} {where}, one {ticket} ticket away. {detective} went to {elsewhere}.',
      '{detective} could have reached {stop} on one {ticket} ticket in round {round}, and with {lamps} lit at the time it was worth a look. {detective} looked at {elsewhere}.',
      'When {detective} came to move in round {round} the squad had {lamps} lit, {fugitive} was {where}, and the {ticket} ticket that would have ended it was in hand. {detective} went to {elsewhere}.',
      'The arrest was one {ticket} ticket from {detective} in round {round}, with {lamps} lit at that moment to point the way. {elsewhere} got the visit instead.',
    ],
  },
  'missed-many': {
    title: 'Lost in the lamps',
    lines: [
      '{detective} was one {ticket} ticket from {fugitive} in round {round} and went to {elsewhere}. With {lamps} lit at the time, nobody could call it a mistake.',
      'The arrest was one {ticket} ticket from {detective} in round {round}. With {lamps} lit when the turn came, there was no telling.',
      'Round {round}, with {detective} to move: {fugitive} {where}, one {ticket} ticket away, and {lamps} lit. {detective} tried {elsewhere}.',
    ],
  },
  'no-ticket': {
    title: 'The wrong tickets',
    lines: [
      '{detective} stood one stop from {fugitive} in round {round}, and the only way across was by {ticket}. {detective} had no such ticket left.',
      'Round {round}: {fugitive} {where}, {detective} one stop away, and not one {ticket} ticket left to get there.',
      'One {ticket} ticket would have ended it in round {round}. {detective} had none when the turn came, with {lamps} lit and {fugitive} {where}.',
    ],
  },
  'widest-search': {
    title: 'Anybody’s guess',
    lines: [
      'In round {round} the squad had {lamps} lit before a detective moved. {fugitive} was {where}.',
      'Round {round}, before the squad replied: {lamps} lit, and the right one was {stop}.',
      'The squad had {lamps} to choose from once {fugitive} had moved in round {round}. The right one was {stop}.',
    ],
  },
  caught: {
    title: 'The arrest',
    lines: [
      '{detective} arrived {where} in round {round}. {fugitive} was already there.',
      'It ended {where} in round {round}. {detective} had {lamps} to pick from and picked the right one.',
      'Round {round}, {stop}. {detective} made the arrest, and the file was closed.',
      '{fugitive} was {where} when {detective} got there in round {round}. That was the end of the chase.',
    ],
  },
  cornered: {
    title: 'Cornered',
    lines: [
      'No arrest was needed. By round {round}, {detective} stood in every way out of {stop}, and {fugitive} had nowhere to go.',
      '{fugitive} reached {stop} in round {round}, and by the end of the round every way out was taken. {detective} had closed the last of them.',
      'Round {round}: {fugitive} {where}, with a ticket in hand and nowhere to spend it. {detective} had seen to that.',
    ],
  },
  escaped: {
    title: 'Got clean away',
    lines: [
      '{fugitive} lasted all {rounds}. The last sighting was {where}, with {detective} nearest and {gap} short.',
      'After {rounds} {fugitive} was still at large {where}. The nearest detective, {detective}, was {gap} away.',
      'The last move ended {where}, in full view. {detective} was nearest, {gap} off, and the squad was out of rounds.',
    ],
  },
  stranded: {
    title: 'The squad stranded',
    lines: [
      'By round {round} no detective had a move left to make. {fugitive} was {where} and did not need one.',
      'The chase stopped in round {round} because the squad could not go on. {fugitive}, {where}, could.',
      'Round {round}: every detective was stuck. {fugitive} won from {stop} without taking another step.',
    ],
  },
};

/** Each stands under its player's name, so none repeats it. */
export const CREDIT_COPY: Record<Credit['kind'], Entry> = {
  arrest: {
    title: 'Arresting officer',
    lines: [
      'Made the arrest {where} in round {round}.',
      'Reached {stop} in round {round} and found {fugitive} in.',
      'Was {where} in round {round} when it counted. So was {fugitive}.',
    ],
  },
  door: {
    title: 'Held the door',
    lines: [
      'Stood in a way out of {stop} in round {round}. It was enough.',
      'Blocked a way out of {stop} and left {fugitive} to work out the rest.',
      'Made no arrest and did not need to. Was standing in the way in round {round}.',
      'Held one of the ways out of {stop} in round {round}, and that was that.',
      'Was one of the reasons {fugitive} could not leave {stop}.',
    ],
  },
  'lamps-out': {
    title: 'Most lamps out',
    lines: [
      'Accounted for {lamps}, more than anyone else on the squad.',
      'Ruled out {lamps}. Nobody ruled out more.',
      'Answered for {lamps}. Somebody has to be in the places where {fugitive} is not.',
    ],
  },
  'lamps-dark': {
    title: 'Lamps out',
    lines: [
      'Ruled out {lamps} the slow way, by being there.',
      'Crossed {lamps} off the map in person.',
      'Accounted for {lamps}. {fugitive} was elsewhere.',
      'Was there to rule out {lamps}.',
      'Ruled out {lamps}. Not there either.',
    ],
  },
  lead: {
    title: 'Leading the pack',
    lines: [
      'The nearest detective at the end of {rounds}.',
      'Ended {rounds} nearer to {fugitive} than the rest of the squad.',
      'Was the squad’s nearest for {rounds}. {fugitive} kept looking back.',
      'Closest of the squad when {rounds} ended.',
      'At the end of {rounds}, the detective {fugitive} had most reason to watch.',
    ],
  },
  nearest: {
    title: 'Nearest of all',
    lines: [
      'Came nearer than anyone: {gap} away in round {round}.',
      'Was {gap} from {fugitive} at the end of round {round}. Nobody got closer.',
      'Got within {gap} in round {round}, the squad’s best.',
    ],
  },
  heels: {
    title: 'On the heels',
    lines: [
      'Ended {rounds} one stop from {fugitive}.',
      'Finished {rounds} one stop behind {fugitive}. It is the hardest stop to make up.',
      'Finished {rounds} next door to {fugitive}, which is persistence.',
      'Stood next door to {fugitive} when {rounds} ended. The door stayed shut.',
      'One stop short of {fugitive} at the end of {rounds}. Close is a kind of evidence.',
    ],
  },
  'best-approach': {
    title: 'Best approach',
    lines: [
      'Nearest in round {round}, at {gap}.',
      'Got within {gap} in round {round}, and no nearer.',
      'Closest in round {round}: {gap} away.',
      'Was {gap} away in round {round}. That was the high point.',
      'Round {round} was the nearest of it: {gap} away.',
    ],
  },
  'far-side': {
    title: 'The far side',
    lines: [
      'Never nearer than {gap}. Somebody has to mind the far side of the map.',
      'Kept {gap} or more from {fugitive} all night. The far side of the map was never safer.',
      'Best approach: {gap}. The streets searched were, at least, thoroughly searched.',
      'Came within {gap} of {fugitive} and no nearer. The view from there was excellent.',
      'Was never less than {gap} from the chase. Every squad needs a perimeter.',
    ],
  },
  'next-door': {
    title: 'Hidden in plain sight',
    lines: [
      'Ended {rounds} one stop from a detective and was not disturbed.',
      'Spent {rounds} next door to a detective. Nobody knocked.',
      'Sat one stop from a detective at the end of {rounds}. The detective had other plans.',
    ],
  },
  pinned: {
    title: 'One lamp, no arrest',
    lines: [
      'Was down to a single lamp {times}, and was gone before anyone arrived.',
      'Slipped a one-lamp net {times}.',
      'Sat under the only lamp lit {times}. Nobody came.',
    ],
  },
  'out-of-reach': {
    title: 'Out of reach',
    lines: [
      'No detective came nearer than {gap}.',
      'Kept the whole squad at {gap} or more, all night.',
      'The nearest anyone came was {gap}. Nobody saw the colour of the coat.',
    ],
  },
  'widest-net': {
    title: 'Lamps everywhere',
    lines: [
      'Had the squad lighting {lamps} at once in round {round}.',
      'In round {round} the squad had {lamps} lit. One of them was right.',
      'Stretched the search to {lamps} in round {round}.',
    ],
  },
  'on-the-run': {
    title: 'On the run',
    lines: [
      'At large for {rounds}.',
      'Lasted {rounds} with the whole squad looking.',
      'Stayed loose for {rounds}. Some nights are shorter than others.',
    ],
  },
};

export const REVIEW = {
  name: 'The Reconstruction',
  open: 'Reconstruct the chase',
  back: 'Back to the front page',
  page: 'Front page',
  map: 'Map of the chase',
  reach: 'How near the squad came',
  recentre: 'Re-centre the map',
  moments: 'Turning points',
  credits: 'For the record',
  round: 'Round',
  lineUp: 'The line-up',
  previous: 'Previous round',
  next: 'Next round',
  play: 'Play',
  pause: 'Pause',
  ticket: 'Ticket',
  sighting: 'Sighting',
  moment: 'Turning point',
  arrest: 'arrest',
} as const;

export const CHART = {
  title: 'The net',
  lamps: 'Lamps lit',
  gap: 'Nearest detective',
} as const;

type Slot =
  | 'fugitive'
  | 'detective'
  | 'stop'
  | 'where'
  | 'elsewhere'
  | 'round'
  | 'rounds'
  | 'times'
  | 'lamps'
  | 'count'
  | 'was'
  | 'gap'
  | 'span'
  | 'ticket';
type Words = Partial<Record<Slot, string>>;

const all = new Intl.ListFormat('en-GB', { type: 'conjunction' });
const either = new Intl.ListFormat('en-GB', { type: 'disjunction' });
const FREE: readonly Ending[] = ['escaped', 'stranded'];

function counted(count: number, one: string): string {
  if (count === 1) return `one ${one}`;
  return `${count === 0 ? 'no' : count} ${one}s`;
}

const lamps = (count: number) => counted(count, 'lamp');
const stops = (count: number) => counted(count, 'stop');
const rounds = (count: number) => counted(count, 'round');
const times = (count: number) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`);

function fill(line: string, words: Words): string {
  return line.replace(/\{(\w+)\}/g, (blank, slot: Slot) => words[slot] ?? blank);
}

function startingPoint(seed: string): number {
  let hash = 0x811c9dc5;
  for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return (hash ^ (hash >>> 15)) >>> 0;
}

/**
 * Starts each entry at a line the game's code fixes, and never says a line twice on one screen
 * while another is unused.
 */
function writer(channel: string) {
  const said = new Set<string>();
  return ({ title, lines }: Entry, tag: string, words: Words): ReviewNote => {
    const first = startingPoint(`${channel}:${tag}`);
    const turns = lines.map((_, turn) => lines[(first + turn) % lines.length]);
    const line = turns.find((unsaid) => !said.has(unsaid)) ?? turns[0];
    said.add(line);
    return { title: fill(title, words), text: fill(line, words) };
  };
}

export function momentKey(moment: Moment): MomentKey {
  if (moment.kind === 'closest-call') return moment.passing ? 'closest-passing' : 'closest-call';
  if (moment.kind === 'tightest-net') return moment.held ? 'net-held' : moment.tightest ? 'net-best' : 'net-slipped';
  if (moment.kind === 'missed-arrest') return moment.lamps <= FEW_LAMPS ? 'missed-few' : 'missed-many';
  if (moment.kind !== 'blown-open') return moment.kind;
  return moment.by === 'secret' || moment.by === 'double' || moment.by === 'river'
    ? `blown-${moment.by}`
    : 'blown-ride';
}

function momentWords(moment: Moment, { players, theme }: Cast): Words {
  const { at, label } = placeOf(moment.stop, theme.id);
  const words: Words = {
    fugitive: characterFor(theme, 'culprit').name,
    stop: label,
    where: `${at} ${label}`,
    round: String(moment.round),
    rounds: rounds(moment.round),
    lamps: lamps(moment.lamps),
  };
  const detective = 'detective' in moment ? castName(moment.detective, players, theme) : undefined;
  const gap = 'gap' in moment ? stops(moment.gap) : undefined;
  switch (moment.kind) {
    case 'closest-call':
      return { ...words, detective, gap, ticket: transportLabel(theme, 'double') };
    case 'blown-open':
      return {
        ...words,
        was: lamps(moment.was),
        count: String(moment.lamps),
        span: `rounds ${moment.round - 1} and ${moment.round}`,
        ticket: transportLabel(theme, moment.by),
      };
    case 'missed-arrest':
      return {
        ...words,
        detective,
        ticket: transportLabel(theme, moment.ticket),
        elsewhere: placeOf(moment.elsewhere, theme.id).label,
      };
    case 'no-ticket':
      return { ...words, detective, ticket: either.format(moment.needed.map((kind) => transportLabel(theme, kind))) };
    case 'cornered':
      return { ...words, detective: castList(moment.wall, players, theme) };
    default:
      return { ...words, detective, gap };
  }
}

function creditWords(credit: Credit, theme: Theme): Words {
  const place = 'stop' in credit ? placeOf(credit.stop, theme.id) : undefined;
  return {
    fugitive: characterFor(theme, 'culprit').name,
    stop: place?.label,
    where: place && `${place.at} ${place.label}`,
    round: 'round' in credit ? String(credit.round) : undefined,
    rounds: 'rounds' in credit ? rounds(credit.rounds) : undefined,
    times: 'times' in credit ? times(credit.times) : undefined,
    lamps: 'lamps' in credit ? lamps(credit.lamps) : undefined,
    gap: 'gap' in credit ? stops(credit.gap) : undefined,
  };
}

/** A moment reads the same on every device, whatever else each one chose to show beside it. */
export function writeMoments(moments: readonly Moment[], cast: Cast): ReviewNote[] {
  const write = writer(cast.channel);
  return moments.map((moment) => {
    const key = momentKey(moment);
    return write(MOMENT_COPY[key], `${key}:${moment.round}`, momentWords(moment, cast));
  });
}

export function writeCredits(credits: readonly Credit[], { channel, players, theme }: Cast): CreditNote[] {
  const write = writer(channel);
  return credits.map((credit) => ({
    ...write(CREDIT_COPY[credit.kind], `${credit.kind}:${credit.role}`, creditWords(credit, theme)),
    role: credit.role,
    name: castName(credit.role, players, theme),
    character: characterFor(theme, credit.role).name,
  }));
}

export interface ReviewHeader {
  kicker: string;
  heading: string;
  standfirst: string;
  /** Beside the marker the squad never saw. */
  truth: string;
  /** Beside the lamps, for a fugitive who never had them on the map. */
  belief: string;
}

export function writeHeader(ending: Ending, theme: Theme): ReviewHeader {
  const fugitive = characterFor(theme, 'culprit').name;
  return {
    kicker: `${issuerFor(theme.id)} · ${FREE.includes(ending) ? 'Still at large' : 'Case closed'}`,
    heading: REVIEW.name,
    standfirst: `Where ${fugitive} really was, against what the squad believed.`,
    truth: `Where ${fugitive} really was`,
    belief: `Lamps: where ${fugitive} could have been`,
  };
}

function netHeld({ ending, steps }: CaseReview, from: number): boolean {
  return !FREE.includes(ending) && steps.slice(from).every(({ lit }) => lit.size <= FEW_LAMPS);
}

function endingOf(scene: Scene, { ending, captor, wall, steps }: CaseReview): Moment | null {
  const { hunter, gap } = steps[scene.step];
  if (ending === 'caught') return captor ? { ...scene, kind: 'caught', detective: captor } : null;
  if (ending === 'cornered') return wall.length > 0 ? { ...scene, kind: 'cornered', wall } : null;
  if (ending === 'stranded') return { ...scene, kind: 'stranded' };
  return hunter && gap !== null ? { ...scene, kind: 'escaped', detective: hunter, gap } : null;
}

function momentOf(point: TurningPoint, review: CaseReview): Moment | null {
  const step = review.steps[point.step];
  const scene: Scene = { step: point.step, round: point.round, stop: step.hideout, lamps: step.lit.size };
  switch (point.kind) {
    case 'closest-call':
      return point.who && step.gap !== null
        ? {
            ...scene,
            kind: 'closest-call',
            detective: point.who,
            gap: step.gap,
            passing: step.double === 'first',
          }
        : null;
    case 'tightest-net':
      return {
        ...scene,
        kind: 'tightest-net',
        held: netHeld(review, point.step),
        tightest: review.rounds.every(({ sighting, lit }) => sighting || lit >= scene.lamps),
      };
    case 'blown-open': {
      const by = step.double === 'second' ? 'double' : step.transport === 'river' ? 'river' : (step.ticket ?? 'secret');
      return { ...scene, lamps: point.to, kind: 'blown-open', by, was: point.from };
    }
    case 'missed-arrest':
      return point.who && step.to !== null
        ? {
            ...scene,
            lamps: point.lit,
            kind: 'missed-arrest',
            detective: point.who,
            ticket: point.by,
            elsewhere: step.to,
          }
        : null;
    case 'out-of-reach': {
      const needed = point.needed.filter((kind): kind is Ride => kind !== 'river');
      return point.who && needed.length > 0
        ? { ...scene, lamps: point.lit, kind: 'no-ticket', detective: point.who, needed }
        : null;
    }
    case 'widest-search':
      return { ...scene, kind: 'widest-search' };
    case 'ending':
      return endingOf(scene, review);
  }
}

const ruledOut = ({ searched, blocked }: DetectiveCredit) => searched + blocked;

function nearestEver(gaps: readonly (number | null | undefined)[]): number | null {
  const known = gaps.filter((gap): gap is number => typeof gap === 'number');
  return known.length > 0 ? Math.min(...known) : null;
}

function detectiveCredit(tally: DetectiveCredit, review: CaseReview, ends: readonly CaseStep[]): Credit | null {
  const { role, best, closest } = tally;
  const others = review.detectives.filter((other) => other !== tally);
  const last = review.steps[review.steps.length - 1];
  if (best === 'arrest') return { kind: 'arrest', role, round: last.round, stop: last.hideout };
  if (best === 'wall') return { kind: 'door', role, round: last.round, stop: last.hideout };
  if (best === 'ruled-out' && ruledOut(tally) > 0) {
    const most = tally.top && others.every((other) => ruledOut(other) < ruledOut(tally));
    return { kind: most ? 'lamps-out' : 'lamps-dark', role, lamps: ruledOut(tally) };
  }
  if (best === 'nearest' && tally.nearest > 0) return { kind: 'lead', role, rounds: tally.nearest };

  const heels = ends.filter(({ away }) => away.get(role) === 1).length;
  if (heels >= 2) return { kind: 'heels', role, rounds: heels };
  const floor = nearestEver(review.steps.filter(({ arrest }) => !arrest).map(({ away }) => away.get(role)));
  if (floor !== null && floor >= FAR) return { kind: 'far-side', role, gap: floor };
  if (!closest) return null;
  const alone =
    review.ending !== 'caught' &&
    ends.some(({ round, away }) => round === closest.round && away.get(role) === closest.gap) &&
    others.every((other) => other.closest !== null && other.closest.gap > closest.gap);
  return { kind: alone ? 'nearest' : 'best-approach', role, round: closest.round, gap: closest.gap };
}

function fugitiveCredit({ culprit, ending, rounds: played, steps }: CaseReview, ends: readonly CaseStep[]): Credit {
  const free = FREE.includes(ending);
  const nextDoor = ends.filter(({ gap }) => gap === 1).length;
  const floor = nearestEver(steps.filter(({ round, arrest }) => round > 0 && !arrest).map(({ gap }) => gap));
  if (free && nextDoor >= 2) return { kind: 'next-door', role: 'culprit', rounds: nextDoor };
  if (culprit.pinned > 0) return { kind: 'pinned', role: 'culprit', times: culprit.pinned };
  if (free && floor !== null && floor >= FAR) return { kind: 'out-of-reach', role: 'culprit', gap: floor };
  if (culprit.peak && culprit.peak.lit > FEW_LAMPS) {
    return { kind: 'widest-net', role: 'culprit', round: culprit.peak.round, lamps: culprit.peak.lit };
  }
  return { kind: 'on-the-run', role: 'culprit', rounds: played.length };
}

/** The fugitive first, then the squad in seat order: one thing worth saying about each. */
export function creditsOf(review: CaseReview): Credit[] {
  const ends = review.rounds
    .filter(({ double }) => double !== 'first')
    .map(({ last }) => review.steps[last])
    .filter(({ arrest }) => !arrest);
  return [
    fugitiveCredit(review, ends),
    ...review.detectives.flatMap((tally) => {
      const credit = detectiveCredit(tally, review, ends);
      return credit ? [credit] : [];
    }),
  ];
}

export function momentsOf(review: CaseReview): Moment[] {
  return review.turningPoints.flatMap((point) => {
    const moment = momentOf(point, review);
    return moment ? [moment] : [];
  });
}

const OPENS_ON: Record<'free' | 'won', readonly Moment['kind'][]> = {
  free: ['missed-arrest', 'no-ticket', 'closest-call', 'tightest-net'],
  won: ['closest-call', 'tightest-net'],
};

/**
 * The moment that best explains the result: the squad's nearest miss after an escape, and after
 * a win the net that held, or failing one the closest call before it.
 */
function openingOf(moments: readonly Moment[], ending: Ending): number {
  const free = FREE.includes(ending);
  const held = moments.findIndex((moment) => moment.kind === 'tightest-net' && moment.held);
  if (!free && held !== -1) return held;
  const firstOf = new Map(moments.map(({ kind }, index) => [kind, index] as const).reverse());
  return OPENS_ON[free ? 'free' : 'won'].map((kind) => firstOf.get(kind)).find((found) => found !== undefined) ?? 0;
}

export interface RoundCopy {
  /** "Round 9 of 24", or the line-up's own name. */
  name: string;
  /** What happened, in full sentences. With `name` in front it is what the slider says. */
  text: string;
  /** The count beside the chart's first label: "14". */
  lamps: string;
  /** The distance beside its second: "2 stops", or "arrest". */
  gap: string;
}

function gapShown({ gap, arrest }: CaseStep): string {
  if (arrest) return REVIEW.arrest;
  return gap === null ? '–' : stops(gap);
}

function lineUpCopy({ steps }: CaseReview, { theme }: Cast): RoundCopy {
  const [lineUp] = steps;
  const fugitive = characterFor(theme, 'culprit').name;
  const { at, label } = placeOf(lineUp.hideout, theme.id);
  return {
    name: REVIEW.lineUp,
    text: `Nobody had moved yet. ${fugitive} was ${at} ${label}, and the squad had ${lamps(lineUp.lit.size)} lit.`,
    lamps: String(lineUp.lit.size),
    gap: gapShown(lineUp),
  };
}

function roundCopy(round: CaseRound, { steps }: CaseReview, of: number, { players, theme }: Cast): RoundCopy {
  const end = steps[round.last];
  const fugitive = characterFor(theme, 'culprit').name;
  const ride = `took the ${transportLabel(theme, round.transport)} to ${placeOf(steps[round.first].hideout, theme.id).label}`;
  const double = transportLabel(theme, 'double');
  const hunter = end.hunter && castName(end.hunter, players, theme);
  return {
    name: `${REVIEW.round} ${round.round} of ${of}${round.sighting ? ', a sighting' : ''}`,
    text: [
      round.ticket === 'secret'
        ? `${fugitive} showed the ${transportLabel(theme, 'secret')} ticket and ${ride}.`
        : `${fugitive} ${ride}.`,
      round.double === 'first' ? `The ${double} ticket made it the first of two moves.` : '',
      round.double === 'second' ? `It was the second move on the ${double} ticket.` : '',
      round.sighting ? 'Everybody saw it.' : '',
      round.sighting || end.arrest ? '' : `By the end of the round the squad had ${lamps(round.lit)} lit.`,
      hunter && end.arrest ? `${hunter} made the arrest.` : '',
      hunter && !end.arrest && end.gap ? `Nearest detective: ${hunter}, ${stops(end.gap)} away.` : '',
    ]
      .filter(Boolean)
      .join(' '),
    lamps: String(round.lit),
    gap: gapShown(end),
  };
}

function inRounds(what: string, at: readonly number[]): string {
  const marked = [...new Set(at)].sort((a, b) => a - b);
  if (marked.length === 0) return '';
  const many = marked.length === 1 ? '' : 's';
  return ` ${what}${many} in round${many} ${all.format(marked.map(String))}.`;
}

export function describeTimeline(of: number, sightings: readonly number[], moments: readonly number[]): string {
  return `A chase of ${rounds(of)}.${inRounds(REVIEW.sighting, sightings)}${inRounds(REVIEW.moment, moments)}`;
}

export interface NetSummary {
  /** The figures leave out the rounds he was seen in, which end on a single lamp. */
  sightingsAside: boolean;
  widest: { round: number; lamps: number };
  tightest: { round: number; lamps: number };
  /** The closest call, or null when it is not among the turning points. */
  nearest: { round: number; gap: number } | null;
}

export function describeNet({ sightingsAside, widest, tightest, nearest }: NetSummary): string {
  const aside = sightingsAside ? ', sightings aside' : '';
  const range =
    widest.round === tightest.round
      ? `${lamps(widest.lamps)} in round ${widest.round}`
      : `most in round ${widest.round}, with ${lamps(widest.lamps)}, and fewest in round ${tightest.round}, with ${lamps(tightest.lamps)}`;
  const reach = nearest
    ? ` Short of an arrest, no round ended with a detective closer than ${stops(nearest.gap)}; round ${nearest.round} ended that close.`
    : '';
  return `${CHART.lamps} at the end of each round${aside}: ${range}.${reach}`;
}

function netOf({ rounds: played }: CaseReview, moments: readonly Moment[]): NetSummary | null {
  const hidden = played.filter(({ sighting }) => !sighting);
  const [first, ...rest] = hidden.length > 0 ? hidden : played;
  if (!first) return null;
  const widest = rest.reduce((most, round) => (round.lit > most.lit ? round : most), first);
  const tightest = rest.reduce((least, round) => (round.lit < least.lit ? round : least), first);
  const call = moments.find((moment) => moment.kind === 'closest-call');
  return {
    sightingsAside: hidden.length > 0 && hidden.length < played.length,
    widest: { round: widest.round, lamps: widest.lit },
    tightest: { round: tightest.round, lamps: tightest.lit },
    nearest: call?.kind === 'closest-call' ? { round: call.round, gap: call.gap } : null,
  };
}

export interface PointCopy extends ReviewNote {
  kind: Moment['kind'];
  step: number;
}

export interface ReviewCopy extends ReviewHeader {
  /** The line-up, then one entry per round played. */
  rounds: readonly RoundCopy[];
  /** In the order they happened, the ending last. */
  points: readonly PointCopy[];
  /** The point the review opens on. */
  opening: number;
  /** Under the button that opens the review: the opening point, in a few words. */
  hook: string;
  record: readonly CreditNote[];
  /** One paragraph on the whole timeline, for a reader who cannot see the chart. */
  timeline: string;
}

export function writeReviewCopy(review: CaseReview, cast: Cast): ReviewCopy {
  const moments = momentsOf(review);
  const notes = writeMoments(moments, cast);
  const points = moments.map(({ kind, step }, index) => ({ kind, step, ...notes[index] }));
  const opening = openingOf(moments, review.ending);
  const of = review.rounds.length;
  const net = netOf(review, moments);
  const sightings = review.rounds.filter(({ sighting }) => sighting).map(({ round }) => round);
  const opener = points[opening];
  return {
    ...writeHeader(review.ending, cast.theme),
    rounds: [lineUpCopy(review, cast), ...review.rounds.map((round) => roundCopy(round, review, of, cast))],
    points,
    opening,
    hook: opener
      ? `${REVIEW.round} ${moments[opening].round}: ${opener.title.charAt(0).toLowerCase()}${opener.title.slice(1)}`
      : '',
    record: writeCredits(creditsOf(review), cast),
    timeline: [
      describeTimeline(
        of,
        sightings,
        moments.map(({ round }) => round)
      ),
      net ? describeNet(net) : '',
    ]
      .filter(Boolean)
      .join(' '),
  };
}
