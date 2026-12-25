import { midi } from '../synth';
import { babble, blare, cheer, clapping, ding, flare } from './capitol-parts';
import type { Voice } from './sound-scene';

/** The fanfare is cut off by an arrow, and comes back a little flat. */
export const huntersBreakIn: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const [i, key] of [65, 72, 69].entries()) blare(corner, at + i * 0.18, [key, key + 4], 0.26, 0.06);
  corner.hiss(at + 0.62, { peak: 0.36, attack: 0.02, decay: 0.42, cutoff: 3000 });
  corner.hiss(at + 0.65, { peak: 0.07, attack: 1.7, decay: 0.08, cutoff: 3300 });
  corner.tone('triangle', 196, at + 1.2, { peak: 0.2, attack: 0.002, decay: 0.22, slideTo: 150 });
  corner.hiss(at + 1.22, { peak: 0.3, attack: 0.34, decay: 0.1, cutoff: 5200 });
  corner.tone('triangle', 118, at + 1.7, { peak: 0.5, decay: 0.1, slideTo: 70 });
  corner.tone('sine', 310, at + 1.74, { peak: 0.09, attack: 0.01, decay: 0.6, slideTo: 290 });
  corner.hiss(at + 2.42, { peak: 0.36, attack: 0.02, decay: 0.36, cutoff: 3000 });
  for (const [i, key] of [64.6, 71.6, 68.6, 76.6].entries())
    blare(corner, at + 2.85 + i * 0.18, [key, key + 4], i === 3 ? 0.9 : 0.26, 0.06);
};

export const announcerSpeaks: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const [i, key] of [77, 84, 80].entries()) ding(corner, at + i * 0.3, key, 0.11, 0.9);
  babble(corner, at + 1.15, 128, [0, 0, 3, 5, null, 5, 7, 3, 0, null, 7, 7, 10, 5], {
    peak: 0.16,
    every: 0.17,
    cutoff: 1300,
  });
  corner.hiss(at + 3.6, { peak: 0.24, attack: 0.02, decay: 0.09, cutoff: 1800 });
};

export const channelsHop: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const zap of [0, 0.75, 1.5, 2.25, 3]) corner.hiss(at + zap, { peak: 0.24, decay: 0.05, cutoff: 3900 });
  babble(corner, at + 0.08, 170, [0, 4, 2, 5], { peak: 0.13 });
  for (const [i, key] of [72, 79, 77].entries())
    corner.tone('square', midi(key), at + 0.83 + i * 0.18, { peak: 0.05, attack: 0.01, decay: 0.2, cutoff: 2200 });
  clapping(corner, at + 1.56, 0.66, 0.22);
  corner.tone('sine', 1000, at + 2.33, { peak: 0.08, attack: 0.01, decay: 0.62 });
  babble(corner, at + 3.08, 420, [7, 5, 0], { peak: 0.09, every: 0.2, cutoff: 1900 });
};

export const dressCatchesFire: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (let turn = 0; turn < 4; turn++)
    corner.hiss(at + turn * 0.3, { peak: 0.18 + turn * 0.04, attack: 0.13, decay: 0.16, cutoff: 3600 + turn * 500 });
  flare(corner, at + 1.25, 0.32);
  corner.tone('sine', 392, at + 1.3, { peak: 0.068, attack: 0.5, decay: 0.9, slideTo: 784 });
  clapping(corner, at + 2.6, 1.7, 0.26);
};

export const silverTrainArrives: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 2.6);
  hiss(at, { peak: 0.44, attack: 1.3, decay: 1.3, cutoff: 860 });
  tone('sawtooth', 390, at, { peak: 0.08, attack: 1.2, decay: 1.7, cutoff: 1300, slideTo: 108 });
  tone('sine', 780, at, { peak: 0.072, attack: 1.2, decay: 1.7, slideTo: 217 });
  hiss(at + 2.8, { peak: 0.24, attack: 0.05, decay: 0.55, cutoff: 5200 });
  for (const [i, key] of [73, 80].entries())
    tone('sine', midi(key), at + 3.2 + i * 0.3, { peak: 0.1, attack: 0.004, decay: 1.1 });
};

export const fansCheer: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  cheer(corner, at, 3.2, 0.38);
  for (const flash of [0.5, 0.9, 1.05, 1.6, 2.3]) corner.hiss(at + flash, { peak: 0.23, decay: 0.022, cutoff: 3400 });
  corner.tone('sine', midi(82) * 0.975, at + 1.5, { peak: 0.06, attack: 0.018, decay: 0.85, slideTo: midi(82) * 1.02 });
  babble(corner, at + 2.1, 360, [0, 5, 3], { peak: 0.09, every: 0.22, cutoff: 1700 });
};

export const welcomeBandDisagrees: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const [when, keys, length] of [
    [0, [65], 0.2],
    [0.24, [65], 0.2],
    [0.48, [70, 74], 0.6],
    [1.2, [72, 75.6], 0.5],
    [1.8, [77, 80.4, 69.5], 1.5],
  ] as const)
    blare(corner, at + when, keys, length, 0.085);
  corner.hiss(at + 3.4, { peak: 0.3, attack: 0.004, decay: 1, cutoff: 5600 });
};

/** A ratchet that climbs as the spring tightens, then the toy is let go. */
export const keyWound: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [turn, from] of [0, 0.95, 1.9].entries())
    for (let click = 0; click < 7; click++) {
      const when = at + from + click * 0.1;
      const pitch = 900 + turn * 160 + click * 45;
      tone('triangle', pitch, when, { peak: 0.13, decay: 0.03, slideTo: pitch * 0.8 });
      hiss(when, { peak: 0.13, decay: 0.014, cutoff: 3600 });
    }
  hiss(at + 2.85, { peak: 0.26, attack: 0.5, decay: 1.2, cutoff: 1500 });
  tone('sawtooth', 96, at + 2.85, { peak: 0.1, attack: 0.3, decay: 1.4, cutoff: 420, slideTo: 150 });
  for (let rattle = 0; rattle < 12; rattle++)
    tone('triangle', rattle % 2 ? 1750 : 2100, at + 3 + rattle * 0.12, { peak: 0.06, decay: 0.03 });
};

/** Slower and lower until the spring has nothing left, and then it lets everybody know. */
export const toyRunsDown: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 3.4);
  let when = 0;
  for (let i = 0; i < 16; i++) {
    const tired = i / 15;
    tone('triangle', 1500 - 620 * tired, at + when, { peak: 0.14 - 0.05 * tired, decay: 0.035 + 0.03 * tired });
    hiss(at + when, { peak: 0.1, decay: 0.016, cutoff: 3000 - 1200 * tired });
    when += 0.1 + 0.16 * tired * tired + 0.03 * tired;
  }
  tone('sine', 520, at + when + 0.25, { peak: 0.16, attack: 0.004, decay: 0.7, slideTo: 150 });
  tone('sine', 1040, at + when + 0.25, { peak: 0.05, attack: 0.004, decay: 0.4, slideTo: 300 });
  hiss(at + when + 0.95, { peak: 0.2, decay: 0.05, cutoff: 2400 });
  tone('triangle', 1320, at + when + 0.95, { peak: 0.1, decay: 0.12 });
};
