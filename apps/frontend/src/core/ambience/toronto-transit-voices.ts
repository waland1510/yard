import { midi } from '../synth';
import type { Voice } from './sound-scene';
import { announce, blinker, carHorn, chitter, DOOR_CHIME, doorChime, gong, squeal } from './toronto-parts';

export const tailInTheDoors: Voice = (corner, at, side) => {
  const { tone, hiss, cross } = corner;
  cross(at, side, 0.1);
  for (const [attempt, from] of [0, 1.9].entries()) {
    doorChime(corner, at + from, 0.09, { every: 0.2 - attempt * 0.05 });
    hiss(at + from + 0.7, { peak: 0.2, attack: 0.34, decay: 0.08, cutoff: 1800 });
    tone('sine', 120, at + from + 1.08, { peak: 0.4, decay: 0.12, slideTo: 58 });
    hiss(at + from + 1.08, { peak: 0.22, decay: 0.05, cutoff: 800 });
  }
  chitter(corner, at + 1.24, 8, 0.07);
  hiss(at + 3.3, { peak: 0.2, attack: 0.05, decay: 0.5, cutoff: 3400 });
  chitter(corner, at + 3.7, 12, 0.08);
};

export const streetcarWaits: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.hiss(at, { peak: 0.2, attack: 0.4, decay: 4, cutoff: 260 });
  blinker(corner, at, 12, 0.09);
  for (const clang of [0.9, 2.1, 2.34, 2.58]) gong(corner, at + clang, 0.12);
  carHorn(corner, at + 3.3, 0.16, 0.055);
};

export const streetcarTakesTheCurve: Voice = (corner, at, side) => {
  corner.cross(at, side, 4.2);
  corner.hiss(at, { peak: 0.22, attack: 1.8, decay: 2.4, cutoff: 220 });
  corner.tone('sawtooth', 74, at, { peak: 0.1, attack: 1.8, decay: 2.2, cutoff: 380, slideTo: 60 });
  gong(corner, at + 0.25, 0.12);
  squeal(corner, at + 0.9, 1.5, 0.05, 2180);
  squeal(corner, at + 2.2, 1.2, 0.04, 2560);
  for (const joint of [0.7, 0.82, 1.9, 2.02, 3.3, 3.42])
    corner.hiss(at + joint, { peak: 0.24, decay: 0.035, cutoff: 900 });
};

export const trainLeavesWithout: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (let step = 0; step < 8; step++) {
    hiss(at + step * 0.21, { peak: 0.24, decay: 0.035, cutoff: 1500 });
    tone('sine', 180, at + step * 0.21, { peak: 0.2, decay: 0.05, slideTo: 100 });
  }
  hiss(at + 1.5, { peak: 0.24, attack: 0.14, decay: 0.06, cutoff: 1900 });
  tone('sine', 110, at + 1.66, { peak: 0.5, decay: 0.14, slideTo: 50 });
  tone('sawtooth', 82, at + 1.9, { peak: 0.13, attack: 1, decay: 1.9, cutoff: 760, slideTo: 262 });
  hiss(at + 1.9, { peak: 0.36, attack: 1.1, decay: 1.9, cutoff: 240 });
  let joint = 2.3;
  for (let gap = 0.5; joint < 4.4; gap *= 0.84) {
    for (const wheel of [0, 0.08]) hiss(at + joint + wheel, { peak: 0.2, decay: 0.03, cutoff: 1000 });
    joint += gap;
  }
  hiss(at + 4.2, { peak: 0.13, attack: 0.18, decay: 0.45, cutoff: 1100 });
};

export const speakerGivesUp: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  DOOR_CHIME.slice(0, 2).forEach((key, i) => {
    corner.tone('triangle', midi(key), at + i * 0.3, { peak: 0.1, attack: 0.008, decay: 0.6, cutoff: 2600 });
  });
  announce(corner, at + 0.95, 152, [0, 2, 0, null, 0, 3, 2, 0, 4, 5], { peak: 0.13 });
  corner.tone('sawtooth', 210, at + 2.85, { peak: 0.13, attack: 0.02, decay: 0.8, cutoff: 760, slideTo: 38 });
  corner.hiss(at + 3.75, { peak: 0.3, decay: 0.05, cutoff: 1500 });
};

export const boardChanges: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let row = 0; row < 3; row++)
    for (let flap = 0; flap < 14; flap++)
      hiss(at + row * 0.85 + flap * 0.05 + random() * 0.015, {
        peak: 0.24 - flap * 0.008,
        decay: 0.018,
        cutoff: 2100 + ((flap * 5) % 4) * 420,
      });
  for (const key of [67, 67]) tone('sine', midi(key), at + 2.75, { peak: 0.07, attack: 0.01, decay: 0.7 });
};

export const jackhammer: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [from, length] of [
    [0, 1.1],
    [1.5, 0.5],
    [2.5, 1.6],
  ]) {
    tone('sawtooth', 21, at + from, { peak: 0.34, attack: 0.03, decay: length * 1.6, cutoff: 1500 });
    tone('square', 21, at + from, { peak: 0.15, attack: 0.03, decay: length * 1.6, cutoff: 420 });
    hiss(at + from, { peak: 0.1, attack: 0.05, decay: length * 1.5, cutoff: 2600 });
    tone('triangle', 1140, at + from, { peak: 0.03, attack: 0.05, decay: length });
  }
};

export const truckReverses: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sawtooth', 46, at, { peak: 0.24, attack: 0.3, decay: 3.6, cutoff: 260 });
  for (let i = 0; i < 6; i++)
    tone('square', 1180, at + 0.2 + i * 0.52, { peak: 0.035, attack: 0.008, decay: 0.28, cutoff: 2600 });
  hiss(at + 3.2, { peak: 0.4, decay: 0.16, cutoff: 900 });
  tone('triangle', 240, at + 3.2, { peak: 0.3, decay: 0.16, slideTo: 90 });
  hiss(at + 3.6, { peak: 0.3, attack: 0.03, decay: 0.55, cutoff: 4200 });
};

export const cyclistsRing: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, pitch, peak] of [
    [0, 2480, 0.1],
    [0.12, 2480, 0.1],
    [1.2, 2090, 0.08],
    [1.33, 2090, 0.08],
    [1.46, 2090, 0.08],
    [2.4, 2860, 0.1],
    [2.5, 2860, 0.1],
    [2.6, 2860, 0.1],
    [2.7, 2860, 0.1],
    [2.8, 2860, 0.1],
  ]) {
    tone('sine', pitch, at + when, { peak, attack: 0.002, decay: 0.34 });
    tone('sine', pitch * 1.51, at + when, { peak: peak * 0.5, attack: 0.002, decay: 0.2 });
  }
};

export const bridgeStaysUp: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 9; i++) {
    tone('triangle', 1046, at + i * 0.34, { peak: 0.13, attack: 0.002, decay: 0.26 });
    tone('sine', 2760, at + i * 0.34, { peak: 0.045, attack: 0.002, decay: 0.12 });
  }
  tone('sawtooth', 62, at + 0.4, { peak: 0.2, attack: 0.5, decay: 2.4, cutoff: 320, slideTo: 78 });
  tone('sine', 88, at + 3.3, { peak: 0.6, decay: 0.3, slideTo: 40 });
  hiss(at + 3.3, { peak: 0.3, decay: 0.12, cutoff: 600 });
  tone('sawtooth', 310, at + 3.6, { peak: 0.05, attack: 0.5, decay: 0.4, cutoff: 1500, slideTo: 250 });
};
