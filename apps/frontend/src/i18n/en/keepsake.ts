import type { Person } from '../facts';
import { stops } from './numbers';

const TEMPERS = {
  caught: ['Netted', 'Drowsy', 'Tangled', 'Sorry', 'Bashful', 'Flustered', 'Startled'],
  free: ['Vanishing', 'Unhurried', 'Laughing', 'Slippery', 'Moonlit', 'Tiptoeing', 'Wandering'],
};
const FIGURES = [
  'Heron',
  'Teapot',
  'Weasel',
  'Umbrella',
  'Moth',
  'Magpie',
  'Kettle',
  'Hare',
  'Lamplighter',
  'Eel',
  'Badger',
];

/** One of 7 tempers and one of 11 figures. */
const constellation = (ending: keyof typeof TEMPERS, temper: number, figure: number) =>
  `The ${TEMPERS[ending][temper]} ${FIGURES[figure]}`;

/** Each has a title and a short note under it. */
const stickers = {
  missing: 'Not this time',
  times: (count: number) => (count === 1 ? 'Once' : `${count} times`),
  seen: (round: number) => `Seen in round ${round}`,
  closeCall: 'Closest call',
  gap: (hunter: Person, away: number) => `${hunter.name}, ${stops(away)}`,
  cornered: 'Cornered!',
  caught: 'Caught!',
  escaped: 'Got away!',
};

/**
 * Three judges mark the President's getaway out of twelve, and each writes one remark of up to 62 letters.
 * The same number of remarks for each judge in every language.
 */
const judges = {
  seneca: {
    name: 'Seneca',
    remarks: [
      'Bold use of the scenery. He moved a tree I liked.',
      'Imaginative. We’re raising the fences.',
      'I gave one point extra for the beard. His, not mine.',
      'I looked at the buffet for one second.',
    ],
  },
  effie: {
    name: 'Effie',
    remarks: [
      'Manners! But what a marvellous stride.',
      'He swept past me without a word. In white!',
      'Punctual, as ever. In the wrong direction, but punctual.',
      'That is mahogany he stepped on.',
    ],
  },
  claudius: {
    name: 'Claudius',
    remarks: [
      'Hm.',
      'It is within the rules. He wrote the rules.',
      'I was asked to round up. I have rounded up.',
      'Who let him have a train?',
    ],
  },
};

export const keepsake = { constellation, stickers, judges };
