import type { RoleType } from '@yard/shared-utils';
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

const TOUR_STOPS = 5;
const QUICK_ROUNDS = 8;
const LATE_ROUND = 20;
const HEELS = 3;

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
    how: 'Use both double moves in one game',
    side: 'fugitive',
    earned: ({ legs }) => legs.filter(({ double }) => double).length >= 2,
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
    how: `Visit ${TOUR_STOPS} famous places in one game`,
    side: 'fugitive',
    earned: ({ legs }) => new Set(legs.map(({ to }) => to).filter((to) => LANDMARK_NAMES[to])).size >= TOUR_STOPS,
  },
];

const DETECTIVE: readonly GameMedal[] = [
  {
    id: 'gotcha',
    icon: '🚨',
    name: 'Gotcha!',
    how: 'Make the arrest yourself',
    side: 'detective',
    earned: ({ captor }, role) => captor === role,
  },
  {
    id: 'team-effort',
    icon: '🤝',
    name: 'Team Effort',
    how: 'Be on the squad when a teammate makes the arrest',
    side: 'detective',
    earned: ({ captor }, role) => captor !== null && captor !== role,
  },
  {
    id: 'quick-work',
    icon: '⚡',
    name: 'Quick Work',
    how: `Catch the fugitive within ${QUICK_ROUNDS} rounds`,
    side: 'detective',
    earned: ({ captor, legs }) => captor !== null && legs.length <= QUICK_ROUNDS,
  },
  {
    id: 'eleventh-hour',
    icon: '⏰',
    name: 'The Eleventh Hour',
    how: `Catch the fugitive in round ${LATE_ROUND} or later`,
    side: 'detective',
    earned: ({ captor, legs }) => captor !== null && legs.length >= LATE_ROUND,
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
