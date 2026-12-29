import { area, line, oval, type Spot } from '../painted-people';
import { type Picture, printBook } from '../print-book';
import { enamel, INK, letter, PAPER, pane, paragraph, SANS, screws } from '../print-kit';
import type { Ctx } from '../street-atlas';

const HEAVY = { face: '"Gill Sans", "Trebuchet MS", sans-serif', weight: 800 } as const;
const PLAIN = { face: SANS, weight: 600 } as const;
const DOTS = { face: '"Courier New", monospace', weight: 800 } as const;
const [YELLOW, GREEN, PURPLE, BLUE] = ['#f0b323', '#1f7a4c', '#8b2f7f', '#1f6fa8'];
const [TEAL, RED, NIGHT, AMBER] = ['#1b7f86', '#a5222b', '#14181b', '#ffbe4a'];

function beside(
  ctx: Ctx,
  words: string,
  way: 1 | -1,
  [x, y]: Spot,
  size: number,
  ink: string,
  look: Parameters<typeof letter>[5]
) {
  ctx.save();
  ctx.font = `${look.weight} 40px ${look.face}`;
  const wide = Math.min(look.wide, (ctx.measureText(words).width * size) / 40);
  ctx.restore();
  letter(ctx, words, [x + (way * wide) / 2, y], size, ink, look);
}

function bullet(ctx: Ctx, at: Spot, radius: number, colour: string, words: string, ink = PAPER) {
  oval(ctx, colour, at, radius, radius);
  letter(ctx, words, [at[0], at[1] - radius * 0.02], radius * 1.35, ink, { ...HEAVY, wide: radius * 1.6 });
}

function arrow(ctx: Ctx, [x, y]: Spot, size: number, ink: string, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  line(ctx, ink, size * 0.24, [
    [0, size * 0.5],
    [0, -size * 0.38],
  ]);
  line(ctx, ink, size * 0.24, [
    [-size * 0.36, -size * 0.06],
    [0, -size * 0.44],
    [size * 0.36, -size * 0.06],
  ]);
  ctx.restore();
}

function board(ctx: Ctx, wide: number, tall: number, rows: readonly (readonly [string, string])[], size: number) {
  ctx.fillStyle = NIGHT;
  ctx.fillRect(-wide / 2, 0, wide, tall);
  rows.forEach(([what, when], i) => {
    const y = tall * (1 - (i + 0.5) / rows.length);
    beside(ctx, what, 1, [-wide / 2 + size * 0.4, y], size, AMBER, { ...DOTS, wide: wide * 0.6 });
    beside(ctx, when, -1, [wide / 2 - size * 0.4, y], size, AMBER, { ...DOTS, wide: wide * 0.34 });
  });
}

type Stop = readonly [x: number, y: number, name: string, side: 'left' | 'right' | 'up' | 'down'];
const STOPS: readonly Stop[] = [
  [-0.34, 0.76, 'Upsview', 'left'],
  [-0.34, 0.68, 'Yorkdale-ish', 'left'],
  [-0.34, 0.6, 'Eglinton, once', 'left'],
  [-0.34, 0.4, 'Dupon’t', 'left'],
  [-0.34, 0.32, 'Museum (hush)', 'left'],
  [-0.24, 0.17, 'St. Whoever', 'down'],
  [-0.06, 0.17, 'Union, mostly', 'down'],
  [0.12, 0.17, 'King of what', 'down'],
  [0.2, 0.32, 'Wellesley, boots', 'right'],
  [0.2, 0.4, 'Rosedale, dear', 'right'],
  [0.2, 0.6, 'Summerhill (winter)', 'right'],
  [0.2, 0.68, 'Eglinton, again', 'right'],
  [0.2, 0.76, 'Finch (no finches)', 'right'],
  [-0.66, 0.5, 'Old Mill, older now', 'up'],
  [-0.5, 0.5, 'High Park, low fence', 'down'],
  [-0.08, 0.5, 'Bay, for horses', 'up'],
  [0.36, 0.5, 'Castle Frank (no castle)', 'down'],
  [0.46, 0.5, 'Broadview (no view)', 'up'],
  [0.66, 0.5, 'Main Street, side door', 'down'],
];

function lines(ctx: Ctx) {
  const [wide, tall] = [1.6, 1.02];
  enamel(ctx, wide, tall, PAPER, NIGHT);
  ctx.fillStyle = NIGHT;
  ctx.fillRect(-wide / 2 + 0.006, tall - 0.12, wide - 0.012, 0.114);
  letter(ctx, 'SUBWAY MAP', [-0.42, tall - 0.062], 0.072, PAPER, { ...HEAVY, wide: 0.6 });
  letter(ctx, 'Everything connects. Eventually.', [0.35, tall - 0.062], 0.038, AMBER, { ...PLAIN, wide: 0.72 });
  area(ctx, '#bfd9e2', [
    [-0.79, 0.012],
    [0.79, 0.012],
    [0.79, 0.075],
    [0.3, 0.09],
    [-0.1, 0.07],
    [-0.5, 0.095],
    [-0.79, 0.08],
  ]);
  letter(ctx, 'LAKE. NOT A STATION.', [0.45, 0.044], 0.026, '#3c7486', { ...PLAIN, wide: 0.4 });
  const track = (colour: string, points: readonly Spot[]) => line(ctx, colour, 0.026, points);
  track(GREEN, [
    [-0.74, 0.5],
    [0.76, 0.5],
  ]);
  track(YELLOW, [
    [-0.34, 0.82],
    [-0.34, 0.22],
    [-0.29, 0.17],
    [0.15, 0.17],
    [0.2, 0.22],
    [0.2, 0.84],
  ]);
  track(PURPLE, [
    [0.2, 0.8],
    [0.5, 0.8],
  ]);
  ctx.save();
  ctx.setLineDash([0.02, 0.022]);
  line(ctx, BLUE, 0.02, [
    [0.6, 0.5],
    [0.72, 0.62],
    [0.72, 0.74],
  ]);
  ctx.restore();
  letter(ctx, 'Five stops. Nobody knows why.', [0.52, 0.845], 0.027, PURPLE, { ...PLAIN, wide: 0.46 });
  letter(ctx, 'In our thoughts', [0.68, 0.77], 0.024, BLUE, { ...PLAIN, wide: 0.2 });
  for (const [x, y, name, side] of STOPS) {
    oval(ctx, PAPER, [x, y], 0.0085, 0.0085);
    const look = { ...PLAIN, wide: 0.3 };
    if (side === 'left') beside(ctx, name, -1, [x - 0.024, y], 0.0265, INK, look);
    else if (side === 'right') beside(ctx, name, 1, [x + 0.024, y], 0.0265, INK, look);
    else letter(ctx, name, [x, y + (side === 'up' ? 0.034 : -0.034)], 0.0265, INK, look);
  }
  for (const at of [
    [-0.34, 0.5],
    [0.2, 0.5],
    [0.2, 0.8],
  ] as const) {
    oval(ctx, INK, at, 0.023, 0.023);
    oval(ctx, PAPER, at, 0.016, 0.016);
  }
  oval(ctx, RED, [-0.06, 0.17], 0.02, 0.02);
  letter(ctx, 'You are here. Sorry.', [-0.06, 0.226], 0.03, RED, { ...HEAVY, wide: 0.3 });
  bullet(ctx, [-0.34, 0.866], 0.024, YELLOW, '1', INK);
  bullet(ctx, [-0.765, 0.5], 0.024, GREEN, '2');
  bullet(ctx, [0.54, 0.8], 0.02, PURPLE, '4');
  screws(ctx, wide, tall);
}

function button(ctx: Ctx, at: Spot, radius: number, colour: string) {
  oval(ctx, '#2a2d30', at, radius * 1.25, radius * 1.25);
  oval(ctx, colour, at, radius, radius);
  oval(ctx, 'rgba(255,255,255,0.35)', [at[0] - radius * 0.3, at[1] + radius * 0.35], radius * 0.35, radius * 0.22);
}

const pictures = {
  over: pane(2.24, 0.3, 600, (ctx) => {
    ctx.fillStyle = NIGHT;
    ctx.fillRect(-1.12, 0, 2.24, 0.3);
    bullet(ctx, [-0.97, 0.15], 0.085, YELLOW, '1', INK);
    bullet(ctx, [-0.76, 0.15], 0.085, GREEN, '2');
    letter(ctx, 'TRAINS', [-0.33, 0.152], 0.17, PAPER, { ...HEAVY, wide: 0.58 });
    arrow(ctx, [0.09, 0.15], 0.17, AMBER);
    letter(ctx, 'Northbound, southbound', [0.62, 0.2], 0.068, PAPER, { ...PLAIN, wide: 0.86 });
    letter(ctx, 'and bound to be late', [0.62, 0.112], 0.068, AMBER, { ...PLAIN, wide: 0.86 });
  }),
  next: pane(1.16, 0.42, 520, (ctx) =>
    board(
      ctx,
      1.16,
      0.42,
      [
        ['NEXT TRAIN', '2 MIN'],
        ['ONE AFTER', '2 MIN'],
        ['HONESTLY', '2 MIN'],
      ],
      0.1
    )
  ),
  out: pane(1.9, 0.26, 560, (ctx) => {
    ctx.fillStyle = '#1b5e43';
    ctx.fillRect(-0.95, 0, 1.9, 0.26);
    arrow(ctx, [-0.78, 0.13], 0.16, PAPER, Math.PI);
    letter(ctx, 'WAY OUT', [-0.32, 0.132], 0.15, PAPER, { ...HEAVY, wide: 0.7 });
    letter(ctx, 'Dress for it.', [0.46, 0.132], 0.085, AMBER, { ...PLAIN, wide: 0.78 });
  }),
  map: pane(1.6, 1.02, 820, lines),
  collector: pane(1.34, 0.26, 560, (ctx) => {
    ctx.fillStyle = '#16334d';
    ctx.fillRect(-0.67, 0, 1.34, 0.26);
    letter(ctx, 'COLLECTOR', [0, 0.162], 0.13, PAPER, { ...HEAVY, wide: 1.1 });
    letter(ctx, 'Fares, tokens and shiny things', [0, 0.056], 0.05, AMBER, { ...PLAIN, wide: 1.1 });
  }),
  soon: pane(0.34, 0.24, 760, (ctx) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-0.17, 0, 0.34, 0.24);
    letter(ctx, 'BACK IN', [0, 0.196], 0.042, RED, { ...HEAVY, wide: 0.28 });
    letter(ctx, '5 MINUTES', [0, 0.148], 0.052, RED, { ...HEAVY, wide: 0.3 });
    paragraph(ctx, ['Posted 1954.', 'Raccoon covering.'], 0.086, 0.031, 0.044, 0.3);
  }),
  exact: pane(0.44, 0.17, 760, (ctx) => {
    enamel(ctx, 0.44, 0.17, YELLOW, NIGHT);
    letter(ctx, 'EXACT CHANGE', [0, 0.118], 0.05, INK, { ...HEAVY, wide: 0.39 });
    letter(ctx, 'or an apple', [0, 0.052], 0.042, INK, { ...PLAIN, wide: 0.36 });
    screws(ctx, 0.44, 0.17, 0.012);
  }),
  transfers: pane(0.38, 1.02, 620, (ctx) => {
    enamel(ctx, 0.38, 1.02, RED, '#e9c873');
    letter(ctx, 'TRANSFERS', [0, 0.93], 0.066, '#fff3d2', { ...HEAVY, wide: 0.33 });
    paragraph(ctx, ['Take one.', 'Fold it.', 'Lose it.'], 0.85, 0.047, 0.058, 0.3, '#fff3d2');
    ctx.fillStyle = PAPER;
    ctx.fillRect(-0.13, 0.5, 0.26, 0.17);
    letter(ctx, 'PUSH ONCE', [0, 0.635], 0.036, RED, { ...HEAVY, wide: 0.22 });
    button(ctx, [0, 0.568], 0.032, '#d9a526');
    ctx.fillStyle = '#17110f';
    ctx.fillRect(-0.12, 0.38, 0.24, 0.05);
    area(ctx, '#f0d9a0', [
      [-0.055, 0.4],
      [0.045, 0.405],
      [0.055, 0.3],
      [-0.045, 0.295],
    ]);
    letter(ctx, 'VALID', [0.003, 0.368], 0.026, INK, { ...HEAVY, wide: 0.08 });
    letter(ctx, 'somewhere', [0.004, 0.335], 0.018, INK, { ...PLAIN, wide: 0.08 });
    paragraph(ctx, ['Not good for the way back,', 'the next bus, or crumbs.'], 0.2, 0.026, 0.036, 0.33, '#fff3d2');
    screws(ctx, 0.38, 1.02);
  }),
  topUp: pane(0.54, 1.3, 560, (ctx) => {
    enamel(ctx, 0.54, 1.3, TEAL, '#0f4a4f');
    letter(ctx, 'TAPPY', [0, 1.21], 0.12, PAPER, { ...HEAVY, wide: 0.46 });
    letter(ctx, 'the card that beeps', [0, 1.13], 0.04, AMBER, { ...PLAIN, wide: 0.44 });
    ctx.fillStyle = '#0c2229';
    ctx.fillRect(-0.21, 0.7, 0.42, 0.36);
    ctx.fillStyle = '#d5efe9';
    ctx.fillRect(-0.195, 0.715, 0.39, 0.33);
    letter(ctx, 'YOUR BALANCE', [0, 1.0], 0.036, INK, { ...HEAVY, wide: 0.34 });
    letter(ctx, '$2.35', [0, 0.92], 0.095, RED, { ...HEAVY, wide: 0.32 });
    paragraph(ctx, ['and one button.', 'Add more buttons?'], 0.835, 0.034, 0.042, 0.35);
    for (const [i, words] of ['YES', 'SORRY'].entries()) {
      ctx.fillStyle = i ? '#8a9aa0' : GREEN;
      ctx.fillRect(-0.16 + i * 0.17, 0.728, 0.15, 0.04);
      letter(ctx, words, [-0.085 + i * 0.17, 0.747], 0.027, PAPER, { ...HEAVY, wide: 0.12 });
    }
    oval(ctx, '#0c2229', [-0.09, 0.53], 0.095, 0.095);
    oval(ctx, AMBER, [-0.09, 0.53], 0.078, 0.078);
    letter(ctx, 'TAP', [-0.09, 0.53], 0.055, INK, { ...HEAVY, wide: 0.12 });
    for (const [i, words] of ['Not there.', 'Lower.', 'There.'].entries())
      beside(ctx, words, 1, [0.03, 0.585 - i * 0.052], 0.038, PAPER, { ...PLAIN, wide: 0.22 });
    ctx.fillStyle = '#101b1e';
    ctx.fillRect(0.06, 0.24, 0.16, 0.022);
    ctx.fillRect(-0.21, 0.2, 0.2, 0.1);
    letter(ctx, 'COINS', [-0.11, 0.33], 0.03, PAPER, { ...PLAIN, wide: 0.18 });
    letter(ctx, 'NOTES', [0.14, 0.29], 0.03, PAPER, { ...PLAIN, wide: 0.16 });
    letter(ctx, 'No refunds on beeps.', [0, 0.1], 0.036, PAPER, { ...PLAIN, wide: 0.44 });
  }),
  go: pane(0.13, 0.13, 700, (ctx) => {
    ctx.fillStyle = '#0c2a1c';
    ctx.fillRect(-0.065, 0, 0.13, 0.13);
    arrow(ctx, [0, 0.065], 0.1, '#5dffa0', Math.PI);
  }),
  stop: pane(0.13, 0.13, 700, (ctx) => {
    ctx.fillStyle = '#2a0c0c';
    ctx.fillRect(-0.065, 0, 0.13, 0.13);
    for (const way of [-1, 1])
      line(ctx, '#ff5a4a', 0.02, [
        [-0.036, 0.065 - way * 0.036],
        [0.036, 0.065 + way * 0.036],
      ]);
  }),
  resting: pane(0.52, 0.3, 700, (ctx) => {
    enamel(ctx, 0.52, 0.3, PAPER, RED);
    letter(ctx, 'THIS GATE', [0, 0.236], 0.06, RED, { ...HEAVY, wide: 0.44 });
    letter(ctx, 'IS RESTING', [0, 0.172], 0.06, RED, { ...HEAVY, wide: 0.44 });
    paragraph(ctx, ['It opened for somebody', 'in March.'], 0.108, 0.034, 0.042, 0.46);
    screws(ctx, 0.52, 0.3);
  }),
  emergency: pane(0.86, 0.3, 640, (ctx) => {
    enamel(ctx, 0.86, 0.3, RED, PAPER);
    letter(ctx, 'EMERGENCY EXIT', [0, 0.214], 0.084, PAPER, { ...HEAVY, wide: 0.76 });
    letter(ctx, 'Alarm will sound. Then a raccoon.', [0, 0.1], 0.044, PAPER, { ...PLAIN, wide: 0.78 });
    screws(ctx, 0.86, 0.3);
  }),
  improved: pane(0.96, 0.62, 560, (ctx) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-0.48, 0, 0.96, 0.62);
    ctx.fillStyle = '#e8562a';
    ctx.fillRect(-0.48, 0.45, 0.96, 0.17);
    letter(ctx, 'IMPROVED!', [0, 0.536], 0.13, PAPER, { ...HEAVY, wide: 0.86 });
    letter(ctx, 'ESCALATOR', [0, 0.37], 0.1, INK, { ...HEAVY, wide: 0.86 });
    letter(ctx, 'IS NOW STAIRS', [0, 0.265], 0.1, INK, { ...HEAVY, wide: 0.86 });
    paragraph(ctx, ['Fewer moving parts.', 'You are the moving part.'], 0.165, 0.055, 0.07, 0.86);
  }),
  lift: pane(0.62, 0.34, 640, (ctx) => {
    enamel(ctx, 0.62, 0.34, '#16334d', PAPER);
    letter(ctx, 'ELEVATOR', [0, 0.268], 0.08, PAPER, { ...HEAVY, wide: 0.54 });
    paragraph(ctx, ['Out of order since the', 'escalator. They were close.'], 0.18, 0.043, 0.056, 0.56, PAPER);
    letter(ctx, 'Please use the hill.', [0, 0.056], 0.04, AMBER, { ...PLAIN, wide: 0.5 });
    screws(ctx, 0.62, 0.34);
  }),
  bins: pane(0.88, 0.1, 640, (ctx) => {
    for (const [i, [words, colour]] of (
      [
        ['LITTER', '#23282d'],
        ['RECYCLING', BLUE],
        ['RACCOONS', GREEN],
      ] as const
    ).entries()) {
      ctx.fillStyle = colour;
      ctx.fillRect(-0.44 + i * 0.2935, 0, 0.288, 0.1);
      letter(ctx, words, [-0.296 + i * 0.2935, 0.05], 0.046, PAPER, { ...HEAVY, wide: 0.25 });
    }
  }),
  caution: pane(0.28, 0.54, 640, (ctx) => {
    ctx.fillStyle = '#f3c53c';
    ctx.fillRect(-0.14, 0, 0.28, 0.54);
    letter(ctx, 'CAUTION', [0, 0.475], 0.054, INK, { ...HEAVY, wide: 0.25 });
    oval(ctx, INK, [0.02, 0.39], 0.026, 0.026);
    line(ctx, INK, 0.03, [
      [0.005, 0.345],
      [-0.03, 0.26],
    ]);
    for (const leg of [
      [
        [-0.03, 0.26],
        [0.03, 0.235],
        [0.08, 0.255],
      ],
      [
        [-0.03, 0.26],
        [-0.035, 0.2],
        [0.01, 0.18],
      ],
      [
        [0.0, 0.33],
        [-0.065, 0.35],
      ],
      [
        [0.0, 0.325],
        [0.06, 0.31],
      ],
    ] as const)
      line(ctx, INK, 0.018, leg);
    paragraph(ctx, ['Floor is', 'indoors.'], 0.125, 0.044, 0.05, 0.25);
  }),
  papers: pane(0.38, 0.46, 640, (ctx) => {
    ctx.fillStyle = '#efe7d2';
    ctx.fillRect(-0.19, 0, 0.38, 0.46);
    letter(ctx, 'The Daily Detour', [0, 0.42], 0.042, INK, { face: 'Georgia, serif', weight: 700, wide: 0.34 });
    letter(ctx, 'LOCAL TEAM', [0, 0.355], 0.05, INK, { ...HEAVY, wide: 0.34 });
    letter(ctx, 'TO WIN NEXT YEAR', [0, 0.305], 0.042, INK, { ...HEAVY, wide: 0.34 });
    ctx.fillStyle = '#8d8a80';
    ctx.fillRect(-0.17, 0.13, 0.17, 0.14);
    oval(ctx, '#3a3a3a', [-0.085, 0.19], 0.045, 0.05);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = 'rgba(40,38,34,0.5)';
      ctx.fillRect(0.015, 0.258 - i * 0.015, 0.15, 0.006);
      ctx.fillRect(-0.17, 0.112 - i * 0.012, 0.33, 0.005);
    }
  }),
  bears: pane(0.7, 1.0, 560, (ctx) => {
    enamel(ctx, 0.7, 1.0, '#9fcbd8', '#23404c');
    area(ctx, '#f4f8fb', [
      [-0.34, 0.01],
      [0.34, 0.01],
      [0.34, 0.24],
      [0.12, 0.33],
      [-0.1, 0.26],
      [-0.34, 0.36],
    ]);
    letter(ctx, 'POLAR SWIM', [0, 0.9], 0.11, '#16334d', { ...HEAVY, wide: 0.62 });
    letter(ctx, 'CANCELLED', [0, 0.79], 0.1, RED, { ...HEAVY, wide: 0.62 });
    oval(ctx, '#fdfbf3', [0.03, 0.42], 0.15, 0.12);
    oval(ctx, '#fdfbf3', [-0.13, 0.52], 0.075, 0.066);
    for (const x of [-0.17, -0.09]) oval(ctx, '#fdfbf3', [x, 0.585], 0.02, 0.02);
    oval(ctx, INK, [-0.19, 0.515], 0.014, 0.011);
    oval(ctx, INK, [-0.145, 0.54], 0.007, 0.007);
    for (const x of [-0.06, 0.12]) line(ctx, '#fdfbf3', 0.07, [[x, 0.37] as const, [x - 0.01, 0.28] as const]);
    letter(ctx, 'Too warm: only −14.', [0, 0.16], 0.056, '#16334d', { ...PLAIN, wide: 0.6 });
    letter(ctx, 'The bears apologize.', [0, 0.085], 0.05, '#16334d', { ...PLAIN, wide: 0.6 });
  }),
  platform: pane(3.4, 0.62, 260, (ctx) => {
    ctx.fillStyle = '#e9c873';
    ctx.fillRect(-1.7, 0, 3.4, 0.62);
    letter(ctx, 'UNION, MOSTLY', [0, 0.31], 0.44, '#23282d', { ...HEAVY, wide: 3.1 });
  }),
} satisfies Record<string, Picture>;

export type StationPrint = keyof typeof pictures;
export const stationPrints = printBook<StationPrint>('toronto-station', pictures);
