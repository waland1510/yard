import {
  area,
  arm,
  face,
  type Look,
  limb,
  line,
  NECK,
  oval,
  profile,
  type Spot,
  shaded,
  tone,
  torso,
} from '../painted-people';
import { makeRng } from '../rng';
import type { Span } from '../saloon-kit';
import type { Ctx } from '../street-atlas';
import type { Furniture } from '../vehicle-windows';
import { girthAt } from './room-library-cocoon';
import { HANGINGS, LIGHT } from './room-library-decks';
import {
  DRIVER as AT_THE_WHEEL,
  BENCHES,
  BOOKCASE,
  BULKHEAD,
  CHAIRS,
  COCOON,
  COUNTER,
  DECKS,
  DESK,
  type Deck,
  DRAWERS,
  LAMP_AT,
  LAMPS,
  LEDGE,
  LIBRARIAN,
  lampsAlong,
  MAP_TABLE,
  NOSE,
  READERS,
  SOFAS,
  TEA,
  TELESCOPE,
  TORTOISE,
  TROLLEYS,
} from './room-library-plan';
import { oblong } from './room-library-signs';
import { CLOTHS } from './room-library-spines';
import { paintMoth, type WingDust } from './room-library-wings';

const MOSS = '#3f6337';
const DEEP = '#22361e';
const HONEY = '#cf9650';
const COPPER = '#c4703f';
const OCHRE = '#d09a35';
const LILAC = '#a18bc4';
const PLUSH = '#7a63a6';
const STRAW = '#c89a56';
const PAPER = '#efe3c2';
const LINEN = [LILAC, OCHRE, LILAC] as const;
const BOUND = Object.values(CLOTHS);
const [LOWER, MIDDLE, TOP] = DECKS;

const KNITTER: Look = {
  skin: '#bf8560',
  hair: '#1c1512',
  cut: 'crop',
  garment: 'jacket',
  cloth: '#d6c7a2',
  under: '#2c5f63',
};
const PUZZLER: Look = {
  skin: '#7a4a30',
  hair: '#1d1512',
  cut: 'curls',
  garment: 'jumper',
  cloth: '#2f7a78',
  under: '#e6cf8e',
};
const NODDER: Look = {
  skin: '#cf9a78',
  hair: '#d9d6cc',
  cut: 'crop',
  garment: 'jacket',
  cloth: '#7a4a3a',
  under: '#e6dcc4',
  beard: true,
};
const KEEPER: Look = {
  skin: '#d9a583',
  hair: '#c9c2bb',
  cut: 'bun',
  garment: 'jacket',
  cloth: '#cf9a28',
  under: '#eadfca',
  accent: '#8f7ab3',
};
const DRIVER: Look = {
  skin: '#9a6244',
  hair: '#2b2320',
  cut: 'long',
  garment: 'coat',
  cloth: '#4f6f42',
  under: '#e6d3a2',
  accent: '#e6d3a2',
  hat: ['flatcap', '#8a3a24'],
};
type Reader = keyof typeof HOLDING;

function halo(ctx: Ctx, [x, y]: Spot, reach: number, strength = 0.7) {
  const light = ctx.createRadialGradient(x, y, 0.01, x, y, reach);
  light.addColorStop(0, `rgba(255, 214, 140, ${strength})`);
  light.addColorStop(0.4, `rgba(255, 176, 90, ${strength * 0.3})`);
  light.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
}

function lamp(ctx: Ctx, [x, y]: Spot, kind: WingDust) {
  halo(ctx, [x, y - 0.03], 0.36);
  paintMoth(ctx, [x, y + 0.01], 0.13, kind, 1);
  area(ctx, '#ffdc9c', [
    [x - 0.013, y + 0.03],
    [x + 0.013, y + 0.03],
    [x + 0.042, y - 0.035],
    [x + 0.013, y - 0.098],
    [x - 0.013, y - 0.098],
    [x - 0.042, y - 0.035],
  ]);
  oval(ctx, '#fff6df', [x, y - 0.035], 0.021, 0.038);
}

function plank(ctx: Ctx, ink: string, [x, y, wide, tall]: readonly [number, number, number, number]) {
  area(ctx, shaded(ctx, ink, [x, y + tall], [x, y], 1.12, 0.62), oblong(x, y, wide, tall));
}

function spines(ctx: Ctx, [from, to]: Span, y: number, room: number, seed: number) {
  const rng = makeRng(seed);
  for (let x = from; x < to - 0.012; ) {
    const wide = Math.min(0.017 + rng() * 0.027, to - x);
    const tall = room * (0.66 + rng() * 0.3);
    const cloth = BOUND[Math.floor(rng() * BOUND.length)];
    area(ctx, tone(cloth, 0.62), oblong(x, y, wide - 0.002, tall));
    area(ctx, tone(cloth, 1.14), oblong(x + wide * 0.2, y, wide * 0.36, tall));
    for (const share of [0.15, 0.84]) area(ctx, '#e6bf6e', oblong(x, y + tall * share, wide - 0.002, 0.005));
    x += wide;
  }
}

function shelves(ctx: Ctx, [from, to]: Span, [low, high]: Span, seed: number) {
  const pitch = 0.267;
  area(ctx, tone(DEEP, 0.8), oblong(from, low, to - from, high - low));
  for (let y = low, i = 0; y < high - 0.12; y += pitch, i++) {
    spines(ctx, [from + 0.04, to - 0.04], y, Math.min(pitch, high - y) - 0.03, seed + i * 7);
    area(ctx, HONEY, oblong(from, y - 0.022, to - from, 0.022));
  }
  for (const x of [from, to - 0.045]) plank(ctx, MOSS, [x, low - 0.03, 0.045, high - low + 0.03]);
}

function cocoon(ctx: Ctx) {
  const { tip, top, hook } = COCOON;
  line(ctx, COPPER, 0.018, [
    [0, top - 0.06],
    [0, hook],
  ]);
  for (let y = tip + 0.3; y < top; y += 0.62) halo(ctx, [0, y], 0.62, 0.62);
  for (let row = 0, low = tip + 0.05; low < top - 0.2; row++, low += 0.128) {
    const [below, above] = [girthAt(low) + 0.03, girthAt(low + 0.12) + 0.012];
    const [warm, pale] = row % 3 === 1 ? ['#c79ad6', '#ecd0f0'] : ['#f3a955', '#ffe2ab'];
    for (const at of row % 2 ? [-0.86, 0.86, 0] : [-0.5, 0.5]) {
      const wide = above * (0.62 - Math.abs(at) * 0.26);
      const [x, up] = [at * below, at * above];
      const ink = ctx.createLinearGradient(0, low, 0, low + 0.2);
      ink.addColorStop(0, pale);
      ink.addColorStop(1, warm);
      area(ctx, ink, [
        [x, low],
        [up + wide, low + 0.1],
        [up + wide * 0.7, low + 0.21],
        [up - wide * 0.7, low + 0.21],
        [up - wide, low + 0.1],
      ]);
    }
  }
}

function drapery(ctx: Ctx, deck: Deck, z: number) {
  const [low, high] = LIGHT[deck];
  const drop = high - low + 0.1;
  const at = (down: number) => high + 0.03 - down * drop;
  const edge = [
    [0, 0.17],
    [0.36, 0.122],
    [0.62, 0.048],
    [0.86, 0.085],
    [1, 0.102],
  ] as const;
  area(ctx, shaded(ctx, LINEN[deck], [z, at(0)], [z, at(1)], 1.1, 0.62), [
    ...edge.map(([down, half]): Spot => [z - half, at(down)]),
    ...[...edge].reverse().map(([down, half]): Spot => [z + half, at(down)]),
  ]);
  for (const share of [-0.55, 0, 0.55])
    line(
      ctx,
      tone(LINEN[deck], 0.45, 0.6),
      0.012,
      edge.map(([down, half]): Spot => [z + share * half, at(down)])
    );
  line(ctx, COPPER, 0.024, [
    [z - 0.05, at(0.63)],
    [z + 0.05, at(0.63)],
  ]);
}

const HOLDING = {
  knitter(ctx: Ctx) {
    area(ctx, CLOTHS.lilac, oblong(-0.07, -0.53, 0.14, 0.53));
    for (let i = 0; i < 6; i++)
      for (const side of [-1, 1]) oval(ctx, CLOTHS.ochre, [side * 0.047, -0.05 - i * 0.085], 0.023, 0.038);
    for (const side of [-1, 1])
      line(ctx, HONEY, 0.01, [
        [side * 0.03, -0.01],
        [-side * 0.14, 0.11],
      ]);
  },
  puzzler(ctx: Ctx) {
    for (const side of [-1, 1])
      area(ctx, tone('#a03a2c', side < 0 ? 1.1 : 0.82), oblong(side < 0 ? -0.16 : 0, -0.03, 0.16, 0.24));
    for (const side of [-1, 1])
      area(ctx, PAPER, [
        [side * 0.08, 0.02],
        [side * 0.08 + 0.035, 0.07],
        [side * 0.08 + 0.012, 0.07],
        [side * 0.08 + 0.012, 0.15],
        [side * 0.08 - 0.012, 0.15],
        [side * 0.08 - 0.012, 0.07],
        [side * 0.08 - 0.035, 0.07],
      ]);
  },
  nodder(ctx: Ctx) {
    area(ctx, MOSS, oblong(-0.24, -0.09, 0.48, 0.15));
    for (const side of [-1, 1]) {
      area(ctx, PAPER, oblong(side < 0 ? -0.23 : 0.004, -0.08, 0.226, 0.135));
      oval(ctx, '#6fa39a', [side * 0.117, -0.012], 0.075, 0.052);
      oval(ctx, '#d9963c', [side * 0.13, 0.002], 0.028, 0.018);
    }
  },
};
const LOOKS: Record<Reader, Look> = { knitter: KNITTER, puzzler: PUZZLER, nodder: NODDER };
const LAPS: Record<Reader, string> = { knitter: '#2f3b57', puzzler: '#39445c', nodder: '#4a4a52' };

function readerAhead(ctx: Ctx, x: number, floor: number, who: Reader) {
  const look = LOOKS[who];
  const seat = floor + 0.4;
  const collar = seat + 0.58;
  torso(ctx, [x, collar], look, { broad: 0.19, long: 0.54 });
  for (const side of [1, -1]) {
    limb(ctx, LAPS[who], 0.12, [
      [x + side * 0.08, seat + 0.02],
      [x + side * 0.09, floor + 0.12],
    ]);
    oval(ctx, tone(LAPS[who], 1.14), [x + side * 0.085, seat + 0.05], 0.078, 0.066);
    oval(ctx, '#1f1713', [x + side * 0.095, floor + 0.045], 0.052, 0.045);
  }
  ctx.save();
  ctx.translate(x, collar + NECK - (who === 'nodder' ? 0.03 : 0.01));
  if (who === 'nodder') ctx.rotate(-0.26);
  face(ctx, [0, 0], look, who === 'puzzler' ? 0.2 : -0.12);
  ctx.restore();
  const lift = who === 'puzzler' ? 0.24 : who === 'knitter' ? 0.27 : 0.15;
  const hold = () => {
    ctx.save();
    ctx.translate(x, seat + lift);
    HOLDING[who](ctx);
    ctx.restore();
  };
  if (who !== 'nodder') hold();
  for (const side of [-1, 1])
    arm(
      ctx,
      look,
      [
        [x + side * 0.165, collar - 0.1],
        [x + side * 0.215, seat + 0.23],
        [x + side * (who === 'knitter' ? 0.06 : 0.17), seat + lift - 0.02],
      ],
      0,
      0.082
    );
  if (who === 'nodder') hold();
}

function bench(ctx: Ctx, [from, to]: Span, floor: number, back: number, inks: readonly [string, string]) {
  const count = Math.max(1, Math.round((to - from) / 0.7));
  const wide = (to - from) / count;
  plank(ctx, DEEP, [from, floor, to - from, 0.3]);
  for (let i = 0; i < count; i++) {
    const x = from + i * wide;
    plank(ctx, inks[i % 2], [x + 0.004, floor + 0.42, wide - 0.008, back - 0.42]);
    plank(ctx, inks[(i + 1) % 2], [x + 0.004, floor + 0.29, wide - 0.008, 0.16]);
  }
}

function cushion(ctx: Ctx, [x, y]: Spot, ink: string, kind: WingDust, turn: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  plank(ctx, ink, [-0.15, -0.15, 0.3, 0.3]);
  paintMoth(ctx, [0, 0], 0.095, kind, 1);
  ctx.restore();
}

function tortoise(ctx: Ctx) {
  const [x, y] = [TORTOISE.z, LEDGE];
  oval(ctx, '#7d7a4c', [x + 0.03, y + 0.1], 0.05, 0.038);
  for (const side of [-1, 1]) area(ctx, '#6a6840', oblong(x + side * 0.1 - 0.03, y, 0.06, 0.07));
  ctx.save();
  ctx.beginPath();
  ctx.rect(x - 0.25, y + 0.04, 0.5, 0.3);
  ctx.clip();
  oval(ctx, shaded(ctx, '#8a7040', [x, y + 0.2], [x, y], 1.2, 0.5), [x, y + 0.05], 0.18, 0.15);
  ctx.restore();
  for (const [i, ink] of ([CLOTHS.moss, CLOTHS.rust] as const).entries())
    plank(ctx, ink, [x - 0.11 + i * 0.01, y + 0.185 + i * 0.035, 0.21, 0.033]);
  line(ctx, COPPER, 0.014, [
    [x + 0.1, y + 0.16],
    [x + 0.09, y + 0.42],
    [x - 0.04, y + 0.45],
    [x - 0.05, y + 0.41],
  ]);
  halo(ctx, [x - 0.05, y + 0.35], 0.3, 0.8);
  oval(ctx, '#fff0cc', [x - 0.05, y + 0.35], 0.032, 0.046);
}

function urn(ctx: Ctx, [x, y]: Spot) {
  const metal = ctx.createLinearGradient(x - 0.12, 0, x + 0.12, 0);
  for (const [at, by] of [
    [0, 0.42],
    [0.3, 1.45],
    [0.46, 1],
    [0.8, 0.5],
    [1, 0.75],
  ] as const)
    metal.addColorStop(at, tone(COPPER, by));
  const half: readonly Spot[] = [
    [0.1, 0],
    [0.07, 0.032],
    [0.108, 0.075],
    [0.116, 0.13],
    [0.114, 0.225],
    [0.09, 0.265],
    [0.1, 0.268],
    [0.097, 0.282],
    [0.045, 0.314],
    [0.012, 0.322],
  ];
  for (const side of [-1, 1])
    line(ctx, HONEY, 0.016, [
      [x + side * 0.11, y + 0.23],
      [x + side * 0.17, y + 0.24],
      [x + side * 0.16, y + 0.17],
      [x + side * 0.11, y + 0.16],
    ]);
  area(ctx, metal, [
    ...half.map(([out, up]): Spot => [x - out, y + up]),
    ...[...half].reverse().map(([out, up]): Spot => [x + out, y + up]),
  ]);
  for (const [up, out] of [
    [0.034, 0.07],
    [0.266, 0.09],
  ])
    line(ctx, tone(COPPER, 0.45), 0.006, [
      [x - out, y + up],
      [x + out, y + up],
    ]);
  oval(ctx, HONEY, [x, y + 0.338], 0.02, 0.022);
  paintMoth(ctx, [x, y + 0.165], 0.058, 'ember', 1);
}

function cup(ctx: Ctx, [x, y]: Spot, ink: string) {
  oval(ctx, PAPER, [x, y + 0.008], 0.05, 0.009);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.009;
  ctx.beginPath();
  ctx.ellipse(x + 0.036, y + 0.042, 0.016, 0.018, 0, 0, Math.PI * 2);
  ctx.stroke();
  area(ctx, shaded(ctx, ink, [x, y + 0.07], [x, y], 1.2, 0.6), [
    [x - 0.024, y + 0.008],
    [x + 0.024, y + 0.008],
    [x + 0.036, y + 0.07],
    [x - 0.036, y + 0.07],
  ]);
}

/** People with no wall behind them would show through the windows on the other side as well. */
function partition(ctx: Ctx, [from, to]: Span) {
  const { floor, ceiling } = LOWER;
  area(
    ctx,
    shaded(ctx, MOSS, [from, ceiling], [from, floor], 1.02, 0.5),
    oblong(from, floor, to - from, ceiling - floor)
  );
  for (const y of [LEDGE + 0.08, ceiling - 0.05]) area(ctx, HONEY, oblong(from, y, to - from, 0.02));
}

function notice(ctx: Ctx, [x, y]: Spot, [wide, tall]: Spot) {
  area(ctx, HONEY, oblong(x - 0.008, y - 0.008, wide + 0.016, tall + 0.016));
  area(ctx, PAPER, oblong(x, y, wide, tall));
  for (let up = tall - 0.035, i = 0; up > 0.02; up -= 0.026, i++)
    area(ctx, i ? '#6b5a48' : '#8a3424', oblong(x + 0.02, y + up, wide - (i % 3 ? 0.04 : 0.07), i ? 0.007 : 0.013));
}

function keeper(ctx: Ctx) {
  const { z } = LIBRARIAN;
  const collar = 1.76;
  ctx.save();
  ctx.translate(z, 0);
  ctx.scale(-1, 1);
  torso(ctx, [0, collar], KEEPER, { broad: 0.225, long: 0.7, turn: 1 });
  profile(ctx, [0.035, collar + NECK - 0.012], KEEPER);
  arm(
    ctx,
    KEEPER,
    [
      [0.01, collar - 0.1],
      [0.06, collar - 0.34],
      [0.26, collar - 0.24],
    ],
    0,
    0.1
  );
  line(ctx, '#5a3624', 0.014, [
    [0.32, collar - 0.26],
    [0.34, collar - 0.16],
  ]);
  oval(ctx, COPPER, [0.352, collar - 0.112], 0.05, 0.05);
  oval(ctx, '#cfe2e6', [0.352, collar - 0.112], 0.04, 0.04);
  ctx.restore();
}

function lendingDesk(ctx: Ctx) {
  const { z0, z1, top } = COUNTER;
  partition(ctx, [z0, BULKHEAD]);
  notice(ctx, [1.4, 1.68], [0.17, 0.24]);
  notice(ctx, [1.63, 1.74], [0.13, 0.18]);
  keeper(ctx);
  plank(ctx, MOSS, [z0, LOWER.floor, z1 - z0, top - LOWER.floor]);
  plank(ctx, HONEY, [z0 - 0.03, top - 0.04, z1 - z0 + 0.06, 0.04]);
  let y: number = top;
  for (const [i, tall] of [0.045, 0.036, 0.052, 0.034, 0.042].entries()) {
    const long = 0.27 - i * 0.012;
    plank(ctx, BOUND[(i * 3 + 1) % BOUND.length], [1.49 - long / 2, y, long, tall - 0.003]);
    y += tall;
  }
  line(ctx, PAPER, 0.008, [
    [1.51, top],
    [1.51, y],
  ]);
  const { z } = TEA;
  plank(ctx, MOSS, [z - 0.34, LOWER.floor, BULKHEAD - z + 0.34, LEDGE - LOWER.floor]);
  plank(ctx, HONEY, [z - 0.36, LEDGE - 0.03, BULKHEAD - z + 0.36, 0.03]);
  cup(ctx, [z - 0.28, LEDGE], '#8c3b30');
  cup(ctx, [z - 0.16, LEDGE], '#3f6b52');
  urn(ctx, [TEA.urn[1], LEDGE]);
}

const NIGHT = '#1b2140';

function cab(ctx: Ctx) {
  const { z, seat } = AT_THE_WHEEL;
  const [low, high] = [1.36, 2.04];
  partition(ctx, [BULKHEAD, NOSE[1]]);
  area(ctx, HONEY, oblong(2.6, low - 0.05, 0.94, high - low + 0.1));
  area(ctx, NIGHT, oblong(2.65, low, 0.84, high - low));
  const rng = makeRng(8);
  for (let i = 0; i < 9; i++)
    area(ctx, 'rgba(255, 196, 110, 0.55)', oblong(2.68 + rng() * 0.74, low + 0.04 + rng() * 0.36, 0.026, 0.04));

  const hip = LOWER.floor + seat;
  const collar = hip + 0.69;
  const [red, dark] = ['#8a3424', '#5a2118'];
  ctx.fillStyle = shaded(ctx, red, [z, hip + 0.66], [z, hip - 0.1], 1.1, 0.6);
  ctx.beginPath();
  ctx.roundRect(z - 0.3, hip - 0.12, 0.12, 0.8, 0.05);
  ctx.fill();
  plank(ctx, dark, [z - 0.22, hip - 0.12, 0.46, 0.12]);
  torso(ctx, [z - 0.06, collar], DRIVER, { broad: 0.16, long: 0.66, turn: 1 });
  limb(ctx, '#33302c', 0.15, [
    [z - 0.04, hip + 0.07],
    [z + 0.34, hip + 0.05],
  ]);
  profile(ctx, [z - 0.03, collar + NECK], DRIVER);
  line(ctx, '#4a2f1c', 0.03, [
    [z + 0.5, 1.26],
    [z + 0.66, 0.8],
  ]);
  line(ctx, HONEY, 0.026, [
    [z + 0.36, 1.18],
    [z + 0.58, 1.4],
  ]);
  arm(
    ctx,
    DRIVER,
    [
      [z - 0.05, collar - 0.1],
      [z + 0.07, collar - 0.37],
      [z + 0.43, 1.32],
    ],
    0,
    0.09
  );
  plank(ctx, HONEY, [NOSE[1] - 0.27, 1.25, 0.27, 0.03]);
  halo(ctx, [NOSE[1] - 0.1, 1.36], 0.16, 0.6);
}

function lowerDeck(ctx: Ctx) {
  const { floor, ceiling } = LOWER;
  plank(ctx, MOSS, [-2.7, floor, 1.26, LEDGE - floor]);
  plank(ctx, HONEY, [-2.72, LEDGE - 0.03, 1.3, 0.03]);
  shelves(ctx, [BOOKCASE.z0, DRAWERS.z0 - 0.02], [0.5, ceiling], 3);
  shelves(ctx, [DRAWERS.z1 + 0.18, BOOKCASE.z1], [0.5, ceiling], 41);
  const { z0, z1, low, high } = DRAWERS;
  plank(ctx, '#9a6a38', [z0, low, z1 - z0 + 0.16, high - low]);
  for (let row = 0; row < 8; row++)
    for (let i = 0; i < 6; i++) {
      const at: Spot = [z0 + 0.02 + i * 0.128, low + 0.012 + row * 0.081];
      area(ctx, tone(PAPER, 0.92), oblong(at[0] + 0.02, at[1] + 0.02, 0.07, 0.035));
      oval(ctx, HONEY, [at[0] + 0.055, at[1] + 0.008], 0.01, 0.01);
    }
  tortoise(ctx);
  lendingDesk(ctx);
  cab(ctx);
}

function readingRoom(ctx: Ctx) {
  const { floor } = MIDDLE;
  for (const { deck, z0, z1 } of BENCHES) if (deck === 1) bench(ctx, [z0, z1], floor, 0.74, [OCHRE, LILAC]);
  cushion(ctx, [BENCHES[1].z1 - 0.2, floor + 0.66], LILAC, 'moss', 0.2);
  cushion(ctx, [BENCHES[2].z0 + 0.22, floor + 0.66], LILAC, 'moss', -0.2);
  for (const { z, long } of TROLLEYS) {
    const from = z - long / 2;
    for (const [i, y] of [0.11, 0.46, 0.79].entries()) {
      spines(ctx, [from + 0.03, from + long - 0.03], floor + y, 0.27, 60 + i + Math.round(z * 4));
      plank(ctx, HONEY, [from, floor + y - 0.03, long, 0.03]);
    }
    for (const x of [from - 0.01, from + long - 0.02]) plank(ctx, MOSS, [x, floor + 0.09, 0.03, 0.78]);
  }
  const { z0, z1, high } = MAP_TABLE;
  plank(ctx, HONEY, [z0, floor + high - 0.03, z1 - z0, 0.03]);
  plank(ctx, PAPER, [z0 + 0.08, floor + high, z1 - z0 - 0.2, 0.02]);
  const [{ z, deep }] = CHAIRS;
  const back = z - deep / 2;
  const shell = (
    [
      [0.02, 0.06],
      [-0.02, 0.66],
      [-0.02, 1.0],
      [0.03, 1.13],
      [0.12, 1.17],
      [0.2, 1.08],
      [0.26, 0.88],
      [0.37, 0.72],
      [0.5, 0.64],
      [0.62, 0.6],
      [0.63, 0.06],
    ] as const
  ).map(([x, y]): Spot => [back + x, floor + y]);
  woven(ctx, shell, [back - 0.02, floor + 0.06]);
  line(ctx, HONEY, 0.026, shell.slice(1, -1));
}

function woven(ctx: Ctx, outline: readonly Spot[], [left, low]: Spot) {
  const [wide, high] = [0.72, 1.24];
  area(ctx, tone(STRAW, 0.46), outline);
  ctx.save();
  ctx.beginPath();
  for (const [x, y] of outline) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.clip();
  for (const [below, above, light] of [
    [-high, 0, 0.84],
    [0, -high, 1.08],
  ] as const)
    for (let x = left; x < left + wide + high; x += 0.058)
      line(ctx, tone(STRAW, light), 0.022, [
        [x + below, low],
        [x + above, low + high],
      ]);
  ctx.restore();
}

function starryVault(ctx: Ctx) {
  const [low, high, half] = [4.84, 5.24, NOSE[2]];
  const dusk = ctx.createLinearGradient(0, low, 0, low + 0.16);
  dusk.addColorStop(0, 'rgba(46, 60, 140, 0)');
  dusk.addColorStop(1, 'rgba(46, 60, 140, 1)');
  ctx.fillStyle = dusk;
  ctx.fillRect(-half, low, half * 2, high - low);
  const rng = makeRng(17);
  for (let i = 0; i < 110; i++) {
    const size = 0.006 + rng() ** 2 * 0.009;
    oval(ctx, '#ffeec2', [(rng() - 0.5) * half * 2, low + 0.1 + rng() * 0.3], size, size);
  }
  for (const z of [-2.9, -0.95, 1.45, 3.05]) {
    const sign = [-0.32, -0.15, 0.02, 0.16, 0.34].map((along): Spot => [z + along, low + 0.14 + rng() * 0.18]);
    line(ctx, 'rgba(255, 238, 194, .55)', 0.009, sign);
    for (const at of sign) oval(ctx, '#fff6da', at, 0.015, 0.015);
  }
}

function quietRoom(ctx: Ctx) {
  const { floor } = TOP;
  starryVault(ctx);
  for (const { z0, z1 } of SOFAS) {
    bench(ctx, [z0 + 0.1, z1 - 0.1], floor, 0.86, [PLUSH, PLUSH]);
    for (const x of [z0, z1 - 0.13]) plank(ctx, OCHRE, [x, floor + 0.05, 0.13, 0.62]);
  }
  (['knitter', 'puzzler', 'nodder'] as const).forEach((who, i) => {
    readerAhead(ctx, READERS[i].z, floor, who);
  });

  const { z0, z1, high } = DESK;
  const at: Spot = [(z0 + z1) / 2 + 0.36, floor + high];
  plank(ctx, HONEY, [z1 - 0.4, at[1] - 0.03, 0.4, 0.03]);
  line(ctx, COPPER, 0.018, [at, [at[0], at[1] + 0.2]]);
  halo(ctx, [at[0], at[1] + 0.25], 0.4, 0.85);
  area(ctx, '#ffe2ab', [
    [at[0] - 0.08, at[1] + 0.2],
    [at[0] + 0.08, at[1] + 0.2],
    [at[0] + 0.035, at[1] + 0.31],
    [at[0] - 0.035, at[1] + 0.31],
  ]);

  const { z, high: pivot, tilt } = TELESCOPE;
  for (const dz of [-0.23, 0.02, 0.2])
    line(ctx, '#8a5a30', 0.03, [
      [z + dz, floor + 0.02],
      [z, floor + pivot - 0.07],
    ]);
  ctx.save();
  ctx.translate(z, floor + pivot);
  ctx.rotate(tilt);
  plank(ctx, COPPER, [-0.4, -0.022, 0.36, 0.044]);
  plank(ctx, COPPER, [-0.05, -0.047, 0.4, 0.094]);
  ctx.restore();
}

const ROOMS = [lowerDeck, readingRoom, quietRoom] as const;

function gable(ctx: Ctx, x: number, kinds: readonly [WingDust, WingDust]) {
  const [wide, high] = [0.5, 1.46];
  const from = x < 0 ? -1.12 : 1.12 - wide;
  shelves(ctx, [from, from + wide], [0.12, high], x < 0 ? 5 : 23);
  const post = x < 0 ? from + wide - 0.02 : from - 0.1;
  plank(ctx, MOSS, [post, 0, 0.12, high]);
  for (const [i, kind] of kinds.entries()) paintMoth(ctx, [post + 0.06, 1.16 - i * 0.34], 0.052, kind, 1);
}

function paddedSeats(ctx: Ctx, [seat, back]: readonly [string, string]) {
  for (const side of [-1, 1]) {
    const from = (x0: number, x1: number) => Math.min(side * x0, side * x1);
    plank(ctx, DEEP, [from(0.68, 1.12), 0.1, 0.44, 0.2]);
    plank(ctx, back, [from(1.0, 1.13), 0.38, 0.13, 0.42]);
    plank(ctx, seat, [from(0.66, 1.12), 0.28, 0.46, 0.14]);
    cushion(ctx, [side * 0.88, 0.56], back, side < 0 ? 'moss' : 'dusk', side * 0.16);
  }
}

function cocoonBehind(ctx: Ctx, over: number) {
  ctx.save();
  ctx.translate(0, over - COCOON.top);
  cocoon(ctx);
  ctx.restore();
}

export const librarySeen: Furniture = {
  wall: ['#2a1c10', '#27391f', '#b9964e', '#a07a42'],
  side(ctx, level) {
    const deck = Math.min(level, DECKS.length - 1) as Deck;
    ROOMS[deck](ctx);
    cocoon(ctx);
    for (const z of HANGINGS[deck]) drapery(ctx, deck, z);
    lampsAlong(LAMPS[deck][0]).forEach((z, i) => {
      lamp(ctx, [z, DECKS[deck].floor + LAMP_AT], (i + deck) % 2 ? 'dusk' : 'ember');
    });
  },
  end(ctx, view) {
    const [isShelved, isAhead] = [view % 2 === 0, view < 2];
    if (isShelved) {
      gable(ctx, -1, isAhead ? ['moss', 'ember'] : ['ember', 'dusk']);
      gable(ctx, 1, isAhead ? ['dusk', 'moss'] : ['moss', 'ember']);
    } else {
      cocoonBehind(ctx, 2.6);
      paddedSeats(ctx, isAhead ? [OCHRE, LILAC] : [LILAC, OCHRE]);
    }
    for (const side of [-1, 1]) lamp(ctx, [side * (isShelved ? 0.46 : 1), 1.2], isShelved ? 'ember' : 'dusk');
  },
};
