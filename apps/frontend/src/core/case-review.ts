import {
  corneredBy,
  type Ending,
  expand,
  GAME_GRAPH,
  type GameLength,
  type GameRules,
  type Move,
  type MoveType,
  nextStep,
  type Player,
  type RoleType,
  VALID_STARTING_NODES,
} from '@yard/shared-utils';
import { milesBetween } from './chase-story';
import { stopsByRoad } from './manhunt';
import { isRevealRound } from './map-data';
import { type MoveTicketKind, moveTicketKind } from './move-validator';
import { whereabouts } from './whereabouts';

export type GroundTicket = 'taxi' | 'bus' | 'underground';

export interface CaseStep {
  /** Mr. X's moves so far. Each half of a double move is a round of its own; 0 is the line-up. */
  round: number;
  /** Null for the line-up, which is always the first step. */
  mover: RoleType | null;
  from: number | null;
  to: number | null;
  /** What was really ridden: the log keeps it even when a secret ticket hid it from the squad. */
  transport: MoveType | null;
  ticket: MoveTicketKind | null;
  double: 'first' | 'second' | null;
  sighting: boolean;
  arrest: boolean;
  hideout: number;
  detectives: ReadonlyMap<RoleType, number>;
  /** Rides from each detective to Mr. X. Detectives cannot take the ferry, so it is not counted. */
  away: ReadonlyMap<RoleType, number>;
  gap: number | null;
  hunter: RoleType | null;
  /** The lamps the squad had on the map. At the arrest, the ones the captor was looking at. */
  lit: ReadonlySet<number>;
  /** The mover stepped onto a lit stop and found it empty. */
  searched: boolean;
  /** Detectives whose stop this move of his would have lit, had they not been standing on it. */
  blockedBy: readonly RoleType[];
  /** The arrest was in hand on a `by` ticket and the mover went elsewhere, in a round the squad did not win. */
  missed: { lit: number; inReach: number; by: GroundTicket } | null;
}

export interface CaseRound {
  round: number;
  /** The step on which Mr. X moved, and the last one before he moved again. */
  first: number;
  last: number;
  ticket: MoveTicketKind;
  transport: MoveType;
  double: 'first' | 'second' | null;
  sighting: boolean;
  /** Lamps still lit once the squad had replied. */
  lit: number;
  gap: number | null;
  hunter: RoleType | null;
}

interface Moment {
  step: number;
  round: number;
  who: RoleType | null;
  /** From 0 to 1: how much this moment deserves a place among the few that are shown. */
  score: number;
}

export type TurningPoint = Moment &
  (
    | { kind: 'closest-call' }
    | { kind: 'tightest-net' }
    | { kind: 'widest-search' }
    | { kind: 'ending' }
    | { kind: 'blown-open'; from: number; to: number }
    | { kind: 'missed-arrest'; lit: number; inReach: number; by: GroundTicket }
    | { kind: 'out-of-reach'; lit: number; needed: readonly MoveType[] }
  );

export type TurningPointKind = TurningPoint['kind'];

export interface DetectiveCredit {
  role: RoleType;
  /** Lit stops this detective stepped onto and found empty, once Mr. X had been seen. */
  searched: number;
  /** Stops this detective kept dark by standing on them as he moved, once Mr. X had been seen. */
  blocked: number;
  /** Rounds that ended with this detective the nearest to him. */
  nearest: number;
  /** The nearest this detective stood once Mr. X had moved, short of the arrest. */
  closest: { gap: number; round: number; step: number } | null;
  /** The one thing to say about this detective, and whether nobody on the squad did it better. */
  best: 'arrest' | 'wall' | 'ruled-out' | 'nearest' | 'closest';
  top: boolean;
}

export interface CulpritCredit {
  /** The round that ended on the most lamps once he had been seen, as the chart counts them. */
  peak: { lit: number; round: number; step: number } | null;
  /** Rounds that ended on a single lamp, which he then slipped. */
  pinned: number;
}

export interface CaseReview {
  steps: readonly CaseStep[];
  rounds: readonly CaseRound[];
  /** In the order they happened, the ending last. */
  turningPoints: readonly TurningPoint[];
  detectives: readonly DetectiveCredit[];
  culprit: CulpritCredit;
  ending: Ending;
  captor: RoleType | null;
  /** Everyone who stood in his way when he was cornered, the last to arrive first. */
  wall: readonly RoleType[];
  rules: GameRules;
}

type Entry = Move & { role: RoleType };
type Held = Record<GroundTicket, number>;
type Squad = ReadonlyMap<RoleType, number>;
type Roads = (node: number) => ReadonlyMap<number, number>;
type Story = Omit<CaseReview, 'turningPoints' | 'detectives' | 'culprit'>;

const GROUND: readonly GroundTicket[] = ['taxi', 'bus', 'underground'];
const LINES: readonly MoveType[] = [...GROUND, 'river'];
const TICKETS = { taxi: 'taxiTickets', bus: 'busTickets', underground: 'undergroundTickets' } as const;
const MIN_POINTS = 3;
const MAX_POINTS = 5;
const NOTABLE = 0.5;
const MIN_WIDENING: Record<GameLength, number> = { full: 10, quick: 5 };
const NOWHERE_NEAR = Number.MAX_SAFE_INTEGER;

const isEntry = (move: Move): move is Entry => !!move.role;

/** The round the squad won in. Nothing in it was a narrow escape or a chance lost. */
const winningRound = (ending: Ending, played: number) => (ending === 'caught' || ending === 'cornered' ? played : null);

const OPENING_RIDES = VALID_STARTING_NODES.flatMap((start) =>
  LINES.flatMap((type) => (GAME_GRAPH.get(start)?.[type] ?? []).map((to) => ({ start, type, to })))
);

/**
 * Everyone back on the stop they set out from. The log never says, but on this board no two
 * starting stops share a first ride, so each player's first move gives theirs away.
 */
function lineUpOf(log: readonly Entry[], players: readonly Player[]): Player[] | null {
  const lineUp = players.flatMap((player) => {
    const first = log.find(({ role }) => role === player.role);
    if (!first) return [player];
    const fits = OPENING_RIDES.filter(({ type, to }) => type === first.type && to === first.position);
    return fits.length === 1 ? [{ ...player, position: fits[0].start }] : [];
  });
  return new Set(lineUp.map(({ position }) => position)).size === players.length ? lineUp : null;
}

/** Counted back from what each detective holds at the end, because a demo deals other tickets than the rules do. */
function ticketsBefore(log: readonly Entry[], players: readonly Player[]): ReadonlyMap<number, Held> {
  const held = new Map<RoleType, Held>(
    players.map((p) => [p.role, { taxi: p.taxiTickets, bus: p.busTickets, underground: p.undergroundTickets }])
  );
  const before = new Map<number, Held>();
  for (let i = log.length - 1; i >= 0; i--) {
    const { role, type } = log[i];
    const mine = held.get(role);
    if (role === 'culprit' || type === 'river' || !mine) continue;
    const then = { ...mine, [type]: mine[type] + 1 };
    held.set(role, then);
    before.set(i, then);
  }
  return before;
}

/**
 * A capture can end the game without its move reaching the log, with its ticket spent all the
 * same. Null when the board has no such ride, or cannot say which of the captor's tickets paid for it.
 */
function beforeCapture(log: readonly Entry[], players: readonly Player[], captor: RoleType): readonly Player[] | null {
  const stopOf = (who: RoleType) => log.filter(({ role }) => role === who).at(-1)?.position;
  const from = stopOf(captor);
  const hideout = stopOf('culprit');
  if (from === undefined || hideout === undefined || from === hideout) return players;
  const holder = players.find(({ role }) => role === captor);
  const lines = GROUND.filter((type) => GAME_GRAPH.get(from)?.[type]?.includes(hideout));
  const [spent] = lines.filter((line) => holder?.[TICKETS[line]] === 0);
  if (lines.length === 0 || (spent && lines.length > 1)) return null;
  return spent ? players.map((player) => (player === holder ? { ...player, [TICKETS[spent]]: 1 } : player)) : players;
}

/** A log that leaves anybody off the stop the board has them on has lost a move. */
const endsOnTheBoard = ({ hideout, detectives }: CaseStep, players: readonly Player[]) =>
  players.every(({ role, position }) => position === (role === 'culprit' ? hideout : detectives.get(role)));

function legalStops(from: number, held: Held, taken: ReadonlySet<number>): number[] {
  const stop = GAME_GRAPH.get(from);
  const reach = GROUND.flatMap((type) => (held[type] > 0 ? (stop?.[type] ?? []) : []));
  return [...new Set(reach)].filter((n) => !taken.has(n));
}

function threatTo(hideout: number, detectives: Squad, roads: Roads): Pick<CaseStep, 'away' | 'gap' | 'hunter'> {
  const rides = roads(hideout);
  const away = new Map(
    [...detectives].flatMap(([role, stop]) => {
      const gap = rides.get(stop);
      return gap === undefined ? [] : [[role, gap] as const];
    })
  );
  if (away.size === 0) return { away, gap: null, hunter: null };
  const gap = Math.min(...away.values());
  const [[hunter]] = smallestFirst(
    [...detectives].filter(([role]) => away.get(role) === gap),
    ([, stop]) => milesBetween(hideout, stop)
  );
  return { away, gap, hunter };
}

function replay(
  log: readonly Entry[],
  lineUp: readonly Player[],
  start: number,
  players: readonly Player[],
  rules: GameRules,
  wonIn: number | null
): CaseStep[] {
  const at = new Map(lineUp.filter(({ role }) => role !== 'culprit').map(({ role, position }) => [role, position]));
  const held = ticketsBefore(log, players);
  const mapped = new Map<number, ReadonlyMap<number, number>>();
  const roads: Roads = (node) => {
    const rides = mapped.get(node) ?? stopsByRoad(node);
    mapped.set(node, rides);
    return rides;
  };

  let hideout = start;
  let round = 0;
  const steps: CaseStep[] = [];
  const add = (step: Omit<CaseStep, 'round' | 'hideout' | 'detectives' | 'away' | 'gap' | 'hunter'>) =>
    steps.push({ ...step, round, hideout, detectives: new Map(at), ...threatTo(hideout, at, roads) });

  add({
    mover: null,
    from: null,
    to: null,
    transport: null,
    ticket: null,
    double: null,
    sighting: false,
    arrest: false,
    lit: whereabouts([], lineUp, rules),
    searched: false,
    blockedBy: [],
    missed: null,
  });

  for (const [i, move] of log.entries()) {
    const seen = steps[i].lit;
    const hiding = move.role === 'culprit';
    const from = hiding ? hideout : (at.get(move.role) ?? null);
    const tickets = held.get(i);
    const others = new Set([...at].filter(([role]) => role !== move.role).map(([, stop]) => stop));
    const reach = from !== null && tickets ? legalStops(from, tickets, others) : [];
    const secondHalf = hiding && log[i - 1]?.role === 'culprit' && !!log[i - 1]?.double;

    if (hiding) {
      round++;
      hideout = move.position;
    } else {
      at.set(move.role, move.position);
    }
    const sighting = hiding && isRevealRound(round, rules);
    const arrest = others.has(hideout) || (!hiding && move.position === hideout);
    const open = hiding && !sighting ? expand(new Set(seen), move.secret ? 'secret' : move.type, GAME_GRAPH) : null;
    const by =
      round !== wonIn && !arrest && from !== null && tickets && reach.includes(hideout)
        ? GROUND.find((type) => tickets[type] > 0 && GAME_GRAPH.get(from)?.[type]?.includes(hideout))
        : undefined;
    add({
      mover: move.role,
      from,
      to: move.position,
      transport: move.type,
      ticket: moveTicketKind(move.type, move.secret),
      double: move.double ? 'first' : secondHalf ? 'second' : null,
      sighting,
      arrest,
      lit: arrest ? seen : whereabouts(log.slice(0, i + 1), lineUp, rules),
      searched: !hiding && !arrest && seen.has(move.position),
      blockedBy: open ? [...at].filter(([, stop]) => open.has(stop)).map(([role]) => role) : [],
      missed: by ? { lit: seen.size, inReach: reach.filter((stop) => seen.has(stop)).length, by } : null,
    });
  }
  return steps;
}

function roundsOf(steps: readonly CaseStep[]): CaseRound[] {
  const firsts = steps.flatMap((step, i) => (step.mover === 'culprit' ? [i] : []));
  return firsts.flatMap((first, r) => {
    const { round, ticket, transport, double, sighting } = steps[first];
    const last = (firsts[r + 1] ?? steps.length) - 1;
    const { lit, gap, hunter } = steps[last];
    if (!ticket || !transport) return [];
    return [{ round, first, last, ticket, transport, double, sighting, lit: lit.size, gap, hunter }];
  });
}

function smallestFirst<T>(items: readonly T[], ...measures: ((item: T) => number)[]): T[] {
  return [...items].sort((a, b) => measures.map((measure) => measure(a) - measure(b)).find((d) => d !== 0) ?? 0);
}

const band = (value: number, bands: readonly (readonly [number, number])[], otherwise: number) =>
  bands.find(([upTo]) => value <= upTo)?.[1] ?? otherwise;

/**
 * The round that ended with a detective nearest by road. The film and the newspaper count the
 * ferry as a ride, so in a rare game theirs is another round.
 */
function closestCall({ steps, rounds, ending }: Story): TurningPoint[] {
  const wonIn = winningRound(ending, rounds.length);
  const calls = rounds.flatMap(({ round, last, gap, hunter }) => {
    const { hideout, detectives } = steps[last];
    const stop = hunter ? detectives.get(hunter) : undefined;
    if (round === wonIn || gap === null || !hunter || stop === undefined) return [];
    return [{ round, step: last, who: hunter, gap, miles: milesBetween(hideout, stop) }];
  });
  const [call] = smallestFirst(
    calls,
    ({ gap }) => gap,
    ({ miles }) => miles,
    ({ round }) => -round
  );
  // He was cornered in the last round, not arrested: a call which that round beat was not the closest.
  const cornering = ending === 'cornered' ? rounds.at(-1)?.gap : null;
  if (!call || (typeof cornering === 'number' && cornering < call.gap)) return [];
  const score = band(
    call.gap,
    [
      [1, 0.8],
      [2, 0.5],
      [3, 0.3],
    ],
    0.2
  );
  return [{ kind: 'closest-call', step: call.step, round: call.round, who: call.who, score }];
}

function tightestNets({ rounds }: Story, seenBy: number): TurningPoint[] {
  const nets = rounds
    .slice(0, -1)
    .filter(({ round, sighting, double }) => round > seenBy && !sighting && double !== 'first');
  const fewest = Math.min(...nets.map(({ lit }) => lit));
  const score = band(
    fewest,
    [
      [1, 0.75],
      [2, 0.65],
      [4, 0.5],
      [8, 0.3],
    ],
    0.15
  );
  return smallestFirst(
    nets.filter(({ lit }) => lit === fewest),
    ({ gap }) => gap ?? NOWHERE_NEAR,
    ({ round }) => -round
  ).map(({ round, last }) => ({ kind: 'tightest-net', step: last, round, who: null, score }));
}

interface Widening {
  step: number;
  round: number;
  from: number;
  to: number;
}

/** The widest first. A double move is one turn, counted from the lamps before its first half. */
function widenings(steps: readonly CaseStep[], seenBy: number): Widening[] {
  const turns = steps.flatMap((step, i) => {
    if (step.mover !== 'culprit' || step.double === 'first' || step.sighting || step.round <= seenBy) return [];
    const before = steps[step.double === 'second' ? i - 2 : i - 1];
    return [{ step: i, round: step.round, from: before.lit.size, to: step.lit.size }];
  });
  return smallestFirst(
    turns,
    ({ from, to }) => from - to,
    ({ step }) => -step
  );
}

function blownOpen({ steps, rules }: Story, seenBy: number): TurningPoint[] {
  const least = MIN_WIDENING[rules.length];
  return widenings(steps, seenBy)
    .filter(({ from, to }) => to - from >= least)
    .map((widening) => ({
      kind: 'blown-open',
      ...widening,
      who: 'culprit',
      score: band(
        (widening.from - widening.to) / least,
        [
          [-3, 0.9],
          [-2, 0.8],
        ],
        0.65
      ),
    }));
}

function missedArrests({ steps }: Story): TurningPoint[] {
  const slips = steps.flatMap(({ missed, mover, round }, step) =>
    missed ? [{ ...missed, step, round, who: mover }] : []
  );
  return smallestFirst(
    slips,
    ({ lit }) => lit,
    ({ inReach }) => inReach,
    ({ step }) => -step
  ).map((slip) => ({
    kind: 'missed-arrest',
    ...slip,
    score: band(
      slip.lit,
      [
        [1, 0.95],
        [2, 0.9],
        [4, 0.8],
        [8, 0.7],
        [16, 0.6],
      ],
      0.55
    ),
  }));
}

/** A detective one ride away who held no ticket for the line that would have got there. */
function outOfReach({ steps, rounds, ending }: Story): TurningPoint[] {
  const wonIn = winningRound(ending, rounds.length);
  const stuck = steps.flatMap(({ mover, from, missed, arrest, round }, step) => {
    if (!mover || mover === 'culprit' || from === null || missed || arrest || round === wonIn) return [];
    const { hideout, away, lit } = steps[step - 1];
    if (away.get(mover) !== 1) return [];
    const needed = GROUND.filter((type) => GAME_GRAPH.get(from)?.[type]?.includes(hideout));
    return [{ step, round, who: mover, needed, lit: lit.size }];
  });
  return smallestFirst(
    stuck,
    ({ lit }) => lit,
    ({ step }) => -step
  ).map((moment) => ({
    kind: 'out-of-reach',
    ...moment,
    score: band(
      moment.lit,
      [
        [2, 0.75],
        [8, 0.6],
      ],
      0.45
    ),
  }));
}

/**
 * Never notable: these are here so that a short game has something to show before its last round.
 * One for each round he spent out of sight, as the lamps stood once he had moved.
 */
function widestSearches({ steps, rounds }: Story, seenBy: number): TurningPoint[] {
  const turns = steps.flatMap(({ lit, mover, sighting, round }, step) =>
    mover === 'culprit' && !sighting && round < rounds.length
      ? [{ lit: lit.size, step, round, settled: round > seenBy }]
      : []
  );
  return smallestFirst(
    turns,
    ({ settled }) => (settled ? 0 : 1),
    ({ lit }) => -lit,
    ({ step }) => step
  ).map(({ step, round, settled }) => ({
    kind: 'widest-search',
    step,
    round,
    who: null,
    score: settled ? 0.3 : 0.1,
  }));
}

function pickTurningPoints(story: Story): TurningPoint[] {
  const { steps, captor, rules } = story;
  const last = steps.length - 1;
  const seenBy = rules.reveals[0] ?? NOWHERE_NEAR;
  const picked: TurningPoint[] = [
    { kind: 'ending', step: last, round: steps[last].round, who: captor ?? 'culprit', score: 1 },
  ];
  const offers = [
    ...missedArrests(story),
    ...closestCall(story),
    ...tightestNets(story, seenBy),
    ...blownOpen(story, seenBy),
    ...outOfReach(story),
    ...widestSearches(story, seenBy),
  ].sort((a, b) => b.score - a.score);

  for (const offer of offers) {
    const room = offer.score >= NOTABLE ? MAX_POINTS : MIN_POINTS;
    const told = picked.some(({ kind, round }) => kind === offer.kind || (kind !== 'ending' && round === offer.round));
    if (picked.length < room && !told && offer.step !== last) picked.push(offer);
  }
  return picked.sort((a, b) => a.step - b.step);
}

function creditDetectives(story: Story, squad: readonly RoleType[]): DetectiveCredit[] {
  const { steps, rounds, captor, wall, rules } = story;
  const seenBy = rules.reveals[0] ?? NOWHERE_NEAR;
  const tallies = squad.map((role) => {
    const [closest = null] = smallestFirst(
      steps.flatMap(({ away, arrest, round }, step) => {
        const gap = away.get(role);
        return gap === undefined || arrest || step === 0 ? [] : [{ gap, round, step }];
      }),
      ({ gap }) => gap,
      ({ step }) => step
    );
    return {
      role,
      searched: steps.filter(({ mover, searched, round }) => mover === role && searched && round >= seenBy).length,
      blocked: steps.filter(({ blockedBy, round }) => blockedBy.includes(role) && round >= seenBy).length,
      nearest: rounds.filter(({ hunter, double }) => hunter === role && double !== 'first').length,
      closest,
    };
  });

  const ruledOut = ({ searched, blocked }: { searched: number; blocked: number }) => searched + blocked;
  const mostRuledOut = Math.max(0, ...tallies.map(ruledOut));
  const mostNearest = Math.max(0, ...tallies.map(({ nearest }) => nearest));
  const beside = new Set(tallies.filter(({ closest }) => closest?.gap === 1));
  const walled = new Set(wall);

  return tallies.map((tally): DetectiveCredit => {
    if (tally.role === captor && wall.length === 0) return { ...tally, best: 'arrest', top: true };
    if (walled.has(tally.role)) return { ...tally, best: 'wall', top: tally.role === wall[0] };
    if (mostRuledOut > 0 && ruledOut(tally) === mostRuledOut) return { ...tally, best: 'ruled-out', top: true };
    if (mostNearest > 0 && tally.nearest === mostNearest) return { ...tally, best: 'nearest', top: true };
    if (beside.has(tally)) return { ...tally, best: 'closest', top: beside.size === 1 };
    return { ...tally, best: ruledOut(tally) > 0 || !tally.closest ? 'ruled-out' : 'closest', top: false };
  });
}

function creditCulprit({ steps, rounds, rules }: Story): CulpritCredit {
  const seenBy = rules.reveals[0] ?? NOWHERE_NEAR;
  const hidden = rounds.filter(
    ({ round, sighting, double, last }) => round > seenBy && !sighting && double !== 'first' && !steps[last].arrest
  );
  const [peak = null] = smallestFirst(
    rounds.flatMap(({ lit, sighting, round, last }) =>
      round > seenBy && !sighting ? [{ lit, round, step: last }] : []
    ),
    ({ lit }) => -lit,
    ({ step }) => step
  );
  return { peak, pinned: hidden.filter(({ lit, last }) => lit === 1 && last < steps.length - 1).length };
}

/**
 * The finished game, one step per move, with where Mr. X really was beside what the squad could
 * tell. It reads his hidden stops, so it answers only once the board itself shows that the game is
 * over. Null as well when there is no honest review to give: he never moved, the line-up or the
 * captor's tickets cannot be worked out, the lamps lost him, or the log and the board disagree.
 */
export function buildCaseReview(
  moves: readonly Move[],
  players: readonly Player[],
  rules: GameRules
): CaseReview | null {
  const log = moves.filter(isEntry);
  const verdict = nextStep({ players, moves }, rules);
  const lineUp = lineUpOf(log, players);
  const start = lineUp?.find(({ role }) => role === 'culprit')?.position;
  const played = log.filter(({ role }) => role === 'culprit').length;
  if (!verdict.ending || !lineUp || start === undefined || played === 0) return null;
  const captor = verdict.winner === 'culprit' ? null : verdict.winner;
  const holders = verdict.ending === 'caught' && captor ? beforeCapture(log, players, captor) : players;
  if (!holders) return null;
  const steps = replay(log, lineUp, start, holders, rules, winningRound(verdict.ending, played));
  const offTheBoard = ({ from, to, transport }: CaseStep) =>
    from !== null && to !== null && transport !== null && !GAME_GRAPH.get(from)?.[transport]?.includes(to);
  if (steps.some((step) => !step.lit.has(step.hideout) || offTheBoard(step))) return null;

  const last = steps[steps.length - 1];
  // A capture can end the game without its move reaching the log, and the review must still end on it.
  if (verdict.ending === 'caught' && captor && !last.arrest) {
    if (!log.some(({ role }) => role === captor)) return null;
    steps.push({
      ...last,
      mover: captor,
      from: last.detectives.get(captor) ?? null,
      to: last.hideout,
      transport: null,
      ticket: null,
      double: null,
      sighting: false,
      arrest: true,
      detectives: new Map(last.detectives).set(captor, last.hideout),
      away: new Map(last.away).set(captor, 0),
      gap: 0,
      hunter: captor,
      searched: false,
      blockedBy: [],
      missed: null,
    });
  }
  if (!endsOnTheBoard(steps[steps.length - 1], players)) return null;

  const story: Story = {
    steps,
    rounds: roundsOf(steps),
    ending: verdict.ending,
    captor,
    wall: verdict.ending === 'cornered' ? corneredBy(players, moves) : [],
    rules,
  };
  return {
    ...story,
    turningPoints: pickTurningPoints(story),
    detectives: creditDetectives(
      story,
      players.filter(({ role }) => role !== 'culprit').map(({ role }) => role)
    ),
    culprit: creditCulprit(story),
  };
}
