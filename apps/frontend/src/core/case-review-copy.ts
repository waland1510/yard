import type { Ending, MoveType, Player, RoleType } from '@yard/shared-utils';
import type { Person, Stop, Ticket } from '../i18n/facts';
import { fill } from '../i18n/grammar';
import { wording } from '../i18n/wording';
import type { CaseReview, CaseRound, CaseStep, DetectiveCredit, TurningPoint } from './case-review';
import { gendersOf, personOf } from './cast';
import { characterFor, type Theme, type ThemeName } from './theme-registry';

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

export interface ReviewEntry {
  title: string;
  lines: readonly string[];
}

/** The live caption calls a search this small tight: "Only 5 places left to hide". */
export const FEW_LAMPS = 5;
const FAR = 3;

/** What an entry may be about, for a language to turn into the words in its lines. */
export interface ReviewFacts {
  theme: ThemeName;
  round?: number;
  rounds?: number;
  times?: number;
  lamps?: number;
  was?: number;
  gap?: number;
  stop?: Stop;
  elsewhere?: Stop;
  /** One, or the whole wall. */
  detectives?: readonly Person[];
  /** One, or a choice between several. */
  tickets?: readonly Ticket[];
}

export interface RoundFacts {
  theme: ThemeName;
  round: number;
  of: number;
  sighting: boolean;
  by: MoveType;
  /** The ticket shown was a secret one. */
  hidden: boolean;
  stop: Stop;
  double: 'first' | 'second' | null;
  /** Null when everybody saw where the fugitive was. */
  lit: number | null;
  end: { hunter: Person; gap: number | 'arrest' } | null;
}

const { review: words } = wording();

export const MOMENT_COPY = words.moments;
export const CREDIT_COPY = words.credits;
export const REVIEW = words.labels;
export const CHART = words.chart;

const FREE: readonly Ending[] = ['escaped', 'stranded'];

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
  return ({ title, lines }: ReviewEntry, tag: string, facts: ReviewFacts): ReviewNote => {
    const slots = words.words(facts);
    const genders = gendersOf(facts.theme, { fugitive: 'culprit' });
    const first = startingPoint(`${channel}:${tag}`);
    const turns = lines.map((_, turn) => lines[(first + turn) % lines.length]);
    const line = turns.find((unsaid) => !said.has(unsaid)) ?? turns[0];
    said.add(line);
    return { title: fill(title, slots, genders), text: fill(line, slots, genders) };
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

function momentFacts(moment: Moment, { players, theme }: Cast): ReviewFacts {
  const at = (node: number): Stop => ({ node, theme: theme.id });
  const { round, lamps } = moment;
  const facts: ReviewFacts = { theme: theme.id, stop: at(moment.stop), round, rounds: round, lamps };
  if ('detective' in moment) facts.detectives = [personOf(moment.detective, players, theme)];
  if ('gap' in moment) facts.gap = moment.gap;
  switch (moment.kind) {
    case 'closest-call':
      return { ...facts, tickets: ['double'] };
    case 'blown-open':
      return { ...facts, was: moment.was, tickets: [moment.by] };
    case 'missed-arrest':
      return { ...facts, tickets: [moment.ticket], elsewhere: at(moment.elsewhere) };
    case 'no-ticket':
      return { ...facts, tickets: moment.needed };
    case 'cornered':
      return { ...facts, detectives: moment.wall.map((role) => personOf(role, players, theme)) };
    default:
      return facts;
  }
}

function creditFacts(credit: Credit, { id: theme }: Theme): ReviewFacts {
  return { ...credit, theme, stop: 'stop' in credit ? { node: credit.stop, theme } : undefined };
}

/** A moment reads the same on every device, whatever else each one chose to show beside it. */
export function writeMoments(moments: readonly Moment[], cast: Cast): ReviewNote[] {
  const write = writer(cast.channel);
  return moments.map((moment) => {
    const key = momentKey(moment);
    return write(MOMENT_COPY[key], `${key}:${moment.round}`, momentFacts(moment, cast));
  });
}

export function writeCredits(credits: readonly Credit[], { channel, players, theme }: Cast): CreditNote[] {
  const write = writer(channel);
  return credits.map((credit) => ({
    ...write(CREDIT_COPY[credit.kind], `${credit.kind}:${credit.role}`, creditFacts(credit, theme)),
    role: credit.role,
    name: personOf(credit.role, players, theme).name,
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
  return { heading: REVIEW.name, ...words.header(theme.id, FREE.includes(ending)) };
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
  return gap === null ? '–' : words.stops(gap);
}

function lineUpCopy({ steps }: CaseReview, { theme }: Cast): RoundCopy {
  const [lineUp] = steps;
  return {
    name: REVIEW.lineUp,
    text: words.lineUp({ node: lineUp.hideout, theme: theme.id }, lineUp.lit.size),
    lamps: String(lineUp.lit.size),
    gap: gapShown(lineUp),
  };
}

function roundCopy(round: CaseRound, { steps }: CaseReview, of: number, { players, theme }: Cast): RoundCopy {
  const end = steps[round.last];
  const gap = end.arrest ? 'arrest' : end.gap;
  return {
    ...words.round({
      theme: theme.id,
      round: round.round,
      of,
      sighting: round.sighting,
      by: round.transport,
      hidden: round.ticket === 'secret',
      stop: { node: steps[round.first].hideout, theme: theme.id },
      double: round.double,
      lit: round.sighting || end.arrest ? null : round.lit,
      end: end.hunter && gap ? { hunter: personOf(end.hunter, players, theme), gap } : null,
    }),
    lamps: String(round.lit),
    gap: gapShown(end),
  };
}

const inOrder = (rounds: readonly number[]) => [...new Set(rounds)].sort((a, b) => a - b);

export const describeTimeline = (of: number, sightings: readonly number[], moments: readonly number[]): string =>
  words.timeline(of, inOrder(sightings), inOrder(moments));

export interface NetSummary {
  /** The figures leave out the rounds he was seen in, which end on a single lamp. */
  sightingsAside: boolean;
  widest: { round: number; lamps: number };
  tightest: { round: number; lamps: number };
  /** The closest call, or null when it is not among the turning points. */
  nearest: { round: number; gap: number } | null;
}

export const describeNet = (summary: NetSummary): string => words.net(summary);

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
    hook: opener ? words.hook(moments[opening].round, opener.title) : '',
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
