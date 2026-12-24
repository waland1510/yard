import { cord } from './cord';
import { CONE, DISC, DRUM, TRIANGLE, tiled } from './front-shapes';
import type { House } from './house-plan';
import type { UvRect } from './mesh-batch';
import { pickFloat, pickFrom } from './rng';
import { BULB, lit, type Point, type StreetKit, tinted } from './street-kit';
import { bench, crown } from './street-props';
import { houseRow } from './theme-houses';
import type { WizardArt } from './wizard-houses';
import { birdCage, bookPile, broom, cask, cauldron, crate, IRON, streetLantern } from './wizard-props';

type Rng = () => number;

const TINTS = [0xffb659, 0x9ad6ff, 0xc79bff, 0xffd98a, 0x8fe0b4];

function glassLantern(kit: StreetKit, [x, y, z]: Point, tint: number, size = 1) {
  kit.rod('trim', IRON, [x, y, z], [x, y - 0.16 * size, z], 0.008);
  if (!kit.fine) {
    kit.shape(BULB, 'glow', lit(tint, 1.7), [x, y - 0.36 * size, z], [0.1 * size, 0.17 * size, 0.1 * size]);
    return;
  }
  kit.shape(CONE, 'trim', IRON, [x, y - 0.24 * size, z], [0.12 * size, 0.09 * size, 0.12 * size]);
  kit.shape(DRUM, 'glow', lit(tint, 1.7), [x, y - 0.48 * size, z], [0.095 * size, 0.24 * size, 0.095 * size]);
  kit.shape(DRUM, 'trim', IRON, [x, y - 0.51 * size, z], [0.11 * size, 0.035 * size, 0.11 * size]);
}

export function lanternRope(kit: StreetKit, half: number, height: number, z: number, first: number) {
  const sag = (x: number) => height - 1.1 * (1 - (x / half) ** 2);
  const pieces = 14;
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [i, i + 1].map((k) => -half + (k / pieces) * half * 2);
    cord(kit, 0x2a2226, [a, sag(a), z], [b, sag(b), z], 0.018);
    if (i > 0) glassLantern(kit, [a, sag(a), z], TINTS[(i + first) % TINTS.length], i % 2 ? 1 : 1.3);
  }
}

export function skyBridge(kit: StreetKit, art: WizardArt, rng: Rng, half: number, z: number) {
  const [low, high, deep] = [6.4, 8.7, 1.9];
  const [oak, wash, slates] = [0x4a362c, 0xd9b98a, 0x5d5a74];
  const lean = pickFloat(rng, -0.025, 0.025);
  const lift = (x: number) => 0.55 * (1 - (x / half) ** 2) + lean * x;
  const bays = 8;
  const wide = (half * 2) / bays;
  const ends = Array.from({ length: bays + 1 }, (_, i) => -half + i * wide);
  kit.at(0, 0, z, 0, () => {
    for (let i = 0; i < bays; i++) {
      const [x0, x1] = [ends[i], ends[i + 1]];
      const [y0, y1] = [low + lift(x0), low + lift(x1)];
      const across = [x1 - x0, y1 - y0, 0] as const;
      const home = rng() < 0.7;
      for (const yaw of [0, Math.PI]) {
        const front = yaw === 0;
        kit.at(0, 0, 0, yaw, () => {
          const [ax, ay] = front ? [x0, y0] : [-x1, y1];
          const run = [across[0], front ? across[1] : -across[1], 0] as const;
          tiled(kit, wash, art.daub, 2.6, [ax, ay, deep / 2], run, [0, high - low, 0]);
          for (const part of [0, 1])
            kit.sheet(
              'pane',
              0xffffff,
              [ax + run[0] * (0.17 + part * 0.33), ay + run[1] * (0.17 + part * 0.33) + 0.85, deep / 2 + 0.03],
              [run[0] * 0.33, run[1] * 0.33, 0],
              [0, 1.05, 0],
              0xffffff,
              pickFrom(rng, home ? art.lit : art.dark)
            );
          for (const [y, r] of [
            [0.06, 0.13],
            [0.8, 0.06],
            [1.95, 0.06],
            [2.24, 0.1],
          ])
            kit.rod('trim', oak, [ax, ay + y, deep / 2 + 0.03], [ax + run[0], ay + run[1] + y, deep / 2 + 0.03], r);
          for (const t of [0, 0.5]) {
            const [px, py] = [ax + run[0] * t, ay + run[1] * t];
            kit.box('trim', oak, [px, py, deep / 2 + 0.02], [t ? 0.09 : 0.2, high - low, 0.09]);
          }
          tiled(kit, slates, art.slate, 2.2, [ax, ay + high - low - 0.2, deep / 2 + 0.3], run, [
            0,
            1.35,
            -deep / 2 - 0.3,
          ]);
        });
      }
      kit.sheet('wall', tinted(oak, 0.5), [x0, y0, -deep / 2], [x1 - x0, y1 - y0, 0], [0, 0, deep]);
      kit.sheet('wall', 0x2a2136, [x0, y0, 0], [x1 - x0, y1 - y0, 0], [0, high - low + 1, 0]);
    }
    for (const side of [-1, 1])
      for (const dz of [-0.6, 0.6])
        kit.rod('solid', oak, [side * half, low - 2.1, dz], [side * (half - 2.4), low + lift(half - 2.4), dz], 0.11);
    for (const x of [-half / 3, half / 3]) glassLantern(kit, [x, low + lift(x), deep / 2 + 0.05], 0xffb659, 1.7);
  });
}

function stall(kit: StreetKit, art: WizardArt, rng: Rng, awning: readonly [number, number], goods: 'pots' | 'books') {
  const wood = 0x7a5236;
  for (const [x, z, h] of [
    [-1.3, 0.75, 2.05],
    [1.3, 0.75, 2.05],
    [-1.3, -0.75, 2.65],
    [1.3, -0.75, 2.65],
  ])
    kit.rod('solid', wood, [x, 0, z], [x, h, z], 0.045);
  const stripes = 9;
  for (let i = 0; i < stripes; i++) {
    const w = 3 / stripes;
    const colour = awning[i % 2];
    kit.sheet('solid', colour, [-1.5 + i * w, 1.98, 1.05], [w, 0, 0], [0, 0.72, -1.95]);
    kit.sheet('solid', tinted(colour, 0.5), [-1.5 + i * w, 2.7, -0.9], [w, 0, 0], [0, -0.72, 1.95]);
    kit.sheet('solid', colour, [-1.5 + i * w, 1.76, 1.06], [w, 0, 0], [0, 0.23, 0]);
  }
  tiled(kit, wood, art.boards, 1.4, [-1.35, 0, 0.55], [2.7, 0, 0], [0, 0.85, 0]);
  kit.box('solid', tinted(wood, 1.2), [0, 0.85, 0.1], [2.8, 0.06, 1]);
  if (goods === 'pots') {
    for (const [x, s, metal] of [
      [-0.95, 0.46, 0x2a2730],
      [-0.42, 0.34, 0x8a4c2a],
      [0.05, 0.4, 0x3a3844],
    ] as const)
      cauldron(kit, [x, 0.91, 0.22], s, metal);
    for (let i = 0; i < 6; i++)
      kit.shape(
        BULB,
        'glow',
        lit(TINTS[i % 5], 1.1),
        [0.5 + (i % 3) * 0.24, 1.02, 0.05 + Math.floor(i / 3) * 0.28],
        [0.06, 0.11, 0.06]
      );
  } else
    for (let x = -1.1; x < 1.2; x += 0.4)
      bookPile(kit, rng, [x, 0.91, pickFloat(rng, 0.05, 0.35)], 3 + Math.floor(rng() * 5));
  glassLantern(kit, [0, 2.3, 0.3], 0xffb659, 1.4);
}

function lanternTree(kit: StreetKit, rng: Rng, leaf: UvRect, x: number, z: number) {
  const bark = 0x4a3c3a;
  let from: Point = [x, 0, z];
  for (const [dx, y, dz, r] of [
    [0.25, 1.2, 0.1, 0.42],
    [-0.1, 2.4, 0.15, 0.33],
    [0.3, 3.5, -0.05, 0.27],
  ]) {
    const to: Point = [x + dx, y, z + dz];
    kit.rod('solid', bark, from, to, r);
    from = to;
  }
  for (let i = 0; i < 5; i++)
    kit.rod('solid', bark, [x, 0.5, z], [x + Math.cos(i * 1.3) * 0.95, 0, z + Math.sin(i * 1.3) * 0.95], 0.13);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + rng() * 0.6;
    const reach = pickFloat(rng, 1.5, 2.5);
    const elbow: Point = [
      from[0] + Math.cos(angle) * reach * 0.6,
      from[1] + pickFloat(rng, 0.1, 0.9),
      from[2] + Math.sin(angle) * reach * 0.6,
    ];
    const tip: Point = [
      from[0] + Math.cos(angle) * reach,
      elbow[1] + pickFloat(rng, -0.2, 0.7),
      from[2] + Math.sin(angle) * reach,
    ];
    kit.rod('solid', bark, from, elbow, 0.12);
    kit.rod('solid', bark, elbow, tip, 0.065);
    glassLantern(kit, tip, TINTS[i % TINTS.length], 1.2);
    crown(kit, rng, leaf, [tip[0], tip[1] + 0.35, tip[2]], [0.95, 0.5, 0.95], 7, 1.5, [0x7a4a8c, 0x5a3f7c, 0x8c5a86]);
  }
}

function marketCross(kit: StreetKit, art: WizardArt, z: number) {
  const oak = 0x4a362c;
  kit.at(0, 0, z, 0, () => {
    for (const [r, y] of [
      [3, 0.05],
      [2.6, 0.2],
      [2.2, 0.35],
    ]) {
      kit.shape(DRUM, 'solid', 0x9a9098, [0, y, 0], [r, 0.15, r]);
      kit.shape(DISC, 'solid', 0xaaa0a4, [0, y + 0.15, 0], [r, r, 1], [-Math.PI / 2, 0, 0]);
    }
    const sides = 8;
    const wide = 2 * 2.55 * Math.tan(Math.PI / sides);
    for (let i = 0; i < sides; i++) {
      const angle = ((i + 0.5) / sides) * Math.PI * 2;
      const [x, pz] = [Math.sin(angle) * 1.95, Math.cos(angle) * 1.95];
      kit.rod('solid', oak, [x, 0.5, pz], [x, 3, pz], 0.12);
      kit.rod('trim', oak, [x, 2.35, pz], [x * 0.5, 3, pz * 0.5], 0.07);
      kit.at(0, 0, 0, (i / sides) * Math.PI * 2, () => {
        kit.shape(
          TRIANGLE,
          'cutout',
          0x625e78,
          [0, 2.85, 2.55],
          [wide, Math.hypot(2.55, 3), 1],
          [-Math.atan2(2.55, 3), 0, 0],
          art.slate
        );
        kit.box('trim', oak, [0, 2.72, 2.4], [wide, 0.18, 0.12]);
      });
    }
    kit.shape(CONE, 'wall', 0x2a2136, [0, 2.8, 0], [2.4, 2.85, 2.4]);
    kit.shape(DISC, 'trim', 0x3a2a2a, [0, 2.84, 0], [2.45, 2.45, 1], [Math.PI / 2, 0, 0]);
    kit.rod('trim', IRON, [0, 5.7, 0], [0, 6.9, 0], 0.03);
    kit.shape(BULB, 'trim', 0xb88a3c, [0, 6.1, 0], [0.12, 0.15, 0.12]);
    glassLantern(kit, [0, 2.8, 0], 0xffb659, 2.6);
    cask(kit, [-0.7, 0.5, 0.2], 0.9, 0x7a5236);
    birdCage(kit, [-0.7, 1.31, 0.2], 0.6, 0xefe6d2);
    crate(kit, art.boards, [0.6, 0.5, 0.3], 0.7, Math.PI + 0.3, 0x9a6c42);
    for (let i = 0; i < 3; i++) broom(kit, 1.1 + i * 0.12, 0.9, 0.1, 0x7a4a2c);
  });
}

export function market(kit: StreetKit, rng: Rng, art: WizardArt, house: (rng: Rng) => House) {
  marketCross(kit, art, 13.6);
  for (const side of [-1, 1]) {
    kit.at(side * 5.4, 0, 11.2, Math.PI + side * 0.42, () =>
      stall(kit, art, rng, side < 0 ? [0x5a2a4a, 0xc9a76a] : [0x2e4a5a, 0xd8c9a4], side < 0 ? 'pots' : 'books')
    );
    kit.at(side * 3.4, 0, 9, Math.PI, () => streetLantern(kit, true));
  }
  lanternTree(kit, rng, art.ivy, rng() < 0.5 ? -7.2 : 7.2, 17.4);
  kit.at(rng() < 0.5 ? -3.6 : 3.6, 0, 16.6, Math.PI, () => bench(kit, 0, 0, 0x5a4030));
  lanternRope(kit, 8, 6.4, 9.4, 0);
  houseRow(kit, rng, house);
}

const TOWERS = [
  [-46, 34, 4.2, 0],
  [-31, 24, 3.4, 9],
  [-21, 43, 3.8, 14],
  [-13, 27, 2.6, 4],
  [2, 36, 5.2, 18],
  [12, 52, 3, 22],
  [21, 30, 4.4, 8],
  [33, 40, 3.2, 15],
  [47, 28, 4.6, 3],
] as const;

export function towers(kit: StreetKit, rng: Rng, z: number, scale: number) {
  const slide = pickFloat(rng, -9, 9);
  kit.at(slide, 0, z, Math.PI, () => {
    for (const [x, h, r, back] of TOWERS) {
      const [tall, wide] = [h * scale * pickFloat(rng, 0.88, 1.12), r * scale];
      const stone = tinted(pickFrom(rng, [0x5a4f74, 0x4e4668, 0x665a7c]), pickFloat(rng, 0.8, 1.05));
      const at = x * scale;
      kit.shape(DRUM, 'trim', stone, [at, 0, -back], [wide, tall, wide]);
      kit.shape(
        DRUM,
        'trim',
        tinted(0xffffff, 1.1).multiply(stone),
        [at, tall * 0.94, -back],
        [wide * 1.16, tall * 0.06, wide * 1.16]
      );
      kit.shape(
        CONE,
        'trim',
        tinted(0x3a3658, 1),
        [at, tall - wide * 0.1, -back],
        [wide * 1.3, wide * 3.4, wide * 1.3]
      );
      if (r > 3.5) {
        kit.shape(DRUM, 'trim', stone, [at + wide * 1.05, tall * 0.62, -back], [wide * 0.38, tall * 0.34, wide * 0.38]);
        kit.shape(
          CONE,
          'trim',
          0x3a3658,
          [at + wide * 1.05, tall * 0.96 - wide * 0.1, -back],
          [wide * 0.52, wide * 1.5, wide * 0.52]
        );
      }
      for (let i = 0; i < 9; i++) {
        const turn = pickFloat(rng, -1.1, 1.1);
        const y = tall * pickFloat(rng, 0.42, 0.9);
        const glow = lit(0xffc06a, pickFloat(rng, 0.6, 1.2));
        const pane = [0.34 * scale, 0.8 * scale] as const;
        kit.at(at, y, -back, turn, () =>
          kit.sheet('glow', glow, [-pane[0] / 2, -pane[1] / 2, wide * 1.03], [pane[0], 0, 0], [0, pane[1], 0])
        );
      }
    }
  });
}
