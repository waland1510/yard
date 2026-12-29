import * as THREE from 'three';
import { corinthian } from './classical-order';
import { DRUM, flatUv, made, type Quad } from './front-shapes';
import type { Steps } from './in-turns';
import { landseerLion, lionAhead } from './landseer-lion';
import { raised } from './low-relief';
import { block } from './masonry';
import type { QualityTier } from './post-processing';
import { type Cast, clay, sculpt, sculptAhead } from './sculpture';
import type { Point, StreetKit } from './street-kit';

const CENTRE = -26;
const GRANITE = 0x9a9087;
const PALE = 0xb3a99c;
const DEVON = 0xb8ab98;
const BRONZE = 0x463a2c;
const RELIEF = 0x6d5940;
const VERDIGRIS = 0x74786a;

const LIONS = [
  { x: 2.794, z: -18.44, yaw: 0.441 },
  { x: 3.71, z: -31.52, yaw: 2.24 },
];
const LIE = 1.02;

const ADMIRAL = clay(
  [
    { from: [0.13, 0.08, 0], to: [0.12, 0.95, 0], thick: [0.09, 0.12] },
    { from: [-0.13, 0.08, 0.05], to: [-0.12, 0.95, 0], thick: [0.09, 0.12] },
    { at: [0.14, 0.06, 0.1], size: [0.09, 0.07, 0.17] },
    { at: [-0.14, 0.06, 0.15], size: [0.09, 0.07, 0.17] },
    { at: [0, 0.98, -0.06], size: [0.27, 0.42, 0.2] },
    { at: [0, 1.42, 0], size: [0.26, 0.4, 0.18] },
    { at: [0, 1.69, 0], size: [0.34, 0.11, 0.16] },
    { from: [0, 1.72, 0], to: [0, 1.95, 0.02], thick: [0.09, 0.09] },
    { at: [0, 2.02, 0.03], size: [0.115, 0.155, 0.13] },
    { at: [0, 2.17, 0.02], size: [0.32, 0.075, 0.13] },
    { at: [0, 2.23, 0], size: [0.16, 0.12, 0.13] },
    { from: [0.33, 1.64, 0], to: [0.27, 1.3, 0.2], thick: [0.09, 0.05] },
    { from: [-0.34, 1.64, 0], to: [-0.44, 1.24, 0.05], thick: [0.09, 0.075] },
    { from: [-0.44, 1.24, 0.05], to: [-0.36, 1.08, 0.22], thick: [0.07, 0.06] },
    { at: [0.05, 0.34, -0.26], size: [0.3, 0.32, 0.2] },
  ],
  0.07
);

function plinths(kit: StreetKit) {
  for (const side of [-1, 1]) {
    for (const { x, z, yaw } of LIONS) {
      kit.at(side * x, 0, z, side * yaw, () => {
        block(kit, 'trim', GRANITE, [0, 0.06, 0], [3.1, 0.34, 6.9]);
        block(kit, 'trim', PALE, [0, 0.4, 0], [2.86, 0.14, 6.66]);
        kit.box('trim', GRANITE, [0, 0.54, 0], [2.6, 0.3, 6.4]);
        kit.box('solid', BRONZE, [0, 0.84, 0], [2.46, 0.05, 6.2]);
        kit.box('solid', 0x3b3128, [0, 0.89, 0], [2.3, LIE - 0.89, 6.02]);
      });
    }
  }
}

const FLEETS = [
  [
    [-1.2, 0.76],
    [0, 1],
    [1.2, 0.76],
  ],
  [
    [-1.02, 1],
    [0.34, 0.74],
    [1.34, 0.6],
  ],
  [
    [-1.38, 0.58],
    [-0.4, 0.7],
    [0.98, 1.04],
  ],
  [
    [-1.32, 0.66],
    [-0.26, 0.92],
    [1.08, 0.86],
  ],
] as const;

function sail(x: number, y: number, [low, top, high]: Point): Quad[] {
  const [wide, belly] = [(low + top) / 2, y + high * 0.42];
  const at = (half: number, up: number, out: number): Point => [x + half, up, out];
  return [
    [at(-low, y, 0.02), at(low, y, 0.02), at(wide, belly, 0.075), at(-wide, belly, 0.075)],
    [at(-wide, belly, 0.075), at(wide, belly, 0.075), at(top, y + high, 0.02), at(-top, y + high, 0.02)],
    ...[-1, 1].map((side): Quad => {
      const [foot, head] = [at(side * low, y, 0.02), at(side * top, y + high, 0.02)];
      const ends = side > 0 ? [foot, head] : [head, foot];
      return [ends[0], ends[1], at(side * wide, belly, 0.075), at(side * wide, belly, 0.075)];
    }),
  ];
}

const MASTS = [
  { x: -0.3, tall: 0.98 },
  { x: 0, tall: 1.3 },
  { x: 0.29, tall: 1.14 },
];
const SHIP = made(
  [
    ...raised(
      [
        [-0.44, 0],
        [0.4, 0],
        [0.53, 0.19],
        [-0.5, 0.19],
      ],
      0.07
    ),
    ...raised(
      [
        [-0.5, 0.19],
        [-0.27, 0.19],
        [-0.29, 0.27],
        [-0.54, 0.29],
      ],
      0.07
    ),
    ...raised(
      [
        [0.32, 0.19],
        [0.53, 0.19],
        [0.57, 0.26],
        [0.34, 0.23],
      ],
      0.07
    ),
    ...raised(
      [
        [0.5, 0.2],
        [0.78, 0.35],
        [0.77, 0.38],
        [0.5, 0.24],
      ],
      0.03
    ),
    ...[0.06, 0.125].flatMap((y) =>
      raised(
        [
          [-0.47, y],
          [0.44 + y * 0.3, y],
          [0.45 + y * 0.3, y + 0.025],
          [-0.48, y + 0.025],
        ],
        0.085
      )
    ),
    ...MASTS.flatMap(({ x, tall }) => [
      ...raised(
        [
          [x - 0.014, 0.19],
          [x + 0.014, 0.19],
          [x + 0.008, 0.19 + tall],
          [x - 0.008, 0.19 + tall],
        ],
        0.03
      ),
      ...sail(x, 0.27, [0.145, 0.13, tall * 0.27]),
      ...sail(x, 0.27 + tall * 0.29, [0.125, 0.095, tall * 0.27]),
      ...sail(x, 0.27 + tall * 0.58, [0.085, 0.06, tall * 0.18]),
      ...raised(
        [
          [x, 0.13 + tall],
          [x + 0.13, 0.165 + tall],
          [x, 0.19 + tall],
        ],
        0.03
      ),
    ]),
  ],
  flatUv
);
const WAVE = made(
  raised(
    Array.from({ length: 8 }, (_, i) => {
      const angle = (i / 7) * Math.PI;
      return [0.5 * Math.cos(angle), Math.sin(angle) ** 0.8] as const;
    }),
    1
  ),
  flatUv
);

function battlePanel(kit: StreetKit, z: number, fleet: (typeof FLEETS)[number]) {
  const relief = kit.fine ? RELIEF : 0xa07c50;
  kit.relief('solid', BRONZE, [0, 1.84, z + 0.03], [4.1, 2.15, 0.08]);
  for (const side of [-1, 1]) {
    kit.relief('solid', relief, [side * 2.02, 1.8, z + 0.08], [0.1, 2.23, 0.1]);
    block(kit, 'solid', relief, [0, side < 0 ? 1.8 : 3.93, z + 0.08], [4.14, 0.1, 0.1]);
  }
  for (const [x, size] of fleet) kit.shape(SHIP, 'solid', relief, [x, 2.2, z + 0.07], [size * 1.12, size * 1.12, 1]);
  for (let i = 0; i < 17; i++) {
    const near = i % 2;
    kit.shape(
      WAVE,
      'solid',
      relief,
      [(i - 8) * 0.228, 1.9, z + 0.07],
      [0.46, near ? 0.26 : 0.36 + 0.05 * Math.sin(i * 1.7), near ? 0.1 : 0.05]
    );
  }
}

function moulding(kit: StreetKit, half: number, y: number, high: number, out: number) {
  const [far, front] = [half + out, high * (kit.fine ? 0.62 : 1)];
  const line = (at: number, up: number) =>
    [
      [-at, up, at],
      [at, up, at],
    ] as const;
  const [foot, brow, head, under] = [line(far, 0), line(far, front), line(half, high), line(half, 0)];
  const quads = [
    [foot, brow],
    [brow, head],
    [under, foot],
  ].map(([[a, b], [d, c]]): Quad => [a, b, c, d]);
  kit.shape(made(quads, flatUv), 'trim', PALE, [0, y, 0], [1, 1, 1]);
}

export function columnBase(kit: StreetKit): void {
  plinths(kit);
  kit.at(0, 0, CENTRE, 0, () => {
    for (let i = 0; i < 6; i++) {
      const wide = 10.04 - i * 0.83;
      block(kit, 'trim', i % 2 ? GRANITE : PALE, [0, 0.05 + i * 0.193, 0], [wide, 0.193, wide]);
    }
    kit.box('trim', GRANITE, [0, 1.2, 0], [5.24, 3.3, 5.24]);
    FLEETS.forEach((fleet, face) => {
      kit.at(0, 0, 0, (face * Math.PI) / 2, () => {
        moulding(kit, 2.62, 1.2, 0.4, 0.34);
        moulding(kit, 2.62, 4.1, 0.16, 0.12);
        moulding(kit, 2.62, 4.42, 0.36, 0.42);
        battlePanel(kit, 2.62, fleet);
      });
    });
    kit.box('trim', PALE, [0, 4.5, 0], [5.9, 0.28, 5.9]);
  });
}

const admiral = (fine: boolean): Cast => ({
  low: [-0.62, -0.03, -0.55],
  high: [0.62, 2.42, 0.45],
  cell: fine ? 0.04 : 0.09,
  colour: new THREE.Color(0xffffff),
  patina: new THREE.Color(0x6d6660),
});
const lionCells = (fine: boolean) => [0.066, fine ? 0.085 : 0.13] as const;

export function* statuesAhead(fine: boolean): Steps<void> {
  yield* sculptAhead(ADMIRAL, admiral(fine));
  for (const cell of lionCells(fine)) yield* lionAhead(cell);
}

export function nelsonColumn(kit: StreetKit): void {
  kit.at(0, 4.78, CENTRE, 0, () => {
    kit.box('trim', DEVON, [0, 0, 0], [3.6, 0.3, 3.6]);
    corinthian(kit, DEVON, [0, 0.3, 0], 1.02, 11.7, VERDIGRIS);
    kit.shape(DRUM, 'trim', DEVON, [0, 12, 0], [0.92, 0.42, 0.92]);
    block(kit, 'trim', DEVON, [0, 12.42, 0], [1.5, 0.14, 1.5]);
    kit.shape(sculpt(ADMIRAL, admiral(kit.fine)), 'trim', DEVON, [0, 12.56, 0], [1.06, 1.06, 1.06]);
    kit.rod('trim', DEVON, [-0.42, 13.72, 0.22], [-0.46, 12.62, 0.3], 0.025);
  });
}

export function lions(quality: QualityTier): THREE.InstancedMesh[] {
  const fine = quality === 'high';
  const bronze = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.46,
    metalness: 0.5,
    envMapIntensity: 1.4,
  });
  bronze.userData.surface = 'none';
  const place = new THREE.Object3D();
  return LIONS.map(({ x, z, yaw }, i) => {
    const mesh = new THREE.InstancedMesh(landseerLion(lionCells(fine)[i ? 1 : 0]), bronze, 2);
    [-1, 1].forEach((side, k) => {
      place.position.set(side * x, LIE, z);
      place.rotation.y = side * yaw;
      place.updateMatrix();
      mesh.setMatrixAt(k, place.matrix);
    });
    mesh.name = 'landseer-lions';
    mesh.castShadow = fine;
    mesh.receiveShadow = fine;
    return mesh;
  });
}
