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

export const keepsake = { constellation, stickers };
