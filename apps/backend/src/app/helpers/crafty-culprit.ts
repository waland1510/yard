import {
  type Difficulty,
  distanceToNearest,
  GAME_GRAPH,
  type GameState,
  type Move,
  type MoveType,
  type Player,
  rulesFor,
} from '@yard/shared-utils';
import { deductionFor } from './ai-decision-arbiter';

const TRANSPORTS = ['taxi', 'bus', 'underground', 'river'] as const;
const FAR_ENOUGH = 5;
const ENOUGH_EXITS = 5;
const SAFE = 0.95;

export interface Cunning {
  /** What being caught this round costs, against which everything else is weighed. */
  capture: number;
  distance: number;
  /** Per doubling of the number of stops the detectives must consider. */
  mystery: number;
  exits: number;
  secretPrice: number;
  doublePrice: number;
  /** How far below the best move he will settle, so that he can't be second-guessed. */
  whim: number;
}

/** Tuned in simulated games to escape about two times in five. `whim` is the difficulty dial:
 *  lower is craftier. */
export const DEFAULT_CUNNING: Cunning = {
  capture: 60,
  distance: 4,
  mystery: 4,
  exits: 3,
  secretPrice: 5,
  doublePrice: 14,
  whim: 7,
};

export const CUNNING: Record<Difficulty, Cunning> = {
  easy: { ...DEFAULT_CUNNING, whim: 20 },
  normal: DEFAULT_CUNNING,
  hard: { ...DEFAULT_CUNNING, whim: 1.5 },
};

interface Plan {
  legs: Move[];
  survival: number;
  score: number;
}

const roundsPlayed = (moves: readonly Move[]) => moves.filter(({ role }) => role === 'culprit').length;

function reachOf(detective: Player): Set<number> {
  const node = GAME_GRAPH.get(detective.position);
  return new Set([
    detective.position,
    ...(detective.taxiTickets > 0 ? (node?.taxi ?? []) : []),
    ...(detective.busTickets > 0 ? (node?.bus ?? []) : []),
    ...(detective.undergroundTickets > 0 ? (node?.underground ?? []) : []),
  ]);
}

function exitsFrom(node: number): number[] {
  const stop = GAME_GRAPH.get(node);
  return [...new Set(TRANSPORTS.flatMap((type) => stop?.[type] ?? []))];
}

function legsFrom(node: number, culprit: Player, taken: ReadonlySet<number>, secretsLeft: number): Move[] {
  const stop = GAME_GRAPH.get(node);
  const tickets: Record<MoveType, number> = {
    taxi: culprit.taxiTickets,
    bus: culprit.busTickets,
    underground: culprit.undergroundTickets,
    river: 0,
  } as Record<MoveType, number>;
  const open: Move[] = [];
  const hidden = new Map<number, Move>();
  for (const type of TRANSPORTS) {
    for (const position of stop?.[type] ?? []) {
      if (taken.has(position)) continue;
      if (tickets[type] > 0) open.push({ role: 'culprit', type, position, secret: false, double: false });
      if (secretsLeft > 0 && !hidden.has(position)) {
        hidden.set(position, { role: 'culprit', type, position, secret: true, double: false });
      }
    }
  }
  return [...open, ...hidden.values()];
}

/**
 * Mr. X's move, chosen by putting himself in the detectives' shoes: after each move he could make,
 * what would they believe, and could one of them land on him? Uses nothing a human Mr. X wouldn't
 * know. Null when every way out is blocked.
 */
export function decideCraftyMove(
  game: GameState,
  culprit: Player,
  random: () => number = Math.random,
  cunning: Cunning = DEFAULT_CUNNING
): Move | null {
  const detectives = game.players.filter(({ role }) => role !== 'culprit');
  const taken = new Set(detectives.map(({ position }) => position));
  const reaches = detectives.map(reachOf);
  const covered = new Set(reaches.flatMap((reach) => [...reach]));
  const distance = distanceToNearest(taken, GAME_GRAPH);
  const played = roundsPlayed(game.moves);
  const { rounds, reveals } = rulesFor(game.channel);
  const onSecondLeg = game.moves.at(-1)?.role === 'culprit' && game.moves.at(-1)?.double === true;

  const beliefs = new Map<string, Map<number, number>>();
  const beliefAfter = (legs: readonly Move[]) => {
    const key = legs
      .map(({ type, secret, position }, i) => {
        const seen = reveals.includes(played + i + 1);
        return `${secret ? 'secret' : type}${seen ? position : ''}`;
      })
      .join('>');
    const known = beliefs.get(key);
    if (known) return known;
    const { weights } = deductionFor({ ...game, moves: [...game.moves, ...legs] });
    beliefs.set(key, weights);
    return weights;
  };

  const judge = (legs: Move[]): Plan => {
    const node = legs[legs.length - 1].position;
    const belief = beliefAfter(legs);
    const suspicion = belief.get(node) ?? 0;
    const survival = reaches
      .filter((reach) => reach.has(node))
      .reduce((odds, reach) => {
        const inReach = [...reach].reduce((sum, stop) => sum + (belief.get(stop) ?? 0), 0);
        return odds * (inReach > 0 ? 1 - suspicion / inReach : 1);
      }, 1);
    const mystery = [...belief.values()].reduce((bits, w) => (w > 0 ? bits - w * Math.log2(w) : bits), 0);
    const wayOut = exitsFrom(node).filter((exit) => !covered.has(exit)).length;
    const left = Math.max(0, rounds - played) / rounds;
    const spent =
      legs.filter(({ secret }) => secret).length * cunning.secretPrice + (legs.length > 1 ? cunning.doublePrice : 0);
    return {
      legs,
      survival,
      score:
        cunning.capture * (survival - 1) +
        cunning.distance * Math.min(distance.get(node) ?? FAR_ENOUGH, FAR_ENOUGH) +
        cunning.mystery * mystery +
        cunning.exits * Math.min(wayOut, ENOUGH_EXITS) -
        spent * left,
    };
  };

  const secrets = culprit.secretTickets ?? 0;
  const options = legsFrom(culprit.position, culprit, taken, secrets);
  const openly = new Set(options.filter(({ secret }) => !secret).map(({ position }) => position));
  // A secret ticket is wasted on a move that shows him anyway.
  const surfacing = reveals.includes(played + 1);
  const first = options.filter(({ secret, position }) => !(surfacing && secret && openly.has(position)));
  const plans = first.map((leg) => judge([leg]));
  const favourite = plans.reduce<Plan | null>((a, b) => (a && a.score >= b.score ? a : b), null);
  const cornered = !favourite || favourite.survival < SAFE;
  if (cornered && !onSecondLeg && (culprit.doubleTickets ?? 0) > 0 && played + 2 <= rounds) {
    for (const leg of first) {
      const opening = { ...leg, double: true };
      for (const next of legsFrom(leg.position, culprit, taken, secrets - (leg.secret ? 1 : 0))) {
        plans.push(judge([opening, next]));
      }
    }
  }
  if (plans.length === 0) return null;

  const best = Math.max(...plans.map(({ score }) => score));
  const appeal = plans.map(({ score }) => Math.exp((score - best) / Math.max(cunning.whim, 0.01)));
  let pick = random() * appeal.reduce((a, b) => a + b, 0);
  const chosen = plans.find((_, i) => {
    pick -= appeal[i];
    return pick <= 0;
  });
  return (chosen ?? plans[0]).legs[0];
}
