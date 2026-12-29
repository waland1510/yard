import * as THREE from 'three';
import { area, CROWD, face, type Look, line, NECK, oval, type Spot, shaded, tone, torso } from './painted-people';
import { type Picture, printBook } from './print-book';
import { INK, letter, NAVY, PAPER, pane, paragraph, RED, SANS, SERIF, speckle } from './print-kit';
import { makeRng } from './rng';
import { dialFace } from './stock-art';
import type { Ctx } from './street-atlas';
import { PAINTINGS } from './window-paintings';

const HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';
const heavy = { face: SERIF, weight: 800 } as const;
const plain = { face: SANS, weight: 600 } as const;
const scrawl = { face: HAND, weight: 700 } as const;

function fill(ctx: Ctx, wide: number, tall: number, ground: string, light = 1.05, dark = 0.9) {
  ctx.fillStyle = shaded(ctx, ground, [-wide / 2, tall], [wide / 2, 0], light, dark);
  ctx.fillRect(-wide / 2, 0, wide, tall);
}

function typing(
  ctx: Ctx,
  seed: number,
  [x, top, wide]: readonly [number, number, number],
  rows: number,
  gap: number,
  ink = INK
) {
  const rng = makeRng(seed);
  ctx.fillStyle = tone(ink, 1, 0.72);
  for (let row = 0; row < rows; row++) {
    if (rng() < 0.1) continue;
    let at = x;
    const end = x + wide * (rng() < 0.25 ? 0.3 + rng() * 0.5 : 0.94 + rng() * 0.06);
    while (at < end) {
      const word = Math.min(end - at, wide * (0.04 + rng() * 0.11));
      ctx.fillRect(at, top - row * gap, word, gap * 0.42);
      at += word + wide * 0.022;
    }
  }
}

const sheetOf = (seed: number, title: string, stamp?: string): Picture =>
  pane(0.21, 0.297, 420, (ctx) => {
    fill(ctx, 0.21, 0.297, '#f0ebdd', 1.02, 0.95);
    letter(ctx, title, [0, 0.264], 0.019, INK, { ...heavy, wide: 0.17 });
    typing(ctx, seed, [-0.083, 0.232, 0.166], 17, 0.0112);
    if (!stamp) return;
    ctx.save();
    ctx.translate(0.028, 0.062);
    ctx.rotate(0.22);
    ctx.strokeStyle = RED;
    ctx.lineWidth = 0.003;
    ctx.strokeRect(-0.052, -0.016, 0.104, 0.032);
    letter(ctx, stamp, [0, 0], 0.02, RED, { ...plain, wide: 0.09 });
    ctx.restore();
  });

const mugshot = (look: Look, name: string, turn: number): Picture =>
  pane(0.15, 0.2, 620, (ctx) => {
    fill(ctx, 0.15, 0.2, '#f1ecdf');
    ctx.save();
    ctx.beginPath();
    ctx.rect(-0.066, 0.045, 0.132, 0.146);
    ctx.clip();
    fill(ctx, 0.15, 0.2, '#9aa0a2', 1.1, 0.7);
    for (const y of [0.09, 0.12, 0.15, 0.18]) {
      ctx.fillStyle = 'rgba(40, 44, 48, 0.35)';
      ctx.fillRect(-0.07, y, 0.14, 0.0016);
    }
    ctx.translate(0, 0.082);
    ctx.scale(0.36, 0.36);
    torso(ctx, [0, 0], look);
    face(ctx, [0, NECK], look, turn);
    ctx.restore();
    letter(ctx, name, [0, 0.024], 0.018, INK, { ...scrawl, wide: 0.13 });
  });

function townPlan(ctx: Ctx, [w, h]: Spot) {
  fill(ctx, w, h, '#e6dcc0', 1.04, 0.94);
  const at = (x: number, y: number): Spot => [x * w, y * h];
  const rng = makeRng(404);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [rng() - 0.5, rng()];
    const long = 0.05 + rng() * 0.2;
    const lean = rng() < 0.5 ? 0.12 : 1.4;
    line(ctx, i % 5 ? 'rgba(150, 134, 104, 0.55)' : 'rgba(206, 150, 88, 0.9)', i % 5 ? 0.0022 : 0.005, [
      at(x, y),
      at(x + Math.cos(lean) * long, y + Math.sin(lean) * long),
    ]);
  }
  for (const [x, y, rx, ry] of [
    [-0.34, 0.76, 0.1, 0.07],
    [0.08, 0.86, 0.08, 0.06],
    [0.36, 0.22, 0.11, 0.08],
    [-0.12, 0.2, 0.07, 0.06],
  ])
    oval(ctx, '#a3bd86', at(x, y), w * rx, h * ry, 0.2);
  line(ctx, '#7ea9bd', h * 0.07, [
    at(-0.54, 0.3),
    at(-0.36, 0.42),
    at(-0.24, 0.28),
    at(-0.08, 0.38),
    at(0.02, 0.58),
    at(0.16, 0.5),
    at(0.28, 0.6),
    at(0.4, 0.44),
    at(0.54, 0.5),
  ]);
  for (const [colour, route] of [
    [RED, [at(-0.48, 0.66), at(-0.2, 0.62), at(0.12, 0.72), at(0.48, 0.66)]],
    ['#2f5a8a', [at(-0.3, 0.02), at(-0.16, 0.48), at(-0.06, 0.98)]],
    ['#3f8a55', [at(0.1, 0.02), at(0.16, 0.46), at(0.34, 0.98)]],
    ['#23211f', [at(-0.46, 0.94), at(-0.2, 0.5), at(0.2, 0.36), at(0.46, 0.06)]],
  ] as const) {
    line(ctx, colour, 0.009, route);
    for (const stop of route) {
      oval(ctx, colour, stop, 0.013, 0.013);
      oval(ctx, '#fbf7ea', stop, 0.008, 0.008);
    }
  }
  letter(ctx, 'METROPOLITAN DISTRICTS', [0, h * 0.94], h * 0.05, INK, { ...heavy, wide: w * 0.5 });
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.004;
  ctx.strokeRect(-w / 2 + 0.014, 0.014, w - 0.028, h - 0.028);
}

const PINS: readonly Spot[] = [
  [-0.2, 0.62],
  [0.12, 0.72],
  [0.16, 0.5],
  [0.34, 0.24],
  [-0.36, 0.42],
];

const caseBoard = (ctx: Ctx) => {
  fill(ctx, 1.44, 0.92, '#eef0ee', 1.02, 0.95);
  letter(ctx, 'CASE 24: MR X', [-0.36, 0.83], 0.09, '#26415f', { ...scrawl, wide: 0.62 });
  line(ctx, '#26415f', 0.006, [
    [-0.66, 0.775],
    [-0.06, 0.783],
  ]);
  const stops: readonly Spot[] = [
    [-0.6, 0.6],
    [-0.36, 0.48],
    [-0.14, 0.66],
    [0.1, 0.42],
    [0.38, 0.6],
  ];
  line(ctx, RED, 0.011, stops);
  for (const [i, at] of stops.entries()) {
    oval(ctx, '#26415f', at, 0.026, 0.026);
    letter(ctx, `${[46, 89, 13, 115, 157][i]}`, [at[0] + 0.012, at[1] + 0.056], 0.045, '#26415f', {
      ...scrawl,
      wide: 0.1,
    });
  }
  oval(ctx, RED, [0.38, 0.6], 0.044, 0.044);
  letter(ctx, '?', [0.58, 0.63], 0.2, RED, { ...scrawl, wide: 0.2 });
  letter(ctx, 'last seen: TAXI', [0.36, 0.82], 0.055, '#2f7a4a', { ...scrawl, wide: 0.46 });
  for (const [i, note] of ['ask the', 'ferry!', 'tickets?', 'biscuits'].entries()) {
    const x = -0.58 + i * 0.2;
    ctx.fillStyle = shaded(
      ctx,
      ['#f2d65f', '#f2a680', '#a6d4ae', '#f2d65f'][i],
      [x - 0.08, 0.3],
      [x + 0.08, 0.12],
      1.04,
      0.86
    );
    ctx.fillRect(x - 0.08, 0.12, 0.16, 0.16);
    letter(ctx, note, [x, 0.2], 0.036, INK, { ...scrawl, wide: 0.14 });
  }
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#3f7a9a' : '#6fa07a';
    ctx.fillRect(0.3 + i * 0.062, 0.1, 0.044, 0.08 + ((i * 3) % 5) * 0.034);
  }
};

const screenOf = (draw: (ctx: Ctx) => void, ground: string): Picture =>
  pane(0.5, 0.3, 420, (ctx) => {
    ctx.fillStyle = ground;
    ctx.fillRect(-0.25, 0, 0.5, 0.3);
    draw(ctx);
  });

const glassDoor = (...words: readonly string[]): Picture =>
  pane(0.68, 0.98, 300, (ctx) => {
    fill(ctx, 0.68, 0.98, '#d9d3b6', 1.06, 0.84);
    speckle(ctx, 9, 0.68, 0.98, 1500, ['rgba(255, 255, 255, 0.25)', 'rgba(110, 100, 74, 0.16)']);
    words.forEach((word, i) => {
      letter(ctx, word, [0, 0.6 - i * 0.14], 0.115, '#2a2118', { ...heavy, wide: 0.58 });
    });
    ctx.strokeStyle = 'rgba(42, 33, 24, 0.8)';
    ctx.lineWidth = 0.005;
    ctx.strokeRect(-0.3, 0.05, 0.6, 0.88);
  });

const chalked = (wide: number, tall: number, title: string, rows: readonly (readonly [string, string])[]): Picture =>
  pane(wide, tall, 420, (ctx) => {
    fill(ctx, wide, tall, '#26302c', 1.1, 0.84);
    speckle(ctx, 5, wide, tall, 700, ['rgba(230, 236, 228, 0.09)', 'rgba(0, 0, 0, 0.12)']);
    letter(ctx, title, [0, tall - 0.085], 0.1, '#f3e6b8', { ...scrawl, wide: wide * 0.8 });
    const gap = (tall - 0.22) / rows.length;
    for (const [i, [what, price]] of rows.entries()) {
      const y = tall - 0.2 - i * gap;
      ctx.save();
      ctx.textAlign = 'left';
      letter(ctx, what, [-wide * 0.17, y], gap * 0.62, '#eef0e8', { ...scrawl, wide: wide * 0.54 });
      ctx.restore();
      letter(ctx, price, [wide * 0.36, y], gap * 0.62, '#f0b0a0', { ...scrawl, wide: wide * 0.2 });
    }
  });

const badge = (word: string, ground: string, ink: string): Picture =>
  pane(0.08, 0.1, 700, (ctx) => {
    fill(ctx, 0.08, 0.1, ground, 1.15, 0.75);
    oval(ctx, ink, [0, 0.058], 0.03, 0.03);
    oval(ctx, ground, [0, 0.058], 0.025, 0.025);
    letter(ctx, word, [0, 0.058], 0.02, ink, { ...heavy, wide: 0.046 });
    letter(ctx, 'ALE', [0, 0.016], 0.014, ink, { ...plain, wide: 0.05 });
  });

const bottleLabel = (word: string, ground: string, ink: string): Picture =>
  pane(0.09, 0.08, 500, (ctx) => {
    fill(ctx, 0.09, 0.08, ground, 1.08, 0.85);
    ctx.fillStyle = ink;
    ctx.fillRect(-0.045, 0.066, 0.09, 0.006);
    ctx.fillRect(-0.045, 0.008, 0.09, 0.006);
    letter(ctx, word, [0, 0.038], 0.026, ink, { ...heavy, wide: 0.074 });
  });

function persian(ctx: Ctx, [w, h]: Spot, [field, edge, thread, spot]: readonly [string, string, string, string]) {
  fill(ctx, w, h, edge, 1, 0.95);
  const inset = (by: number, ink: string) => {
    ctx.fillStyle = ink;
    ctx.fillRect(-w / 2 + by, by, w - by * 2, h - by * 2);
  };
  inset(0.05, thread);
  inset(0.065, edge);
  for (const along of [0, 1]) {
    const [long, count] = along ? [h, Math.round(h / 0.14)] : [w, Math.round(w / 0.14)];
    for (let i = 0; i < count; i++)
      for (const side of [-1, 1]) {
        const off = ((i + 0.5) / count - 0.5) * long;
        const at: Spot = along ? [side * (w / 2 - 0.13), h / 2 + off] : [off, h / 2 + side * (h / 2 - 0.13)];
        area(ctx, i % 2 ? thread : spot, [
          [at[0] - 0.045, at[1]],
          [at[0], at[1] + 0.045],
          [at[0] + 0.045, at[1]],
          [at[0], at[1] - 0.045],
        ]);
        oval(ctx, edge, at, 0.016, 0.016);
      }
  }
  inset(0.2, thread);
  inset(0.215, field);
  const medal = (size: number, ink: string) => {
    area(
      ctx,
      ink,
      Array.from({ length: 24 }, (_, i): Spot => {
        const [turn, reach] = [(i / 24) * Math.PI * 2, size * (i % 2 ? 0.82 : 1)];
        return [Math.sin(turn) * reach * 1.35, h / 2 + Math.cos(turn) * reach];
      })
    );
  };
  medal(h * 0.27, thread);
  medal(h * 0.25, edge);
  medal(h * 0.17, spot);
  medal(h * 0.1, field);
  medal(h * 0.04, thread);
  const rng = makeRng(31);
  for (let i = 0; i < 90; i++) {
    const at: Spot = [(rng() - 0.5) * (w - 0.52), h / 2 + (rng() - 0.5) * (h - 0.52)];
    if (Math.hypot(at[0] / 1.35, at[1] - h / 2) < h * 0.29) continue;
    oval(ctx, i % 3 ? thread : spot, at, 0.018, 0.018);
    oval(ctx, edge, at, 0.008, 0.008);
  }
}

const TREAD = 170;
const rugOf = (draw: (ctx: Ctx, size: Spot) => void): Picture => pane(2, 1.4, TREAD, (ctx) => draw(ctx, [2, 1.4]));

const pictures = {
  ...PAINTINGS,
  page: sheetOf(1, 'STATEMENT'),
  memo: sheetOf(2, 'MEMORANDUM', 'URGENT'),
  report: sheetOf(3, 'SIGHTINGS', 'SECRET'),
  rota: sheetOf(4, 'NIGHT DUTY'),
  mugOne: mugshot(CROWD[7], 'Mr X?', -0.2),
  mugTwo: mugshot(CROWD[10], 'the cabbie', 0.3),
  mugThree: mugshot(CROWD[1], 'saw a coat', 0.2),
  mugFour: mugshot(CROWD[8], 'the ferryman', -0.35),
  wanted: pane(0.42, 0.6, 420, (ctx) => {
    fill(ctx, 0.42, 0.6, '#ead9ae', 1.04, 0.86);
    letter(ctx, 'WANTED', [0, 0.53], 0.095, INK, { ...heavy, wide: 0.36 });
    fill(ctx, 0.26, 0.001, '#ead9ae');
    ctx.fillStyle = '#b9ab88';
    ctx.fillRect(-0.12, 0.2, 0.24, 0.26);
    oval(ctx, '#2a2622', [0, 0.3], 0.062, 0.078);
    area(ctx, '#2a2622', [
      [-0.11, 0.2],
      [-0.075, 0.262],
      [0.075, 0.262],
      [0.11, 0.2],
    ]);
    oval(ctx, '#1d1a17', [0, 0.352], 0.112, 0.016);
    ctx.fillStyle = '#1d1a17';
    ctx.fillRect(-0.056, 0.352, 0.112, 0.06);
    letter(ctx, '?', [0, 0.3], 0.1, '#ead9ae', { ...heavy, wide: 0.1 });
    letter(ctx, 'MR X', [0, 0.15], 0.07, RED, { ...heavy, wide: 0.3 });
    paragraph(ctx, ['£500 for the right address', 'Ask any inspector'], 0.092, 0.027, 0.038, 0.36);
  }),
  map: pane(1.36, 0.9, 420, (ctx) => {
    townPlan(ctx, [1.36, 0.9]);
    for (const [x, y] of PINS) {
      oval(ctx, 'rgba(20, 14, 8, 0.4)', [x * 1.36 + 0.006, y * 0.9 - 0.006], 0.011, 0.011);
      oval(ctx, '#d0342c', [x * 1.36, y * 0.9], 0.011, 0.011);
    }
  }),
  plan: pane(0.5, 0.36, 420, (ctx) => {
    townPlan(ctx, [0.5, 0.36]);
    oval(ctx, 'rgba(176, 40, 32, 0.28)', [0.05, 0.19], 0.08, 0.08);
  }),
  board: pane(1.44, 0.92, 420, caseBoard),
  doorChief: glassDoor('CHIEF', 'INSPECTOR'),
  doorRecords: glassDoor('RECORDS'),
  doorLost: glassDoor('LOST', 'PROPERTY'),
  screenMap: screenOf((ctx) => {
    for (let i = 0; i < 9; i++) {
      line(ctx, 'rgba(90, 170, 210, 0.4)', 0.002, [
        [-0.25, i * 0.036],
        [0.25, i * 0.036 + 0.03],
      ]);
      line(ctx, 'rgba(90, 170, 210, 0.4)', 0.002, [
        [-0.23 + i * 0.058, 0],
        [-0.2 + i * 0.052, 0.3],
      ]);
    }
    const route: readonly Spot[] = [
      [-0.2, 0.06],
      [-0.1, 0.13],
      [0, 0.1],
      [0.08, 0.2],
      [0.18, 0.23],
    ];
    line(ctx, '#ffb25a', 0.007, route);
    for (const at of route) oval(ctx, '#ffe2a8', at, 0.008, 0.008);
    oval(ctx, '#ff5a48', [0.18, 0.23], 0.015, 0.015);
    letter(ctx, 'ALL UNITS', [-0.15, 0.27], 0.026, '#bfe6ff', { ...plain, wide: 0.16 });
  }, '#12283c'),
  screenList: screenOf((ctx) => {
    ctx.fillStyle = '#3f6fa0';
    ctx.fillRect(-0.25, 0.268, 0.5, 0.032);
    typing(ctx, 21, [-0.22, 0.236, 0.27], 12, 0.0185, '#33404e');
    ctx.fillStyle = '#93a7b8';
    ctx.fillRect(0.09, 0.12, 0.13, 0.12);
    oval(ctx, '#3b4650', [0.155, 0.172], 0.03, 0.038);
  }, '#dbe6ee'),
  keyboard: pane(0.42, 0.14, 420, (ctx) => {
    fill(ctx, 0.42, 0.14, '#2a2c31');
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 14; i++) {
        if (row === 0 && i > 3 && i < 9) continue;
        ctx.fillStyle = '#4a4e56';
        ctx.fillRect(-0.196 + i * 0.028, 0.014 + row * 0.03, 0.023, 0.024);
      }
    ctx.fillStyle = '#4a4e56';
    ctx.fillRect(-0.084, 0.014, 0.135, 0.024);
  }),
  clock: pane(0.3, 0.3, 420, (ctx) => dialFace(ctx, [0, 0.15], 0.126, 8.35, '#33363b')),
  newspaper: pane(0.62, 0.44, 420, (ctx) => {
    fill(ctx, 0.62, 0.44, '#e8e2d2', 1.03, 0.92);
    letter(ctx, 'THE EVENING SLEUTH', [0, 0.402], 0.05, INK, { ...heavy, wide: 0.56 });
    line(ctx, INK, 0.0022, [
      [-0.29, 0.372],
      [0.29, 0.372],
    ]);
    letter(ctx, 'FOG SEEN', [-0.155, 0.33], 0.054, INK, { ...heavy, wide: 0.27 });
    letter(ctx, 'IN A QUEUE', [-0.155, 0.278], 0.046, INK, { ...heavy, wide: 0.27 });
    for (const x of [-0.29, -0.195, -0.1]) typing(ctx, 31 + x * 100, [x, 0.236, 0.08], 21, 0.0106);
    ctx.fillStyle = '#7a7468';
    ctx.fillRect(0.02, 0.2, 0.26, 0.15);
    oval(ctx, '#2f2b27', [0.15, 0.252], 0.044, 0.056);
    ctx.fillStyle = '#2f2b27';
    ctx.fillRect(0.08, 0.294, 0.14, 0.012);
    ctx.fillRect(0.112, 0.3, 0.076, 0.036);
    for (const x of [0.02, 0.112, 0.204]) typing(ctx, 41 + x * 100, [x, 0.176, 0.078], 15, 0.0106);
    ctx.fillStyle = 'rgba(60, 54, 44, 0.35)';
    ctx.fillRect(-0.002, 0, 0.004, 0.44);
  }),
  music: pane(0.44, 0.3, 420, (ctx) => {
    fill(ctx, 0.44, 0.3, '#f1ead8', 1.02, 0.92);
    for (const x of [-0.2, 0.02])
      for (let row = 0; row < 5; row++) {
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = 'rgba(30, 26, 22, 0.7)';
          ctx.fillRect(x, 0.045 + row * 0.052 + i * 0.006, 0.18, 0.0012);
        }
        for (let i = 0; i < 9; i++) {
          const at: Spot = [x + 0.016 + i * 0.019, 0.045 + row * 0.052 + ((i * 7 + row * 3) % 6) * 0.005];
          oval(ctx, INK, at, 0.004, 0.003);
          line(ctx, INK, 0.0014, [
            [at[0] + 0.0035, at[1]],
            [at[0] + 0.0035, at[1] + 0.018],
          ]);
        }
      }
  }),
  keys: pane(1.2, 0.15, 300, (ctx) => {
    fill(ctx, 1.2, 0.15, '#efe9da', 1.02, 0.97);
    for (let i = 0; i <= 52; i++) {
      const x = -0.6 + (i / 52) * 1.2;
      ctx.fillStyle = 'rgba(40, 34, 28, 0.7)';
      ctx.fillRect(x - 0.0007, 0, 0.0014, 0.15);
      if ([0, 3].includes(i % 7)) continue;
      ctx.fillStyle = '#17130f';
      ctx.fillRect(x - 0.0068, 0.054, 0.0136, 0.096);
    }
  }),
  radio: pane(0.5, 0.3, 420, (ctx) => {
    fill(ctx, 0.5, 0.3, '#8d5a34', 1.15, 0.72);
    ctx.fillStyle = '#cdb684';
    ctx.fillRect(-0.225, 0.04, 0.27, 0.23);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = 'rgba(80, 54, 28, 0.5)';
      ctx.fillRect(-0.222 + i * 0.0112, 0.04, 0.003, 0.23);
    }
    oval(ctx, '#f8e6ae', [0.145, 0.195], 0.075, 0.056);
    for (let i = 0; i < 9; i++)
      line(ctx, INK, 0.0022, [
        [0.145 - Math.cos(0.4 + i * 0.29) * 0.066, 0.185 + Math.sin(0.4 + i * 0.29) * 0.048],
        [0.145 - Math.cos(0.4 + i * 0.29) * 0.055, 0.185 + Math.sin(0.4 + i * 0.29) * 0.04],
      ]);
    line(ctx, RED, 0.003, [
      [0.145, 0.165],
      [0.17, 0.232],
    ]);
    for (const x of [0.1, 0.19]) {
      oval(ctx, '#2a1a12', [x, 0.08], 0.026, 0.026);
      oval(ctx, '#5a3c28', [x - 0.004, 0.084], 0.017, 0.017);
    }
  }),
  photoOne: pane(0.15, 0.2, 520, (ctx) => {
    fill(ctx, 0.15, 0.2, '#d8cbb0', 1.05, 0.8);
    for (const [who, x, size] of [
      [4, -0.024, 0.32],
      [0, 0.03, 0.34],
    ]) {
      ctx.save();
      ctx.translate(x, 0.07);
      ctx.scale(size, size);
      torso(ctx, [0, 0], CROWD[who]);
      face(ctx, [0, NECK], CROWD[who], x * 6);
      ctx.restore();
    }
  }),
  photoTwo: pane(0.12, 0.15, 520, (ctx) => {
    fill(ctx, 0.12, 0.15, '#c9d2cf', 1.05, 0.8);
    ctx.translate(0, 0.05);
    ctx.scale(0.36, 0.36);
    torso(ctx, [0, 0], CROWD[11]);
    face(ctx, [0, NECK], CROWD[11], 0.2);
  }),
  plate: pane(0.24, 0.24, 420, (ctx) => {
    oval(ctx, '#eee8da', [0, 0.12], 0.12, 0.12);
    ctx.strokeStyle = '#3f6f9a';
    ctx.lineWidth = 0.012;
    ctx.beginPath();
    ctx.ellipse(0, 0.12, 0.1, 0.1, 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 10; i++)
      oval(ctx, '#6f95b8', [Math.sin(i * 0.628) * 0.1, 0.12 + Math.cos(i * 0.628) * 0.1], 0.009, 0.009);
    area(ctx, '#4f7ba4', [
      [-0.045, 0.09],
      [0, 0.165],
      [0.045, 0.09],
    ]);
    line(ctx, '#4f7ba4', 0.008, [
      [-0.055, 0.08],
      [0.055, 0.08],
    ]);
  }),
  rugRed: rugOf((ctx, size) => persian(ctx, size, ['#6e2222', '#27334f', '#d9c394', '#a8503a'])),
  rugBlue: rugOf((ctx, size) => persian(ctx, size, ['#2f4a63', '#6a2a2a', '#dccba4', '#5f8494'])),
  rugStriped: rugOf((ctx, [w, h]) => {
    fill(ctx, w, h, '#d9ccb0', 1, 0.97);
    for (const [i, ink] of ['#b5643c', '#4f6b66', '#d9a648', '#8d3f38', '#4f6b66', '#b5643c'].entries()) {
      ctx.fillStyle = ink;
      ctx.fillRect(-w / 2 + 0.12 + i * ((w - 0.24) / 6), 0, 0.13, h);
      ctx.fillStyle = '#efe6d0';
      ctx.fillRect(-w / 2 + 0.31 + i * ((w - 0.24) / 6), 0, 0.025, h);
    }
  }),
  menu: chalked(1.2, 0.8, 'Today', [
    ['Flat white', '3.10'],
    ['Tea for two', '4.20'],
    ['Hot chocolate', '3.60'],
    ['Alibi brownie', '2.80'],
    ['Cheese toastie', '5.40'],
  ]),
  specials: chalked(0.7, 0.9, 'Specials', [
    ['Pie & mash', '9.50'],
    ['Fish on Friday', '11'],
    ['Quiz night', 'Thu'],
    ['No detectives', 'ever'],
  ]),
  ales: pane(1.1, 0.62, 400, (ctx) => {
    const glass = ctx.createLinearGradient(-0.5, 0.6, 0.5, 0);
    glass.addColorStop(0, '#8d8a7a');
    glass.addColorStop(0.45, '#5c5a50');
    glass.addColorStop(0.55, '#8f8b78');
    glass.addColorStop(1, '#4f4b42');
    ctx.fillStyle = glass;
    ctx.fillRect(-0.55, 0, 1.1, 0.62);
    ctx.strokeStyle = '#d9b65c';
    ctx.lineWidth = 0.012;
    ctx.strokeRect(-0.5, 0.05, 1, 0.52);
    letter(ctx, 'THE YARD ARMS', [0, 0.42], 0.12, '#e8c870', { ...heavy, wide: 0.86 });
    letter(ctx, 'FINE ALES & STOUT', [0, 0.27], 0.066, '#f0e6c8', { ...plain, wide: 0.7 });
    letter(ctx, 'EST. 1829', [0, 0.15], 0.06, '#e8c870', { ...heavy, wide: 0.4 });
  }),
  darts: pane(0.46, 0.46, 420, (ctx) => {
    oval(ctx, '#17130f', [0, 0.23], 0.228, 0.228);
    for (let i = 0; i < 20; i++) {
      const [from, to] = [((i - 0.5) / 20) * Math.PI * 2, ((i + 0.5) / 20) * Math.PI * 2];
      const wedge = (low: number, high: number, ink: string) =>
        area(ctx, ink, [
          [Math.sin(from) * low, 0.23 + Math.cos(from) * low],
          [Math.sin(from) * high, 0.23 + Math.cos(from) * high],
          [Math.sin(to) * high, 0.23 + Math.cos(to) * high],
          [Math.sin(to) * low, 0.23 + Math.cos(to) * low],
        ]);
      wedge(0.02, 0.17, i % 2 ? '#1d1a16' : '#e9dcba');
      wedge(0.17, 0.18, i % 2 ? '#b02a24' : '#2f7a45');
      wedge(0.1, 0.11, i % 2 ? '#b02a24' : '#2f7a45');
    }
    oval(ctx, '#2f7a45', [0, 0.23], 0.018, 0.018);
    oval(ctx, '#b02a24', [0, 0.23], 0.008, 0.008);
  }),
  tapRed: badge('YARD', '#8d2620', '#f0d58a'),
  tapGreen: badge('FOG', '#2c4a38', '#f0e4c0'),
  tapBlue: badge('X', '#22355a', '#f0d58a'),
  labelRed: bottleLabel('ALIBI', '#f0e6cc', '#8d2620'),
  labelBlack: bottleLabel('No. 24', '#1f1c1a', '#dcb860'),
  labelGreen: bottleLabel('GIN', '#dfe8d8', '#2c5a40'),
  coffee: pane(0.46, 0.62, 420, (ctx) => {
    fill(ctx, 0.46, 0.62, '#e9d9bc', 1.03, 0.9);
    oval(ctx, '#7a4a2c', [0, 0.3], 0.13, 0.05);
    area(ctx, '#f7f1e2', [
      [-0.13, 0.3],
      [0.13, 0.3],
      [0.09, 0.16],
      [-0.09, 0.16],
    ]);
    oval(ctx, '#f7f1e2', [0, 0.3], 0.13, 0.034);
    oval(ctx, '#5b3018', [0, 0.302], 0.112, 0.024);
    line(ctx, '#f7f1e2', 0.022, [
      [0.125, 0.28],
      [0.175, 0.255],
      [0.11, 0.2],
    ]);
    for (const x of [-0.05, 0, 0.05])
      line(ctx, 'rgba(122, 74, 44, 0.5)', 0.012, [
        [x, 0.35],
        [x + 0.02, 0.39],
        [x - 0.01, 0.43],
      ]);
    letter(ctx, 'STAY AWAKE', [0, 0.54], 0.066, '#5b3018', { ...plain, wide: 0.4 });
    letter(ctx, 'He never sleeps', [0, 0.085], 0.045, RED, { ...scrawl, wide: 0.38 });
  }),
  envelope: pane(0.22, 0.11, 420, (ctx) => {
    fill(ctx, 0.22, 0.11, PAPER);
    typing(ctx, 6, [-0.03, 0.062, 0.1], 3, 0.014);
    ctx.fillStyle = NAVY;
    ctx.fillRect(0.07, 0.075, 0.026, 0.026);
  }),
} satisfies Record<string, Picture>;

export type PrintName = keyof typeof pictures;
type Rect = readonly [u0: number, v0: number, u1: number, v1: number];

const book = printBook('window-prints', pictures);
export const windowPrints = book.picture;

const cells = new Map<PrintName, Rect>();

export function cellOf(name: PrintName): Rect {
  let cell = cells.get(name);
  if (!cell) {
    const { uv } = book.printed(new THREE.PlaneGeometry(1, 1), name).attributes;
    cell = [uv.getX(2), uv.getY(2), uv.getX(1), uv.getY(1)];
    cells.set(name, cell);
  }
  return cell;
}

export const sizeOf = (name: PrintName): Spot => [pictures[name].wide, pictures[name].tall];
export const drawingOf = (name: PrintName): Picture['draw'] => pictures[name].draw;
