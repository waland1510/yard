import { midi, type Synth, type ToneShape } from '../synth';

export interface Note {
  synth: Synth;
  out: AudioNode;
  at: number;
  key: number;
  seconds: number;
  level: number;
}

export type Instrument = (note: Note) => void;

interface Partial {
  type: OscillatorType;
  /** Times the pitch of the note. */
  ratio: number;
  share: number;
  /** Times the length of the note. */
  ring?: number;
}

const sounding =
  (partials: readonly Partial[], shape: Pick<ToneShape, 'attack' | 'cutoff'>, least = 0): Instrument =>
  ({ synth, out, at, key, seconds, level }) => {
    for (const { type, ratio, share, ring = 1 } of partials) {
      const decay = Math.max(least, seconds) * ring;
      synth.tone(type, midi(key) * ratio, at, { ...shape, peak: level * share, decay, out });
    }
  };

export const musicBox = sounding(
  [
    { type: 'sine', ratio: 1, share: 1 },
    { type: 'sine', ratio: 3.01, share: 0.26, ring: 0.5 },
    { type: 'sine', ratio: 6.24, share: 0.1, ring: 0.2 },
  ],
  { attack: 0.002, cutoff: 9000 },
  1.3
);
export const harp = sounding(
  [
    { type: 'triangle', ratio: 1, share: 1 },
    { type: 'sine', ratio: 2, share: 0.3, ring: 0.6 },
  ],
  { attack: 0.004, cutoff: 3600 },
  1.1
);
export const glass = sounding(
  [
    { type: 'sine', ratio: 1, share: 1 },
    { type: 'sine', ratio: 1.004, share: 0.7 },
    { type: 'sine', ratio: 2.76, share: 0.12, ring: 0.5 },
  ],
  { attack: 0.18, cutoff: 5200 },
  2.4
);
export const choir = sounding(
  [
    { type: 'triangle', ratio: 1, share: 1 },
    { type: 'triangle', ratio: 1.006, share: 0.8 },
    { type: 'sine', ratio: 0.5, share: 0.5 },
  ],
  { attack: 0.55, cutoff: 900 }
);
export const fiddle = sounding(
  [
    { type: 'sawtooth', ratio: 1, share: 1 },
    { type: 'sawtooth', ratio: 1.005, share: 0.5 },
  ],
  { attack: 0.03, cutoff: 2300 }
);
export const cello = sounding(
  [
    { type: 'sawtooth', ratio: 1, share: 1 },
    { type: 'triangle', ratio: 0.997, share: 0.8 },
  ],
  { attack: 0.16, cutoff: 820 }
);
export const squeezebox = sounding(
  [
    { type: 'square', ratio: 1, share: 0.7 },
    { type: 'square', ratio: 1.011, share: 0.5 },
  ],
  { attack: 0.04, cutoff: 1500 }
);
export const bassoon = sounding(
  [
    { type: 'sawtooth', ratio: 1, share: 1 },
    { type: 'square', ratio: 2, share: 0.25 },
  ],
  { attack: 0.025, cutoff: 640 }
);
export const organ = sounding(
  [
    { type: 'sine', ratio: 1, share: 1 },
    { type: 'sine', ratio: 2, share: 0.6 },
    { type: 'sine', ratio: 3, share: 0.25 },
    { type: 'sine', ratio: 4, share: 0.3 },
  ],
  { attack: 0.06, cutoff: 5000 }
);
/** The steam organ of a merry-go-round: hoarse, and never quite in tune. */
export const fairOrgan = sounding(
  [
    { type: 'square', ratio: 1, share: 0.5 },
    { type: 'triangle', ratio: 2.006, share: 0.8 },
    { type: 'square', ratio: 0.996, share: 0.35 },
  ],
  { attack: 0.018, cutoff: 2600 }
);
export const steelPan = sounding(
  [
    { type: 'sine', ratio: 1, share: 1 },
    { type: 'sine', ratio: 2.01, share: 0.55, ring: 0.7 },
    { type: 'triangle', ratio: 3.02, share: 0.14, ring: 0.3 },
  ],
  { attack: 0.004, cutoff: 6500 },
  0.55
);
export const pluck = sounding([{ type: 'triangle', ratio: 1, share: 1 }], { attack: 0.003, cutoff: 1900 }, 0.18);
export const ePiano = sounding(
  [
    { type: 'sine', ratio: 1, share: 1 },
    { type: 'sine', ratio: 2.002, share: 0.28 },
    { type: 'sine', ratio: 14, share: 0.03, ring: 0.08 },
  ],
  { attack: 0.004, cutoff: 8000 },
  0.7
);
export const brass = sounding(
  [
    { type: 'sawtooth', ratio: 1, share: 1 },
    { type: 'sawtooth', ratio: 1.003, share: 0.7 },
  ],
  { attack: 0.035, cutoff: 1700 }
);
export const synthPad = sounding(
  [
    { type: 'sawtooth', ratio: 1, share: 0.6 },
    { type: 'sawtooth', ratio: 1.008, share: 0.6 },
  ],
  { attack: 0.02, cutoff: 1250 }
);
export const synthBass = sounding(
  [
    { type: 'sawtooth', ratio: 1, share: 0.8 },
    { type: 'sine', ratio: 1, share: 1 },
  ],
  { attack: 0.004, cutoff: 460 }
);
export const upright = sounding([{ type: 'triangle', ratio: 1, share: 1 }], { attack: 0.008, cutoff: 520 }, 0.3);
export const churchBell = sounding(
  [
    { type: 'sine', ratio: 0.5, share: 0.5 },
    { type: 'sine', ratio: 1, share: 1 },
    { type: 'sine', ratio: 1.19, share: 0.4, ring: 0.7 },
    { type: 'sine', ratio: 2.01, share: 0.4, ring: 0.5 },
    { type: 'sine', ratio: 3.02, share: 0.14, ring: 0.3 },
  ],
  { attack: 0.006, cutoff: 7000 },
  2.2
);

/** Drums ignore the key they are given; a bar of theirs is written in ones and rests. */
export const kick: Instrument = ({ synth, out, at, level }) =>
  synth.tone('sine', 118, at, { peak: level, decay: 0.17, slideTo: 44, out });
export const hat: Instrument = ({ synth, out, at, level }) =>
  synth.hiss(at, { peak: level, decay: 0.035, cutoff: 8200, out });
export const snare: Instrument = ({ synth, out, at, level }) => {
  synth.hiss(at, { peak: level, decay: 0.12, cutoff: 2100, out });
  synth.tone('triangle', 190, at, { peak: level * 0.5, decay: 0.07, slideTo: 130, out });
};
export const clap: Instrument = ({ synth, out, at, level }) => {
  for (const late of [0, 0.012, 0.026]) synth.hiss(at + late, { peak: level, decay: 0.07, cutoff: 1500, out });
};
export const clank: Instrument = ({ synth, out, at, level }) => {
  for (const [pitch, share] of [
    [1320, 1],
    [1985, 0.6],
    [2870, 0.4],
  ])
    synth.tone('triangle', pitch, at, { peak: level * share, decay: 0.09, out });
  synth.hiss(at, { peak: level * 0.6, decay: 0.03, cutoff: 3400, out });
};
export const tick: Instrument = ({ synth, out, at, key, level }) =>
  synth.hiss(at, { peak: level, decay: 0.014, cutoff: 1400 + key * 40, out });
