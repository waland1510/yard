import type { CareerSide } from '../../core/career';
import type { ThemeName } from '../../core/theme-registry';

export interface Rank {
  title: string;
  /** A dry remark for the card or poster. */
  remark: string;
}

const ranks: Record<CareerSide, readonly Rank[]> = {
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

/** One for each rank above. The career belongs to Scotland Yard, so the Yard's own title stays beside it. */
const themedTitles: Record<Exclude<ThemeName, 'classic'>, Record<CareerSide, readonly string[]>> = {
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
  'hunger-games': {
    detective: [
      'Reaped Tribute',
      'Trainee',
      'Ally',
      'Sharpshooter',
      'Victor',
      'Mentor',
      'Squad Leader',
      'Rebel Commander',
      'The Mockingjay',
    ],
    fugitive: [
      'Capitol Gatecrasher',
      'Ration Thief',
      'Sponsor Swindler',
      'Peacekeeper Deserter',
      'Rogue Stylist',
      'Head Gamemaker',
      'Master of Ceremonies',
      'Enemy of the Districts',
      'The Ghost of the Capitol',
    ],
  },
  toronto: {
    detective: [
      'Token Collector',
      'Junior Inspector',
      'Delay Investigator',
      'Platform Detective',
      'Transfer Specialist',
      'Night Bus Veteran',
      'Head of Raccoons',
      'Keeper of the Timetable',
      'Mayor of the 501',
    ],
    fugitive: [
      'Lid Lifter',
      'Fare Evader',
      'Green Bin Burglar',
      'Attic Tenant',
      'Shed Baron',
      'Compost Kingpin',
      'Patio Menace',
      'Public Nuisance No.\u00a01',
      'The Ghost of Queen Street',
    ],
  },
};

const issuers: Record<ThemeName, string> = {
  classic: 'Scotland Yard',
  'harry-potter': 'Ministry of Magic',
  barbie: 'Dreamhouse HQ',
  'hunger-games': 'District 13 Command',
  toronto: 'Raccoon Control',
};

function reward(amount: number, theme: ThemeName): string {
  const figure = amount.toLocaleString('en-GB');
  if (theme === 'harry-potter') return `${figure} Galleons`;
  return `${theme === 'toronto' ? '$' : '£'}${figure}`;
}

export const career = {
  honors: {
    overview: 'Ranks & records',
    awards: 'Achievements',
    allWorlds: 'All worlds',
    shared: 'Both ranks progress across all five worlds. Records below follow your selection.',
    legacy: 'Older games without a world appear in All worlds only.',
    path: 'Ranks & rewards',
    streak: 'Current win streak',
    highScore: 'Most points in a game',
    pinHelp: 'Earn a pin and wear it on your portrait on this device.',
    wear: 'Wear pin',
    remove: 'Remove pin',
    unlocked: 'Pin unlocked',
    record: 'Personal best',
    first: 'Win a game in this world.',
    versatile: 'Double agent',
    versatileGoal: 'Win on both sides.',
    chain: 'Hat trick',
    chainGoal: 'Win three games in a row.',
    hard: 'Against the odds',
    hardGoal: 'Win on Hard.',
    inspector: 'Inspector’s shield',
    inspectorGoal: 'Earn 350 detective points.',
    all: 'World traveller',
    allGoal: 'Win in all five worlds.',
  },
  ranks,
  themedTitles,
  issuers,
  reward,
  atTheYard: (title: string) => `At the Yard: ${title}`,
};
