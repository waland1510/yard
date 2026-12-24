import type { FoundCard, Player, RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { characterPerson, personOf } from './cast';
import { nodeDisplayName } from './map-data';
import { characterFor, type Theme } from './theme-registry';

export interface CallingCardCopy {
  kicker: string;
  signature: string;
  portrait: string;
  place: string;
  /** What finding the card gives away. */
  clue: string;
}

export function writeCallingCard(
  card: FoundCard,
  players: readonly Player[],
  theme: Theme,
  viewer: RoleType | null
): CallingCardCopy {
  const { callingCard } = wording().chase;
  const suspect = characterPerson(theme, 'culprit');
  const mine = viewer === 'culprit';
  const reader = mine ? 'fugitive' : viewer === card.finder ? 'finder' : 'squad';
  return {
    kicker: callingCard.kicker(personOf(card.finder, players, theme), suspect, reader),
    signature: suspect.name,
    portrait: characterFor(theme, 'culprit').image,
    place: nodeDisplayName(card.node, theme.id),
    clue: callingCard.clue(suspect, card.round, mine ? 'fugitive' : 'squad'),
  };
}
