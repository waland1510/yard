import * as THREE from 'three';
import { type Grain, mix, Sculpt, smooth } from './figure-sculpt';
import { thinned } from './fugitive-cloth';

export const KNEE = 0.34;
export const UPPER_ARM = 0.28;

type Ring = readonly [y: number, r: number];

const crumple = (y: number, angle: number, at: number, reach: number, depth: number) =>
  depth * Math.exp(-(((y - at) / reach) ** 2)) * Math.sin(y * 190 + 1.4 * Math.sin(angle + 0.8));

function tubeOf(
  rings: readonly Ring[],
  columns: number,
  shape: (y: number, angle: number, r: number) => { wide?: number; side?: number; back?: number; lift?: number }
) {
  return new Sculpt()
    .sheet(rings.length, columns, (row, c) => {
      const [y, r] = rings[row];
      const angle = (c / columns) * Math.PI * 2;
      const { wide = 0, side = 0, back = 0, lift = 0 } = shape(y, angle, r);
      return {
        x: Math.sin(angle) * r * (1 + wide) + side,
        y: y + lift,
        z: Math.cos(angle) * r * (1 + wide) - back,
      };
    })
    .finish();
}

const finer = (rings: readonly Ring[], steps: number): Ring[] =>
  rings.flatMap(([y, r], i) => {
    const next = rings[i + 1];
    if (!next) return [[y, r] as const];
    return Array.from({ length: steps }, (_, k) => [mix(y, next[0], k / steps), mix(r, next[1], k / steps)] as const);
  });

const BULGE = [90, 75, 58, 42, 28, 15, 5].map((degrees) => THREE.MathUtils.degToRad(degrees));

const knuckle = (y: number, r: number, way: 1 | -1, grain: Grain): Ring[] =>
  thinned(BULGE, grain).map((angle) => [
    y + way * Math.sin(angle) * r,
    angle === BULGE[0] ? 0 : Math.cos(angle) * r * 0.985,
  ]);

const ELBOW = 0.93;
const COARSE = 12;

export function upperSleeve(side: number, radius: number, bare: boolean, grain: Grain) {
  const near = grain === 'near';
  const rings: Ring[] = [
    ...knuckle(-UPPER_ARM, radius * ELBOW, -1, grain),
    ...finer(
      [
        [-UPPER_ARM, radius * ELBOW],
        [-0.2, radius * (bare ? 0.92 : 0.95)],
        [-0.06, radius * (bare ? 1.06 : 1)],
        [0.02, radius * 1.02],
        [0.055, radius * 0.95],
        [0.082, radius * 0.7],
        [0.098, radius * 0.34],
        [0.102, 0],
      ],
      near ? 3 : 1
    ),
  ];
  return tubeOf(rings, near ? 20 : COARSE, (y, angle) => ({
    wide: near && !bare ? crumple(y, angle, -0.22, 0.05, 0.055) * smooth(-UPPER_ARM, 0.03 - UPPER_ARM, y) : 0,
    side: -side * 0.062 * smooth(-0.05, 0.1, y),
  }));
}

export function foreSleeve(radius: number, bare: boolean, grain: Grain) {
  const near = grain === 'near';
  const cuff = bare ? 0.56 : 0.88;
  const rings = [
    ...(bare ? ([[-0.245, radius * 0.4]] as const) : ([[-0.205, radius * 0.55]] as const)),
    [-0.226, radius * (cuff - 0.04)] as const,
    [-0.229, radius * cuff] as const,
    ...finer(
      [
        [-0.222, radius * (cuff + 0.02)],
        [-0.13, radius * mix(cuff, ELBOW, 0.6)],
        [0, radius * ELBOW],
      ],
      near ? 4 : 1
    ),
    ...knuckle(0, radius * ELBOW, 1, grain).reverse(),
  ];
  return tubeOf(rings, near ? 20 : COARSE, (y, angle) => ({
    wide: near && !bare ? crumple(y, angle, -0.06, 0.05, 0.05) * smooth(0, -0.03, y) : 0,
  }));
}

const KNEECAP = 0.96;

export function thighTube(radius: number, joined: boolean, grain: Grain) {
  const near = grain === 'near';
  const rings: Ring[] = [
    ...(joined
      ? knuckle(-KNEE, radius * KNEECAP, -1, grain)
      : ([
          [-0.375, 0],
          [-0.369, radius * 0.6],
        ] as const)),
    ...finer(
      [
        [-KNEE, radius * (joined ? KNEECAP : 0.92)],
        [-0.2, radius * 1.02],
        [-0.02, radius * 1.05],
        [0.04, radius * 0.8],
        [0.055, 0],
      ],
      near ? 3 : 1
    ),
  ];
  return tubeOf(rings, near ? 22 : COARSE, (y, angle) => ({
    wide: near ? crumple(y, angle, -0.3, 0.05, 0.03) * smooth(-KNEE, 0.03 - KNEE, y) : 0,
  }));
}

export function shinTube(radius: number, flare: number, bare: boolean, grain: Grain) {
  const near = grain === 'near';
  const rings: Ring[] = [
    ...(bare ? [] : ([[-0.28, flare * 0.7]] as const)),
    [-0.326, flare * 0.95],
    [-0.329, flare],
    ...finer(
      [
        [-0.322, flare * 1.01],
        [-0.22, mix(flare, radius, 0.28)],
        [-0.1, mix(flare, radius * KNEECAP, 0.7)],
        [0, radius * KNEECAP],
      ] as const,
      near ? 4 : 1
    ),
    ...knuckle(0, radius * KNEECAP, 1, grain).reverse(),
  ];
  return tubeOf(rings, near ? 22 : COARSE, (y, angle) => ({
    wide:
      near && !bare
        ? crumple(y, angle, -0.29, 0.06, 0.05) + crumple(y, angle, -0.05, 0.04, 0.03) * smooth(0, -0.03, y)
        : 0,
    back: bare ? 0.012 * Math.exp(-(((y + 0.1) / 0.07) ** 2)) : 0,
    lift: bare ? 0 : 0.012 * Math.max(0, Math.cos(angle)) * smooth(-0.3, -0.325, y),
  }));
}

const SHOE: readonly (readonly [z: number, half: number, tall: number])[] = [
  [-0.082, 0, 0.05],
  [-0.078, 0.022, 0.072],
  [-0.062, 0.034, 0.088],
  [-0.02, 0.038, 0.1],
  [0.03, 0.039, 0.096],
  [0.065, 0.044, 0.076],
  [0.1, 0.0485, 0.061],
  [0.135, 0.048, 0.052],
  [0.16, 0.04, 0.045],
  [0.176, 0.026, 0.037],
  [0.184, 0.01, 0.03],
  [0.185, 0, 0.026],
];

export function shoeUpper(grain: Grain) {
  const lengths = thinned(SHOE, grain);
  const section = [
    [-0.9, 0.012],
    [0.9, 0.012],
    [1, 0.022],
    [0.99, 0.034],
    [0.93, 0.5],
    [0.62, 0.86],
    [0.2, 1],
    [-0.2, 1],
    [-0.62, 0.86],
    [-0.93, 0.5],
    [-0.99, 0.034],
    [-1, 0.022],
  ] as const;
  const sculpt = new Sculpt().sheet(lengths.length, section.length, (r, c) => {
    const [z, half, tall] = lengths[r];
    const [across, up] = section[c];
    return { x: across * half, y: up < 0.04 ? up : up * tall, z };
  });
  if (grain === 'far') return sculpt.finish();
  for (const [z, y] of [
    [0.028, 0.099],
    [0.046, 0.0905],
    [0.064, 0.08],
  ]) {
    sculpt.bar([-0.02, y, z], [0.02, y, z], 0.0032, 0.0032, 5);
  }
  return sculpt.finish();
}

export function shoeSole(grain: Grain) {
  const outline = thinned(SHOE, grain).map(([z, half]) => [z * 1.03, half === 0 ? 0 : half + 0.004] as const);
  return new Sculpt()
    .sheet(outline.length, 4, (r, c) => {
      const [z, half] = outline[r];
      const heel = z > -0.022 && z < 0.045 ? 0.006 : 0;
      return { x: half * (c === 0 || c === 3 ? -1 : 1), y: c < 2 ? heel : 0.02, z };
    })
    .finish();
}

const PALM = [
  [0.03, 0.021, 0.026, 0],
  [0, 0.0205, 0.027, 0],
  [-0.022, 0.0195, 0.035, 0.003],
  [-0.05, 0.0185, 0.0405, 0.002],
  [-0.074, 0.016, 0.0405, 0.001],
  [-0.088, 0.009, 0.034, 0],
  [-0.091, 0, 0, 0],
] as const;

/** `side` 1 is the left hand, -1 the right; `curl` runs from flat (0) to a fist (1.6). */
export function handGeometry(side: number, curl: number, grain: Grain): THREE.BufferGeometry {
  const [round, slim, halves] = grain === 'near' ? [14, 8, [0.5, 0.5]] : [8, 5, [1]];
  const sculpt = new Sculpt();
  const inward = -side;
  const palm = thinned(PALM, grain);
  sculpt.sheet(palm.length, round, (r, c) => {
    const [y, thick, wide, forward] = palm[r];
    const angle = (c / round) * Math.PI * 2;
    const [s, k] = [Math.sin(angle), Math.cos(angle)];
    return {
      x: Math.sign(s) * Math.abs(s) ** 0.8 * thick,
      y,
      z: forward + Math.sign(k) * Math.abs(k) ** 0.8 * wide,
    };
  });
  const fingers = [
    [0.0295, 0.0415, 0.0088],
    [0.0102, 0.046, 0.0092],
    [-0.0095, 0.043, 0.0088],
    [-0.0282, 0.034, 0.0078],
  ];
  for (const [z, length, thick] of fingers) {
    const joints: { x: number; y: number; turn: number; r: number }[] = [];
    let [x, y, turn] = [0, -0.076, 0.12 * curl];
    joints.push({ x, y, turn, r: thick });
    for (const [share, bend] of [
      [1, 0.62],
      [0.68, 0.9],
      [0.5, 0.55],
    ]) {
      turn += bend * curl;
      for (const half of halves) {
        x += inward * Math.sin(turn) * length * share * half;
        y -= Math.cos(turn) * length * share * half;
        joints.push({ x, y, turn, r: thick * (0.86 + 0.14 * share) });
      }
    }
    const tip = joints[joints.length - 1];
    joints.push({
      x: tip.x + inward * Math.sin(turn) * thick * 0.7,
      y: tip.y - Math.cos(turn) * thick * 0.7,
      turn,
      r: 0,
    });
    sculpt.sheet(joints.length, slim, (row, c) => {
      const joint = joints[row];
      const angle = (c / slim) * Math.PI * 2;
      const [u, v] = [Math.sin(angle) * joint.r, Math.cos(angle) * joint.r];
      return {
        x: joint.x + Math.cos(joint.turn) * u,
        y: joint.y + inward * Math.sin(joint.turn) * u,
        z: z + v,
      };
    });
  }
  const close = Math.min(1, curl / 1.4);
  const thumb = thinned(
    [
      [0.004, -0.004, 0.022, 0.014],
      [0.012, -0.028, 0.04, 0.0135],
      [mix(0.014, 0.026, close), -0.052, mix(0.054, 0.046, close), 0.0112],
      [mix(0.016, 0.036, close), -0.072, mix(0.058, 0.034, close), 0.0098],
      [mix(0.018, 0.04, close), -0.086, mix(0.058, 0.02, close), 0.0072],
      [mix(0.018, 0.04, close), -0.091, mix(0.058, 0.014, close), 0],
    ],
    grain
  );
  sculpt.sheet(thumb.length, slim, (r, c) => {
    const [x, y, z, wide] = thumb[r];
    const angle = (c / slim) * Math.PI * 2;
    return { x: inward * x + Math.sin(angle) * wide, y, z: z + Math.cos(angle) * wide };
  });
  return sculpt.finish();
}
