import * as THREE from 'three';
import { CONE } from '../front-shapes';
import type { Steps } from '../in-turns';
import { type Cast, clay, type Limb, type Lump, melt, sculpt, sculptAhead } from '../sculpture';
import type { Point, StreetKit } from '../street-kit';

type Part = Lump | Limb;

const HIP = [1.12, -0.66] as const;
const POLL = [2.1, 1.1] as const;

const TRUNK: readonly Part[] = [
  { at: [0, 1.25, -0.05], size: [0.34, 0.36, 0.74] },
  { at: [0, 1.28, 0.52], size: [0.3, 0.38, 0.36] },
  { at: [0, 1.33, -0.6], size: [0.35, 0.37, 0.42] },
  { from: [0, 1.36, 0.6], to: [0, 1.8, 0.96], thick: [0.29, 0.2] },
  { from: [0, 1.8, 0.96], to: [0, 2.12, 1.08], thick: [0.2, 0.14] },
];
const FLANK: readonly Part[] = [
  { at: [0.2, 1.1, -0.66], size: [0.17, 0.36, 0.29] },
  { at: [0.18, 1.14, 0.5], size: [0.15, 0.36, 0.23] },
];
const HEAD: readonly Part[] = [
  { at: [0, 2.13, 1.16], size: [0.13, 0.15, 0.17] },
  { from: [0, 2.1, 1.2], to: [0, 1.82, 1.53], thick: [0.125, 0.08] },
  { at: [0, 1.79, 1.57], size: [0.095, 0.085, 0.105] },
  { at: [0, 1.96, 1.22], size: [0.09, 0.14, 0.13] },
];

const fore = (side: number, up: boolean): Part[] =>
  up
    ? [
        { from: [side * 0.17, 1.0, 0.56], to: [side * 0.17, 0.82, 0.98], thick: [0.115, 0.078] },
        { from: [side * 0.17, 0.82, 0.98], to: [side * 0.17, 0.46, 0.84], thick: [0.07, 0.056] },
        { at: [side * 0.17, 0.38, 0.82], size: [0.075, 0.09, 0.08] },
      ]
    : [
        { from: [side * 0.17, 1.0, 0.54], to: [side * 0.17, 0.56, 0.6], thick: [0.115, 0.076] },
        { from: [side * 0.17, 0.56, 0.6], to: [side * 0.17, 0.14, 0.57], thick: [0.07, 0.056] },
        { at: [side * 0.17, 0.07, 0.6], size: [0.08, 0.08, 0.1] },
      ];

const hind = (side: number, back: number): Part[] => [
  { from: [side * 0.2, 1.05, -0.7], to: [side * 0.18, 0.62, -0.86 - back], thick: [0.17, 0.088] },
  { from: [side * 0.18, 0.62, -0.86 - back], to: [side * 0.18, 0.14, -0.78 - back], thick: [0.08, 0.058] },
  { at: [side * 0.18, 0.07, -0.75 - back], size: [0.082, 0.08, 0.1] },
];

const lock = (x: number, y: number, z: number, fall: number, sweep: number): Part[] => [
  { from: [0, y, z], to: [x * 0.7, y - fall * 0.4, z - sweep * 0.5], thick: [0.07, 0.075] },
  { from: [x * 0.7, y - fall * 0.4, z - sweep * 0.5], to: [x, y - fall, z - sweep], thick: [0.07, 0.03] },
];

const MANE: readonly Part[] = [
  ...lock(0.04, 2.27, 1.16, 0.3, -0.16),
  ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => {
    const [y, z] = [2.24 - i * 0.115, 1.02 - i * 0.092];
    return [...lock(-0.24 - i * 0.02, y, z, 0.42 + (i % 2) * 0.12, 0.14), ...lock(0.2, y, z, 0.24, 0.2)];
  }),
];

const TAIL: readonly Part[] = [-1, 0, 1].flatMap((side): Part[] => [
  { from: [0, 0, 0], to: [side * 0.07, -0.1, -0.3], thick: [0.075, 0.1] },
  { from: [side * 0.07, -0.1, -0.3], to: [side * 0.13, -0.62, -0.46], thick: [0.1, 0.09] },
  { from: [side * 0.13, -0.62, -0.46], to: [side * 0.17, -1.05, -0.36], thick: [0.085, 0.025] },
]);

const swung =
  ([py, pz]: readonly [number, number], angle: number) =>
  ([x, y, z]: Point): Point => {
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const [up, out] = [y - py, z - pz];
    return [x, py + up * cos + out * sin, pz + out * cos - up * sin];
  };

/** `rear` lifts the forehand about the hips, in radians. */
export const onSteed = (rear: number, at: Point) => swung(HIP, rear)(at);

/** A rearing horse tucks its chin, so the head turns less than the neck does. */
export const headTurn = (rear: number) => rear * 0.25;
export const onHead = (rear: number, at: Point) => onSteed(rear, swung(POLL, headTurn(rear) - rear)(at));

const moved = (parts: readonly Part[], move: (at: Point) => Point, turn: number): Part[] =>
  parts.map((part) =>
    'size' in part
      ? { ...part, at: move(part.at), nod: (part.nod ?? 0) - turn }
      : { ...part, from: move(part.from), to: move(part.to) }
  );
const reared = (parts: readonly Part[], rear: number) => moved(parts, (at) => onSteed(rear, at), rear);

function mould(rear: number) {
  const trunk = clay(reared(TRUNK, rear), 0.2);
  const flank = clay(reared(FLANK, rear), 0.12);
  const head = clay(
    moved(HEAD, (at) => onHead(rear, at), headTurn(rear)),
    0.08
  );
  const legs = [
    clay(reared(fore(-1, rear > 0), rear), 0.05),
    clay(reared(fore(1, true), rear), 0.05),
    clay(hind(-1, 0.02), 0.05),
    clay(hind(1, rear > 0 ? 0.1 : 0.2), 0.05),
  ];
  const body = (x: number, y: number, z: number) => {
    let near = melt(trunk(x, y, z), flank(Math.abs(x), y, z), 0.12);
    near = melt(near, head(x, y, z), 0.09);
    for (const leg of legs) near = melt(near, leg(x, y, z), 0.09);
    return near;
  };
  return { rear, body, mane: clay(reared(MANE, rear), 0.03) };
}

export const STANDING = mould(0);
export const REARING = mould(0.66);
const tail = clay(TAIL, 0.04);

export interface Coat {
  hair: number;
  shade: number;
  mane: number;
  hoof: number;
  eye: number;
  /** Grey stockings and muzzle, and a spotted rump. */
  dappled?: boolean;
}

const boxOf = (rear: number): [Point, Point] =>
  rear
    ? [
        [-0.5, -0.06, -1.6],
        [0.5, 3.3, 1.35],
      ]
    : [
        [-0.5, -0.06, -1.3],
        [0.5, 2.5, 1.8],
      ];

function castIn([low, high]: [Point, Point], cell: number, colour: number, { shade }: Coat): Cast {
  return { low, high, cell, colour: new THREE.Color(colour), patina: new THREE.Color(shade) };
}

const TAIL_BOX: [Point, Point] = [
  [-0.35, -1.15, -0.65],
  [0.35, 0.12, 0.12],
];

/** Has to make the same casts as `steedBody` and `steedTail`, or they carve them again, all at once. */
export function* steedAhead(
  { rear, body, mane }: typeof STANDING,
  coat: Coat,
  cells: { body: number; tail: number },
  maned = true
): Steps<void> {
  yield* sculptAhead(body, castIn(boxOf(rear), cells.body, coat.hair, coat));
  if (maned) yield* sculptAhead(mane, castIn(boxOf(rear), cells.body, coat.mane, coat));
  yield* sculptAhead(tail, castIn(TAIL_BOX, cells.tail, coat.mane, coat));
}

/** Faces z and stands on y = 0, 1.6 at the withers. */
export function steedBody(
  kit: StreetKit,
  { rear, body, mane }: typeof STANDING,
  coat: Coat,
  cell: number,
  maned = true
) {
  const shade = new THREE.Color(coat.shade);
  const flesh = sculpt(body, castIn(boxOf(rear), cell, coat.hair, coat));
  const { position, color } = flesh.attributes;
  const [hoof, tone] = [new THREE.Color(coat.hoof), new THREE.Color()];
  const lifted = [
    [-0.17, 0.07, 0.6],
    [0.17, 0.38, 0.82],
  ].map(([x, y, z]) => onSteed(rear, [x, rear && x < 0 ? 0.38 : y, rear && x < 0 ? 0.82 : z]));
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    if (coat.dappled) {
      const spots = Math.sin(x * 21 + z * 5) * Math.sin(y * 19) * Math.sin(z * 23 + x * 4);
      const ends = Math.max(0, 0.85 - y) * 0.95 + Math.max(0, z - 1.42) * 2.2;
      tone.setRGB(color.getX(i), color.getY(i), color.getZ(i));
      tone.lerp(shade, Math.min(0.85, ends + Math.max(0, spots - 0.12) * (z < 0.7 ? 0.9 : 0.25)));
      color.setXYZ(i, tone.r, tone.g, tone.b);
    }
    const near = lifted.some(([a, b, c]) => Math.hypot(x - a, y - b, z - c) < 0.115);
    if (near || (y < 0.14 && z < -0.4)) color.setXYZ(i, hoof.r, hoof.g, hoof.b);
  }
  kit.shape(flesh, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
  if (maned) {
    const locks = sculpt(mane, castIn(boxOf(rear), cell, coat.mane, coat));
    kit.shape(locks, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
  }
  for (const side of [-1, 1]) {
    const tilt: Point = [-0.1 - headTurn(rear), 0, -side * 0.22];
    kit.shape(CONE, 'solid', coat.hair, onHead(rear, [side * 0.075, 2.22, 1.12]), [0.05, 0.2, 0.034], tilt);
    kit.ball('solid', coat.eye, onHead(rear, [side * 0.108, 2.08, 1.27]), [0.022, 0.034, 0.034]);
    kit.ball('solid', coat.shade, onHead(rear, [side * 0.048, 1.79, 1.665]), [0.016, 0.02, 0.012]);
  }
}

export function steedTail(kit: StreetKit, coat: Coat, cell: number) {
  const hair = sculpt(tail, castIn(TAIL_BOX, cell, coat.mane, coat));
  kit.shape(hair, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
}

const FEATHER = (() => {
  const made = new THREE.PlaneGeometry(1, 1, 2, 6).translate(0, 0.5, 0);
  const { position, normal } = made.attributes;
  const color = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [x, y] = [position.getX(i), position.getY(i)];
    const width = y > 0.99 ? 0.12 : 0.62 + 0.38 * Math.sin(Math.min(1, y * 1.5) * Math.PI * 0.62);
    position.setXYZ(i, x * width + y * y * 0.12, y, (0.25 - x * x) * 0.16 - y * y * 0.06);
    normal.setXYZ(i, x * 0.9, 0, 0.85);
    color.fill(0.72 + 0.28 * (1 - y) - Math.abs(x) * 0.16, i * 3, i * 3 + 3);
  }
  made.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return made;
})();

/** An open right wing in the plane of x and y, hinged at the origin. `side` -1 draws the left one. */
export function steedWing(kit: StreetKit, side: 1 | -1, quill: number, covert: number, fine: boolean) {
  const [elbow, wrist] = [
    [0.5, 0.42],
    [1.12, 0.86],
  ];
  const arm = (t: number) =>
    t < 0.45
      ? [(elbow[0] * t) / 0.45, (elbow[1] * t) / 0.45]
      : [
          elbow[0] + ((wrist[0] - elbow[0]) * (t - 0.45)) / 0.55,
          elbow[1] + ((wrist[1] - elbow[1]) * (t - 0.45)) / 0.55,
        ];
  const feather = (t: number, angle: number, long: number, wide: number, z: number, colour: number) => {
    const [x, y] = arm(t);
    const turn = side * (angle - Math.PI / 2);
    kit.shape(FEATHER, 'solid', colour, [side * x, y, z], [wide * side, long, 1], [0, 0, turn]);
  };
  const [flight, over] = fine ? [22, 20] : [12, 8];
  for (let i = 0; i < flight; i++) {
    const t = i / (flight - 1);
    const reach =
      0.72 + 1.02 * Math.sin(Math.min(1, t * 1.12) * Math.PI * 0.5) ** 1.5 - 0.22 * Math.max(0, t - 0.8) * 5;
    feather(Math.min(1, t * 1.55), -1.62 + 2.6 * t ** 1.7, reach, (fine ? 0.2 : 0.3) + t * 0.03, -0.004 * i, quill);
  }
  for (const [row, long] of [
    [0.03, 0.62],
    [0.06, 0.36],
  ])
    for (let i = 0; i < over; i++) {
      const t = i / (over - 1);
      feather(Math.min(1, t * 1.3), -1.6 + 2.5 * t ** 1.9, long * (0.8 + t * 0.5), 0.2, row - 0.002 * i, covert);
    }
  kit.rod('solid', covert, [0, 0, 0.03], [side * elbow[0], elbow[1], 0.05], 0.09);
  kit.rod('solid', covert, [side * elbow[0], elbow[1], 0.05], [side * wrist[0], wrist[1], 0.05], 0.065);
  kit.ball('solid', covert, [side * wrist[0], wrist[1], 0.05], [0.085, 0.085, 0.07]);
  kit.ball('solid', covert, [side * elbow[0], elbow[1], 0.05], [0.09, 0.09, 0.08]);
}
