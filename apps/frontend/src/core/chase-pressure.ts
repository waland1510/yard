import { GAME_GRAPH, type GameRules, type Move, type Player } from '@yard/shared-utils';
import { chapterAt, cueAfter } from './chase-music-composer';
import { isRevealRound } from './map-data';
import { culpritMoveCount } from './move-validator';
import type { ThemeName } from './theme-registry';
import { whereabouts } from './whereabouts';

export const SIGNALS = {
  classic: { beam: '#377aff', flare: '#ffb450', frequency: 910 },
  'harry-potter': { beam: '#35edbc', flare: '#be94ff', frequency: 1470 },
  barbie: { beam: '#ff4ca9', flare: '#66efff', frequency: 1830 },
  'hunger-games': { beam: '#ff662c', flare: '#ffcd65', frequency: 480 },
  toronto: { beam: '#ff384b', flare: '#70ccff', frequency: 1130 },
} satisfies Record<ThemeName, { beam: string; flare: string; frequency: number }>;

export type Deadline = 'watch' | 'final';
export type Trail = 'closing' | 'lock' | 'near';

/** Follow the same clock as the score, including double moves and quick games. */
export function deadline(round: number, rules: GameRules): Deadline | null {
  const cue = cueAfter(round, rules);
  if (chapterAt(cue) === 'last-rounds') return 'final';
  return cue.holding ? 'watch' : null;
}

/** No private proximity checks here. A near miss needs a public sighting in this very round. */
export function readTrail(moves: readonly Move[], players: readonly Player[], rules: GameRules): Trail | null {
  const round = culpritMoveCount(moves);
  if (!round) return null;
  if (isRevealRound(round, rules)) {
    const sighting = moves.map((move) => move.role).lastIndexOf('culprit');
    const stop = GAME_GRAPH.get(moves[sighting].position);
    if (!stop) return null;
    const neighbours = new Set([...(stop.taxi ?? []), ...(stop.bus ?? []), ...(stop.underground ?? [])]);
    return moves.slice(sighting + 1).some((move) => move.role && neighbours.has(move.position)) ? 'near' : null;
  }
  const count = whereabouts(moves, players, rules).size;
  if (count === 1) return 'lock';
  return count >= 2 && count <= 4 ? 'closing' : null;
}

/** Private to the fugitive. Count distinct unguarded exits, including ferries only with a secret ticket. */
export function escapeRoutes(players: readonly Player[]): number {
  const fugitive = players.find((player) => player.role === 'culprit');
  const stop = fugitive && GAME_GRAPH.get(fugitive.position);
  if (!stop || !fugitive) return 0;
  const secret = (fugitive.secretTickets ?? 0) > 0;
  const routes = new Set<number>();
  for (const kind of ['taxi', 'bus', 'underground'] as const) {
    if (secret || fugitive[`${kind}Tickets`] > 0) for (const exit of stop[kind] ?? []) routes.add(exit);
  }
  if (secret) for (const exit of stop.river ?? []) routes.add(exit);
  for (const player of players) if (player.role !== 'culprit') routes.delete(player.position);
  return routes.size;
}

export function pulse(stops: number, exits: number, clock: Deadline | null) {
  const squeeze = exits <= 1 ? 2 : exits === 2 ? 1 : 0;
  const urgency = clock === 'final' ? 2 : clock === 'watch' ? 1 : 0;
  return {
    interval: (stops <= 1 ? 590 : 820) - squeeze * 55 - urgency * 35,
    strength: Math.min(1, (stops <= 1 ? 0.85 : 0.48) + squeeze * 0.1 + urgency * 0.06),
  };
}
