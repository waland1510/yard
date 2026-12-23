import type { GameRules } from '@yard/shared-utils';
import { type LandmarkScene, movesUntilReveal } from './map-data';

export type Voice =
  'bass' | 'swish' | 'tap' | 'vibes' | 'horn' | 'pad' | 'strings' | 'pulse' | 'kick' | 'snare' | 'clock' | 'inhale';

export interface Note {
  voice: Voice;
  /** Where it falls in the bar, and how long it rings, both in beats. */
  beat: number;
  beats: number;
  /** MIDI key; 0 for the drums. */
  key: number;
  /** 0 to 1, within what its voice can do. */
  level: number;
}

/** Everything the music may know. All of it is on the public scoreboard. */
export interface MusicCue {
  round: number;
  /** Mr. X must surface on his next move, so the band holds its breath. */
  holding: boolean;
  rules: GameRules;
}

/** How far into which game. */
export type Hour = Pick<MusicCue, 'round' | 'rules'>;

export type Chapter = 'night' | 'footsteps' | 'shadows' | 'closing' | 'last-rounds';

interface Chord {
  root: number;
  keys: readonly number[];
}

/** Places with a tune of their own, in another key. Two bands at once is a racket. */
export const MUSICAL_LANDMARKS: ReadonlySet<LandmarkScene> = new Set<LandmarkScene>([
  'bond-street',
  'buckingham-palace',
  'camden-market',
  'chinatown',
  'covent-garden',
  'marylebone',
  'natural-history-museum',
  'somerset-house',
  'battersea',
  'notting-hill',
]);

export const BEATS_PER_BAR = 4;
export const PHRASE_BARS = 4;
const SWING = 2 / 3;
const BASS_FLOOR = 32;
const BASS_CEILING = 50;
const LAST_ROUNDS_KEY_LIFT = 2;

const LAST_ROUNDS_FROM = 5 / 6;
// The others each open just after a sighting, so when he surfaces the story turns a page.
const CHAPTERS: readonly Chapter[] = ['night', 'footsteps', 'shadows', 'closing'];

const D_MINOR_9: Chord = { root: 38, keys: [53, 57, 60, 64] };
const D_MINOR_MAJOR_7: Chord = { root: 38, keys: [53, 57, 61, 64] };
const D_SUSPENDED: Chord = { root: 38, keys: [55, 57, 62, 64] };
const G_MINOR_9: Chord = { root: 43, keys: [53, 57, 58, 62] };
const E_HALF_DIMINISHED: Chord = { root: 40, keys: [55, 58, 62, 64] };
const A_SEVEN_FLAT_9: Chord = { root: 33, keys: [55, 58, 61, 64] };
const B_FLAT_MAJOR_7: Chord = { root: 34, keys: [53, 57, 58, 62] };
const B_FLAT_SEVEN: Chord = { root: 34, keys: [53, 56, 58, 62] };
const E_FLAT_MAJOR_7: Chord = { root: 39, keys: [55, 58, 62, 63] };
const A_FLAT_SEVEN: Chord = { root: 44, keys: [54, 56, 60, 63] };

const PROGRESSIONS: Record<Chapter, readonly Chord[]> = {
  night: [D_MINOR_9, G_MINOR_9, E_HALF_DIMINISHED, A_SEVEN_FLAT_9],
  footsteps: [D_MINOR_9, B_FLAT_MAJOR_7, G_MINOR_9, A_SEVEN_FLAT_9],
  shadows: [D_MINOR_MAJOR_7, B_FLAT_SEVEN, E_HALF_DIMINISHED, A_SEVEN_FLAT_9],
  closing: [D_MINOR_MAJOR_7, E_FLAT_MAJOR_7, D_MINOR_MAJOR_7, A_FLAT_SEVEN],
  'last-rounds': [D_MINOR_MAJOR_7, B_FLAT_SEVEN, E_FLAT_MAJOR_7, A_SEVEN_FLAT_9],
};

/** Beat, key and length, bar by bar. The title screen's tune, remembered on a muted trumpet. */
const HORN_LINES: Partial<Record<Chapter, readonly (readonly (readonly [number, number, number])[])[]>> = {
  footsteps: [
    [[2 + SWING, 69, 1.2]],
    [
      [0, 74, 2.2],
      [2 + SWING, 72, 0.5],
      [3, 69, 1.2],
    ],
    [
      [SWING, 70, 1],
      [2, 67, 2.6],
    ],
    [
      [1 + SWING, 64, 0.6],
      [2 + SWING, 61, 2],
    ],
  ],
  'last-rounds': [
    [
      [0, 69, 1.4],
      [2, 74, 1.6],
    ],
    [
      [0, 77, 1.8],
      [2.5, 74, 1.2],
    ],
    [
      [0, 75, 1.4],
      [2, 70, 1.6],
    ],
    [
      [0, 73, 1.4],
      [2, 76, 1.8],
    ],
  ],
};

export function cueAfter(culpritMoves: number, rules: GameRules): MusicCue {
  return { round: culpritMoves, holding: movesUntilReveal(culpritMoves, rules) === 1, rules };
}

export function chapterAt({ round, rules }: Hour): Chapter {
  if (round >= rules.rounds * LAST_ROUNDS_FROM) return 'last-rounds';
  const sightings = rules.reveals.filter((reveal) => round >= reveal).length;
  return CHAPTERS[Math.min(sightings, CHAPTERS.length - 1)];
}

/** 0 as the hunt begins, 1 in the last round. */
export function tensionAt({ round, rules }: Hour): number {
  return Math.min(1, Math.max(0, round / rules.rounds));
}

export function beatSeconds(hour: Hour): number {
  const lift = chapterAt(hour) === 'last-rounds' ? 10 : 0;
  return 60 / (72 + 20 * tensionAt(hour) + lift);
}

export function chordAt(cue: MusicCue, bar: number): Chord {
  const chapter = chapterAt(cue);
  const chord = cue.holding ? D_SUSPENDED : PROGRESSIONS[chapter][bar % PHRASE_BARS];
  if (chapter !== 'last-rounds') return chord;
  return { root: chord.root + LAST_ROUNDS_KEY_LIFT, keys: chord.keys.map((key) => key + LAST_ROUNDS_KEY_LIFT) };
}

const drum = (voice: Voice, beat: number, level: number): Note => ({ voice, beat, beats: 0.25, key: 0, level });

const inBassRange = (key: number) => (key > BASS_CEILING ? key - 12 : key < BASS_FLOOR ? key + 12 : key);

function walkingBass({ root }: Chord, next: Chord, random: () => number): Note[] {
  const middle = random() < 0.5 ? [3, 7] : [7, 12];
  const approach = next.root + (random() < 0.5 ? 1 : -1);
  return [root, root + middle[0], root + middle[1], approach].map((key, beat) => ({
    voice: 'bass',
    beat,
    beats: 1,
    key: inBassRange(key),
    level: beat % 2 ? 0.8 : 0.9,
  }));
}

function strollingBass({ root }: Chord, next: Chord, random: () => number): Note[] {
  const notes: Note[] = [
    { voice: 'bass', beat: 0, beats: 1.9, key: root, level: 0.85 },
    { voice: 'bass', beat: 2, beats: 1.6, key: inBassRange(root + 7), level: 0.7 },
  ];
  if (random() < 0.35) {
    notes.push({ voice: 'bass', beat: 3 + SWING, beats: 0.4, key: inBassRange(next.root - 1), level: 0.5 });
  }
  return notes;
}

function drivingBass({ root }: Chord, next: Chord, beats: readonly number[], level: number): Note[] {
  return beats.map((beat, i) => ({
    voice: 'bass',
    beat,
    beats: 0.6,
    key: inBassRange(i === beats.length - 1 ? next.root - 1 : beat === 2.5 ? root + 12 : root),
    level: beat % 1 ? level * 0.78 : level,
  }));
}

function brushes(level: number): Note[] {
  return [0, 1, 2, 3].flatMap((beat) => [
    drum('swish', beat, level),
    ...(beat % 2 ? [drum('tap', beat, level), drum('tap', beat + SWING, level * 0.5)] : []),
  ]);
}

function lonelyVibes({ keys }: Chord, random: () => number): Note[] {
  const start = Math.floor(random() * 2);
  const count = random() < 0.5 ? 2 : 3;
  return Array.from({ length: count }, (_, i) => ({
    voice: 'vibes' as const,
    beat: start + i + (i === count - 1 ? 0 : SWING),
    beats: i === count - 1 ? 3 : 1.5,
    key: keys[keys.length - 1 - i] + 12,
    level: 0.8 - i * 0.12,
  }));
}

const climbing = ({ root, keys }: Chord) => {
  const low = root + 12;
  return [low, low, keys[1], low, root + 24, low, keys[2], low];
};

function electricPulse(climb: readonly number[], perBeat: number, level: number): Note[] {
  return Array.from({ length: BEATS_PER_BAR * perBeat }, (_, i) => ({
    voice: 'pulse',
    beat: i / perBeat,
    beats: 0.8 / perBeat,
    key: climb[i % climb.length],
    level: level * (i % perBeat ? 0.65 : 1),
  }));
}

const sustained = (voice: 'pad' | 'strings', keys: readonly number[], beats: number, level: number): Note[] =>
  keys.map((key) => ({ voice, beat: 0, beats, key, level }));

function heldBreath(cue: MusicCue, bar: number): Note[] {
  const { root, keys } = chordAt(cue, bar);
  const chapter = chapterAt(cue);
  const notes = [0, 1, 2, 3].map((beat) => drum('clock', beat, beat % 2 ? 0.6 : 0.9));
  if (bar === 0) notes.push({ voice: 'inhale', beat: 0, beats: 2, key: 0, level: 1 });
  if (bar % 2 === 0) {
    notes.push(...sustained('pad', keys, 8, 0.7));
    notes.push({ voice: 'bass', beat: 0, beats: 3, key: root, level: 0.7 });
  }
  if (chapter === 'closing' || chapter === 'last-rounds') {
    notes.push(drum('kick', 0, 0.55), drum('kick', 0.4, 0.35));
  }
  if (chapter === 'last-rounds') {
    notes.push(drum('kick', 2, 0.55), drum('kick', 2.4, 0.35), ...electricPulse([root + 12], 2, 0.5));
    if (bar % 2 === 0) notes.push(...sustained('strings', [root + 36, root + 37], 8, 0.6));
  }
  return notes;
}

/** One bar for the band. `bar` counts from the moment this cue's section began. */
export function composeBar(cue: MusicCue, bar: number, random: () => number): Note[] {
  if (cue.holding) return heldBreath(cue, bar);

  const chapter = chapterAt(cue);
  const tension = tensionAt(cue);
  const inPhrase = bar % PHRASE_BARS;
  const phrase = Math.floor(bar / PHRASE_BARS);
  const chord = chordAt(cue, bar);
  const next = chordAt(cue, bar + 1);
  const hornPlays = phrase % 2 === (chapter === 'last-rounds' ? 1 : 0);
  const lift = chapter === 'last-rounds' ? LAST_ROUNDS_KEY_LIFT : 0;
  const horn: Note[] = hornPlays
    ? (HORN_LINES[chapter]?.[inPhrase] ?? []).map(([beat, key, beats]) => ({
        voice: 'horn',
        beat,
        beats,
        key: key + lift,
        level: 0.8,
      }))
    : [];

  switch (chapter) {
    case 'night':
      return [
        ...strollingBass(chord, next, random),
        ...brushes(0.55),
        ...(inPhrase % 2 === 0 || random() < 0.25 ? lonelyVibes(chord, random) : []),
      ];
    case 'footsteps':
      return [
        ...walkingBass(chord, next, random),
        ...brushes(0.75),
        ...horn,
        ...(hornPlays
          ? chord.keys
              .slice(1, 3)
              .map((key): Note => ({ voice: 'vibes', beat: 1 + SWING, beats: 1.2, key, level: 0.4 }))
          : lonelyVibes(chord, random)),
      ];
    case 'shadows':
      return [
        ...walkingBass(chord, next, random),
        ...brushes(0.8),
        ...electricPulse(climbing(chord), 2, 0.35 + tension * 0.4),
        ...sustained('pad', chord.keys.slice(0, 3), 4, 0.55),
        ...(inPhrase === 1 || inPhrase === 3 ? lonelyVibes(chord, random) : []),
      ];
    case 'closing':
      return [
        ...drivingBass(chord, next, [0, 0.5, 1.5, 2, 2.5, 3.5], 1),
        ...electricPulse(climbing(chord), 4, 0.9 + tension * 0.5),
        ...sustained('pad', chord.keys, 4, 0.7),
        ...sustained('strings', [chord.keys[2] + 12, chord.keys[3] + 12], 4, inPhrase < 2 ? 0.55 : 0.8),
        ...brushes(0.8),
        drum('kick', 0, 0.75),
        drum('kick', 2, 0.65),
      ];
    case 'last-rounds':
      return [
        ...drivingBass(chord, next, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], 0.8),
        ...electricPulse(climbing(chord), 4, 0.9 + tension * 0.5),
        ...sustained('pad', chord.keys, 4, 0.85),
        ...sustained('strings', [chord.keys[2] + 12, chord.keys[3] + 12], 4, 0.8),
        ...horn,
        ...[0, 1, 2, 3].map((beat) => drum('kick', beat, beat % 2 ? 0.65 : 0.85)),
        ...[1, 3].map((beat) => drum('snare', beat, 0.8)),
      ];
  }
}

const ANSWERS: readonly (readonly [number, number])[] = [
  [1, 3],
  [2, 3],
  [0, 2],
];

/** Two soft notes on the vibraphone, in whatever chord the band is on: your turn. */
export function answerTurn(chord: Chord, count: number): Note[] {
  const [first, second] = ANSWERS[count % ANSWERS.length];
  return [
    { voice: 'vibes', beat: 0, beats: 1, key: chord.keys[first] + 12, level: 0.9 },
    { voice: 'vibes', beat: 0.5, beats: 2.4, key: chord.keys[second] + 12, level: 1 },
    { voice: 'bass', beat: 0.5, beats: 1.4, key: chord.root, level: 0.5 },
  ];
}
