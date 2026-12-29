import { CONE, DISC, DRUM, RING, TRIANGLE } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Painter, StreetAtlas } from '../street-atlas';
import { type StreetKit, tinted } from '../street-kit';

const [WALL, BAY, PORCH] = [-19.5, -18.55, -18];
const [EAVES, PEAK] = [7.5, 11.6];
const TRIM = 0xf4eddc;
const GLASS = 0x33454f;
const SLATE = 0x4c4f58;
const BUFF = 0xe3c58c;
/** Any higher, it hides the feet of the caller whom portobello-stalls.ts stands in a porch. */
const FLOOR = 0.11;

interface Home {
  /** Where the bay stands; the door is on the side of `inward`. */
  x: number;
  inward: 1 | -1;
  brick: number;
  paint: number;
  porch: readonly [from: number, to: number];
}

const HOMES: readonly Home[] = [
  { x: -10.7, inward: 1, brick: 0xc98a5c, paint: 0x2f6b6a, porch: [-9, -6.3] },
  { x: -4.4, inward: 1, brick: 0xb9553f, paint: 0x3d6b45, porch: [-2.8, 0] },
  { x: 4.4, inward: -1, brick: 0xa84a3a, paint: 0x7a3550, porch: [0, 2.8] },
  { x: 10.7, inward: -1, brick: 0xc98a5c, paint: 0x35507a, porch: [6.3, 9] },
];

const FURNISHED = ['curtains', 'blind', 'plant', 'raccoon'] as const;

const window =
  (kind: (typeof FURNISHED)[number]): Painter =>
  (ctx, glow, w, h) => {
    const dusk = ctx.createLinearGradient(0, 0, 0, h);
    dusk.addColorStop(0, '#56707f');
    dusk.addColorStop(0.45, '#2c3b45');
    dusk.addColorStop(1, '#1c262d');
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 196, 120, 0.3)';
    ctx.beginPath();
    ctx.ellipse(w * 0.62, h * 0.46, w * 0.5, h * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    glow.fillStyle = 'rgba(255, 176, 96, 0.35)';
    glow.fillRect(w * 0.2, h * 0.25, w * 0.6, h * 0.45);
    if (kind === 'blind') {
      ctx.fillStyle = '#e9dfc6';
      ctx.fillRect(0, 0, w, h * 0.34);
      ctx.fillStyle = '#c9bb98';
      ctx.fillRect(0, h * 0.325, w, h * 0.018);
      ctx.fillRect(w * 0.495, h * 0.34, w * 0.014, h * 0.06);
    } else {
      const cloth = kind === 'raccoon' ? ['#8c3b46', '#a24c56'] : ['#d9d2c0', '#efe9da'];
      for (const side of [0, 1])
        for (let fold = 0; fold < 6; fold++) {
          ctx.fillStyle = cloth[fold % 2];
          const [near, far] = [fold * w * 0.05, (fold + 1) * w * 0.05];
          const drawn = (x: number) => (side ? w - x : x);
          ctx.beginPath();
          ctx.moveTo(drawn(near), 0);
          ctx.lineTo(drawn(far), 0);
          ctx.quadraticCurveTo(drawn(far), h * 0.5, drawn(far * 0.62), h);
          ctx.lineTo(drawn(near * 0.62), h);
          ctx.fill();
        }
    }
    if (kind === 'plant') {
      ctx.fillStyle = '#b5613c';
      ctx.fillRect(w * 0.38, h * 0.87, w * 0.24, h * 0.13);
      for (let i = 0; i < 11; i++) {
        ctx.fillStyle = i % 2 ? '#5f8f4a' : '#77a85a';
        ctx.beginPath();
        ctx.ellipse(w * (0.5 + 0.03 * (i - 5)), h * 0.79, w * 0.045, h * 0.11, (i - 5) * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (kind === 'raccoon') {
      const [x, y, r] = [w * 0.5, h * 0.9, w * 0.2];
      const blob = (colour: string, dx: number, dy: number, rx: number, ry: number) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.ellipse(x + dx * r, y + dy * r, rx * r, ry * r, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      for (const side of [-1, 1]) blob('#5b534c', side * 0.72, -0.86, 0.3, 0.36);
      blob('#8f877d', 0, 0, 1.05, 0.95);
      for (const side of [-1, 1]) {
        blob('#f0e9dc', side * 0.5, -0.36, 0.42, 0.2);
        blob('#1d1819', side * 0.5, 0, 0.44, 0.28);
        blob('#ffe9a8', side * 0.44, -0.02, 0.11, 0.11);
      }
      blob('#f0e9dc', 0, 0.42, 0.42, 0.34);
      blob('#1d1819', 0, 0.28, 0.14, 0.1);
    }
    ctx.fillStyle = 'rgba(214, 232, 244, 0.16)';
    for (const [from, wide] of [
      [0.1, 0.3],
      [0.55, 0.12],
    ]) {
      ctx.beginPath();
      ctx.moveTo(w * from, h);
      ctx.lineTo(w * (from + wide), h);
      ctx.lineTo(w * (from + wide + 0.5), 0);
      ctx.lineTo(w * (from + 0.5), 0);
      ctx.fill();
    }
  };

export const houseWindows = (atlas: StreetAtlas): readonly UvRect[] =>
  FURNISHED.map((kind) => atlas.cell(`window ${kind}`, 112, 240, window(kind)));

function sash(kit: StreetKit, picture: UvRect, x: number, y: number, z: number, w: number, h: number) {
  kit.slab('solid', TRIM, [x, y + h / 2, z], [w + 0.24, h + 0.2, 0.1]);
  kit.pane(picture, x, y, z + 0.054, w, h);
  kit.slab('solid', TRIM, [x, y + h / 2, z + 0.07], [w, 0.07, 0.04]);
  kit.slab('solid', BUFF, [x, y + h + 0.22, z + 0.02], [w + 0.5, 0.26, 0.1]);
  if (!kit.fine) return;
  kit.slab('solid', TRIM, [x, y + h * 0.75, z + 0.06], [0.035, h / 2, 0.03]);
  kit.slab('solid', TRIM, [x, y - 0.12, z + 0.08], [w + 0.4, 0.1, 0.26]);
}

/** Wooden lace down the slope of a gable, which is what the neighbourhood is protected for. */
function bargeboards(kit: StreetKit, x: number, half: number, paint: number) {
  const run = Math.hypot(half, PEAK - EAVES);
  const lean = Math.atan2(PEAK - EAVES, half);
  for (const side of [-1, 1]) {
    const middle = [x + (side * half) / 2, (EAVES + PEAK) / 2, BAY + 0.22] as const;
    kit.slab('solid', TRIM, middle, [run + 0.5, 0.26, 0.09], [0, 0, -side * lean]);
    kit.slab('solid', SLATE, [middle[0], middle[1] + 0.2, BAY - 1.6], [run + 0.6, 0.12, 4], [0, 0, -side * lean]);
    const loops = kit.fine ? 9 : 5;
    for (let i = 0; i < loops; i++) {
      const t = (i + 0.7) / loops;
      kit.shape(
        RING,
        'solid',
        paint,
        [x + side * half * t * 0.94, PEAK - (PEAK - EAVES) * t - 0.36, BAY + 0.22],
        [0.17, 0.17, 0.5]
      );
    }
  }
  kit.slab('solid', TRIM, [x, PEAK - 1, BAY + 0.24], [half * 0.52, 0.12, 0.08]);
  kit.post('solid', TRIM, [x, PEAK - 1.5, BAY + 0.24], 0.07, 2.2);
  kit.shape(CONE, 'solid', TRIM, [x, PEAK + 0.7, BAY + 0.24], [0.1, 0.5, 0.1]);
}

const GAP = 0.58;

function porch(kit: StreetKit, { porch: [from, to], paint }: Home) {
  const [middle, wide, deep] = [(from + to) / 2, to - from, PORCH - WALL];
  const z = (PORCH + WALL) / 2;
  kit.box('solid', 0x8d7a66, [middle, 0, z], [wide, FLOOR, deep]);
  kit.slab('solid', tinted(paint, 1.2), [middle, 3.5, z + 0.1], [wide + 0.3, 0.12, deep + 0.5], [0.24, 0, 0]);
  kit.slab('solid', TRIM, [middle, 3.12, PORCH - 0.08], [wide, 0.24, 0.12]);
  for (const x of [from + 0.12, to - 0.12]) {
    kit.post('solid', TRIM, [x, FLOOR, PORCH - 0.08], 0.08, 3.03);
    kit.shape(DRUM, 'solid', paint, [x, 1.2, PORCH - 0.08], [0.11, 0.16, 0.11]);
    const turn = x < middle ? 1 : -1;
    for (const [out, down, size] of [
      [0.22, 0.2, 0.2],
      [0.52, 0.12, 0.12],
    ])
      kit.shape(RING, 'solid', TRIM, [x + turn * out, 3 - down, PORCH - 0.08], [size, size, 0.5]);
  }
  const spindles = kit.fine ? 13 : 7;
  for (let i = 1; i < spindles; i++) {
    const x = from + (wide * i) / spindles;
    if (Math.abs(x - middle) > GAP + 0.03) kit.slab('solid', TRIM, [x, 0.58, PORCH - 0.08], [0.05, 0.74, 0.05]);
    if (kit.fine) kit.slab('solid', TRIM, [x, 2.94, PORCH - 0.08], [0.05, 0.2, 0.05]);
  }
  for (const side of [-1, 1]) {
    const run = wide / 2 - GAP;
    const x = middle + side * (GAP + run / 2);
    kit.slab('solid', TRIM, [x, 0.98, PORCH - 0.08], [run, 0.08, 0.1]);
    kit.slab('solid', TRIM, [x, 0.24, PORCH - 0.08], [run, 0.06, 0.07]);
    kit.box('solid', TRIM, [middle + side * GAP, FLOOR, PORCH - 0.08], [0.11, 0.98, 0.11]);
    if (kit.fine) kit.ball('solid', TRIM, [middle + side * GAP, FLOOR + 1.03, PORCH - 0.08], [0.07, 0.07, 0.07]);
  }

  const door = WALL + 0.06;
  kit.slab('solid', TRIM, [middle, 1.62, door], [1.36, 2.92, 0.1]);
  kit.slab('solid', paint, [middle, 1.3, door + 0.05], [1, 2.24, 0.08]);
  kit.slab('solid', GLASS, [middle, 2.72, door + 0.05], [1, 0.4, 0.08]);
  kit.slab('solid', GLASS, [middle, 1.86, door + 0.09], [0.6, 0.76, 0.04]);
  kit.ball('solid', 0xd9b04a, [middle + 0.38, 1.3, door + 0.13], [0.05, 0.05, 0.05]);
  if (!kit.fine) return;
  for (const side of [-1, 1])
    kit.slab('solid', tinted(paint, 0.8), [middle + side * 0.22, 0.72, door + 0.094], [0.34, 0.76, 0.02]);
  kit.slab('solid', 0xd9b04a, [middle, 1.33, door + 0.1], [0.3, 0.07, 0.02]);
  kit.slab('solid', 0x6d5238, [middle, FLOOR + 0.012, WALL + 0.6], [0.9, 0.024, 0.5]);
}

function home(kit: StreetKit, spec: Home, views: readonly UvRect[], number: number) {
  const { x, inward, brick, paint } = spec;
  const view = (i: number) => views[(i + number * 3) % views.length];
  const wide = 6.3;
  const half = 1.6;
  const middle = x + inward * (wide / 2 - half - 0.15);
  kit.box('wall', brick, [middle, 0, WALL - 3.5], [wide, EAVES, 7]);
  kit.box('wall', brick, [x, 0, (WALL + BAY) / 2], [half * 2, EAVES, BAY - WALL]);
  kit.shape(TRIANGLE, 'wall', brick, [x, EAVES, BAY], [half * 2, PEAK - EAVES, 1]);
  kit.slab('solid', SLATE, [middle, EAVES + 1.2, WALL - 1.5], [wide, 0.14, 4.2], [0.66, 0, 0]);
  for (const y of [3.75, EAVES - 0.3]) {
    kit.box('solid', BUFF, [x, y, (WALL + BAY) / 2 + 0.05], [half * 2 + 0.1, 0.24, BAY - WALL]);
    kit.box('solid', BUFF, [middle, y, WALL - 0.4], [wide, 0.24, 0.9]);
  }
  for (const [floor, y] of [1, 4.7].entries())
    for (const [i, side] of [-1, 1].entries())
      sash(kit, view(floor * 2 + (number ? i : 1 - i)), x + side * 0.72, y, BAY, 0.86, floor ? 1.9 : 2.1);
  sash(kit, view(1), x + inward * 3.1, 4.75, WALL, 0.95, 1.8);
  kit.shape(DISC, 'solid', TRIM, [x, EAVES + 1.25, BAY + 0.04], [0.58, 0.58, 1]);
  kit.shape(DISC, 'solid', GLASS, [x, EAVES + 1.25, BAY + 0.07], [0.44, 0.44, 1]);
  bargeboards(kit, x, half + 0.12, paint);
  porch(kit, spec);
  const stack = x + inward * 3.6;
  kit.box('wall', brick, [stack, EAVES, WALL - 1.9], [0.9, 4.4, 0.7]);
  kit.box('solid', BUFF, [stack, EAVES + 4.3, WALL - 1.9], [1.1, 0.22, 0.9]);
  for (const side of [-0.22, 0.22]) kit.post('solid', 0xb5613c, [stack + side, EAVES + 4.5, WALL - 1.9], 0.12, 0.5);
}

/** Four bay-and-gable houses where London had its flat painted terrace. */
export function gables(kit: StreetKit, views: readonly UvRect[]) {
  for (const [number, spec] of HOMES.entries()) home(kit, spec, views, number);
}

export const inTheTerrace = (x: number, y: number, z: number) => Math.abs(x) < 12.3 && z < -17.4 && y > 0.1;

/** The boxes of the plain tier are judged by their middles, and its houses are wider. */
export const inThePlainTerrace = (x: number, y: number, z: number) => Math.abs(x) < 11.1 && z < -17.4 && y > 0.1;
