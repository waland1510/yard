import type { GameLength, RoleType } from '@yard/shared-utils';
import { wording } from '../i18n/wording';
import { type ChaseStory, closestDetective } from './chase-story';
import { LANDMARK_NAMES } from './map-data';

const written = wording().medals;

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
    name: written['gone-by-morning'].name,
    how: written['gone-by-morning'].how,
    side: 'fugitive',
    earned: escaped,
  },
  {
    id: 'close-shave',
    icon: '🪒',
    name: written['close-shave'].name,
    how: written['close-shave'].how,
    side: 'fugitive',
    earned: (story) => escaped(story) && gaps(story).includes(1),
  },
  {
    id: 'ghost',
    icon: '👻',
    name: written.ghost.name,
    how: written.ghost.how,
    side: 'fugitive',
    earned: (story) => escaped(story) && gaps(story).every((gap) => gap > 1),
  },
  {
    id: 'double-trouble',
    icon: '⏱️',
    name: written['double-trouble'].name,
    how: written['double-trouble'].how,
    side: 'fugitive',
    earned: (story) => {
      const doubles = story.legs.filter(({ double }) => double).length;
      return doubles >= 2 || (story.rules.length === 'quick' && doubles === 1 && escaped(story));
    },
  },
  {
    id: 'river-rat',
    icon: '⛴️',
    name: written['river-rat'].name,
    how: written['river-rat'].how,
    side: 'fugitive',
    earned: ({ legs }) => legs.some(({ transport }) => transport === 'river'),
  },
  {
    id: 'grand-tour',
    icon: '🎡',
    name: written['grand-tour'].name,
    how: written['grand-tour'].how(TOUR_STOPS),
    side: 'fugitive',
    earned: ({ legs, rules }) =>
      new Set(legs.map(({ to }) => to).filter((to) => LANDMARK_NAMES[to])).size >= TOUR_STOPS[rules.length],
  },
];

const DETECTIVE: readonly GameMedal[] = [
  {
    id: 'gotcha',
    icon: '🚨',
    name: written.gotcha.name,
    how: written.gotcha.how,
    side: 'detective',
    earned: (story, role) => story.captor === role && !together(story),
  },
  {
    id: 'team-effort',
    icon: '🤝',
    name: written['team-effort'].name,
    how: written['team-effort'].how,
    side: 'detective',
    earned: (story, role) => story.captor !== null && (story.captor !== role || together(story)),
  },
  {
    id: 'quick-work',
    icon: '⚡',
    name: written['quick-work'].name,
    how: written['quick-work'].how(QUICK_ROUNDS),
    side: 'detective',
    earned: ({ captor, legs, rules }) => captor !== null && legs.length <= QUICK_ROUNDS[rules.length],
  },
  {
    id: 'eleventh-hour',
    icon: '⏰',
    name: written['eleventh-hour'].name,
    how: written['eleventh-hour'].how(LATE_ROUND),
    side: 'detective',
    earned: ({ captor, legs, rules }) => captor !== null && legs.length >= LATE_ROUND[rules.length],
  },
  {
    id: 'hot-on-the-trail',
    icon: '🔥',
    name: written['hot-on-the-trail'].name,
    how: written['hot-on-the-trail'].how(HEELS),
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
    name: written['picture-postcard'].name,
    how: written['picture-postcard'].how,
    side: 'detective',
    earned: ({ captor, finalNode }) => captor !== null && LANDMARK_NAMES[finalNode] !== undefined,
  },
];

const DAILY: readonly DailyMedal[] = [
  {
    id: 'sharp-eye',
    icon: '🎯',
    name: written['sharp-eye'].name,
    how: written['sharp-eye'].how,
    side: 'daily',
    earned: ({ spread }) => (spread[0] ?? 0) > 0,
  },
  {
    id: 'on-the-case',
    icon: '📅',
    name: written['on-the-case'].name,
    how: written['on-the-case'].how,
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
