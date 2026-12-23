import {
  distanceToNearest,
  GAME_GRAPH,
  type GameRules,
  type Move,
  type Player,
  type RoleType,
} from '@yard/shared-utils';
import { placeOf } from './chase-story';
import { castName } from './front-page-copy';
import { isRevealRound } from './map-data';
import { culpritMoveCount } from './move-validator';
import type { Theme } from './theme-registry';

/** How near a detective must be, in stops, before Mr. X feels it. */
const EARSHOT = 2;

export interface Danger {
  stops: number;
  hunter: RoleType;
  /** Where that detective stands. */
  node: number;
}

export interface CloseCall {
  round: number;
  kicker: string;
  headline: string;
  line: string;
}

// Detectives can't take the ferry, so a pier across the river is no threat.
const STREETS = new Map([...GAME_GRAPH].map(([id, node]) => [id, { ...node, river: [] }]));

export function stopsByRoad(node: number): Map<number, number> {
  return distanceToNearest(new Set([node]), STREETS);
}

const culpritIn = (players: readonly Player[]) => players.find((p) => p.role === 'culprit')?.position ?? null;

function nearestTo(node: number, players: readonly Player[]): Danger | null {
  const stops = stopsByRoad(node);
  let nearest: Danger | null = null;
  for (const { role, position } of players) {
    if (role === 'culprit') continue;
    const away = stops.get(position);
    if (away === undefined || (nearest && away >= nearest.stops)) continue;
    nearest = { stops: away, hunter: role, node: position };
  }
  return nearest;
}

/** The detective closing in on Mr. X, or null while he can breathe. */
export function readDanger(players: readonly Player[]): Danger | null {
  const node = culpritIn(players);
  const nearest = node === null ? null : nearestTo(node, players);
  return nearest && nearest.stops <= EARSHOT ? nearest : null;
}

/**
 * Whether the last move in `moves` was a narrow escape. `before` is the board just before it.
 * On a sighting round everyone has seen where he went, so getting away doesn't count.
 */
export function readCloseCall(
  before: readonly Player[],
  moves: readonly Move[],
  theme: Theme,
  rules: GameRules
): CloseCall | null {
  const move = moves.at(-1);
  const hideout = culpritIn(before);
  if (!move?.role || hideout === null) return null;
  const round = culpritMoveCount(moves);

  if (move.role === 'culprit') {
    if (isRevealRound(round, rules)) return null;
    const hunter = nearestTo(hideout, before);
    const now = nearestTo(move.position, before);
    if (hunter?.stops !== 1 || !now || now.stops < 2) return null;
    return {
      round,
      kicker: 'Too close',
      headline: `${castName(hunter.hunter, before, theme)} was one stop away`,
      line: 'You got out just in time.',
    };
  }

  const left = moves.filter((m) => m.role === 'culprit').at(-2)?.position;
  if (move.position !== left || move.position === hideout) return null;
  const place = placeOf(left);
  return {
    round,
    kicker: 'Right behind you',
    headline: `${castName(move.role, before, theme)} is ${place.exact ? `at ${place.name}` : 'where you just stood'}`,
    line: 'You left there one move ago.',
  };
}
