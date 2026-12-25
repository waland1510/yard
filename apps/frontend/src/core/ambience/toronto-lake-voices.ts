import { babble, clapping } from './capitol-parts';
import type { Voice } from './sound-scene';
import { honk, squeal } from './toronto-parts';

export const loonCalls: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [late, lift, peak] of [
    [0, 1, 0.13],
    [2.3, 1.06, 0.05],
  ]) {
    const call = at + late;
    tone('sine', 520 * lift, call, { peak, attack: 0.18, decay: 0.42, slideTo: 545 * lift });
    tone('sine', 790 * lift, call + 0.48, { peak: peak * 1.1, attack: 0.05, decay: 0.95, slideTo: 762 * lift });
    tone('sine', 1580 * lift, call + 0.48, { peak: peak * 0.14, attack: 0.05, decay: 0.7, slideTo: 1524 * lift });
    tone('sine', 548 * lift, call + 1.28, { peak: peak * 0.8, attack: 0.08, decay: 0.8, slideTo: 512 * lift });
  }
};

export const geeseTakeOff: Voice = (corner, at, side) => {
  corner.cross(at, side, 4.4);
  for (const when of [0, 0.2, 0.62]) honk(corner, at + when, 0.13, 300);
  for (let beat = 0; beat < 22; beat++)
    corner.hiss(at + 0.9 + beat * 0.11, {
      peak: 0.26 * Math.sin(((beat + 1) / 23) * Math.PI),
      attack: 0.03,
      decay: 0.07,
      cutoff: beat % 2 ? 620 : 820,
    });
  for (let slap = 0; slap < 6; slap++) corner.hiss(at + 0.9 + slap * 0.17, { peak: 0.2, decay: 0.08, cutoff: 1700 });
  for (const [i, when] of [1.5, 1.9, 2.15, 2.7, 3.2].entries())
    honk(corner, at + when, 0.12 - i * 0.012, i % 2 ? 372 : 330);
};

export const ferryCalls: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [pitch, share] of [
    [116, 1],
    [174.6, 0.6],
    [116.9, 0.6],
  ]) {
    tone('sawtooth', pitch, at, { peak: 0.26 * share, attack: 0.12, decay: 1.9, cutoff: 480 });
    tone('sawtooth', pitch, at + 1.05, { peak: 0.04 * share, attack: 0.3, decay: 1.9, cutoff: 300 });
  }
  for (const wash of [1.6, 2.6, 3.4]) hiss(at + wash, { peak: 0.2, attack: 0.4, decay: 0.7, cutoff: 700 });
};

export const swanBoatPedals: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 4);
  for (let turn = 0; turn < 7; turn++) {
    const push = at + turn * 0.56;
    tone('sawtooth', 430 + random() * 50, push, { peak: 0.06, attack: 0.09, decay: 0.12, cutoff: 1500, slideTo: 560 });
    tone('triangle', 260, push + 0.26, { peak: 0.16, decay: 0.05, slideTo: 190 });
    hiss(push + 0.1, { peak: 0.24, attack: 0.1, decay: 0.24, cutoff: 1000 });
  }
};

export const mastsClink: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.2, attack: 1.6, decay: 2.4, cutoff: 420 });
  for (let i = 0; i < 16; i++) {
    const when = at + i * 0.23 + random() * 0.12;
    const pitch = [1640, 1910, 1445][i % 3];
    tone('triangle', pitch, when, { peak: 0.07 * (0.5 + random() * 0.5), attack: 0.002, decay: 0.24 });
    tone('sine', pitch * 2.4, when, { peak: 0.02, attack: 0.002, decay: 0.12 });
  }
};

export const skatersPass: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 3.8);
  for (let stroke = 0; stroke < 8; stroke++) {
    const near = Math.sin(((stroke + 1) / 9) * Math.PI);
    hiss(at + stroke * 0.44, { peak: 0.3 * near, attack: 0.05, decay: 0.32, cutoff: stroke % 2 ? 4300 : 3500 });
    hiss(at + stroke * 0.44, { peak: 0.2 * near, decay: 0.03, cutoff: 1900 });
  }
  hiss(at + 3.55, { peak: 0.3, attack: 0.03, decay: 0.5, cutoff: 5200 });
  tone('triangle', 620, at + 3.55, { peak: 0.03, attack: 0.05, decay: 0.25, slideTo: 840 });
};

export const puckHitsBoards: Voice = (corner, at, side) => {
  const { tone, hiss, cross } = corner;
  cross(at, side, 0.1);
  for (const [when, peak] of [
    [0, 0.2],
    [0.5, 0.24],
    [0.94, 0.22],
    [1.7, 0.44],
  ]) {
    tone('triangle', 560, at + when, { peak, decay: 0.05, slideTo: 380 });
    hiss(at + when, { peak: peak * 0.8, decay: 0.03, cutoff: 2200 });
  }
  hiss(at + 1.72, { peak: 0.14, attack: 0.2, decay: 0.06, cutoff: 4600 });
  tone('sine', 128, at + 1.98, { peak: 0.75, decay: 0.24, slideTo: 60 });
  hiss(at + 1.98, { peak: 0.45, decay: 0.14, cutoff: 700 });
  for (let echo = 0; echo < 3; echo++)
    hiss(at + 2.1 + echo * 0.09, { peak: 0.14 / (echo + 1), decay: 0.05, cutoff: 1100 });
  babble(corner, at + 2.5, 240, [5, 3, 0], { peak: 0.07, every: 0.26, cutoff: 900 });
  clapping(corner, at + 3.3, 0.8, 0.09);
};

export const iceMachinePasses: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 4.3);
  tone('sawtooth', 64, at, { peak: 0.13, attack: 1.9, decay: 2.4, cutoff: 420, slideTo: 58 });
  tone('triangle', 388, at, { peak: 0.05, attack: 1.9, decay: 2.3, slideTo: 352 });
  hiss(at, { peak: 0.24, attack: 2, decay: 2.3, cutoff: 3800 });
  for (const toot of [1.5, 1.72])
    for (const pitch of [523, 659])
      tone('square', pitch, at + toot, { peak: 0.06, attack: 0.01, decay: 0.12, cutoff: 1900 });
};

export const whaleSings: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, from, to, length, peak] of [
    [0, 118, 176, 1.5, 0.24],
    [1.5, 190, 132, 1.3, 0.2],
    [2.9, 150, 262, 0.9, 0.12],
    [3.7, 250, 104, 1.1, 0.1],
  ]) {
    tone('triangle', from, at + when, { peak, attack: length * 0.35, decay: length * 0.75, cutoff: 700, slideTo: to });
    tone('sine', from * 2.02, at + when + 0.06, {
      peak: peak * 0.3,
      attack: length * 0.35,
      decay: length * 0.75,
      slideTo: to * 2.02,
    });
  }
};

export const crystalSettles: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.tone('sine', 72, at, { peak: 0.3, attack: 0.02, decay: 0.7, slideTo: 54 });
  squeal(corner, at + 0.15, 0.7, 0.014, 1750);
  for (const [i, pitch] of [3140, 2490, 3730, 2090, 2960].entries()) {
    corner.tone('sine', pitch, at + 0.9 + i * 0.31, { peak: 0.07, attack: 0.002, decay: 0.9 });
    corner.tone('sine', pitch * 1.503, at + 0.9 + i * 0.31, { peak: 0.024, attack: 0.002, decay: 0.4 });
  }
};
