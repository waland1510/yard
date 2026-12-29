import { area, line, oval, type Spot, shaded } from '../painted-people';
import { type Picture, printBook } from '../print-book';
import { enamel, INK, letter, PAPER, pane, paragraph, SANS, screws } from '../print-kit';
import type { Ctx } from '../street-atlas';
import { snout } from './room-adverts';

const HEAVY = { face: '"Gill Sans", "Trebuchet MS", sans-serif', weight: 800 } as const;
const PLAIN = { face: SANS, weight: 600 } as const;
const [YELLOW, RED, TEAL, NAVY] = ['#f0b323', '#a5222b', '#1b7f86', '#16334d'];

const POSTER = { wide: 0.86, tall: 0.28 } as const;

function advert(
  ground: string,
  title: string,
  words: string,
  inks: readonly [string, string],
  draw: (ctx: Ctx) => void
) {
  const { wide, tall } = POSTER;
  return pane(wide, tall, 440, (ctx) => {
    ctx.fillStyle = shaded(ctx, ground, [-wide / 2, tall], [wide / 2, 0], 1.06, 0.88);
    ctx.fillRect(-wide / 2, 0, wide, tall);
    draw(ctx);
    letter(ctx, title, [0.09, 0.182], 0.074, inks[0], { ...HEAVY, wide: 0.6 });
    letter(ctx, words, [0.09, 0.08], 0.037, inks[1], { ...PLAIN, wide: 0.62 });
  });
}

const ADVERTS = {
  geese: advert('#2f6f5e', 'GEESE', 'They were here first. They will tell you.', ['#ffe08a', PAPER], (ctx) => {
    oval(ctx, '#e9e2d2', [-0.31, 0.085], 0.075, 0.045);
    line(ctx, '#17191b', 0.024, [
      [-0.265, 0.1],
      [-0.255, 0.17],
      [-0.262, 0.215],
    ]);
    oval(ctx, '#17191b', [-0.268, 0.222], 0.022, 0.017);
    oval(ctx, '#f4efe2', [-0.262, 0.212], 0.009, 0.007);
    area(ctx, '#17191b', [
      [-0.288, 0.228],
      [-0.322, 0.216],
      [-0.288, 0.212],
    ]);
  }),
  lake: advert('#1f6fa8', 'THE LAKE', 'It is over there. It has always been over there.', [PAPER, '#cfe6f2'], (ctx) => {
    for (const [i, y] of [0.07, 0.11, 0.15].entries())
      line(
        ctx,
        i === 1 ? '#ffffff' : '#a8d2ea',
        0.01,
        Array.from({ length: 9 }, (_, k): Spot => [-0.4 + k * 0.021, y + Math.sin(k * 1.6 + i) * 0.009])
      );
    oval(ctx, '#ffe08a', [-0.32, 0.215], 0.026, 0.026);
  }),
  parking: advert(
    '#e8e0cc',
    'OWN A PARKING SPACE',
    'From $89,000. Car not included. Space, barely.',
    [RED, INK],
    (ctx) => {
      for (const x of [-0.4, -0.25])
        line(ctx, INK, 0.01, [
          [x, 0.05],
          [x + 0.02, 0.23],
        ]);
      letter(ctx, 'P', [-0.313, 0.14], 0.13, NAVY, { ...HEAVY, wide: 0.12 });
    }
  ),
  toque: advert('#7a1f2a', 'THE TOQUE', 'Not a hat. A season.', ['#f6d493', PAPER], (ctx) => {
    area(ctx, '#2f6d4f', [
      [-0.39, 0.1],
      [-0.375, 0.17],
      [-0.33, 0.2],
      [-0.285, 0.17],
      [-0.27, 0.1],
    ]);
    ctx.fillStyle = PAPER;
    ctx.fillRect(-0.4, 0.075, 0.14, 0.04);
    oval(ctx, PAPER, [-0.33, 0.212], 0.022, 0.022);
  }),
  hockey: advert(
    '#16334d',
    'WE HAVE TICKETS',
    'Row 40. Bring a coat, a loan and low hopes.',
    ['#ffcf4a', PAPER],
    (ctx) => {
      line(ctx, '#d9b07a', 0.012, [
        [-0.4, 0.235],
        [-0.31, 0.07],
        [-0.26, 0.062],
      ]);
      line(ctx, '#d9b07a', 0.012, [
        [-0.26, 0.235],
        [-0.35, 0.07],
        [-0.4, 0.062],
      ]);
      oval(ctx, '#0b0d10', [-0.33, 0.052], 0.026, 0.011);
    }
  ),
  bones: advert('#3a2c55', 'THE MUSEUM', 'Dinosaurs. None of them made their transfer.', ['#ffcf4a', PAPER], (ctx) => {
    line(ctx, '#efe6cf', 0.011, [
      [-0.41, 0.2],
      [-0.37, 0.19],
      [-0.35, 0.13],
      [-0.29, 0.13],
      [-0.24, 0.1],
    ]);
    for (const x of [-0.35, -0.3])
      line(ctx, '#efe6cf', 0.009, [
        [x, 0.13],
        [x + 0.006, 0.05],
      ]);
    for (let i = 0; i < 4; i++)
      line(ctx, '#efe6cf', 0.006, [
        [-0.343 + i * 0.014, 0.13],
        [-0.34 + i * 0.014, 0.088],
      ]);
    oval(ctx, '#efe6cf', [-0.42, 0.205], 0.022, 0.014);
  }),
} satisfies Record<string, Picture>;

export type SubwayAdvert = keyof typeof ADVERTS;
export const SUBWAY_ADVERTS = Object.keys(ADVERTS) as SubwayAdvert[];

const STOPS = [
  'Upsview',
  'Yorkdale-ish',
  'Eglinton, once',
  'Dupon’t',
  'Museum (hush)',
  'St. Whoever',
  'UNION, MOSTLY',
  'King of what',
  'Wellesley, boots',
  'Rosedale, dear',
  'Summerhill (winter)',
  'Eglinton, again',
  'Finch (no finches)',
];

const line1: Picture['draw'] = (ctx) => {
  ctx.fillStyle = PAPER;
  ctx.fillRect(-0.62, 0, 1.24, 0.28);
  line(ctx, YELLOW, 0.02, [
    [-0.54, 0.07],
    [0.44, 0.07],
  ]);
  for (const [i, name] of STOPS.entries()) {
    const x = -0.54 + i * 0.0817;
    const here = i === 6;
    oval(ctx, here ? RED : INK, [x, 0.07], here ? 0.017 : 0.0125, here ? 0.017 : 0.0125);
    oval(ctx, PAPER, [x, 0.07], 0.0075, 0.0075);
    ctx.save();
    ctx.translate(x + 0.008, 0.098);
    ctx.rotate(0.72);
    ctx.font = `700 40px ${SANS}`;
    const wide = (ctx.measureText(name).width * 0.026) / 40;
    letter(ctx, name, [wide / 2, 0.004], 0.026, here ? RED : INK, { face: SANS, weight: here ? 800 : 600, wide: 0.24 });
    ctx.restore();
  }
  letter(ctx, 'LINE 1: there, around, and more or less back', [-0.05, 0.027], 0.027, INK, { ...PLAIN, wide: 0.9 });
};

const pictures = {
  ...ADVERTS,
  line: pane(1.24, 0.28, 640, line1),
  tail: pane(0.32, 0.36, 700, (ctx) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-0.16, 0, 0.32, 0.36);
    ctx.fillStyle = TEAL;
    ctx.fillRect(-0.16, 0.26, 0.32, 0.1);
    letter(ctx, 'MIND THE TAIL', [0, 0.311], 0.044, '#ffffff', { ...HEAVY, wide: 0.28 });
    snout(ctx, 0, 0.196, 0.078);
    paragraph(ctx, ['Doors close when', 'they feel ready.'], 0.098, 0.034, 0.046, 0.28);
  }),
  lost: pane(0.44, 0.58, 620, (ctx) => {
    ctx.fillStyle = '#f2c438';
    ctx.fillRect(-0.22, 0, 0.44, 0.58);
    letter(ctx, 'LOST', [0, 0.51], 0.1, INK, { ...HEAVY, wide: 0.36 });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-0.12, 0.23, 0.24, 0.21);
    letter(ctx, '?', [0, 0.332], 0.18, RED, { ...HEAVY, wide: 0.2 });
    letter(ctx, 'ONE TIMETABLE', [0, 0.165], 0.052, INK, { ...HEAVY, wide: 0.38 });
    letter(ctx, 'Last seen in 1954', [0, 0.1], 0.036, INK, { ...PLAIN, wide: 0.38 });
    letter(ctx, 'It was running late.', [0, 0.05], 0.03, INK, { ...PLAIN, wide: 0.38 });
  }),
  priority: pane(0.46, 0.2, 640, (ctx) => {
    enamel(ctx, 0.46, 0.2, '#1f5fa0', PAPER);
    letter(ctx, 'PRIORITY SEATING', [0, 0.15], 0.044, '#ffffff', { ...HEAVY, wide: 0.4 });
    paragraph(ctx, ['For anybody who looks', 'more tired than you'], 0.094, 0.033, 0.044, 0.4, '#e3eef8');
  }),
  alarm: pane(1.2, 0.056, 760, (ctx) => {
    ctx.fillStyle = YELLOW;
    ctx.fillRect(-0.6, 0, 1.2, 0.056);
    letter(ctx, 'PRESS FOR HELP      PRESS AGAIN TO APOLOGIZE', [0, 0.028], 0.032, INK, { ...HEAVY, wide: 1.12 });
  }),
  floor: pane(0.96, 0.36, 380, (ctx) => {
    ctx.fillStyle = YELLOW;
    ctx.fillRect(-0.48, 0, 0.96, 0.36);
    ctx.fillStyle = '#2b2623';
    ctx.fillRect(-0.465, 0.015, 0.93, 0.33);
    letter(ctx, 'LET THEM OFF. SORRY.', [0, 0.248], 0.078, YELLOW, { ...HEAVY, wide: 0.86 });
    letter(ctx, 'LET THEM ON. SORRY.', [0, 0.118], 0.078, PAPER, { ...HEAVY, wide: 0.86 });
  }),
  gap: pane(0.36, 0.2, 640, (ctx) => {
    enamel(ctx, 0.36, 0.2, RED, PAPER);
    letter(ctx, 'NOT AN EXIT', [0, 0.148], 0.044, '#ffffff', { ...HEAVY, wide: 0.31 });
    paragraph(ctx, ['Just another car', 'with other problems'], 0.094, 0.031, 0.042, 0.31, PAPER);
    screws(ctx, 0.36, 0.2, 0.012);
  }),
  guard: pane(0.34, 0.16, 640, (ctx) => {
    enamel(ctx, 0.34, 0.16, NAVY, YELLOW);
    letter(ctx, 'GUARD', [0, 0.115], 0.05, YELLOW, { ...HEAVY, wide: 0.28 });
    letter(ctx, 'Shuts doors, not conversations', [0, 0.052], 0.026, PAPER, { ...PLAIN, wide: 0.3 });
  }),
  number: pane(0.2, 0.07, 640, (ctx) => {
    enamel(ctx, 0.2, 0.07, '#23272b', '#b9c0c4');
    letter(ctx, '5054', [0, 0.036], 0.046, '#f4efe2', { ...HEAVY, wide: 0.16 });
  }),
} satisfies Record<string, Picture>;

export type SubwayPrint = keyof typeof pictures;
export const subwayPrints = printBook('toronto-subway-car', pictures);
