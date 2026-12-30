import type { GameState, MoveType, Player, RoleType } from '@yard/shared-utils';
import type { DetectivePolicy, MoveCandidate, PolicyResult, TacticalPicture } from './detective-policy';
import { HeuristicDetectivePolicy } from './heuristic-detective-policy';
import { hopDistance, neighborsVia, usableAfter } from './move-candidates';

/** Tuned in simulated games: see docs/decisions/2026-12-30-difficulty.md. */
const WORTH = { catchNow: 400, closeOff: 400, perStopAway: 15 };
/** How sure the squad can be of a stop that a colleague is able to reach next round. */
const GUARDED = { hasMoved: 0.8, stillToMove: 0.4 };
const FAR = 12;

type Odds = ReadonlyMap<number, number>;

const EVERY_WAY: readonly MoveType[] = ['taxi', 'bus', 'underground', 'river'];

/** Where Mr. X could be after his next move, if he slips through this round. */
function oddsNextRound(now: Odds, taken: ReadonlySet<number>): Odds {
  const next = new Map<number, number>();
  for (const [node, odds] of now) {
    if (taken.has(node)) continue;
    const exits = [...new Set(neighborsVia(node, EVERY_WAY))].filter((exit) => !taken.has(exit));
    for (const exit of exits) next.set(exit, (next.get(exit) ?? 0) + odds / exits.length);
  }
  return next;
}

function movedThisRound({ moves }: GameState): ReadonlySet<RoleType | undefined> {
  const movers = moves.map(({ role }) => role);
  return new Set(movers.slice(movers.lastIndexOf('culprit') + 1));
}

/** For each stop, the odds that no colleague could go there next round. */
function gapsLeftBy(squad: readonly Player[], moved: ReadonlySet<RoleType | undefined>): Odds {
  const gaps = new Map<number, number>();
  for (const mate of squad) {
    const guarded = moved.has(mate.role) ? GUARDED.hasMoved : GUARDED.stillToMove;
    const reach = new Set(neighborsVia(mate.position, usableAfter(mate, null)));
    for (const node of reach) gaps.set(node, (gaps.get(node) ?? 1) * (1 - guarded));
  }
  return gaps;
}

/** Plays for the whole squad: goes where the others can't, so that together they close the net. */
export class SharpDetectivePolicy implements DetectivePolicy {
  readonly name = 'heuristic' as const;

  constructor(private readonly fallback: DetectivePolicy = new HeuristicDetectivePolicy()) {}

  async decide(gameState: GameState, detective: Player, picture: TacticalPicture): Promise<PolicyResult | null> {
    if (picture.candidates.length === 0) return this.fallback.decide(gameState, detective, picture);

    const { odds, candidates } = picture;
    const squad = gameState.players.filter(({ role }) => role !== 'culprit' && role !== detective.role);
    const gaps = gapsLeftBy(squad, movedThisRound(gameState));
    const next = [...oddsNextRound(odds, new Set(squad.map(({ position }) => position)))];

    const scoreOf = ({ move: { position, type } }: MoveCandidate) => {
      const mine = new Set([position, ...neighborsVia(position, usableAfter(detective, type))]);
      const closedOff = next.reduce((sum, [node, p]) => (mine.has(node) ? sum + p * (gaps.get(node) ?? 1) : sum), 0);
      const away = next.reduce((sum, [node, p]) => sum + p * Math.min(hopDistance(position, node, FAR), FAR), 0);
      return WORTH.catchNow * (odds.get(position) ?? 0) + WORTH.closeOff * closedOff - WORTH.perStopAway * away;
    };
    const ranked = candidates
      .map((candidate) => ({ candidate, score: scoreOf(candidate) }))
      .sort((a, b) => b.score - a.score)
      .map(({ candidate }) => candidate);
    return { move: ranked[0].move, ranked: ranked.map(({ key }) => key) };
  }
}
