import { chance, shuffledLine } from './dialogue';
import type { ThemeName } from './theme-registry';

export type Chapter = 'night' | 'footsteps' | 'shadows' | 'closing' | 'last-rounds';

export type Soloist =
  | 'horn'
  | 'vibes'
  | 'piano'
  | 'guitar'
  | 'reed'
  | 'harp'
  | 'fiddle'
  | 'accordion'
  | 'pan'
  | 'organ'
  | 'brass'
  | 'cello'
  | 'synth';

export interface Chord {
  root: number;
  keys: readonly number[];
}

/** Beat, key and length, bar by bar. */
export type Melody = readonly (readonly (readonly [beat: number, key: number, beats: number])[])[];

/** Each lasts one phrase. */
export type Part = 'opening' | 'theme' | 'solo' | 'bridge' | 'break' | 'ending';

export interface Tune {
  /** Semitones above D minor. */
  key: number;
  verse: readonly Chord[];
  bridge: readonly Chord[];
  melody: Melody;
  lead: Soloist;
  second: Soloist;
  /** Picks one of its chapter's rhythms. */
  groove: number;
  form: readonly Part[];
  /** Bars left to the street once the tune is over. */
  rest: number;
}

export const PHRASE_BARS = 4;
export const GROOVES = 3;
export const SWING = 2 / 3;

const LOWEST_ROOT = 33;
const LOWEST_KEY = 53;
const LOWEST_SUNG = 62;
const HIGHEST_SUNG = 78;
const MIDDLE_SUNG = 69;
const SHORT_NOTE = 0.7;

const PITCHES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const D_MINOR_SCALE = [2, 4, 5, 7, 9, 10, 0];
const QUALITIES: Record<string, readonly number[]> = {
  m9: [3, 7, 10, 14],
  m6: [3, 7, 9, 14],
  mM7: [3, 7, 11, 14],
  m7b5: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
  maj7: [0, 4, 7, 11],
  maj9: [4, 7, 11, 14],
  '7': [0, 4, 7, 10],
  '9': [4, 7, 10, 14],
  '13': [4, 10, 14, 21],
  '7b9': [4, 7, 10, 13],
  sus: [0, 5, 7, 14],
};

const KEYS = [-3, -2, 0, 1, 2];
const LAST_ROUNDS_KEYS = [2, 3, 4];

/** Four chords for the verse and four for the bridge, all written in D minor. */
type Book = readonly string[];

const BOOKS: Record<Chapter, Book> = {
  night: [
    'Dm9 Gm9 Em7b5 A7b9 | Bbmaj7 Gm9 Em7b5 A7b9',
    'Dm9 Bbmaj7 Ebmaj7 A7b9 | Gm9 C9 Fmaj9 A7b9',
    'Dm6 Dm9 Gm9 Gm6 | Bb7 A7b9 Dm9 Dm6',
    'Dm9 Em7b5 Fmaj9 Gm9 | Ebmaj7 Dm9 Ebmaj7 A7b9',
    'Bbmaj9 Fmaj9 Gm9 Dm9 | Em7b5 A7b9 Dm9 Dm9',
  ],
  footsteps: [
    'Dm9 Bbmaj7 Gm9 A7b9 | Fmaj9 C9 Bbmaj7 A7b9',
    'Dm9 Dm6 Gm9 Dm9 | Bb9 Bb9 A7b9 A7b9',
    'Dm9 G13 Dm9 G13 | Bbmaj7 C9 Fmaj9 A7b9',
    'Dm9 Cm9 Bbmaj7 Fmaj9 | Gm9 Dm9 Em7b5 A7b9',
    'Gm9 C9 Fmaj9 Bbmaj7 | Em7b5 A7b9 Dm9 Dm6',
  ],
  shadows: [
    'DmM7 Bb7 Em7b5 A7b9 | Ebmaj7 DmM7 Ab7 A7b9',
    'Dm9 Ab7 Gm9 Ebmaj7 | Bb7 Em7b5 A7b9 DmM7',
    'Gm9 A7b9 Dm6 Dm6 | Gm6 Ab7 Dm9 A7b9',
    'Dm6 Fm6 Dm6 Bb7 | Bdim7 Bb7 Em7b5 A7b9',
  ],
  closing: [
    'DmM7 Ebmaj7 DmM7 Ab7 | Bb7 A7b9 Bb7 A7b9',
    'Dm9 Dm9 Fm9 Ebmaj7 | Gm9 Gm9 Ab7 A7b9',
    'Dm6 Bdim7 Bb7 A7b9 | Ebmaj7 Ebmaj7 Em7b5 A7b9',
    'Gm9 Ebmaj7 DmM7 DmM7 | Bb7 Ab7 Gm9 A7b9',
  ],
  'last-rounds': [
    'DmM7 Bb7 Ebmaj7 A7b9 | Gm9 A7b9 Bb7 A7b9',
    'Dm9 Fm9 Ebmaj7 A7b9 | Bb7 Bb7 Ab7 A7b9',
    'Gm6 DmM7 Ab7 A7b9 | Ebmaj7 Dm9 Em7b5 A7b9',
  ],
};

interface Band {
  leads: readonly Soloist[];
  seconds: readonly Soloist[];
  /** Until the hunt turns serious, a world may have songs of its own. */
  books?: Partial<Record<Chapter, Book>>;
}

const BANDS: Record<ThemeName, Band> = {
  classic: { leads: ['horn', 'piano', 'reed', 'guitar'], seconds: ['vibes', 'piano', 'guitar'] },
  'harry-potter': {
    leads: ['fiddle', 'reed', 'harp', 'accordion'],
    seconds: ['harp', 'vibes', 'accordion'],
    books: {
      night: [
        'Dm9 G9 Dm9 Am9 | Fmaj9 C9 Gm9 Am9',
        'Dm9 Am9 Bbmaj9 C9 | Gm9 Dm9 Em7b5 A7b9',
        'Am9 Dm9 G9 Dm9 | Bbmaj9 Fmaj9 Gm9 Am9',
      ],
      footsteps: [
        'Dm9 C9 Dm9 G9 | Fmaj9 Gm9 Am9 A7b9',
        'Dm6 Am9 Dm6 G9 | Bbmaj9 C9 Dm9 A7b9',
        'Gm9 Dm9 C9 Dm9 | Fmaj9 Am9 Bbmaj9 A7b9',
      ],
    },
  },
  barbie: {
    leads: ['pan', 'synth', 'piano'],
    seconds: ['piano', 'pan', 'vibes'],
    books: {
      night: [
        'Fmaj9 Dm9 Gm9 C13 | Bbmaj9 Am9 Gm9 C13',
        'Bbmaj9 Fmaj9 Gm9 Dm9 | Am9 Dm9 Gm9 C9',
        'Fmaj9 Gm9 Am9 Bbmaj9 | Dm9 Gm9 Bbmaj9 C13',
      ],
      footsteps: [
        'Fmaj9 Am9 Bbmaj9 C13 | Dm9 Am9 Gm9 C13',
        'Gm9 C13 Fmaj9 Fmaj9 | Bbmaj9 Am9 Dm9 C13',
        'Fmaj9 Bbmaj9 Dm9 C9 | Gm9 Am9 Bbmaj9 C13',
      ],
    },
  },
  'hunger-games': {
    leads: ['brass', 'cello', 'horn'],
    seconds: ['harp', 'organ', 'cello'],
    books: {
      night: [
        'Dm9 C9 Gm9 Dm9 | Bbmaj7 Fmaj9 Gm9 Am9',
        'Dm9 Am9 Cm9 Gm9 | Bbmaj7 C9 Dm9 Dm9',
        'Gm9 Dm9 Ebmaj7 Dm9 | Bbmaj7 Am9 Gm9 Am9',
      ],
      footsteps: [
        'Dm9 Dm9 Bbmaj7 C9 | Gm9 Am9 Bbmaj7 A7b9',
        'Dm9 Fmaj9 Cm9 Gm9 | Bbmaj7 C9 Am9 A7b9',
        'Gm9 Gm9 Dm9 Am9 | Ebmaj7 Bbmaj7 C9 A7b9',
      ],
    },
  },
  toronto: {
    leads: ['guitar', 'organ', 'horn', 'piano'],
    seconds: ['organ', 'piano', 'vibes'],
    books: {
      night: [
        'Dm9 G13 Dm9 Am9 | Fmaj9 G13 Bbmaj9 A7b9',
        'Bbmaj9 Am9 Dm9 Dm9 | Gm9 Am9 Bbmaj9 C13',
        'Dm9 Am9 Gm9 C13 | Fmaj9 Bbmaj9 Gm9 A7b9',
      ],
      footsteps: [
        'Dm9 G13 Dm9 G13 | Fmaj9 Am9 Bbmaj9 A7b9',
        'Gm9 C13 Dm9 Dm9 | Bbmaj9 Bbmaj9 Am9 A7b9',
        'Dm9 C9 Gm9 Bbmaj9 | Fmaj9 G13 Em7b5 A7b9',
      ],
    },
  },
};

const FORMS: Record<Chapter, readonly (readonly Part[])[]> = {
  night: [
    ['opening', 'theme', 'solo', 'theme', 'ending'],
    ['opening', 'solo', 'theme', 'bridge', 'theme', 'ending'],
    ['theme', 'solo', 'bridge', 'theme', 'ending'],
    ['opening', 'theme', 'break', 'theme', 'solo', 'ending'],
  ],
  footsteps: [
    ['opening', 'theme', 'theme', 'solo', 'theme', 'ending'],
    ['opening', 'theme', 'bridge', 'solo', 'theme', 'ending'],
    ['theme', 'solo', 'break', 'theme', 'bridge', 'theme', 'ending'],
  ],
  shadows: [
    ['opening', 'theme', 'solo', 'bridge', 'theme', 'ending'],
    ['opening', 'solo', 'theme', 'break', 'theme', 'ending'],
    ['theme', 'bridge', 'solo', 'break', 'theme', 'ending'],
  ],
  closing: [
    ['theme', 'solo', 'bridge', 'break', 'theme', 'ending'],
    ['solo', 'theme', 'break', 'bridge', 'theme', 'ending'],
    ['bridge', 'theme', 'solo', 'break', 'theme', 'ending'],
  ],
  'last-rounds': [
    ['theme', 'bridge', 'break', 'theme', 'solo', 'bridge', 'theme'],
    ['solo', 'theme', 'bridge', 'theme', 'break', 'bridge', 'theme'],
    ['theme', 'solo', 'theme', 'break', 'bridge', 'solo', 'theme'],
  ],
};

const RESTS: Record<Chapter, readonly number[]> = {
  night: [14, 18, 22],
  footsteps: [12, 15, 18],
  shadows: [8, 10, 12],
  closing: [5, 6, 8],
  'last-rounds': [0],
};

type Rhythm = readonly (readonly [beat: number, beats: number])[];

const CALLS: readonly Rhythm[] = [
  [
    [0, 1.4],
    [2, 0.6],
    [2 + SWING, 1.2],
  ],
  [
    [SWING, 1.3],
    [2 + SWING, 0.4],
    [3, 1],
  ],
  [
    [0, 0.9],
    [1, 0.6],
    [1 + SWING, 2],
  ],
  [
    [1, 0.9],
    [2, 0.6],
    [2 + SWING, 1.3],
  ],
  [
    [0, 0.6],
    [SWING, 1.2],
    [2, 1.9],
  ],
];
const REPLIES: readonly Rhythm[] = [
  [[0, 2.8]],
  [
    [0, 1.2],
    [1 + SWING, 2.1],
  ],
  [
    [SWING, 1.1],
    [2, 1.9],
  ],
  [
    [0, 0.6],
    [SWING, 0.4],
    [1, 2.6],
  ],
];
const CLOSES: readonly Rhythm[] = [
  [[0, 3.4]],
  [
    [0, 1.5],
    [2, 1.9],
  ],
  [
    [SWING, 0.6],
    [1 + SWING, 2.2],
  ],
];
/** Rungs up or down the chord from one note to the next. */
const CLIMBS = [
  [0, 1, -1],
  [0, -1, -1],
  [0, 1, 1],
  [1, -1, 2],
  [0, 2, -1],
];
const DESCENTS = [
  [0, -1, -1],
  [1, -1, -1],
  [-1, 1, -1],
];

const above = (low: number, pitch: number) => low + ((((pitch - low) % 12) + 12) % 12);

export function chord(name: string, key = 0): Chord {
  const [, pitch, quality] = /^([A-G][b#]?)(.+)$/.exec(name) ?? [];
  const root = above(LOWEST_ROOT, PITCHES.indexOf(pitch));
  const keys = QUALITIES[quality].map((step) => above(LOWEST_KEY, root + step));
  return { root: root + key, keys: keys.sort((a, b) => a - b).map((note) => note + key) };
}

const songbook = (page: string, key: number) =>
  page.split(' | ').map((half) => half.split(' ').map((name) => chord(name, key)));

const pitchesOf = ({ root, keys }: Chord) => new Set([root, ...keys].map((key) => key % 12));

const singable = (pitches: ReadonlySet<number>) =>
  Array.from({ length: HIGHEST_SUNG - LOWEST_SUNG + 1 }, (_, i) => LOWEST_SUNG + i).filter((key) =>
    pitches.has(key % 12)
  );

/** The scale that fits a chord: none of its notes may rub against one of the chord's. */
function scaleOf(harmony: Chord, key: number) {
  const pitches = pitchesOf(harmony);
  const rubs = (pitch: number) => pitches.has((pitch + 1) % 12) || pitches.has((pitch + 11) % 12);
  const passing = D_MINOR_SCALE.map((pitch) => (pitch + key + 12) % 12).filter((pitch) => !rubs(pitch));
  return singable(new Set([...pitches, ...passing]));
}

const nearest = (notes: readonly number[], to: number) =>
  notes.reduce((best, note, i) => (Math.abs(note - to) < Math.abs(notes[best] - to) ? i : best), 0);

/** A call, its reply, the call again on new chords, and a close. Long notes belong to the chord. */
export function writeMelody(verse: readonly Chord[], key: number, seed: string): Melody {
  const draw = <T>(cards: readonly T[], what: string) => cards[Math.floor(chance(seed, what) * cards.length)];
  const rhythms = [draw(CALLS, 'call'), draw(REPLIES, 'reply'), draw(CALLS, 'call'), draw(CLOSES, 'close')];
  const climbs = [draw(CLIMBS, 'climb'), draw(DESCENTS, 'descent'), draw(CLIMBS, 'climb'), draw(DESCENTS, 'fall')];
  let last = MIDDLE_SUNG + key;
  return verse.map((harmony, bar) => {
    const rungs = singable(pitchesOf(harmony));
    const steps = scaleOf(harmony, key);
    let rung = nearest(rungs, last);
    const sung = rhythms[bar].map(([beat, beats], i) => {
      const next = rung + climbs[bar][i];
      rung = next < 0 || next >= rungs.length ? rung - climbs[bar][i] : next;
      return [beat, rungs[rung], beats] as const;
    });
    last = rungs[rung];
    return sung.map(([beat, note, beats], i) => {
      const target = sung[i + 1]?.[1];
      if (beats > SHORT_NOTE || target === undefined) return [beat, note, beats] as const;
      const step = steps.indexOf(target);
      return [beat, steps[note > target ? step + 1 : step - 1] ?? note, beats] as const;
    });
  });
}

/** Deals a world's tunes so that each is heard once before any comes round again. */
export function tuneFor(chapter: Chapter, turn: number, theme: ThemeName, seed: string): Tune {
  const { leads, seconds, books } = BANDS[theme];
  const deal = <T>(cards: readonly T[], what: string) =>
    shuffledLine(cards, turn, `${seed}:${theme}:${chapter}:${what}`);
  const key = deal(chapter === 'last-rounds' ? LAST_ROUNDS_KEYS : KEYS, 'key');
  const [verse, bridge] = songbook(deal(books?.[chapter] ?? BOOKS[chapter], 'chords'), key);
  const lead = deal(leads, 'lead');
  const others = seconds.filter((player) => player !== lead);
  return {
    key,
    verse,
    bridge,
    melody: writeMelody(verse, key, `${seed}:${theme}:${chapter}:${turn}`),
    lead,
    second: deal(others, 'second'),
    groove: deal([0, 1, 2], 'groove'),
    form: deal(FORMS[chapter], 'form'),
    rest: deal(RESTS[chapter], 'rest'),
  };
}

export const barsIn = ({ form, rest }: Tune) => form.length * PHRASE_BARS + rest;
