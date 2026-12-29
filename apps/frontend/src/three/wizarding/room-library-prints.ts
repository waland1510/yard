import { area, line, oval, type Spot, shaded, tone } from '../painted-people';
import { type Picture, printBook } from '../print-book';
import { pane, SERIF, speckle } from '../print-kit';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';
import { lettered, oblong, PAINTS, SIGN_PRINTS } from './room-library-signs';
import { FIELD, NAMED_AT, paintField, type Sign } from './room-library-sky';
import { CLOTHS, type Cloth, paintStrip, STRIP } from './room-library-spines';
import { DUSTS, paintMoth, paintWing, WING, type WingDust } from './room-library-wings';

const { moss: MOSS, honey: HONEY, copper: COPPER, paper: PAPER } = PAINTS;

function dado(ctx: Ctx, wide: number, tall: number) {
  ctx.fillStyle = shaded(ctx, MOSS, [0, tall], [0, 0], 1.08, 0.7);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  const rng = makeRng(19);
  for (let i = 0; i < 150; i++) {
    const [x, y] = [(rng() - 0.5) * wide, rng() * tall];
    line(ctx, i % 2 ? 'rgba(190, 220, 160, .05)' : 'rgba(6, 14, 4, .09)', 0.004, [
      [x, y],
      [x + 0.002, Math.min(tall, y + 0.12 + rng() * 0.2)],
    ]);
  }
  for (const side of [-1, 1]) {
    const [x, y, w, h] = [side * 0.265 - 0.222, 0.08, 0.444, tall - 0.15];
    area(ctx, 'rgba(4, 10, 2, .5)', oblong(x - 0.012, y - 0.012, w + 0.024, h + 0.024));
    ctx.fillStyle = shaded(ctx, '#35562f', [x, y + h], [x + w, y], 1.1, 0.8);
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = tone(HONEY, 0.95);
    ctx.lineWidth = 0.0055;
    ctx.strokeRect(x + 0.02, y + 0.02, w - 0.04, h - 0.04);
    ctx.strokeStyle = tone(HONEY, 1, 0.35);
    ctx.lineWidth = 0.0022;
    ctx.strokeRect(x + 0.031, y + 0.031, w - 0.062, h - 0.062);
    paintMoth(ctx, [side * 0.265, tall - 0.27], 0.142, side < 0 ? 'dusk' : 'ember', 4);
    for (const [cx, cy] of [
      [x + 0.048, y + 0.048],
      [x + w - 0.048, y + 0.048],
    ])
      oval(ctx, tone(HONEY, 0.95), [cx, cy], 0.008, 0.008);
  }
  area(ctx, tone(HONEY, 0.98), oblong(-wide / 2, tall - 0.022, wide, 0.01));
}

const PAPERED = 0.52;
function wallpaper(ctx: Ctx) {
  ctx.fillStyle = '#d8c18a';
  ctx.fillRect(-PAPERED / 2, 0, PAPERED, PAPERED);
  const each = PAPERED / 4;
  for (let i = -4; i <= 8; i++)
    for (const way of [1, -1])
      line(ctx, 'rgba(122, 88, 42, .3)', 0.0022, [
        [way * (-PAPERED / 2 + i * each), 0],
        [way * (-PAPERED / 2 + (i + 4) * each), PAPERED],
      ]);
  for (let row = 0; row <= 4; row++)
    for (let i = 0; i <= 4; i++) {
      const at: Spot = [-PAPERED / 2 + i * each, row * each];
      if ((i + row) % 2 === 0) paintMoth(ctx, [at[0], at[1] + 0.006], 0.05, row % 2 ? 'moss' : 'dusk', 2);
      else oval(ctx, tone('#9c4426', 1, 0.75), at, 0.0062, 0.0062);
    }
}

const CORK = 0.58;
function cork(ctx: Ctx) {
  const rng = makeRng(51);
  ctx.fillStyle = '#a97f52';
  ctx.fillRect(-CORK / 2, 0, CORK, CORK);
  const inks = ['#8a613a', '#c49a6a', '#9a7048', '#b88c5c', '#6f4a2a', '#d0ab7c'];
  for (let i = 0; i < 1500; i++) {
    const at: Spot = [(rng() - 0.5) * CORK, rng() * CORK];
    const size = 0.0028 + rng() ** 2 * 0.0085;
    oval(ctx, tone(inks[i % inks.length], 1, 0.75), at, size, size * (0.5 + rng() * 0.5), rng() * 3);
  }
  ctx.strokeStyle = 'rgba(70, 42, 20, .55)';
  ctx.lineWidth = 0.004;
  ctx.strokeRect(-CORK / 2, 0, CORK, CORK);
}

const POCKET = { wide: 0.84, tall: 0.15 };
function pocketBooks(ctx: Ctx) {
  const { wide, tall } = POCKET;
  const rng = makeRng(1403);
  const cloths = Object.values(CLOTHS);
  ctx.fillStyle = '#1a130e';
  ctx.fillRect(-wide / 2, 0, wide, tall);
  for (let x = -wide / 2, i = 0; x < wide / 2 - 0.004; i++) {
    const w = Math.min(0.011 + rng() * 0.012, wide / 2 - x);
    const h = tall * (0.7 + rng() * 0.24);
    const cloth = cloths[Math.floor(rng() * cloths.length)];
    const back = ctx.createLinearGradient(x, 0, x + w, 0);
    back.addColorStop(0, tone(cloth, 0.55));
    back.addColorStop(0.35, tone(cloth, 1.15));
    back.addColorStop(1, tone(cloth, 0.55));
    area(ctx, back, oblong(x, 0, w - 0.0008, h));
    const gilt = cloth === CLOTHS.cream || cloth === CLOTHS.ochre ? '#5b3a1c' : '#e6bf6e';
    for (const share of [0.14, 0.86]) area(ctx, gilt, oblong(x + 0.001, h * share, w - 0.003, 0.0018));
    if (i % 3) area(ctx, tone(gilt, 1, 0.8), oblong(x + w * 0.36, h * 0.32, w * 0.22, h * 0.4));
    x += w;
  }
}

function cushion(ctx: Ctx, wide: number, kind: WingDust, ground: string) {
  ctx.fillStyle = ground;
  ctx.fillRect(-wide / 2, 0, wide, wide);
  for (let i = 0; i < 90; i++)
    line(ctx, i % 2 ? 'rgba(255, 250, 235, .16)' : 'rgba(40, 24, 20, .1)', 0.0016, [
      [-wide / 2 + (i * wide) / 90, 0],
      [-wide / 2 + (i * wide) / 90, wide],
    ]);
  const { accent, margin } = DUSTS[kind];
  for (const [share, ink] of [
    [0.44, margin],
    [0.405, accent],
  ] as const) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.004;
    ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const turn = (i / 96) * Math.PI * 2;
      const out = wide * (share + 0.018 * Math.abs(Math.sin(turn * 8)));
      ctx.lineTo(Math.cos(turn) * out, wide / 2 + Math.sin(turn) * out);
    }
    ctx.stroke();
  }
  paintMoth(ctx, [0, wide / 2 - 0.006], wide * 0.31, kind, 4);
}

function scutes(ctx: Ctx, wide: number, tall: number) {
  ctx.fillStyle = '#4a3a22';
  ctx.fillRect(-wide / 2, 0, wide, tall);
  const plate = (points: readonly Spot[]) => {
    const [cx, cy] = [0, 1].map((k) => points.reduce((sum, point) => sum + point[k], 0) / points.length);
    for (const [share, ink] of [
      [0.94, '#2c2414'],
      [0.88, '#6d5a30'],
      [0.72, '#54462a'],
      [0.62, '#87713c'],
      [0.44, '#5f4f2c'],
      [0.34, '#a88c4a'],
    ] as const)
      area(
        ctx,
        ink,
        points.map(([x, y]): Spot => [cx + (x - cx) * share, cy + (y - cy) * share])
      );
  };
  const [w, h] = [wide / 2, tall];
  const spine = [0.1, 0.27, 0.44, 0.6, 0.76, 0.9];
  for (let i = 0; i + 1 < spine.length; i++) {
    const [a, b] = [spine[i] * h, spine[i + 1] * h];
    const bulge = w * (0.34 - Math.abs(i - 2) * 0.035);
    const slim = w * (0.25 - Math.abs(i - 2) * 0.03);
    plate([
      [-slim, a],
      [slim, a],
      [bulge, (a + b) / 2],
      [slim, b],
      [-slim, b],
      [-bulge, (a + b) / 2],
    ]);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const [a, b] = [(0.14 + i * 0.185) * h, (0.14 + (i + 1) * 0.185) * h];
      plate([
        [side * w * 0.27, a + 0.01],
        [side * w * 0.72, a],
        [side * w * 0.78, (a + b) / 2],
        [side * w * 0.72, b],
        [side * w * 0.27, b - 0.004],
        [side * w * 0.36, (a + b) / 2],
      ]);
    }
  for (let i = 0; i < 22; i++) {
    const [from, to] = [(i / 22) * Math.PI * 2, ((i + 1) / 22) * Math.PI * 2];
    const rim = (turn: number, out: number): Spot => [Math.cos(turn) * w * out, h / 2 + Math.sin(turn) * (h / 2) * out];
    plate([rim(from, 0.8), rim(to, 0.8), rim(to, 1.02), rim(from, 1.02)]);
  }
}

function wicker(ctx: Ctx, size: number) {
  ctx.fillStyle = '#7a5426';
  ctx.fillRect(-size / 2, 0, size, size);
  const each = size / 8;
  for (let row = 0; row < 8; row++)
    for (let i = 0; i < 8; i++) {
      const [x, y] = [-size / 2 + i * each, row * each];
      const isOver = (i + row) % 2 === 0;
      const straw = shaded(ctx, isOver ? '#d6a860' : '#b98a48', [x, y + each], [x, y], 1.12, 0.7);
      area(
        ctx,
        straw,
        isOver
          ? oblong(x - each * 0.04, y + each * 0.14, each * 1.08, each * 0.72)
          : oblong(x + each * 0.2, y - each * 0.04, each * 0.6, each * 1.08)
      );
    }
}

const SCARF = { long: 0.17, wide: 0.176 };
function scarf(ctx: Ctx) {
  const { long, wide } = SCARF;
  ctx.fillStyle = CLOTHS.lilac;
  ctx.fillRect(-long / 2, 0, long, wide);
  for (const edge of [0, wide])
    for (const x of [-long / 4, long / 4])
      for (const [ink, across, up] of [
        ['#7d5a1c', 0.0425, 0.049],
        [CLOTHS.ochre, 0.0385, 0.045],
        ['#7d5a1c', 0.0135, 0.019],
        ['#f0dfae', 0.0095, 0.0145],
      ] as const)
        oval(ctx, ink, [x, edge], across, up);
  const [rows, columns] = [26, 16];
  const [pitch, stitch] = [wide / rows, long / columns];
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < columns; i++) {
      const [x, y] = [-long / 2 + (i + 0.5) * stitch, row * pitch];
      line(ctx, 'rgba(38, 22, 48, .3)', 0.0014, [
        [x - stitch * 0.42, y + pitch * 0.5],
        [x, y + pitch * 0.92],
        [x + stitch * 0.42, y + pitch * 0.5],
      ]);
    }
}

const SWATCH = 0.05;
export const CLOTH_NAMES = Object.keys(CLOTHS) as Cloth[];
const RISER = { wide: 0.72, tall: 0.243 };
const riser = (word: string) =>
  pane(RISER.wide, RISER.tall, 270, (ctx) => {
    const { wide, tall } = RISER;
    ctx.fillStyle = shaded(ctx, '#5d4b80', [0, tall], [0, 0], 1.12, 0.72);
    ctx.fillRect(-wide / 2, 0, wide, tall);
    for (const y of [0.018, tall - 0.018]) area(ctx, HONEY, oblong(-wide / 2, y - 0.0025, wide, 0.005));
    for (const side of [-1, 1]) paintMoth(ctx, [side * 0.272, 0.122], 0.058, 'ember', 2);
    lettered(ctx, word, [0, 0.122], 0.108, '#f0d596', { face: SERIF, weight: 700, wide: 0.4 });
  });

const SKIES: Record<Sign, number> = { kettle: 7, glove: 9, snail: 11 };
const heaven = (sign: Sign) => (ctx: Ctx) => paintField(ctx, SKIES[sign], [FIELD.wide, FIELD.tall], sign);
const starName = (sign: Sign, words: string) =>
  pane(0.4, 0.05, 440, (ctx) => {
    ctx.save();
    ctx.translate(0, 0.025 - NAMED_AT[sign]);
    heaven(sign)(ctx);
    ctx.restore();
    lettered(ctx, words, [0, 0.025], 0.036, '#f6dca0', { face: SERIF, weight: 600, wide: 0.38 });
  });

const wing = (kind: WingDust) => pane(0.3, 0.3 * WING.tall, 462, (ctx) => paintWing(ctx, 0.3, kind));

export const pictures = {
  ...SIGN_PRINTS,
  spinesA: pane(STRIP.long, STRIP.tall, STRIP.scale, (ctx) => paintStrip(ctx, 0)),
  spinesB: pane(STRIP.long, STRIP.tall, STRIP.scale, (ctx) => paintStrip(ctx, 1)),
  pocket: pane(POCKET.wide, POCKET.tall, 560, pocketBooks),
  cloths: pane(SWATCH * CLOTH_NAMES.length, SWATCH, 320, (ctx) => {
    CLOTH_NAMES.forEach((cloth, i) => {
      area(ctx, tone(CLOTHS[cloth], 0.92), oblong((i - CLOTH_NAMES.length / 2) * SWATCH, 0, SWATCH, SWATCH));
    });
  }),
  leaves: pane(0.05, 0.16, 420, (ctx) => {
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(-0.025, 0, 0.05, 0.16);
    area(ctx, '#ead9b0', oblong(-0.0215, 0, 0.043, 0.156));
    for (let i = 0; i < 9; i++)
      line(ctx, 'rgba(120, 86, 46, .45)', 0.0014, [
        [-0.019 + i * 0.0048, 0],
        [-0.019 + i * 0.0048, 0.156],
      ]);
  }),
  dado: pane(1.06, 0.89, 350, (ctx) => dado(ctx, 1.06, 0.89)),
  wallpaper: pane(PAPERED, PAPERED, 385, wallpaper),
  cork: pane(CORK, CORK, 382, cork),
  night: pane(FIELD.wide / 2, FIELD.tall / 2, 150, (ctx) => paintField(ctx, 5, [FIELD.wide / 2, FIELD.tall / 2])),
  kettle: pane(FIELD.wide, FIELD.tall, 150, heaven('kettle')),
  glove: pane(FIELD.wide, FIELD.tall, 150, heaven('glove')),
  snail: pane(FIELD.wide, FIELD.tall, 150, heaven('snail')),
  kettleName: starName('kettle', 'The Kettle'),
  gloveName: starName('glove', 'The Lost Glove'),
  snailName: starName('snail', 'The Long Snail'),
  scarf: pane(SCARF.long, SCARF.wide, 520, scarf),
  dusk: wing('dusk'),
  moss: wing('moss'),
  ember: wing('ember'),
  linen: pane(0.4, 0.4, 555, (ctx) => cushion(ctx, 0.4, 'moss', '#b3a0cf')),
  saffron: pane(0.4, 0.4, 555, (ctx) => cushion(ctx, 0.4, 'dusk', '#d3a044')),
  shell: pane(0.4, 0.52, 427, (ctx) => scutes(ctx, 0.4, 0.52)),
  wicker: pane(0.24, 0.24, 800, (ctx) => wicker(ctx, 0.24)),
  riserOne: riser('one'),
  riserMore: riser('more'),
  riserPage: riser('page'),
  riserAnd: riser('and'),
  riserThen: riser('then'),
  gummed: pane(0.1, 0.07, 400, (ctx) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(-0.05, 0, 0.1, 0.07);
    speckle(ctx, 3, 0.1, 0.07, 30, ['rgba(120, 90, 50, .3)']);
    for (const y of [0.018, 0.029, 0.04])
      line(ctx, 'rgba(60, 42, 30, .55)', 0.0024, [
        [-0.038, y],
        [y > 0.03 ? 0.01 : 0.036, y],
      ]);
    area(ctx, COPPER, oblong(-0.05, 0.054, 0.1, 0.0035));
  }),
} satisfies Record<string, Picture>;

export type LibraryPrint = keyof typeof pictures;
export const SIZES = Object.fromEntries(
  Object.entries(pictures).map(([name, { wide, tall }]) => [name, [wide, tall]])
) as unknown as Record<LibraryPrint, readonly [wide: number, tall: number]>;
export const libraryPrints = printBook<LibraryPrint>('night-library-inside', pictures);
