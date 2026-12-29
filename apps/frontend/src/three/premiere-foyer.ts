import * as THREE from 'three';
import { hang } from './clothes-rail';
import { clerk, darker, peg, WHOLE } from './court-kit';
import { type Corner, DISC, FINE_RING, sewn } from './front-shapes';
import { BOTTLE, JAR } from './goods-shapes';
import { showcase } from './shop-window';
import { bevelled, turned } from './street-furniture';
import { DOME, lit, type Point, type StreetKit, tinted } from './street-kit';

const GOLD = 0xb98a42;
const PALE = 0xd9b876;
const MARBLE = 0xcbbfa8;
const WINE = 0x8c1a2c;
const WALNUT = 0x4e2418;
const CREAM = 0xf2e4c4;
const LAMPS = lit(0xffd49a, 2.3);
const CANDLES = lit(0xffe0b0, 3.6);

export const FOYER = { wide: 7.9, high: 3.9, deep: 6, sill: 0.06 } as const;
export const FOYER_BILLS = { out: 1.25, foot: 1.28 } as const;

const STAIRS = { front: -3.36, steps: 9, rise: 0.17, going: 0.27, half: 1.45, runner: 0.92 } as const;

const COLUMN = [
  [0.3, 0],
  [0.3, 0.05],
  [0.25, 0.07],
  [0.27, 0.12],
  [0.24, 0.17],
  [0.18, 0.2],
  [0.17, 0.26],
  [0.155, 3.3],
  [0.17, 3.34],
  [0.17, 3.38],
  [0.15, 3.41],
  [0.2, 3.52],
  [0.27, 3.66],
  [0.27, 3.72],
] as const;
const NEWEL = [
  [0.085, 0],
  [0.085, 0.12],
  [0.05, 0.16],
  [0.062, 0.5],
  [0.045, 0.86],
  [0.07, 0.9],
  [0.07, 0.95],
  [0.035, 0.98],
  [0.075, 1.05],
  [0.08, 1.1],
  [0.05, 1.17],
  [0.001, 1.19],
] as const;
const KETTLE = [
  [0.3, 0],
  [0.8, 0.12],
  [1, 0.45],
  [0.96, 0.85],
  [1.04, 0.88],
  [1.04, 0.95],
  [0.001, 1],
] as const;
const BELL = [
  [0.05, 0],
  [0.05, 0.012],
  [0.045, 0.02],
  [0.038, 0.045],
  [0.012, 0.055],
  [0.01, 0.07],
  [0.001, 0.072],
] as const;
const FELT = [
  [0.17, 0],
  [0.17, 0.008],
  [0.105, 0.016],
  [0.1, 0.1],
  [0.085, 0.13],
  [0.001, 0.12],
] as const;

const STRIPES = 12;
const [RED, WHITE] = [new THREE.Color(0.72, 0.08, 0.1), new THREE.Color(0.95, 0.9, 0.8)];
const TUB = sewn(
  Array.from({ length: STRIPES }, (_, i) => {
    const corner = (step: number, y: number): Corner => {
      const angle = (step / STRIPES) * Math.PI * 2;
      const [x, z] = [Math.sin(angle), Math.cos(angle)];
      const wide = 0.72 + 0.28 * y;
      return { at: [x * wide, y, z * wide], facing: [x, 0, z], uv: [0, 0], tone: i % 2 ? RED : WHITE };
    };
    return [corner(i, 0), corner(i + 1, 0), corner(i + 1, 1), corner(i, 1)] as const;
  })
);

function panelling(kit: StreetKit, wide: number) {
  const { sill, high } = FOYER;
  kit.relief('solid', WALNUT, [0, sill, 0.025], [wide, 0.18, 0.05]);
  kit.relief('solid', GOLD, [0, 1.02, 0.03], [wide, 0.05, 0.06]);
  const panels = Math.round(wide / 0.78);
  const each = wide / panels;
  for (let i = 0; i < panels; i++) {
    const at: Point = [(i + 0.5) * each - wide / 2, 0.63, 0.008];
    kit.shape(bevelled(each - 0.12, 0.62, 0.03, 0.012), 'solid', darker(WINE, 0.72), at, WHOLE);
    kit.shape(bevelled(each - 0.26, 0.48, 0.05, 0.016), 'solid', darker(WINE, 0.92), at, WHOLE);
  }
  kit.relief('solid', GOLD, [0, sill + high - 0.3, 0.03], [wide, 0.045, 0.06]);
  kit.relief('solid', CREAM, [0, sill + high - 0.22, 0.05], [wide, 0.1, 0.1]);
  kit.relief('solid', GOLD, [0, sill + high - 0.12, 0.09], [wide, 0.12, 0.18]);
}

function picture(kit: StreetKit, x: number, y: number, [w, h]: readonly [number, number]) {
  for (const side of [-1, 1]) {
    kit.relief('solid', GOLD, [x + side * (w / 2 + 0.03), y - 0.06, 0.03], [0.06, h + 0.12, 0.06]);
    kit.relief('solid', GOLD, [x, side < 0 ? y - 0.06 : y + h, 0.03], [w, 0.06, 0.06]);
  }
  kit.box('solid', GOLD, [x, y + h + 0.16, 0.09], [0.36, 0.05, 0.07]);
  kit.box('solid', GOLD, [x, y + h + 0.17, 0.03], [0.03, 0.03, 0.06]);
  kit.sheet('glow', LAMPS, [x - 0.16, y + h + 0.155, 0.06], [0.32, 0, 0], [0, 0, 0.055]);
}

function walls(kit: StreetKit) {
  const { wide, deep, sill, high } = FOYER;
  for (const side of [-1, 1])
    kit.at((side * wide) / 2, 0, -deep / 2, (-side * Math.PI) / 2, () => {
      panelling(kit, deep);
      picture(kit, side * (deep / 2 - FOYER_BILLS.out), FOYER_BILLS.foot, [0.86, 1.29]);
    });
  kit.at(0, 0, -deep, 0, () => panelling(kit, wide));
  kit.within(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, sill + high - 0.012, -2.1), () => {
    kit.shape(DISC, 'solid', darker(CREAM, 0.7), [0, 0, 0], [0.62, 0.62, 1]);
    kit.shape(FINE_RING, 'solid', GOLD, [0, 0, 0], [0.62, 0.62, 0.4]);
  });
}

function staircase(kit: StreetKit) {
  const { front, steps, rise, going, half, runner } = STAIRS;
  const { sill } = FOYER;
  const [foot, top] = [sill, sill + steps * rise];
  for (let i = 0; i < steps; i++) {
    const [z, tread] = [front - i * going, foot + (i + 1) * rise];
    kit.box('solid', MARBLE, [0, foot, z - going / 2], [half * 2, tread - foot, going]);
    kit.box('solid', tinted(MARBLE, 1.12), [0, tread - 0.035, z + 0.012], [half * 2 + 0.04, 0.035, 0.03]);
    kit.box('solid', WINE, [0, tread - rise, z + 0.006], [runner * 2, rise + 0.012, 0.05]);
    kit.box('solid', darker(WINE, 1.15), [0, tread, z - going / 2], [runner * 2, 0.012, going]);
    for (const side of [-1, 1])
      kit.box('solid', GOLD, [side * (runner - 0.05), tread, z - going / 2 + 0.01], [0.035, 0.0135, going]);
    if (i > 0) kit.box('solid', PALE, [0, tread - rise + 0.012, z + 0.036], [runner * 2 + 0.08, 0.018, 0.018]);
    for (const side of [-1, 1])
      peg(kit, 'solid', GOLD, [side * 1.36, tread, z - going / 2], [side * 1.36, tread + 0.86, z - going / 2], 0.014);
  }
  const back = front - steps * going;
  kit.box('solid', MARBLE, [0, foot, back - 0.1], [half * 2, top - foot, 0.2]);
  for (const side of [-1, 1]) {
    const x = side * 1.36;
    const slope = [foot + rise + 0.88 - (rise / going) * (going / 2), top + 0.88] as const;
    peg(kit, 'solid', 0x6b3a20, [x, slope[0], front - 0.02], [x, slope[1], back + going / 2], 0.036);
    peg(kit, 'solid', 0x6b3a20, [x, slope[1], back + going / 2], [x, slope[1], back - 0.18], 0.036);
    kit.shape(turned('foyer newel', NEWEL, 16), 'solid', GOLD, [x, foot, front + 0.12], [1.15, 1, 1.15]);
  }
}

function auditoriumDoors(kit: StreetKit) {
  const { deep, sill } = FOYER;
  const foot = sill + STAIRS.steps * STAIRS.rise;
  const [leaf, high] = [0.72, 1.98];
  kit.at(0, foot, -deep, 0, () => {
    kit.relief('solid', GOLD, [0, high, 0.05], [leaf * 2 + 0.36, 0.14, 0.1]);
    kit.relief('solid', CREAM, [0, high + 0.14, 0.07], [leaf * 2 + 0.52, 0.05, 0.14]);
    for (const side of [-1, 1]) {
      kit.relief('solid', GOLD, [side * (leaf + 0.09), 0, 0.05], [0.16, high, 0.1]);
      const x = (side * leaf) / 2;
      kit.box('solid', 0x5e1420, [x, 0.01, 0.03], [leaf - 0.012, high - 0.02, 0.05]);
      for (let row = 0; row < 7; row++)
        for (let i = 0; i < 3; i++) {
          const [px, py] = [x + (i - 1) * 0.21, 0.36 + row * 0.23];
          if (Math.hypot(px - x, py - 1.42) < 0.24) continue;
          kit.shape(bevelled(0.19, 0.205, 0.04, 0.018), 'solid', 0x7a1a2a, [px, py, 0.06], WHOLE);
        }
      kit.shape(DISC, 'solid', 0xe8b765, [x, 1.42, 0.062], [0.13, 0.13, 1]);
      kit.shape(FINE_RING, 'solid', GOLD, [x, 1.42, 0.066], [0.145, 0.145, 0.2]);
      kit.box('solid', PALE, [x, 0.03, 0.06], [leaf - 0.06, 0.2, 0.014]);
      kit.box('solid', PALE, [side * 0.07, 0.88, 0.06], [0.07, 0.3, 0.014]);
    }
  });
  for (const side of [-1, 1]) {
    const x = side * 1.3;
    kit.relief('solid', GOLD, [x, 2.55, -deep + 0.05], [0.09, 0.62, 0.1]);
    for (const dx of [-0.03, 0.03])
      kit.rod('glow', LAMPS, [x + dx, 2.62, -deep + 0.12], [x + dx, 3.1, -deep + 0.12], 0.018);
  }
}

interface Counter {
  x: number;
  z: number;
  wide: number;
  deep: number;
}
const COUNTER = 1.1;

function counter(kit: StreetKit, { x, z, wide, deep }: Counter) {
  const { sill } = FOYER;
  const front = z + deep / 2;
  kit.box('solid', 0x1c1110, [x, sill, z], [wide - 0.08, 0.1, deep - 0.08]);
  kit.box('solid', WALNUT, [x, sill + 0.1, z], [wide, COUNTER - 0.15 - sill, deep]);
  const panels = Math.round(wide / 0.4);
  const each = (wide - 0.08) / panels;
  for (let i = 0; i < panels; i++) {
    const at: Point = [x - wide / 2 + 0.04 + (i + 0.5) * each, 0.62, front];
    kit.shape(bevelled(each - 0.05, 0.74, 0.03, 0.01), 'solid', 0x6b3523, at, WHOLE);
    kit.shape(bevelled(each - 0.13, 0.64, 0.05, 0.016), 'solid', 0x7c4029, at, WHOLE);
  }
  for (const side of [-1, 1])
    kit.at(x + (side * wide) / 2, 0, z, (side * Math.PI) / 2, () =>
      kit.shape(bevelled(deep - 0.1, 0.74, 0.03, 0.01), 'solid', 0x6b3523, [0, 0.62, 0], WHOLE)
    );
  kit.box('solid', GOLD, [x, COUNTER - 0.09, z], [wide + 0.03, 0.03, deep + 0.03]);
  kit.shape(bevelled(1, 0.05, 1, 0.014), 'solid', MARBLE, [x, COUNTER - 0.025, z], [wide + 0.1, 1, deep + 0.1]);
}

function popcornCart(kit: StreetKit, x: number, z: number) {
  const [y, w, d] = [COUNTER, 0.66, 0.5];
  const [floor, roof] = [y + 0.22, y + 0.86];
  kit.shape(bevelled(w + 0.04, 0.22, d + 0.04, 0.018), 'solid', WINE, [x, y + 0.11, z], WHOLE);
  kit.box('solid', GOLD, [x, floor - 0.02, z], [w + 0.06, 0.025, d + 0.06]);
  kit.shape(bevelled(0.3, 0.11, 0.02, 0.006), 'solid', darker(WINE, 0.8), [x, y + 0.1, z + d / 2 + 0.022], WHOLE);
  kit.ball('solid', PALE, [x, y + 0.1, z + d / 2 + 0.045], [0.018, 0.018, 0.018]);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      kit.box('solid', GOLD, [x + (sx * w) / 2, floor, z + (sz * d) / 2], [0.028, roof - floor, 0.028]);
  kit.sheet('pane', 0xffffff, [x - w / 2, floor, z + d / 2], [w, 0, 0], [0, roof - floor, 0]);
  kit.sheet('pane', 0xffffff, [x - w / 2, floor, z - d / 2], [0, 0, d], [0, roof - floor, 0]);
  for (const [dx, dz, size] of [
    [-0.1, 0.02, 0.2],
    [0.13, -0.03, 0.17],
    [0.02, 0.12, 0.12],
  ])
    kit.clump('solid', 0xe9cf8a, [x + dx, floor + 0.02, z + dz], [size, size * 0.72, size * 0.85], dx * 9);
  for (let i = 0; i < 44; i++) {
    const [angle, out] = [i * 2.4, Math.sqrt((i + 0.5) / 44)];
    const at: Point = [
      x + Math.cos(angle) * out * 0.28,
      floor + 0.02 + 0.15 * (1 - out * out) + kit.extra() * 0.02,
      z + Math.sin(angle) * out * 0.2,
    ];
    kit.bud('solid', i % 3 ? 0xfbeec4 : 0xf0cf7a, at, 0.02 + kit.extra() * 0.008, i);
  }
  peg(kit, 'solid', GOLD, [x, roof, z], [x, roof - 0.14, z], 0.012);
  peg(kit, 'solid', GOLD, [x - w / 2, roof - 0.12, z], [x + w / 2, roof - 0.12, z], 0.01);
  kit.shape(turned('corn kettle', KETTLE, 14), 'solid', 0xb4b7ba, [x, roof - 0.3, z], [0.13, 0.18, 0.13], [0, 0, 0.3]);
  kit.ball('glow', CANDLES, [x - 0.2, roof - 0.03, z], [0.05, 0.03, 0.05]);
  kit.shape(bevelled(w + 0.1, 0.09, d + 0.1, 0.02), 'solid', WINE, [x, roof + 0.045, z], WHOLE);
  kit.shape(DOME, 'solid', darker(WINE, 1.15), [x, roof + 0.09, z], [w * 0.4, 0.12, d * 0.4]);
  kit.ball('solid', GOLD, [x, roof + 0.235, z], [0.028, 0.034, 0.028]);
  for (let i = 0; i < 9; i++)
    kit.shape(
      DISC,
      'solid',
      i % 2 ? WINE : CREAM,
      [x - (w + 0.08) / 2 + ((i + 0.5) * (w + 0.08)) / 9, roof + 0.005, z + d / 2 + 0.056],
      [(w + 0.08) / 18, 0.05, 1]
    );
}

function tubs(kit: StreetKit, x: number, z: number, count: number) {
  for (let i = 0; i < count; i++) kit.shape(TUB, 'solid', 0xffffff, [x, COUNTER + i * 0.03, z], [0.058, 0.15, 0.058]);
}

function fullTub(kit: StreetKit, x: number, z: number) {
  tubs(kit, x, z, 1);
  kit.clump('solid', 0xf2dc9c, [x, COUNTER + 0.145, z], [0.054, 0.04, 0.054], x);
  for (let i = 0; i < 6; i++) {
    const angle = i * 1.05;
    kit.bud('solid', 0xfbeec4, [x + Math.cos(angle) * 0.03, COUNTER + 0.18, z + Math.sin(angle) * 0.03], 0.016, i);
  }
}

const DRINKS = [0x2f6b45, 0x8c4a1f, 0xc79a3a, 0x9a2a3a, 0x3f6a8a];

function backBar(kit: StreetKit, x: number, z: number, wide: number) {
  const { sill } = FOYER;
  kit.box('solid', WALNUT, [x, sill, z], [wide, 0.86, 0.4]);
  for (const side of [-0.5, 0.5]) {
    const at: Point = [x + (side * wide) / 2, 0.5, z + 0.2];
    kit.shape(bevelled(wide / 2 - 0.08, 0.7, 0.03, 0.01), 'solid', 0x6b3523, at, WHOLE);
    kit.ball('solid', PALE, [x + side * 0.12, 0.56, z + 0.225], [0.014, 0.014, 0.014]);
  }
  kit.box('solid', MARBLE, [x, sill + 0.86, z], [wide + 0.05, 0.035, 0.45]);
  kit.sheet('solid', 0x2b2438, [x - wide / 2, 0.955, z - 0.18], [wide, 0, 0], [0, 1.4, 0], 0x6a5868);
  for (const side of [-1, 1])
    kit.box('solid', WALNUT, [x + side * (wide / 2 - 0.03), 0.955, z - 0.08], [0.06, 1.4, 0.24]);
  kit.box('solid', GOLD, [x, 2.355, z - 0.08], [wide + 0.06, 0.07, 0.28]);
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = shelf ? 1.0 + shelf * 0.46 : 0.955;
    if (shelf) kit.box('solid', WALNUT, [x, y - 0.03, z - 0.08], [wide - 0.1, 0.03, 0.22]);
    for (let i = 0; i < 11; i++) {
      const at: Point = [x - wide / 2 + 0.12 + (i * (wide - 0.24)) / 10, y, z - 0.08];
      const tone = DRINKS[(i * 3 + shelf * 2) % DRINKS.length];
      if (shelf === 1) {
        kit.shape(JAR, 'solid', 0xd8d4c4, at, [0.055, 0.19, 0.055]);
        kit.shape(JAR, 'solid', tone, at, [0.057, 0.13, 0.057]);
        kit.post('solid', GOLD, [at[0], y + 0.17, at[2]], 0.048, 0.025);
      } else kit.shape(BOTTLE, 'solid', tone, at, [0.034, 0.27 + (i % 3) * 0.03, 0.034]);
    }
  }
}

function till(kit: StreetKit, x: number, z: number) {
  kit.shape(bevelled(0.3, 0.12, 0.32, 0.014), 'solid', 0x2c2a30, [x, COUNTER + 0.06, z], WHOLE);
  kit.slab('solid', 0x3a3840, [x, COUNTER + 0.16, z - 0.02], [0.28, 0.02, 0.24], [0.5, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const [across, up] = [(i % 4) - 1.5, Math.floor(i / 4) - 1];
    kit.slab(
      'solid',
      i === 11 ? 0xb03a2a : CREAM,
      [x + across * 0.055, COUNTER + 0.172 - up * 0.027, z - 0.015 + up * 0.05],
      [0.04, 0.012, 0.036],
      [0.5, 0, 0]
    );
  }
  kit.box('solid', 0x2c2a30, [x, COUNTER + 0.2, z - 0.13], [0.2, 0.09, 0.04]);
}

function kiosk(kit: StreetKit) {
  const [x, z] = [3.04, -2.72];
  counter(kit, { x, z, wide: 1.62, deep: 0.68 });
  popcornCart(kit, x - 0.38, z);
  for (const [i, at] of [0.16, 0.31].entries()) tubs(kit, x + at, z - 0.12, 5 - i * 2);
  fullTub(kit, x + 0.14, z + 0.2);
  fullTub(kit, x + 0.3, z + 0.14);
  till(kit, x + 0.58, z - 0.04);
  backBar(kit, x, -4.42, 1.62);
  clerk(
    kit,
    {
      skin: 0xb9805c,
      hair: 0x231813,
      hairstyle: 'bun',
      cut: 'jacket',
      coat: 0x7a1c2c,
      legs: 0x1f1b22,
      shoes: 0x17151a,
      shirt: 0xf1eadb,
    },
    {
      hips: 0.92,
      lean: 0.1,
      glance: 0.2,
      feet: [
        [0.1, 0.08, 0.02],
        [-0.1, 0.08, -0.02],
      ],
      hands: [
        [0.24, 1.1, 0.34],
        [-0.2, 1.1, 0.36],
      ],
    },
    [x + 0.3, FOYER.sill, -3.5]
  );
}

const COATS = [0x3a4a5e, 0x6b3a26, 0x2f3a33, 0x7a6a50, 0x51263a, 0x25252c, 0x8c7a5c];

function cloakroom(kit: StreetKit) {
  const [x, z] = [-3.04, -2.72];
  const y = COUNTER;
  counter(kit, { x, z, wide: 1.62, deep: 0.68 });
  kit.shape(turned('desk lamp', BELL, 14), 'solid', GOLD, [x - 0.55, y, z - 0.05], [1.7, 1.2, 1.7]);
  peg(kit, 'solid', GOLD, [x - 0.55, y + 0.06, z - 0.05], [x - 0.55, y + 0.36, z - 0.05], 0.01);
  kit.shape(DOME, 'solid', 0x1f6a48, [x - 0.55, y + 0.3, z - 0.02], [0.17, 0.1, 0.1]);
  kit.ball('glow', CANDLES, [x - 0.55, y + 0.31, z - 0.02], [0.08, 0.03, 0.05]);
  for (const side of [-1, 1]) {
    kit.slab('solid', 0xefe6cf, [x + side * 0.115, y + 0.028, z + 0.06], [0.23, 0.03, 0.3], [0, 0, side * 0.09]);
    kit.slab('solid', 0x5e1420, [x + side * 0.12, y + 0.008, z + 0.06], [0.25, 0.012, 0.32]);
    for (let i = 0; i < 6; i++)
      kit.slab(
        'solid',
        0x8a8272,
        [x + side * 0.115, y + 0.0445, z - 0.05 + i * 0.04],
        [0.16, 0.002, 0.006],
        [0, 0, side * 0.09]
      );
  }
  kit.shape(turned('desk bell', BELL, 14), 'solid', PALE, [x + 0.42, y, z + 0.14], [1.2, 1.2, 1.2]);
  for (let i = 0; i < 9; i++)
    kit.shape(
      DISC,
      'solid',
      GOLD,
      [x + 0.36 + (i % 3) * 0.07, y + 0.004 + i * 0.0005, z - 0.16 + Math.floor(i / 3) * 0.07],
      [0.026, 0.026, 1],
      [-Math.PI / 2, 0, 0]
    );
  const [rail, back] = [1.86, -4.3];
  for (const side of [-1, 1]) {
    const px = x + side * 0.78;
    peg(kit, 'solid', GOLD, [px, FOYER.sill, back], [px, 2.1, back], 0.02);
    kit.box('solid', GOLD, [px, FOYER.sill, back], [0.08, 0.02, 0.5]);
  }
  peg(kit, 'solid', GOLD, [x - 0.8, rail, back], [x + 0.8, rail, back], 0.016);
  kit.box('solid', WALNUT, [x, 2.1, back], [1.66, 0.035, 0.4]);
  for (let i = 0; i < 9; i++) {
    const dye = tinted(COATS[(i * 3) % COATS.length], 0.85 + kit.extra() * 0.3);
    const at: Point = [x - 0.68 + i * 0.17, rail, back];
    hang(
      kit,
      { kind: i % 4 === 2 ? 'jacket' : 'coat', dye, cloth: 'solid', wire: 'solid' },
      at,
      1.1 + kit.extra() * 0.2
    );
  }
  for (const [i, felt] of [0x2a2622, 0x6a5a44, 0x3a4438].entries()) {
    const at: Point = [x - 0.48 + i * 0.48, 2.135, back];
    kit.shape(turned('felt hat', FELT, 18), 'solid', felt, at, [1, 1, 1.12]);
    kit.post('solid', 0x17141a, [at[0], at[1] + 0.02, at[2]], 0.104, 0.03);
  }
}

function chandelier(kit: StreetKit) {
  const [z, hub] = [-2.1, 3.34];
  peg(kit, 'solid', GOLD, [0, 2.72, z], [0, 3.95, z], 0.018);
  kit.shape(turned('chandelier stem', NEWEL, 14), 'solid', GOLD, [0, 2.86, z], [0.8, 0.5, 0.8]);
  for (let tier = 0; tier < 3; tier++) {
    const [r, y] = [0.62 - tier * 0.2, hub - tier * 0.19];
    kit.shape(FINE_RING, 'solid', GOLD, [0, y, z], [r, r, 0.28], [Math.PI / 2, 0, 0]);
    const lamps = 12 - tier * 3;
    for (let i = 0; i < lamps; i++) {
      const angle = ((i + tier * 0.5) / lamps) * Math.PI * 2;
      const [x, out] = [Math.sin(angle) * r, z + Math.cos(angle) * r];
      kit.rod('solid', CREAM, [x, y + 0.01, out], [x, y + 0.06, out], 0.016);
      kit.ball('glow', CANDLES, [x, y + 0.1, out], [0.026, 0.045, 0.026]);
      kit.shape(DOME, 'solid', 0xfff6e0, [x, y - 0.03, out], [0.018, 0.075, 0.018], [Math.PI, 0, 0]);
      if (i % 3 === 0) kit.rod('solid', GOLD, [x, y, out], [0, y + 0.3, z], 0.007);
    }
  }
}

export function foyer(kit: StreetKit) {
  const { wide, high, deep, sill } = FOYER;
  showcase(kit, { width: wide, height: high, depth: deep, sill, back: 0x8d3a30, floor: 0x5d1420 });
  for (let i = 0; i < 9; i++)
    for (let j = i % 2; j < 7; j += 2)
      kit.sheet('solid', 0xb08a55, [(i - 4.5) * 0.87, 0.07, -j * 0.84], [0.87, 0, 0], [0, 0, -0.84]);
  walls(kit);
  staircase(kit);
  auditoriumDoors(kit);
  for (const side of [-1, 1])
    kit.shape(turned('foyer column', COLUMN, 24), 'solid', MARBLE, [side * 1.98, sill, -3.1], [1, high / 3.72, 1]);
  kiosk(kit);
  cloakroom(kit);
  chandelier(kit);
}
