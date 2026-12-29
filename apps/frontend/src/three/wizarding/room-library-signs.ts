import { area, line, oval, type Spot, shaded, tone } from '../painted-people';
import { enamel, letter, pane, SANS, SERIF, screws, speckle } from '../print-kit';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';
import { paintMoth, type WingDust } from './room-library-wings';

export const PAINTS = {
  moss: '#2c4627',
  honey: '#d39c4a',
  copper: '#b8683c',
  lilac: '#8f7ab3',
  ochre: '#c8932f',
  paper: '#efe3c2',
  ink: '#33241a',
  rust: '#9c4426',
} as const;
const { moss: MOSS, honey: HONEY, copper: COPPER, lilac: LILAC, paper: PAPER, ink: INK, rust: RUST } = PAINTS;

const bold = (wide: number) => ({ face: SERIF, weight: 800, wide }) as const;
const plain = (wide: number) => ({ face: SANS, weight: 600, wide }) as const;

export const oblong = (x: number, y: number, w: number, h: number): Spot[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

const TIGHTEST = 0.8;
export function lettered(
  ctx: Ctx,
  words: string,
  [x, y]: Spot,
  size: number,
  ink: string,
  { face, weight, wide }: Parameters<typeof letter>[5],
  way: 1 | 0 | -1 = 0
) {
  ctx.font = `${weight} 40px ${face}`;
  const own = (ctx.measureText(words).width / 40) * size;
  const share = Math.min(1, wide / (own * TIGHTEST));
  const long = Math.min(wide, own * share);
  letter(ctx, words, [x + (way * long) / 2, y], size * share, ink, { face, weight, wide });
}

function lantern(ctx: Ctx, [x, y]: Spot, size: number) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 1.3);
  halo.addColorStop(0, 'rgba(255, 214, 130, .75)');
  halo.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - size * 1.3, y - size * 1.3, size * 2.6, size * 2.6);
  area(ctx, '#ffe6a6', [
    [x - size * 0.3, y - size * 0.45],
    [x + size * 0.3, y - size * 0.45],
    [x + size * 0.42, y + size * 0.35],
    [x - size * 0.42, y + size * 0.35],
  ]);
  for (const side of [-1, 0, 1])
    line(ctx, COPPER, size * 0.09, [
      [x + side * size * 0.3, y - size * 0.45],
      [x + side * size * 0.42, y + size * 0.35],
    ]);
  area(ctx, COPPER, oblong(x - size * 0.4, y - size * 0.58, size * 0.8, size * 0.15));
  area(ctx, COPPER, [
    [x - size * 0.52, y + size * 0.33],
    [x + size * 0.52, y + size * 0.33],
    [x + size * 0.14, y + size * 0.62],
    [x - size * 0.14, y + size * 0.62],
  ]);
  ctx.strokeStyle = COPPER;
  ctx.lineWidth = size * 0.08;
  ctx.beginPath();
  ctx.arc(x, y + size * 0.78, size * 0.16, 0, Math.PI * 2);
  ctx.stroke();
}

interface Placard {
  wide: number;
  tall: number;
  ground?: string;
  edge?: string;
  ink?: string;
  scale?: number;
}
const placard = (
  words: readonly string[],
  { wide, tall, ground = MOSS, edge = HONEY, ink = PAPER, scale = 700 }: Placard
) =>
  pane(wide, tall, scale, (ctx) => {
    enamel(ctx, wide, tall, ground, edge);
    const rows = words.length;
    const [first, ...rest] = words;
    const lead = rows === 1 ? 0.56 : 0.36;
    const room = wide * 0.86;
    lettered(ctx, first, [0, rows === 1 ? tall / 2 : tall * (rows === 2 ? 0.65 : 0.72)], tall * lead, ink, bold(room));
    for (const [i, row] of rest.entries())
      lettered(ctx, row, [0, tall * (rows === 2 ? 0.27 : 0.42 - i * 0.24)], tall * 0.215, ink, plain(room));
    screws(ctx, wide, tall, Math.min(0.012, tall * 0.16), COPPER);
  });

function poster(ctx: Ctx, wide: number, tall: number, heading: string, kind: WingDust) {
  enamel(ctx, wide, tall, PAPER, MOSS);
  ctx.strokeStyle = tone(COPPER, 1, 0.8);
  ctx.lineWidth = 0.0025;
  ctx.strokeRect(-wide / 2 + 0.014, 0.014, wide - 0.028, tall - 0.028);
  paintMoth(ctx, [0, tall - 0.062], 0.05, kind, 2);
  lettered(ctx, heading, [0, tall - 0.128], 0.036, MOSS, bold(wide * 0.82));
  line(ctx, COPPER, 0.0025, [
    [-wide * 0.3, tall - 0.153],
    [wide * 0.3, tall - 0.153],
  ]);
}

const RULES = [
  'Whisper. The moths are working.',
  'No folded corners. Not even neat ones.',
  'Crumbs belong in the cookery books.',
  'If you nod off, mark your page.',
  'Do not race the tortoise.',
] as const;
const ROUTE = [
  ['The Title Page', 'on time'],
  ['Chapter One', 'nearly'],
  ['A Long Description', '25 min'],
  ['The Twist', 'no warning'],
  ['The Twist, again', 'sorry'],
  ['The End', 'all change'],
] as const;
const FOUND = [
  'One glove. See ceiling.',
  'One last page.',
  'Half a biscuit, well read.',
  'Two umbrellas, engaged.',
  'A cough. Kindly collect it.',
] as const;

function map(ctx: Ctx, wide: number, tall: number) {
  const rng = makeRng(606);
  ctx.fillStyle = shaded(ctx, '#e6d3a2', [-wide / 2, tall], [wide / 2, 0], 1.12, 0.9);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  speckle(ctx, 14, wide, tall, 500, ['rgba(120, 82, 40, .16)', 'rgba(255, 250, 230, .3)']);
  const river: Spot[] = [
    [-0.42, 0.31],
    [-0.3, 0.335],
    [-0.2, 0.29],
    [-0.08, 0.27],
    [0.02, 0.215],
    [0.1, 0.14],
    [0.22, 0.12],
    [0.42, 0.06],
  ];
  line(ctx, '#5b8a86', 0.038, river);
  line(ctx, '#8fb7ac', 0.028, river);
  oval(ctx, '#5b8a86', [0.27, 0.39], 0.072, 0.044, 0.2);
  oval(ctx, '#8fb7ac', [0.27, 0.39], 0.064, 0.037, 0.2);
  const streets: readonly (readonly Spot[])[] = [
    [
      [-0.42, 0.14],
      [-0.2, 0.17],
      [0.0, 0.33],
      [0.16, 0.46],
    ],
    [
      [-0.3, 0.02],
      [-0.2, 0.17],
      [-0.22, 0.29],
      [-0.12, 0.48],
    ],
    [
      [-0.2, 0.17],
      [0.0, 0.08],
      [0.16, 0.02],
    ],
    [
      [0.0, 0.33],
      [0.18, 0.25],
      [0.4, 0.27],
    ],
    [
      [0.18, 0.25],
      [0.16, 0.13],
      [0.26, 0.02],
    ],
  ];
  for (const street of streets) line(ctx, '#8a6a40', 0.017, street);
  for (const street of streets) line(ctx, '#f6ebca', 0.0125, street);
  const roofs = [RUST, '#7a5c94', '#4d6e46', COPPER];
  for (let i = 0; i < 95; i++) {
    const street = streets[Math.floor(rng() * streets.length)];
    const k = Math.floor(rng() * (street.length - 1));
    const [[ax, ay], [bx, by], t] = [street[k], street[k + 1], rng()];
    const long = Math.hypot(bx - ax, by - ay);
    const [nx, ny] = [-(by - ay) / long, (bx - ax) / long];
    const off = (rng() < 0.5 ? -1 : 1) * (0.018 + rng() * 0.022);
    const [x, y] = [ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off];
    if (Math.abs(x) > wide / 2 - 0.03 || y < 0.03 || y > tall - 0.03) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(by - ay, bx - ax));
    area(ctx, tone('#4a3520', 1, 0.5), oblong(-0.0085, -0.0085, 0.019, 0.015));
    area(ctx, roofs[i % 4], oblong(-0.0095, -0.007, 0.019, 0.015));
    area(ctx, tone(roofs[i % 4], 1.25), oblong(-0.0095, 0.0005, 0.019, 0.0075));
    ctx.restore();
  }
  for (let i = 0; i < 40; i++) {
    const at: Spot = [-0.36 + rng() * 0.2, 0.37 + rng() * 0.1];
    oval(ctx, '#46653e', at, 0.009, 0.009);
    oval(ctx, '#7d9a5e', [at[0] - 0.002, at[1] + 0.003], 0.005, 0.005);
  }
  const names: readonly (readonly [string, number, number, number, number])[] = [
    ['Left Street', -0.33, 0.176, 0.13, 0.016],
    ['Other Left Street', -0.09, 0.143, -0.42, 0.015],
    ['Perhaps Lane', 0.29, 0.275, 0.05, 0.0165],
    ['Dead End (thriving)', 0.06, 0.4, 0.68, 0.015],
    ['River Dither', -0.31, 0.327, 0, 0.0155],
    ['Pond (Tuesdays)', 0.27, 0.392, 0, 0.0145],
    ['Wood You Rather', -0.27, 0.44, 0, 0.017],
    ['Here be pigeons', 0.31, 0.175, 0, 0.0155],
  ];
  for (const [name, x, y, turn, size] of names) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    lettered(ctx, name, [0, 0], size, '#3c2a18', { face: SERIF, weight: 700, wide: 0.3 });
    ctx.restore();
  }
  area(ctx, tone(MOSS, 1), oblong(-0.39, 0.035, 0.27, 0.085));
  area(ctx, '#f3e6c2', oblong(-0.384, 0.041, 0.258, 0.073));
  lettered(ctx, 'MISLAID ON DITHER', [-0.255, 0.088], 0.03, MOSS, bold(0.24));
  lettered(ctx, 'and surroundings. Not to any scale.', [-0.255, 0.058], 0.0145, INK, plain(0.235));
  ctx.strokeStyle = '#6b4a28';
  ctx.lineWidth = 0.005;
  ctx.strokeRect(-wide / 2 + 0.012, 0.012, wide - 0.024, tall - 0.024);
}

function scribble(
  ctx: Ctx,
  seed: number,
  [x0, x1]: Spot,
  [top, foot]: Spot,
  gap: number,
  ink = 'rgba(60, 42, 30, .75)'
) {
  const rng = makeRng(seed);
  for (let y = top; y > foot; y -= gap) {
    let x = x0;
    const end = rng() < 0.2 ? x0 + (x1 - x0) * (0.3 + rng() * 0.4) : x1;
    while (x < end - 0.004) {
      const to = Math.min(end, x + 0.006 + rng() * 0.018);
      line(ctx, ink, gap * 0.3, [
        [x, y],
        [to, y],
      ]);
      x = to + 0.005;
    }
  }
}

function spread(ctx: Ctx, wide: number, tall: number, draw: () => void) {
  ctx.fillStyle = '#f0e6ca';
  ctx.fillRect(-wide / 2, 0, wide, tall);
  draw();
  const fold = ctx.createLinearGradient(-0.05, 0, 0.05, 0);
  fold.addColorStop(0, 'rgba(90, 60, 30, 0)');
  fold.addColorStop(0.5, 'rgba(70, 44, 22, .6)');
  fold.addColorStop(1, 'rgba(90, 60, 30, 0)');
  ctx.fillStyle = fold;
  ctx.fillRect(-0.05, 0, 0.1, tall);
}

function cover(ctx: Ctx, title: readonly string[], cloth: string, ink: string, draw: () => void) {
  const [wide, tall] = [0.17, 0.24];
  ctx.fillStyle = shaded(ctx, cloth, [-wide / 2, tall], [wide / 2, 0], 1.12, 0.8);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.0024;
  ctx.strokeRect(-wide / 2 + 0.01, 0.01, wide - 0.02, tall - 0.02);
  for (const [i, words] of title.entries())
    lettered(ctx, words, [0, tall - 0.037 - i * 0.025], 0.023, ink, bold(wide * 0.78));
  draw();
}

const LABELS = [
  'SHORT',
  'LONG',
  'LONGER',
  'SLEEPY',
  'WEATHER',
  'SOUP',
  'BLUE ONES',
  'SEQUELS',
  'NO ENDINGS',
  'MOTHS',
  'ALMOST TRUE',
  'HEAVY',
] as const;
export const LABEL = { columns: 4, rows: 3, wide: 0.15, tall: 0.034 };

const CARDS = [
  ...'ABCDEFGHIJKLM',
  'Moths',
  ...'NOPQRSTUVWXYZ',
  '?',
  '!',
  '&',
  'Misc.',
  'Etc.',
  'Odd',
  'Even',
  'Lost',
  'Found',
  'Blue',
  'Tea',
  'Ask',
  'Empty',
];
export const DRAWER = { columns: 5, rows: 8, wide: 0.124, tall: 0.0825 };

export const SIGN_PRINTS = {
  name: pane(0.98, 0.16, 540, (ctx) => {
    enamel(ctx, 0.98, 0.16, MOSS, HONEY);
    ctx.strokeStyle = tone(HONEY, 0.9);
    ctx.lineWidth = 0.003;
    ctx.strokeRect(-0.473, 0.017, 0.946, 0.126);
    paintMoth(ctx, [-0.395, 0.084], 0.052, 'ember', 3);
    lantern(ctx, [0.398, 0.07], 0.058);
    lettered(ctx, 'THE MOTH AND LANTERN', [0, 0.097], 0.058, '#f0d596', bold(0.66));
    lettered(ctx, 'Lending library. Open all night. Quietly.', [0, 0.045], 0.026, PAPER, plain(0.6));
  }),
  tortoise: placard(['RETURNS BY TORTOISE', 'Allow a week.'], { wide: 0.34, tall: 0.105 }),
  tuesdays: placard(['LATE BOOKS', 'ARE FORGIVEN', 'ON TUESDAYS'], {
    wide: 0.38,
    tall: 0.12,
    ground: PAPER,
    edge: RUST,
    ink: RUST,
  }),
  today: placard(['Today is not Tuesday.'], { wide: 0.2, tall: 0.04, ground: PAPER, edge: COPPER, ink: INK }),
  ring: placard(['RING', 'FOR SILENCE'], {
    wide: 0.19,
    tall: 0.085,
    ground: PAPER,
    edge: COPPER,
    ink: MOSS,
    scale: 760,
  }),
  staff: placard(['STAFF AND TORTOISE ONLY'], { wide: 0.32, tall: 0.05, ground: COPPER, edge: MOSS }),
  quiet: placard(['QUIET, PLEASE', 'The atlas is asleep.'], {
    wide: 0.34,
    tall: 0.12,
    ground: '#5d4b80',
    edge: HONEY,
  }),
  next: pane(0.72, 0.1, 640, (ctx) => {
    enamel(ctx, 0.72, 0.1, '#191512', COPPER);
    lettered(ctx, 'NEXT STOP: THE END OF THE CHAPTER', [0, 0.05], 0.044, '#f3c65f', bold(0.65));
  }),
  bookmarks: placard(['SPARE BOOKMARKS', 'Take two, lose one.'], {
    wide: 0.32,
    tall: 0.105,
    ground: PAPER,
    edge: MOSS,
    ink: MOSS,
  }),
  upstairs: placard(['READING: UPSTAIRS'], { wide: 0.42, tall: 0.066 }),
  higher: placard(['NODDING OFF: ONE HIGHER'], { wide: 0.46, tall: 0.066, ground: '#5d4b80' }),
  maps: placard(['MAPS', 'Fold as found. Nobody ever has.'], {
    wide: 0.34,
    tall: 0.085,
    ground: PAPER,
    edge: MOSS,
    ink: MOSS,
  }),
  warm: placard(['JUST READ. STILL WARM.'], {
    wide: 0.3,
    tall: 0.046,
    ground: PAPER,
    edge: RUST,
    ink: RUST,
    scale: 760,
  }),
  tea: pane(0.3, 0.34, 585, (ctx) => {
    enamel(ctx, 0.3, 0.34, '#2d322f', COPPER);
    lettered(ctx, 'TEA', [0, 0.288], 0.062, '#f2ead2', bold(0.22));
    line(ctx, COPPER, 0.004, [
      [-0.09, 0.248],
      [0.09, 0.248],
    ]);
    for (const [i, words] of ['strong', 'stronger', 'ask the driver'].entries())
      lettered(ctx, words, [0, 0.212 - i * 0.048], 0.034, i === 2 ? '#e9b65c' : '#f2ead2', {
        face: SERIF,
        weight: 600,
        wide: 0.24,
      });
    area(ctx, '#f2ead2', [
      [-0.036, 0.075],
      [0.036, 0.075],
      [0.026, 0.032],
      [-0.026, 0.032],
    ]);
    ctx.strokeStyle = '#f2ead2';
    ctx.lineWidth = 0.006;
    ctx.beginPath();
    ctx.arc(0.038, 0.055, 0.012, 0, Math.PI * 2);
    ctx.stroke();
  }),
  rules: pane(0.36, 0.48, 610, (ctx) => {
    poster(ctx, 0.36, 0.48, 'HOUSE RULES', 'moss');
    for (const [i, rule] of RULES.entries()) {
      const y = 0.296 - i * 0.054;
      oval(ctx, COPPER, [-0.145, y], 0.0125, 0.0125);
      lettered(ctx, String(i + 1), [-0.145, y - 0.0005], 0.017, PAPER, bold(0.02));
      lettered(ctx, rule, [-0.125, y], 0.0185, INK, plain(0.275), 1);
    }
    lettered(ctx, 'Thank you. Now turn the page.', [0, 0.036], 0.019, RUST, plain(0.3));
  }),
  route: pane(0.44, 0.56, 545, (ctx) => {
    poster(ctx, 0.44, 0.56, 'TONIGHT WE CALL AT', 'dusk');
    line(ctx, LILAC, 0.008, [
      [-0.165, 0.366],
      [-0.165, 0.106],
    ]);
    for (const [i, [stop, when]] of ROUTE.entries()) {
      const y = 0.366 - i * 0.052;
      oval(ctx, MOSS, [-0.165, y], 0.0125, 0.0125);
      oval(ctx, PAPER, [-0.165, y], 0.0065, 0.0065);
      lettered(ctx, stop, [-0.135, y], 0.0245, INK, bold(0.2), 1);
      lettered(ctx, when, [0.185, y], 0.022, RUST, plain(0.11), -1);
    }
    lettered(ctx, 'Please read on.', [0, 0.052], 0.024, MOSS, bold(0.3));
  }),
  found: pane(0.34, 0.42, 528, (ctx) => {
    poster(ctx, 0.34, 0.42, 'FOUND ON BOARD', 'ember');
    for (const [i, thing] of FOUND.entries())
      lettered(ctx, thing, [0, 0.236 - i * 0.04], 0.0235, INK, { face: SERIF, weight: 600, wide: 0.28 });
    lettered(ctx, 'Apply at the counter.', [0, 0.034], 0.018, RUST, plain(0.26));
  }),
  borrow: pane(0.34, 0.42, 528, (ctx) => {
    poster(ctx, 0.34, 0.42, 'HOW TO BORROW', 'dusk');
    for (const [i, step] of [
      'Choose a book.',
      'Miss your stop.',
      'Tell nobody the ending.',
      'Bring it home.',
    ].entries()) {
      const y = 0.232 - i * 0.046;
      lettered(ctx, step, [0, y], 0.027, i === 1 ? RUST : INK, { face: SERIF, weight: 700, wide: 0.28 });
    }
    lettered(ctx, 'We will know if you skipped pages.', [0, 0.036], 0.018, MOSS, plain(0.28));
  }),
  labels: pane(LABEL.columns * LABEL.wide, LABEL.rows * LABEL.tall, 820, (ctx) => {
    LABELS.forEach((words, i) => {
      const x = (i % LABEL.columns) * LABEL.wide - (LABEL.columns * LABEL.wide) / 2;
      const y = Math.floor(i / LABEL.columns) * LABEL.tall;
      area(ctx, COPPER, oblong(x, y, LABEL.wide, LABEL.tall));
      area(ctx, PAPER, oblong(x + 0.0035, y + 0.0035, LABEL.wide - 0.007, LABEL.tall - 0.007));
      lettered(ctx, words, [x + LABEL.wide / 2, y + LABEL.tall / 2], 0.0205, INK, bold(LABEL.wide * 0.84));
    });
  }),
  drawers: pane(DRAWER.columns * DRAWER.wide, DRAWER.rows * DRAWER.tall, 472, (ctx) => {
    const [wide, tall] = [DRAWER.columns * DRAWER.wide, DRAWER.rows * DRAWER.tall];
    ctx.fillStyle = '#5e3c20';
    ctx.fillRect(-wide / 2, 0, wide, tall);
    CARDS.forEach((label, i) => {
      const x = -wide / 2 + (i % DRAWER.columns) * DRAWER.wide;
      const y = tall - (Math.floor(i / DRAWER.columns) + 1) * DRAWER.tall;
      area(ctx, '#2f1c10', oblong(x + 0.002, y + 0.002, DRAWER.wide - 0.004, DRAWER.tall - 0.004));
      const wood = tone('#c08a4a', 0.93 + ((i * 7) % 5) * 0.035);
      area(ctx, wood, oblong(x + 0.005, y + 0.006, DRAWER.wide - 0.01, DRAWER.tall - 0.01));
      for (let k = 0; k < 5; k++)
        line(ctx, 'rgba(94, 52, 22, .35)', 0.0014, [
          [x + 0.007, y + 0.014 + k * 0.0135],
          [x + DRAWER.wide - 0.007, y + 0.012 + k * 0.0135 + ((i + k) % 3) * 0.002],
        ]);
      area(ctx, 'rgba(255, 226, 170, .4)', oblong(x + 0.005, y + DRAWER.tall - 0.0065, DRAWER.wide - 0.01, 0.0025));
      area(ctx, COPPER, oblong(x + 0.024, y + 0.044, DRAWER.wide - 0.048, 0.03));
      area(ctx, '#f3e8cb', oblong(x + 0.027, y + 0.047, DRAWER.wide - 0.054, 0.024));
      lettered(ctx, label, [x + DRAWER.wide / 2, y + 0.0588], 0.0215, INK, bold(DRAWER.wide - 0.06));
    });
  }),
  map: pane(0.84, 0.5, 600, (ctx) => map(ctx, 0.84, 0.5)),
  atlas: pane(0.44, 0.31, 520, (ctx) =>
    spread(ctx, 0.44, 0.31, () => {
      for (const side of [-1, 1]) {
        const x = side * 0.112;
        oval(ctx, '#7fa9a6', [x, 0.165], 0.09, 0.115);
        for (const [dx, dy, rx, ry, ink] of [
          [-0.03, 0.05, 0.034, 0.03, '#c9a24a'],
          [0.028, 0.02, 0.028, 0.05, '#6f8d55'],
          [-0.02, -0.05, 0.036, 0.024, '#b0683e'],
          [0.036, -0.066, 0.016, 0.014, '#8f7ab3'],
        ] as const)
          oval(ctx, ink, [x + dx * side, 0.165 + dy], rx, ry, dx * 9);
        ctx.strokeStyle = 'rgba(60, 42, 30, .5)';
        ctx.lineWidth = 0.0016;
        for (const share of [0.33, 0.66, 1]) {
          ctx.beginPath();
          ctx.ellipse(x, 0.165, 0.09 * share, 0.115, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        lettered(ctx, side < 0 ? 'HERE' : 'NOT HERE', [x, 0.022], 0.02, INK, bold(0.16));
      }
    })
  ),
  ledger: pane(0.42, 0.26, 460, (ctx) =>
    spread(ctx, 0.42, 0.26, () => {
      for (let y = 0.03; y < 0.24; y += 0.0155)
        line(ctx, 'rgba(80, 110, 140, .5)', 0.0014, [
          [-0.2, y],
          [0.2, y],
        ]);
      for (const x of [-0.15, -0.06, 0.06, 0.15])
        line(ctx, 'rgba(170, 70, 50, .5)', 0.0014, [
          [x, 0.02],
          [x, 0.245],
        ]);
      for (const [from, to, seed] of [
        [-0.145, -0.07, 4],
        [-0.05, -0.02, 5],
        [0.065, 0.14, 6],
      ] as const)
        scribble(ctx, seed, [from, to], [0.222, from > 0 ? 0.13 : 0.03], 0.0155, 'rgba(40, 32, 70, .8)');
      lettered(ctx, 'OUT', [-0.105, 0.238], 0.017, INK, bold(0.08));
      lettered(ctx, 'STILL OUT', [0.105, 0.238], 0.017, INK, bold(0.08));
    })
  ),
  pages: pane(0.36, 0.25, 460, (ctx) =>
    spread(ctx, 0.36, 0.25, () => {
      lettered(ctx, 'CHAPTER SEVEN', [-0.09, 0.222], 0.0165, INK, bold(0.13));
      scribble(ctx, 21, [-0.16, -0.02], [0.2, 0.024], 0.0115);
      scribble(ctx, 22, [0.02, 0.16], [0.228, 0.15], 0.0115);
      paintMoth(ctx, [0.09, 0.1], 0.042, 'ember', 2);
      scribble(ctx, 23, [0.03, 0.15], [0.048, 0.02], 0.0115);
    })
  ),
  dear: pane(0.15, 0.2, 600, (ctx) => {
    ctx.fillStyle = '#f4ecd6';
    ctx.fillRect(-0.075, 0, 0.15, 0.2);
    lettered(ctx, 'Dear Sir or Moth,', [-0.062, 0.172], 0.0165, '#33285c', bold(0.115), 1);
    scribble(ctx, 31, [-0.062, 0.06], [0.148, 0.06], 0.0125, 'rgba(51, 40, 92, .85)');
    lettered(ctx, 'Yours, lately,', [0.06, 0.042], 0.014, '#33285c', bold(0.08), -1);
  }),
  wayUp: pane(0.17, 0.24, 500, (ctx) =>
    cover(ctx, ['WHICH', 'WAY UP?'], '#b0522c', '#f4e3b8', () => {
      lettered(ctx, 'a beginner’s guide', [0, 0.148], 0.0145, '#f4e3b8', plain(0.13));
      area(ctx, '#f4e3b8', [
        [0, 0.125],
        [0.038, 0.082],
        [0.016, 0.082],
        [0.016, 0.028],
        [-0.016, 0.028],
        [-0.016, 0.082],
        [-0.038, 0.082],
      ]);
    })
  ),
  tuesday: pane(0.17, 0.24, 480, (ctx) =>
    cover(ctx, ['TUESDAYS'], '#c8932f', '#3f2a17', () => {
      for (let i = 0; i < 7; i++)
        area(
          ctx,
          i === 1 ? RUST : '#3f2a17',
          oblong(-0.056 + (i % 4) * 0.03, 0.105 - Math.floor(i / 4) * 0.034, 0.022, 0.024)
        );
    })
  ),
  geese: pane(0.17, 0.24, 480, (ctx) =>
    cover(ctx, ['AN APOLOGY', 'FOR GEESE'], '#4a6d42', '#f0e2bd', () => {
      for (const side of [-1, 1]) {
        oval(ctx, '#f0e2bd', [side * 0.032, 0.066], 0.026, 0.018, side * 0.3);
        line(ctx, '#f0e2bd', 0.0085, [
          [side * 0.016, 0.074],
          [side * 0.012, 0.112],
          [side * 0.004, 0.117],
        ]);
      }
    })
  ),
  naps: pane(0.17, 0.24, 480, (ctx) =>
    cover(ctx, ['A BRIEF', 'NAP'], '#6a578f', '#f2dfa8', () => {
      oval(ctx, '#f2dfa8', [0, 0.085], 0.036, 0.036);
      oval(ctx, '#6a578f', [0.016, 0.094], 0.032, 0.032);
      lettered(ctx, 'z', [0.044, 0.118], 0.022, '#f2dfa8', bold(0.02));
      lettered(ctx, 'z', [0.056, 0.138], 0.016, '#f2dfa8', bold(0.02));
    })
  ),
};
