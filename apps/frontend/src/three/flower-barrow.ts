import { ring } from './arch-work';
import { STREET_CANVAS } from './court-kit';
import { DISC, DRUM } from './front-shapes';
import { type Bunch, flowerBucket } from './market-goods';
import { canopy } from './market-stall';
import type { UvRect } from './mesh-batch';
import { type Point, type Shade, type StreetKit, tinted } from './street-kit';

const WOOD = 0x6d4630;
const IRON = 0x1f1e22;
const GILT = 0xa9803c;

const BUNCHES: readonly Bunch[] = [
  { colours: [0xb02a48, 0xc23a56], roses: true },
  { colours: [0xd9a0ac, 0xe6bcc0, 0xc97f92] },
  { colours: [0xe2dac6, 0xd8cdb0], roses: true },
  { colours: [0x8562a6, 0x9c7cba, 0x6f4f92] },
  { colours: [0xd9a63a, 0xe3bb58] },
  { colours: [0xc96a3a, 0xd88a4a], roses: true },
  { colours: [0xe6e0d2, 0xd2c7dc] },
];

function wheel(kit: StreetKit, x: number, z: number, paint: Shade) {
  const [y, r] = [0.5, 0.5];
  const round = { to: Math.PI * 2, steps: kit.fine ? 28 : 14 };
  ring(kit, 'iron', IRON, [x, y, z + 0.04], [r - 0.03, r], { ...round, rim: 0.08 });
  ring(kit, 'solid', paint, [x, y, z + 0.035], [r - 0.095, r - 0.03], { ...round, soffit: kit.fine ? 0.07 : 0 });
  const spokes = kit.fine ? 6 : 3;
  for (let i = 0; i < spokes; i++) {
    kit.slab('solid', paint, [x, y, z], [0.035, (r - 0.08) * 2, 0.04], [0, 0, (i / spokes) * Math.PI]);
  }
  kit.ball('solid', paint, [x, y, z + 0.02], [0.085, 0.085, 0.09]);
  kit.ball('iron', GILT, [x, y, z + 0.09], [0.045, 0.045, 0.04]);
}

const BED = { wide: 3.5, deep: 1.35, y: 0.86, tall: 0.34 };
const TIER = { up: 0.27, deep: 0.42 };
const TOP = BED.y + BED.tall;
const CREAM = 0xe4d8bd;

function bed(kit: StreetKit, paint: number) {
  const { wide, deep, y, tall } = BED;
  kit.box('solid', paint, [0, y, 0], [wide, tall, deep], WOOD);
  for (const up of [0.06, 0.26]) kit.box('iron', GILT, [0, y + up, deep / 2 + 0.005], [wide - 0.12, 0.035, 0.012]);
  if (!kit.fine) return;
  kit.box('trim', WOOD, [0, TOP - 0.01, deep / 2], [wide + 0.08, 0.05, 0.07]);
  for (let i = 0; i < 7; i++) {
    const x = (i / 6 - 0.5) * (wide - 0.1);
    kit.box('solid', tinted(paint, 0.7), [x, y + 0.02, deep / 2 + 0.012], [0.06, 0.3, 0.03]);
  }
  for (const z of [-0.42, 0.42]) {
    kit.rod('trim', WOOD, [wide / 2 - 0.1, y + 0.08, z], [wide / 2 + 0.62, y + 0.2, z], 0.028);
    kit.ball('trim', WOOD, [wide / 2 + 0.62, y + 0.2, z], [0.036, 0.032, 0.036]);
  }
  for (const x of [-1.05, 1.05]) kit.rod('iron', IRON, [x, 0.5, -0.6], [x, 0.5, 0.72], 0.03);
  for (const side of [-1, 1]) kit.box('solid', tinted(paint, 0.55), [0, 0.76, side * 0.4], [wide - 0.5, 0.1, 0.09]);
  for (const x of [-1.5, 1.5]) kit.rod('trim', WOOD, [x, 0, -0.4], [x, y, -0.4], 0.035);
}

function boarding(kit: StreetKit, paint: number) {
  const { wide, deep } = BED;
  const back = -deep / 2 + 0.03;
  const tall = TIER.up * 2 + 0.3;
  if (!kit.fine) {
    kit.box('solid', tinted(paint, 0.8), [0, TOP, back], [wide, tall, 0.05]);
    return;
  }
  const planks = 6;
  for (let i = 0; i < planks; i++)
    kit.box(
      'solid',
      tinted(paint, 0.82 + ((i * 3) % 4) * 0.09),
      [0, TOP + (i * tall) / planks, back],
      [wide, tall / planks - 0.012, 0.035]
    );
  for (const x of [-1.62, -0.55, 0.55, 1.62]) kit.box('trim', WOOD, [x, TOP, back - 0.035], [0.08, tall + 0.03, 0.04]);
  for (const side of [-1, 1])
    for (let step = 0; step < 3; step++)
      kit.box(
        'solid',
        tinted(paint, 0.9),
        [side * (wide / 2 - 0.02), TOP, 0.42 - step * TIER.deep],
        [0.04, 0.09 + step * TIER.up, TIER.deep]
      );
}

const RIBBONS = [0xb02a48, 0xe3bb58, 0x3f6f8c];

function wrappingShelf(kit: StreetKit) {
  const [y, z] = [1.13, -BED.deep / 2 - 0.12];
  kit.box('trim', WOOD, [0.2, y, z], [1.9, 0.035, 0.3]);
  for (const x of [-0.6, 1]) kit.slab('trim', WOOD, [x, y - 0.1, z + 0.06], [0.04, 0.24, 0.04], [0.8, 0, 0]);
  const across: Point = [0, 0, -Math.PI / 2];
  kit.shape(DRUM, 'solid', 0xb08a5c, [-0.62, y + 0.1, z], [0.065, 0.62, 0.065], across);
  for (const side of [-1, 1])
    kit.shape(
      DISC,
      'solid',
      0xd9bc8a,
      [-0.31 + side * 0.31, y + 0.1, z],
      [0.065, 0.065, 1],
      [0, (side * Math.PI) / 2, 0]
    );
  for (const [i, colour] of RIBBONS.entries()) {
    const x = 0.28 + i * 0.17;
    kit.shape(DRUM, 'solid', colour, [x, y + 0.035, z], [0.06, 0.05, 0.06]);
    kit.shape(DISC, 'solid', 0xe9dfc8, [x, y + 0.085, z], [0.06, 0.06, 1], [-Math.PI / 2, 0, 0]);
  }
  kit.box('iron', 0x7d2a30, [0.92, y + 0.035, z], [0.2, 0.1, 0.14]);
}

function sunshade(kit: StreetKit, paint: Shade) {
  const [front, back] = [0.72, -BED.deep / 2 - 0.03];
  const [low, high] = [2.24, 2.76];
  for (const side of [-1, 1]) {
    const x = side * (BED.wide / 2 - 0.05);
    kit.box('trim', WOOD, [x, TOP - 0.3, front - 0.02], [0.06, low - TOP + 0.3, 0.06]);
    kit.box('trim', WOOD, [x, TOP - 0.3, back + 0.02], [0.06, high - TOP + 0.3, 0.06]);
    if (kit.fine) kit.rod('trim', WOOD, [x, low - 0.03, front + 0.2], [x, high - 0.02, back - 0.1], 0.022);
  }
  if (kit.fine) {
    canopy(kit, [paint, CREAM], BED.wide + 0.2, [low, front + 0.34], [high + 0.06, back - 0.14], STREET_CANVAS);
    return;
  }
  const stripes = 9;
  const each = (BED.wide + 0.2) / stripes;
  for (let i = 0; i < stripes; i++) {
    const [x, colour] = [(i - stripes / 2) * each, i % 2 ? CREAM : paint];
    STREET_CANVAS.sheet(kit, colour, [x, low, front + 0.34], [each, 0, 0], [0, high - low, back - front - 0.4]);
    kit.sheet('solid', colour, [x, low - 0.2, front + 0.35], [each, 0, 0], [0, 0.2, 0]);
  }
}

export function flowerBarrow(kit: StreetKit, paint: number, first: number, prices: UvRect) {
  const { wide, deep } = BED;
  bed(kit, paint);
  for (const x of [-1.05, 1.05]) for (const z of [-0.6, 0.72]) wheel(kit, x, z, tinted(paint, 1.25));
  boarding(kit, paint);
  if (kit.fine) wrappingShelf(kit);
  sunshade(kit, tinted(paint, 1.3));
  kit.box('trim', WOOD, [first ? -1.3 : 1.3, 0.9, deep / 2 + 0.05], [0.56, 0.47, 0.03]);
  kit.pane(prices, first ? -1.3 : 1.3, 0.92, deep / 2 + 0.068, 0.52, 0.43);
  [0, 1, 2].forEach((step) => {
    const [y, z] = [TOP + step * TIER.up, 0.42 - step * TIER.deep];
    if (step) kit.box('trim', WOOD, [0, TOP, z], [wide - 0.1, step * TIER.up, TIER.deep - 0.01]);
    const count = kit.fine ? 8 : 6;
    for (let i = 0; i < count; i++) {
      const bunch = BUNCHES[(i * 2 + step * 3 + first) % BUNCHES.length];
      const x = ((i + 0.5) / count - 0.5) * (wide - 0.2) + (kit.fine ? (kit.extra() - 0.5) * 0.05 : 0);
      flowerBucket(kit, [x, y, z], bunch, kit.fine ? 0.92 + kit.extra() * 0.14 : 1.15);
    }
  });
}
