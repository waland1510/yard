import * as THREE from 'three';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { every } from '../vehicle-shell';
import { assembled, copies, type Piece } from './whirl-shapes';
import { prop, type Skin } from './whirl-shell';
import { CUT_CORNERS, type Cut, cut, FLAT, type Outline, THREAD } from './whirl-strides-cut';
import type { Tone } from './whirl-strides-light';
import {
  bloom,
  box,
  bunting,
  cat,
  chain,
  cloud,
  contour,
  disc,
  type Gable,
  gull,
  house,
  ridges,
  SEVEN,
  sheep,
  skyline,
  slab,
  star,
  strip,
  tree,
  tuft,
} from './whirl-strides-outlines';
import { STAGE } from './whirl-strides-paper';

export const STAGE_LONG = 30;
const HALF = STAGE_LONG / 2;
export const LANDINGS = [
  { name: 'hill', high: 5.04 },
  { name: 'ridge', high: 6.95 },
  { name: 'quay', high: 1.2 },
] as const;
const REACH = 3;
const MOST = 4;
const SIGHT = 56;
const WIDE = { town: 40, ground: 75 };

type Cutter = (outline: Outline, how: Cut) => void;
type Build = (add: Cutter, fine: boolean) => void;
type Spot = readonly [x: number, y: number, z: number];

function thread(add: Cutter, wide: number, [x, y, z]: Spot, move: NonNullable<Cut['move']>) {
  add(box(wide, 45), { tone: 'cream', thick: wide, size: [x, THREAD], at: [x, y, z], move });
}

function hang(
  add: Cutter,
  fine: boolean,
  seed: number,
  clouds: readonly (readonly [x: number, y: number, z: number, w: number])[]
) {
  const rng = makeRng(seed);
  for (const [i, [x, y, z, w]] of clouds.entries()) {
    const sway = { how: 'sways', round: [x, y + 26, z], rate: pickFloat(rng, 0.3, 0.55) } as const;
    const tones: Tone[] = i % 2 ? ['cream', 'rose'] : ['cream', 'teal'];
    for (const [k, tone] of tones.entries()) {
      const outline = cloud(w * (1 - 0.22 * k), seed + i * 5 + k, fine ? 5 : 4, fine ? 8 : 3);
      add(outline, { tone, at: [x + (k ? w * 0.12 : 0), y - k * w * 0.05, z + (k ? 0.5 : 0)], move: sway });
    }
    for (const side of [-0.3, 0.3]) thread(add, 0.045, [x + side * w, y + w * 0.2, z], sway);
  }
  for (let i = 0; i < (fine ? 7 : 3); i++) {
    const [x, z] = [pickFrom(rng, [-1, 1]) * pickFloat(rng, 3.4, 15), pickFloat(rng, -HALF, HALF)];
    const y = pickFloat(rng, 10, 19);
    const sway = { how: 'sways', round: [x, y + 12, z], rate: 0.8 } as const;
    add(star(pickFloat(rng, 0.22, 0.45)), { tone: 'gold', print: 'lit', at: [x, y, z], move: sway });
    thread(add, 0.03, [x, y + 0.2, z], sway);
  }
}

function sides(add: Cutter, fine: boolean, seed: number, tones: readonly Tone[], kind: 'town' | 'hills') {
  for (const side of [-1, 1]) {
    tones.forEach((tone, i) => {
      const [far, high] = [43 + i * 8, 4 + i * 2.2];
      const outline =
        kind === 'town'
          ? skyline(-HALF, HALF, seed + i * 3 + side, high)
          : ridges(-HALF, HALF, seed + i, high, fine ? 24 : 10);
      add(outline, { tone, yaw: (-side * Math.PI) / 2, at: [side * far, 0, 0] });
    });
  }
}

const ground = (add: Cutter, tone: Tone, print: Cut['print'], y = 0) =>
  add(box(WIDE.ground * 2, STAGE_LONG, 0, -HALF), { tone, print, tilt: FLAT, at: [0, y, 0], thick: 0.02 });

function plant(
  add: Cutter,
  fine: boolean,
  kind: number,
  h: number,
  [x, y, z]: readonly [number, number, number],
  tone: Tone
) {
  const outline = tree(kind, h, fine ? 7 : 4);
  for (const yaw of [0.5, 0.5 + Math.PI / 2]) add(outline, { tone, print: 'leaves', yaw, at: [x, y, z] });
}

function hill(
  add: Cutter,
  fine: boolean,
  seed: number,
  [x, z]: readonly [number, number],
  layers: number,
  wide: number
) {
  const tones: Tone[] = ['petrol', 'teal', 'moss', 'leaf', 'moss', 'leaf', 'ochre', 'leaf'];
  const thick = 0.63;
  for (let i = 0; i < layers; i++) {
    const r = wide * (1 - (i / layers) ** 0.8 * 0.82);
    const outline = contour(r, seed + Math.floor(i / 3), fine ? 40 : 18, 1.12);
    add(outline, {
      tone: tones[i % tones.length],
      tilt: FLAT,
      thick,
      at: [x + 0.12 * i, (i + 0.5) * thick, z - 0.1 * i],
    });
  }
}

function flock(add: Cutter, spots: readonly (readonly [x: number, y: number, z: number, h: number, yaw: number])[]) {
  for (const [i, [x, y, z, h, yaw]] of spots.entries()) {
    const { fleece, face } = sheep(h, i % 3 !== 1);
    add(face, { tone: 'ink', yaw, at: [x, y, z], thick: 0.05 });
    add(fleece, { tone: 'cream', yaw, at: [x + 0.05 * Math.sin(yaw), y, z + 0.05 * Math.cos(yaw)], thick: 0.12 });
  }
}

function milestone(add: Cutter, [x, y, z]: readonly [number, number, number]) {
  const move = { how: 'reads', round: [x, y, z], rate: 0 } as const;
  add(slab(0.92, 1.24), { tone: 'cream', print: 'stones', thick: 0.26, at: [x, y, z], move });
  for (const stroke of SEVEN) {
    const letter = stroke.map(([px, py]) => [(px - 0.49) * 0.62, 0.48 + py * 0.4] as const);
    add(letter, { tone: 'ink', thick: 0.05, at: [x, y, z + 0.14], move });
  }
}

const country: Build = (add, fine) => {
  const rng = makeRng(0x51d);
  ground(add, 'moss', 'fields');
  hill(add, fine, 11, [0, 0], 8, 12.5);
  hill(add, fine, 29, [20, -6], 4, 8);
  hill(add, fine, 47, [-24, 6], 3, 9);

  const [mx, my, mz] = [20.3, 2.5, -6.2];
  const body: Outline = [
    [-1.35, 0],
    [1.35, 0],
    [0.92, 4.6],
    [1.12, 4.6],
    [0.6, 5.7],
    [0, 6.1],
    [-0.6, 5.7],
    [-1.12, 4.6],
    [-0.92, 4.6],
  ];
  add(body, { tone: 'cream', print: 'house', size: [2, 4.6], at: [mx, my, mz] });
  add(body, { tone: 'cream', print: 'house', size: [2, 4.6], yaw: Math.PI / 2, at: [mx, my, mz] });
  const [arm, long] = [0.52, 4.1];
  const cross: Outline = [0, 1, 2, 3].flatMap((i) => {
    const turn = (i * Math.PI) / 2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return [
      [0.12, 0.12],
      [0.12, 0.9],
      [arm + 0.12, 0.9],
      [arm + 0.12, long],
      [-0.12, long],
      [-0.12, 0.12],
    ].map(([x, y]) => [x * c - y * s, x * s + y * c] as const);
  });
  const lattice: Outline[] = [0, 1, 2, 3].flatMap((i) => {
    const turn = (i * Math.PI) / 2;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return every(1.05, 3.45, fine ? 0.6 : 1.2).map((y) =>
      box(0.4, fine ? 0.46 : 1, 0.33, y).map(([px, py]) => [px * c - py * s, px * s + py * c] as const)
    );
  });
  add(cross, { tone: 'rose', holes: lattice, at: [mx, my + 4.5, mz + 1.1], move: { how: 'turns', rate: 0.8 } });

  for (const [x, z, yaw, w, tone] of [
    [-14, -3, 0.5, 3.4, 'rose'],
    [-17.2, -2, -0.7, 2.6, 'ochre'],
    [13, 8, -0.4, 3.2, 'plum'],
    [31, 3, 0.6, 3.4, 'rose'],
    [-32, -7, -0.5, 3, 'plum'],
  ] as const) {
    for (const turn of [yaw, yaw + Math.PI / 2])
      add(house('pointed', w, 1.7, 1.5), { tone, print: 'house', size: [w, 1.7], yaw: turn, at: [x, 0, z] });
  }
  for (let i = 0; i < (fine ? 34 : 14); i++) {
    const [x, z] = [pickFrom(rng, [-1, 1]) * pickFloat(rng, 13.5, 38), pickFloat(rng, -HALF + 1, HALF - 1)];
    const inMill = Math.hypot(x - 20, z + 6) < 9;
    if (inMill) continue;
    plant(add, fine, i, pickFloat(rng, 2, 4.2), [x, 0, z], pickFrom(rng, ['teal', 'leaf', 'moss', 'petrol'] as const));
  }
  for (const [turn, far, kind] of [
    [0.7, 5.6, 0],
    [1.9, 7.8, 2],
    [2.8, 6.4, 1],
    [4.1, 7.2, 0],
    [5.2, 6, 2],
    [5.9, 8.6, 1],
    [3.4, 9.4, 0],
  ] as const) {
    plant(add, fine, kind, 1.9, [Math.cos(turn) * far * 1.1, 0.4 + (12.5 - far) * 0.3, Math.sin(turn) * far], 'petrol');
  }
  milestone(add, [-1.75, 5.02, -2.35]);
  flock(add, [
    [1.95, 5.02, -2.5, 0.62, 0.25],
    [5.4, 3.12, -4.4, 0.8, -0.5],
    [-5.9, 2.5, -4.6, 0.8, 2.7],
    [-4.4, 3.76, 3.6, 0.8, 3.6],
    ...(fine
      ? ([
          [7.4, 1.86, -5.8, 0.85, 2.9],
          [16.4, 1.9, -1.4, 0.9, 0.4],
          [-22, 1.9, 3, 0.9, 0.2],
        ] as const)
      : []),
  ]);
  for (let i = 0; i < (fine ? 46 : 14); i++) {
    const [turn, far] = [i * 2.399, 1.5 + 1.7 * Math.sqrt((i % 23) / 23) + (i > 22 ? 5 : 0)];
    const high = far < 3.4 ? 5.02 : 3.12;
    const [x, z] = [Math.cos(turn) * far, Math.sin(turn) * far];
    if (Math.abs(x + 1.75) < 0.6 && z < -1.2) continue;
    if (i % 3)
      add(tuft(pickFloat(rng, 0.22, 0.4)), { tone: i % 2 ? 'leaf' : 'moss', yaw: turn, at: [x, high, z], thick: 0.02 });
    else {
      const h = pickFloat(rng, 0.24, 0.42);
      add(box(0.025, h), { tone: 'moss', thick: 0.025, at: [x, high, z] });
      add(bloom(0.1, 0, h), {
        tone: pickFrom(rng, ['gold', 'rose', 'cream'] as const),
        at: [x, high, z + 0.02],
        thick: 0.03,
      });
    }
  }
  const hedge = [
    [0.1, 0.55],
    [0.35, 0.85],
    [0.65, 0.9],
    [0.9, 0.6],
  ] as const;
  for (const [z, tone] of [
    [-13.8, 'petrol'],
    [13.6, 'teal'],
    [-10.6, 'moss'],
  ] as const) {
    add(strip(-34, 34, 0, fine ? 1.7 : 3.4, hedge), { tone, print: 'leaves', at: [0, 0, z] });
  }
  sides(add, fine, 5, ['moss', 'teal', 'indigo'], 'hills');
  hang(add, fine, 61, [
    [-8.5, 14.2, 9, 5.4],
    [9.5, 16, -8, 6.2],
    [-17, 11.6, -7, 5.6],
    [18, 12.6, 9, 5],
    [-6.5, 18.6, -12, 4],
  ]);
};

const GABLES: Gable[] = ['pointed', 'stepped', 'pointed', 'bell', 'hipped', 'pointed', 'spire', 'stepped'];

function terrace(add: Cutter, fine: boolean, rng: () => number, z: number, tones: readonly Tone[], gap: number) {
  let i = Math.floor(rng() * 8);
  for (let x = -WIDE.town; x < WIDE.town; i++) {
    const gable = GABLES[i % GABLES.length];
    const w = gable === 'spire' ? 1.7 : pickFloat(rng, 2.2, 3.2);
    const eaves = gable === 'spire' ? pickFloat(rng, 4.4, 5.6) : pickFloat(rng, 1.95, 3.9);
    const middle = x + w / 2;
    x += w * 0.93 + 0.12;
    if (Math.abs(middle) < gap + w / 2) continue;
    if (!fine && Math.abs(middle) > 26) continue;
    const rise = gable === 'spire' ? 2.6 : w * pickFloat(rng, 0.46, 0.7);
    const yaw = (i % 2 ? 1 : -1) * pickFloat(rng, 0.28, 0.55);
    add(house(gable, w, eaves, rise), {
      tone: tones[i % tones.length],
      print: 'house',
      size: [w, eaves],
      yaw,
      at: [middle, 0, z + pickFloat(rng, -0.4, 0.4)],
    });
  }
}

const town: Build = (add, fine) => {
  const rng = makeRng(0x70a);
  ground(add, 'plum', 'street');
  terrace(add, fine, rng, 12.6, ['petrol', 'plum', 'indigo'], 0);
  terrace(add, fine, rng, 8, ['rose', 'indigo', 'teal', 'plum'], 0);
  terrace(add, fine, rng, 3.6, ['indigo', 'ochre', 'petrol'], 4.4);
  terrace(add, fine, rng, -2.6, ['teal', 'plum', 'rose', 'indigo'], 4.4);
  terrace(add, fine, rng, -7.8, ['plum', 'petrol', 'ochre', 'indigo'], 0);
  terrace(add, fine, rng, -12.4, ['indigo', 'rose', 'petrol'], 0);

  const [half, eaves, rise, deep] = [2.7, 4.3, 2.55, 3.7];
  const slope = Math.hypot(half + 0.3, rise);
  for (const side of [-1, 1]) {
    add(house('pointed', half * 2, eaves, rise), {
      tone: 'rose',
      print: 'house',
      size: [half * 2, eaves],
      yaw: side < 0 ? Math.PI : 0,
      at: [0, 0, side * deep],
    });
    add(box(deep * 2, eaves), {
      tone: 'rose',
      print: 'house',
      size: [deep * 2, eaves + 1],
      yaw: (side * Math.PI) / 2,
      at: [side * half, 0, 0],
    });
    const scallops = [
      [0.1, 0.04],
      [0.5, -0.14],
      [0.9, 0.04],
    ] as const;
    const roof = strip(-deep - 0.35, deep + 0.35, slope, 0.42, scallops);
    add(roof, {
      tone: 'indigo',
      print: 'tiles',
      tilt: Math.PI / 2 - Math.atan2(rise, half + 0.3),
      yaw: (side * Math.PI) / 2,
      at: [side * (half + 0.3), eaves - 0.12, 0],
      thick: 0.12,
    });
  }
  add(
    strip(-deep - 0.35, deep + 0.35, 0, 0.46, [
      [0.1, 0.13],
      [0.3, 0.26],
      [0.7, 0.26],
      [0.9, 0.13],
    ]),
    { tone: 'gold', yaw: Math.PI / 2, at: [0, eaves + rise - 0.3, 0], thick: 0.2 }
  );
  for (const z of [-2.7, 2.9])
    add(box(0.8, 1.9), { tone: 'plum', print: 'stones', thick: 0.7, at: [1.05, eaves + rise - 1.5, z] });

  const [tx, tz, tall, wide] = [-11.4, -5.2, 9.6, 1.5];
  for (const i of [0, 1, 2, 3]) {
    const yaw = (i * Math.PI) / 2;
    const at = (off: number, y: number) => [tx + Math.sin(yaw) * off, y, tz + Math.cos(yaw) * off] as const;
    add(box(wide * 2, tall), { tone: 'ochre', print: 'house', size: [wide * 2, tall], yaw, at: at(wide, 0) });
    add(disc(1.02, 0, 0, fine ? 28 : 14), { tone: 'cream', print: 'dial', yaw, at: at(wide + 0.09, tall - 1.5) });
    add(
      [
        [-wide - 0.3, 0],
        [wide + 0.3, 0],
        [0.04, 4.6],
        [-0.04, 4.6],
      ],
      { tone: 'petrol', print: 'tiles', yaw, tilt: Math.atan2(wide + 0.3, 4.2), at: at(wide + 0.3, tall) }
    );
  }
  for (const [x0, x1, y, z] of [
    [-10, -2.4, 6.5, 1.4],
    [2.4, 12, 6.2, 1.2],
    [4, 16, 5.6, -5.2],
    [-26, -13, 6, 5.6],
    [-7, 5.5, 5.4, -10.2],
  ] as const)
    add(bunting(x1 - x0, 1.1, fine ? 0.62 : 1.1), { tone: x0 < 0 ? 'gold' : 'cream', at: [x0, y, z], thick: 0.03 });
  const top = eaves + rise - 0.06;
  add(cat(0.62), { tone: 'ink', yaw: -0.5, at: [0.06, top, -2.5], thick: 0.16 });
  add(box(0.05, 1.5), { tone: 'ink', thick: 0.05, at: [0, top, -3.7] });
  const vane: Outline = [
    [-0.62, 1.1],
    [-0.36, 1.18],
    [0.3, 1.18],
    [0.3, 1.06],
    [0.62, 1.23],
    [0.3, 1.4],
    [0.3, 1.28],
    [-0.36, 1.28],
    [-0.62, 1.36],
    [-0.5, 1.23],
  ];
  add(vane, { tone: 'gold', yaw: 0.6, at: [0, top, -3.7] });
  sides(add, fine, 17, ['indigo', 'plum', 'indigo'], 'town');
  hang(add, fine, 83, [
    [10.5, 13.6, 8, 5.6],
    [-10, 16.4, -9.5, 6.4],
    [17.5, 11.8, -6, 5],
    [-19, 13, 7, 5.6],
    [7, 19, 13, 4],
  ]);
};

const river: Build = (add, fine) => {
  ground(add, 'water', 'water', -0.5);
  const crest = fine
    ? ([
        [0.05, 0.02],
        [0.5, 0.34],
        [0.78, 0.5],
        [0.72, 0.2],
      ] as const)
    : ([
        [0.05, 0.02],
        [0.72, 0.46],
      ] as const);
  const [from, to] = fine ? [-33, 33] : [-24, 24];
  const rows = [13.4, 11.4, 9.4, 7.2, 5, -4.4, -6.4, -8.6, -10.8, -13].filter((_, i) => fine || i % 2 === 0);
  for (const [i, z] of rows.entries()) {
    const tone: Tone = (['water', 'teal', 'indigo'] as const)[i % 3];
    add(strip(from, to, -0.9, 2.2, crest), {
      tone,
      at: [0, -0.1, z],
      thick: 0.06,
      move: { how: 'slides', rate: i % 2 ? 0.9 : -0.75 },
    });
  }

  add(box(WIDE.ground * 2, 5.4, 0, -2.7), { tone: 'ochre', print: 'stones', tilt: FLAT, thick: 0.3, at: [0, 1.05, 0] });
  for (const side of [-1, 1]) add(box(WIDE.ground * 2, 2), { tone: 'plum', print: 'stones', at: [0, -1, side * 2.5] });
  for (const x of every(-28, 28, fine ? 7 : 14)) {
    add(
      [
        [-0.17, 0],
        [0.17, 0],
        [0.12, 0.5],
        [0.24, 0.62],
        [0.17, 0.78],
        [-0.17, 0.78],
        [-0.24, 0.62],
        [-0.12, 0.5],
      ],
      { tone: 'ink', thick: 0.3, at: [x + 1.6, 1.2, 2.1] }
    );
    const post = [
      [-0.16, 0],
      [0.16, 0],
      [0.05, 0.3],
      [0.05, 2.6],
      [0.3, 2.6],
      [0, 3.5],
      [-0.3, 2.6],
      [-0.05, 2.6],
      [-0.05, 0.3],
    ] as const;
    if (Math.abs(x + 3.5) < 1) continue;
    add(post, { tone: 'ink', at: [x + 3.5, 1.2, -1.9] });
    add(disc(0.26, 0, 2.95, 10), { tone: 'gold', print: 'lit', thick: 0.14, at: [x + 3.5, 1.2, -1.9] });
  }
  for (const [x, w, h, z] of [
    [-4.4, 1, 0.8, 0.9],
    [-5.2, 0.8, 1.3, 0.2],
    [5.4, 1.1, 0.9, 0.6],
    [11.6, 1, 1.1, -0.4],
  ] as const)
    add(box(w, h), { tone: 'rose', print: 'stripes', size: [w, 0], thick: w * 0.8, yaw: 0.3, at: [x, 1.2, z] });

  for (const [x, z, big, tone] of [
    [7.5, 8.4, 1.1, 'cream'],
    [-9.5, 10.4, 0.9, 'rose'],
    [6, -7.6, 1, 'gold'],
    [22, -9.6, 1.2, 'cream'],
    [-25, 6, 1.2, 'cream'],
  ] as const) {
    const sway = { how: 'sways', round: [x, -1, 0], rate: 1.6 } as const;
    const scaled = (shape: Outline): Outline => shape.map(([px, py]) => [px * big, py * big] as const);
    const hull: Outline = [
      [-1.7, 0.55],
      [-1.2, -0.3],
      [1.2, -0.3],
      [1.9, 0.75],
      [1.5, 0.5],
    ];
    for (const off of [-0.32, 0.32]) add(scaled(hull), { tone: 'ink', at: [x, 0.2, z + off], move: sway });
    add(
      scaled([
        [-0.05, 0],
        [0.05, 0],
        [0.05, 4.4],
        [-0.05, 4.4],
      ]),
      { tone: 'ink', at: [x, 0.3, z], move: sway }
    );
    add(
      scaled([
        [0.12, 0.7],
        [1.55, 0.85],
        [1.1, 2.1],
        [0.12, 4.1],
      ]),
      { tone, at: [x, 0.3, z + 0.06], move: sway }
    );
    add(
      scaled([
        [-0.12, 0.7],
        [-0.12, 3.6],
        [-0.9, 2],
        [-1.35, 0.8],
      ]),
      { tone, at: [x, 0.3, z - 0.06], move: sway }
    );
  }

  milestone(add, [-1.9, 1.2, -1.5]);
  add(chain(fine ? 6 : 4, 1.15), { tone: 'rose', yaw: -0.24, at: [2.6, 1.2, -1.4], thick: 0.04 });
  add(chain(5, 1.05), { tone: 'gold', yaw: 0.3, at: [-13.2, 0.98, -3.6], thick: 0.04 });
  for (const [x, y, z, w] of [
    [-3.2, 9.5, -5, 1.2],
    [2.6, 11, -8.5, 1],
    [5.2, 8.4, 5, 1.1],
    [-6.4, 10.6, 7.6, 1.2],
    [12, 9, -11, 1.3],
  ] as const) {
    const sway = { how: 'sways', round: [x, y + 9, z], rate: 1.3 } as const;
    add(gull(w), { tone: 'cream', yaw: 0.35 * Math.sin(x * 3), at: [x, y, z], move: sway, thick: 0.04 });
    thread(add, 0.02, [x, y + 0.05 * w, z], sway);
  }

  const arches = [-10.6, -6.2, 6.2, 10.6].map((x) => {
    const [r, foot] = [1.7, -0.9];
    return [[x + r, foot], ...disc(r, x, 0.9, 16).slice(0, 9), [x - r, foot]] as Outline;
  });
  const deck: Outline = [
    [-15, -1],
    [15, -1],
    [15, 3.1],
    [6, 3.9],
    [0, 4.2],
    [-6, 3.9],
    [-15, 3.1],
  ];
  for (const x of [-30.8, -28.4])
    add(deck, { tone: 'plum', print: 'stones', holes: arches, yaw: Math.PI / 2, at: [x, 0, 0] });
  add(box(2.6, 30, 0, -15), { tone: 'ochre', tilt: FLAT, thick: 0.1, at: [-29.6, 3.1, 0] });

  fair(add, fine);
  sides(add, fine, 31, ['petrol', 'plum', 'indigo'], 'town');
  hang(add, fine, 97, [
    [-9.5, 13.4, 10, 5.8],
    [10, 16.2, 9, 5],
    [8.6, 14.4, -10.5, 5.6],
    [-18.5, 15.6, -4, 6],
    [20, 12.4, 2, 5.4],
  ]);
};

function fair(add: Cutter, fine: boolean) {
  const [x, z, r, hub] = [-13.5, -8.4, 5.1, 7.3];
  add(contour(8.6, 71, fine ? 36 : 16, 1), { tone: 'teal', tilt: FLAT, thick: 0.7, at: [x, 0.35, z] });
  add(contour(8, 71, fine ? 36 : 16, 1), { tone: 'leaf', tilt: FLAT, thick: 0.3, at: [x, 0.85, z] });
  const many = 10;
  const sector = (i: number): Outline => {
    const [a, b] = [((i + 0.06) / many) * Math.PI * 2, ((i + 0.94) / many) * Math.PI * 2];
    const steps = fine ? 3 : 1;
    const rim = Array.from({ length: steps + 1 }, (_, k) => {
      const turn = a + ((b - a) * k) / steps;
      return [Math.cos(turn) * r * 0.93, Math.sin(turn) * r * 0.93] as const;
    });
    const near = [b - 0.12, a + 0.12].map((turn) => [Math.cos(turn) * 0.9, Math.sin(turn) * 0.9] as const);
    return [...rim, ...near];
  };
  const holes = Array.from({ length: many }, (_, i) => sector(i));
  for (const off of [-0.5, 0.5]) {
    add(disc(r, 0, 0, fine ? 40 : 20), {
      tone: off < 0 ? 'gold' : 'rose',
      holes,
      at: [x, hub, z + off],
      move: { how: 'turns', rate: 0.32 },
    });
    add(
      [
        [-2.3, 0],
        [-1.8, 0],
        [0, hub - 1.4],
        [1.8, 0],
        [2.3, 0],
        [0.16, hub - 0.6],
        [-0.16, hub - 0.6],
      ],
      { tone: 'ink', at: [x, 0.95, z + off * 1.6] }
    );
  }
  for (let i = 0; i < many; i++) {
    const car: Outline = [
      [-0.5, -0.45],
      [-0.38, -0.95],
      [0.38, -0.95],
      [0.5, -0.45],
      [0.06, -0.4],
      [0.06, 0.05],
      [-0.06, 0.05],
      [-0.06, -0.4],
    ];
    add(car, {
      tone: i % 2 ? 'gold' : 'rose',
      print: i % 2 ? 'lit' : 'plain',
      thick: 0.6,
      size: [(i / many) * Math.PI * 2, r * 0.97],
      at: [x, hub, z],
      move: { how: 'orbits', rate: 0.32 },
    });
  }
  for (const [dx, dz, w, h, tone] of [
    [-5, 3, 3, 2.6, 'rose'],
    [4.9, 2.6, 2.6, 2.3, 'teal'],
    [1.4, 5.2, 2.2, 1.9, 'ochre'],
    [-3.6, -4.6, 2.6, 2.2, 'plum'],
  ] as const) {
    const tent: Outline = [
      [-w / 2, 0],
      [w / 2, 0],
      [w * 0.46, h * 0.5],
      [w * 0.55, h * 0.5],
      [0.05, h],
      [0.05, h * 1.12],
      [0.5, h * 1.2],
      [0.05, h * 1.28],
      [-0.05, h * 1.28],
      [-0.05, h],
      [-w * 0.55, h * 0.5],
      [-w * 0.46, h * 0.5],
    ];
    for (const yaw of [0.4, 0.4 + Math.PI / 2])
      add(tent, { tone, print: 'stripes', size: [w, 0], yaw, at: [x + dx, 1, z + dz] });
  }
}

interface Land {
  parts: THREE.Mesh[];
  grow: (ms: number) => boolean;
  surround: (eye: THREE.Vector3, look: THREE.Vector3 | null) => void;
}

const NOWHERE = [0, 1, 0];

function* cutOut(meshes: readonly THREE.Mesh[], fine: boolean): Generator<undefined, void> {
  for (const [kind, build] of [country, town, river].entries()) {
    const sheets: [Outline, Cut][] = [];
    build((outline, how) => sheets.push([outline, how]), fine);
    yield;
    const pieces: Piece[] = [];
    for (const [outline, how] of sheets) {
      pieces.push(cut(outline, how));
      yield;
    }
    const stage = copies(assembled(pieces, CUT_CORNERS), STAGE, MOST, () => ({ stage: NOWHERE }));
    stage.instanceCount = 0;
    meshes[kind].geometry = stage;
    meshes[kind].visible = true;
    yield;
  }
}

export function createLand(skin: Skin, fine: boolean): Land {
  const parts = [country, town, river].map(() => prop(new THREE.InstancedBufferGeometry(), skin));
  for (const part of parts) part.visible = false;
  const work = cutOut(parts, fine);
  let whole = false;
  return {
    parts,
    grow(ms) {
      const until = performance.now() + ms;
      while (!whole && performance.now() < until) whole = work.next().done ?? false;
      return whole;
    },
    surround(eye, look) {
      const nearest = Math.round(-eye.z / STAGE_LONG);
      const forward = look ? -look.z : 0;
      const off = (k: number) => k * STAGE_LONG + eye.z;
      const seen: number[] = [];
      for (let k = nearest - REACH; look && k <= nearest + REACH; k++) {
        const behind = Math.abs(forward) > 0.8 && off(k) * Math.sign(forward) < -HALF;
        if (!behind && Math.abs(off(k)) < SIGHT + HALF) seen.push(k);
      }
      seen.sort((a, b) => Math.abs(off(a)) - Math.abs(off(b))).splice(MOST);
      for (const [kind, { geometry }] of parts.entries()) {
        if (!(geometry instanceof THREE.InstancedBufferGeometry) || !geometry.hasAttribute('stage')) continue;
        const slots = geometry.getAttribute('stage');
        let next = 0;
        for (const k of seen) {
          if (THREE.MathUtils.euclideanModulo(k - 1, parts.length) !== kind) continue;
          const again = Math.floor((k - 1) / parts.length);
          slots.setXYZ(
            next,
            -k * STAGE_LONG,
            again % 2 ? -1 : 1,
            (THREE.MathUtils.euclideanModulo(again, 7) * 0.37) % 1
          );
          next += 1;
        }
        slots.needsUpdate = true;
        geometry.instanceCount = next;
      }
    },
  };
}
