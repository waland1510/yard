import type { GameLength, RoleType } from '@yard/shared-utils';
import { type ChaseStory, closestDetective } from './chase-story';
import { LANDMARK_NAMES } from './map-data';

export type MedalSide = 'fugitive' | 'detective' | 'daily';

export interface Medal {
  id: string;
  icon: string;
  name: string;
  /** How to earn it. */
  how: string;
  side: MedalSide;
}

export interface DailyTally {
  bestStreak: number;
  spread: readonly number[];
}

interface GameMedal extends Medal {
  earned: (story: ChaseStory, role: RoleType) => boolean;
}

interface DailyMedal extends Medal {
  earned: (tally: DailyTally) => boolean;
}

// Set in simulated games, so that a medal is about as rare in either length.
const TOUR_STOPS: Record<GameLength, number> = { full: 5, quick: 3 };
const QUICK_ROUNDS: Record<GameLength, number> = { full: 8, quick: 6 };
const LATE_ROUND: Record<GameLength, number> = { full: 20, quick: 11 };
const HEELS = 3;

/** Boxing him in takes two or more, so nobody did it alone. */
const together = ({ cornered }: ChaseStory) => cornered !== null && cornered.length > 1;
const escaped = ({ captor }: ChaseStory) => captor === null;
const gaps = ({ legs }: ChaseStory) => legs.flatMap(({ gap }) => (gap === null ? [] : [gap]));

const FUGITIVE: readonly GameMedal[] = [
  {
    id: 'gone-by-morning',
    icon: '🌅',
    name: 'Gone by Morning',
    how: 'Get away as the fugitive',
    side: 'fugitive',
    earned: escaped,
  },
  {
    id: 'close-shave',
    icon: '🪒',
    name: 'Close Shave',
    how: 'Get away after a detective was one stop behind',
    side: 'fugitive',
    earned: (story) => escaped(story) && gaps(story).includes(1),
  },
  {
    id: 'ghost',
    icon: '👻',
    name: 'The Ghost',
    how: 'Get away without a detective ever being one stop behind',
    side: 'fugitive',
    earned: (story) => escaped(story) && gaps(story).every((gap) => gap > 1),
  },
  {
    id: 'double-trouble',
    icon: '⏱️',
    name: 'Double Trouble',
    how: 'Use both double moves in one game, or use a quick game’s only one and get away',
    side: 'fugitive',
    earned: (story) => {
      const doubles = story.legs.filter(({ double }) => double).length;
      return doubles >= 2 || (story.rules.length === 'quick' && doubles === 1 && escaped(story));
    },
  },
  {
    id: 'river-rat',
    icon: '⛴️',
    name: 'River Rat',
    how: 'Slip away on the ferry',
    side: 'fugitive',
    earned: ({ legs }) => legs.some(({ transport }) => transport === 'river'),
  },
  {
    id: 'grand-tour',
    icon: '🎡',
    name: 'The Grand Tour',
    how: `Visit ${TOUR_STOPS.full} famous places in one game, or ${TOUR_STOPS.quick} in a quick one`,
    side: 'fugitive',
    earned: ({ legs, rules }) =>
      new Set(legs.map(({ to }) => to).filter((to) => LANDMARK_NAMES[to])).size >= TOUR_STOPS[rules.length],
  },
];

const DETECTIVE: readonly GameMedal[] = [
  {
    id: 'gotcha',
    icon: '🚨',
    name: 'Gotcha!',
    how: 'Make the arrest yourself',
    side: 'detective',
    earned: (story, role) => story.captor === role && !together(story),
  },
  {
    id: 'team-effort',
    icon: '🤝',
    name: 'Team Effort',
    how: 'Be on the squad when a teammate makes the arrest, or when you corner the fugitive together',
    side: 'detective',
    earned: (story, role) => story.captor !== null && (story.captor !== role || together(story)),
  },
  {
    id: 'quick-work',
    icon: '⚡',
    name: 'Quick Work',
    how: `Catch the fugitive within ${QUICK_ROUNDS.full} rounds, or ${QUICK_ROUNDS.quick} in a quick game`,
    side: 'detective',
    earned: ({ captor, legs, rules }) => captor !== null && legs.length <= QUICK_ROUNDS[rules.length],
  },
  {
    id: 'eleventh-hour',
    icon: '⏰',
    name: 'The Eleventh Hour',
    how: `Catch the fugitive in round ${LATE_ROUND.full} or later, or ${LATE_ROUND.quick} in a quick game`,
    side: 'detective',
    earned: ({ captor, legs, rules }) => captor !== null && legs.length >= LATE_ROUND[rules.length],
  },
  {
    id: 'hot-on-the-trail',
    icon: '🔥',
    name: 'Hot on the Trail',
    how: `Be one stop behind ${HEELS} times in one game`,
    side: 'detective',
    earned: ({ legs }, role) =>
      legs.filter(({ to, after }) => {
        const position = after.get(role);
        return position !== undefined && closestDetective(to, new Map([[role, position]]))?.gap === 1;
      }).length >= HEELS,
  },
  {
    id: 'picture-postcard',
    icon: '📸',
    name: 'Picture Postcard',
    how: 'Catch the fugitive at a famous place',
    side: 'detective',
    earned: ({ captor, finalNode }) => captor !== null && LANDMARK_NAMES[finalNode] !== undefined,
  },
];

const DAILY: readonly DailyMedal[] = [
  {
    id: 'sharp-eye',
    icon: '🎯',
    name: 'Sharp Eye',
    how: 'Solve today’s case with your first raid',
    side: 'daily',
    earned: ({ spread }) => (spread[0] ?? 0) > 0,
  },
  {
    id: 'on-the-case',
    icon: '📅',
    name: 'On the Case',
    how: 'Solve the daily case three days running',
    side: 'daily',
    earned: ({ bestStreak }) => bestStreak >= 3,
  },
];

export const MEDALS: readonly Medal[] = [...FUGITIVE, ...DETECTIVE, ...DAILY];

export function medalsForGame(story: ChaseStory, role: RoleType): Medal[] {
  return (role === 'culprit' ? FUGITIVE : DETECTIVE).filter(({ earned }) => earned(story, role));
}

export function medalsForDaily(tally: DailyTally): Medal[] {
  return DAILY.filter(({ earned }) => earned(tally));
}
