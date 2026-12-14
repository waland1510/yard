import { GAME_GRAPH, VALID_STARTING_NODES } from '../../shared-utils/src/lib/deduction-engine';
import type { Move } from '../../shared-utils/src/lib/shared-utils';

type HistoryMove = Omit<Move, 'position' | 'secret' | 'double'> & {
  position?: number | null;
  secret?: boolean | null;
  double?: boolean | null;
};

export interface History {
  moves: HistoryMove[];
  detectivesByTurn: number[][];
  detectiveStarts: number[];
  fleePrior?: number[];
}

export interface Fixture {
  name: string;
  history: History;
}

const TRANSPORTS = ['taxi', 'bus', 'underground', 'river'] as const;
const NODES = [...GAME_GRAPH.keys()];

function seededIndex(seed: number): (length: number) => number {
  let state = Math.imul(seed, 0x9e37_79b9) >>> 0;
  return (length) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 0x1_0000_0000) * length);
  };
}

function walk(seed: number): History {
  const pick = seededIndex(seed);
  let position = VALID_STARTING_NODES[pick(VALID_STARTING_NODES.length)];
  const detectiveStarts = [...new Set(Array.from({ length: 5 }, () => NODES[pick(NODES.length)]))]
    .filter((node) => node !== position);
  let detectives = detectiveStarts;
  const moves: Move[] = [];
  const detectivesByTurn: number[][] = [];

  for (let turn = 0; turn < 24; turn += 1) {
    const node = GAME_GRAPH.get(position);
    const exits = TRANSPORTS.flatMap((type) =>
      (node?.[type] ?? []).filter((next) => next !== position && !detectives.includes(next))
        .map((next) => ({ type, position: next }))
    );
    if (exits.length === 0) break;
    const exit = exits[pick(exits.length)];
    const previous = moves.at(-1);
    const double = turn < 23 && !previous?.double && pick(5) === 0;
    moves.push({ ...exit, role: 'culprit', secret: exit.type === 'river' || pick(5) === 0, double });
    position = exit.position;
    if (!double) {
      detectives = detectives.map((current) => {
        const neighbors = (GAME_GRAPH.get(current)?.taxi ?? []).filter((next) => next !== position);
        return neighbors.length ? neighbors[pick(neighbors.length)] : current;
      });
    }
    detectivesByTurn.push(detectives);
  }
  return { moves, detectivesByTurn, detectiveStarts };
}

function historyPrefix(history: History, length: number): History {
  return {
    ...history,
    moves: history.moves.slice(0, length),
    detectivesByTurn: history.detectivesByTurn.slice(0, length),
  };
}

export function namedFixtures(): Fixture[] {
  const prefix = [4, 3, 11, 10].map((position): Move => ({ role: 'culprit', type: 'taxi', position }));
  const fixed: History = { moves: prefix, detectivesByTurn: [[100], [100], [100], [100]], detectiveStarts: [100] };
  const doubled = (leg: number, secret = false): History => ({
    ...fixed,
    moves: prefix.map((move, index) => ({ ...move, double: index === leg, secret: secret && index === leg + 1 })),
  });
  const impossibleReveal = prefix.map((move, index) => index === 2 ? { ...move, position: 65535 } : move);
  const secondLegDetectives = [[100], [100], [prefix[2].position], [100]];
  return [
    { name: 'opening-prior', history: historyPrefix(fixed, 0) },
    { name: 'first-move', history: historyPrefix(fixed, 1) },
    { name: 'third-move-reveal', history: historyPrefix(fixed, 3) },
    { name: 'double-second-leg-reveal', history: historyPrefix(doubled(1), 3) },
    { name: 'double-first-leg-reveal', history: doubled(2) },
    { name: 'secret-double-leg', history: historyPrefix(doubled(1, true), 3) },
    { name: 'river-edges', history: {
      moves: [{ type: 'taxi', position: 118 }, { type: 'river', position: 115 }],
      detectivesByTurn: [[], []],
      detectiveStarts: VALID_STARTING_NODES.filter((node) => node !== 117),
    } },
    { name: 'double-reuses-first-leg-detectives', history: { ...doubled(1), detectivesByTurn: secondLegDetectives } },
    { name: 'uniform-prior', history: { ...fixed, fleePrior: [1] } },
    { name: 'empty-prior', history: { ...fixed, fleePrior: [] } },
    { name: 'zero-weight-exits', history: { ...historyPrefix(fixed, 1), fleePrior: [0] } },
    { name: 'custom-prior', history: { ...fixed, fleePrior: [0, 0.17, 0.9, 1.15] } },
    { name: 'persisted-null-flags', history: { ...fixed, moves: prefix.map((move) => ({ ...move, secret: null, double: null })) } },
    { name: 'redacted-reveal-position', history: { ...fixed, moves: prefix.map((move, index) => index === 2 ? { ...move, position: null } : move) } },
    { name: 'detector-outside-board', history: { ...fixed, detectivesByTurn: [[65535]] } },
    { name: 'impossible-reveal', history: { ...fixed, moves: impossibleReveal } },
    { name: 'empty-possible-set', history: { ...fixed, detectiveStarts: [...VALID_STARTING_NODES] } },
  ];
}

export function seededFixtures(turns: readonly number[] = [2, 3, 4, 7, 8, 13, 18, 23, 24]): Fixture[] {
  return Array.from({ length: 128 }, (_, index) => {
    const seed = index + 1;
    const history = walk(seed);
    return turns
      .filter((length) => length <= history.moves.length)
      .map((length) => ({ name: `walk-${seed}-after-${length}`, history: historyPrefix(history, length) }));
  }).flat();
}
