import * as THREE from 'three';
import { darker, WHOLE } from '../court-kit';
import { Sculpt } from '../figure-sculpt';
import type { UvRect } from '../mesh-batch';
import { limb } from '../stagecraft/bank-limb';
import { around } from '../stagecraft/oxford-circus-corner';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import { petal } from '../wizard-blooms';
import { type Inlay, inlaid, ringed } from '../wizard-lathe';
import type { Stage } from '../world-set';

const [GOLD, BRIGHT, CREAM, SOOT] = [0xd9a53c, 0xffd36a, 0xf6e6c8, 0x2a1a14];
export const HARLEQUIN = [0x7a3f9c, 0xe0762a, 0x2f8f7a, 0xc93348] as const;

function kept<T>(make: (colour: number) => T) {
  const known = new Map<number, T>();
  return (colour: number) => {
    const made = known.get(colour) ?? make(colour);
    known.set(colour, made);
    return made;
  };
}

const rocketShape = kept((colour) =>
  inlaid(
    [
      [0, 0, SOOT],
      [0.05, 0.004, SOOT],
      [0.064, 0.02, GOLD],
      [0.062, 0.062, BRIGHT],
      [0.056, 0.062, colour],
      [0.056, 0.22, colour],
      [0.057, 0.222, CREAM],
      [0.057, 0.31, CREAM],
      [0.056, 0.312, colour],
      [0.056, 0.51, colour],
      [0.092, 0.516, GOLD],
      [0.088, 0.54, BRIGHT],
      [0.04, 0.68, darker(colour, 1.2)],
      [0, 0.78, BRIGHT],
    ],
    8
  )
);
const smallRocket = kept((colour) =>
  inlaid(
    [
      [0, 0, SOOT],
      [0.06, 0.004, GOLD],
      [0.056, 0.2, colour],
      [0.057, 0.27, CREAM],
      [0.056, 0.52, colour],
      [0.092, 0.53, GOLD],
      [0, 0.78, BRIGHT],
    ],
    6
  )
);

export function rocket(
  kit: StreetKit,
  at: Point,
  way: Point,
  [stick, tall]: readonly [number, number],
  colour: number
) {
  const run = new THREE.Vector3(...way).normalize();
  const lie = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run);
  kit.within(new THREE.Matrix4().makeRotationFromQuaternion(lie).setPosition(...at), () => {
    const [size, small] = [tall / 0.78, tall < 0.3];
    kit.rod('trim', 0xb98a52, [0, 0, 0.066 * size], [0, stick + tall * 0.3, 0.066 * size], small ? 0.006 : 0.011);
    kit.shape((small ? smallRocket : rocketShape)(colour), 'trim', 0xffffff, [0, stick, 0], [size, size, size]);
    if (!small) kit.rod('trim', CREAM, [0, stick + 0.01, 0], [0.03 * size, stick - 0.1 * size, 0.012], 0.005);
  });
}

function pinwheel(kit: StreetKit, [x, y, z]: Point, r: number, colours: readonly number[]) {
  const turns = Array.from({ length: 16 }, (_, i) => {
    const [a, far] = [i * 0.8, r * (0.24 + (i / 15) * 0.7)];
    return [Math.sin(a) * far, Math.cos(a) * far, 0, r * 0.1] as const;
  });
  const coil = ringed(turns, colours, { rings: 28, sides: 4 });
  kit.shape(coil, 'trim', 0xffffff, [x, y + r * 1.15, z], WHOLE);
  coil.dispose();
  kit.shape(NAVE, 'trim', 0xffffff, [x, y + r * 1.15, z - 0.02], [r, r, r], [Math.PI / 2, 0, 0]);
  kit.slab('trim', SOOT, [x, y + r * 0.6, z - 0.03], [0.03, r * 1.2, 0.02]);
  kit.slab('trim', SOOT, [x, y + 0.01, z - 0.02], [r * 0.9, 0.02, 0.09]);
}
const NAVE = inlaid(
  [
    [0, 0, SOOT],
    [0.22, 0, SOOT],
    [0.24, 0.1, GOLD],
    [0.16, 0.2, BRIGHT],
    [0, 0.24, BRIGHT],
  ],
  8
);

const PIP = new THREE.IcosahedronGeometry(1, 0);
PIP.setAttribute('normal', PIP.attributes.position.clone());
const RIM = new THREE.TorusGeometry(1, 0.13, 3, 11);
const HEAD: readonly Inlay[] = [
  [0, 0, 0x5a3420],
  [0.075, 0, 0x5a3420],
  [0.078, 0.014, 0x8a5630],
  [0.03, 0.03, 0x6e4426],
  [0.034, 0.07, 0x8a5630],
  [0.062, 0.11, 0xd8a878],
  [0.088, 0.2, 0xe4b688],
  [0.084, 0.28, 0xe4b688],
  [0.052, 0.345, 0xdcae80],
  [0, 0.366, 0xdcae80],
];
const WOODEN_HEAD = inlaid(HEAD, 11);

const moustache = kept(() => {
  const half = (side: number) =>
    limb(
      [
        [0, 0, 0, 0.012],
        [side * 0.03, 0.004, 0.004, 0.017],
        [side * 0.062, -0.008, -0.012, 0.01],
        [side * 0.082, 0.014, -0.026, 0.002],
      ],
      { sides: 4, steps: 5 }
    );
  return [half(-1), half(1)] as const;
});

function falseNose(kit: StreetKit, [x, y, z]: Point, turn: number, [nose, hair]: readonly [number, number]) {
  kit.at(x, y, z, turn, () => {
    kit.shape(WOODEN_HEAD, 'trim', 0xffffff, [0, 0, 0], WHOLE);
    kit.ball('trim', nose, [0, 0.196, 0.1], [0.023, 0.036, 0.034]);
    for (const [i, side] of [-1, 1].entries()) {
      kit.shape(RIM, 'trim', SOOT, [side * 0.036, 0.232, 0.086], [0.027, 0.027, 0.03], [0, side * 0.34, 0]);
      kit.rod('trim', SOOT, [side * 0.062, 0.234, 0.074], [side * 0.09, 0.238, -0.02], 0.004);
      kit.slab('trim', hair, [side * 0.038, 0.272, 0.084], [0.044, 0.011, 0.014], [0, side * 0.34, side * 0.3]);
      kit.shape(moustache(0)[i], 'trim', hair, [0, 0.158, 0.09], WHOLE);
    }
  });
}

const BOWLER: readonly Inlay[] = [
  [0.09, 0.004, 0x4a3a44],
  [0.124, 0.012, 0x4a3a44],
  [0.128, 0.022, 0x6a5562],
  [0.09, 0.012, 0x3a2c36],
  [0.088, 0.012, GOLD],
  [0.088, 0.036, GOLD],
  [0.086, 0.036, 0x3a2c36],
  [0.082, 0.09, 0x4a3a44],
  [0.05, 0.128, 0x564450],
  [0, 0.136, 0x564450],
];
const HAT = inlaid(BOWLER, 11);

function noddingHat(kit: StreetKit, [x, y, z]: Point, turn: number, colour: number) {
  kit.at(x, y, z, turn, () => {
    kit.shape(HAT, 'trim', 0xffffff, [0, 0, 0], WHOLE);
    const spring = ringed(
      Array.from({ length: 11 }, (_, i) => [
        Math.sin(i * 1.7) * 0.012,
        0.13 + i * 0.011,
        Math.cos(i * 1.7) * 0.012,
        0.004,
      ]),
      [BRIGHT, GOLD],
      { rings: 18, sides: 3 }
    );
    kit.shape(spring, 'trim', 0xffffff, [0, 0, 0], WHOLE);
    spring.dispose();
    const leaf = petal({ long: 0.05, wide: 0.03, cup: 0.006, curl: 0.006, rows: 2 });
    for (let i = 0; i < 8; i++)
      kit.within(new THREE.Matrix4().makeRotationZ((i * Math.PI) / 4).setPosition(0, 0.262, 0.01), () =>
        kit.shape(leaf, 'trim', colour, [0, 0.008, 0], WHOLE)
      );
    leaf.dispose();
    kit.shape(PIP, 'trim', BRIGHT, [0, 0.262, 0.016], [0.018, 0.018, 0.012]);
  });
}

const JAR: readonly Inlay[] = [
  [0, 0, 0xb8c4c0],
  [0.082, 0, 0xb8c4c0],
  [0.088, 0.02, 0xdde6e0],
  [0.082, 0.03, 0x8a9894],
];
const LID: readonly Inlay[] = [
  [0.07, 0.258, 0xb8c4c0],
  [0.078, 0.272, GOLD],
  [0.062, 0.302, BRIGHT],
  [0.02, 0.31, GOLD],
  [0.026, 0.332, BRIGHT],
  [0, 0.345, BRIGHT],
];
const [JAR_FOOT, JAR_LID] = [inlaid(JAR, 9), inlaid(LID, 9)];

function heap(colours: readonly number[]) {
  const hues = colours.map((colour) => new THREE.Color(colour));
  const dark = new THREE.Color(colours[0]).multiplyScalar(0.3);
  return new Sculpt()
    .sheet(
      9,
      13,
      (r, c) => {
        const [row, seat] = [Math.floor(r / 2), Math.floor((c + (r >> 1)) / 2)];
        const full = r % 2 === 1 && (c + row) % 2 === 1;
        const gap = r % 2 === 0 && (c + row) % 2 === 0;
        const turn = (c / 12 - 0.5) * Math.PI * 1.1;
        const out = full ? 0.086 : gap ? 0.064 : 0.076;
        const tone = hues[(seat * 2 + row * 3) % hues.length].clone().lerp(dark, full ? 0 : gap ? 0.8 : 0.25);
        return {
          x: Math.sin(turn) * out,
          y: 0.026 + r * 0.0262,
          z: Math.cos(turn) * out,
          tone: [tone.r, tone.g, tone.b],
        };
      },
      false
    )
    .finish();
}

function sweets(kit: StreetKit, at: Point, size: number, mixture: number) {
  const all: Point = [size, size, size];
  kit.shape(JAR_FOOT, 'trim', 0xffffff, at, all);
  kit.shape(JAR_LID, 'trim', 0xffffff, at, all);
  kit.shape(heaped(mixture), 'trim', 0xffffff, at, all);
}

type Shelves = (kit: StreetKit, y: number, row: number, z: number) => void;

const crackers: Shelves = (kit, y, row, z) => {
  if (row === 0)
    for (let i = 0; i < 6; i++) {
      const [x, deep] = [-0.9 + i * 0.36, z - 0.02 + (i % 2) * 0.04];
      rocket(kit, [x, y, deep], [0.04 * ((i % 3) - 1), 1, -0.05], [0.14, 0.44], HARLEQUIN[i % 4]);
      kit.slab('trim', SOOT, [x, y + 0.025, deep], [0.13, 0.05, 0.1]);
    }
  else if (row === 1)
    for (let i = 0; i < 4; i++)
      pinwheel(kit, [-0.78 + i * 0.52, y, z + 0.02], 0.16, [HARLEQUIN[i], CREAM, HARLEQUIN[(i + 1) % 4], CREAM]);
  else
    for (let i = 0; i < 3; i++) {
      const x = -0.7 + i * 0.7;
      kit.shape(bevelled(0.46, 0.13, 0.15, 0.012), 'trim', HARLEQUIN[i], [x, y + 0.065, z], WHOLE);
      kit.slab('trim', BRIGHT, [x, y + 0.065, z + 0.076], [0.38, 0.05, 0.006]);
      for (let k = 0; k < 5; k++)
        rocket(
          kit,
          [x - 0.16 + k * 0.08, y + 0.04, z],
          [(k - 2) * 0.05, 1, 0.08],
          [0.04, 0.24],
          HARLEQUIN[(i + k + 1) % 4]
        );
    }
};

const [NOSES, BEARDS] = [
  [0xe88a6c, 0xd8504a, 0xf0b088, 0xc8645a],
  [0x5a2f1a, 0x2a1a14, 0xc8b8a0, 0xb8541c],
];
const disguises: Shelves = (kit, y, row, z) => {
  if (row === 0)
    for (let i = 0; i < 5; i++)
      falseNose(kit, [-0.86 + i * 0.43, y, z - 0.02], Math.sin(i * 2.3) * 0.35, [NOSES[i % 4], BEARDS[(i * 3) % 4]]);
  else if (row === 1)
    for (let i = 0; i < 4; i++) {
      const x = -0.8 + i * 0.53;
      kit.shape(bevelled(0.4, 0.04, 0.26, 0.008), 'trim', 0x4a2a3c, [x, y + 0.02, z], WHOLE);
      for (let k = 0; k < 6; k++)
        kit.shape(
          PIP,
          'trim',
          NOSES[(i + k) % 4],
          [x - 0.12 + (k % 3) * 0.12, y + 0.07, z - 0.06 + Math.floor(k / 3) * 0.12],
          [0.036, 0.04, 0.042]
        );
    }
  else
    for (let i = 0; i < 4; i++)
      noddingHat(kit, [-0.8 + i * 0.53, y, z], Math.sin(i * 1.7) * 0.5, [CREAM, 0xe0608a, 0xe0762a, 0x8a5ac0][i]);
};

const MIXTURES = [
  [0xe0503a, 0xf6e6c8],
  [0x7a3f9c, 0xc09ae0, 0xf0d0ff],
  [0x2f8f7a, 0x9ad8a0],
  [0xf0a030, 0xffd36a, 0xc8501c],
  [0x3a2418, 0x7a4a2a, 0xf6e6c8],
];
const heaped = kept((mixture) => heap(MIXTURES[mixture]));
const sweetshop: Shelves = (kit, y, row, z) => {
  for (let i = 0; i < 6; i++) sweets(kit, [-0.9 + i * 0.36, y, z], [1.3, 1.05, 0.92][row], (i * 2 + row) % 5);
};

const FILLED: readonly Shelves[] = [crackers, disguises, sweetshop];
const CASE = { foot: 0.5, top: 2.98, half: 1.15 } as const;

interface Case {
  at: number;
  deep: number;
  kind: number;
  paint: number;
}

export function showcase({ kit, glaze }: Stage, { at, deep, kind, paint }: Case, backs: readonly UvRect[]) {
  const { foot, top, half } = CASE;
  around(kit, at, 0.13, () => {
    kit.pane(backs[kind], 0, foot, 0.01, half * 2, top - foot);
    const wood = darker(paint, 0.62);
    kit.box('trim', darker(paint, 0.4), [0, 0.06, deep / 2 - 0.02], [half * 2 - 0.04, foot - 0.14, deep]);
    for (const side of [-1, 1])
      kit.shape(bevelled(half - 0.16, 0.24, 0.03, 0.012), 'trim', wood, [(side * half) / 2, 0.25, deep], WHOLE);
    kit.shape(bevelled(half * 2 + 0.14, 0.08, deep + 0.1, 0.014), 'trim', wood, [0, foot - 0.04, deep / 2], WHOLE);
    kit.shape(bevelled(half * 2 + 0.16, 0.09, deep + 0.11, 0.02), 'trim', wood, [0, top + 0.04, deep / 2], WHOLE);
    kit.slab('trim', GOLD, [0, top - 0.02, deep + 0.045], [half * 2 + 0.1, 0.02, 0.012]);
    for (const x of [-half + 0.03, half - 0.03])
      kit.shape(bevelled(0.06, top - foot, 0.06, 0.01), 'trim', wood, [x, (top + foot) / 2, deep - 0.02], WHOLE);
    for (const side of [-1, 1]) {
      kit.slab('trim', wood, [side * (half - 0.03), (top + foot) / 2, 0.04], [0.05, top - foot, 0.05]);
      kit.at(side * half, 0, deep / 2, (side * Math.PI) / 2, () => glaze([0, foot, 0], [deep, top - foot]));
    }
    for (const x of [-half / 3, half / 3])
      kit.slab('trim', wood, [x, (top + foot) / 2, deep - 0.01], [0.026, top - foot, 0.026]);
    kit.slab('trim', wood, [0, foot + 1.98, deep - 0.01], [half * 2 - 0.1, 0.03, 0.03]);
    for (let row = 0; row < 3; row++) {
      const y = foot + 0.02 + row * 0.8;
      if (row) kit.slab('trim', 0x6a4024, [0, y - 0.015, deep / 2], [half * 2 - 0.1, 0.03, deep - 0.06]);
      FILLED[kind](kit, y, row, deep / 2);
    }
    glaze([0, foot, deep + 0.012], [half * 2 - 0.1, top - foot]);
  });
}
