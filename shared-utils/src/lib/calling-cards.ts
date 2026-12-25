import type { RoleType } from './shared-utils';

export const CARDS_PER_GAME = 3;
export const TAUNT_MAX_LENGTH = 80;

/** A taunt Mr. X left behind, once a detective has reached the stop where it was waiting. */
export interface FoundCard {
  text: string;
  node: number;
  /** How many moves he had made when he stood there; 0 is where he started. */
  round: number;
  finder: RoleType;
}

const CLASSIC_TAUNTS = [
  'Lovely café. You just missed me.',
  'Do try the scones.',
  'Getting warmer. Or are you?',
  'I waited. I got bored.',
  'You really ought to walk faster.',
];

const TAUNTS: Record<string, readonly string[]> = {
  classic: CLASSIC_TAUNTS,
  'harry-potter': [
    'Too slow, little Aurors.',
    'I was here. Poof!',
    'Did your owl get lost?',
    'Catch me? With that wand?',
    'Lovely spot for a duel. You missed it.',
  ],
  barbie: [
    'You just missed the party!',
    'Too fabulous to be caught.',
    'Love your shoes. Shame they’re slow.',
    'Gone shopping. Don’t wait up!',
    'Kisses from the fast lane.',
  ],
  'hunger-games': [
    'The odds were never in your favour.',
    'I left you a rose. Do smell it.',
    'Tick, tock. Wrong wedge of the clock.',
    'So close. Shall I fire the cannon?',
    'A president is never late. You are.',
  ],
  toronto: [
    'Missed me. The next one is in 40 minutes.',
    'I ate the evidence. And the bin.',
    'Your delay is important to us.',
    'You took the streetcar, didn’t you.',
    'Sorry! Not really. But sorry.',
  ],
};

export function tauntsFor(themeId: string | undefined): readonly string[] {
  return TAUNTS[themeId ?? 'classic'] ?? CLASSIC_TAUNTS;
}

/** One tidy line, or null when there is nothing worth writing on a card. */
export function cleanTaunt(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const line = value.replace(/\s+/g, ' ').trim();
  return [...line].slice(0, TAUNT_MAX_LENGTH).join('').trim() || null;
}
