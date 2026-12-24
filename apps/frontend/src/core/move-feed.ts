// Turns another player's move or join into a short feed line. Mr. X's position only
// appears on reveal rounds, and a secret ticket hides which transport was used.

import type { GameRules, Move, Player, RoleType, SquadPin } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { characterPerson, personOf } from './cast';
import { isRevealRound, landmarkScene } from './map-data';
import { culpritMoveCount } from './move-validator';
import type { NotificationKind } from './notification-service';
import type { Theme } from './theme-registry';

const { feed } = wording().chase;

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
  const who = characterPerson(theme, move.role);
  const by = move.secret ? 'secret' : move.type;
  const stop = { node: move.position, theme: theme.id };
  if (move.role !== 'culprit') return { kind: 'info', message: feed.moved(who, by, stop) };
  const round = culpritMoveCount(movesIncludingThis);
  if (!isRevealRound(round, rules)) return { kind: 'info', message: feed.used(who, by, !!move.double) };
  if (landmarkScene(move.position, theme.id) === 'kings-cross') {
    return { kind: 'station-sighting', message: feed.spottedAtKingsCross(who, round) };
  }
  return { kind: 'reveal', message: feed.surfaced(who, stop, round) };
}

export function describeJoin(role: RoleType, username: string | undefined, theme: Theme): FeedLine {
  return { kind: 'info', message: feed.joined(characterPerson(theme, role), username?.trim() || null) };
}

/** Tells the others when the AI steps in for someone who has gone. */
export function describeCover(before: readonly Player[], after: readonly Player[], theme: Theme): FeedLine[] {
  return after
    .filter(({ role, isAI }) => isAI && before.some((player) => player.role === role && !player.isAI))
    .flatMap(({ role, username }) =>
      username && !username.startsWith('AI_')
        ? [{ kind: 'info', message: feed.covered(characterPerson(theme, role), username) }]
        : []
    );
}

export function pinLine({ role, node }: SquadPin, players: readonly Player[], theme: Theme): string {
  return feed.pinned(personOf(role, players, theme), characterPerson(theme, 'culprit'), { node, theme: theme.id });
}
