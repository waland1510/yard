// Turns another player's move or join into a short feed line. Mr. X's position only
// appears on reveal rounds, and a secret ticket hides which transport was used.

import type { GameRules, Move, Player, RoleType, SquadPin } from '@yard/shared-utils';
import { placeOf } from './chase-story';
import { castName } from './front-page-copy';
import { isRevealRound, landmarkScene, nodeDisplayName } from './map-data';
import { culpritMoveCount } from './move-validator';
import type { NotificationKind } from './notification-service';
import { characterFor, type Theme, transportLabel } from './theme-registry';

export interface FeedLine {
  kind: NotificationKind;
  message: string;
}

export function describeMove(
  move: Pick<Move, 'type' | 'position' | 'secret' | 'double'> & { role: RoleType },
  movesIncludingThis: readonly Move[],
  theme: Theme,
  rules: GameRules
): FeedLine {
  const who = characterFor(theme, move.role).name;
  const transport = move.secret ? transportLabel(theme, 'secret') : transportLabel(theme, move.type);
  if (move.role !== 'culprit') {
    return { kind: 'info', message: `${who} took the ${transport} to ${nodeDisplayName(move.position)}` };
  }
  const round = culpritMoveCount(movesIncludingThis);
  if (isRevealRound(round, rules)) {
    if (landmarkScene(move.position, theme.id) === 'kings-cross') {
      return { kind: 'station-sighting', message: `${who} spotted at King’s Cross · Round ${round}` };
    }
    return { kind: 'reveal', message: `${who} surfaced at ${nodeDisplayName(move.position)} (round ${round})` };
  }
  const double = move.double ? ` and plays a ${transportLabel(theme, 'double')}` : '';
  return { kind: 'info', message: `${who} used the ${transport}${double}` };
}

export function describeJoin(role: RoleType, username: string | undefined, theme: Theme): FeedLine {
  const character = characterFor(theme, role).name;
  const name = username?.trim();
  return { kind: 'info', message: name ? `${name} joined as ${character}` : `${character} joined` };
}

/** Tells the others when the AI steps in for someone who has gone. */
export function describeCover(before: readonly Player[], after: readonly Player[], theme: Theme): FeedLine[] {
  return after
    .filter(({ role, isAI }) => isAI && before.some((player) => player.role === role && !player.isAI))
    .flatMap(({ role, username }) =>
      username && !username.startsWith('AI_')
        ? [{ kind: 'info', message: `${username} stepped out, so the AI is playing ${characterFor(theme, role).name}` }]
        : []
    );
}

export function pinLine({ role, node }: SquadPin, players: readonly Player[], theme: Theme): string {
  const { name, exact } = placeOf(node);
  const place = exact ? `at ${name}` : `near ${name} (stop ${node})`;
  return `${castName(role, players, theme)} thinks ${characterFor(theme, 'culprit').name} is ${place}`;
}
