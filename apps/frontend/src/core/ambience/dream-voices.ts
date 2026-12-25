import type { Corner } from '../street-corner';
import { midi } from '../synth';
import type { Voice } from './sound-scene';

function chime({ tone }: Corner, at: number, keys: readonly number[], every: number, peak: number, ring = 0.9) {
  keys.forEach((key, i) => {
    tone('sine', midi(key), at + i * every, { peak, attack: 0.003, decay: ring });
    tone('sine', midi(key) * 3.01, at + i * every, { peak: peak * 0.2, attack: 0.002, decay: ring * 0.4 });
  });
}

function yaps({ tone, hiss }: Corner, at: number, times: readonly number[], pitch: number, peak: number) {
  for (const when of times) {
    tone('sawtooth', pitch, at + when, { peak, attack: 0.008, decay: 0.1, cutoff: 2100, slideTo: pitch * 0.55 });
    hiss(at + when, { peak: peak * 0.7, decay: 0.05, cutoff: 1500 });
  }
}

function splash({ hiss, tone }: Corner, at: number, peak: number) {
  hiss(at, { peak, attack: 0.02, decay: 0.7, cutoff: 1100 });
  hiss(at + 0.05, { peak: peak * 0.5, attack: 0.05, decay: 1, cutoff: 3600 });
  tone('sine', 210, at, { peak: peak * 0.7, decay: 0.14, slideTo: 90 });
}

export const butterflies: Voice = (corner, at, side) => {
  corner.cross(at, side, 2.8);
  for (let i = 0; i < 24; i++) corner.hiss(at + i * 0.1, { peak: 0.06, attack: 0.02, decay: 0.05, cutoff: 5200 });
  chime(corner, at + 0.3, [88, 91, 95, 93, 98], 0.42, 0.06);
};

export const picnicCork: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.tone('sawtooth', 320, at, { peak: 0.06, attack: 0.3, decay: 0.2, cutoff: 1900, slideTo: 540 });
  corner.tone('sine', 260, at + 0.6, { peak: 0.7, attack: 0.002, decay: 0.09, slideTo: 720 });
  corner.hiss(at + 0.66, { peak: 0.24, attack: 0.05, decay: 1.7, cutoff: 6200 });
  chime(corner, at + 2, [96, 100], 0.12, 0.09, 0.5);
};

export const poodleWaits: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  yaps(corner, at, [0, 0.2, 0.75], 860, 0.17);
  corner.tone('sine', 940, at + 1.3, { peak: 0.09, attack: 0.15, decay: 0.6, slideTo: 560 });
};

export const cakeStandTurns: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (let i = 0; i < 14; i++) corner.hiss(at + i * 0.13, { peak: 0.1, decay: 0.014, cutoff: 3300 });
  chime(corner, at + 1.9, [91], 0, 0.12, 1.4);
};

export const kissPops: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 1.6);
  for (const [i, when] of [0, 0.5, 1].entries()) {
    hiss(at + when, { peak: 0.13, attack: 0.09, decay: 0.03, cutoff: 3800 });
    tone('sine', 620 + i * 130, at + when + 0.1, { peak: 0.25, attack: 0.003, decay: 0.07, slideTo: 1500 + i * 220 });
  }
};

export const clueFound: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (let i = 0; i < 5; i++) corner.hiss(at + i * 0.4, { peak: 0.24, decay: 0.03, cutoff: 1900 });
  chime(corner, at + 2.1, [79, 84, 88, 91], 0.09, 0.12);
};

export const rollerPasses: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 2.6);
  for (let push = 0; push < 5; push++)
    hiss(at + push * 0.5, {
      peak: 0.34 * Math.sin(((push + 1) / 6) * Math.PI),
      attack: 0.16,
      decay: 0.3,
      cutoff: 1700,
    });
  tone('sawtooth', 210, at, { peak: 0.04, attack: 1.2, decay: 1.4, cutoff: 700, slideTo: 170 });
};

export const candyTrain: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 3.4);
  for (const [when, length] of [
    [0, 0.22],
    [0.34, 0.22],
    [0.68, 0.8],
  ]) {
    for (const key of [79, 83, 86])
      tone('triangle', midi(key), at + when, { peak: 0.1, attack: 0.03, decay: length, cutoff: 2400 });
  }
  for (let i = 0; i < 12; i++) hiss(at + 1.5 + i * 0.17, { peak: i % 4 ? 0.14 : 0.24, decay: 0.09, cutoff: 1400 });
};

export const bellhop: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  chime(corner, at, [93, 93], 0.28, 0.17, 1.1);
  for (let i = 0; i < 12; i++) corner.hiss(at + 1 + i * 0.14, { peak: 0.17, decay: 0.05, cutoff: 760 });
};

export const scoopDrops: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sine', 1300, at, { peak: 0.12, attack: 0.02, decay: 0.55, slideTo: 330 });
  hiss(at + 0.6, { peak: 0.45, decay: 0.12, cutoff: 700 });
  tone('sine', 190, at + 0.6, { peak: 0.4, decay: 0.1, slideTo: 90 });
  for (const [i, pitch] of [440, 392, 330].entries())
    tone('triangle', pitch, at + 1.2 + i * 0.3, { peak: 0.13, attack: 0.03, decay: 0.24, slideTo: pitch * 0.94 });
};

export const swansGossip: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 6; i++) {
    const pitch = i % 2 ? 420 : 320;
    tone('square', pitch * (0.95 + random() * 0.1), at + i * 0.36, {
      peak: 0.06,
      attack: 0.02,
      decay: 0.16,
      cutoff: 1500,
      slideTo: pitch * 0.84,
    });
  }
};

export const highHeels: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 3.2);
  for (let i = 0; i < 9; i++) {
    const near = Math.sin(((i + 1) / 10) * Math.PI);
    hiss(at + i * 0.36, { peak: 0.36 * near, decay: 0.018, cutoff: 2700 });
    tone('triangle', 720, at + i * 0.36, { peak: 0.17 * near, decay: 0.03, slideTo: 420 });
  }
};

export const starShoeTwinkles: Voice = (corner, at, side) => {
  corner.cross(at, side, 1.4);
  chime(corner, at, [84, 88, 91, 96, 100, 103], 0.075, 0.09, 1.2);
};

export const bubbleTea: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.13, attack: 0.3, decay: 0.6, cutoff: 1500 });
  for (let i = 0; i < 9; i++) {
    const pitch = 260 + random() * 320;
    tone('sine', pitch, at + 0.8 + i * 0.16, { peak: 0.26, attack: 0.004, decay: 0.05, slideTo: pitch * 2.2 });
  }
  tone('sawtooth', 130, at + 2.4, { peak: 0.08, attack: 0.03, decay: 0.5, cutoff: 900, slideTo: 96 });
};

export const fanOpens: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.8);
  for (let i = 0; i < 16; i++) corner.hiss(at + i * 0.03, { peak: 0.22, decay: 0.014, cutoff: 2200 + i * 130 });
  chime(corner, at + 0.7, [86, 91, 93], 0.16, 0.08);
};

export const perfumePuffs: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const when of [0, 0.45, 1.1]) {
    tone('sine', 300, at + when, { peak: 0.1, attack: 0.01, decay: 0.06, slideTo: 200 });
    hiss(at + when + 0.04, { peak: 0.3, attack: 0.03, decay: 0.26, cutoff: 6400 });
  }
};

export const dreamHouseLift: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.tone('triangle', 196, at, { peak: 0.12, attack: 0.3, decay: 1.4, cutoff: 900, slideTo: 392 });
  chime(corner, at + 1.8, [84, 79], 0.24, 0.14);
  corner.hiss(at + 2.4, { peak: 0.2, attack: 0.1, decay: 0.3, cutoff: 1900 });
};

export const flamingosBicker: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 9; i++) {
    const pitch = 240 + random() * 130;
    tone('sawtooth', pitch, at + i * 0.2 + random() * 0.08, {
      peak: 0.1,
      attack: 0.012,
      decay: 0.11,
      cutoff: 1250,
      slideTo: pitch * 0.75,
    });
  }
};

export const flamingoOnThePiano: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const [i, key] of [60, 64, 67, 72, 73].entries())
    corner.tone('triangle', midi(key), at + i * 0.34, { peak: 0.24, attack: 0.004, decay: 0.6, cutoff: 2400 });
  corner.tone('sawtooth', 300, at + 2.1, { peak: 0.1, attack: 0.01, decay: 0.16, cutoff: 1300, slideTo: 210 });
};

export const camerasClick: Voice = ({ hiss, tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 11; i++) {
    const when = at + random() * 2.4;
    hiss(when, { peak: 0.3, decay: 0.02, cutoff: 3400 });
    hiss(when + 0.06, { peak: 0.2, decay: 0.03, cutoff: 2500 });
  }
  tone('sine', 2400, at + 2.6, { peak: 0.04, attack: 0.5, decay: 0.4, slideTo: 5200 });
};

export const popcornPops: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 26; i++) {
    const when = at + 3.2 * (i / 26) ** 0.7 + random() * 0.05;
    hiss(when, { peak: 0.2 + random() * 0.14, decay: 0.018, cutoff: 1600 + random() * 1500 });
    tone('sine', 420 + random() * 380, when, { peak: 0.13, decay: 0.03, slideTo: 200 });
  }
};

export const andAction: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.7, decay: 0.05, cutoff: 1500 });
  tone('triangle', 520, at, { peak: 0.3, decay: 0.05, slideTo: 260 });
  for (const [when, key, length] of [
    [0.6, 67, 0.16],
    [0.8, 67, 0.16],
    [1, 72, 0.2],
    [1.25, 76, 0.24],
    [1.55, 79, 1.1],
  ])
    for (const interval of [0, 4, 7])
      tone('sawtooth', midi(key + interval), at + when, { peak: 0.055, attack: 0.02, decay: length, cutoff: 2300 });
};

export const shyClam: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.tone('sawtooth', 160, at, { peak: 0.09, attack: 0.4, decay: 0.5, cutoff: 900, slideTo: 260 });
  chime(corner, at + 1, [95, 98, 102], 0.13, 0.09, 1.3);
  corner.hiss(at + 2.7, { peak: 0.5, decay: 0.04, cutoff: 900 });
  corner.tone('sine', 200, at + 2.7, { peak: 0.5, decay: 0.09, slideTo: 90 });
};

export const lagoonSplash: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  splash(corner, at, 0.4);
  for (let i = 0; i < 10; i++) {
    const pitch = 500 + corner.random() * 700;
    corner.tone('sine', pitch, at + 0.9 + i * 0.13, { peak: 0.11, attack: 0.004, decay: 0.06, slideTo: pitch * 1.8 });
  }
};

export const royalCarriage: Voice = (corner, at, side) => {
  corner.cross(at, side, 3.6);
  for (let i = 0; i < 18; i++) {
    const near = Math.sin(((i + 1) / 19) * Math.PI);
    corner.tone('triangle', i % 2 ? 470 : 610, at + i * 0.19, { peak: 0.26 * near, decay: 0.045, slideTo: 250 });
    corner.hiss(at + i * 0.19, { peak: 0.13 * near, decay: 0.025, cutoff: 1700 });
    if (i % 3 === 0) corner.tone('sine', 2900, at + i * 0.19, { peak: 0.04 * near, attack: 0.002, decay: 0.2 });
  }
};

export const corgisComplain: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  yaps(corner, at, [0, 0.27], 410, 0.22);
  yaps(corner, at, [0.66, 0.82, 1.1], 520, 0.18);
  corner.tone('sawtooth', 170, at + 1.6, { peak: 0.08, attack: 0.1, decay: 0.4, cutoff: 700, slideTo: 130 });
};

export const palaceFanfare: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, key, length] of [
    [0, 70, 0.17],
    [0.2, 70, 0.1],
    [0.32, 70, 0.1],
    [0.45, 74, 0.26],
    [0.8, 77, 0.26],
    [1.15, 82, 1.3],
  ])
    for (const interval of [0, -5, -8])
      tone('sawtooth', midi(key + interval), at + when, { peak: 0.06, attack: 0.018, decay: length, cutoff: 2500 });
};

export const penguinsParade: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 3);
  for (let i = 0; i < 14; i++) hiss(at + i * 0.2, { peak: 0.2, decay: 0.035, cutoff: 1100 + (i % 2) * 500 });
  for (const when of [0.7, 1.7, 1.95])
    tone('sawtooth', 340, at + when, { peak: 0.09, attack: 0.03, decay: 0.22, cutoff: 1500, slideTo: 270 });
};

export const rubberDuck: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const when of [0, 0.42, 0.62]) {
    corner.tone('square', 720, at + when, { peak: 0.09, attack: 0.02, decay: 0.09, cutoff: 2600, slideTo: 1080 });
    corner.tone('square', 960, at + when + 0.12, { peak: 0.06, attack: 0.01, decay: 0.07, cutoff: 2400, slideTo: 600 });
  }
  splash(corner, at + 1.2, 0.2);
};

export const heartClock: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  chime(corner, at, [88, 84, 86, 79], 0.42, 0.14, 1.6);
  chime(corner, at + 2, [79, 86, 88, 84], 0.42, 0.14, 1.6);
};

export const lidoDive: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const [i, when] of [0, 0.32, 0.58, 0.78].entries())
    corner.tone('triangle', 150, at + when, { peak: 0.3 - i * 0.04, decay: 0.12, slideTo: 210 });
  corner.tone('sine', 500, at + 1, { peak: 0.08, attack: 0.1, decay: 0.55, slideTo: 1200 });
  splash(corner, at + 1.75, 0.5);
};

export const yachtBell: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  chime(corner, at, [83, 83], 0.3, 0.16, 1.5);
  corner.hiss(at + 1.1, { peak: 0.3, attack: 0.4, decay: 0.9, cutoff: 900 });
  for (let i = 0; i < 7; i++) corner.hiss(at + 1.3 + i * 0.19, { peak: 0.13, decay: 0.05, cutoff: 2300 });
};

export const towerHarp: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 1.8);
  for (const [i, key] of [62, 66, 69, 73, 74, 78, 81, 85, 86, 90, 93].entries())
    tone('triangle', midi(key), at + i * 0.09, { peak: 0.11, attack: 0.004, decay: 1.5, cutoff: 4200 });
};

export const pennantsFlap: Voice = ({ hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 17; i++)
    hiss(at + i * 0.14 + random() * 0.05, { peak: 0.16 + random() * 0.14, attack: 0.02, decay: 0.05, cutoff: 1150 });
};

export const weddingPeal: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [i, key] of [86, 85, 83, 81, 79, 78, 76, 74, 86, 83, 79, 74].entries())
    for (const [ratio, share] of [
      [0.5, 0.5],
      [1, 1],
      [1.19, 0.35],
      [2.01, 0.3],
    ])
      tone('sine', midi(key) * ratio * 0.5, at + i * 0.25, { peak: 0.1 * share, attack: 0.004, decay: 1.4 });
};

export const riceThrown: Voice = ({ hiss, tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 36; i++) hiss(at + random() * 1.1, { peak: 0.1, decay: 0.012, cutoff: 5200 });
  for (let i = 0; i < 6; i++) {
    const pitch = 420 + random() * 320;
    tone('sawtooth', pitch, at + 0.8 + i * 0.13, {
      peak: 0.05,
      attack: 0.1,
      decay: 0.4,
      cutoff: 1500,
      slideTo: pitch * 1.4,
    });
  }
};

export const piggyBankFed: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sine', 3300, at, { peak: 0.13, attack: 0.001, decay: 0.35 });
  for (const [i, when] of [0.4, 0.5, 0.58].entries())
    tone('sine', 2500 - i * 240, at + when, { peak: 0.1, attack: 0.001, decay: 0.16 });
  for (const when of [1.1, 1.36]) {
    tone('sawtooth', 190, at + when, { peak: 0.24, attack: 0.02, decay: 0.15, cutoff: 760, slideTo: 270 });
    hiss(at + when, { peak: 0.24, attack: 0.02, decay: 0.12, cutoff: 900 });
  }
  tone('sawtooth', 520, at + 1.75, { peak: 0.08, attack: 0.03, decay: 0.4, cutoff: 1900, slideTo: 1050 });
};

export const tillRings: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (let i = 0; i < 9; i++) corner.hiss(at + i * 0.11, { peak: 0.2, decay: 0.02, cutoff: 2400 });
  chime(corner, at + 1.1, [98, 103], 0.07, 0.14, 1.2);
  corner.hiss(at + 1.2, { peak: 0.36, decay: 0.09, cutoff: 760 });
};

export const seagulls: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 3.4);
  for (const [when, cries] of [
    [0, 3],
    [1.7, 4],
  ])
    for (let i = 0; i < cries; i++) {
      const pitch = 1250 + random() * 260;
      tone('sawtooth', pitch, at + when + i * 0.3, {
        peak: 0.055,
        attack: 0.05,
        decay: 0.2,
        cutoff: 2700,
        slideTo: pitch * 0.68,
      });
    }
};

export const seasidePlane: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 4.4);
  tone('sawtooth', 98, at, { peak: 0.26, attack: 2, decay: 2.6, cutoff: 420, slideTo: 82 });
  tone('sawtooth', 147, at, { peak: 0.12, attack: 2, decay: 2.4, cutoff: 560, slideTo: 122 });
  hiss(at + 0.6, { peak: 0.13, attack: 1.4, decay: 1.8, cutoff: 1500 });
};

export const eagerSuitcase: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 2.2);
  for (let i = 0; i < 12; i++) {
    hiss(at + i * 0.17, { peak: 0.24, decay: 0.03, cutoff: 900 });
    if (i % 3 === 0) tone('sine', 520 + i * 46, at + i * 0.17, { peak: 0.13, decay: 0.09, slideTo: 760 + i * 46 });
  }
};

export const bagPuppy: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.hiss(at, { peak: 0.12, attack: 0.2, decay: 0.2, cutoff: 4200 });
  yaps(corner, at, [0.6, 0.8, 1.4], 1080, 0.13);
};

export const lipstickTwists: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (let i = 0; i < 9; i++) corner.hiss(at + i * 0.09, { peak: 0.13, decay: 0.016, cutoff: 2900 });
  corner.tone('sine', 330, at, { peak: 0.09, attack: 0.3, decay: 0.7, slideTo: 990 });
  chime(corner, at + 1.2, [96], 0, 0.11, 0.9);
};

export const partyCheers: Voice = ({ hiss, tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.34, attack: 0.5, decay: 1.8, cutoff: 1100 });
  for (let i = 0; i < 8; i++) {
    const pitch = 330 + random() * 380;
    tone('sawtooth', pitch, at + random() * 0.9, {
      peak: 0.045,
      attack: 0.15,
      decay: 0.6,
      cutoff: 1700,
      slideTo: pitch * 1.45,
    });
  }
};

export const teapotPours: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.hiss(at, { peak: 0.2, attack: 0.3, decay: 2.2, cutoff: 1900 });
  for (let i = 0; i < 16; i++)
    corner.tone('sine', 300 + i * 42, at + 0.1 + i * 0.13, {
      peak: 0.13,
      attack: 0.004,
      decay: 0.07,
      slideTo: 520 + i * 42,
    });
  chime(corner, at + 2.7, [98, 98, 101], 0.17, 0.09, 0.6);
};

export const lidRattles: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 13; i++)
    tone('triangle', 1500 + random() * 380, at + i * 0.1, { peak: 0.1, attack: 0.002, decay: 0.06 });
  hiss(at + 0.2, { peak: 0.2, attack: 0.5, decay: 1.4, cutoff: 4600 });
  tone('sine', 1250, at + 1.2, { peak: 0.09, attack: 0.5, decay: 0.8, slideTo: 1900 });
};
