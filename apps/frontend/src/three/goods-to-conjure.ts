import { CONE, DISC, DRUM } from './front-shapes';
import { BALL, BOTTLE, FLOWER, HOOP, JAR, LEAF, PEA, RING, TURNED_STEM, WIRE } from './goods-shapes';
import { books } from './goods-to-keep';
import { lathed } from './lathe';
import { pickFrom } from './rng';
import { along, BRASS, DARK, PALE, type Stand, shelf, steppedStand, tag, WOOD } from './shop-stand';
import { DOME, type Layer, lit, type Point, type Shade, type StreetKit, shade } from './street-kit';
import type { Trade } from './wizard-art';
import { perchedOwl } from './wizard-owls';

const darker = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

const BREWS = [0x7fd6a8, 0xc46fd0, 0xf0a040, 0x5fb0e8, 0xe0566a, 0xd8e070];

const POT = lathed(
  [
    [0.3, 0.02],
    [0.72, 0.08],
    [0.98, 0.36],
    [0.94, 0.64],
    [0.78, 0.8],
    [0.8, 0.86],
    [0.95, 0.94],
    [0.95, 1],
    [0.84, 1],
    [0.72, 0.84],
    [0.001, 0.82],
  ],
  18
);

function pot(kit: StreetKit, [x, y, z]: Point, size: number, metal: Shade, brew?: Shade) {
  kit.shape(POT, 'ware', metal, [x, y + size * 0.12, z], [size, size * 1.5, size]);
  kit.shape(
    HOOP,
    'ware',
    darker(metal, 1.5),
    [x, y + size * 1.02, z],
    [size * 0.96, size * 0.96, size * 0.5],
    [Math.PI / 2, 0, 0]
  );
  for (let i = 0; i < 3; i++) {
    const turn = 0.5 + (i * Math.PI * 2) / 3;
    const foot: Point = [x + Math.cos(turn) * size * 0.72, y, z + Math.sin(turn) * size * 0.72];
    kit.rod(
      'ware',
      darker(metal, 0.8),
      [x + Math.cos(turn) * size * 0.5, y + size * 0.34, z + Math.sin(turn) * size * 0.5],
      foot,
      size * 0.09
    );
  }
  for (const side of [-1, 1])
    kit.shape(
      HOOP,
      'ware',
      darker(metal, 1.3),
      [x + side * size * 0.98, y + size * 1.1, z],
      [size * 0.2, size * 0.2, size * 0.4],
      [0, 0, 0]
    );
  if (!brew) return;
  kit.shape(DISC, 'ware', brew, [x, y + size * 1.42, z], [size * 0.78, size * 0.78, 1], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 7; i++) {
    const [turn, out] = [i * 2.4, size * (0.18 + (i % 3) * 0.2)];
    const r = size * (0.09 + (i % 3) * 0.045);
    kit.shape(
      PEA,
      'ware',
      darker(brew, 1.25),
      [x + Math.cos(turn) * out, y + size * 1.43 + (i % 4) * size * 0.05, z + Math.sin(turn) * out],
      [r, r, r]
    );
  }
}

function cauldrons(stand: Stand) {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0x4a3a34);
  const metals = [0x2f2c36, 0x9c5a34, 0x46434f, 0xa98948];
  for (const [x, i] of along(stand, 0.62)) {
    pot(kit, [x, 0, depth * 0.76], 0.15 + (i % 2) * 0.03, metals[i % 4], i % 2 ? BREWS[i % 6] : undefined);
    if (i % 2 === 0) kit.rod('ware', WOOD, [x + 0.02, 0.1, depth * 0.76], [x + 0.13, 0.46, depth * 0.7], 0.011);
    tag(kit, [x + 0.24, 0, depth * 0.86], 0.1);
  }
  for (const [x, i] of along(stand, 0.56, 0.3)) {
    const size = 0.17 + rng() * 0.04;
    pot(kit, [x, 0.343, depth * 0.3], size, metals[(i + 2) % 4], BREWS[(i * 2 + 1) % 6]);
    if (i % 2) pot(kit, [x, 0.343 + size * 1.62, depth * 0.3], size * 0.62, metals[(i + 3) % 4]);
  }
}

function broom(kit: StreetKit, foot: Point, head: Point, wood: Shade, twigs: Shade) {
  const at = (t: number): Point => [
    foot[0] + (head[0] - foot[0]) * t,
    foot[1] + (head[1] - foot[1]) * t,
    foot[2] + (head[2] - foot[2]) * t,
  ];
  kit.rod('ware', wood, at(0.3), at(1), 0.014);
  kit.shape(PEA, 'ware', BRASS, at(1), [0.017, 0.02, 0.017]);
  for (let i = 0; i < 16; i++) {
    const [turn, out] = [i * 2.4, 0.03 + (i % 4) * 0.022];
    const end = at(0.02 + (i % 3) * 0.02);
    kit.rod(
      'ware',
      darker(twigs, 0.75 + (i % 4) * 0.14),
      at(0.36),
      [end[0] + Math.cos(turn) * out, end[1], end[2] + Math.sin(turn) * out],
      0.008
    );
  }
  const [low, high] = [at(0.3), at(0.37)];
  kit.rod('ware', darker(twigs, 1.1), low, high, 0.034);
  for (const t of [0.31, 0.335, 0.36]) kit.rod('ware', 0x7d2a30, at(t), at(t + 0.008), 0.037);
}

function brooms(stand: Stand) {
  const { kit, rng, width, depth, height } = stand;
  const rail = Math.min(1.12, height - 0.3);
  for (const side of [-1, 1]) kit.box('ware', WOOD, [side * (width / 2 - 0.12), 0, 0.1], [0.05, rail + 0.06, 0.06]);
  kit.box('ware', WOOD, [0, rail, 0.12], [width - 0.2, 0.05, 0.05]);
  for (const [x] of along(stand, 0.21, 0.2)) {
    const wood = pickFrom(rng, [0x7a4c29, 0x5a3520, 0x9a7048, 0x3d2a22]);
    const [top, sway] = [Math.min(height - 0.05, 1.4 + rng() * 0.12), (rng() - 0.5) * 0.05];
    broom(kit, [x, 0.01, 0.3], [x + sway, top, 0.13], wood, pickFrom(rng, [0xb98d4e, 0x8d6a3a, 0xa9743c]));
  }
  for (const [x, i] of along(stand, 1.05, 0.35)) {
    const z = depth * 0.74;
    for (const side of [-0.3, 0.3]) kit.shape(TURNED_STEM, 'ware', BRASS, [x + side, 0, z], [0.05, 0.16, 0.05]);
    broom(kit, [x - 0.46, 0.18, z], [x + 0.46, 0.18, z], [0x3d2a22, 0x7a4c29][i % 2], 0xc99a55);
    tag(kit, [x, 0, z + 0.1]);
  }
}

function potion(kit: StreetKit, [x, y, z]: Point, tall: number, brew: Shade, kind: number) {
  const wide = tall * (kind % 3 === 1 ? 0.2 : 0.3);
  if (kind % 3 === 0) {
    kit.shape(BALL, 'ware', brew, [x, y + wide * 0.96, z], [wide, wide, wide]);
    kit.shape(DRUM, 'ware', darker(brew, 1.2), [x, y + wide * 1.7, z], [wide * 0.28, tall - wide * 1.7, wide * 0.28]);
    kit.shape(
      HOOP,
      'ware',
      darker(brew, 1.4),
      [x, y + tall - 0.006, z],
      [wide * 0.32, wide * 0.32, wide * 0.5],
      [Math.PI / 2, 0, 0]
    );
  } else if (kind % 3 === 1) {
    kit.shape(BOTTLE, 'ware', brew, [x, y, z], [wide, tall, wide]);
  } else {
    kit.shape(CONE, 'ware', brew, [x, y, z], [wide * 1.15, tall * 0.92, wide * 1.15]);
    kit.shape(DRUM, 'ware', darker(brew, 1.2), [x, y + tall * 0.6, z], [wide * 0.34, tall * 0.4, wide * 0.34]);
  }
  kit.shape(DRUM, 'ware', 0xb08a5a, [x, y + tall - 0.004, z], [wide * 0.24, tall * 0.1, wide * 0.24]);
  kit.shape(DISC, 'ware', 0x9a7446, [x, y + tall * 1.096, z], [wide * 0.24, wide * 0.24, 1], [-Math.PI / 2, 0, 0]);
  const front = z + wide * (kind % 3 === 2 ? 0.86 : 1.0);
  kit.slab('ware', PALE, [x, y + wide * 0.9, front], [wide * 0.9, wide * 0.62, 0.003]);
  kit.slab('ware', DARK, [x, y + wide * 0.98, front + 0.002], [wide * 0.6, wide * 0.1, 0.002]);
  kit.shape(
    PEA,
    'ware',
    darker(brew, 1.9),
    [x - wide * 0.48, y + wide * 1.3, z + wide * 0.7],
    [wide * 0.12, wide * 0.2, wide * 0.08]
  );
}

function bottles(stand: Stand) {
  const { kit, rng, depth, height } = stand;
  steppedStand(stand, 0x3a2f45);
  for (const y of [0.86, 1.24]) {
    if (y + 0.28 > height) break;
    shelf(stand, y, 0.12);
    for (const [x, i] of along(stand, 0.17, 0.12))
      potion(kit, [x, y, 0.13], 0.16 + rng() * 0.08, pickFrom(rng, BREWS), i + Math.round(y));
  }
  for (const [x, i] of along(stand, 0.3))
    potion(kit, [x, 0.343, depth * 0.3], 0.24 + rng() * 0.09, BREWS[(i * 5 + 1) % 6], i);
  for (const [x, i] of along(stand, 0.4)) {
    potion(kit, [x, 0, depth * 0.72], 0.2 + rng() * 0.07, BREWS[(i * 3) % 6], i + 1);
    if (i % 2) tag(kit, [x + 0.12, 0, depth * 0.84], 0.2);
  }
}

function cage(kit: StreetKit, [x, y, z]: Point, r: number, tall: number, metal: Shade) {
  kit.shape(DRUM, 'ware', darker(metal, 0.7), [x, y, z], [r * 1.05, 0.03, r * 1.05]);
  kit.shape(DISC, 'ware', 0xb99a62, [x, y + 0.031, z], [r, r, 1], [-Math.PI / 2, 0, 0]);
  const shoulder = y + tall * 0.7;
  for (let i = 0; i < 14; i++) {
    const turn = (i / 14) * Math.PI * 2;
    const at = (out: number, h: number): Point => [x + Math.cos(turn) * out, h, z + Math.sin(turn) * out];
    kit.rod('ware', metal, at(r, y + 0.02), at(r, shoulder), 0.0035);
    kit.rod('ware', metal, at(r, shoulder), at(r * 0.7, y + tall * 0.9), 0.0035);
    kit.rod('ware', metal, at(r * 0.7, y + tall * 0.9), [x, y + tall, z], 0.0035);
  }
  for (const h of [y + tall * 0.36, shoulder])
    kit.shape(WIRE, 'ware', metal, [x, h, z], [r, r, 0.12], [Math.PI / 2, 0, 0]);
  kit.shape(HOOP, 'ware', metal, [x, y + tall + 0.03, z], [0.034, 0.034, 0.05]);
}

function cages(stand: Stand) {
  const { kit, rng, depth, height } = stand;
  const plumes = [0x8a6a4a, 0xb9ae9c, 0x5f5148, 0xd9cdb8];
  for (const [x, i] of along(stand, 0.52)) {
    const [z, big] = [depth * (i % 2 ? 0.66 : 0.34), i % 2 === 0];
    const stool = big ? 0.3 : 0;
    if (big) kit.box('ware', WOOD, [x, 0, z], [0.36, stool, 0.34]);
    const [r, tall] = [big ? 0.17 : 0.145, big ? 0.52 : 0.42];
    cage(kit, [x, stool, z], r, Math.min(tall, height - stool - 0.08), i % 3 ? BRASS : 0x9aa0a4);
    perchedOwl(
      kit,
      [x, stool + 0.03, z],
      (rng() - 0.5) * 1.1,
      {
        feathers: plumes[i % 4],
        tufts: i % 3 === 0,
        asleep: i % 5 === 3,
        look: ((i * 0.37) % 1) - 0.5,
        tall: big ? 0.3 : 0.24,
      },
      true,
      'ware'
    );
    if (!big) tag(kit, [x + 0.18, 0, z + 0.14]);
  }
}

export function pointedHat(
  kit: StreetKit,
  [x, y, z]: Point,
  size: number,
  felt: Shade,
  band: Shade,
  turn: number,
  star: boolean,
  layer: Layer = 'ware'
) {
  kit.at(x, y, z, turn, () => {
    kit.shape(DRUM, layer, felt, [0, 0, 0], [size, 0.01, size * 0.94]);
    kit.shape(DISC, layer, darker(felt, 1.2), [0, 0.0105, 0], [size, size * 0.94, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(HOOP, layer, darker(felt, 1.4), [0, 0.006, 0], [size, size * 0.94, 0.06], [Math.PI / 2, 0, 0]);
    if (layer !== 'ware')
      kit.shape(DISC, layer, darker(felt, 0.45), [0, 0.001, 0], [size, size * 0.94, 1], [Math.PI / 2, 0, 0]);
    const steps: Point[] = [
      [0, 0.01, 0],
      [0.02, 0.85, 0],
      [0.14, 1.5, 0],
      [0.42, 1.92, 0],
      [0.72, 1.98, 0],
    ];
    const radii = [0.56, 0.36, 0.2, 0.1, 0.02];
    for (let i = 0; i < 4; i++) {
      const [a, b] = [steps[i], steps[i + 1]];
      const [dx, dy] = [(b[0] - a[0]) * size, (b[1] - a[1]) * size];
      const long = Math.hypot(dx, dy);
      const taper = lathedCone(radii[i], radii[i + 1]);
      kit.shape(
        taper,
        layer,
        felt,
        [a[0] * size, a[1] * size, 0],
        [size, long * 1.06, size],
        [0, 0, -Math.atan2(dx, dy)]
      );
    }
    kit.shape(DRUM, layer, band, [0, 0.012, 0], [size * 0.575, size * 0.16, size * 0.575]);
    kit.slab(layer, BRASS, [0, size * 0.1, size * 0.575], [size * 0.2, size * 0.17, 0.006]);
    kit.slab(layer, band, [0, size * 0.1, size * 0.58], [size * 0.11, size * 0.09, 0.006]);
    if (star)
      for (const [sx, sy] of [
        [-0.18, 0.5],
        [0.16, 0.72],
        [-0.04, 1.08],
      ])
        kit.shape(
          PEA,
          layer,
          0xf0cf6a,
          [sx * size, sy * size, size * (0.5 - sy * 0.24)],
          [size * 0.045, size * 0.045, size * 0.02]
        );
  });
}

const cones = new Map<string, ReturnType<typeof lathed>>();
function lathedCone(low: number, high: number) {
  const name = `${low} ${high}`;
  const known = cones.get(name);
  if (known) return known;
  const made = lathed(
    [
      [low, 0],
      [high, 1],
    ],
    14
  );
  cones.set(name, made);
  return made;
}

function hats(stand: Stand) {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0x3b3148);
  const felts = [0x2f2a45, 0x4a2a55, 0x24443f, 0x5a2430, 0x2a3a5e];
  for (const row of [0, 1])
    for (const [x, i] of along(stand, 0.56)) {
      const [foot, z] = [row ? 0.343 : 0, row ? depth * 0.28 : depth * 0.74];
      const stem = 0.12 + ((i + row) % 3) * 0.1;
      const at = x + row * 0.2 * (x > 0 ? -1 : 1);
      kit.shape(TURNED_STEM, 'ware', i % 2 ? BRASS : WOOD, [at, foot, z], [0.065, stem, 0.065]);
      const felt = felts[(i * 2 + row) % 5];
      pointedHat(
        kit,
        [at, foot + stem, z],
        0.155 + rng() * 0.02,
        felt,
        [0xc9a253, 0x8a2f3a, 0x6fa08a][(i + row) % 3],
        (rng() - 0.5) * 1.3,
        (i + row) % 2 === 0
      );
      if (!row && i % 2) tag(kit, [at + 0.18, 0, z + 0.08]);
    }
}

function sweets(stand: Stand) {
  const { kit, rng, depth, height } = stand;
  const candy = [0xe0566a, 0xf0a040, 0x8ad0a0, 0xc46fd0, 0x5fb0e8, 0xf4e08a];
  steppedStand(stand, 0x6a2f4a);
  const jar = ([x, y, z]: Point, r: number, tall: number, i: number) => {
    kit.shape(JAR, 'ware', darker(candy[i % 6], 0.9), [x, y, z], [r, tall, r]);
    for (let k = 0; k < 8; k++) {
      const [turn, h] = [k * 2.4, 0.1 + ((k * 0.37) % 0.62)];
      const spot: Point = [x + Math.cos(turn) * r * 0.94, y + tall * h, z + Math.abs(Math.sin(turn)) * r * 0.94];
      kit.shape(PEA, 'ware', darker(candy[i % 6], k % 2 ? 1.35 : 0.95), spot, [r * 0.2, r * 0.17, r * 0.14]);
    }
    kit.shape(DRUM, 'ware', BRASS, [x, y + tall * 0.94, z], [r * 0.74, tall * 0.13, r * 0.74]);
    kit.shape(DISC, 'ware', BRASS, [x, y + tall * 1.07, z], [r * 0.74, r * 0.74, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(PEA, 'ware', BRASS, [x, y + tall * 1.1, z], [r * 0.16, r * 0.16, r * 0.16]);
  };
  for (const y of [0.88, 1.26]) {
    if (y + 0.28 > height) break;
    shelf(stand, y, 0.12);
    for (const [x, i] of along(stand, 0.25, 0.14)) jar([x, y, 0.13], 0.075, 0.2, i + Math.round(y * 3));
  }
  for (const [x, i] of along(stand, 0.44, 0.24)) jar([x, 0.343, depth * 0.3], 0.105, 0.28, i * 5 + 1);
  for (const [x, i] of along(stand, 0.4)) {
    const z = depth * 0.74;
    if (i % 2) {
      kit.box('ware', PALE, [x, 0, z], [0.28, 0.035, 0.2]);
      for (let k = 0; k < 15; k++) {
        const colour = candy[(k + i) % 6];
        const at: Point = [x - 0.1 + (k % 5) * 0.05, 0.05, z - 0.06 + Math.floor(k / 5) * 0.055];
        kit.shape(PEA, 'ware', colour, at, [0.018, 0.016, 0.016]);
        for (const side of [-1, 1])
          kit.slab(
            'ware',
            darker(colour, 1.3),
            [at[0] + side * 0.021, at[1], at[2]],
            [0.012, 0.002, 0.022],
            [0, 0, side * 0.5]
          );
      }
    } else {
      kit.shape(DRUM, 'ware', 0xf3e6d6, [x, 0, z], [0.06, 0.14, 0.06]);
      for (let k = 0; k < 7; k++) {
        const [turn, lean] = [k * 0.9, 0.05 + (k % 3) * 0.02];
        const top: Point = [x + Math.cos(turn) * lean * 1.6, 0.27 + (k % 3) * 0.03, z + Math.sin(turn) * lean];
        kit.rod('ware', PALE, [x, 0.1, z], top, 0.004);
        kit.shape(BALL, 'ware', candy[(k + rngStep(rng)) % 6], top, [0.034, 0.034, 0.014]);
        kit.shape(WIRE, 'ware', 0xfff4e4, [top[0], top[1], top[2] + 0.012], [0.02, 0.02, 0.05]);
      }
    }
  }
}
const rngStep = (rng: () => number) => Math.floor(rng() * 6);

function candle(kit: StreetKit, [x, y, z]: Point, r: number, tall: number, wax: Shade, alight: boolean) {
  kit.shape(DRUM, 'ware', wax, [x, y, z], [r, tall, r]);
  kit.shape(DISC, 'ware', darker(wax, 1.15), [x, y + tall, z], [r, r, 1], [-Math.PI / 2, 0, 0]);
  for (let k = 0; k < 3; k++) {
    const turn = k * 2.3 + tall * 40;
    kit.shape(
      PEA,
      'ware',
      darker(wax, 1.08),
      [x + Math.cos(turn) * r, y + tall * (0.96 - k * 0.12), z + Math.sin(turn) * r],
      [r * 0.26, tall * 0.14 + 0.01, r * 0.26]
    );
  }
  kit.rod('ware', DARK, [x, y + tall, z], [x, y + tall + 0.018, z], 0.0025);
  if (alight) kit.shape(BALL, 'glow', lit(0xffc060, 2.3), [x, y + tall + 0.036, z], [0.0085, 0.022, 0.0085]);
}

function candles(stand: Stand) {
  const { kit, rng, depth, height } = stand;
  const waxes = [0xf0e2c0, 0xe9d3a2, 0xc9574a, 0x5c7a9c, 0x6f9468];
  steppedStand(stand, 0x5a4630);
  const bar = Math.min(height - 0.08, 1.5);
  kit.rod('ware', WOOD, [-stand.width / 2 + 0.04, bar, 0.16], [stand.width / 2 - 0.04, bar, 0.16], 0.014);
  for (const [x, i] of along(stand, 0.1, 0.12)) {
    const long = 0.2 + (i % 3) * 0.03;
    kit.rod('ware', PALE, [x, bar, 0.17], [x, bar - 0.07, 0.175], 0.002);
    kit.shape(CONE, 'ware', waxes[Math.floor(i / 4) % 5], [x, bar - 0.06 - long, 0.175], [0.014, long + 0.05, 0.014]);
    kit.shape(PEA, 'ware', waxes[Math.floor(i / 4) % 5], [x, bar - 0.06 - long, 0.175], [0.014, 0.01, 0.014]);
  }
  for (const row of [0, 1])
    for (const [x, i] of along(stand, 0.26, 0.16)) {
      const [y, z] = [row ? 0.343 : 0, row ? depth * 0.3 : depth * 0.74];
      const wax = waxes[(i * 2 + row) % 5];
      if (i % 3 === 1) {
        kit.shape(TURNED_STEM, 'ware', BRASS, [x, y, z], [0.055, 0.12, 0.055]);
        kit.shape(DRUM, 'ware', BRASS, [x, y + 0.115, z], [0.03, 0.02, 0.03]);
        candle(kit, [x, y + 0.13, z], 0.013, 0.17 + rng() * 0.05, wax, true);
      } else if (i % 3 === 2) {
        for (let k = 0; k < 4; k++)
          candle(
            kit,
            [x + ((k % 2) - 0.5) * 0.075, y, z + (Math.floor(k / 2) - 0.5) * 0.07],
            0.028,
            0.08 + k * 0.035,
            waxes[(i + k) % 5],
            k === 3
          );
      } else {
        kit.shape(DRUM, 'ware', BRASS, [x, y, z], [0.075, 0.012, 0.075]);
        candle(kit, [x, y + 0.01, z], 0.046, 0.13 + rng() * 0.1, wax, true);
      }
    }
}

function globes(stand: Stand) {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0x2f3f4a);
  const seas = [0x2f6f8a, 0x24365e, 0x6f8a5a, 0xc9b58a];
  const globe = ([x, y, z]: Point, r: number, i: number) => {
    const middle = y + r * 1.75;
    kit.shape(TURNED_STEM, 'ware', i % 2 ? BRASS : WOOD, [x, y, z], [r * 0.6, r * 0.72, r * 0.6]);
    kit.shape(BALL, 'ware', seas[i % 4], [x, middle, z], [r, r, r]);
    for (let k = 0; k < 9; k++) {
      const [turn, up] = [k * 0.75 + i, Math.sin(k * 2.1 + i) * 0.62];
      const out = Math.sqrt(1 - up * up) * r * 0.93;
      const land = i % 4 === 1 ? 0xf0dc9a : [0x7f9a55, 0xc9a45e, 0x9a7a48][k % 3];
      const size = i % 4 === 1 ? r * 0.06 : r * (0.24 + (k % 3) * 0.08);
      kit.shape(
        PEA,
        'ware',
        land,
        [x + Math.cos(turn) * out, middle + up * r * 0.93, z + Math.sin(turn) * out],
        [size, size * 0.8, size]
      );
    }
    kit.shape(RING, 'ware', BRASS, [x, middle, z], [r * 1.14, r * 1.14, r * 0.5], [0, 0.4, 0.4]);
    kit.shape(WIRE, 'ware', darker(BRASS, 1.3), [x, middle, z], [r * 1.06, r * 1.06, r * 0.9], [Math.PI / 2, 0.4, 0]);
    for (const end of [-1, 1])
      kit.shape(
        PEA,
        'ware',
        BRASS,
        [x - end * Math.sin(0.4) * r * 1.12, middle + end * Math.cos(0.4) * r * 1.12, z],
        [r * 0.09, r * 0.09, r * 0.09]
      );
  };
  for (const [x, i] of along(stand, 0.62, 0.3)) globe([x, 0.343, depth * 0.3], 0.16 + (i % 2) * 0.04, i);
  for (const [x, i] of along(stand, 0.5)) {
    const z = depth * 0.74;
    if (i % 2) {
      globe([x, 0, z], 0.085 + rng() * 0.02, i + 2);
      continue;
    }
    kit.shape(TURNED_STEM, 'ware', BRASS, [x, 0, z], [0.05, 0.16, 0.05]);
    kit.rod('ware', BRASS, [x - 0.1, 0.12, z + 0.03], [x + 0.12, 0.26, z - 0.02], 0.021);
    kit.rod('ware', WOOD, [x - 0.02, 0.172, z + 0.013], [x + 0.06, 0.223, z - 0.007], 0.025);
    kit.rod('ware', darker(BRASS, 1.3), [x + 0.115, 0.257, z - 0.019], [x + 0.13, 0.266, z - 0.022], 0.027);
    tag(kit, [x + 0.14, 0, z + 0.06]);
  }
}

function herbs(stand: Stand) {
  const { kit, rng, depth, height } = stand;
  const greens = [0x5f7a45, 0x7d8a4a, 0x47633d, 0x8f7a55, 0x6f5a78];
  steppedStand(stand, 0x4c5a36);
  const bar = Math.min(height - 0.06, 1.52);
  kit.rod('ware', WOOD, [-stand.width / 2 + 0.04, bar, 0.17], [stand.width / 2 - 0.04, bar, 0.17], 0.014);
  for (const [x, i] of along(stand, 0.24, 0.14)) {
    const [green, long] = [greens[i % 5], 0.3 + rng() * 0.1];
    kit.rod('ware', 0xb49a68, [x, bar + 0.015, 0.175], [x, bar - 0.09, 0.18], 0.012);
    for (let k = 0; k < 11; k++) {
      const [turn, size] = [k * 2.4, long * (0.72 + (k % 3) * 0.16)];
      kit.at(x, bar - 0.06, 0.18, turn, () => {
        kit.shape(
          LEAF,
          'ware',
          darker(green, 0.75 + (k % 4) * 0.15),
          [0, 0, 0],
          [0.12, 0.16, size],
          [1.32 + (k % 3) * 0.1, 0, 0]
        );
        if (i % 5 > 2 && k % 2)
          kit.shape(PEA, 'ware', [0xb58ad0, 0xe9d9f0, 0xd9a04a][k % 3], [0, -size * 0.94, 0.03], [0.013, 0.024, 0.013]);
      });
    }
  }
  for (const [x, i] of along(stand, 0.36)) {
    const z = depth * 0.3;
    kit.shape(DRUM, 'ware', 0x9a5c40, [x, 0.343, z], [0.085, 0.13, 0.085]);
    kit.shape(HOOP, 'ware', 0xb06c4a, [x, 0.468, z], [0.088, 0.088, 0.12], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 11; k++)
      kit.at(x, 0.46, z, k * 2.4, () =>
        kit.shape(
          LEAF,
          'ware',
          darker(greens[(i + k) % 3], 0.8 + (k % 3) * 0.2),
          [0, 0, 0],
          [0.16, 0.2, 0.14 + (k % 3) * 0.035],
          [-0.75 - (k % 3) * 0.3, 0, 0]
        )
      );
    if (i % 2)
      kit.shape(
        FLOWER,
        'ware',
        [0xe9d9f0, 0xd97a4a][(i >> 1) % 2],
        [x, 0.63, z + 0.03],
        [0.04, 0.04, 0.04],
        [0.5, 0, 0]
      );
  }
  for (const [x, i] of along(stand, 0.34)) {
    const z = depth * 0.74;
    if (i % 2) {
      kit.shape(DRUM, 'ware', 0x8d6a45, [x, 0, z], [0.1, 0.045, 0.1]);
      const heap = [0xc9573a, 0xd9a04a, 0x7a4a8a][i % 3];
      kit.shape(DOME, 'ware', heap, [x, 0.04, z], [0.088, 0.05, 0.088]);
      for (let k = 0; k < 10; k++)
        kit.shape(
          PEA,
          'ware',
          darker(heap, 0.8 + (k % 3) * 0.25),
          [x + Math.cos(k * 2.4) * 0.05, 0.075, z + Math.sin(k * 2.4) * 0.05],
          [0.012, 0.01, 0.012]
        );
      tag(kit, [x + 0.13, 0, z + 0.07]);
    } else potion(kit, [x, 0, z], 0.18, greens[i % 5], 1);
  }
}

const TRADES: Record<Trade, (stand: Stand) => void> = {
  cauldrons,
  brooms,
  books,
  bottles,
  cages,
  hats,
  sweets,
  candles,
  globes,
  herbs,
};

export const conjured = (trade: Trade) => TRADES[trade];
