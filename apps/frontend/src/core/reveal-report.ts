import type { GameRules, Move, MoveType, Player, RoleType } from '@yard/shared-utils';
import { closestDetective, type Place, placeOf } from './chase-story';
import { castName } from './front-page-copy';
import { isRevealRound, movesUntilReveal, nodeDisplayName } from './map-data';
import { culpritMoveCount } from './move-validator';
import { characterFor, type Theme, type ThemeName, transportLabel } from './theme-registry';

export interface RevealReport {
  round: number;
  node: number;
  place: Place;
  stop: string;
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

const HAILS: Record<ThemeName, string> = {
  classic: 'All units, all units.',
  'harry-potter': 'All Aurors, all Aurors.',
  barbie: 'Calling the whole squad!',
};

/**
 * The sighting `after` adds to `before`, if any. A log that grew by more than one Mr. X move
 * is a player joining or reconnecting, and old news is not replayed to them.
 */
export function freshSighting(before: readonly Move[], after: readonly Move[], rules: GameRules): number | null {
  const round = culpritMoveCount(after);
  return round === culpritMoveCount(before) + 1 && isRevealRound(round, rules) ? round : null;
}

function rangeCall(stops: number): string {
  if (stops <= 1) return 'Nearest unit, one stop away. Go, go, go!';
  return `Nearest unit, ${stops} stops away. Move in!`;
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
  const place = placeOf(move.position);
  const suspect = characterFor(theme, 'culprit').name;
  const hidden = !!move.secret || move.type === 'river';
  const threat = closestDetective(
    move.position,
    new Map(players.filter((p) => p.role !== 'culprit').map((p) => [p.role, p.position]))
  );
  return {
    round,
    node: move.position,
    place,
    stop: nodeDisplayName(move.position),
    suspect,
    transport: hidden ? null : move.type,
    arrival: transportLabel(theme, hidden ? 'secret' : move.type),
    nearest: threat && { role: threat.hunter, name: castName(threat.hunter, players, theme), stops: threat.gap },
    nextIn: movesUntilReveal(round, rules),
    dispatch: [
      HAILS[theme.id],
      `${suspect} spotted ${place.exact ? 'at' : 'near'} ${place.name}.`,
      ...(threat ? [rangeCall(threat.gap)] : []),
    ],
  };
}
