import { LANDMARK_NAMES } from '../core/map-data';

export interface Scene {
  id: string;
  title: string;
  says: string;
  /** Shown one after the other while the scene lasts. */
  pictures: readonly string[];
}

export const SCENES: readonly Scene[] = [
  {
    id: 'city',
    title: 'London, after dark',
    says: `${Object.keys(LANDMARK_NAMES).length} places to chase through, from Big Ben at midnight to a blue whale in the museum.`,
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
    id: 'lamps',
    title: 'Close the net',
    says: 'Ask “Where is Mr. X?” and every stop he could be at lights up. Then watch the lamps go out.',
    pictures: ['lamps'],
  },
  {
    id: 'reveal',
    title: 'Caught on camera',
    says: 'Five times a game he has to surface. The street falls silent, the radio crackles, and there he is.',
    pictures: ['reveal-1', 'reveal-2'],
  },
  {
    id: 'squad',
    title: 'Back your hunch',
    says: 'Pin the stop where you think he’s hiding. Your squad sees it, and the AI detectives have theories too.',
    pictures: ['pins'],
  },
  {
    id: 'hunted',
    title: 'Or be the one they’re hunting',
    says: 'Play as Mr. X. Your heart pounds as they close in, and blue lights sweep the street.',
    pictures: ['hunted'],
  },
  {
    id: 'card',
    title: 'Leave them a note',
    says: 'Drop a calling card at a stop you’ve just left. With luck, a detective finds it.',
    pictures: ['card'],
  },
  {
    id: 'friends',
    title: 'Friends, AI or both',
    says: 'Bring one friend or five. The AI plays every empty seat, and gives it up when somebody arrives.',
    pictures: ['friends'],
  },
  {
    id: 'paper',
    title: 'Make the front page',
    says: 'Every chase plays back as a film, then hits the papers with your name in it.',
    pictures: ['film', 'paper'],
  },
  {
    id: 'daily',
    title: 'A new case every day',
    says: 'One trail and three raids, the same for everyone. Then compare notes with your friends.',
    pictures: ['daily'],
  },
  {
    id: 'career',
    title: 'Make a name for yourself',
    says: 'Rise from Constable to Commissioner, or from Pickpocket to The Ghost of London.',
    pictures: ['career'],
  },
];

export const picture = (name: string, shape: 'wide' | 'tall') => `/tour/${name}-${shape}.webp`;
export const TALL = '(max-aspect-ratio: 1 / 1)';
