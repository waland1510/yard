import { type Difficulty, difficultyOf, type GameLength, type RoleType, rulesFor } from '@yard/shared-utils';
import type { ThemeName } from './theme-registry';

/** Only choices go to setup. A new case never carries positions, challenges or other people's seats. */
export interface NextGame {
  action: 'play' | 'setup';
  theme: ThemeName;
  role: RoleType;
  length: GameLength;
  difficulty: Difficulty;
  rookie?: boolean;
}

export function nextGames(channel: string, theme: ThemeName, role: RoleType | null) {
  const rookie = channel.startsWith('quick-rookie-') && role !== 'culprit';
  const setup: NextGame = {
    action: 'setup',
    theme,
    role: role ?? 'detective1',
    length: rulesFor(channel).length,
    difficulty: rookie ? 'easy' : difficultyOf(channel),
  };
  if (!role) return { setup };
  const play: NextGame = { ...setup, action: 'play' };
  const swap: NextGame = { ...play, role: role === 'culprit' ? 'detective1' : 'culprit' };
  const harder = rookie ? 'easy' : play.difficulty === 'easy' ? 'normal' : 'hard';
  const raise: NextGame | null = play.difficulty === 'hard' ? null : { ...play, difficulty: harder };
  return { setup, swap, raise, again: rookie ? { ...play, rookie: true } : play };
}
