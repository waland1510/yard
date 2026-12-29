import { DOOR_CHIME, gong } from './ambience/toronto-parts';
import { createSynth, midi, type Synth } from './synth';
import type { ThemeName } from './theme-registry';

export interface RevealScore {
  /** The street sound dies: a power-down thump, then nothing. */
  cut: () => void;
  /** Key up the radio and leave its static running. */
  radio: () => void;
  /** Picture found: the static drops under a low drone. */
  signal: () => void;
  /** Freeze frame: shutter, impact, drums. */
  strike: () => void;
  stop: () => void;
}

const SILENT: RevealScore = {
  cut: () => undefined,
  radio: () => undefined,
  signal: () => undefined,
  strike: () => undefined,
  stop: () => undefined,
};

const VOLUME = 0.6;
const SIXTEENTH = 60 / 132 / 4;
const BARS = 2;
// One bar of sixteenths: low tom, high tom, and the off-beat rim.
const TOMS = [
  { low: [0, 3, 6, 8, 11, 14], high: [4, 10, 12, 13], rim: [2, 7, 15] },
  { low: [0, 2, 6, 8, 10, 14], high: [4, 7, 12, 15], rim: [3, 11, 13] },
  { low: [0, 3, 8, 9, 11], high: [4, 6, 12, 14], rim: [2, 10, 15] },
];
/** One for each sighting of a full game: the same tune, this many semitones away. */
const TAKES = [0, 2, -2, 3, -3];
export const STRIKES = TAKES.map((_, take) => take);

type Flourish = (synth: Pick<Synth, 'tone' | 'hiss'>, at: number) => void;

// Glass bells climbing out of the dark and hanging there.
const BELLS = [62, 69, 68, 74, 80, 78, 86];
const starlight: Flourish = ({ tone }, at) => {
  BELLS.forEach((note, i) => {
    const struck = at + i * SIXTEENTH * 1.5;
    tone('sine', midi(note), struck, { peak: 0.26, decay: 1.7 });
    tone('sine', midi(note) * 2.76, struck, { peak: 0.07, decay: 0.5 });
  });
  for (const i of [0, 12, 24]) tone('sine', 82, at + i * SIXTEENTH, { peak: 0.6, decay: 0.9, slideTo: 41 });
};

// Handclaps on the off-beats, and a chord that can't sit still.
const STABS = [0, 3, 6, 10, 16, 19, 22, 24];
const CLAPS = [4, 12, 20, 28];
const showtime: Flourish = ({ tone, hiss }, at) => {
  STABS.forEach((step, i) => {
    for (const note of [60, 64, 67, 69]) {
      tone('square', midi(note + (i > 3 ? 2 : 0)), at + step * SIXTEENTH, { peak: 0.08, decay: 0.2, cutoff: 2400 });
    }
  });
  for (const step of CLAPS) {
    for (const flam of [0, 0.012, 0.026]) hiss(at + step * SIXTEENTH + flam, { peak: 0.3, decay: 0.07, cutoff: 1500 });
  }
  for (let step = 0; step < BARS * 16; step += 4) {
    tone('sine', 120, at + step * SIXTEENTH, { peak: 0.6, decay: 0.2, slideTo: 46 });
  }
};

// A cannon somewhere over the rooftops, the paper it was loaded with, then brass that expects everybody to stand up.
const FANFARE: readonly (readonly [step: number, note: number])[] = [
  [6, 57],
  [9, 62],
  [12, 64],
  [16, 69],
  [22, 67],
  [24, 71],
];
const SCRAPS = 26;
const anthem: Flourish = ({ tone, hiss }, at) => {
  tone('sine', 70, at, { peak: 0.9, decay: 1.1, slideTo: 24 });
  hiss(at, { peak: 0.5, decay: 0.5, cutoff: 500 });
  hiss(at + 0.3, { peak: 0.12, attack: 0.3, decay: 1.2, cutoff: 320 });
  const pop = at + SIXTEENTH * 4;
  hiss(pop, { peak: 0.4, decay: 0.05, cutoff: 2600 });
  for (let scrap = 0; scrap < SCRAPS; scrap++) {
    hiss(pop + 0.05 + scrap * 0.075, {
      peak: 0.3 * 0.94 ** scrap,
      attack: 0.012,
      decay: 0.045,
      cutoff: 4600 + ((scrap * 7) % 5) * 700,
    });
  }
  for (const [step, note] of FANFARE) {
    for (const part of [0, 7, 12]) {
      tone('sawtooth', midi(note + part), at + step * SIXTEENTH, {
        peak: part ? 0.07 : 0.11,
        attack: 0.03,
        decay: step > 20 ? 1.3 : 0.34,
        cutoff: 1700,
      });
    }
  }
  for (const step of [6, 12, 16, 24]) tone('sine', 98, at + step * SIXTEENTH, { peak: 0.5, decay: 0.22, slideTo: 50 });
  for (let roll = 0; roll < 6; roll++)
    hiss(at + (18 + roll * 0.66) * SIXTEENTH, { peak: 0.1, decay: 0.04, cutoff: 2600 });
};

const LATE_FANFARE: readonly (readonly [step: number, note: number])[] = [
  [11, 60],
  [12.5, 60],
  [14, 65],
  [17, 69],
  [20, 67],
  [23, 72],
];
const lateService: Flourish = (synth, at) => {
  const { tone, hiss } = synth;
  DOOR_CHIME.forEach((note, i) => {
    const struck = at + i * SIXTEENTH * 2;
    const slideTo = i === 2 ? midi(note - 0.5) : undefined;
    tone('triangle', midi(note), struck, { peak: 0.36, attack: 0.008, decay: 0.8, cutoff: 3400, slideTo });
    tone('sine', midi(note) * 2, struck, { peak: 0.12, attack: 0.008, decay: 0.4 });
  });
  for (const step of [8, 12, 16, 20, 23])
    tone('sine', 112, at + step * SIXTEENTH, { peak: 0.6, decay: 0.24, slideTo: 46 });
  for (const step of [10, 14, 18, 22]) hiss(at + step * SIXTEENTH, { peak: 0.2, decay: 0.09, cutoff: 1900 });
  hiss(at + 9 * SIXTEENTH, { peak: 0.3, decay: 0.05, cutoff: 2600 });
  tone('sine', 1960, at + 9.3 * SIXTEENTH, { peak: 0.05, attack: 0.06, decay: 0.1, slideTo: 2240 });
  hiss(at + 9.5 * SIXTEENTH, { peak: 0.05, attack: 0.2, decay: 2, cutoff: 1500 });
  for (const [step, note] of LATE_FANFARE) {
    for (const [part, peak] of [
      [0, 0.17],
      [4, 0.09],
      [-5, 0.11],
    ])
      tone('square', midi(note + part), at + step * SIXTEENTH, {
        peak,
        attack: 0.02,
        decay: step > 20 ? 1.1 : 0.28,
        cutoff: 1350,
      });
  }
  for (const step of [28, 30]) gong(synth, at + step * SIXTEENTH, 0.2);
};

function transposed({ tone, hiss }: Synth, semitones: number): Pick<Synth, 'tone' | 'hiss'> {
  const by = 2 ** (semitones / 12);
  return {
    hiss,
    tone: (type, pitch, at, shape) =>
      tone(type, pitch * by, at, { ...shape, slideTo: shape.slideTo && shape.slideTo * by }),
  };
}

/** What follows the shutter, in place of London's tom-toms. */
const FLOURISHES: Partial<Record<ThemeName, Flourish>> = {
  'harry-potter': starlight,
  barbie: showtime,
  'hunger-games': anthem,
  toronto: lateService,
};

export function createRevealScore(theme: ThemeName = 'classic', take = 0): RevealScore {
  const synth = createSynth(VOLUME);
  if (!synth) return SILENT;
  const { audio, tone, hiss, noiseBed, close } = synth;
  const bed = noiseBed(2100);
  const shift = TAKES[take % TAKES.length];
  const { low, high, rim } = TOMS[take % TOMS.length];
  const ride = (level: number, seconds: number) => bed.gain.setTargetAtTime(level, audio.currentTime, seconds);

  return {
    cut: () => {
      tone('sine', 150, audio.currentTime, { peak: 0.8, decay: 0.42, slideTo: 28 });
    },
    radio: () => {
      const at = audio.currentTime;
      hiss(at, { peak: 0.55, decay: 0.09, cutoff: 1800 });
      tone('square', 1180, at + 0.1, { peak: 0.06, decay: 0.07, cutoff: 2600 });
      tone('square', 1560, at + 0.18, { peak: 0.06, decay: 0.09, cutoff: 2600 });
      for (let i = 0; i < 9; i++) {
        hiss(at + 0.3 + i * 0.21 + Math.random() * 0.12, {
          peak: 0.12 + Math.random() * 0.2,
          decay: 0.03,
          cutoff: 3200,
        });
      }
      ride(0.1, 0.05);
    },
    signal: () => {
      const at = audio.currentTime;
      ride(0.025, 0.12);
      tone('square', 62, at, { peak: 0.2, decay: 0.16, cutoff: 700 });
      for (const note of [26, 38, 39]) {
        tone('sawtooth', midi(note), at, { peak: 0.09, attack: 1.5, decay: 1.4, cutoff: 420 });
      }
    },
    strike: () => {
      const at = audio.currentTime;
      ride(0, 0.03);
      hiss(at, { peak: 0.6, decay: 0.04, cutoff: 3600 });
      hiss(at + 0.08, { peak: 0.4, decay: 0.06, cutoff: 2400 });
      const down = at + 0.16;
      tone('sine', 92, down, { peak: 1, decay: 0.7, slideTo: 28 });
      hiss(down, { peak: 0.5, decay: 0.3, cutoff: 700 });
      const flourish = FLOURISHES[theme];
      if (flourish) return flourish(transposed(synth, shift), down + SIXTEENTH * 2);
      for (const note of [38, 45, 50, 53]) {
        tone('sawtooth', midi(note + shift), down, { peak: 0.13, attack: 0.02, decay: 1.5, cutoff: 1300 });
      }
      for (let bar = 0; bar < BARS; bar++) {
        const start = down + SIXTEENTH * 2 + bar * 16 * SIXTEENTH;
        const swell = 0.7 + bar * 0.3;
        for (const i of low) {
          tone('sine', 104, start + i * SIXTEENTH, { peak: 0.62 * swell, decay: 0.2, slideTo: 52 });
        }
        for (const i of high) {
          tone('sine', 176, start + i * SIXTEENTH, { peak: 0.42 * swell, decay: 0.15, slideTo: 98 });
        }
        for (const i of rim) hiss(start + i * SIXTEENTH, { peak: 0.16 * swell, decay: 0.03, cutoff: 2600 });
        for (const i of [0, 8]) {
          tone('sawtooth', midi((bar ? 41 : 38) + shift), start + i * SIXTEENTH, {
            peak: 0.24,
            decay: 0.5,
            cutoff: 520,
          });
        }
      }
    },
    stop: () => close(0.5),
  };
}
