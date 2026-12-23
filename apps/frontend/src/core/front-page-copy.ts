import type { Player, RoleType } from '@yard/shared-utils';
import { duelHeadline, type Rival, roundsSurvived } from './challenge';
import { type ChaseStory, placeOf } from './chase-story';
import { characterFor, type Theme, type ThemeName } from './theme-registry';

export interface FrontPageCopy {
  masthead: string;
  strapline: string;
  headline: string;
  standfirst: string;
  photoCaption: string;
  article: readonly string[];
  facts: readonly { label: string; value: string }[];
}

const MASTHEADS: Record<ThemeName, { name: string; strapline: string }> = {
  classic: { name: 'The Evening Lamplighter', strapline: 'Late Night Final · One Penny' },
  'harry-potter': { name: 'The Midnight Owl', strapline: 'Delivered by Owl · Two Knuts' },
  barbie: { name: 'The Dream Gazette', strapline: 'Sparkle Edition · Free with Every Smile' },
};

/** A human's own name, or the character's for an AI seat (the lobby names those `AI_<role>`). */
export function castName(role: RoleType, players: readonly Player[], theme: Theme): string {
  const player = players.find((p) => p.role === role);
  const username = player?.username?.trim();
  if (username && !player?.isAI && !username.startsWith('AI_')) return username;
  return characterFor(theme, role).name;
}

function stops(count: number): string {
  return count === 1 ? 'one stop' : `${count} stops`;
}

export function writeFrontPage(
  story: ChaseStory,
  players: readonly Player[],
  theme: Theme,
  rival?: Rival
): FrontPageCopy {
  const fugitive = characterFor(theme, 'culprit').name;
  const alias = castName('culprit', players, theme);
  const byline = alias === fugitive ? fugitive : `${fugitive}, known to friends as ${alias},`;
  const place = placeOf(story.finalNode, theme.id);
  const where = `${place.at} ${place.name}`;
  const whereabouts = place.near ? `${where}, near ${place.near},` : where;
  const rounds = story.legs.length;
  const near = story.closeCall === null ? null : story.legs[story.closeCall];
  const miles = story.miles.toFixed(1);
  const { name: masthead, strapline } = MASTHEADS[theme.id];

  const closeCallLine =
    near?.hunter && near.gap
      ? `The closest call came in round ${near.round}, when ${castName(near.hunter, players, theme)} was ${stops(near.gap)} away near ${placeOf(near.to, theme.id).name}.`
      : 'Not one detective came close enough to see the colour of the coat.';

  const duel = rival && duelHeadline(rival, alias, roundsSurvived(rounds, story.captor !== null));

  const facts = [
    { label: 'Rounds on the run', value: String(rounds) },
    { label: 'Miles covered', value: miles },
    { label: 'Closest call', value: near?.gap ? stops(near.gap) : 'None' },
    { label: `${theme.transportation.secret} tickets`, value: String(story.secretTickets) },
  ];

  if (story.captor) {
    const captor = castName(story.captor, players, theme);
    return {
      masthead,
      strapline,
      headline: `Gotcha! ${fugitive} nabbed ${where}`,
      standfirst: duel ?? `${captor} makes the arrest after ${rounds} ${rounds === 1 ? 'round' : 'rounds'} of pursuit`,
      photoCaption: `Last seen ${where}, moments before the handcuffs.`,
      article: [
        `${byline} was caught ${whereabouts} last night, ending a chase of ${miles} miles across the capital.`,
        `${captor} closed the last few yards alone. "I just followed the tickets," the detective said.`,
        closeCallLine,
      ],
      facts,
    };
  }

  return {
    masthead,
    strapline,
    headline: `${fugitive} vanishes ${where}!`,
    standfirst: duel ?? `Yard humiliated as fugitive slips the net after ${rounds} rounds`,
    photoCaption: `The last known sighting, ${where}.`,
    article: [
      `${byline} disappeared ${whereabouts} last night after leading the Yard on a ${miles}-mile dance across the capital.`,
      closeCallLine,
      'Detectives are asking the public to report anyone in a long coat who seems unusually pleased.',
    ],
    facts,
  };
}
