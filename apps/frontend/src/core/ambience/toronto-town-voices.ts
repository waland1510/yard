import { midi } from '../synth';
import { babble, blare, cheer, clapping, ding } from './capitol-parts';
import type { Voice } from './sound-scene';
import { announce, chitter } from './toronto-parts';

export const raccoonsDisagree: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const [when, notes, peak] of [
    [0, 9, 0.09],
    [0.8, 6, 0.06],
    [1.35, 14, 0.1],
    [2.5, 5, 0.06],
  ])
    chitter(corner, at + when, notes, peak);
  for (const rustle of [0.3, 1.2, 2.3, 2.95])
    corner.hiss(at + rustle, { peak: 0.2, attack: 0.05, decay: 0.16, cutoff: 3200 });
};

export const capybarasMutter: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let click = 0; click < 14; click++)
    tone('triangle', 330 + random() * 50, at + click * 0.09, { peak: 0.24, attack: 0.004, decay: 0.05, slideTo: 210 });
  tone('sine', 1180, at + 1.6, { peak: 0.11, attack: 0.06, decay: 0.28, slideTo: 1620 });
  for (let bite = 0; bite < 6; bite++)
    hiss(at + 2.2 + bite * 0.24, { peak: 0.2, attack: 0.01, decay: 0.05, cutoff: bite % 2 ? 2100 : 2700 });
  tone('sine', 1240, at + 3.8, { peak: 0.08, attack: 0.06, decay: 0.24, slideTo: 1500 });
};

export const everybodyPhotographs: Voice = ({ hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.12, attack: 1, decay: 2, cutoff: 900 });
  for (let i = 0; i < 16; i++) {
    const when = at + random() * 3;
    hiss(when, { peak: 0.24, decay: 0.018, cutoff: 3400 });
    hiss(when + 0.07, { peak: 0.16, decay: 0.026, cutoff: 2500 });
  }
};

export const patioToasts: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.hiss(at, { peak: 0.14, attack: 0.4, decay: 3.4, cutoff: 420 });
  for (const [i, when] of [0.2, 0.31, 0.9, 1.6, 1.68, 1.77].entries())
    ding(corner, at + when, 99 + ((i * 5) % 7), 0.06, 0.5);
  corner.hiss(at + 1.2, { peak: 0.24, decay: 0.05, cutoff: 2600 });
  cheer(corner, at + 1.9, 1.8, 0.2);
};

export const punLands: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const hit of [0, 0.17]) {
    hiss(at + hit, { peak: 0.34, decay: 0.1, cutoff: 1900 });
    tone('triangle', 200, at + hit, { peak: 0.26, decay: 0.08, slideTo: 140 });
  }
  tone('sine', 112, at + 0.42, { peak: 0.6, decay: 0.2, slideTo: 46 });
  hiss(at + 0.42, { peak: 0.24, attack: 0.004, decay: 1.1, cutoff: 6400 });
  for (const [pitch, late] of [
    [196, 0],
    [247, 0.12],
    [165, 0.2],
    [294, 0.05],
  ])
    tone('sawtooth', pitch, at + 1.5 + late, {
      peak: 0.06,
      attack: 0.2,
      decay: 1.1,
      cutoff: 720,
      slideTo: pitch * 0.68,
    });
};

export const bulbGoes: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  tone('sawtooth', 120, at, { peak: 0.08, attack: 1.9, decay: 0.5, cutoff: 1400 });
  tone('square', 240, at, { peak: 0.03, attack: 1.9, decay: 0.4, cutoff: 2200 });
  for (let i = 0; i < 8; i++) hiss(at + 0.9 + random() * 0.9, { peak: 0.2, decay: 0.014, cutoff: 4600 });
  hiss(at + 2, { peak: 0.5, decay: 0.05, cutoff: 3000 });
  tone('sine', 900, at + 2, { peak: 0.2, decay: 0.06, slideTo: 260 });
  for (let i = 0; i < 7; i++)
    tone('sine', 3600 + random() * 2200, at + 2.1 + i * 0.07, { peak: 0.05, attack: 0.002, decay: 0.12 });
};

export const kaleChopped: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [from, cuts, every] of [
    [0, 9, 0.12],
    [1.5, 12, 0.1],
  ])
    for (let i = 0; i < cuts; i++) {
      tone('triangle', 310, at + from + i * every, { peak: 0.2, decay: 0.035, slideTo: 190 });
      hiss(at + from + i * every, { peak: 0.16, decay: 0.03, cutoff: 3000 });
    }
  hiss(at + 2.9, { peak: 0.22, attack: 0.1, decay: 0.4, cutoff: 2400 });
  tone('triangle', 1980, at + 3.5, { peak: 0.09, attack: 0.002, decay: 0.7 });
};

export const fatSpits: Voice = ({ hiss, tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.2, attack: 0.03, decay: 1.4, cutoff: 5200 });
  hiss(at + 0.2, { peak: 0.16, attack: 1.6, decay: 2, cutoff: 4400 });
  hiss(at, { peak: 0.14, attack: 0.08, decay: 2.6, cutoff: 2600 });
  for (let i = 0; i < 24; i++) hiss(at + random() * 3, { peak: 0.24, decay: 0.012, cutoff: 3000 + random() * 3600 });
  for (const scrape of [1.2, 1.5]) hiss(at + scrape, { peak: 0.24, attack: 0.08, decay: 0.07, cutoff: 1900 });
  tone('sine', midi(100), at + 3.4, { peak: 0.1, attack: 0.002, decay: 0.8 });
};

export const bucketDrummer: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  const beat = [2, 0, 1, 1, 0, 1, 2, 0, 2, 1, 0, 1, 3, 3, 3, 0];
  for (let bar = 0; bar < 2; bar++)
    beat.forEach((bucket, i) => {
      if (!bucket) return;
      const when = at + (bar * 16 + i) * 0.115;
      const pitch = [0, 410, 175, 620][bucket];
      tone('triangle', pitch, when, { peak: bucket === 2 ? 0.4 : 0.2, decay: 0.09, slideTo: pitch * 0.6 });
      hiss(when, { peak: 0.13, decay: 0.03, cutoff: bucket === 2 ? 700 : 1700 });
    });
};

export const jinglesClash: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const [i, key] of [74, 78, 81, 79, 86].entries())
    corner.tone('square', midi(key), at + i * 0.17, { peak: 0.04, attack: 0.008, decay: 0.2, cutoff: 2600 });
  for (const [i, key] of [70, 77, 75, 82].entries())
    corner.tone('triangle', midi(key), at + 0.5 + i * 0.24, { peak: 0.12, attack: 0.01, decay: 0.3, cutoff: 3000 });
  babble(corner, at + 1.2, 196, [0, 4, 7, 5, 9, null, 7, 12], { peak: 0.1, every: 0.13, cutoff: 1500 });
  corner.hiss(at + 2.6, { peak: 0.24, decay: 0.06, cutoff: 3600 });
  announce(corner, at + 2.75, 150, [0, 0, -2, 0, -3], { peak: 0.12 });
};

export const oneMorePhotograph: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  babble(corner, at, 260, [4, null, 2, null, 0], { peak: 0.1, every: 0.24, cutoff: 1300 });
  for (const shot of [1.5, 3.1]) {
    corner.hiss(at + shot, { peak: 0.36, decay: 0.022, cutoff: 3400 });
    corner.hiss(at + shot + 0.08, { peak: 0.26, decay: 0.035, cutoff: 2400 });
    corner.tone('sine', 2500, at + shot + 0.25, { peak: 0.03, attack: 0.4, decay: 0.2, slideTo: 5200 });
  }
  babble(corner, at + 2.1, 270, [0, 3, 5, null], { peak: 0.09, every: 0.2, cutoff: 1300 });
  clapping(corner, at + 3.5, 0.9, 0.12);
};

export const barrelRolls: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 3.4);
  for (let turn = 0; turn < 11; turn++) {
    const near = Math.sin(((turn + 1) / 12) * Math.PI);
    tone('sine', turn % 2 ? 98 : 112, at + turn * 0.29, { peak: 0.5 * near, attack: 0.03, decay: 0.2, slideTo: 74 });
    hiss(at + turn * 0.29, { peak: 0.3 * near, attack: 0.03, decay: 0.16, cutoff: 480 });
    hiss(at + turn * 0.29 + 0.1, { peak: 0.16 * near, decay: 0.03, cutoff: 1500 });
  }
  tone('sine', 86, at + 3.4, { peak: 0.6, decay: 0.3, slideTo: 44 });
  for (let drop = 0; drop < 4; drop++)
    tone('sine', 420 + drop * 60, at + 3.8 + drop * 0.17, { peak: 0.1, decay: 0.06, slideTo: 900 });
};

export const clockFacesDisagree: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, key, peak] of [
    [0, 55, 0.16],
    [0.9, 55, 0.16],
    [1.15, 56.4, 0.09],
    [1.8, 55, 0.16],
    [2.45, 53.3, 0.1],
    [3.05, 56.4, 0.08],
  ])
    for (const [ratio, share] of [
      [0.5, 0.5],
      [1, 1],
      [1.19, 0.4],
      [2.01, 0.3],
      [3.02, 0.12],
    ])
      tone('sine', midi(key) * ratio, at + when, { peak: peak * share, attack: 0.006, decay: 1.5 / Math.sqrt(ratio) });
};

export const guardSalutes: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (let step = 0; step < 4; step++) {
    corner.hiss(at + step * 0.42, { peak: 0.4, decay: 0.045, cutoff: 640 });
    corner.tone('sine', 150, at + step * 0.42, { peak: 0.3, decay: 0.06, slideTo: 80 });
  }
  for (const [i, key] of [62, 69, 66, 71.4].entries())
    blare(corner, at + 1.8 + i * 0.22, [key], i === 3 ? 0.7 : 0.18, 0.07);
  chitter(corner, at + 3.4, 12, 0.08);
};
