import type { Player } from '@yard/shared-utils';
import type { Ending } from '../i18n/en/endgame';
import { personOf } from './cast';
import type { ChaseStory } from './chase-story';
import type { Theme } from './theme-registry';

/** How the chase ended and who ended it, for a language to put into words. */
export function endingOf(
  { captor, cornered }: Pick<ChaseStory, 'captor' | 'cornered'>,
  players: readonly Player[],
  theme: Theme
): Ending {
  if (cornered) return { kind: 'cornered', wall: cornered.map((role) => personOf(role, players, theme)) };
  return captor ? { kind: 'caught', captor: personOf(captor, players, theme) } : { kind: 'escaped' };
}
