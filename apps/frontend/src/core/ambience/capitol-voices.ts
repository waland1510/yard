import type { Corner } from '../street-corner';
import type { Voice } from './sound-scene';

function boots({ hiss, tone }: Corner, at: number, steps: number, every: number, peak: number) {
  for (let i = 0; i < steps; i++) {
    const near = Math.sin(((i + 1) / (steps + 1)) * Math.PI);
    hiss(at + i * every, { peak: peak * near, decay: 0.045, cutoff: 620 });
    tone('sine', 150, at + i * every, { peak: peak * 0.6 * near, decay: 0.06, slideTo: 80 });
  }
}

function chime({ tone }: Corner, at: number, pitches: readonly number[], every: number, peak: number, ring = 0.6) {
  pitches.forEach((pitch, i) => {
    tone('sine', pitch, at + i * every, { peak, attack: 0.004, decay: ring });
    tone('sine', pitch * 2.01, at + i * every, { peak: peak * 0.3, attack: 0.004, decay: ring * 0.5 });
  });
}

function crackle({ hiss, random }: Corner, at: number, sparks: number, over: number, peak: number) {
  for (let i = 0; i < sparks; i++)
    hiss(at + random() * over, { peak: peak * (0.5 + random() * 0.5), decay: 0.02, cutoff: 3200 + random() * 2600 });
}

/** One shot for each tribute who has fallen. */
export const cannon: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sine', 92, at, { peak: 0.9, attack: 0.004, decay: 1.5, slideTo: 34 });
  hiss(at, { peak: 0.6, decay: 0.3, cutoff: 260 });
  hiss(at + 0.25, { peak: 0.3, attack: 0.4, decay: 3.2, cutoff: 150 });
};

export const hovercraftPasses: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 4.2);
  tone('sawtooth', 58, at, { peak: 0.3, attack: 2, decay: 2.4, cutoff: 240, slideTo: 46 });
  tone('sine', 232, at, { peak: 0.08, attack: 2, decay: 2.2, slideTo: 196 });
  hiss(at, { peak: 0.4, attack: 2, decay: 2.5, cutoff: 900 });
};

export const sponsorGift: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (let i = 0; i < 5; i++) corner.hiss(at + i * 0.3, { peak: 0.1, attack: 0.1, decay: 0.2, cutoff: 1600 });
  chime(corner, at + 0.4, [1175, 1397, 1760, 1568, 2093], 0.34, 0.12);
  corner.hiss(at + 2.4, { peak: 0.3, decay: 0.06, cutoff: 700 });
};

/** A call, and the trees giving it back a little higher and a little late. */
export const songbirdsAnswer: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  const call = [
    [1320, 1480, 0.18],
    [1480, 1760, 0.22],
    [1980, 1560, 0.3],
    [1560, 1245, 0.34],
    [1245, 1320, 0.2],
  ] as const;
  for (const [echo, late, lift, peak] of [
    [0, 0, 1, 0.16],
    [1, 1.7, 1.5, 0.08],
    [2, 2.9 + random() * 0.3, 2, 0.05],
  ]) {
    let when = at + late;
    for (const [from, to, length] of call) {
      tone('sine', from * lift, when, { peak, attack: 0.02, decay: length * (echo ? 0.8 : 1), slideTo: to * lift });
      when += length * (echo ? 0.82 : 1) + 0.03;
    }
  }
};

export const patrolMarches: Voice = (corner, at, side) => {
  corner.cross(at, side, 4.2);
  boots(corner, at, 9, 0.5, 0.6);
  for (let i = 0; i < 9; i += 2) corner.tone('triangle', 2100, at + i * 0.5 + 0.04, { peak: 0.05, decay: 0.03 });
};

export const broadcastBegins: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.hiss(at, { peak: 0.24, decay: 0.16, cutoff: 5200 });
  chime(corner, at + 0.3, [784, 988, 1175], 0.42, 0.17, 0.9);
  corner.tone('sawtooth', 98, at + 1.7, { peak: 0.14, attack: 0.3, decay: 1.6, cutoff: 500 });
  corner.tone('sawtooth', 147, at + 1.7, { peak: 0.1, attack: 0.3, decay: 1.6, cutoff: 600 });
};

export const crowdRoars: Voice = ({ hiss, tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.5, attack: 1.3, decay: 2.6, cutoff: 1100 });
  hiss(at + 0.3, { peak: 0.26, attack: 1.2, decay: 2.2, cutoff: 2600 });
  for (let i = 0; i < 4; i++) {
    const pitch = 1900 + random() * 900;
    tone('sine', pitch, at + 1 + random() * 1.6, { peak: 0.05, attack: 0.05, decay: 0.3, slideTo: pitch * 1.3 });
  }
};

export const torchFlares: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.hiss(at, { peak: 0.5, attack: 0.25, decay: 1.1, cutoff: 520 });
  corner.hiss(at + 0.1, { peak: 0.2, attack: 0.2, decay: 0.7, cutoff: 2200 });
  crackle(corner, at + 0.5, 14, 2.6, 0.2);
};

export const arrowStrikes: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.5);
  tone('triangle', 196, at, { peak: 0.2, attack: 0.002, decay: 0.22, slideTo: 150 });
  hiss(at + 0.02, { peak: 0.3, attack: 0.3, decay: 0.12, cutoff: 5200 });
  tone('triangle', 118, at + 0.46, { peak: 0.55, decay: 0.1, slideTo: 70 });
  hiss(at + 0.46, { peak: 0.4, decay: 0.05, cutoff: 900 });
  tone('sine', 310, at + 0.5, { peak: 0.08, attack: 0.01, decay: 0.5, slideTo: 290 });
};

export const trainGlides: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 3.6);
  tone('sine', 420, at, { peak: 0.14, attack: 1.6, decay: 2.2, slideTo: 880 });
  tone('sine', 632, at, { peak: 0.07, attack: 1.6, decay: 2.2, slideTo: 1320 });
  hiss(at, { peak: 0.55, attack: 1.7, decay: 2, cutoff: 1900 });
  hiss(at + 1.6, { peak: 0.2, decay: 0.5, cutoff: 5200 });
};

export const countdown: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (let second = 0; second < 4; second++) {
    tone('square', 660, at + second, { peak: 0.09, decay: 0.07, cutoff: 2400 });
    hiss(at + second, { peak: 0.1, decay: 0.02, cutoff: 3000 });
  }
  tone('square', 990, at + 4, { peak: 0.12, attack: 0.01, decay: 0.6, cutoff: 3000 });
};

export const forceField: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.tone('sawtooth', 55, at, { peak: 0.3, attack: 0.6, decay: 2.8, cutoff: 300 });
  corner.tone('sawtooth', 110.6, at, { peak: 0.16, attack: 0.6, decay: 2.8, cutoff: 420 });
  corner.tone('sine', 1640, at + 1.2, { peak: 0.1, attack: 0.002, decay: 0.25, slideTo: 420 });
  crackle(corner, at + 1.2, 10, 0.5, 0.3);
};

export const waspsSwarm: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 3.4);
  for (let i = 0; i < 26; i++) {
    const near = Math.sin(((i + 1) / 27) * Math.PI);
    const pitch = 178 + random() * 60;
    tone('sawtooth', pitch, at + i * 0.13, {
      peak: 0.11 * near,
      attack: 0.03,
      decay: 0.16,
      cutoff: 1300,
      slideTo: pitch * (0.92 + random() * 0.16),
    });
  }
};

export const tridentThrown: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.9);
  hiss(at, { peak: 0.3, attack: 0.5, decay: 0.2, cutoff: 2600 });
  hiss(at + 0.8, { peak: 0.7, decay: 0.5, cutoff: 800 });
  hiss(at + 0.86, { peak: 0.3, decay: 0.9, cutoff: 3000 });
  for (let i = 0; i < 7; i++) {
    const pitch = 640 + random() * 700;
    tone('sine', pitch, at + 1.3 + i * 0.16 + random() * 0.05, { peak: 0.08, decay: 0.05, slideTo: pitch * 1.6 });
  }
};

export const netsHauled: Voice = ({ hiss, tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let pull = 0; pull < 3; pull++) {
    hiss(at + pull * 1.3, { peak: 0.35, attack: 0.5, decay: 0.4, cutoff: 1400 });
    tone('sawtooth', 96, at + pull * 1.3, { peak: 0.08, attack: 0.4, decay: 0.4, cutoff: 380, slideTo: 124 });
    for (let i = 0; i < 4; i++)
      hiss(at + pull * 1.3 + 0.75 + random() * 0.3, { peak: 0.16, decay: 0.03, cutoff: 2400 + random() * 1400 });
  }
};

export const roseShears: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const when of [0, 0.5, 1.6, 2.1, 2.5]) {
    tone('triangle', 3100, at + when, { peak: 0.12, decay: 0.03 });
    tone('triangle', 2350, at + when + 0.05, { peak: 0.1, decay: 0.04 });
  }
  hiss(at + 0.9, { peak: 0.12, attack: 0.2, decay: 0.5, cutoff: 3400 });
  hiss(at + 3, { peak: 0.12, attack: 0.2, decay: 0.6, cutoff: 3000 });
};

export const glassesRaised: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  chime(corner, at, [2640, 3140], 0.09, 0.12, 0.8);
  chime(corner, at + 1.1, [2960, 2480, 3320], 0.07, 0.1, 0.7);
  corner.hiss(at + 1.6, { peak: 0.22, attack: 0.5, decay: 1.4, cutoff: 1500 });
  for (let i = 0; i < 5; i++)
    corner.tone('sine', 700 + i * 90, at + 2 + i * 0.12, {
      peak: 0.05,
      attack: 0.02,
      decay: 0.1,
      slideTo: 620 + i * 70,
    });
};

export const gongOpens: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [ratio, share] of [
    [1, 1],
    [1.48, 0.5],
    [2.09, 0.34],
    [2.92, 0.2],
    [4.1, 0.1],
  ])
    tone('sine', 98 * ratio, at, { peak: 0.36 * share, attack: 0.02, decay: 4.2 / Math.sqrt(ratio) });
  hiss(at, { peak: 0.3, attack: 0.01, decay: 0.5, cutoff: 1800 });
};

export const needleRuns: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [from, stitches] of [
    [0, 16],
    [1.5, 10],
    [2.6, 20],
  ])
    for (let i = 0; i < stitches; i++)
      tone('square', 240, at + from + i * 0.055, { peak: 0.06, decay: 0.02, cutoff: 1500 });
  hiss(at + 3.9, { peak: 0.2, attack: 0.05, decay: 0.25, cutoff: 4200 });
};

export const coinsCounted: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 16; i++) {
    const when = at + i * 0.17 + random() * 0.05;
    const pitch = 3300 + random() * 1500;
    tone('sine', pitch, when, { peak: 0.09, attack: 0.002, decay: 0.12 });
    tone('sine', pitch * 1.34, when, { peak: 0.04, attack: 0.002, decay: 0.07 });
  }
};

export const powerSurges: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.tone('sawtooth', 50, at, { peak: 0.3, attack: 1.6, decay: 1, cutoff: 360, slideTo: 100 });
  corner.tone('sawtooth', 100.5, at, { peak: 0.15, attack: 1.6, decay: 1, cutoff: 520, slideTo: 201 });
  crackle(corner, at + 1.5, 16, 0.8, 0.34);
  corner.tone('sine', 60, at + 2.5, { peak: 0.4, decay: 0.5, slideTo: 38 });
};

export const checkpointBuzzer: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const when of [0, 0.5]) tone('square', 196, at + when, { peak: 0.1, attack: 0.01, decay: 0.3, cutoff: 1300 });
  for (const [when, pitch] of [
    [1.3, 520],
    [1.42, 780],
    [2.7, 430],
  ]) {
    tone('triangle', pitch, at + when, { peak: 0.2, decay: 0.12 });
    hiss(at + when, { peak: 0.3, decay: 0.05, cutoff: 1900 });
  }
  hiss(at + 1.5, { peak: 0.2, attack: 0.5, decay: 0.6, cutoff: 700 });
};

export const weightsDrop: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, peak] of [
    [0, 0.7],
    [1.9, 0.5],
    [2.15, 0.3],
  ]) {
    tone('sine', 110, at + when, { peak, decay: 0.2, slideTo: 52 });
    hiss(at + when, { peak: peak * 0.6, decay: 0.07, cutoff: 500 });
    tone('triangle', 1740, at + when + 0.02, { peak: peak * 0.12, decay: 0.5 });
  }
};

export const muttHowls: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, low, high, peak] of [
    [0, 196, 330, 0.16],
    [1.7, 220, 392, 0.1],
  ]) {
    tone('sawtooth', low, at + when, { peak, attack: 0.5, decay: 0.3, cutoff: 900, slideTo: high });
    tone('sawtooth', high, at + when + 0.8, { peak, attack: 0.05, decay: 1.6, cutoff: 900, slideTo: low * 0.9 });
  }
};

/** Somebody else's signal on the Capitol's own channel, for as long as it takes them to find it. */
export const signalBreaksIn: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.hiss(at, { peak: 0.3, decay: 0.5, cutoff: 4600 });
  crackle(corner, at, 12, 0.6, 0.2);
  for (const [i, when] of [0.8, 1.05, 1.3, 1.9].entries())
    corner.tone('sine', i === 3 ? 660 : 880, at + when, { peak: 0.1, attack: 0.01, decay: i === 3 ? 0.5 : 0.12 });
  corner.hiss(at + 2.7, { peak: 0.36, decay: 0.2, cutoff: 5200 });
};

export const wheelTurns: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (let wedge = 0; wedge < 6; wedge++) {
    tone('triangle', 1320, at + wedge * 0.7, { peak: 0.14, decay: 0.05 });
    hiss(at + wedge * 0.7, { peak: 0.16, decay: 0.03, cutoff: 2600 });
    tone('sawtooth', 64, at + wedge * 0.7 + 0.05, { peak: 0.1, attack: 0.2, decay: 0.3, cutoff: 260 });
  }
};

export const fountainsLeap: Voice = ({ hiss, tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.4, attack: 0.8, decay: 2.6, cutoff: 3600 });
  hiss(at + 0.4, { peak: 0.3, attack: 0.8, decay: 2.4, cutoff: 1200 });
  for (let i = 0; i < 10; i++) {
    const pitch = 900 + random() * 1100;
    tone('sine', pitch, at + 1 + random() * 2.4, { peak: 0.05, decay: 0.05, slideTo: pitch * 1.5 });
  }
};

export const anvilRings: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, peak] of [
    [0, 0.3],
    [0.62, 0.22],
    [0.8, 0.12],
    [1.9, 0.3],
    [2.52, 0.22],
  ]) {
    tone('triangle', 1480, at + when, { peak, decay: 0.3 });
    tone('triangle', 2230, at + when, { peak: peak * 0.5, decay: 0.2 });
    hiss(at + when, { peak: peak * 0.8, decay: 0.03, cutoff: 3000 });
  }
};
