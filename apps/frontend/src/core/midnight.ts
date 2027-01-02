import { type Difficulty, difficultyOf, type GameLength, type Move, type RoleType, rulesFor } from '@yard/shared-utils';
import { type CaseRecord, countsTowardsCareer } from './career';
import {
  BAKER_STREET,
  BANK,
  KINGS_CROSS,
  PICCADILLY_CIRCUS,
  TOWER_BRIDGE,
  TOWER_HILL,
  WATERLOO,
  WESTMINSTER,
} from './landmark-nodes';
import type { ThemeName } from './theme-registry';

export interface Chapter {
  number: number;
  node: number;
  time: string;
  role: 'detective1' | 'culprit';
  length: GameLength;
  difficulty: Difficulty;
  /** A limit on the player's own tickets, or a deadline for the whole squad. */
  limit?: { kind: 'underground' | 'bus' | 'taxi' | 'secret' | 'double' | 'round'; max: number };
}

export const MIDNIGHT: readonly Chapter[] = [
  { number: 1, node: KINGS_CROSS, time: '19:03', role: 'detective1', length: 'quick', difficulty: 'easy' },
  {
    number: 2,
    node: BAKER_STREET,
    time: '19:42',
    role: 'detective1',
    length: 'quick',
    difficulty: 'easy',
    limit: { kind: 'underground', max: 0 },
  },
  {
    number: 3,
    node: PICCADILLY_CIRCUS,
    time: '20:15',
    role: 'detective1',
    length: 'quick',
    difficulty: 'normal',
    limit: { kind: 'bus', max: 2 },
  },
  {
    number: 4,
    node: WATERLOO,
    time: '21:06',
    role: 'culprit',
    length: 'quick',
    difficulty: 'easy',
    limit: { kind: 'double', max: 0 },
  },
  {
    number: 5,
    node: BANK,
    time: '21:55',
    role: 'detective1',
    length: 'full',
    difficulty: 'normal',
    limit: { kind: 'round', max: 18 },
  },
  {
    number: 6,
    node: TOWER_HILL,
    time: '22:38',
    role: 'culprit',
    length: 'quick',
    difficulty: 'normal',
    limit: { kind: 'secret', max: 1 },
  },
  {
    number: 7,
    node: WESTMINSTER,
    time: '23:31',
    role: 'detective1',
    length: 'quick',
    difficulty: 'hard',
    limit: { kind: 'taxi', max: 5 },
  },
  { number: 8, node: TOWER_BRIDGE, time: '23:59', role: 'detective1', length: 'full', difficulty: 'hard' },
];

/** Only consecutive cleared chapters count. A replay never opens an extra chapter. */
export function chaptersCleared(games: readonly CaseRecord[]): number {
  let cleared = 0;
  for (const game of games) {
    const chapter = MIDNIGHT[cleared];
    if (!chapter) break;
    if (
      game.won &&
      game.midnight === chapter.number &&
      game.side === (chapter.role === 'culprit' ? 'fugitive' : 'detective') &&
      isMission(chapter, game.channel, chapter.role, game.theme)
    ) {
      cleared++;
    }
  }
  return cleared;
}

export function isMission(chapter: Chapter, channel: string, role: RoleType | null, theme?: ThemeName): boolean {
  return (
    theme === 'classic' &&
    countsTowardsCareer(channel) &&
    role === chapter.role &&
    rulesFor(channel).length === chapter.length &&
    difficultyOf(channel) === chapter.difficulty
  );
}

/** No positions are used. A ferry also costs a secret ticket. */
export function missionCount(chapter: Chapter, moves: readonly Move[]): number {
  const kind = chapter.limit?.kind;
  if (!kind) return 0;
  return moves.filter((move) => {
    if (kind === 'round') return move.role === 'culprit';
    if (move.role !== chapter.role) return false;
    if (kind === 'secret') return move.secret || move.type === 'river';
    if (kind === 'double') return move.double;
    return move.type === kind;
  }).length;
}

export function withinLimit(chapter: Chapter, moves: readonly Move[]): boolean {
  return !chapter.limit || missionCount(chapter, moves) <= chapter.limit.max;
}
