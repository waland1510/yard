import type { Player, RoleType } from '@yard/shared-utils';
import type { FrontPageCopy } from '../i18n/en/front-page';
import { wording } from '../i18n/wording';
import { characterPerson, personOf } from './cast';
import { duelHeadline, type Rival, roundsSurvived } from './challenge';
import { endingOf } from './chase-ending';
import { type ChaseStory, landmarkNear } from './chase-story';
import type { Theme } from './theme-registry';

export type { FrontPageCopy };

/** The name somebody typed for this seat, or else its character's. */
export const castName = (role: RoleType, players: readonly Player[], theme: Theme): string =>
  personOf(role, players, theme).name;

export function writeFrontPage(
  story: ChaseStory,
  players: readonly Player[],
  theme: Theme,
  rival?: Rival
): FrontPageCopy {
  const { captor, closeCall, finalNode, legs, miles, rules, secretTickets } = story;
  const player = personOf('culprit', players, theme);
  const stopAt = (node: number) => ({ node, theme: theme.id });
  const near = landmarkNear(finalNode);
  const leg = closeCall === null ? null : legs[closeCall];
  return wording().frontPage.write({
    fugitive: characterPerson(theme, 'culprit'),
    alias: player.typed ? player : null,
    stop: stopAt(finalNode),
    near: near === null ? null : stopAt(near),
    rounds: legs.length,
    miles,
    secretTickets,
    closeCall:
      leg?.hunter && leg.gap
        ? { round: leg.round, hunter: personOf(leg.hunter, players, theme), gap: leg.gap, stop: stopAt(leg.to) }
        : null,
    ending: endingOf(story, players, theme),
    duel: rival ? duelHeadline(rival, player.name, roundsSurvived(legs.length, captor !== null, rules), rules) : null,
  });
}
