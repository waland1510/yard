import { area, line, oval, type Spot, shaded, tone } from './painted-people';
import { type Picture, printBook } from './print-book';
import {
  enamel,
  grain,
  INK,
  letter,
  NAVY,
  PAPER,
  pane,
  paragraph,
  RED,
  SANS,
  SERIF,
  screws,
  speckle,
  strip,
} from './print-kit';
import type { Ctx } from './street-atlas';

const heavy = { face: SERIF, weight: 800 } as const;
const plain = { face: SANS, weight: 600 } as const;
const [BRASS, CHALK, WATER] = ['#c9a14c', '#e9e5d6', '#7fa9b8'];

function teas(ctx: Ctx) {
  const [wide, tall] = [0.42, 0.5];
  grain(ctx, 12, [-wide / 2, 0, wide, tall], '#6a3d1f', false);
  ctx.fillStyle = shaded(ctx, '#232c29', [-wide / 2, tall], [wide / 2, 0], 1.2, 0.86);
  ctx.fillRect(-wide / 2 + 0.022, 0.022, wide - 0.044, tall - 0.044);
  speckle(ctx, 3, wide - 0.06, tall - 0.06, 60, ['#39433f', '#2d3733']);
  letter(ctx, 'REFRESHMENTS', [0, 0.432], 0.038, '#f3d98e', { ...heavy, wide: 0.33 });
  line(ctx, tone(CHALK, 1, 0.7), 0.002, [
    [-0.15, 0.404],
    [0.15, 0.406],
  ]);
  const rows = [
    ['Tea', '2d'],
    ['Stronger tea', '3d'],
    ['Tea for two', '4d'],
    ['Tea for Mr. X', '40d'],
    ['Bun', '1d'],
    ['Yesterday’s bun', '½d'],
  ];
  for (const [i, [words, price]] of rows.entries()) {
    const y = 0.365 - i * 0.049;
    letter(ctx, words, [-0.055, y], 0.029, CHALK, { ...plain, wide: 0.22 });
    letter(ctx, price, [0.137, y], 0.031, i === 3 ? '#f08c74' : '#f3d98e', { ...heavy, wide: 0.08 });
  }
  letter(ctx, 'Milk is assumed', [0, 0.056], 0.022, tone(CHALK, 0.86), { face: SERIF, weight: 500, wide: 0.24 });
}

const REACHES: readonly Spot[] = [
  [-0.55, 0.42],
  [-0.4, 0.36],
  [-0.27, 0.42],
  [-0.14, 0.62],
  [0, 0.68],
  [0.12, 0.55],
  [0.2, 0.4],
  [0.3, 0.43],
  [0.38, 0.62],
  [0.55, 0.52],
];
const along = (share: number): Spot => {
  const at = share * (REACHES.length - 1);
  const i = Math.min(REACHES.length - 2, Math.floor(at));
  const t = at - i;
  const k = (1 - Math.cos(Math.PI * t)) / 2;
  const [[x0, y0], [x1, y1]] = [REACHES[i], REACHES[i + 1]];
  return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * k];
};

function thames(ctx: Ctx, wide: number, tall: number, land: string) {
  const at = ([x, y]: Spot): Spot => [x * wide, y * tall];
  ctx.save();
  ctx.beginPath();
  ctx.rect(-wide / 2, 0, wide, tall);
  ctx.clip();
  ctx.fillStyle = land;
  ctx.fillRect(-wide / 2, 0, wide, tall);
  for (let i = 0; i < 34; i++) {
    const [x, y] = [(((i * 0.618) % 1) - 0.5) * wide, ((i * 0.377) % 1) * tall];
    const [dx, dy] = i % 2 ? [wide * 0.16, tall * 0.05] : [wide * 0.03, tall * 0.22];
    line(ctx, tone('#a4906a', 1, 0.42), wide * 0.0022, [
      [x - dx, y - dy],
      [x + dx, y + dy],
    ]);
  }
  const water = Array.from({ length: 73 }, (_, i) => at(along(i / 72)));
  line(ctx, tone(WATER, 0.62), wide * 0.066, water);
  line(ctx, WATER, wide * 0.056, water);
  line(ctx, tone(WATER, 1.16), wide * 0.018, water);
  for (const share of [0.13, 0.31, 0.46, 0.57, 0.74, 0.88]) {
    const [[x0, y0], [x1, y1]] = [at(along(share - 0.01)), at(along(share + 0.01))];
    const long = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [ox, oy] = [(-(y1 - y0) / long) * wide * 0.043, ((x1 - x0) / long) * wide * 0.043];
    const middle: Spot = [(x0 + x1) / 2, (y0 + y1) / 2];
    line(ctx, '#4b4335', wide * 0.009, [
      [middle[0] - ox, middle[1] - oy],
      [middle[0] + ox, middle[1] + oy],
    ]);
  }
  ctx.restore();
  return (share: number): Spot => at(along(share));
}

function cross(ctx: Ctx, [x, y]: Spot, size: number) {
  for (const lean of [-1, 1])
    line(ctx, RED, size * 0.34, [
      [x - size, y - lean * size],
      [x + size, y + lean * size],
    ]);
}

function river(ctx: Ctx) {
  const [wide, tall] = [0.66, 0.46];
  ctx.fillStyle = shaded(ctx, '#7a4a24', [-wide / 2, tall], [wide / 2, 0], 1.2, 0.7);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.save();
  ctx.translate(0, 0.02);
  const on = thames(ctx, wide - 0.04, tall - 0.04, '#eadfbe');
  letter(ctx, 'THE THAMES', [-0.17, 0.372], 0.042, NAVY, { ...heavy, wide: 0.24 });
  letter(ctx, 'and who was last seen on it', [-0.168, 0.338], 0.019, INK, { face: SERIF, weight: 500, wide: 0.24 });
  const mark = (share: number, words: string, up: number, ink: string, aside = 0) => {
    const [x, y] = on(share);
    letter(ctx, words, [x + aside, y + up], 0.021, ink, { ...plain, wide: 0.2 });
    return [x, y] as const;
  };
  cross(ctx, mark(0.22, 'he was here', -0.055, RED), 0.011);
  cross(ctx, mark(0.66, 'and here', -0.046, RED), 0.011);
  cross(ctx, mark(0.8, 'not here', 0.05, RED), 0.011);
  const [x, y] = mark(0.45, 'YOU ARE HERE', 0.05, INK, 0.1);
  oval(ctx, '#f7f0da', [x, y], 0.014, 0.014);
  oval(ctx, '#1f7a4b', [x, y], 0.01, 0.01);
  letter(ctx, 'Not to scale. Nothing is.', [0.16, 0.03], 0.017, tone(INK, 1.3), {
    face: SERIF,
    weight: 500,
    wide: 0.24,
  });
  ctx.restore();
}

function chart(ctx: Ctx) {
  const [wide, tall] = [0.56, 0.36];
  const on = thames(ctx, wide, tall, '#e7dcc0');
  ctx.strokeStyle = tone('#6d5e43', 1, 0.8);
  ctx.lineWidth = 0.002;
  ctx.strokeRect(-wide / 2 + 0.01, 0.01, wide - 0.02, tall - 0.02);
  const course = Array.from({ length: 21 }, (_, i) => on(0.16 + i * 0.034));
  for (let i = 0; i < 20; i += 2) line(ctx, INK, 0.0022, [course[i], course[i + 1]]);
  for (const share of [0.16, 0.5, 0.84]) cross(ctx, on(share), 0.009);
  for (const [words, x, y] of [
    ['left bank', -0.14, 0.31],
    ['right bank', -0.12, 0.075],
    ['wrong bank', 0.16, 0.06],
    ['9.15?', -0.2, 0.205],
    ['surely not', 0.03, 0.29],
  ] as const)
    letter(ctx, words, [x, y], 0.018, '#3a3f56', { face: SERIF, weight: 600, wide: 0.14 });
  for (const [reach, ink] of [
    [0.036, 0.5],
    [0.033, 0.28],
  ]) {
    ctx.strokeStyle = tone('#7b4a22', 1, ink);
    ctx.lineWidth = 0.0024;
    ctx.beginPath();
    ctx.arc(0.21, 0.27, reach, 0.4, 6);
    ctx.stroke();
  }
}

function overboard(ctx: Ctx) {
  const [wide, tall] = [0.3, 0.38];
  enamel(ctx, wide, tall, PAPER, NAVY);
  letter(ctx, 'LOST OVERBOARD', [0, 0.336], 0.03, NAVY, { ...heavy, wide: 0.25 });
  letter(ctx, 'so far this week', [0, 0.306], 0.018, INK, { face: SERIF, weight: 500, wide: 0.2 });
  const rows = [
    ['Hats, bowler', '4'],
    ['Hats, other', '2'],
    ['Umbrellas', '3'],
    ['Alibis', '1'],
    ['Inspectors', '1'],
  ];
  for (const [i, [words, count]] of rows.entries()) {
    const y = 0.26 - i * 0.035;
    letter(ctx, words, [-0.035, y], 0.023, INK, { ...plain, wide: 0.16 });
    letter(ctx, count, [0.11, y], 0.026, RED, { ...heavy, wide: 0.04 });
    line(ctx, tone('#7d6d52', 1, 0.4), 0.0012, [
      [-0.12, y - 0.016],
      [0.125, y - 0.016],
    ]);
  }
  paragraph(ctx, ['The inspector was', 'returned. Twice.'], 0.07, 0.019, 0.024, 0.22);
  screws(ctx, wide, tall);
}

function wanted(ctx: Ctx) {
  const [wide, tall] = [0.3, 0.42];
  ctx.fillStyle = shaded(ctx, '#e2d4ae', [-wide / 2, tall], [wide / 2, 0], 1.08, 0.82);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  letter(ctx, 'HAVE YOU SEEN', [0, 0.375], 0.033, INK, { ...heavy, wide: 0.26 });
  letter(ctx, 'THIS MAN?', [0, 0.336], 0.042, RED, { ...heavy, wide: 0.24 });
  ctx.fillStyle = '#6e6654';
  ctx.fillRect(-0.09, 0.11, 0.18, 0.2);
  area(ctx, '#1f1d1a', [
    [-0.09, 0.11],
    [-0.085, 0.155],
    [-0.055, 0.183],
    [0.055, 0.183],
    [0.085, 0.155],
    [0.09, 0.11],
  ]);
  oval(ctx, '#2a2723', [0, 0.215], 0.033, 0.042);
  area(ctx, '#151311', [
    [-0.068, 0.238],
    [-0.04, 0.252],
    [-0.036, 0.29],
    [0.034, 0.294],
    [0.04, 0.252],
    [0.07, 0.24],
  ]);
  letter(ctx, '?', [0, 0.214], 0.05, '#d8c99e', { ...heavy, wide: 0.04 });
  paragraph(ctx, ['Neither have we.', 'Tea for anybody who has.'], 0.078, 0.019, 0.026, 0.25);
}

function paper(ctx: Ctx) {
  const [wide, tall] = [0.47, 0.33];
  ctx.fillStyle = shaded(ctx, '#ddd5bf', [-wide / 2, tall], [wide / 2, 0], 1.08, 0.84);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  line(ctx, tone('#5b5242', 1, 0.5), 0.002, [
    [0, 0],
    [0, tall],
  ]);
  letter(ctx, 'THE DAILY CLUE', [0.118, 0.301], 0.027, INK, { ...heavy, wide: 0.2 });
  letter(ctx, 'NO SIGN OF MR. X', [0.118, 0.19], 0.0245, INK, { ...heavy, wide: 0.2 });
  letter(ctx, 'ON THE FERRY', [0.118, 0.163], 0.0245, INK, { ...heavy, wide: 0.17 });
  letter(ctx, 'SITUATIONS WANTED', [-0.118, 0.303], 0.0165, INK, { ...heavy, wide: 0.19 });
  ctx.fillStyle = tone('#3d382f', 1, 0.62);
  for (const [x, top, rows] of [
    [-0.222, 0.285, 27],
    [-0.147, 0.285, 27],
    [-0.072, 0.285, 27],
    [0.018, 0.142, 13],
    [0.09, 0.142, 13],
    [0.162, 0.142, 13],
  ])
    for (let i = 0; i < rows; i++) ctx.fillRect(x, top - i * 0.0098, 0.062 - (i % 5 === 4 ? 0.022 : 0), 0.0036);
  for (const side of [-1, 1]) {
    const eye: Spot = [side * 0.033, 0.245];
    oval(ctx, tone('#6d6552', 1), eye, 0.0235, 0.0165);
    oval(ctx, '#191512', eye, 0.0215, 0.0145);
    oval(ctx, '#c79473', [eye[0], eye[1] - 0.001], 0.018, 0.0105);
    oval(ctx, '#f3eee2', eye, 0.0125, 0.0075);
    oval(ctx, '#2f2a24', [eye[0] + 0.0045, eye[1]], 0.0058, 0.0066);
  }
}

function honesty(ctx: Ctx) {
  const [wide, tall] = [0.19, 0.075];
  enamel(ctx, wide, tall, BRASS, '#6b4c17');
  letter(ctx, 'HONESTY BOX', [0, 0.05], 0.02, '#2a1a08', { ...heavy, wide: 0.15 });
  letter(ctx, 'We are detectives.', [0, 0.024], 0.0145, '#2a1a08', { ...plain, wide: 0.15 });
}

function dial(ctx: Ctx, size: number, ground: string) {
  oval(ctx, tone(BRASS, 0.75), [0, size / 2], size / 2, size / 2);
  oval(ctx, tone(BRASS, 1.15), [0, size / 2], size * 0.48, size * 0.48);
  oval(ctx, ground, [0, size / 2], size * 0.44, size * 0.44);
  return (turn: number, reach: number): Spot => [
    Math.sin(turn) * reach * size,
    size / 2 + Math.cos(turn) * reach * size,
  ];
}

function compass(ctx: Ctx) {
  const size = 0.2;
  const on = dial(ctx, size, '#f3ecd6');
  for (let i = 0; i < 32; i++) {
    const turn = (i / 32) * Math.PI * 2;
    line(ctx, INK, i % 4 ? 0.0012 : 0.0028, [on(turn, 0.37), on(turn, 0.42)]);
  }
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2;
    const reach = i % 2 ? 0.2 : 0.29;
    for (const side of [-1, 1])
      area(ctx, side > 0 ? NAVY : '#8fa4bd', [on(turn, reach), on(turn + side * 0.39, 0.075), on(0, 0)]);
  }
  for (const [i, name] of ['N', 'E', 'S', 'W'].entries()) {
    const [x, y] = on((i / 4) * Math.PI * 2, 0.335);
    letter(ctx, name, [x, y], 0.021, i ? INK : RED, { ...heavy, wide: 0.03 });
  }
}

function telegraph(ctx: Ctx) {
  const size = 0.28;
  const on = dial(ctx, size, '#f4eedd');
  const orders = ['STOP', 'SLOW', 'HALF', 'FULL', 'PANIC', 'HIDE', 'DRIFT'];
  for (const [i, words] of orders.entries()) {
    const turn = (i / orders.length) * Math.PI * 2;
    const edge = turn + Math.PI / orders.length;
    line(ctx, INK, 0.0018, [on(edge, 0.12), on(edge, 0.43)]);
    const [x, y] = on(turn, 0.31);
    letter(ctx, words, [x, y], 0.021, i > 3 ? RED : INK, { ...heavy, wide: 0.06 });
  }
  oval(ctx, tone(BRASS, 0.9), [0, size / 2], 0.03, 0.03);
}

function weather(ctx: Ctx) {
  const size = 0.22;
  const on = dial(ctx, size, '#f3ecd6');
  for (const [i, words] of ['LONDON', 'RAIN', 'DAMP', 'DRY?', 'SUN (OLD)', 'FOG', 'DRIZZLE'].entries()) {
    const [x, y] = on(-2.3 + i * 0.77, 0.315);
    letter(ctx, words, [x, y], 0.0135, INK, { ...plain, wide: 0.05 });
  }
  for (let i = 0; i < 40; i++) {
    const turn = -2.4 + (i / 39) * 4.8;
    line(ctx, INK, i % 5 ? 0.0009 : 0.0018, [on(turn, 0.39), on(turn, 0.425)]);
  }
  line(ctx, '#1b1a1c', 0.0045, [on(-1.53 + Math.PI, 0.1), on(-1.53, 0.26)]);
  line(ctx, BRASS, 0.003, [on(-2.1 + Math.PI, 0.1), on(-2.1, 0.24)]);
  oval(ctx, BRASS, on(0, 0), 0.008, 0.008);
}

const FLAGS: readonly (readonly [words: string, draw: (ctx: Ctx, x: number, y: number) => void])[] = [
  ['I need a tea', (ctx, x, y) => banded(ctx, x, y, ['#f2c12e', '#f2c12e', '#f2c12e'])],
  ['Hat overboard', (ctx, x, y) => banded(ctx, x, y, ['#c1291f', '#f4efe0', '#22437e'])],
  [
    'He is aboard',
    (ctx, x, y) => {
      banded(ctx, x, y, ['#f4efe0', '#f4efe0', '#f4efe0']);
      cross(ctx, [x + 0.04, y + 0.025], 0.016);
    },
  ],
  ['He is not', (ctx, x, y) => banded(ctx, x, y, ['#22437e', '#f4efe0', '#22437e'])],
  ['Ask again', (ctx, x, y) => banded(ctx, x, y, ['#1a1a1c', '#f2c12e', '#1a1a1c'])],
];

function banded(ctx: Ctx, x: number, y: number, inks: readonly string[]) {
  for (const [i, ink] of inks.entries()) {
    ctx.fillStyle = ink;
    ctx.fillRect(x + (i * 0.08) / inks.length, y, 0.08 / inks.length + 0.0005, 0.05);
  }
}

function signals(ctx: Ctx) {
  const [wide, tall] = [0.32, 0.42];
  enamel(ctx, wide, tall, '#efe6cd', NAVY);
  letter(ctx, 'SIGNALS', [0, 0.382], 0.032, NAVY, { ...heavy, wide: 0.2 });
  for (const [i, [words, draw]] of FLAGS.entries()) {
    const y = 0.3 - i * 0.068;
    draw(ctx, -0.135, y);
    ctx.strokeStyle = tone(INK, 1, 0.6);
    ctx.lineWidth = 0.0012;
    ctx.strokeRect(-0.135, y, 0.08, 0.05);
    letter(ctx, words, [0.047, y + 0.024], 0.0215, INK, { ...plain, wide: 0.17 });
  }
}

const pictures = {
  teas: pane(0.42, 0.5, 760, teas),
  river: pane(0.66, 0.46, 760, river),
  chart: pane(0.56, 0.36, 720, chart),
  overboard: pane(0.3, 0.38, 800, overboard),
  wanted: pane(0.3, 0.42, 700, wanted),
  honesty: pane(0.19, 0.075, 1100, honesty),
  paper: pane(0.47, 0.33, 850, paper),
  compass: pane(0.2, 0.2, 900, compass),
  telegraph: pane(0.28, 0.28, 900, telegraph),
  weather: pane(0.22, 0.22, 1000, weather),
  signals: pane(0.32, 0.42, 700, signals),
  helm: pane(0.62, 0.06, 900, strip('Do not speak to the skipper. He answers.', 0.62, 0.06, NAVY, PAPER)),
  rock: pane(0.62, 0.055, 900, strip('Kindly do not rock the boat', 0.62, 0.055, PAPER, NAVY)),
  swim: pane(0.62, 0.055, 900, strip('Swimmers travel free', 0.62, 0.055, PAPER, NAVY)),
  jackets: pane(0.5, 0.075, 800, strip('LIFE JACKETS. One size, wrong.', 0.5, 0.075, '#f4ead0', RED)),
  gate: pane(0.62, 0.13, 800, strip('THE THAMES STARTS HERE', 0.62, 0.13, RED, PAPER)),
  gap: pane(0.62, 0.13, 800, strip('MIND THE GAP. IT IS WET.', 0.62, 0.13, RED, PAPER)),
  crew: pane(0.26, 0.075, 900, strip('CREW ONLY', 0.26, 0.075, PAPER, RED)),
} satisfies Record<string, Picture>;

export type FerryPrint = keyof typeof pictures;
export const ferryPrints = printBook<FerryPrint>('ferry-inside', pictures);
