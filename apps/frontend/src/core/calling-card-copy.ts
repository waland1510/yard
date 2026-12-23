import type { FoundCard, Player, RoleType } from '@yard/shared-utils';
import { castName } from './front-page-copy';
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
  const { name: suspect, image } = characterFor(theme, 'culprit');
  const finder = castName(card.finder, players, theme);
  const when = card.round === 0 ? 'started here' : `here in round ${card.round}`;
  const mine = viewer === 'culprit';
  const was = card.round === 0 ? '' : mine ? 'were ' : 'was ';
  return {
    kicker: mine
      ? `${finder} found your card`
      : viewer === card.finder
        ? `${suspect} left you a card`
        : `${finder} found a card`,
    signature: suspect,
    portrait: image,
    place: nodeDisplayName(card.node, theme.id),
    clue: mine ? `Now they know you ${was}${when}.` : `${suspect} ${was}${when}.`,
  };
}
