import * as THREE from 'three';
import { lyingBook } from './book-props';
import { darker, WHOLE } from './court-kit';
import { DISC, DRUM, FINE_RING, RING, within } from './front-shapes';
import { BALL, PEA } from './goods-shapes';
import { lathed, type Profile } from './lathe';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
import { pickFloat, pickFrom } from './rng';
import { bevelled, turned } from './street-furniture';
import { BULB, DOME, lit, type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';
import { lantern } from './street-props';
import type { Trade } from './wizard-art';
import { besom, lay } from './wizard-besoms';
import { CASK_BOARDS, CASK_HOOPS } from './wizard-cask';
import { glazed, spun } from './wizard-lathe';
import { perchedOwl } from './wizard-owls';

type Rng = () => number;

export const IRON = 0x1d1b22;
const BRASS = 0xb88a3c;
const TIMBER = [0x8a5c38, 0x74492c, 0x9a6c42];
const FLAME = lit(0xffb659, 2.1);

const POT_SIDE = [
  [0.12, 0.1],
  [0.42, 0.22],
  [0.5, 0.5],
  [0.44, 0.74],
  [0.4, 0.8],
  [0.48, 0.88],
  [0.4, 0.86],
  [0.36, 0.72],
] as const;
const POT = lathed(POT_SIDE, 12);
const CAST_POT = lathed(
  [
    [0, 0.08],
    [0.16, 0.1],
    [0.3, 0.15],
    [0.42, 0.25],
    [0.485, 0.38],
    [0.5, 0.5],
    [0.485, 0.62],
    [0.445, 0.73],
    [0.41, 0.79],
    [0.41, 0.82],
    [0.47, 0.865],
    [0.48, 0.89],
    [0.455, 0.9],
    [0.4, 0.87],
    [0.37, 0.78],
    [0.36, 0.7],
  ],
  20
);
const CASK = lathed(
  [
    [0.36, 0],
    [0.46, 0.3],
    [0.46, 0.6],
    [0.36, 0.9],
    [0, 0.88],
  ],
  10
);
const HOOP = new THREE.TorusGeometry(1, 0.02, 4, 20);
const SCROLL = new THREE.TorusGeometry(1, 0.09, 3, 10);
const BRUSH = lathed(
  [
    [0.02, 0],
    [0.12, 0.12],
    [0.11, 0.34],
    [0.05, 0.52],
    [0.03, 0.56],
  ],
  7
);

const LANTERN_CAP: Profile = [
  [0.128, 0],
  [0.132, 0.008],
  [0.1, 0.035],
  [0.052, 0.075],
  [0.036, 0.085],
  [0.042, 0.1],
  [0.028, 0.118],
  [0.001, 0.125],
];
const LANTERN_FOOT: Profile = [
  [0.001, -0.02],
  [0.018, -0.014],
  [0.024, 0],
  [0.06, 0.012],
  [0.114, 0.026],
  [0.114, 0.042],
  [0.001, 0.044],
];

const shapeOf = (sides: number) => ({
  hood: spun(
    [
      [0, 0],
      [0.13, 0],
      [0.045, 0.082],
      [0, 0.125],
    ],
    sides
  ),
  tray: spun(
    [
      [0, -0.02],
      [0.112, 0.014],
      [0.1, 0.036],
    ],
    sides
  ),
  chimney: glazed(
    [
      [0, 0],
      [0.9, 0],
      [1, 0.34],
      [0.94, 1],
    ],
    sides,
    (up, turn) => new THREE.Color().setScalar((up < 0.5 ? 1.24 : 0.62) * (0.9 + 0.12 * Math.cos(turn * 3)))
  ),
});
const HUNG = shapeOf(6);
const PLAIN_HOOD = spun(
  [
    [0, 0],
    [0.13, 0],
    [0, 0.12],
  ],
  4
);
const PLAIN_CHIMNEY = spun(
  [
    [0, 0],
    [0.9, 0],
    [1, 1],
  ],
  4
);

export function glassLantern(
  kit: StreetKit,
  [x, y, z]: Point,
  tint: number,
  size = 1,
  near = kit.fine && kit.seenFrom(x, y, z) === 0
) {
  kit.rod('trim', IRON, [x, y, z], [x, y - 0.16 * size, z], 0.008);
  if (!near) {
    const foot = y - 0.51 * size;
    const glass: Point = [0.095 * size, 0.25 * size, 0.095 * size];
    kit.shape(kit.fine ? HUNG.chimney : PLAIN_CHIMNEY, 'glow', lit(tint, 1.7), [x, foot + 0.03 * size, z], glass);
    kit.shape(kit.fine ? HUNG.hood : PLAIN_HOOD, 'trim', IRON, [x, foot + 0.27 * size, z], [size, size, size]);
    if (kit.fine) kit.shape(HUNG.tray, 'trim', IRON, [x, foot, z], [size, size, size]);
    return;
  }
  const [foot, tall, r] = [y - 0.54 * size, 0.25 * size, 0.09 * size];
  const whole: Point = [size, size, size];
  kit.shape(turned('lantern cap', LANTERN_CAP, 6), 'iron', IRON, [x, foot + tall + 0.042 * size, z], whole);
  kit.shape(turned('lantern foot', LANTERN_FOOT, 6), 'iron', IRON, [x, foot, z], whole);
  kit.shape(HOOP, 'iron', IRON, [x, y - 0.14 * size, z], [0.03 * size, 0.03 * size, 0.2 * size]);
  const [low, high] = [lit(tint, 2), lit(tint, 0.6)];
  const base = foot + 0.042 * size;
  const wide = 2 * r * Math.tan(Math.PI / 6);
  for (let i = 0; i < 6; i++)
    kit.at(x, base, z, (i * Math.PI) / 3 + Math.PI / 6, () => {
      kit.sheet('glow', low, [-wide / 2, 0, r], [wide, 0, 0], [0, tall, 0], high);
      kit.shape(BULB, 'glow', lit(0xfff1cc, 2.7), [0, tall * 0.36, r + 0.001], [0.011 * size, 0.034 * size, 0.002]);
      kit.rod('iron', IRON, [wide / 2, 0, r], [wide / 2, tall, r], 0.006 * size);
    });
}

const CLOSE = 19;

const standing = (kit: StreetKit, [x, y, z]: Point, draw: (kit: StreetKit, close: boolean) => void) =>
  kit.at(x, y, z, 0, () => (!kit.fine || within(kit, CLOSE) ? draw(kit, kit.fine) : onApproach(kit, draw)));

export function cauldron(kit: StreetKit, at: Point, size: number, metal: Shade) {
  standing(kit, at, (own, close) => pot(own, size, metal, close));
}

function pot(kit: StreetKit, size: number, metal: Shade, close: boolean) {
  const [x, y, z] = [0, 0, 0];
  kit.shape(close ? CAST_POT : POT, close ? 'iron' : 'solid', metal, [x, y, z], [size, size, size]);
  kit.shape(DISC, 'trim', 0x0b0a10, [x, y + size * 0.74, z], [size * 0.38, size * 0.38, 1], [-Math.PI / 2, 0, 0]);
  if (!kit.fine) return;
  for (const side of [-1, 1])
    kit.shape(
      RING,
      close ? 'iron' : 'trim',
      metal,
      [x + side * size * 0.5, y + size * 0.62, z],
      [size * 0.11, size * 0.11, size * 0.2]
    );
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.1 + 0.5;
    const [dx, dz] = [Math.cos(angle) * size * 0.3, Math.sin(angle) * size * 0.3];
    if (close)
      kit.shape(
        turned('pot leg', POT_LEG, 8),
        'iron',
        metal,
        [x + dx * 1.24, y, z + dz * 1.24],
        [size, size, size],
        [-Math.sin(angle) * 0.24, 0, Math.cos(angle) * 0.24]
      );
    else kit.rod('trim', metal, [x + dx, y + size * 0.24, z + dz], [x + dx * 1.2, y, z + dz * 1.2], size * 0.045);
  }
}

const POT_LEG: Profile = [
  [0.001, 0],
  [0.05, 0.002],
  [0.058, 0.03],
  [0.034, 0.075],
  [0.036, 0.15],
  [0.056, 0.28],
  [0.05, 0.33],
];

export function cask(kit: StreetKit, at: Point, size: number, wood: Shade) {
  const turn: Point = [0, at[0] * 7 + at[2] * 3, 0];
  standing(kit, at, (own, close) => {
    if (close) {
      own.shape(CASK_BOARDS, 'solid', wood, [0, 0, 0], [size, size, size], turn);
      own.shape(CASK_HOOPS, 'iron', 0x3a3638, [0, 0, 0], [size, size, size], turn);
      return;
    }
    own.shape(CASK, 'solid', wood, [0, 0, 0], [size, size, size]);
    for (const [y, r] of [
      [0.13, 0.415],
      [0.72, 0.43],
    ])
      own.shape(DRUM, 'trim', IRON, [0, y * size, 0], [r * size, 0.06 * size, r * size]);
  });
}

function slatted(kit: StreetKit, size: number, colour: Shade, open: boolean) {
  const [half, tall, thick] = [size / 2, size * 0.8, 0.016];
  const each = tall / 3;
  const tone = (i: number) => darker(colour, 0.82 + ((i * 5) % 7) * 0.05);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const corner = half - thick - 0.018;
      kit.slab('solid', darker(colour, 0.7), [x * corner, tall / 2, z * corner], [0.036, tall - 0.008, 0.036]);
    }
  for (let turn = 0; turn < 4; turn++)
    kit.at(0, 0, 0, (turn * Math.PI) / 2, () => {
      const wide = turn % 2 ? size - thick * 2 : size;
      const out = half - thick / 2;
      for (let i = 0; i < 3; i++)
        kit.slab('solid', tone(turn * 3 + i), [0, (i + 0.5) * each, out], [wide, each - 0.013, thick]);
      if (turn % 2) return;
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++)
          kit.slab('iron', 0x4a464c, [side * (half - 0.034), (i + 0.5) * each, half], [0.012, 0.012, 0.006]);
    });
  if (open) {
    kit.shape(DOME, 'solid', 0xc9a860, [0, tall * 0.62, 0], [half * 0.93, tall * 0.3, half * 0.93]);
    kit.slab('solid', 0xa98a4a, [0, tall * 0.58, 0], [size - thick * 2, tall * 0.1, size - thick * 2]);
    return;
  }
  for (let i = 0; i < 4; i++)
    kit.slab(
      'solid',
      tone(i * 3 + 1),
      [0, tall + thick / 2, ((i + 0.5) / 4 - 0.5) * size],
      [size + 0.014, thick, size / 4 - 0.008]
    );
}

export function crate(
  kit: StreetKit,
  planks: UvRect,
  [x, y, z]: Point,
  size: number,
  turn: number,
  colour: Shade,
  open = false
) {
  kit.at(x, y, z, turn, () => {
    if (kit.fine && kit.seenFrom(0, 0, 0) === 0) {
      slatted(kit, size, colour, open);
      return;
    }
    const half = size / 2;
    for (const yaw of [0, Math.PI / 2, -Math.PI / 2, Math.PI])
      kit.at(0, 0, 0, yaw, () =>
        kit.sheet('cutout', colour, [-half, 0, half], [size, 0, 0], [0, size * 0.8, 0], colour, planks)
      );
    kit.sheet('cutout', tinted(0xffffff, 1.1), [-half, size * 0.8, half], [size, 0, 0], [0, 0, -size], colour, planks);
    if (!kit.fine) return;
    for (const side of [-1, 1])
      kit.box('trim', tinted(0x7a5030, 0.8), [side * (half - 0.03), 0, half], [0.07, size * 0.8, 0.03]);
  });
}

export function broom(kit: StreetKit, x: number, z: number, lean: number, wood: Shade) {
  if (kit.fine && kit.seenFrom(x, 0, z) === 0) {
    const shape = besom({ wood: shade(wood).getHex(), straw: 0xa97a38, tie: 0x7a2436 });
    lay(kit, shape, [x, 0, z], [x + lean, 1.56, z - 0.16], x * 9);
    return;
  }
  const top: Point = [x + lean, 1.5, z - 0.16];
  kit.rod('trim', wood, [x, 0.4, z], top, 0.018);
  kit.shape(BRUSH, 'trim', 0xa97a38, [x, 0, z], [1, 1, 1]);
  kit.box('trim', 0x5a2030, [x, 0.43, z], [0.11, 0.035, 0.11]);
}

const CAGE_BASE: Profile = [
  [0, 0],
  [0.42, 0],
  [0.43, 0.05],
  [0.405, 0.072],
  [0, 0.05],
];
const [NEAR_BASE, FAR_BASE] = [spun(CAGE_BASE, 18), spun(CAGE_BASE, 7)];
const BENDS = [0, 0.42, 0.78, 1];

export function birdCage(
  kit: StreetKit,
  [x, y, z]: Point,
  size: number,
  bird: Shade,
  near = kit.fine && kit.seenFrom(x, y, z) === 0
) {
  const close = near || (kit.fine && within(kit, CLOSE));
  const layer = close ? 'iron' : 'trim';
  const [ribs, steps] = close ? [12, BENDS] : [kit.fine ? 9 : 6, [0, 0.72, 1]];
  const gauge = size * (close ? 0.0075 : 0.013);
  kit.shape(close ? NEAR_BASE : FAR_BASE, layer, BRASS, [x, y, z], [size, size, size]);
  for (let i = 0; i < ribs; i++) {
    const angle = (i / ribs) * Math.PI * 2;
    const bend = (rise: number): Point => {
      const out = size * 0.4 * Math.sqrt(1 - rise * rise);
      return [x + Math.cos(angle) * out, y + size * (0.72 + 0.28 * rise), z + Math.sin(angle) * out];
    };
    const [fx, , fz] = bend(0);
    kit.rod(layer, BRASS, [fx, y + size * 0.06, fz], bend(0), gauge);
    for (let k = 1; k < steps.length; k++) kit.rod(layer, BRASS, bend(steps[k - 1]), bend(steps[k]), gauge);
  }
  if (close) {
    for (const up of [0.36, 0.72])
      kit.shape(HOOP, layer, BRASS, [x, y + size * up, z], [size * 0.4, size * 0.4, size * 0.4], [Math.PI / 2, 0, 0]);
    kit.shape(PEA, layer, BRASS, [x, y + size * 1.005, z], [size * 0.04, size * 0.026, size * 0.04]);
    kit.shape(RING, layer, BRASS, [x, y + size * 1.07, z], [size * 0.05, size * 0.05, size * 0.12]);
    kit.rod('trim', 0x6b4426, [x - size * 0.39, y + size * 0.2, z], [x + size * 0.39, y + size * 0.2, z], size * 0.014);
  }
  const feathers = bird instanceof THREE.Color ? bird.getHex() : bird;
  const [hour, foot] = [Math.abs(Math.sin(x * 12.9 + z * 7.7)), y + size * (close ? 0.205 : 0.05)];
  perchedOwl(
    kit,
    [x, foot, z - size * 0.02],
    0.5 - hour,
    { feathers, tufts: hour > 0.5, asleep: hour < 0.2, look: (hour - 0.5) * 1.3, tall: size * (close ? 0.55 : 0.6) },
    close
  );
}

const COVERS = [0x7a2430, 0x2e5a4c, 0x8a6428, 0x33406e, 0x5c2f5e, 0xc9b48a, 0x3a2a24];

export function bookPile(
  kit: StreetKit,
  rng: Rng,
  [x, y, z]: Point,
  count: number,
  near = kit.fine && within(kit, CLOSE)
) {
  let at = y;
  for (let i = 0; i < count; i++) {
    const thick = pickFloat(rng, 0.035, 0.075);
    const [w, d] = [pickFloat(rng, 0.24, 0.34), pickFloat(rng, 0.18, 0.25)];
    const [dx, turn, cover] = [pickFloat(rng, -0.03, 0.03), pickFloat(rng, -0.5, 0.5), pickFrom(rng, COVERS)];
    if (near) lyingBook(kit, [x + dx, at, z], turn, [w, thick - 0.001, d], cover);
    else
      kit.at(x + dx, at, z, turn, () => {
        kit.box('trim', cover, [0, 0, 0], [w, thick, d]);
        kit.box('trim', 0xe6d8b4, [0, thick * 0.18, 0.004], [w * 0.94, thick * 0.64, d]);
      });
    at += thick;
  }
}

/** Must stay within 0.7 m of the wall, clear of the people walking by. */
export function pavementGoods(kit: StreetKit, rng: Rng, trade: Trade, x: number, planks: UvRect) {
  const wood = pickFrom(rng, TIMBER);
  if (trade === 'cauldrons') {
    const metals = [0x2a2730, 0x8a4c2a, 0x3a3844, 0x6e6a70];
    const [a, b, c] = [0, 1, 2].map(() => pickFrom(rng, metals));
    cauldron(kit, [x - 0.3, 0.05, 0.36], 0.6, a);
    cauldron(kit, [x + 0.28, 0.05, 0.3], 0.5, b);
    cauldron(kit, [x - 0.06, 0.52, 0.3], 0.42, c);
    return;
  }
  if (trade === 'brooms') {
    cask(kit, [x, 0.05, 0.36], 0.62, wood);
    for (let i = 0; i < 5; i++)
      broom(kit, x - 0.75 + i * 0.13, 0.22, pickFloat(rng, -0.12, 0.12), pickFrom(rng, TIMBER));
    return;
  }
  if (trade === 'books') {
    trestle(kit, [x, 0.05, 0.36], wood);
    for (const dx of [-0.42, -0.02, 0.4]) bookPile(kit, rng, [x + dx, 0.67, 0.36], 3 + Math.floor(rng() * 5));
    bookPile(kit, rng, [x - 0.85, 0.05, 0.32], 7);
    return;
  }
  if (trade === 'cages') {
    crate(kit, planks, [x, 0.05, 0.36], 0.62, 0.1, wood);
    birdCage(kit, [x, 0.55, 0.36], 0.66, 0xefe6d2);
    birdCage(kit, [x + 0.66, 0.05, 0.34], 0.55, 0x4a3a34);
    return;
  }
  crate(kit, planks, [x - 0.28, 0.05, 0.36], 0.58, pickFloat(rng, -0.2, 0.2), wood);
  cask(kit, [x + 0.38, 0.05, 0.34], 0.72, pickFrom(rng, TIMBER));
  crate(kit, planks, [x - 0.24, 0.53, 0.32], 0.42, pickFloat(rng, -0.5, 0.5), wood, true);
  const kind = Math.floor(rng() * FRUIT.length);
  for (let i = 0; i < 9; i++) {
    const [turn, out] = [i * 2.4, i ? 0.07 + (i % 2) * 0.065 : 0];
    fruit(kit, kind, [x - 0.24 + Math.cos(turn) * out, 0.79 - out * 0.32, 0.32 + Math.sin(turn) * out], i);
  }
}

function trestle(kit: StreetKit, [x, y, z]: Point, wood: Shade) {
  kit.shape(bevelled(1.24, 0.045, 0.5, 0.01), 'solid', wood, [x, y + 0.597, z], WHOLE);
  for (const side of [-0.46, 0.46]) {
    for (const way of [-1, 1])
      kit.slab(
        'solid',
        darker(wood, 0.78),
        [x + side, y + 0.29, z + way * 0.12],
        [0.05, 0.62, 0.045],
        [way * -0.24, 0, 0]
      );
    kit.slab('solid', darker(wood, 0.7), [x + side, y + 0.24, z], [0.03, 0.045, 0.3]);
  }
}

const FRUIT = [
  {
    colour: 0xb5402f,
    blush: 0xd9a03c,
    wide: 0.055,
    skin: [
      [0, 0.2],
      [0.3, 0.04],
      [0.7, 0.14],
      [0.95, 0.52],
      [1, 0.95],
      [0.86, 1.4],
      [0.5, 1.66],
      [0.2, 1.62],
      [0, 1.44],
    ],
  },
  {
    colour: 0x8d9a3e,
    blush: 0xc98a3a,
    wide: 0.05,
    skin: [
      [0, 0.06],
      [0.5, 0.03],
      [0.88, 0.3],
      [1, 0.76],
      [0.84, 1.28],
      [0.52, 1.76],
      [0.37, 2.16],
      [0.2, 2.4],
      [0, 2.44],
    ],
  },
  {
    colour: 0xd9802c,
    blush: 0xe8a23c,
    wide: 0.056,
    skin: [
      [0, 0.1],
      [0.5, 0.06],
      [0.88, 0.36],
      [1, 0.88],
      [0.9, 1.36],
      [0.52, 1.74],
      [0.14, 1.82],
      [0, 1.76],
    ],
  },
].map(({ colour, blush, wide, skin }) => ({
  wide,
  tall: skin[skin.length - 1][1],
  shape: glazed(
    skin.map(([r, y]) => [r, y] as const),
    8,
    (up, turn) =>
      new THREE.Color(colour).lerp(new THREE.Color(blush), 0.5 + 0.5 * Math.sin(turn + 0.8) * (0.4 + up * 0.6))
  ),
}));

function fruit(kit: StreetKit, kind: number, [x, y, z]: Point, i: number) {
  const { shape, wide, tall } = FRUIT[kind];
  const tilt: Point = [0.35 * Math.sin(i * 2.4), i * 1.7, 0.35 * Math.cos(i * 1.9)];
  const frame = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(x, y, z);
  kit.within(frame, () => {
    kit.shape(shape, 'solid', 0xffffff, [0, 0, 0], [wide, wide, wide]);
    kit.rod('solid', 0x4a3a22, [0, (tall - 0.06) * wide, 0], [0.012, (tall + 0.5) * wide, 0.004], 0.0035);
  });
}

const squared = (made: THREE.BufferGeometry) => made.rotateY(Math.PI / 4);
const COACH = {
  hood: squared(
    spun(
      [
        [0, 0],
        [0.13, 0],
        [0.056, 0.07],
        [0.062, 0.105],
        [0, 0.15],
      ],
      4
    )
  ),
  foot: squared(
    spun(
      [
        [0, -0.05],
        [0.022, -0.036],
        [0.09, 0.008],
        [0.09, 0.03],
      ],
      4
    )
  ),
  glass: squared(
    glazed(
      [
        [0, 0],
        [0.72, 0],
        [0.86, 0.45],
        [1, 1],
      ],
      4,
      (up) => new THREE.Color().setScalar(up < 0.6 ? 1.2 : 0.6)
    )
  ),
  scroll: new THREE.TorusGeometry(1, 0.1, 3, 9, Math.PI * 1.5),
} as const;

export function wallLantern(kit: StreetKit, x: number, y: number, out = 0.42) {
  const foot = y - 0.4;
  kit.light({ colour: 0xffb566, intensity: 0.16, reach: 5 }, [x, y - 0.27, out]);
  kit.rod('trim', IRON, [x, y, 0], [x, y, out + 0.03], 0.016);
  kit.shape(COACH.glass, 'glow', FLAME, [x, foot + 0.02, out], [0.1, 0.24, 0.1]);
  kit.shape(COACH.hood, 'trim', IRON, [x, foot + 0.252, out], WHOLE);
  if (!kit.fine) return;
  kit.rod('trim', IRON, [x, y, out], [x, y - 0.06, out], 0.01);
  kit.shape(COACH.foot, 'trim', IRON, [x, foot, out], WHOLE);
  for (let k = 0; k < 4; k++) {
    const turn = (k + 0.5) * (Math.PI / 2);
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)];
    kit.rod(
      'trim',
      IRON,
      [x + dx * 0.078, foot + 0.02, out + dz * 0.078],
      [x + dx * 0.104, foot + 0.26, out + dz * 0.104],
      0.008
    );
  }
  kit.slab('trim', IRON, [x, y - 0.13, 0.012], [0.07, 0.42, 0.024]);
  const curl = Math.min(0.13, out * 0.32);
  kit.shape(COACH.scroll, 'trim', IRON, [x, y - curl, curl + 0.03], [curl, curl, curl], [0, -Math.PI / 2, 0.3]);
}

export function streetLantern(kit: StreetKit, near: boolean) {
  lantern(kit, IRON, FLAME, near);
  if (!near || !kit.fine) return;
  for (const side of [-1, 1]) {
    kit.shape(SCROLL, 'trim', IRON, [side * 0.24, 3.12, 0], [0.13, 0.13, 0.16]);
    kit.shape(SCROLL, 'trim', IRON, [side * 0.13, 2.9, 0], [0.07, 0.07, 0.14]);
    kit.shape(PEA, 'trim', BRASS, [side * 0.38, 3.28, 0], [0.036, 0.06, 0.036]);
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    kit.rod('trim', IRON, [Math.sin(angle) * 0.22, 4.22, Math.cos(angle) * 0.22], [0, 4.44, 0], 0.014);
  }
}

const PLUMES = glazed(
  [
    [0, 0],
    [0.55, 0.08],
    [0.95, 0.4],
    [0.9, 0.7],
    [0.5, 0.94],
    [0, 1],
  ],
  7,
  (up, turn) => new THREE.Color().setScalar(0.85 + 0.35 * Math.max(0, Math.sin(up * 24)) + 0.3 * Math.cos(turn))
);

export function raven(kit: StreetKit, [x, y, z]: Point, turn: number) {
  const [feather, sheen, bill] = [0x1b1924, 0x2b2940, 0x3a3640];
  kit.at(x, y, z, turn, () => {
    kit.shape(PLUMES, 'trim', feather, [0, 0.085, -0.13], [0.082, 0.33, 0.092], [1.05, 0, 0]);
    kit.shape(PLUMES, 'trim', sheen, [0, 0.21, 0.075], [0.056, 0.13, 0.058], [0.35, 0, 0]);
    kit.shape(PLUMES, 'trim', bill, [0, 0.291, 0.13], [0.016, 0.1, 0.02], [1.75, 0, 0]);
    for (const side of [-1, 1]) {
      kit.shape(PLUMES, 'trim', sheen, [side * 0.062, 0.24, 0.06], [0.03, 0.4, 0.075], [-2.02, side * 0.06, 0]);
      kit.shape(BULB, 'trim', 0xd8d2c4, [side * 0.043, 0.292, 0.13], [0.009, 0.009, 0.009]);
      kit.rod('trim', bill, [side * 0.035, 0, 0.03], [side * 0.03, 0.11, 0], 0.008);
      for (const toe of [-0.5, 0.5])
        kit.rod('trim', bill, [side * 0.035, 0.006, 0.02], [side * 0.035 + toe * 0.04, 0.004, 0.075], 0.006);
    }
    for (const fan of [-1, 0, 1])
      kit.slab('trim', feather, [fan * 0.018, 0.062, -0.24], [0.036, 0.01, 0.2], [-0.32, fan * 0.13, 0]);
  });
}

const FINGER_POST: Profile = [
  [0.21, 0],
  [0.21, 0.05],
  [0.17, 0.08],
  [0.13, 0.12],
  [0.125, 0.4],
  [0.15, 0.43],
  [0.15, 0.47],
  [0.1, 0.52],
  [0.07, 0.6],
  [0.058, 1.4],
  [0.085, 1.42],
  [0.085, 1.46],
  [0.055, 1.49],
  [0.05, 2.72],
  [0.08, 2.75],
  [0.08, 2.79],
  [0.03, 2.86],
  [0.001, 2.9],
];

function wroughtPost(kit: StreetKit, perch: number) {
  const iron = 0x232029;
  kit.shape(turned('finger post', FINGER_POST, 20), 'iron', iron, [0, 0, 0], [1, 1, 1]);
  const rib = bevelled(0.022, 0.24, 0.02, 0.006);
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2;
    kit.shape(rib, 'iron', iron, [Math.sin(turn) * 0.126, 0.26, Math.cos(turn) * 0.126], [1, 1, 1], [0, turn, 0]);
  }
  for (const [y, r] of [
    [0.45, 0.153],
    [1.44, 0.087],
    [2.77, 0.082],
  ])
    kit.shape(FINE_RING, 'iron', BRASS, [0, y, 0], [r, r, 0.1], [Math.PI / 2, 0, 0]);
  kit.shape(BALL, 'iron', BRASS, [0, 2.93, 0], [0.066, 0.058, 0.066]);
  if (perch < 0.6)
    perchedOwl(kit, [0, 2.97, 0], perch * 9, {
      feathers: 0x9a7a58,
      asleep: perch < 0.2,
      look: perch - 0.3,
      tall: 0.36,
    });
  else
    kit.shape(
      turned(
        'post spike',
        [
          [0.026, 0],
          [0.034, 0.03],
          [0.012, 0.09],
          [0.001, 0.2],
        ],
        12
      ),
      'iron',
      BRASS,
      [0, 2.97, 0],
      [1, 1, 1]
    );
}

const ARM = (() => {
  const board = new THREE.Shape();
  board.moveTo(0.03, -0.012);
  board.lineTo(1.2, -0.012);
  board.lineTo(1.34, 0.11);
  board.lineTo(1.2, 0.232);
  board.lineTo(0.03, 0.232);
  board.closePath();
  return new THREE.ExtrudeGeometry(board, { depth: 0.045, bevelEnabled: false }).translate(0, 0, -0.0225);
})();

export function fingerPost(kit: StreetKit, arms: readonly UvRect[]) {
  const perch = kit.extra();
  onApproach(kit, (own, close) => {
    if (close) return wroughtPost(own, perch);
    own.post('solid', IRON, [0, 0, 0], 0.06, 2.9);
    own.shape(BULB, 'trim', BRASS, [0, 3, 0], [0.08, 0.14, 0.08]);
  });
  arms.forEach((arm, i) => {
    kit.at(0, 2.35 - i * 0.27, 0, [0.35, -0.55, 0.9][i % 3], () => {
      kit.shape(ARM, 'trim', 0x2a1f1a, [0, 0, 0], WHOLE);
      kit.pane(arm, 0.62, 0.005, 0.026, 1.12, 0.21);
      kit.sheet('pane', 0xffffff, [1.18, 0.005, -0.026], [-1.12, 0, 0], [0, 0.21, 0], 0xffffff, arm);
    });
  });
}
