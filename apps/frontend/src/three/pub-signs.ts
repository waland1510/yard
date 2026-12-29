import * as THREE from 'three';
import { darker, peg, WHOLE } from './court-kit';
import { BALL } from './goods-shapes';
import { limb } from './stagecraft/bank-limb';
import { bevelled, turned } from './street-furniture';
import type { Point, StreetKit } from './street-kit';

export type PubSign = (kit: StreetKit, y: number) => void;

type Spot = readonly [x: number, y: number];

const IRON = 0x1c1d20;
export const REACH = 0.94;
const SIDES = [-1, 1] as const;
const boards = new Map<string, THREE.BufferGeometry>();

export function sawn(name: string, outline: readonly Spot[], thick: number, edge = 0.008): THREE.BufferGeometry {
  const known = boards.get(name);
  if (known) return known;
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const depth = thick - edge * 2;
  const bevel = { bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 1 };
  const board = new THREE.ExtrudeGeometry(shape, { depth, steps: 1, bevelEnabled: true, curveSegments: 4, ...bevel });
  board.translate(0, 0, -depth / 2);
  boards.set(name, board);
  return board;
}

const BRACE = limb(
  [
    [0, -0.46, 0.03, 0.018],
    [0, -0.4, 0.2, 0.018],
    [0, -0.2, 0.42, 0.017],
    [0, -0.02, 0.72, 0.014],
  ],
  { sides: 6, steps: 8 }
);

export function bracket(kit: StreetKit, y: number, { wide = 1.1 } = {}) {
  if (!kit.fine) {
    kit.slab('solid', IRON, [0, y, REACH / 2], [0.05, 0.05, REACH]);
    kit.slab('solid', IRON, [0, y, REACH], [wide, 0.05, 0.05]);
    return;
  }
  kit.shape(bevelled(0.15, 0.66, 0.05), 'solid', IRON, [0, y - 0.2, 0.024], WHOLE);
  for (const drop of [0.06, -0.46]) kit.shape(BALL, 'solid', 0x4a4d52, [0, y + drop, 0.05], [0.02, 0.02, 0.012]);
  peg(kit, 'solid', IRON, [0, y, 0.03], [0, y, REACH], 0.026);
  peg(kit, 'solid', IRON, [-wide / 2, y, REACH], [wide / 2, y, REACH], 0.022);
  for (const side of SIDES) kit.shape(BALL, 'solid', IRON, [(side * wide) / 2, y, REACH], [0.04, 0.04, 0.04]);
  kit.shape(BALL, 'solid', IRON, [0, y, REACH], [0.042, 0.042, 0.042]);
  kit.shape(BRACE, 'solid', IRON, [0, y, 0], WHOLE);
}

export function straps(kit: StreetKit, y: number, z: number, places: readonly (readonly [x: number, drop: number])[]) {
  for (const [x, drop] of places) {
    if (!kit.fine) {
      kit.slab('solid', IRON, [x, y - drop / 2, z], [0.03, drop, 0.03]);
      continue;
    }
    peg(kit, 'solid', IRON, [x, y, z], [x, y - drop, z], 0.011);
    kit.shape(BALL, 'solid', IRON, [x, y, z], [0.034, 0.034, 0.034]);
  }
}

const FISH = [
  [0, -0.52],
  [0.05, -0.51],
  [0.07, -0.42],
  [0.14, -0.22],
  [0.205, 0.02],
  [0.21, 0.18],
  [0.17, 0.34],
  [0.1, 0.46],
  [0.05, 0.52],
  [0, 0.535],
] as const;
const TAIL: readonly Spot[] = [
  [0.09, 0],
  [-0.02, 0.07],
  [-0.28, 0.25],
  [-0.2, 0],
  [-0.28, -0.25],
  [-0.02, -0.07],
];
const FIN: readonly Spot[] = [
  [-0.17, 0],
  [0.13, 0],
  [0.03, 0.13],
  [-0.12, 0.17],
];
const [HERRING, SILVER] = [0xd2382b, 0xf3b09a];
const BOWLER = [
  [0, -0.004],
  [0.15, 0.004],
  [0.158, 0.016],
  [0.146, 0.018],
  [0.1, 0.014],
  [0.1, 0.07],
  [0.086, 0.112],
  [0.05, 0.136],
  [0, 0.142],
] as const;

function herring(kit: StreetKit) {
  const sides = kit.fine ? 16 : 7;
  const lying: Point = [0, 0, -Math.PI / 2];
  kit.shape(turned('red herring', FISH, sides), 'solid', HERRING, [0, 0, 0], [1, 1, 0.52], lying);
  kit.shape(sawn('herring tail', TAIL, 0.045), 'solid', darker(HERRING, 0.86), [-0.5, 0, 0], WHOLE);
  if (!kit.fine) return;
  kit.shape(turned('red herring', FISH, sides), 'solid', SILVER, [-0.004, -0.03, 0], [0.9, 0.95, 0.49], lying);
  kit.shape(sawn('herring fin', FIN, 0.03), 'solid', darker(HERRING, 0.86), [-0.02, 0.18, 0], WHOLE);
  kit.shape(
    sawn('herring fin', FIN, 0.03),
    'solid',
    darker(HERRING, 0.86),
    [-0.1, -0.17, 0],
    [0.7, 0.6, 1],
    [Math.PI, 0, 0]
  );
  for (const side of SIDES) {
    kit.shape(BALL, 'solid', 0xfbf3e2, [0.36, 0.05, side * 0.072], [0.045, 0.045, 0.022]);
    kit.shape(BALL, 'solid', 0x17131f, [0.368, 0.052, side * 0.088], [0.023, 0.026, 0.012]);
    kit.shape(
      sawn('herring fin', FIN, 0.03),
      'solid',
      darker(HERRING, 0.8),
      [0.12, -0.05, side * 0.108],
      [0.62, 0.62, 0.7],
      [side * -0.35 + (side < 0 ? 0 : Math.PI), 0, side * 0.5]
    );
    const gill = limb(
      [
        [0.235, 0.12, side * 0.078, 0.009],
        [0.2, 0.03, side * 0.1, 0.011],
        [0.225, -0.09, side * 0.08, 0.009],
      ],
      { sides: 5, steps: 5 }
    );
    kit.shape(gill, 'solid', darker(HERRING, 0.7), [0, 0, 0], WHOLE);
    gill.dispose();
  }
  kit.shape(turned('herring hat', BOWLER, 18), 'solid', 0x23222a, [0.32, 0.135, 0], [0.95, 1, 0.95], [0, 0, -0.3]);
}

const enlarged = ([x, y, z]: Point, size: number) =>
  new THREE.Matrix4().makeTranslation(x, y, z).scale(new THREE.Vector3(size, size, size));

export const redHerring: PubSign = (kit, y) => {
  bracket(kit, y, { wide: 1.2 });
  straps(kit, y, REACH, [
    [-0.42, 0.7],
    [0.22, 0.6],
  ]);
  kit.within(enlarged([0.06, y - 0.84, REACH], 1.5), () => herring(kit));
};

const PLATE = [
  [0, 0],
  [0.2, 0],
  [0.21, 0.02],
  [0.4, 0.075],
  [0.42, 0.09],
  [0.4, 0.1],
  [0.21, 0.05],
  [0, 0.05],
] as const;
const TEACUP = [
  [0, 0.05],
  [0.15, 0.05],
  [0.16, 0.08],
  [0.25, 0.16],
  [0.305, 0.3],
  [0.32, 0.46],
  [0.298, 0.46],
  [0.28, 0.3],
  [0.2, 0.19],
  [0, 0.17],
] as const;
const BAND = [
  [0.314, 0.4],
  [0.327, 0.41],
  [0.329, 0.43],
  [0.318, 0.44],
] as const;
const CLOAK_SHELL = [
  [0.4, 0.1],
  [0.4, 0.2],
  [0.385, 0.38],
  [0.35, 0.53],
  [0.4, 0.62],
  [0.385, 0.63],
  [0.33, 0.54],
  [0.365, 0.38],
  [0.382, 0.2],
  [0.38, 0.11],
  [0.4, 0.1],
] as const;
const [CREAM, CLOAK, LINING] = [0xf6ecd8, 0x2c2440, 0xb8303a];

const OPENING = 1;

function cloak(from: number, to: number) {
  const name = `cloak ${from} ${to}`;
  const known = boards.get(name);
  if (known) return known;
  const profile = CLOAK_SHELL.slice(from, to).map(([radius, y]) => new THREE.Vector2(radius, y));
  const shell = new THREE.LatheGeometry(profile, 18, OPENING, (Math.PI - OPENING) * 2);
  boards.set(name, shell);
  return shell;
}

function teacup(kit: StreetKit) {
  const sides = kit.fine ? 24 : 9;
  kit.shape(turned('sign saucer', PLATE, sides), 'solid', CREAM, [0, 0, 0], WHOLE);
  kit.shape(turned('sign cup', TEACUP, sides), 'solid', CREAM, [0, 0, 0], WHOLE);
  kit.shape(cloak(0, 6), 'solid', CLOAK, [0, 0, 0], WHOLE);
  kit.shape(cloak(5, 11), 'solid', LINING, [0, 0, 0], WHOLE);
  if (!kit.fine) return;
  const handle = limb(
    [
      [0.3, 0.38, 0, 0.026],
      [0.42, 0.4, 0, 0.024],
      [0.45, 0.28, 0, 0.022],
      [0.36, 0.2, 0, 0.022],
      [0.27, 0.2, 0, 0.022],
    ],
    { sides: 7, steps: 14 }
  );
  kit.at(0, 0, 0, -0.9, () => kit.shape(handle, 'solid', CREAM, [0, 0, 0], WHOLE));
  handle.dispose();
  kit.shape(
    turned(
      'sign tea',
      [
        [0.284, 0.4],
        [0, 0.4],
      ],
      24
    ),
    'solid',
    0x8a4a22,
    [0, 0, 0],
    WHOLE
  );
  kit.shape(turned('sign cup band', BAND, 24), 'solid', 0xd2a03c, [0, 0, 0], WHOLE);
  for (const side of SIDES) {
    const hem = CLOAK_SHELL.slice(0, 5).map(([radius, y]) => {
      const turn = side * OPENING;
      return [Math.sin(turn) * (radius - 0.008), y, Math.cos(turn) * (radius - 0.008), 0.013] as const;
    });
    const piping = limb(hem, { sides: 6, steps: 10 });
    kit.shape(piping, 'solid', 0xd2a03c, [0, 0, 0], WHOLE);
    piping.dispose();
  }
  const clasp = [-1, -0.5, 0, 0.5, 1].map((at) => {
    const turn = at * OPENING;
    return [Math.sin(turn) * 0.355, 0.51 + at * at * 0.03, Math.cos(turn) * 0.355, 0.008] as const;
  });
  const chain = limb(clasp, { sides: 5, steps: 12 });
  kit.shape(chain, 'solid', 0xd2a03c, [0, 0, 0], WHOLE);
  chain.dispose();
  kit.shape(BALL, 'solid', 0xd2a03c, [0, 0.505, 0.362], [0.034, 0.034, 0.016]);
}

const TIPPED = new THREE.Matrix4().makeRotationX(0.32);

export const cloakAndSaucer: PubSign = (kit, y) => {
  bracket(kit, y, { wide: 1.2 });
  const foot = y - 1.2;
  for (const side of SIDES) {
    const [from, to]: Point[] = [
      [side * 0.55, y, REACH],
      [side * 0.55, foot + 0.12, REACH],
    ];
    if (kit.fine) peg(kit, 'solid', IRON, from, to, 0.013);
    else kit.slab('solid', IRON, [from[0], (from[1] + to[1]) / 2, REACH], [0.03, from[1] - to[1], 0.03]);
  }
  kit.within(enlarged([0, foot, REACH - 0.1], 1.34).multiply(TIPPED), () => teacup(kit));
};
