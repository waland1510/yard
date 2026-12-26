import type { Season, SeasonalWorld } from '../../core/seasons';

interface MissionWords {
  name: string;
  task: string;
  praise: string;
}

/** In London it is Mudge who has heard about it, in Toronto it is Gord. */
const missions: Record<Season, Record<SeasonalWorld, MissionWords>> = {
  winter: {
    classic: {
      name: 'Switching On',
      task: 'See the lights at Trafalgar Square and Oxford Circus in one game, and win.',
      praise: 'Four thousand bulbs. I parked under the one that doesn’t work.',
    },
    toronto: {
      name: 'Skates Not Included',
      task: 'Stop at Nathan Phillips Square and St. Lawrence Market in one game, and win.',
      praise: 'A skate and a hot sandwich. That’s the whole winter. The rest is shovelling.',
    },
  },
  spring: {
    classic: {
      name: 'Pollen Count',
      task: 'Stop at Regent’s Park and Notting Hill in one game, and win.',
      praise: 'Blossom from one end of town to the other. I sneezed at every stop.',
    },
    toronto: {
      name: 'Peak Bloom',
      task: 'Stop at High Park during the game, and win.',
      praise: 'You saw the blossom? I miss it by a day. Every year. Since 1974.',
    },
  },
  summer: {
    classic: {
      name: 'Strawberries and Cream',
      task: 'Stop at Covent Garden and Hyde Park in one game, and win.',
      praise: 'Strawberries in the Garden, a deckchair in the Park. I had a cheese roll in the car.',
    },
    toronto: {
      name: 'Construction Season',
      task: 'Win without taking the subway. It’s closed anyway.',
      praise: 'Not one subway ride. And you got there faster. Don’t tell them.',
    },
  },
  autumn: {
    classic: {
      name: 'The Ghost Walk',
      task: 'Stop at Tower Hill and St. Paul’s in one game, and win.',
      praise: 'Two haunted stops before midnight. The guide lost three tourists. He says that’s normal.',
    },
    toronto: {
      name: 'Fattening Up',
      task: 'Stop at Kensington Market and St. Lawrence Market in one game, and win.',
      praise: 'Both markets before the snow. That’s not shopping. That’s hibernating.',
    },
  },
};

const names: Record<Season, string> = {
  winter: 'Winter',
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
};

const seals: Record<Season, string> = {
  winter: 'The Snowflake',
  spring: 'The Blossom',
  summer: 'The Sun',
  autumn: 'The Maple Leaf',
};

const headings: Record<Season, string> = {
  winter: 'Winter is here',
  spring: 'Spring is here',
  summer: 'Summer is here',
  autumn: 'Autumn is here',
};

const intros: Record<Season, string> = {
  winter: 'Snow is falling on London and Toronto.',
  spring: 'London and Toronto are in blossom.',
  summer: 'It’s warm in London and Toronto. The ice cream isn’t waiting.',
  autumn: 'The leaves are coming down in London and Toronto.',
};

/** The card on the title screen while a season lasts. */
const card = {
  gives: (outfit: string) => `Disguise: ${outfit}`,
  both: 'Do both, and the season’s seal is yours too.',
  done: 'Done',
  play: 'Play',
  playLabel: (mission: string) => `Play: ${mission}`,
};

/** When the game is over. */
const news = {
  label: 'The season’s mission',
  earned: (seal: string) => `You’ve earned ${seal}. It’s in your file.`,
  half: 'One more in the other city, and the season’s seal is yours.',
};

/** In the player's file. */
const shelf = {
  title: (count: number) => `Season seals: ${count}`,
  waiting: 'Finish both of this season’s missions to earn it.',
};

export const seasons = { missions, names, seals, headings, intros, card, news, shelf };
