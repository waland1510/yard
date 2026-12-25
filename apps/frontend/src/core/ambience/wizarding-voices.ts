import type { Corner } from '../street-corner';
import { midi } from '../synth';
import type { Voice } from './sound-scene';

function bronze({ tone }: Corner, pitch: number, at: number, peak: number, ring = 2.4) {
  for (const [ratio, share] of [
    [0.5, 0.5],
    [1, 1],
    [1.19, 0.4],
    [2.01, 0.25],
  ])
    tone('sine', pitch * ratio, at, { peak: peak * share, attack: 0.01, decay: ring });
}

function wingbeats({ hiss }: Corner, at: number, beats: number, every: number, cutoff: number, peak: number) {
  for (let i = 0; i < beats; i++) {
    const near = Math.sin(((i + 1) / (beats + 1)) * Math.PI);
    hiss(at + i * every, { peak: peak * near, attack: every * 0.3, decay: every * 0.55, cutoff });
  }
}

function rattle({ hiss, tone }: Corner, at: number, knocks: readonly number[], pitch: number, peak: number) {
  for (const when of knocks) {
    hiss(at + when, { peak, decay: 0.03, cutoff: 1500 });
    tone('triangle', pitch, at + when, { peak: peak * 0.7, decay: 0.05, slideTo: pitch * 0.7 });
  }
}

export const owlPost: Voice = (corner, at, side) => {
  const { tone, hiss, cross } = corner;
  cross(at, side, 3.4);
  wingbeats(corner, at, 9, 0.24, 520, 0.5);
  for (const [when, length] of [
    [1.1, 0.42],
    [1.75, 0.14],
    [1.95, 0.7],
  ])
    tone('sine', 402, at + when, { peak: 0.24, attack: length * 0.3, decay: length, slideTo: 356 });
  hiss(at + 3, { peak: 0.24, decay: 0.09, cutoff: 3400 });
};

export const broomPasses: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 2.6);
  hiss(at, { peak: 0.5, attack: 1.1, decay: 1.3, cutoff: 1250 });
  hiss(at + 0.2, { peak: 0.2, attack: 0.9, decay: 1, cutoff: 4200 });
  tone('sawtooth', 132, at, { peak: 0.09, attack: 1.1, decay: 1.2, cutoff: 420, slideTo: 92 });
};

export const learnerFalls: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.hiss(at, { peak: 0.3, attack: 0.5, decay: 0.3, cutoff: 1500 });
  corner.tone('sine', 900, at + 0.3, { peak: 0.13, attack: 0.05, decay: 0.8, slideTo: 260 });
  rattle(corner, at + 1.15, [0, 0.12, 0.31, 0.38, 0.62], 170, 0.4);
};

export const wingedHorses: Voice = (corner, at, side) => {
  corner.cross(at, side, 3.6);
  wingbeats(corner, at, 7, 0.46, 260, 0.9);
  for (let i = 0; i < 6; i++)
    corner.tone('sawtooth', 560 - i * 38, at + 1.7 + i * 0.1, { peak: 0.07, attack: 0.02, decay: 0.12, cutoff: 1500 });
};

export const hungryHedge: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 14; i++) hiss(at + i * 0.09 + random() * 0.04, { peak: 0.16, decay: 0.06, cutoff: 3000 });
  tone('sawtooth', 68, at + 1.4, { peak: 0.5, attack: 0.3, decay: 0.9, cutoff: 230, slideTo: 49 });
  tone('sine', 150, at + 2.8, { peak: 0.36, attack: 0.02, decay: 0.2, slideTo: 82 });
};

export const booksFlutter: Voice = ({ hiss, cross, random }, at, side) => {
  cross(at, side, 2.6);
  for (let page = 0; page < 26; page++)
    hiss(at + page * 0.09, { peak: 0.1 + random() * 0.16, attack: 0.012, decay: 0.05, cutoff: 1900 + random() * 1800 });
  hiss(at + 2.6, { peak: 0.5, decay: 0.05, cutoff: 700 });
};

export const teaPours: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.14, attack: 0.3, decay: 2.3, cutoff: 2300 });
  for (let i = 0; i < 20; i++) {
    const pitch = 420 + i * 34 + random() * 140;
    tone('sine', pitch, at + 0.1 + i * 0.11, { peak: 0.1, attack: 0.004, decay: 0.06, slideTo: pitch * 1.5 });
  }
  for (const when of [2.8, 3.02]) tone('sine', 2650, at + when, { peak: 0.09, attack: 0.002, decay: 0.35 });
};

export const smokeRings: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [i, when] of [0, 0.75, 1.5].entries()) {
    tone('sine', 210 + i * 46, at + when, { peak: 0.3, attack: 0.02, decay: 0.12, slideTo: 330 + i * 60 });
    hiss(at + when + 0.05, { peak: 0.2, attack: 0.08, decay: 0.5, cutoff: 900 });
  }
};

export const squeakyBoot: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 3.2);
  for (let step = 0; step < 6; step++) {
    hiss(at + step * 0.52, { peak: 0.4, decay: 0.05, cutoff: 480 });
    if (step % 2)
      tone('sawtooth', 640, at + step * 0.52 + 0.09, {
        peak: 0.05,
        attack: 0.04,
        decay: 0.13,
        cutoff: 2100,
        slideTo: 1020,
      });
  }
};

export const crystalHum: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [i, key] of [76, 83, 88].entries()) {
    tone('sine', midi(key), at + i * 0.4, { peak: 0.08, attack: 0.5, decay: 2.2 });
    tone('sine', midi(key) * 1.006, at + i * 0.4, { peak: 0.06, attack: 0.5, decay: 2.2 });
  }
};

export const wandDuel: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 1.9);
  for (let bolt = 0; bolt < 5; bolt++) {
    const start = at + bolt * 0.42 + random() * 0.08;
    const high = 1500 + random() * 1500;
    tone('sawtooth', high, start, { peak: 0.08, attack: 0.004, decay: 0.24, cutoff: 5200, slideTo: 240 });
    hiss(start, { peak: 0.2, decay: 0.16, cutoff: 5200 });
  }
  tone('sine', 1180, at + 2.35, { peak: 0.1, attack: 0.01, decay: 0.55, slideTo: 1770 });
};

export const cauldronBubbles: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 17; i++) {
    const pitch = 90 + random() * 210;
    tone('sine', pitch, at + i * 0.17 + random() * 0.1, {
      peak: 0.36,
      attack: 0.015,
      decay: 0.07 + random() * 0.08,
      slideTo: pitch * 2.2,
    });
  }
};

export const potionBoilsOver: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sine', 170, at, { peak: 0.24, attack: 1.2, decay: 0.3, slideTo: 760 });
  tone('sine', 300, at + 1.4, { peak: 0.6, decay: 0.3, slideTo: 60 });
  hiss(at + 1.4, { peak: 0.5, decay: 0.24, cutoff: 900 });
  hiss(at + 1.6, { peak: 0.22, attack: 0.2, decay: 2.2, cutoff: 5200 });
};

export const steamWhistle: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 3.6);
  for (const [when, length] of [
    [0, 0.55],
    [0.75, 1.9],
  ]) {
    for (const key of [69, 72, 76, 79])
      tone('triangle', midi(key), at + when, { peak: 0.085, attack: 0.09, decay: length, cutoff: 1500 });
    hiss(at + when, { peak: 0.13, attack: 0.08, decay: length, cutoff: 1900 });
  }
};

export const expressDeparts: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 4);
  let puff = at;
  for (let i = 0; i < 13; i++) {
    hiss(puff, { peak: i % 4 ? 0.34 : 0.54, attack: 0.02, decay: 0.17, cutoff: 640 });
    tone('triangle', 84, puff, { peak: 0.3, decay: 0.1, slideTo: 58 });
    puff += 0.44 - i * 0.019;
  }
};

export const stuckTrolley: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const push of [0, 0.9]) {
    corner.tone('sawtooth', 1240, at + push, { peak: 0.05, attack: 0.1, decay: 0.34, cutoff: 2600, slideTo: 1730 });
    rattle(corner, at + push + 0.5, [0, 0.07], 120, 0.55);
  }
  corner.tone('sine', 410, at + 2.1, { peak: 0.2, attack: 0.1, decay: 0.5, slideTo: 330 });
};

export const squidSurfaces: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 9; i++) {
    const pitch = 70 + random() * 90;
    tone('sine', pitch, at + i * 0.13, { peak: 0.4, attack: 0.02, decay: 0.12, slideTo: pitch * 2.4 });
  }
  hiss(at + 1.3, { peak: 0.6, attack: 0.09, decay: 1.5, cutoff: 780 });
  hiss(at + 1.4, { peak: 0.2, attack: 0.2, decay: 1.9, cutoff: 3000 });
  tone('sine', 62, at + 1.7, { peak: 0.5, attack: 0.5, decay: 1.3, slideTo: 47 });
};

export const politeSquid: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.36, attack: 0.05, decay: 0.7, cutoff: 900 });
  for (const [when, from, to] of [
    [0.8, 150, 210],
    [1.15, 210, 140],
  ])
    tone('sawtooth', from, at + when, { peak: 0.2, attack: 0.06, decay: 0.24, cutoff: 460, slideTo: to });
  for (const when of [2, 2.2]) hiss(at + when, { peak: 0.44, decay: 0.05, cutoff: 1100 });
};

export const swanHats: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [when, pitch] of [
    [0, 330],
    [0.34, 300],
    [1.1, 350],
  ])
    tone('square', pitch, at + when, { peak: 0.07, attack: 0.03, decay: 0.2, cutoff: 1200, slideTo: pitch * 0.86 });
};

export const uselessFirework: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  tone('sine', 520, at, { peak: 0.13, attack: 0.1, decay: 1.05, slideTo: 2300 });
  hiss(at + 1.35, { peak: 0.62, decay: 0.42, cutoff: 480 });
  tone('sine', 120, at + 1.35, { peak: 0.6, decay: 0.3, slideTo: 44 });
  for (let i = 0; i < 24; i++) hiss(at + 1.6 + random() * 1.7, { peak: 0.17, decay: 0.025, cutoff: 5600 });
};

export const jackInTheBox: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const [i, key] of [67, 71, 74, 71, 72, 76, 79].entries())
    tone('triangle', midi(key + 12), at + i * 0.22, { peak: 0.13, attack: 0.002, decay: 0.3 });
  tone('sawtooth', 130, at + 1.75, { peak: 0.24, attack: 0.01, decay: 0.42, cutoff: 1500, slideTo: 620 });
  hiss(at + 1.75, { peak: 0.36, decay: 0.09, cutoff: 1300 });
  for (let i = 0; i < 7; i++)
    tone('sine', i % 2 ? 330 : 420, at + 2.1 + i * 0.11, { peak: 0.16 - i * 0.018, attack: 0.01, decay: 0.09 });
};

export const drawersRattle: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  rattle(corner, at, [0, 0.08, 0.17, 0.24, 0.6, 0.66, 0.73, 1.4], 230, 0.36);
  corner.tone('sine', 700, at + 1.75, { peak: 0.11, attack: 0.02, decay: 0.3, slideTo: 1150 });
  rattle(corner, at + 2.2, [0], 110, 0.6);
};

export const paperDragon: Voice = ({ hiss, tone, cross, random }, at, side) => {
  cross(at, side, 3.8);
  for (let i = 0; i < 30; i++)
    hiss(at + i * 0.115, { peak: 0.1 + 0.14 * random(), attack: 0.03, decay: 0.07, cutoff: 2600 + 1500 * random() });
  tone('triangle', 196, at + 0.4, { peak: 0.2, attack: 0.01, decay: 2.6 });
  tone('triangle', 277, at + 0.4, { peak: 0.1, attack: 0.01, decay: 1.9 });
};

export const wishLantern: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.26, attack: 0.25, decay: 0.7, cutoff: 700 });
  for (const [i, key] of [74, 79, 81, 86].entries())
    tone('sine', midi(key), at + 0.6 + i * 0.26, { peak: 0.09, attack: 0.01, decay: 1.1 });
};

export const portraitSnores: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (const breath of [0, 1.7]) {
    hiss(at + breath, { peak: 0.24, attack: 0.55, decay: 0.2, cutoff: 420 });
    for (let i = 0; i < 9; i++)
      tone('sawtooth', 82, at + breath + i * 0.07, { peak: 0.14, attack: 0.01, decay: 0.045, cutoff: 480 });
    tone('sine', 520, at + breath + 0.95, { peak: 0.1, attack: 0.15, decay: 0.5, slideTo: 390 });
  }
};

export const portraitsQuarrel: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  let word = at;
  for (let i = 0; i < 13; i++) {
    const lady = Math.floor(i / 3) % 2 === 0;
    const pitch = (lady ? 390 : 150) * (0.88 + random() * 0.3);
    tone('sawtooth', pitch, word, {
      peak: lady ? 0.08 : 0.13,
      attack: 0.03,
      decay: 0.13,
      cutoff: lady ? 1300 : 700,
      slideTo: pitch * (0.8 + random() * 0.4),
    });
    word += i % 3 === 2 ? 0.34 : 0.17;
  }
};

export const phoenixSings: Voice = ({ tone, cross }, at, side) => {
  cross(at, side, 3.6);
  for (const [when, key, length, to] of [
    [0, 81, 0.6, 83],
    [0.7, 86, 0.8, 85],
    [1.6, 83, 0.4, 88],
    [2.1, 90, 1.3, 86],
  ]) {
    tone('sine', midi(key), at + when, { peak: 0.12, attack: length * 0.35, decay: length, slideTo: midi(to) });
    tone('sine', midi(key) * 1.5, at + when, {
      peak: 0.04,
      attack: length * 0.35,
      decay: length,
      slideTo: midi(to) * 1.5,
    });
  }
};

export const chessMove: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 2.2);
  hiss(at, { peak: 0.44, attack: 0.3, decay: 1.6, cutoff: 260 });
  hiss(at + 0.1, { peak: 0.2, attack: 0.4, decay: 1.3, cutoff: 1250 });
  tone('sine', 74, at + 2, { peak: 0.8, decay: 0.34, slideTo: 38 });
  hiss(at + 2, { peak: 0.46, decay: 0.14, cutoff: 520 });
};

export const chessTaken: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.tone('sine', 96, at, { peak: 0.8, decay: 0.3, slideTo: 40 });
  corner.hiss(at, { peak: 0.7, decay: 0.6, cutoff: 620 });
  rattle(corner, at + 0.3, [0, 0.13, 0.2, 0.36, 0.44, 0.7, 0.98, 1.4], 150, 0.3);
  bronze(corner, 330, at + 2.2, 0.08, 1.6);
};

export const carpetPasses: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 2.8);
  hiss(at, { peak: 0.38, attack: 1.2, decay: 1.4, cutoff: 760 });
  for (let i = 0; i < 9; i++) hiss(at + 0.35 + i * 0.22, { peak: 0.2, attack: 0.02, decay: 0.07, cutoff: 1900 });
  for (const when of [1.2, 1.38]) tone('sine', 2100, at + when, { peak: 0.07, attack: 0.002, decay: 0.35 });
};

export const restlessPot: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  rattle(corner, at, [0, 0.16, 0.27, 0.36, 0.43, 0.49, 0.54], 420, 0.24);
  corner.tone('sawtooth', 760, at + 0.9, { peak: 0.08, attack: 0.06, decay: 0.6, cutoff: 2300, slideTo: 1240 });
  corner.hiss(at + 1.7, { peak: 0.3, decay: 0.08, cutoff: 900 });
};

export const goldenBall: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 1.8);
  for (let i = 0; i < 40; i++) hiss(at + i * 0.045, { peak: 0.09, attack: 0.008, decay: 0.02, cutoff: 5400 });
  tone('sine', 3100, at + 0.5, { peak: 0.05, attack: 0.4, decay: 0.7, slideTo: 2500 });
};

export const matchCrowd: Voice = ({ hiss, tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.6, attack: 0.9, decay: 2.8, cutoff: 760 });
  hiss(at + 0.2, { peak: 0.24, attack: 0.8, decay: 2.2, cutoff: 1700 });
  for (let i = 0; i < 9; i++) {
    const pitch = 190 + random() * 240;
    tone('sawtooth', pitch, at + 0.5 + random() * 1.3, {
      peak: 0.045,
      attack: 0.2,
      decay: 0.7,
      cutoff: 1100,
      slideTo: pitch * 1.3,
    });
  }
  bronze({ hiss, tone, cross, random }, 523, at + 1.1, 0.1, 1.2);
};

export const bonesShift: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  corner.tone('sawtooth', 96, at, { peak: 0.15, attack: 0.5, decay: 0.7, cutoff: 540, slideTo: 134 });
  for (let i = 0; i < 9; i++)
    corner.tone('triangle', 780 + ((i * 7) % 5) * 90, at + 1.2 + i * 0.07, { peak: 0.13, attack: 0.002, decay: 0.05 });
};

export const cupboardEyes: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sawtooth', 230, at, { peak: 0.07, attack: 0.5, decay: 0.7, cutoff: 900, slideTo: 420 });
  for (const when of [1.7, 2.3]) hiss(at + when, { peak: 0.11, attack: 0.18, decay: 0.24, cutoff: 3700 });
  hiss(at + 3, { peak: 0.6, decay: 0.07, cutoff: 420 });
};

export const armourTickled: Voice = ({ tone, hiss, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 10; i++) {
    const when = at + i * 0.13 + random() * 0.03;
    hiss(when, { peak: 0.24, decay: 0.03, cutoff: 4200 });
    tone('triangle', 1250 + random() * 700, when, { peak: 0.1, attack: 0.002, decay: 0.12 });
  }
  for (let i = 0; i < 6; i++)
    tone('sawtooth', 260 + (i % 2) * 60, at + 1.6 + i * 0.14, { peak: 0.09, attack: 0.02, decay: 0.09, cutoff: 760 });
};

export const sleighBells: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 3.6);
  for (let i = 0; i < 16; i++) {
    const near = Math.sin(((i + 1) / 17) * Math.PI);
    for (const pitch of [2350, 3140])
      tone('sine', pitch * (i % 2 ? 1 : 1.03), at + i * 0.22, { peak: 0.06 * near, attack: 0.002, decay: 0.16 });
    hiss(at + i * 0.22, { peak: 0.08 * near, decay: 0.05, cutoff: 6400 });
  }
};

export const iceCreaks: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sine', 1650, at, { peak: 0.1, attack: 0.004, decay: 0.5, slideTo: 260 });
  tone('sine', 2100, at + 0.22, { peak: 0.06, attack: 0.004, decay: 0.7, slideTo: 420 });
  hiss(at, { peak: 0.2, decay: 0.03, cutoff: 4200 });
};

export const memosFlutter: Voice = (corner, at, side) => {
  corner.cross(at, side, 3);
  wingbeats(corner, at, 26, 0.115, 3300, 0.24);
  corner.hiss(at + 3.1, { peak: 0.3, decay: 0.05, cutoff: 1400 });
};

export const distantBell: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const toll of [0, 1.5]) bronze(corner, 370, at + toll, 0.13, 2.2);
};

/** The clock at the ministry is thorough. */
export const strikesThirteen: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (let stroke = 0; stroke < 13; stroke++) bronze(corner, 233, at + stroke * 0.26, 0.09, 0.9);
};

export const drownedShip: Voice = (corner, at, side) => {
  corner.cross(at, side, 0.1);
  for (const [when, from, to] of [
    [0, 118, 82],
    [1.3, 92, 136],
  ])
    corner.tone('sawtooth', from, at + when, { peak: 0.2, attack: 0.5, decay: 0.7, cutoff: 460, slideTo: to });
  for (const when of [2.4, 2.75]) bronze(corner, 494, at + when, 0.1, 1.5);
};

export const dragonSnores: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  hiss(at, { peak: 0.7, attack: 1.2, decay: 0.4, cutoff: 260 });
  for (let i = 0; i < 16; i++) {
    tone('sawtooth', 58, at + 0.1 + i * 0.09, { peak: 0.5, attack: 0.02, decay: 0.05, cutoff: 620 });
    hiss(at + 0.1 + i * 0.09, { peak: 0.22, attack: 0.02, decay: 0.04, cutoff: 900 });
  }
  hiss(at + 2.2, { peak: 0.6, attack: 0.4, decay: 1.6, cutoff: 900 });
  tone('triangle', 156, at + 2.2, { peak: 0.36, attack: 0.4, decay: 1.3, slideTo: 104 });
};

export const dragonRoars: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sawtooth', 88, at, { peak: 0.44, attack: 0.3, decay: 1.7, cutoff: 520, slideTo: 47 });
  tone('sawtooth', 131, at, { peak: 0.2, attack: 0.25, decay: 1.3, cutoff: 700, slideTo: 66 });
  hiss(at + 0.2, { peak: 0.66, attack: 0.3, decay: 1.7, cutoff: 540 });
};

export const vaultCart: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 3.2);
  for (let i = 0; i < 22; i++) {
    const near = Math.sin(((i + 1) / 23) * Math.PI);
    hiss(at + i * 0.145 + (i % 2) * 0.045, { peak: 0.42 * near, decay: 0.035, cutoff: 1150 });
    tone('triangle', 168, at + i * 0.145, { peak: 0.2 * near, decay: 0.05, slideTo: 122 });
  }
  tone('sawtooth', 1380, at + 2.2, { peak: 0.05, attack: 0.2, decay: 0.6, cutoff: 3400, slideTo: 1720 });
};

export const goldPours: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 34; i++) {
    const pitch = 2300 + random() * 2600;
    tone('sine', pitch, at + i * 0.07 + random() * 0.04, { peak: 0.075, attack: 0.001, decay: 0.12 });
  }
};

export const starsRing: Voice = ({ tone, cross, random }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 7; i++) {
    const key = [76, 81, 83, 88, 90, 93, 95][Math.floor(random() * 7)];
    tone('sine', midi(key), at + i * 0.42, { peak: 0.085, attack: 0.01, decay: 1.3 });
  }
};

export const telescopeTurns: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 20; i++) hiss(at + i * 0.12, { peak: 0.2, decay: 0.018, cutoff: 2600 });
  tone('sawtooth', 142, at, { peak: 0.1, attack: 0.4, decay: 2.1, cutoff: 480, slideTo: 176 });
  tone('sine', 1480, at + 2.7, { peak: 0.09, attack: 0.002, decay: 0.8 });
};

export const runawayTrunk: Voice = (corner, at, side) => {
  corner.cross(at, side, 2.4);
  rattle(
    corner,
    at,
    Array.from({ length: 15 }, (_, i) => i * 0.15 + (i % 3 ? 0 : 0.03)),
    140,
    0.4
  );
  corner.tone('sawtooth', 640, at + 2.4, { peak: 0.09, attack: 0.03, decay: 0.3, cutoff: 1700, slideTo: 420 });
};

export const fickleBoard: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 0.1);
  for (let i = 0; i < 30; i++) hiss(at + i * 0.052 + (i > 18 ? 0.6 : 0), { peak: 0.28, decay: 0.016, cutoff: 2900 });
  for (const [i, key] of [76, 72, 67].entries())
    tone('sine', midi(key), at + 2.4 + i * 0.36, { peak: 0.13, attack: 0.01, decay: 0.9 });
};

export const tapeSnaps: Voice = ({ hiss, tone, cross }, at, side) => {
  cross(at, side, 0.1);
  tone('sine', 380, at, { peak: 0.08, attack: 0.2, decay: 0.7, slideTo: 1500 });
  hiss(at + 1, { peak: 0.5, decay: 0.025, cutoff: 3300 });
  for (const when of [1.5, 1.62, 1.9]) hiss(at + when, { peak: 0.22, decay: 0.05, cutoff: 5200 });
};

export const ghostWails: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 3.8);
  for (const [when, from, to, length] of [
    [0, 330, 520, 1.3],
    [1.5, 540, 290, 1.9],
  ]) {
    tone('sine', from, at + when, { peak: 0.17, attack: length * 0.4, decay: length, slideTo: to });
    tone('triangle', from * 1.008, at + when, { peak: 0.08, attack: length * 0.4, decay: length, slideTo: to * 1.008 });
  }
  hiss(at, { peak: 0.13, attack: 1.4, decay: 2, cutoff: 900 });
};

export const boughSwats: Voice = ({ tone, hiss, cross }, at, side) => {
  cross(at, side, 0.8);
  tone('sawtooth', 104, at, { peak: 0.2, attack: 0.5, decay: 0.4, cutoff: 700, slideTo: 176 });
  hiss(at + 0.9, { peak: 0.6, attack: 0.09, decay: 0.2, cutoff: 1300 });
  tone('sine', 110, at + 1.12, { peak: 0.7, decay: 0.22, slideTo: 46 });
  for (let i = 0; i < 9; i++) hiss(at + 1.3 + i * 0.12, { peak: 0.13, decay: 0.08, cutoff: 3800 });
};

export const veilWhispers: Voice = ({ hiss, cross, random }, at, side) => {
  cross(at, side, 3.4);
  for (let i = 0; i < 12; i++)
    hiss(at + i * 0.27, { peak: 0.13, attack: 0.05, decay: 0.09 + random() * 0.12, cutoff: 1900 + random() * 3200 });
};
