// Turns another player's move or join into a short feed line. Mr. X's position only
// appears on reveal rounds, and a secret ticket hides which transport was used.

import {
  cleanName,
  type GameRules,
  isAIName,
  type Move,
  type Player,
  type RoleType,
  type SquadPin,
} from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { characterPerson, personOf, personOnBoard } from './cast';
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
  players: readonly Player[],
  theme: Theme,
  rules: GameRules
): FeedLine {
  const who = personOnBoard(move.role, players, theme);
  const by = move.secret ? 'secret' : move.type;
  const stop = { node: move.position, theme: theme.id };
  if (move.role !== 'culprit') return { kind: 'info', message: feed.moved(who, by, stop) };
  const round = culpritMoveCount(movesIncludingThis);
  if (!isRevealRound(round, rules)) return { kind: 'info', message: feed.used(who, by, !!move.double) };
  if (landmarkScene(move.position) === 'kings-cross') {
    return { kind: 'station-sighting', message: feed.spottedAtKingsCross(who, round) };
  }
  return { kind: 'reveal', message: feed.surfaced(who, stop, round) };
}

export function describeJoin(role: RoleType, username: string | undefined, theme: Theme): FeedLine {
  return { kind: 'info', message: feed.joined(characterPerson(theme, role), cleanName(username) || null) };
}

/** Tells the others when the AI steps in for someone who has gone. */
export function describeCover(before: readonly Player[], after: readonly Player[], theme: Theme): FeedLine[] {
  return after
    .filter(({ role, isAI }) => isAI && before.some((player) => player.role === role && !player.isAI))
    .flatMap(({ role, username }) =>
      username && !isAIName(username)
        ? [{ kind: 'info', message: feed.covered(characterPerson(theme, role), username) }]
        : []
    );
}

/** Null when the change makes no difference to what anyone is called. */
export function describeRename(
  role: RoleType,
  before: readonly Player[],
  after: readonly Player[],
  theme: Theme
): FeedLine | null {
  const was = personOnBoard(role, before, theme);
  const { name } = personOnBoard(role, after, theme);
  return was.name === name ? null : { kind: 'info', message: feed.renamed(was, name) };
}

export function pinLine({ role, node }: SquadPin, players: readonly Player[], theme: Theme): string {
  return feed.pinned(personOf(role, players, theme), characterPerson(theme, 'culprit'), { node, theme: theme.id });
}
