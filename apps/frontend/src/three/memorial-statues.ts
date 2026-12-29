import * as THREE from 'three';
import type { Steps } from './in-turns';
import { type Cast, clay, type Field, type Limb, type Lump, melt, sculpt, sculptAhead, span } from './sculpture';
import type { Point, StreetKit } from './street-kit';

type Part = Lump | Limb;
type Arm = readonly [shoulder: Point, elbow: Point, hand: Point];

const WHITE = new THREE.Color(0xffffff);
const HOLLOWS = new THREE.Color(0x77706a);
const WAIST = 1.08;
const NECK = 1.55;
const SEATED = -0.46;
const TALL = 1.78;

const arm = ([shoulder, elbow, hand]: Arm): Part[] => [
  { from: shoulder, to: elbow, thick: [0.056, 0.045] },
  { from: elbow, to: hand, thick: [0.045, 0.036] },
  { at: hand, size: [0.046, 0.056, 0.05] },
];

const trunk = (up: number): Part[] => [
  { at: [0, 1 + up, 0], size: [0.165, 0.16, 0.13] },
  { at: [0, 1.24 + up, 0.005], size: [0.14, 0.2, 0.1] },
  { at: [0.064, 1.29 + up, 0.072], size: [0.062, 0.06, 0.055] },
  { at: [-0.064, 1.29 + up, 0.072], size: [0.062, 0.06, 0.055] },
  { from: [-0.15, 1.42 + up, -0.01], to: [0.15, 1.42 + up, -0.01], thick: [0.058, 0.058] },
  { from: [0, 1.4 + up, -0.01], to: [0, 1.57 + up, 0], thick: [0.06, 0.044] },
  { from: [0.15, 1.45 + up, 0.03], to: [-0.1, 1.05 + up, 0.11], thick: [0.036, 0.046] },
];

const LAP: Part[] = [-1, 1].flatMap((side): Part[] => [
  { from: [side * 0.09, 0.57, 0.02], to: [side * 0.13, 0.6, 0.42], thick: [0.12, 0.1] },
  { from: [side * 0.13, 0.6, 0.42], to: [side * 0.13, 0.11, 0.47], thick: [0.1, 0.085] },
]);
const SKIRT: Part[] = [
  { from: [-0.1, 0.6, 0.3], to: [0.1, 0.6, 0.3], thick: [0.1, 0.1] },
  { from: [0, 0.55, 0.36], to: [0, 0.17, 0.42], thick: [0.11, 0.13] },
  { at: [0, 0.1, 0.42], size: [0.29, 0.09, 0.22] },
];

const CUT = [
  [0, 0.305],
  [0.05, 0.295],
  [0.2, 0.262],
  [0.42, 0.226],
  [0.64, 0.198],
  [0.84, 0.18],
  [0.98, 0.158],
  [1.07, 0.122],
] as const;

const hill = (x: number, middle: number, wide: number) => Math.exp(-(((x - middle) / wide) ** 2));

function gown(columns: number, rows: readonly (readonly [y: number, radius: number])[]): THREE.BufferGeometry {
  const [position, color, uv, index]: number[][] = [[], [], [], []];
  const tone = new THREE.Color();
  rows.forEach(([y, radius], r) => {
    const fall = 1 - y / WAIST;
    for (let c = 0; c < columns; c++) {
      const angle = (c / columns) * Math.PI * 2;
      const fold = 2 * Math.abs(Math.sin(angle * 5 + fall * 1.6 + Math.sin(angle * 3) * 0.6)) ** 0.6 - 1;
      const knee = hill(angle, 0.5, 0.42) * hill(y, 0.52, 0.3);
      const out = radius + (0.003 + 0.034 * fall) * fold * (1 - knee * 0.8) + knee * 0.075;
      position.push(Math.sin(angle) * out, y, Math.cos(angle) * out * 0.84);
      tone
        .copy(HOLLOWS)
        .lerp(WHITE, 0.45 + 0.275 * (1 + fold))
        .toArray(color, color.length);
      uv.push(angle * 0.3, y);
      if (!r) continue;
      const next = (c + 1) % columns;
      const [low, high] = [(r - 1) * columns, r * columns];
      index.push(low + c, low + next, high + next, low + c, high + next, high + c);
    }
  });
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

function throned(arms: readonly [Arm, Arm]): Field {
  const [body, lap] = [clay([...trunk(SEATED), ...arms.flatMap(arm)], 0.045), clay([...LAP, ...SKIRT], 0.1)];
  return (x, y, z) => {
    const folds = 0.012 * Math.sin(x * 46 + y * 3) * Math.min(1, Math.max(0, (z - 0.3) * 6));
    return melt(body(x, y, z), lap(x, y, z) + folds, 0.07);
  };
}

const FACE = clay(
  [
    { at: [0, 0.105, 0], size: [0.072, 0.098, 0.088] },
    { at: [0, 0.046, 0.032], size: [0.047, 0.05, 0.053] },
    { from: [0, 0.112, 0.084], to: [0, 0.076, 0.099], thick: [0.007, 0.012] },
    { at: [0, 0.128, 0.07], size: [0.054, 0.013, 0.019] },
    { at: [0, 0.047, 0.083], size: [0.021, 0.01, 0.011] },
    { from: [0, -0.06, -0.012], to: [0, 0.05, -0.004], thick: [0.046, 0.043] },
  ],
  0.018
);
const HAIR = clay(
  [
    { at: [0, 0.137, -0.018], size: [0.085, 0.086, 0.088] },
    { at: [0, 0.115, -0.112], size: [0.05, 0.047, 0.044] },
  ],
  0.03
);

function head(x: number, y: number, z: number): number {
  const eye = span(Math.abs(x) - 0.029, y - 0.104, z - 0.08);
  const face = FACE(x, y, z) + 0.01 * Math.max(0, 1 - eye / 0.022);
  const waves = 0.004 * Math.sin(Math.atan2(x, y - 0.1) * 13 + z * 40);
  return Math.min(face, HAIR(x, y, z) + waves);
}

const ARMS = {
  bearer: [
    [
      [-0.17, 1.42, 0],
      [-0.27, 1.19, 0.05],
      [-0.3, 1.32, 0.27],
    ],
    [
      [0.17, 1.42, 0],
      [0.26, 1.18, 0],
      [0.2, 0.96, 0.13],
    ],
  ],
  shelter: [
    [
      [-0.17, 1.42, 0],
      [-0.31, 1.22, 0.04],
      [-0.44, 1.04, 0.17],
    ],
    [
      [0.17, 1.42, 0],
      [0.31, 1.22, 0.04],
      [0.42, 1.02, 0.2],
    ],
  ],
  herald: [
    [
      [-0.17, 1.42, 0],
      [-0.36, 1.32, 0.03],
      [-0.56, 1.2, 0.08],
    ],
    [
      [0.17, 1.42, 0],
      [0.27, 1.64, 0.04],
      [0.31, 1.9, 0.06],
    ],
  ],
  queen: [
    [
      [-0.17, 0.96, 0],
      [-0.26, 0.73, 0.1],
      [-0.22, 0.69, 0.35],
    ],
    [
      [0.17, 0.96, 0],
      [0.26, 0.73, 0.1],
      [0.2, 0.71, 0.35],
    ],
  ],
} as const satisfies Record<string, readonly [Arm, Arm]>;

export type StatuePose = keyof typeof ARMS;

const draped = (pose: StatuePose, cloth: readonly Part[]) =>
  clay([...trunk(0), ...ARMS[pose].flatMap(arm), ...cloth], 0.045);

const GOWNS = {
  near: gown(40, CUT),
  far: gown(
    20,
    CUT.filter((_, i) => i % 2 === 0 || i === CUT.length - 1)
  ),
};

const FIELDS: Record<StatuePose, Field> = {
  bearer: draped('bearer', [{ from: [0.24, 1.18, 0], to: [0.27, 0.62, 0.02], thick: [0.045, 0.075] }]),
  shelter: draped('shelter', [{ from: [-0.27, 1.26, -0.05], to: [0.27, 1.26, -0.05], thick: [0.07, 0.07] }]),
  herald: draped('herald', []),
  queen: throned(ARMS.queen),
};

const bodyCast = (near: boolean): Cast => ({
  low: [-0.66, -0.05, -0.36],
  high: [0.52, 2, 0.68],
  cell: near ? 0.05 : 0.062,
  colour: WHITE,
  patina: HOLLOWS,
});
const headCast = (near: boolean): Cast => ({
  low: [-0.1, -0.06, -0.17],
  high: [0.1, 0.24, 0.13],
  cell: near ? 0.019 : 0.032,
  colour: WHITE,
  patina: HOLLOWS,
});

export function* statuesAhead(list: readonly (readonly [StatuePose, near: boolean])[]): Steps<void> {
  for (const [pose, near] of list) {
    yield* sculptAhead(FIELDS[pose], bodyCast(near));
    yield* sculptAhead(head, headCast(near));
  }
}

interface Statue {
  pose: StatuePose;
  height: number;
  near: boolean;
  glance?: number;
}

export function statue(kit: StreetKit, tone: number, [x, y, z]: Point, { pose, height, near, glance = 0 }: Statue) {
  const size = height / TALL;
  const neck = y + (NECK + (pose === 'queen' ? SEATED : 0)) * size;
  const full: Point = [size, size, size];
  kit.shape(sculpt(FIELDS[pose], bodyCast(near)), 'solid', tone, [x, y, z], full);
  if (pose !== 'queen') kit.shape(near ? GOWNS.near : GOWNS.far, 'solid', tone, [x, y, z], full);
  kit.shape(sculpt(head, headCast(near)), 'solid', tone, [x, neck, z], full, [0.08, glance, 0]);
  const [right, left] = ARMS[pose].map(([, , [u, v, w]]): Point => [x + u * size, y + v * size, z + w * size]);
  return { right, left, crown: neck + 0.2 * size };
}
