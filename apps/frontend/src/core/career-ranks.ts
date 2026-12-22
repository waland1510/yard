import type { CareerSide } from './career';
import type { ThemeName } from './theme-registry';

export interface Rank {
  title: string;
  /** A dry remark for the card or poster. */
  remark: string;
}

const RANKS: Record<CareerSide, readonly Rank[]> = {
  detective: [
    { title: 'Constable', remark: 'Issued with one whistle and one map.' },
    { title: 'Detective Constable', remark: 'Trusted with a notebook. And a pencil.' },
    { title: 'Detective Sergeant', remark: 'Makes the tea. Makes the arrests.' },
    { title: 'Detective Inspector', remark: 'Has a long coat and a hunch.' },
    { title: 'Detective Chief Inspector', remark: 'Works alone, with four others.' },
    { title: 'Detective Superintendent', remark: 'Bigger desk. Same cold tea.' },
    { title: 'Commander', remark: 'Says “Seal the bridges” and they do.' },
    { title: 'Deputy Commissioner', remark: 'Knows where every taxi was last night.' },
    { title: 'Commissioner', remark: 'London sleeps because you don’t.' },
  ],
  fugitive: [
    { title: 'Pickpocket', remark: 'Last seen checking your watch.' },
    { title: 'Fare Dodger', remark: 'Owes the Underground one penny.' },
    { title: 'Cat Burglar', remark: 'The cat has been returned.' },
    { title: 'Safe-Cracker', remark: 'Listens carefully. Leaves early.' },
    { title: 'Getaway Artist', remark: 'Never waits for the change.' },
    { title: 'Master of Disguise', remark: 'May have printed this poster.' },
    { title: 'Crown Jeweller', remark: 'Took them away for a polish.' },
    { title: 'Public Enemy No.\u00a01', remark: 'Do not approach. You won’t get near.' },
    { title: 'The Ghost of London', remark: 'No photograph has ever come out.' },
  ],
};

const THEMED_TITLES: Partial<Record<ThemeName, Record<CareerSide, readonly string[]>>> = {
  'harry-potter': {
    detective: [
      'Prefect',
      'Auror Recruit',
      'Auror',
      'Senior Auror',
      'Dark Wizard Catcher',
      'Head Auror',
      'Head of Magical Law',
      'Senior Undersecretary',
      'Minister for Magic',
    ],
    fugitive: [
      'Wand Pincher',
      'Broom Thief',
      'Potion Smuggler',
      'Knockturn Regular',
      'Gringotts Burglar',
      'Secret Animagus',
      'Azkaban Escapee',
      'Undesirable No.\u00a01',
      'The Ghost of Knockturn Alley',
    ],
  },
  barbie: {
    detective: [
      'Beach Patrol',
      'Junior Sleuth',
      'Super Sleuth',
      'Style Inspector',
      'Captain of Clues',
      'Chief of Sparkle',
      'Glamour Commander',
      'Dreamhouse Director',
      'Head of Everything',
    ],
    fugitive: [
      'Party Crasher',
      'Sunglasses Swiper',
      'Glitter Bandit',
      'Wardrobe Raider',
      'Runway Runaway',
      'Queen of Disguise',
      'Tiara Collector',
      'Most Fabulous',
      'The Pink Phantom',
    ],
  },
};

const REWARDS: readonly number[] = [5, 50, 250, 1000, 5000, 10_000, 50_000, 100_000, 1_000_000];

/** The career belongs to Scotland Yard, so a themed title keeps the Yard's own beside it. */
export function rankFor(side: CareerSide, rank: number, theme: ThemeName = 'classic'): Rank {
  const yard = RANKS[side][rank];
  const title = THEMED_TITLES[theme]?.[side][rank];
  return title ? { title, remark: `At the Yard: ${yard.title}` } : yard;
}

export function rewardFor(rank: number): number {
  return REWARDS[rank];
}

export function formatReward(amount: number, theme: ThemeName = 'classic'): string {
  const figure = amount.toLocaleString('en-GB');
  return theme === 'harry-potter' ? `${figure} Galleons` : `£${figure}`;
}

const ISSUERS: Record<ThemeName, string> = {
  classic: 'Scotland Yard',
  'harry-potter': 'Ministry of Magic',
  barbie: 'Dreamhouse HQ',
};

export function issuerFor(theme: ThemeName = 'classic'): string {
  return ISSUERS[theme];
}
