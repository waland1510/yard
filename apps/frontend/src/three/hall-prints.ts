import { area, line, oval, type Spot, shaded, tone } from './painted-people';
import { type Picture, printBook } from './print-book';
import {
  enamel,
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

interface Line {
  ink: string;
  way: readonly Spot[];
  stops: readonly (readonly [x: number, y: number, name: string, dx: number, dy: number])[];
}

const LINES: readonly Line[] = [
  {
    ink: '#c22f28',
    way: [
      [-0.62, 0.3],
      [-0.4, 0.3],
      [-0.28, 0.42],
      [0.3, 0.42],
      [0.44, 0.56],
      [0.62, 0.56],
    ],
    stops: [
      [-0.52, 0.3, 'Alibi Road', 0, 0.034],
      [-0.16, 0.42, 'Baker’s Hat', 0, 0.034],
      [0.06, 0.42, 'Moustache Lane', 0, 0.034],
      [0.53, 0.56, 'Much Hiding', 0, 0.034],
    ],
  },
  {
    ink: '#1f4e9c',
    way: [
      [-0.5, 0.64],
      [-0.34, 0.64],
      [-0.28, 0.58],
      [-0.28, 0.2],
      [-0.18, 0.1],
      [0.5, 0.1],
    ],
    stops: [
      [-0.42, 0.64, 'Fog End', 0, 0.034],
      [-0.28, 0.53, 'Trenchcoat', 0.083, 0],
      [0.02, 0.1, 'Wrong Exit', 0, 0.034],
      [0.43, 0.1, 'Last Seen Here', 0, 0.034],
    ],
  },
  {
    ink: '#1d7a45',
    way: [
      [-0.62, 0.5],
      [-0.1, 0.5],
      [0.18, 0.22],
      [0.62, 0.22],
    ],
    stops: [
      [-0.5, 0.5, 'Suspect Park', 0, 0.034],
      [0.03, 0.37, 'Clue Corner', 0.09, 0.004],
      [0.5, 0.22, 'Teatime', 0, 0.034],
    ],
  },
  {
    ink: '#d9a021',
    way: [
      [0.18, 0.66],
      [0.18, 0.34],
      [0.3, 0.22],
      [0.3, 0.05],
    ],
    stops: [
      [0.18, 0.6, 'Upper Whisper', 0.1, 0],
      [0.18, 0.5, 'Lower Whisper', 0.1, 0],
    ],
  },
];

const CHANGES: readonly Spot[] = [
  [-0.28, 0.42],
  [-0.28, 0.5],
  [-0.02, 0.42],
  [0.18, 0.42],
  [0.3, 0.22],
  [0.3, 0.1],
];

function linesMap(ctx: Ctx) {
  const [wide, tall] = [1.36, 0.84];
  ctx.fillStyle = shaded(ctx, '#f4eedd', [-0.6, tall], [0.6, 0], 1.02, 0.9);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.lineJoin = 'round';
  line(ctx, '#a9cbdc', 0.05, [
    [-0.7, 0.16],
    [-0.44, 0.16],
    [-0.32, 0.28],
    [0.04, 0.28],
    [0.14, 0.18],
    [0.42, 0.18],
    [0.54, 0.3],
    [0.7, 0.3],
  ]);
  for (const { ink, way } of LINES) line(ctx, ink, 0.0125, way);
  const name = (words: string, at: Spot, size = 0.0205) =>
    letter(ctx, words, at, size, NAVY, { face: SANS, weight: 600, wide: 0.24 });
  for (const { ink, stops } of LINES)
    for (const [x, y, words, dx, dy] of stops) {
      ctx.fillStyle = ink;
      if (dy > 0.02) ctx.fillRect(x - 0.005, y, 0.01, 0.017);
      else ctx.fillRect(x, y - 0.005, 0.017, 0.01);
      name(words, [x + dx, y + dy]);
    }
  for (const at of CHANGES) {
    oval(ctx, INK, at, 0.0145, 0.0145);
    oval(ctx, '#fffaf0', at, 0.0095, 0.0095);
  }
  name('The Usual Place', [-0.128, 0.392], 0.0225);
  name('RIVER', [-0.54, 0.16], 0.017);
  oval(ctx, RED, [-0.02, 0.42], 0.0065, 0.0065);
  ctx.fillStyle = NAVY;
  ctx.fillRect(-wide / 2, 0.735, wide, 0.105);
  letter(ctx, 'THE UNDERGROUND', [0, 0.787], 0.062, PAPER, { face: SANS, weight: 700, wide: 0.86 });
  letter(ctx, 'You are at the red dot. So was he, ten minutes ago.', [-0.22, 0.034], 0.02, INK, {
    face: SERIF,
    weight: 500,
    wide: 0.6,
  });
  speckle(ctx, 4, wide, tall, 90, ['rgba(90, 70, 40, 0.16)', 'rgba(255, 255, 255, 0.3)']);
  for (const x of [-0.34, 0.34]) {
    ctx.fillStyle = 'rgba(90, 76, 50, 0.13)';
    ctx.fillRect(x, 0, 0.003, tall);
  }
}

function clockFace(ctx: Ctx) {
  const at: Spot = [0, 0.22];
  oval(ctx, '#201a16', at, 0.22, 0.22);
  oval(ctx, '#f6f0df', at, 0.205, 0.205);
  const round = (turn: number, far: number): Spot => [Math.sin(turn) * far, 0.22 + Math.cos(turn) * far];
  for (let i = 0; i < 60; i++) {
    const turn = (i / 60) * Math.PI * 2;
    line(ctx, INK, i % 5 ? 0.0022 : 0.006, [round(turn, i % 5 ? 0.184 : 0.178), round(turn, 0.196)]);
  }
  for (let i = 1; i <= 12; i++)
    letter(ctx, String(i), round((i / 12) * Math.PI * 2, 0.149), 0.04, INK, { face: SANS, weight: 700, wide: 0.05 });
  letter(ctx, 'MORE OR LESS', [0, 0.155], 0.0135, RED, { face: SANS, weight: 700, wide: 0.1 });
  const hand = (turn: number, far: number, wide: number) =>
    line(ctx, '#1b1613', wide, [round(turn + Math.PI, 0.03), round(turn, far)]);
  hand((11.86 / 12) * Math.PI * 2, 0.1, 0.0125);
  hand((52 / 60) * Math.PI * 2, 0.158, 0.008);
  oval(ctx, '#b08f4e', at, 0.0125, 0.0125);
}

function service(ctx: Ctx) {
  const [wide, tall] = [0.56, 0.84];
  ctx.fillStyle = '#6b4526';
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.fillStyle = '#1f2523';
  ctx.fillRect(-wide / 2 + 0.03, 0.03, wide - 0.06, tall - 0.06);
  const rng = makeRng(88);
  for (let i = 0; i < 26; i++) {
    const [x, y] = [(rng() - 0.5) * 0.42, 0.08 + rng() * 0.66];
    line(ctx, 'rgba(226, 232, 226, 0.05)', 0.05, [
      [x, y],
      [x + (rng() - 0.5) * 0.2, y + 0.03],
    ]);
  }
  const chalk = (words: string, y: number, size: number, ink = '#eef0e6') =>
    letter(ctx, words, [0, y], size, ink, {
      face: '"Bradley Hand", "Comic Sans MS", cursive',
      weight: 700,
      wide: 0.46,
    });
  chalk('TODAY', 0.73, 0.075, '#f3d06a');
  line(ctx, '#f3d06a', 0.005, [
    [-0.12, 0.678],
    [0.12, 0.682],
  ]);
  chalk('Good service', 0.61, 0.058);
  chalk('on all lines', 0.545, 0.05);
  chalk('except for one', 0.45, 0.048);
  chalk('gentleman', 0.39, 0.048);
  chalk('in a large hat.', 0.33, 0.048);
  chalk('Kindly do not', 0.225, 0.04, '#a9d3dc');
  chalk('run for trains.', 0.175, 0.04, '#a9d3dc');
  chalk('It looks guilty.', 0.112, 0.046, '#f0a994');
}

function lostProperty(ctx: Ctx) {
  enamel(ctx, 0.36, 0.5, PAPER, RED);
  ctx.fillStyle = RED;
  ctx.fillRect(-0.16, 0.412, 0.32, 0.064);
  letter(ctx, 'LOST PROPERTY', [0, 0.444], 0.036, '#fffaf0', { face: SANS, weight: 700, wide: 0.28 });
  paragraph(
    ctx,
    [
      'Umbrellas, black (212)',
      'One glove, left',
      'One glove, also left',
      'False moustache, still warm',
      'Trombone',
      '',
      'Will the owner of the',
      'trombone please not claim it.',
    ],
    0.372,
    0.0225,
    0.0345,
    0.31
  );
  letter(ctx, 'ASK AT THE WINDOW', [0, 0.066], 0.019, RED, { face: SANS, weight: 700, wide: 0.28 });
  screws(ctx, 0.36, 0.5);
}

function ticketMachine(ctx: Ctx) {
  const [wide, tall] = [0.46, 1.36];
  ctx.fillStyle = shaded(ctx, '#9c2a24', [-0.23, tall], [0.23, 0], 1.12, 0.72);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.strokeStyle = '#d6b25c';
  ctx.lineWidth = 0.006;
  ctx.strokeRect(-0.205, 0.03, 0.41, tall - 0.06);
  ctx.fillStyle = '#f4ecd8';
  ctx.fillRect(-0.18, 1.17, 0.36, 0.125);
  letter(ctx, 'TICKETS', [0, 1.232], 0.072, RED, { face: SANS, weight: 700, wide: 0.31 });
  for (const [i, [price, where]] of (
    [
      ['2d', 'near'],
      ['4d', 'far'],
      ['6d', 'too far'],
    ] as const
  ).entries()) {
    const x = -0.128 + i * 0.128;
    block(ctx, '#e8dcc0', x - 0.052, 0.9, 0.104, 0.225);
    letter(ctx, price, [x, 1.065], 0.058, NAVY, { face: SERIF, weight: 700, wide: 0.09 });
    letter(ctx, where, [x, 1.008], 0.026, INK, { face: SANS, weight: 600, wide: 0.09 });
    oval(ctx, '#4b3b1c', [x, 0.944], 0.026, 0.026);
    oval(ctx, '#d9b75e', [x - 0.001, 0.946], 0.022, 0.022);
    ctx.fillStyle = '#1a1410';
    ctx.fillRect(x - 0.0035, 0.93, 0.007, 0.032);
  }
  letter(ctx, 'NO CHANGE GIVEN', [0, 0.848], 0.027, '#f1dca4', { face: SANS, weight: 700, wide: 0.34 });
  letter(ctx, 'NO QUESTIONS ASKED', [0, 0.81], 0.021, '#f1dca4', { face: SANS, weight: 600, wide: 0.34 });
  block(ctx, '#c49f4c', -0.12, 0.6, 0.24, 0.14);
  ctx.fillStyle = '#120d0a';
  ctx.fillRect(-0.1, 0.615, 0.2, 0.1);
  area(ctx, '#e6d9b8', [
    [-0.03, 0.617],
    [0.028, 0.623],
    [0.024, 0.655],
    [-0.034, 0.649],
  ]);
  block(ctx, '#7d211c', -0.17, 0.1, 0.34, 0.42);
  oval(ctx, '#d9b75e', [0.128, 0.31], 0.015, 0.015);
  ctx.fillStyle = '#1a1410';
  ctx.fillRect(0.126, 0.3, 0.004, 0.015);
  speckle(ctx, 6, 0.44, 0.24, 70, ['rgba(20, 8, 6, 0.4)', 'rgba(240, 190, 170, 0.2)']);
}

function sweetMachine(ctx: Ctx) {
  const [wide, tall] = [0.4, 1.14];
  ctx.fillStyle = shaded(ctx, '#23573f', [-0.2, tall], [0.2, 0], 1.16, 0.7);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.strokeStyle = '#d6b25c';
  ctx.lineWidth = 0.005;
  ctx.strokeRect(-0.18, 0.02, 0.36, tall - 0.04);
  letter(ctx, 'Pemberton’s', [0, 1.07], 0.046, '#f1dca4', { face: SERIF, weight: 700, wide: 0.32 });
  letter(ctx, 'EMERGENCY CHOCOLATE', [0, 1.018], 0.024, '#f1dca4', { face: SANS, weight: 700, wide: 0.32 });
  ctx.fillStyle = '#17110d';
  ctx.fillRect(-0.16, 0.5, 0.32, 0.48);
  const bars = ['#6d2b1c', '#1f4e7c', '#b8862c', '#7a2350'];
  for (let i = 0; i < 4; i++) {
    const x = -0.12 + i * 0.08;
    for (let k = 0; k < 9 - i * 2; k++) block(ctx, bars[i], x - 0.033, 0.51 + k * 0.05, 0.066, 0.044);
    ctx.fillStyle = 'rgba(244, 232, 200, 0.85)';
    for (let k = 0; k < 9 - i * 2; k++) ctx.fillRect(x - 0.022, 0.525 + k * 0.05, 0.044, 0.012);
  }
  area(ctx, 'rgba(255, 255, 255, 0.1)', [
    [-0.16, 0.7],
    [-0.02, 0.98],
    [0.07, 0.98],
    [-0.16, 0.54],
  ]);
  for (const x of [-0.12, -0.04, 0.04, 0.12]) {
    block(ctx, '#c9a54e', x - 0.03, 0.4, 0.06, 0.06);
    oval(ctx, '#5d4718', [x, 0.43], 0.012, 0.012);
  }
  letter(ctx, 'PULL FIRMLY. RUN CALMLY.', [0, 0.352], 0.021, '#f4ecd8', { face: SANS, weight: 600, wide: 0.32 });
  block(ctx, '#194230', -0.15, 0.08, 0.3, 0.22);
}

function weighing(ctx: Ctx) {
  oval(ctx, '#c9a54e', [0, 0.19], 0.19, 0.19);
  oval(ctx, '#f6f0df', [0, 0.19], 0.172, 0.172);
  for (let i = 0; i <= 40; i++) {
    const turn = -2.4 + (i / 40) * 4.8;
    const at = (far: number): Spot => [Math.sin(turn) * far, 0.19 + Math.cos(turn) * far];
    line(ctx, INK, i % 5 ? 0.002 : 0.0046, [at(i % 5 ? 0.152 : 0.143), at(0.164)]);
  }
  letter(ctx, 'YOUR WEIGHT', [0, 0.128], 0.023, RED, { face: SANS, weight: 700, wide: 0.18 });
  letter(ctx, 'told to nobody', [0, 0.098], 0.021, INK, { face: SERIF, weight: 500, wide: 0.18 });
  line(ctx, '#1b1613', 0.005, [
    [0.014, 0.175],
    [-0.106, 0.279],
  ]);
  oval(ctx, '#8d6f30', [0, 0.19], 0.013, 0.013);
}

function doormat(ctx: Ctx) {
  const [wide, tall] = [1.5, 0.62];
  ctx.fillStyle = '#33291d';
  ctx.fillRect(-wide / 2, 0, wide, tall);
  const rng = makeRng(17);
  for (let i = 0; i < 5200; i++) {
    const [x, y] = [(rng() - 0.5) * 1.42, 0.04 + rng() * 0.54];
    line(ctx, tone('#b08a55', 0.7 + rng() * 0.6), 0.0035, [
      [x, y],
      [x + (rng() - 0.5) * 0.012, y + 0.012],
    ]);
  }
  letter(ctx, 'WIPE YOUR FEET', [0, 0.38], 0.15, '#1d150e', { face: SANS, weight: 700, wide: 1.2 });
  letter(ctx, 'AND YOUR FINGERPRINTS', [0, 0.2], 0.09, '#1d150e', { face: SANS, weight: 700, wide: 1.2 });
  speckle(ctx, 3, 1.4, 0.58, 260, ['rgba(170, 130, 80, 0.5)', 'rgba(30, 20, 12, 0.5)']);
}

function newspaper(ctx: Ctx) {
  const [wide, tall] = [0.3, 0.4];
  ctx.fillStyle = shaded(ctx, '#e6dfcc', [-0.15, tall], [0.15, 0], 1.03, 0.88);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  letter(ctx, 'The Evening Fog', [0, 0.37], 0.034, INK, { face: SERIF, weight: 700, wide: 0.26 });
  line(ctx, INK, 0.0016, [
    [-0.135, 0.345],
    [0.135, 0.345],
  ]);
  letter(ctx, 'MR. X STILL NOT', [0, 0.317], 0.034, INK, { face: SERIF, weight: 700, wide: 0.27 });
  letter(ctx, 'STANDING BEHIND YOU', [0, 0.28], 0.034, INK, { face: SERIF, weight: 700, wide: 0.27 });
  ctx.fillStyle = '#8f887a';
  ctx.fillRect(-0.045, 0.13, 0.18, 0.125);
  oval(ctx, '#3a3632', [0.045, 0.185], 0.026, 0.034);
  area(ctx, '#3a3632', [
    [-0.02, 0.13],
    [0.005, 0.158],
    [0.085, 0.158],
    [0.11, 0.13],
  ]);
  ctx.fillStyle = '#26221f';
  ctx.fillRect(-0.002, 0.205, 0.094, 0.009);
  ctx.fillRect(0.018, 0.21, 0.054, 0.032);
  const rng = makeRng(12);
  const column = (x: number, from: number, to: number) => {
    for (let y = from; y > to; y -= 0.0095) {
      ctx.fillStyle = 'rgba(40, 36, 32, 0.62)';
      ctx.fillRect(x, y, 0.074 * (0.72 + rng() * 0.28), 0.0032);
    }
  };
  column(-0.135, 0.25, 0.02);
  column(-0.043, 0.118, 0.02);
  column(0.05, 0.118, 0.02);
}

function litter(ctx: Ctx) {
  ctx.fillStyle = '#d8c79c';
  ctx.fillRect(-0.035, 0, 0.07, 0.034);
  letter(ctx, '4d', [-0.016, 0.017], 0.02, RED, { face: SERIF, weight: 700, wide: 0.024 });
  for (const y of [0.01, 0.017, 0.024]) {
    ctx.fillStyle = 'rgba(40, 32, 22, 0.7)';
    ctx.fillRect(0.004, y, 0.022, 0.0025);
  }
}

const PRINTS = {
  lines: pane(1.36, 0.84, 700, linesMap),
  clock: pane(0.44, 0.44, 600, clockFace),
  service: pane(0.56, 0.84, 480, service),
  lost: pane(0.36, 0.5, 640, lostProperty),
  tickets: pane(0.46, 1.36, 480, ticketMachine),
  sweets: pane(0.4, 1.14, 480, sweetMachine),
  weighing: pane(0.38, 0.38, 560, weighing),
  mat: pane(1.5, 0.62, 340, doormat),
  news: pane(0.3, 0.4, 640, newspaper),
  litter: pane(0.07, 0.034, 640, litter),
  wayOut: pane(0.9, 0.17, 560, strip('WAY OUT', 0.9, 0.17, NAVY, '#f7f4ea')),
  stairs: pane(0.86, 0.11, 620, strip('STAND ON THE RIGHT. HIDE ON THE LEFT.', 0.86, 0.11, PAPER, NAVY)),
} as const satisfies Record<string, Picture>;

export const hallPrints = printBook('booking-hall-prints', PRINTS);
export type HallPrint = keyof typeof PRINTS;
