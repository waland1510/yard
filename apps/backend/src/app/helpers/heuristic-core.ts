import { Player } from '@yard/shared-utils';
import { MoveCandidate } from './detective-policy';
import { rankCandidates } from './heuristic-detective-policy';
import { buildTacticalPicture } from './move-candidates';

/** Weights travel as ordered pairs: suspect ranking breaks ties by insertion order. */
export interface HeuristicInput {
  players: Player[];
  detective: Player;
  possible: number[];
  weights: Array<[number, number]>;
}

export interface HeuristicOutput {
  candidates: MoveCandidate[];
  ranked: string[];
}

const MALFORMED = 'rankDetectiveMoves: malformed input';

function isPlayer(value: unknown): value is Player {
  if (typeof value !== 'object' || value === null) return false;
  const { role, position, taxiTickets, busTickets, undergroundTickets } = value as Record<
    string,
    unknown
  >;
  return (
    typeof role === 'string' &&
    Number.isSafeInteger(position) &&
    Number.isSafeInteger(taxiTickets) &&
    Number.isSafeInteger(busTickets) &&
    Number.isSafeInteger(undergroundTickets)
  );
}

function isWeight(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    Number.isSafeInteger(value[0]) &&
    Number.isFinite(value[1])
  );
}

function isHeuristicInput(value: unknown): value is HeuristicInput {
  if (typeof value !== 'object' || value === null) return false;
  const { players, detective, possible, weights } = value as Record<string, unknown>;
  return (
    Array.isArray(players) &&
    players.every(isPlayer) &&
    isPlayer(detective) &&
    Array.isArray(possible) &&
    possible.every(node => Number.isSafeInteger(node)) &&
    Array.isArray(weights) &&
    weights.every(isWeight)
  );
}

/** The single entry point shared with the Rust port in `apps/backend/rust/heuristic-rs`.
 *  Both sides reject the same malformed input with the same error, so recorded cases
 *  compare like for like. */
export function rankDetectiveMoves(input: HeuristicInput): HeuristicOutput {
  if (!isHeuristicInput(input)) throw new TypeError(MALFORMED);
  const { players, detective, possible, weights } = input;

  const picture = buildTacticalPicture({
    gameState: {
      channel: '',
      players,
      currentTurn: detective.role,
      moves: [],
      isDoubleMove: false,
      status: 'active',
    },
    detective,
    possible: new Set(possible),
    weights: new Map(weights),
  });
  return {
    candidates: picture.candidates,
    ranked: rankCandidates(picture.candidates, picture).map(c => c.key),
  };
}
