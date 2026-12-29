import { area, face, line, NECK, oval, type Look as Painted, type Spot, shaded, tone, torso } from '../painted-people';
import { type Picture, printBook } from '../print-book';
import { enamel, letter, pane, screws } from '../print-kit';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';
import { emblem } from './emblem';

const DECO = '"Gill Sans", "Gill Sans MT", Futura, "Helvetica Neue", sans-serif';
const heavy = { face: DECO, weight: 800 } as const;
const plain = { face: DECO, weight: 600 } as const;
const [GILT, IVORY, INK, BOTTLE, CRIMSON, PLUM] = ['#e7c15a', '#f6ecd6', '#1b1518', '#124034', '#a3231f', '#33143c'];

/** The emblem is drawn with y down, and these pictures have it up. */
function crest(ctx: Ctx, [x, y]: Spot, r: number, ink = GILT) {
  ctx.save();
  ctx.scale(1, -1);
  emblem(ctx, x, -y, r, ink);
  ctx.restore();
}

function frame(ctx: Ctx, wide: number, tall: number, inset: number, ink: string, width = 0.004) {
  const [x, y0, y1] = [wide / 2 - inset, inset, tall - inset];
  line(ctx, ink, width, [
    [-x, y0],
    [x, y0],
    [x, y1],
    [-x, y1],
    [-x, y0],
  ]);
}

const HOST: Painted = {
  skin: '#e9b98f',
  hair: '#2f6fe0',
  cut: 'curls',
  garment: 'jacket',
  cloth: '#5a2f9a',
  under: '#f6ecd6',
  accent: '#e7c15a',
};
const RIVAL: Painted = {
  skin: '#8c5a3c',
  hair: '#f0f0ea',
  cut: 'bun',
  garment: 'jacket',
  cloth: '#d42f72',
  under: '#f7c6da',
  accent: '#e7c15a',
};

function presenter(ctx: Ctx, look: Painted, [x, y]: Spot, size: number, turn: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  torso(ctx, [0, 0], look);
  face(ctx, [0, NECK], look, turn);
  area(ctx, '#ffffff', [
    [-0.03, NECK - 0.058],
    [0.03, NECK - 0.058],
    [0.02, NECK - 0.078],
    [-0.02, NECK - 0.078],
  ]);
  ctx.restore();
}

function broadcast(ctx: Ctx, wide: number, tall: number, [from, to]: readonly [string, string]) {
  const sky = ctx.createLinearGradient(-wide / 2, 0, wide / 2, tall);
  sky.addColorStop(0, from);
  sky.addColorStop(1, to);
  ctx.fillStyle = sky;
  ctx.fillRect(-wide / 2, 0, wide, tall);
  for (let i = -9; i <= 9; i += 2)
    area(ctx, 'rgba(255, 236, 190, 0.16)', [
      [-wide * 0.3, 0],
      [-wide * 0.3 + i * 0.12, tall],
      [-wide * 0.3 + (i + 0.9) * 0.12, tall],
    ]);
}

const DIALS = [
  ['DRAUGHT', 0.35],
  ['APPLAUSE', 0.92],
  ['BRUNCH', 0.7],
] as const;

function dial(ctx: Ctx, [x, y]: Spot, r: number, word: string, share: number) {
  oval(ctx, '#7c5220', [x, y], r, r);
  oval(ctx, IVORY, [x, y], r * 0.9, r * 0.9);
  for (let i = 0; i <= 10; i++) {
    const turn = Math.PI * (1.2 - i * 0.14);
    const at = (reach: number): Spot => [x + Math.cos(turn) * r * reach, y + Math.sin(turn) * r * reach];
    line(ctx, i > 7 ? CRIMSON : INK, i % 5 ? 0.0015 : 0.003, [at(0.7), at(0.82)]);
  }
  const turn = Math.PI * (1.2 - share * 1.4);
  line(ctx, CRIMSON, 0.004, [
    [x, y],
    [x + Math.cos(turn) * r * 0.74, y + Math.sin(turn) * r * 0.74],
  ]);
  oval(ctx, INK, [x, y], r * 0.09, r * 0.09);
  letter(ctx, word, [x, y - r * 0.45], r * 0.24, INK, { ...heavy, wide: r * 1.3 });
}

const plaque = (words: readonly string[], wide: number, tall: number, ground: string, ink: string, size: number) =>
  pane(wide, tall, 700, (ctx) => {
    enamel(ctx, wide, tall, ground, GILT);
    frame(ctx, wide, tall, 0.018, tone(ink, 1, 0.8), 0.0025);
    words.forEach((text, i) => {
      const y = tall / 2 + ((words.length - 1) / 2 - i) * size * 1.35;
      letter(ctx, text, [0, y], size, ink, { ...(i ? plain : heavy), wide: wide - 0.07 });
    });
    screws(ctx, wide, tall, 0.012);
  });

const marble = (seed: number, stone: string, vein: string, cloud: string) => (ctx: Ctx) => {
  const rng = makeRng(seed);
  ctx.fillStyle = stone;
  ctx.fillRect(-0.5, 0, 1, 1);
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [rng() - 0.5, rng(), 0.08 + rng() * 0.2];
    const mist = ctx.createRadialGradient(x, y, 0, x, y, r);
    mist.addColorStop(0, tone(cloud, 1, 0.34));
    mist.addColorStop(1, tone(cloud, 1, 0));
    ctx.fillStyle = mist;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 17; i++) {
    let [x, y] = [rng() * 1.4 - 0.9, rng() * 1.2 - 0.2];
    const run: Spot[] = [[x, y]];
    for (let k = 0; k < 9; k++) {
      x += 0.05 + rng() * 0.05;
      y += (rng() - 0.34) * 0.12;
      run.push([x, y]);
    }
    const wide = 0.0016 + rng() ** 3 * 0.011;
    line(ctx, tone(vein, 1, 0.16), wide * 3, run);
    line(ctx, tone(vein, 1, 0.5), wide, run);
  }
};

const TRAINS = [
  ['NOW', 'THE GRAND TOUR', 'BOARDING'],
  ['SOON', 'GRAND TOUR (AGAIN)', 'PRACTISE WAVING'],
  ['LATE', 'AFTERPARTY', 'DRESS UP'],
  ['NEVER', 'THE SEASIDE', 'NO SUCH PLACE'],
] as const;

function advert(ctx: Ctx, [wide, tall]: Spot, [ground, ink]: readonly [string, string], loud: string, quiet: string) {
  ctx.fillStyle = shaded(ctx, ground, [-wide / 2, tall], [wide / 2, 0], 1.15, 0.72);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  letter(ctx, loud, [0, 0.215], 0.096, ink, { ...heavy, wide: wide - 0.1 });
  letter(ctx, quiet, [0, 0.105], 0.044, ink, { ...plain, wide: wide - 0.1 });
  frame(ctx, wide, tall, 0.02, GILT, 0.012);
  frame(ctx, wide, tall, 0.04, GILT, 0.003);
}

function layerCake(ctx: Ctx, [x, y]: Spot, colours: readonly string[]) {
  oval(ctx, tone(GILT, 0.8), [x, y], 0.25, 0.035);
  colours.forEach((colour, i) => {
    const [half, foot, tall] = [0.2 - i * 0.045, y + 0.01 + i * 0.12, 0.12];
    ctx.fillStyle = shaded(ctx, colour, [x - half, 0], [x + half, 0], 1.1, 0.7);
    ctx.fillRect(x - half, foot, half * 2, tall);
    ctx.fillStyle = IVORY;
    ctx.fillRect(x - half - 0.004, foot + tall * 0.66, half * 2 + 0.008, tall * 0.34);
    for (let k = 0; k < 7; k++) {
      const drip = x - half + ((k + 0.5) * half * 2) / 7;
      oval(ctx, IVORY, [drip, foot + tall * 0.66], half / 7.5, 0.012 + 0.012 * (k % 3));
    }
  });
  oval(ctx, '#d9304a', [x, y + colours.length * 0.12 + 0.03], 0.024, 0.024);
}

const pictures = {
  malachite: pane(1, 1, 380, marble(7, '#125b48', '#8fcdb0', '#2f9474')),
  carrara: pane(1, 1, 380, marble(31, '#f3ead8', '#a89a86', '#d9cdb8')),
  departures: pane(1.5, 0.76, 430, (ctx) => {
    ctx.fillStyle = '#0c1210';
    ctx.fillRect(-0.75, 0, 1.5, 0.76);
    ctx.fillStyle = BOTTLE;
    ctx.fillRect(-0.75, 0.62, 1.5, 0.14);
    letter(ctx, 'DEPARTURES', [0, 0.69], 0.092, '#ffe3a6', { ...heavy, wide: 1.3 });
    for (const [i, [when, where, how]] of TRAINS.entries()) {
      const y = 0.545 - i * 0.132;
      ctx.fillStyle = i % 2 ? '#131b18' : '#19231f';
      ctx.fillRect(-0.72, y - 0.056, 1.44, 0.112);
      letter(ctx, when, [-0.59, y], 0.05, i === 3 ? '#ff8a5c' : '#8fe0c4', { ...plain, wide: 0.22 });
      letter(ctx, where, [-0.11, y], 0.06, '#ffc45e', { ...heavy, wide: 0.68 });
      letter(ctx, how, [0.49, y], 0.042, i === 3 ? '#ff8a5c' : IVORY, { ...plain, wide: 0.42 });
    }
    frame(ctx, 1.5, 0.76, 0.008, GILT, 0.016);
  }),
  tickets: plaque(['TICKETS', 'Wave as if you had paid'], 1.0, 0.3, BOTTLE, '#ffe3a6', 0.1),
  platform: plaque(['PLATFORM 1', 'There was never a Platform 2'], 1.24, 0.26, CRIMSON, '#ffe9bd', 0.088),
  mind: pane(1.2, 0.4, 460, (ctx) => {
    ctx.fillStyle = CRIMSON;
    ctx.fillRect(-0.6, 0, 1.2, 0.4);
    frame(ctx, 1.2, 0.4, 0.025, GILT, 0.012);
    letter(ctx, 'MIND YOUR TRAIN', [0, 0.235], 0.118, GILT, { ...heavy, wide: 1.06 });
    letter(ctx, 'and whoever is carrying it', [0, 0.11], 0.058, '#ffe9bd', { ...plain, wide: 0.9 });
  }),
  bird: pane(1.3, 0.2, 560, (ctx) => {
    enamel(ctx, 1.3, 0.2, '#16305f', GILT);
    letter(ctx, 'E A R L Y   B I R D', [0, 0.102], 0.112, '#ffd98a', { ...heavy, wide: 1.16 });
  }),
  wave: pane(0.72, 1.1, 430, (ctx) => {
    advert(ctx, [0.72, 1.1], ['#1f7f78', '#fff1cf'], 'WAVE, DARLING', 'Free lessons in the dining car');
    ctx.save();
    ctx.beginPath();
    ctx.rect(-0.32, 0.29, 0.64, 0.77);
    ctx.clip();
    for (let i = 0; i < 15; i += 2)
      area(ctx, 'rgba(255, 226, 160, 0.32)', [
        [0, 0.5],
        [Math.cos((i / 15) * Math.PI) * 1.2, 0.5 + Math.sin((i / 15) * Math.PI) * 1.2],
        [Math.cos(((i + 1) / 15) * Math.PI) * 1.2, 0.5 + Math.sin(((i + 1) / 15) * Math.PI) * 1.2],
      ]);
    presenter(ctx, RIVAL, [-0.02, 0.62], 1.7, 0.2);
    ctx.restore();
  }),
  cake: pane(0.72, 1.1, 430, (ctx) => {
    advert(ctx, [0.72, 1.1], ['#7a2350', '#ffe3a6'], 'LET THEM EAT', 'Terms apply, crumbs included');
    layerCake(ctx, [0, 0.42], ['#e0407e', '#f0b83c', '#2fb4a8', '#8a5fd0']);
  }),
  express: pane(1.5, 0.84, 460, (ctx) => {
    broadcast(ctx, 1.5, 0.84, ['#1b4a8f', '#d42f72']);
    presenter(ctx, HOST, [-0.36, 0.13], 1.75, 0.35);
    presenter(ctx, RIVAL, [0.36, 0.13], 1.75, -0.35);
    ctx.fillStyle = PLUM;
    ctx.fillRect(-0.75, 0, 1.5, 0.21);
    letter(ctx, 'TRAIN ARRIVES ON TIME', [0, 0.142], 0.092, GILT, { ...heavy, wide: 1.36 });
    letter(ctx, 'Experts baffled. More hats at ten.', [0, 0.05], 0.05, '#fff6e0', { ...plain, wide: 1.3 });
    oval(ctx, '#ff4f4f', [0.6, 0.77], 0.018, 0.018);
    letter(ctx, 'LIVE', [0.67, 0.77], 0.036, '#ffffff', { ...heavy, wide: 0.1 });
  }),
  keys: pane(1.12, 0.15, 620, (ctx) => {
    ctx.fillStyle = '#fbf6ea';
    ctx.fillRect(-0.56, 0, 1.12, 0.15);
    const wide = 1.12 / 42;
    for (let i = 0; i < 42; i++) {
      const x = -0.56 + i * wide;
      line(ctx, '#8b8172', 0.0016, [
        [x, 0],
        [x, 0.15],
      ]);
      if ([0, 3].includes(i % 7)) continue;
      ctx.fillStyle = '#15110f';
      ctx.fillRect(x - wide * 0.3, 0.052, wide * 0.6, 0.098);
    }
  }),
  dining: plaque(['DINING CAR', 'Seconds are compulsory'], 0.92, 0.2, CRIMSON, '#ffe9bd', 0.07),
  graceful: plaque(['ALIGHT GRACEFULLY', 'Somebody is always watching'], 0.64, 0.15, BOTTLE, '#ffe3a6', 0.047),
  emergency: plaque(['EMERGENCY CAKE', 'Break glass, act surprised'], 0.44, 0.13, CRIMSON, '#ffe9bd', 0.037),
  sleeping: plaque(['SLEEPING CARS', 'Hats sleep upright'], 0.86, 0.2, '#16305f', '#ffd98a', 0.066),
  tonight: pane(1.3, 0.34, 620, (ctx) => {
    broadcast(ctx, 1.3, 0.34, ['#d42f72', '#f0a32e']);
    presenter(ctx, HOST, [-0.46, -0.02], 1.15, 0.2);
    letter(ctx, 'STILL AT LARGE: A HAT', [0.16, 0.235], 0.088, '#fff6e0', { ...heavy, wide: 0.86 });
    letter(ctx, 'Tonight we discuss the brim.', [0.16, 0.14], 0.056, '#3b0f2a', { ...plain, wide: 0.84 });
    ctx.fillStyle = PLUM;
    ctx.fillRect(-0.65, 0, 1.3, 0.062);
    letter(ctx, 'APPLAUSE IN 3 … 2 …  ·  RAIN CANCELLED BY DECREE  ·  HATS UP 4%', [0, 0.031], 0.034, GILT, {
      ...plain,
      wide: 1.24,
    });
  }),
  next: pane(1.1, 0.12, 700, (ctx) => {
    enamel(ctx, 1.1, 0.12, BOTTLE, GILT);
    letter(ctx, 'NEXT STOP: APPLAUSE', [0, 0.06], 0.062, '#ffe3a6', { ...heavy, wide: 1.0 });
  }),
  bow: plaque(['TALL HATS', 'PLEASE BOW'], 0.42, 0.2, BOTTLE, '#ffe3a6', 0.052),
  clap: plaque(['DO CLAP', 'when we stop', 'when we start', 'in between'], 0.36, 0.34, CRIMSON, '#ffe9bd', 0.05),
  drinks: pane(0.3, 0.42, 800, (ctx) => {
    ctx.fillStyle = shaded(ctx, IVORY, [-0.15, 0.42], [0.15, 0], 1.04, 0.92);
    ctx.fillRect(-0.15, 0, 0.3, 0.42);
    frame(ctx, 0.3, 0.42, 0.014, '#b06a34');
    letter(ctx, 'THE BAR', [0, 0.362], 0.046, BOTTLE, { ...heavy, wide: 0.24 });
    for (const [i, text] of ['Pink', 'Pinker', 'Fizz', 'Fizz, but gold', 'Water (state reason)'].entries())
      letter(ctx, text, [0, 0.294 - i * 0.048], 0.031, INK, { ...plain, wide: 0.25 });
    letter(ctx, 'Hats drink free', [0, 0.043], 0.024, CRIMSON, { ...plain, wide: 0.24 });
  }),
  dials: pane(0.96, 0.28, 640, (ctx) => {
    ctx.fillStyle = shaded(ctx, '#5b3521', [-0.5, 0.28], [0.5, 0], 1.12, 0.75);
    ctx.fillRect(-0.48, 0, 0.96, 0.28);
    DIALS.forEach(([word, share], i) => {
      dial(ctx, [(i - 1) * 0.31, 0.14], i === 1 ? 0.13 : 0.115, word, share);
    });
  }),
  crest: pane(0.6, 0.6, 900, (ctx) => {
    ctx.fillStyle = CRIMSON;
    ctx.fillRect(-0.3, 0, 0.6, 0.6);
    const rng = makeRng(7);
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = tone(CRIMSON, 0.7 + rng() * 0.5, 0.5);
      ctx.fillRect(-0.3 + rng() * 0.6, rng() * 0.6, 0.004, 0.02);
    }
    crest(ctx, [0, 0.3], 0.24);
  }),
  rivals: pane(0.8, 0.5, 520, (ctx) => {
    broadcast(ctx, 0.8, 0.5, ['#1f7f78', '#5a2f9a']);
    presenter(ctx, HOST, [-0.17, 0.02], 1.05, 0.5);
    presenter(ctx, RIVAL, [0.17, 0.02], 1.05, -0.5);
    ctx.fillStyle = PLUM;
    ctx.fillRect(-0.4, 0, 0.8, 0.085);
    letter(ctx, 'WAS THAT A MOUSTACHE?', [0, 0.043], 0.046, GILT, { ...heavy, wide: 0.74 });
  }),
} satisfies Record<string, Picture>;

export type RidePrint = keyof typeof pictures;
export const ridePrints = printBook('panem-rides', pictures);
