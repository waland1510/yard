import * as THREE from 'three';
import { paintedLater } from './paint-later';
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
import { makeRng } from './rng';
import { block } from './stock-art';
import type { Ctx } from './street-atlas';

const GOLD = '#d9b45c';

const BOATS = [
  ['09.10', 'Upstream', 'on time'],
  ['09.40', 'Downstream', 'with a duck'],
  ['10.15', 'Upstream again', 'slowly'],
  ['11.00', 'Round in a circle', 'Tuesdays'],
  ['12.30', 'Lunch', 'no boats'],
  ['13.05', 'Somewhere foggy', 'bring a torch'],
  ['14.20', 'Back here', 'to our surprise'],
  ['16.45', 'The far bank', 'one way only'],
] as const;

function write(ctx: Ctx, words: string, [x, y]: Spot, size: number, ink: string, wide: number, weight = 500) {
  ctx.save();
  letter(ctx, words, [x, y], size, ink, { face: SANS, weight, wide });
  ctx.restore();
}

function timetable(ctx: Ctx) {
  const [wide, tall] = [0.92, 0.7];
  enamel(ctx, wide, tall, PAPER, NAVY);
  ctx.fillStyle = shaded(ctx, NAVY, [0, tall], [0, tall - 0.13], 1.2, 0.9);
  ctx.fillRect(-wide / 2 + 0.006, tall - 0.132, wide - 0.012, 0.126);
  letter(ctx, 'RIVER BOATS', [0, tall - 0.068], 0.07, '#fdf6e4', { face: SERIF, weight: 700, wide: 0.6 });
  for (const side of [-1, 1]) {
    const x = side * 0.38;
    line(ctx, GOLD, 0.006, [
      [x, tall - 0.1],
      [x, tall - 0.036],
    ]);
    line(ctx, GOLD, 0.006, [
      [x - 0.026, tall - 0.052],
      [x + 0.026, tall - 0.052],
    ]);
    line(ctx, GOLD, 0.006, [
      [x - 0.03, tall - 0.08],
      [x - 0.018, tall - 0.1],
      [x, tall - 0.106],
      [x + 0.018, tall - 0.1],
      [x + 0.03, tall - 0.08],
    ]);
  }
  for (const [i, [time, way, note]] of BOATS.entries()) {
    const y = tall - 0.178 - i * 0.051;
    if (i % 2) {
      ctx.fillStyle = 'rgba(29, 47, 82, 0.09)';
      ctx.fillRect(-wide / 2 + 0.03, y - 0.0255, wide - 0.06, 0.051);
    }
    write(ctx, time, [-0.35, y], 0.034, RED, 0.13, 700);
    write(ctx, way, [-0.08, y], 0.034, INK, 0.36, 600);
    write(ctx, note, [0.27, y], 0.029, '#5a5246', 0.28);
  }
  for (const x of [-0.27, 0.115]) {
    ctx.fillStyle = 'rgba(29, 47, 82, 0.4)';
    ctx.fillRect(x, 0.114, 0.002, 0.43);
  }
  ctx.fillStyle = NAVY;
  ctx.fillRect(-wide / 2 + 0.03, 0.1, wide - 0.06, 0.003);
  write(ctx, 'The last boat has always just left.', [0, 0.066], 0.034, RED, 0.8, 700);
  write(ctx, 'Gentlemen in large hats pay in advance.', [0, 0.03], 0.024, '#5a5246', 0.8);
  screws(ctx, wide, tall, 0.018);
  speckle(ctx, 31, wide, tall, 60, ['rgba(122, 74, 38, 0.35)', 'rgba(60, 50, 40, 0.25)']);
}

function rules(ctx: Ctx) {
  const [wide, tall] = [0.44, 0.58];
  enamel(ctx, wide, tall, '#1f4d3e', '#e9dfc2');
  letter(ctx, 'NOTICE', [0, tall - 0.07], 0.07, '#f7eed4', { face: SERIF, weight: 700, wide: 0.32 });
  ctx.fillStyle = GOLD;
  ctx.fillRect(-0.12, tall - 0.115, 0.24, 0.004);
  paragraph(
    ctx,
    [
      'Passengers may not',
      'run along the pier,',
      'feed the captain,',
      'leap for the boat,',
      'or travel disguised',
      'as luggage.',
    ],
    0.42,
    0.036,
    0.047,
    0.36,
    '#f7eed4'
  );
  letter(ctx, 'Seagulls bite.', [0, 0.085], 0.04, GOLD, { face: SERIF, weight: 700, wide: 0.34 });
  write(ctx, 'BY ORDER', [0, 0.036], 0.022, '#cfe0d4', 0.2, 700);
  screws(ctx, wide, tall, 0.018);
  speckle(ctx, 77, wide, tall, 34, ['rgba(120, 70, 36, 0.55)', 'rgba(240, 240, 220, 0.2)']);
}

function tides(ctx: Ctx) {
  const [wide, tall] = [0.4, 0.56];
  ctx.fillStyle = '#6d5136';
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.fillStyle = '#20282a';
  ctx.fillRect(-wide / 2 + 0.024, 0.024, wide - 0.048, tall - 0.048);
  const rng = makeRng(19);
  for (let i = 0; i < 16; i++) {
    const [x, y] = [(rng() - 0.5) * 0.28, 0.06 + rng() * 0.42];
    line(ctx, 'rgba(226, 232, 226, 0.05)', 0.04, [
      [x, y],
      [x + (rng() - 0.5) * 0.12, y + 0.02],
    ]);
  }
  const chalk = (words: string, y: number, size: number, ink = '#eef0e6') =>
    letter(ctx, words, [0, y], size, ink, {
      face: '"Bradley Hand", "Comic Sans MS", cursive',
      weight: 700,
      wide: 0.32,
    });
  chalk('High tide', 0.475, 0.052, '#a9d3dc');
  chalk('quite soon', 0.42, 0.044);
  chalk('Low tide', 0.335, 0.052, '#a9d3dc');
  chalk('after that', 0.28, 0.044);
  chalk('Eels', 0.195, 0.052, '#f3d06a');
  chalk('ask the eels', 0.14, 0.044);
  const wave: Spot[] = Array.from({ length: 25 }, (_, i) => [-0.13 + i * 0.0108, 0.072 + Math.sin(i * 0.95) * 0.009]);
  line(ctx, '#a9d3dc', 0.005, wave);
}

function rescue(ctx: Ctx) {
  const [wide, tall] = [0.62, 0.96];
  ctx.fillStyle = shaded(ctx, '#ece5d3', [-wide / 2, tall], [wide / 2, 0], 1.04, 0.86);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  for (let x = -wide / 2 + 0.124; x < wide / 2 - 0.02; x += 0.124) {
    ctx.fillStyle = 'rgba(60, 48, 34, 0.45)';
    ctx.fillRect(x - 0.0015, 0, 0.003, tall);
  }
  ctx.fillStyle = shaded(ctx, RED, [0, tall], [0, tall - 0.12], 1.12, 0.92);
  ctx.fillRect(-wide / 2, tall - 0.13, wide, 0.13);
  letter(ctx, 'LIFEBUOY', [0, tall - 0.066], 0.082, '#fdf6e4', { face: SANS, weight: 700, wide: 0.5 });
  ctx.fillStyle = shaded(ctx, RED, [0, 0.14], [0, 0], 1.12, 0.92);
  ctx.fillRect(-wide / 2, 0, wide, 0.135);
  write(ctx, 'For people in the water.', [0, 0.092], 0.037, '#fdf6e4', 0.54, 700);
  write(ctx, 'Not for people on the run.', [0, 0.044], 0.035, '#fdf6e4', 0.54);
  screws(ctx, wide, tall, 0.022, '#9a9484');
  speckle(ctx, 53, wide, tall, 50, ['rgba(120, 74, 40, 0.35)', 'rgba(60, 50, 40, 0.2)']);
}

const boards = (wood: string, seed: number, stencil: (ctx: Ctx) => void) => (ctx: Ctx) => {
  const [wide, tall] = [0.56, 0.44];
  for (let i = 0; i < 4; i++) {
    const y = i * 0.11;
    block(ctx, wood, -wide / 2, y + 0.002, wide, 0.106);
    grain(ctx, seed + i, [-wide / 2, y + 0.002, wide, 0.106], wood, false);
  }
  stencil(ctx);
  for (const x of [-wide / 2, wide / 2 - 0.06]) block(ctx, wood, x, 0, 0.06, tall);
  for (const x of [-wide / 2 + 0.03, wide / 2 - 0.03])
    for (const y of [0.03, 0.055, 0.14, 0.165, 0.25, 0.275, 0.36, 0.385])
      oval(ctx, 'rgba(40, 32, 26, 0.85)', [x, y], 0.004, 0.004);
  speckle(ctx, seed, wide, tall, 40, ['rgba(50, 36, 22, 0.4)', 'rgba(240, 224, 190, 0.2)']);
};

const stamped = (ctx: Ctx, words: string, at: Spot, size: number, wide: number, ink = 'rgba(30, 26, 24, 0.82)') =>
  letter(ctx, words, at, size, ink, { face: '"Arial Narrow", Impact, sans-serif', weight: 700, wide });

function wayUp(ctx: Ctx) {
  stamped(ctx, 'THIS WAY UP', [0, 0.3], 0.07, 0.4);
  for (const x of [-0.09, 0.09])
    area(ctx, 'rgba(30, 26, 24, 0.82)', [
      [x, 0.06],
      [x + 0.05, 0.125],
      [x + 0.02, 0.125],
      [x + 0.02, 0.22],
      [x - 0.02, 0.22],
      [x - 0.02, 0.125],
      [x - 0.05, 0.125],
    ]);
}

function eels(ctx: Ctx) {
  stamped(ctx, 'EELS', [0, 0.27], 0.15, 0.36, 'rgba(142, 34, 30, 0.85)');
  stamped(ctx, 'NOT TO BE TICKLED', [0, 0.11], 0.05, 0.38);
}

const PRINTS = {
  times: pane(0.92, 0.7, 620, timetable),
  rules: pane(0.44, 0.58, 620, rules),
  tides: pane(0.4, 0.56, 500, tides),
  rescue: pane(0.62, 0.96, 460, rescue),
  wayUp: pane(0.56, 0.44, 420, boards('#a9824f', 5, wayUp)),
  eels: pane(0.56, 0.44, 420, boards('#8d6a45', 9, eels)),
  step: pane(0.62, 0.11, 620, strip('MIND THE GAP. IT IS WET.', 0.62, 0.11, '#c8942e', '#241d14')),
  bell: pane(0.24, 0.1, 640, strip('RING FOR BOAT', 0.24, 0.1, PAPER, NAVY)),
} as const satisfies Record<string, Picture>;

export const pierPrints = printBook('pier-prints', PRINTS);
export type PierPrint = keyof typeof PRINTS;

export const NAME_BOARD = { wide: 2.5, tall: 0.52 } as const;

export function pierNameBoard(name: string, iron: number): THREE.CanvasTexture {
  const { wide, tall } = NAME_BOARD;
  const canvas = document.createElement('canvas');
  const ground = `#${iron.toString(16).padStart(6, '0')}`;
  const paint = () => {
    [canvas.width, canvas.height] = [1280, Math.round((1280 * tall) / wide)];
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    const scale = canvas.width / wide;
    ctx.translate(canvas.width / 2, canvas.height);
    ctx.scale(scale, -scale);
    ctx.fillStyle = shaded(ctx, ground, [-wide / 2, tall], [wide / 2, 0], 1.06, 0.8);
    ctx.fillRect(-wide / 2, 0, wide, tall);
    ctx.strokeStyle = GOLD;
    for (const [inset, thick] of [
      [0.022, 0.012],
      [0.046, 0.004],
    ]) {
      ctx.lineWidth = thick;
      ctx.strokeRect(-wide / 2 + inset, inset, wide - inset * 2, tall - inset * 2);
    }
    for (const [low, ink] of [
      [0.082, tone(GOLD, 0.95)],
      [0.108, '#f7eed4'],
    ] as const)
      for (const side of [-1, 1])
        line(
          ctx,
          ink,
          0.007,
          Array.from({ length: 41 }, (_, i): Spot => [side * (0.12 + i * 0.024), low + Math.sin(i * 0.8) * 0.011])
        );
    oval(ctx, GOLD, [0, 0.096], 0.022, 0.022);
    const lettering = { face: SERIF, weight: 700, wide: 2.1 };
    letter(ctx, name, [0.008, 0.305], 0.23, tone(ground, 0.34), lettering);
    letter(ctx, name, [0, 0.313], 0.23, '#fdf3d6', lettering);
    speckle(ctx, 7, wide, tall, 70, ['rgba(20, 16, 12, 0.3)', 'rgba(255, 246, 220, 0.18)']);
    return canvas;
  };
  const made = paintedLater(new THREE.CanvasTexture(canvas), paint);
  made.colorSpace = THREE.SRGBColorSpace;
  made.anisotropy = 8;
  return made;
}
