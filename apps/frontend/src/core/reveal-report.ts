import type { GameRules, Move, MoveType, Player, RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { characterPerson, personOf } from './cast';
import { closestDetective, landmarkNear, type Place, placeOf } from './chase-story';
import { isRevealRound, movesUntilReveal } from './map-data';
import { culpritMoveCount } from './move-validator';
import { type Theme, transportLabel } from './theme-registry';

export interface RevealReport {
  round: number;
  node: number;
  place: Place;
  suspect: string;
  /** Null when a secret ticket hid it. */
  transport: MoveType | null;
  arrival: string;
  nearest: { role: RoleType; name: string; stops: number } | null;
  /** Null after the last sighting of the game. */
  nextIn: number | null;
  /** What the dispatcher says, one breath per line. */
  dispatch: readonly string[];
}

/**
 * The sighting `after` adds to `before`, if any. A log that grew by more than one Mr. X move
 * is a player joining or reconnecting, and old news is not replayed to them.
 */
export function freshSighting(before: readonly Move[], after: readonly Move[], rules: GameRules): number | null {
  const round = culpritMoveCount(after);
  return round === culpritMoveCount(before) + 1 && isRevealRound(round, rules) ? round : null;
}

export function writeRevealReport(
  moves: readonly Move[],
  players: readonly Player[],
  theme: Theme,
  rules: GameRules
): RevealReport | null {
  const move = moves.filter((m) => m.role === 'culprit').at(-1);
  if (!move) return null;
  const round = culpritMoveCount(moves);
  const suspect = characterPerson(theme, 'culprit');
  const near = landmarkNear(move.position);
  const stopAt = (node: number) => ({ node, theme: theme.id });
  const hidden = !!move.secret || move.type === 'river';
  const threat = closestDetective(
    move.position,
    new Map(players.filter((p) => p.role !== 'culprit').map((p) => [p.role, p.position]))
  );
  return {
    round,
    node: move.position,
    place: placeOf(move.position, theme.id),
    suspect: suspect.name,
    transport: hidden ? null : move.type,
    arrival: transportLabel(theme, hidden ? 'secret' : move.type),
    nearest: threat && { role: threat.hunter, name: personOf(threat.hunter, players, theme).name, stops: threat.gap },
    nextIn: movesUntilReveal(round, rules),
    dispatch: wording().chase.dispatch(
      suspect,
      stopAt(move.position),
      near === null ? null : stopAt(near),
      threat?.gap ?? null
    ),
  };
}
