import { wording } from '../i18n/wording';

export interface Scene {
  id: string;
  title: string;
  says: string;
  /** Shown one after the other while the scene lasts. */
  pictures: readonly string[];
}

const { scenes } = wording().tour;

const PICTURES: readonly { id: keyof typeof scenes; pictures: readonly string[] }[] = [
  {
    id: 'city',
    pictures: [
      'westminster',
      'chinatown',
      'natural-history-museum',
      'tower-bridge',
      'camden-market',
      'buckingham-palace',
    ],
  },
  {
    id: 'walk',
    pictures: ['walk', 'ride'],
  },
  {
    id: 'lamps',
    pictures: ['lamps'],
  },
  {
    id: 'reveal',
    pictures: ['reveal-1', 'reveal-2'],
  },
  {
    id: 'squad',
    pictures: ['pins'],
  },
  {
    id: 'hunted',
    pictures: ['hunted'],
  },
  {
    id: 'ahead',
    pictures: ['known', 'roads'],
  },
  {
    id: 'card',
    pictures: ['card'],
  },
  {
    id: 'friends',
    pictures: ['friends'],
  },
  {
    id: 'paper',
    pictures: ['film', 'paper'],
  },
  {
    id: 'daily',
    pictures: ['daily'],
  },
  {
    id: 'career',
    pictures: ['career'],
  },
];

export const SCENES: readonly Scene[] = PICTURES.map((scene) => ({ ...scene, ...scenes[scene.id] }));

export const picture = (name: string, shape: 'wide' | 'tall') => `/tour/${name}-${shape}.webp`;
export const TALL = '(max-aspect-ratio: 1 / 1)';
