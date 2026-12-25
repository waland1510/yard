import { midi } from '../synth';
import { babble, blare, cheer, clapping, ding } from './capitol-parts';
import type { Voice } from './sound-scene';

export const cannonWakesACar: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sine', 96, at, { peak: 0.75, attack: 0.004, decay: 1.1, slideTo: 36 });
  hiss(at, { peak: 0.5, decay: 0.3, cutoff: 300 });
  hiss(at + 0.2, { peak: 0.2, attack: 0.3, decay: 1.8, cutoff: 170 });
  for (let i = 0; i < 9; i++)
    tone('square', i % 2 ? 620 : 830, at + 1.3 + i * 0.28, { peak: 0.028, attack: 0.012, decay: 0.24, cutoff: 1500 });
  for (const chirp of [4.1, 4.24]) tone('square', 1500, at + chirp, { peak: 0.03, decay: 0.05, cutoff: 2600 });
};

export const ballLeavesThePark: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.hiss(at, { peak: 0.2, attack: 0.34, decay: 0.05, cutoff: 2600 });
  corner.tone('triangle', 890, at + 0.4, { peak: 0.6, attack: 0.001, decay: 0.07, slideTo: 460 });
  corner.hiss(at + 0.4, { peak: 0.5, decay: 0.04, cutoff: 1700 });
  cheer(corner, at + 0.7, 3.2, 0.34);
  clapping(corner, at + 1.6, 2.2, 0.12);
};

export const roofSticks: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sawtooth', 48, at, { peak: 0.3, attack: 0.6, decay: 2.2, cutoff: 360, slideTo: 66 });
  tone('triangle', 196, at, { peak: 0.08, attack: 0.7, decay: 2, slideTo: 262 });
  for (let tooth = 0; tooth < 9; tooth++)
    hiss(at + 0.3 + tooth * 0.24, { peak: 0.24, decay: 0.04, cutoff: tooth % 2 ? 640 : 900 });
  tone('sine', 82, at + 2.7, { peak: 0.75, decay: 0.4, slideTo: 38 });
  hiss(at + 2.7, { peak: 0.45, decay: 0.2, cutoff: 480 });
  tone('sawtooth', 280, at + 3, { peak: 0.05, attack: 0.4, decay: 0.7, cutoff: 1300, slideTo: 205 });
};

export const tickerRuns: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (let i = 0; i < 30; i++)
    if (i % 7 !== 5) corner.hiss(at + i * 0.085, { peak: 0.2, decay: 0.014, cutoff: 2600 + (i % 3) * 500 });
  corner.hiss(at + 2.7, { peak: 0.26, attack: 0.02, decay: 0.12, cutoff: 3800 });
  for (let i = 0; i < 6; i++) ding(corner, at + 3 + i * 0.1, 93, 0.09, 0.8);
};

export const elevatorThinksAboutIt: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  ding(corner, at, 84, 0.13, 1.1);
  corner.hiss(at + 0.6, { peak: 0.2, attack: 0.4, decay: 0.14, cutoff: 1300 });
  corner.hiss(at + 1.7, { peak: 0.2, attack: 0.4, decay: 0.14, cutoff: 1300 });
  corner.tone('sine', 104, at + 2.2, { peak: 0.4, decay: 0.14, slideTo: 60 });
  corner.tone('triangle', 146, at + 2.4, { peak: 0.12, attack: 0.3, decay: 0.7, cutoff: 700, slideTo: 190 });
  corner.tone('square', 330, at + 3.3, { peak: 0.045, attack: 0.01, decay: 0.7, cutoff: 1500 });
};

export const ribbonCut: Voice = (corner, at, side) => {
  const { tone, hiss, cross, random } = corner;
  cross(at, side, 0.1);
  for (const snip of [0, 0.3]) hiss(at + snip, { peak: 0.26, attack: 0.05, decay: 0.05, cutoff: 4600 });
  tone('sawtooth', 415, at + 0.9, { peak: 0.1, attack: 0.04, decay: 0.5, cutoff: 2100, slideTo: 440 });
  tone('sawtooth', 418, at + 1.6, { peak: 0.08, attack: 0.04, decay: 0.9, cutoff: 1800, slideTo: 262 });
  for (let i = 0; i < 20; i++)
    hiss(at + 1.7 + i * 0.1 + random() * 0.05, {
      peak: 0.3 * (1 - i / 26),
      decay: 0.045,
      cutoff: 1100 + (i % 3) * 320,
    });
  hiss(at + 3.9, { peak: 0.5, decay: 0.05, cutoff: 1800 });
  tone('sine', 300, at + 3.9, { peak: 0.3, decay: 0.06, slideTo: 90 });
};

export const ringToss: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const [i, when] of [0, 0.7, 1.4].entries()) {
    ding(corner, at + when, 96 + i, 0.07, 0.24);
    corner.tone('triangle', 520, at + when + 0.16, { peak: 0.13, decay: 0.05, slideTo: 360 });
    corner.hiss(at + when + 0.16, { peak: 0.13, decay: 0.03, cutoff: 1600 });
  }
  ding(corner, at + 2.1, 100, 0.12, 1);
  for (const [i, key] of [67, 71, 74, 79].entries())
    blare(corner, at + 2.35 + i * 0.13, [key], i === 3 ? 0.6 : 0.12, 0.05);
  cheer(corner, at + 2.7, 1.5, 0.18);
};

export const sportsCarParks: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, from, to, length] of [
    [0, 92, 236, 0.5],
    [0.8, 104, 292, 0.6],
    [1.7, 200, 66, 0.9],
  ]) {
    tone('sawtooth', from, at + when, { peak: 0.2, attack: length * 0.5, decay: length, cutoff: 900, slideTo: to });
    tone('square', from * 0.5, at + when, {
      peak: 0.13,
      attack: length * 0.5,
      decay: length,
      cutoff: 460,
      slideTo: to * 0.5,
    });
  }
  hiss(at + 2.7, { peak: 0.34, decay: 0.12, cutoff: 1300 });
  tone('triangle', 1240, at + 2.7, { peak: 0.13, decay: 0.3, slideTo: 1090 });
  hiss(at + 3.2, { peak: 0.24, attack: 0.02, decay: 0.7, cutoff: 5000 });
  for (let i = 0; i < 6; i++) hiss(at + 4 + i * 0.07, { peak: 0.2, decay: 0.02, cutoff: 2900 });
};

export const tinyDogObjects: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [i, when] of [0, 0.17, 0.62, 1.3, 1.44, 1.58, 2.3].entries()) {
    const pitch = 1010 + (i % 3) * 60;
    tone('sawtooth', pitch, at + when, { peak: 0.2, attack: 0.006, decay: 0.08, cutoff: 2400, slideTo: pitch * 0.58 });
    hiss(at + when, { peak: 0.1, decay: 0.04, cutoff: 1700 });
  }
  tone('sawtooth', 214, at + 2.7, { peak: 0.06, attack: 0.1, decay: 0.7, cutoff: 900, slideTo: 176 });
};

export const chimneyMoans: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sine', 98, at, { peak: 0.19, attack: 1.7, decay: 2.8, slideTo: 104 });
  tone('sine', 196.8, at + 0.2, { peak: 0.09, attack: 1.6, decay: 2.4, slideTo: 208 });
  tone('sine', 294, at + 0.5, { peak: 0.04, attack: 1.5, decay: 1.8, slideTo: 312 });
  hiss(at, { peak: 0.22, attack: 1.8, decay: 2.6, cutoff: 380 });
};

export const boltFalls: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, peak] of [
    [0, 0.24],
    [0.62, 0.2],
    [1.05, 0.14],
    [1.3, 0.1],
    [1.42, 0.07],
  ])
    for (const [late, share] of [
      [0, 1],
      [0.27, 0.34],
      [0.55, 0.14],
    ])
      tone('triangle', 1720 + when * 210, at + when + late, { peak: peak * share, attack: 0.002, decay: 0.3 });
  for (let wing = 0; wing < 16; wing++)
    hiss(at + 1.9 + wing * 0.085 + random() * 0.03, {
      peak: 0.22 * (1 - wing / 20),
      attack: 0.01,
      decay: 0.045,
      cutoff: 1100 + (wing % 3) * 300,
    });
};

export const cowAtTheGate: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const clonk of [0, 0.34, 0.8, 3.7])
    for (const [pitch, share] of [
      [562, 1],
      [842, 0.6],
      [1290, 0.24],
    ])
      tone('triangle', pitch, at + clonk, { peak: 0.13 * share, attack: 0.002, decay: 0.16 });
  tone('sawtooth', 640, at + 1.1, { peak: 0.04, attack: 0.24, decay: 0.3, cutoff: 2200, slideTo: 910 });
  hiss(at + 1.62, { peak: 0.24, decay: 0.05, cutoff: 1500 });
  tone('sawtooth', 112, at + 2, { peak: 0.24, attack: 0.3, decay: 0.5, cutoff: 460, slideTo: 158 });
  tone('sawtooth', 156, at + 2.55, { peak: 0.24, attack: 0.1, decay: 1.2, cutoff: 760, slideTo: 104 });
};

export const courtRises: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const knock of [0, 0.42, 0.84]) {
    corner.tone('triangle', 330, at + knock, { peak: 0.45, decay: 0.07, slideTo: 170 });
    corner.hiss(at + knock, { peak: 0.24, decay: 0.03, cutoff: 1300 });
  }
  babble(corner, at + 1.3, 122, [0, 0, 2, 0, -2], { peak: 0.14, every: 0.21 });
  corner.hiss(at + 2.5, { peak: 0.24, attack: 0.3, decay: 0.8, cutoff: 700 });
  for (let i = 0; i < 6; i++)
    corner.hiss(at + 2.7 + i * 0.13, { peak: 0.16, decay: 0.04, cutoff: 500 + (i % 2) * 260 });
};

export const premiereIsLate: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  clapping(corner, at, 1.1, 0.18);
  corner.tone('sine', midi(88), at + 1.6, { peak: 0.03, attack: 0.02, decay: 0.3, slideTo: midi(86) });
  for (const cough of [1.9, 2.1]) {
    corner.hiss(at + cough, { peak: 0.24, attack: 0.01, decay: 0.07, cutoff: 900 });
    corner.tone('sawtooth', 164, at + cough, { peak: 0.06, attack: 0.01, decay: 0.08, cutoff: 700, slideTo: 122 });
  }
  corner.hiss(at + 2.9, { peak: 0.24, attack: 0.5, decay: 0.8, cutoff: 1200 });
  for (const flash of [3, 3.24, 3.3, 3.62]) corner.hiss(at + flash, { peak: 0.26, decay: 0.02, cutoff: 3600 });
};
