import type { GameRules } from '@yard/shared-utils';
import type { Note, Voice } from './chase-band';
import {
  type Chapter,
  type Chord,
  chord,
  GROOVES,
  type Part,
  PHRASE_BARS,
  type Soloist,
  SWING,
  type Tune,
} from './chase-tunes';
import { type LandmarkScene, movesUntilReveal } from './map-data';

/** Everything the music may know. All of it is on the public scoreboard. */
export interface MusicCue {
  round: number;
  /** Mr. X must surface on his next move, so the band holds its breath. */
  holding: boolean;
  rules: GameRules;
}

/** How far into which game. */
export type Hour = Pick<MusicCue, 'round' | 'rules'>;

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
const BASS_FLOOR = 32;
const BASS_CEILING = 50;

const LAST_ROUNDS_FROM = 5 / 6;
// The others each open just after a sighting, so when he surfaces the story turns a page.
const CHAPTERS: readonly Chapter[] = ['night', 'footsteps', 'shadows', 'closing'];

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

const partAt = ({ form }: Tune, bar: number): Part | undefined => form[Math.floor(bar / PHRASE_BARS)];

export function chordAt({ holding }: MusicCue, bar: number, tune: Tune): Chord {
  if (holding) return chord('Dsus', tune.key);
  return (partAt(tune, bar) === 'bridge' ? tune.bridge : tune.verse)[bar % PHRASE_BARS];
}

interface Bar {
  harmony: Chord;
  next: Chord;
  random: () => number;
  tension: number;
}

/** Bass, drums and whatever else keeps the bar going under the tune. */
type Groove = (bar: Bar) => Note[];

const drum = (voice: Voice, beat: number, level: number): Note => ({ voice, beat, beats: 0.25, key: 0, level });

const inBassRange = (key: number) => (key > BASS_CEILING ? key - 12 : key < BASS_FLOOR ? key + 12 : key);

const plucked = (beat: number, beats: number, key: number, level: number): Note => ({
  voice: 'bass',
  beat,
  beats,
  key: inBassRange(key),
  level,
});

function walkingBass({ harmony: { root }, next, random }: Bar): Note[] {
  const middle = random() < 0.5 ? [3, 7] : [7, 12];
  const approach = next.root + (random() < 0.5 ? 1 : -1);
  return [root, root + middle[0], root + middle[1], approach].map((key, beat) =>
    plucked(beat, 1, key, beat % 2 ? 0.8 : 0.9)
  );
}

function strollingBass({ harmony: { root }, next, random }: Bar): Note[] {
  const notes = [plucked(0, 1.9, root, 0.85), plucked(2, 1.6, root + 7, 0.7)];
  if (random() < 0.35) notes.push(plucked(3 + SWING, 0.4, next.root - 1, 0.5));
  return notes;
}

const swayingBass = ({ harmony: { root }, next }: Bar): Note[] => [
  plucked(0, 1.3, root, 0.85),
  plucked(1.5, 0.5, root + 7, 0.6),
  plucked(2, 1.3, root + 7, 0.75),
  plucked(3.5, 0.5, next.root, 0.55),
];

const drivingBass = ({ harmony: { root }, next }: Bar, beats: readonly number[], level: number): Note[] =>
  beats.map((beat, i) =>
    plucked(
      beat,
      0.6,
      i === beats.length - 1 ? next.root - 1 : beat === 2.5 ? root + 12 : root,
      beat % 1 ? level * 0.78 : level
    )
  );

const swishes = (level: number) => [0, 1, 2, 3].map((beat) => drum('swish', beat, level));

const brushes = (level: number): Note[] => [
  ...swishes(level),
  ...[1, 3].flatMap((beat) => [drum('tap', beat, level), drum('tap', beat + SWING, level * 0.5)]),
];

const rims = (beats: readonly number[], level: number) => beats.map((beat) => drum('tap', beat, level));

const kicks = (beats: readonly number[], level: number) =>
  beats.map((beat) => drum('kick', beat, beat % 2 ? level * 0.8 : level));

const climbing = ({ root, keys }: Chord) => {
  const low = root + 12;
  return [low, low, keys[1], low, root + 24, low, keys[2], low];
};
const rocking = ({ root, keys }: Chord) => [root + 12, keys[0], root + 12, keys[2]];
const circling = ({ root, keys }: Chord) => [keys[0], keys[2], root + 24, keys[2], keys[1], keys[2]];

const electricPulse = (climb: readonly number[], perBeat: number, level: number): Note[] =>
  Array.from({ length: BEATS_PER_BAR * perBeat }, (_, i) => ({
    voice: 'pulse',
    beat: i / perBeat,
    beats: 0.8 / perBeat,
    key: climb[i % climb.length],
    level: level * (i % perBeat ? 0.65 : 1),
  }));

const sustained = (voice: 'pad' | 'strings', keys: readonly number[], beats: number, level: number): Note[] =>
  keys.map((key) => ({ voice, beat: 0, beats, key, level }));

const highStrings = ({ keys }: Chord, level: number) => sustained('strings', [keys[2] + 12, keys[3] + 12], 4, level);

const RHYTHMS: Record<Chapter, readonly Groove[]> = {
  night: [
    (bar) => [...strollingBass(bar), ...brushes(0.5)],
    (bar) => [plucked(0, 3.4, bar.harmony.root, 0.85), ...rims([1, 3], 0.4)],
    (bar) => [...swayingBass(bar), ...rims([0, 1.5, 3], 0.4)],
  ],
  footsteps: [
    (bar) => [...walkingBass(bar), ...brushes(0.7)],
    (bar) => [...strollingBass(bar), ...swishes(0.6), ...rims([1, 2 + SWING, 3], 0.55)],
    (bar) => [...swayingBass(bar), ...swishes(0.5), ...rims([0.5, 1.5, 2.5, 3], 0.5)],
  ],
  shadows: [
    (bar) => [
      ...walkingBass(bar),
      ...brushes(0.7),
      ...electricPulse(climbing(bar.harmony), 2, 0.35 + bar.tension * 0.4),
    ],
    (bar) => [
      ...drivingBass(bar, [0, 1.5, 3], 0.9),
      ...[0, 1, 2, 3].map((beat) => drum('clock', beat, beat % 2 ? 0.35 : 0.5)),
      ...electricPulse(rocking(bar.harmony), 2, 0.4 + bar.tension * 0.4),
      ...rims([1, 3], 0.6),
    ],
    (bar) => [
      ...walkingBass(bar),
      ...rims([1, 1 + SWING, 3, 3 + SWING], 0.6),
      ...electricPulse(circling(bar.harmony), 3, 0.3 + bar.tension * 0.4),
    ],
  ],
  closing: [
    (bar) => [
      ...drivingBass(bar, [0, 0.5, 1.5, 2, 2.5, 3.5], 1),
      ...electricPulse(climbing(bar.harmony), 4, 0.8 + bar.tension * 0.5),
      ...brushes(0.7),
      ...kicks([0, 2], 0.75),
    ],
    (bar) => [
      ...drivingBass(bar, [0, 0.75, 1.5, 2, 2.75, 3.5], 1),
      ...electricPulse(circling(bar.harmony), 3, 0.8 + bar.tension * 0.5),
      ...rims([0.5, 1, 1.5, 2.5, 3, 3.5], 0.6),
      ...kicks([0, 1.5, 2], 0.7),
    ],
    (bar) => [
      ...drivingBass(bar, [0, 1, 1.5, 2.5, 3, 3.5], 1),
      ...electricPulse(rocking(bar.harmony), 4, 0.75 + bar.tension * 0.5),
      ...swishes(0.6),
      ...kicks([0, 2, 2.5], 0.7),
      drum('snare', 3, 0.5),
    ],
  ],
  'last-rounds': [
    (bar) => [
      ...drivingBass(bar, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], 0.8),
      ...electricPulse(climbing(bar.harmony), 4, 0.9 + bar.tension * 0.5),
      ...kicks([0, 1, 2, 3], 0.85),
      ...[1, 3].map((beat) => drum('snare', beat, 0.8)),
      ...rims([0.5, 1.5, 2.5, 3.5], 0.5),
    ],
    (bar) => [
      ...drivingBass(bar, [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], 0.8),
      ...electricPulse(rocking(bar.harmony), 4, 0.85 + bar.tension * 0.5),
      ...kicks([0, 0.75, 2, 2.75], 0.85),
      ...[1, 3, 3.5].map((beat) => drum('snare', beat, 0.7)),
      ...swishes(0.7),
    ],
    (bar) => [
      ...drivingBass(bar, [0, 0.5, 1.5, 2, 2.5, 3, 3.5], 0.85),
      ...electricPulse(circling(bar.harmony), 4, 0.85 + bar.tension * 0.5),
      ...kicks([0, 1, 2, 3], 0.8),
      ...[1, 2.5, 3].map((beat) => drum('snare', beat, 0.65)),
      ...rims([0.5, 1.5, 2.5, 3.5], 0.5),
    ],
  ],
};

const ELECTRIC: ReadonlySet<Chapter> = new Set(['closing', 'last-rounds']);

/** Beat, length, and which of the chord's four keys. */
type Lick = readonly (readonly [beat: number, beats: number, rung: number])[];

const LICKS: readonly Lick[] = [
  [
    [SWING, 1.5, 3],
    [2, 3, 2],
  ],
  [
    [SWING, 1.5, 3],
    [1 + SWING, 1.5, 2],
    [3, 3, 1],
  ],
  [
    [1, 0.6, 1],
    [1 + SWING, 0.6, 2],
    [2, 2.6, 3],
  ],
  [
    [0, 1.2, 2],
    [1 + SWING, 0.5, 1],
    [2, 2, 2],
  ],
  [[2 + SWING, 2.4, 3]],
  [
    [0, 0.6, 0],
    [SWING, 0.6, 1],
    [1, 0.9, 2],
    [2 + SWING, 2, 1],
  ],
  [],
];

/** The chord taken apart, for the bridge and the breaks. */
const BROKEN: readonly Lick[] = [
  [
    [0, 2, 0],
    [1, 2, 1],
    [2, 2, 2],
    [3, 1.6, 3],
  ],
  [
    [0, 2.4, 3],
    [1.5, 2, 2],
    [3, 1.6, 1],
  ],
  [
    [0, 1.6, 0],
    [SWING, 1.6, 2],
    [2, 1.6, 1],
    [2 + SWING, 1.6, 3],
  ],
];

/** Two inner notes of the chord, off the beat. */
const COMPS: readonly (readonly number[])[] = [[1 + SWING], [SWING, 2 + SWING], [2, 3 + SWING]];

const lick = (voice: Soloist, notes: Lick, { keys }: Chord, octave: number, level: number): Note[] =>
  notes.map(([beat, beats, rung], i) => ({
    voice,
    beat,
    beats,
    key: keys[rung] + octave,
    level: level * (1 - i * 0.08),
  }));

const comping = ({ second, groove }: Tune, { keys }: Chord): Note[] =>
  COMPS[groove].flatMap((beat) =>
    keys.slice(1, 3).map((key): Note => ({ voice: second, beat, beats: 1, key, level: 0.35 }))
  );

const singing = (voice: Soloist, { melody }: Tune, inPhrase: number): Note[] =>
  melody[inPhrase].map(([beat, key, beats]) => ({ voice, beat, beats, key, level: 0.8 }));

/** How the band waits: with a clock, a heartbeat or a cold draught. */
const VIGILS: readonly ((bar: number) => Note[])[] = [
  () => [0, 1, 2, 3].map((beat) => drum('clock', beat, beat % 2 ? 0.6 : 0.9)),
  () => [drum('kick', 0, 0.6), drum('kick', 0.4, 0.4), drum('clock', 2, 0.5)],
  (bar) => (bar % 2 ? [drum('clock', 3, 0.5)] : [drum('swish', 0, 0.5), drum('clock', 1.5, 0.7)]),
];
const PATIENCE_BARS = 8;

function heldBreath(cue: MusicCue, bar: number, tune: Tune): Note[] {
  const { root, keys } = chordAt(cue, bar, tune);
  const chapter = chapterAt(cue);
  // A sighting can be a long time coming, so after a while the band leaves every other phrase empty.
  if (bar >= PATIENCE_BARS && Math.floor(bar / PHRASE_BARS) % 2 === 0) return [];
  const notes = VIGILS[tune.groove % GROOVES](bar);
  if (bar === 0) notes.push({ voice: 'inhale', beat: 0, beats: 2, key: 0, level: 1 });
  if (bar % 2 === 0) {
    notes.push(...sustained('pad', keys, 8, 0.7), plucked(0, 3, root, 0.7));
  }
  if (ELECTRIC.has(chapter)) notes.push(drum('kick', 0, 0.55), drum('kick', 0.4, 0.35));
  if (chapter === 'last-rounds') {
    notes.push(drum('kick', 2, 0.55), drum('kick', 2.4, 0.35), ...electricPulse([root + 12], 2, 0.5));
    if (bar % 2 === 0) notes.push(...sustained('strings', [root + 36, root + 37], 8, 0.6));
  }
  return notes;
}

/** One bar for the band, or nothing while it rests. `bar` counts from where this tune began. */
export function composeBar(cue: MusicCue, bar: number, random: () => number, tune: Tune): Note[] {
  if (cue.holding) return heldBreath(cue, bar, tune);
  const part = partAt(tune, bar);
  if (!part) return [];

  const chapter = chapterAt(cue);
  const electric = ELECTRIC.has(chapter);
  const inPhrase = bar % PHRASE_BARS;
  const harmony = chordAt(cue, bar, tune);
  const here: Bar = { harmony, next: chordAt(cue, bar + 1, tune), random, tension: tensionAt(cue) };
  const { lead, second, groove } = tune;
  const rhythm = RHYTHMS[chapter][groove](here);
  const pad = chapter === 'shadows' || electric ? sustained('pad', harmony.keys.slice(0, 3), 4, 0.6) : [];

  switch (part) {
    case 'opening':
      return inPhrase < 2 ? rhythm.filter(({ voice }) => voice === 'bass' || voice === 'clock') : rhythm;
    case 'theme': {
      const heard = tune.form.slice(0, Math.floor(bar / PHRASE_BARS)).filter((earlier) => earlier === 'theme').length;
      return [
        ...rhythm,
        ...pad,
        ...(electric ? highStrings(harmony, 0.6) : heard % 2 ? [] : comping(tune, harmony)),
        ...singing(heard % 2 ? second : lead, tune, inPhrase),
      ];
    }
    case 'solo': {
      const phrase = LICKS[Math.floor(random() * LICKS.length)];
      return [
        ...rhythm,
        ...pad,
        ...(electric ? highStrings(harmony, 0.5) : []),
        ...lick(second, phrase, harmony, 12, 0.8),
      ];
    }
    case 'bridge':
      return [
        ...rhythm,
        ...pad,
        ...(electric ? highStrings(harmony, 0.8) : []),
        ...lick(second, BROKEN[groove], harmony, electric ? 12 : 0, 0.6),
      ];
    case 'break':
      return [
        plucked(0, 3.6, harmony.root, 0.8),
        ...pad,
        ...(electric ? [...VIGILS[groove](bar), ...electricPulse(climbing(harmony), 2, 0.5)] : []),
        ...lick(second, BROKEN[(groove + 1) % GROOVES], harmony, 0, 0.7),
      ];
    case 'ending':
      if (inPhrase < 2) return [...rhythm, ...pad];
      return [
        plucked(0, 3.6, harmony.root, 0.8),
        ...lick(
          second,
          [0, 1, 2, 3].map((rung) => [rung * 0.12, 5, rung] as const),
          harmony,
          0,
          inPhrase === 2 ? 0.6 : 0.45
        ),
      ];
  }
}

const ANSWERS: readonly (readonly [first: number, second: number, apart: number])[] = [
  [1, 3, 0.5],
  [2, 3, SWING],
  [0, 2, 0.5],
  [0, 3, SWING],
  [1, 2, 0.5],
];

/** Two soft notes in whatever chord the band is on: your turn. */
export function answerTurn({ root, keys }: Chord, count: number, voice: Soloist): Note[] {
  const [first, second, apart] = ANSWERS[count % ANSWERS.length];
  return [
    { voice, beat: 0, beats: 1, key: keys[first] + 12, level: 0.9 },
    { voice, beat: apart, beats: 2.4, key: keys[second] + 12, level: 1 },
    plucked(apart, 1.4, root, 0.5),
  ];
}
