import * as THREE from 'three';
import { STATION_FOOTPRINT } from '../station-house';
import { block, type Entrance, type Room } from '../vehicle-kit';

export const { width: WIDE, depth: DEEP } = STATION_FOOTPRINT;
export const TOWER = { z: -2.4, foot: 1.26, head: 0.82, top: 6.1 };
const RUN = { turns: 2, from: 5.8, to: 0.46, round: 1.56, out: 1.55 };
export const MAT = { x: RUN.round, z: TOWER.z + RUN.out + 0.48, wide: 0.84, deep: 0.94, top: 0.23 };
export const BOARDS = 0.1;
export const YARD_WALL = { high: 2.1, thick: 0.34 };
export const POSTS = { x: 1.02, z: -0.12 };

export const FLOOR = 0.14;
export const CEILING = 2.95;
const THICK = 0.07;
export const PODIUM = { front: -2.6, half: 0.64, top: 0.3 };
export const MOUTH = { z: -3.1, y: 1.14, radius: 0.5 };
export const DOORWAY = { half: 0.48, spring: 1.62, rim: 0.14, front: -0.96, back: -1.54, cut: 0.4625, top: 2.3 };

const { lerp } = THREE.MathUtils;

export const girth = (y: number) => lerp(TOWER.foot, TOWER.head, y / TOWER.top);
export const within = (y: number) => girth(y) - THICK;

export function overDoor(x: number) {
  const { half, spring, rim } = DOORWAY;
  return BOARDS + spring + Math.sqrt(Math.max(0, (half + rim * 0.55) ** 2 - x * x));
}

export function course(u: number) {
  const bend = 0.93;
  if (u < bend) {
    const share = u / bend;
    const turn = (share - 1) * RUN.turns * Math.PI * 2;
    const out = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn));
    const at = new THREE.Vector3(out.x * RUN.round, lerp(RUN.from, RUN.to, share), TOWER.z + out.z * RUN.round);
    return { at, out };
  }
  const share = (u - bend) / (1 - bend);
  const y = lerp(RUN.to, 0.2, 1 - (1 - share) ** 2);
  return { at: new THREE.Vector3(RUN.round, y, TOWER.z + share * RUN.out), out: new THREE.Vector3(1, 0, 0) };
}

const SLICES: readonly (readonly [back: number, front: number, inner: number, outer: number])[] = (
  [
    [-0.72, -0.45],
    [-0.45, 0],
    [0, 0.45],
    [0.45, 0.72],
    [0.72, 0.9],
  ] as const
).map(([back, front]) => {
  const [far, near] = [Math.max(Math.abs(back), Math.abs(front)), Math.min(Math.abs(back), Math.abs(front))];
  return [back, front, Math.sqrt(within(1.5) ** 2 - far ** 2), Math.sqrt(TOWER.foot ** 2 - near ** 2)] as const;
});

const TALL = 3;
const SIDES = [1, -1] as const;

const beside = (side: number, from: number, to: number, y0: number, z0: number, y1: number, z1: number) =>
  side > 0 ? block(from, y0, z0, to, y1, z1) : block(-to, y0, z0, -from, y1, z1);

const TOWER_WALLS = [
  ...SIDES.flatMap((side) => [
    ...SLICES.map(([back, front, inner, outer]) =>
      beside(side, inner, outer, 0, TOWER.z + back, TALL, TOWER.z + front)
    ),
    beside(side, DOORWAY.half, 0.88, 0, TOWER.z + 0.9, TALL, TOWER.z + 1.15),
    beside(side, DOORWAY.half, DOORWAY.half + DOORWAY.rim, 0, TOWER.z + 1.15, TALL, DOORWAY.front),
  ]),
  block(-1.05, 0, TOWER.z - TOWER.foot, 1.05, TALL, MOUTH.z),
];

export const DOLL = { x: 0.8, z: -2.02 };
export const RACK = { x: -0.84, z: -2.02, wide: 0.3, long: 0.56, high: 0.62 };

const NO_STEP = 1.1;

const TROUGH = Array.from({ length: 22 }, (_, i) => {
  const box = new THREE.Box3();
  let low = Number.POSITIVE_INFINITY;
  for (const step of [i, i + 1]) {
    const { at, out } = course(1 - (step / 22) * 0.56);
    for (const aside of [-0.28, 0.33]) box.expandByPoint(at.clone().addScaledVector(out, aside));
    low = Math.min(low, at.y);
  }
  box.max.y = Math.max(box.max.y + 0.25, NO_STEP);
  box.min.y = low > 1.55 ? low - 0.15 : 0;
  return box;
});

export const RULE = { x: -2.04, z: -0.27, turn: 0.42, high: 1.5 };
export const NEXT = { x: -1.6, z: -1.24, turn: 1.25 };
export const FLOWERS = { x: 2.62, z: -0.35 };
export const ROPE = { x: -0.8, from: -0.12, to: -0.86, high: 0.92 };
export const SHOES = { x: 2.68, z: -1.72, long: 1.1, deep: 0.3 };
export const LOLLIPOPS = [
  { x: -2.6, z: -1, tall: 1.35 },
  { x: -2.62, z: -1.72, tall: 1.75 },
  { x: -2.6, z: -2.55, tall: 1.5 },
];

const TOYS = [
  block(RULE.x - 0.22, 0, RULE.z - 0.1, RULE.x + 0.22, 1.6, RULE.z + 0.1),
  block(NEXT.x - 0.36, 0, NEXT.z - 0.36, NEXT.x + 0.36, 1.8, NEXT.z + 0.36),
  block(ROPE.x - 0.05, 0, ROPE.to, ROPE.x + 0.05, ROPE.high, ROPE.from),
  block(SHOES.x - SHOES.deep / 2, 0, SHOES.z - SHOES.long / 2, 2.86, 1, SHOES.z + SHOES.long / 2),
  ...LOLLIPOPS.map(({ x, z, tall }) => block(-2.86, 0, z - 0.24, x + 0.12, tall, z + 0.24)),
  ...SIDES.map((side) => beside(side, FLOWERS.x - 0.14, 2.86, 0, FLOWERS.z - 0.15, 0.9, FLOWERS.z + 0.15)),
];

export const SLIDE_SOLIDS = [
  block(-WIDE / 2, -0.2, -DEEP, WIDE / 2, BOARDS, 0.3),
  block(-WIDE / 2, 0, -DEEP, WIDE / 2, TALL, -DEEP + YARD_WALL.thick),
  ...SIDES.map((side) => beside(side, WIDE / 2 - YARD_WALL.thick, WIDE / 2, 0, -DEEP, TALL, 0)),
  ...SIDES.map((side) => beside(side, POSTS.x - 0.06, POSTS.x + 0.06, 0, POSTS.z - 0.06, 3.6, POSTS.z + 0.06)),
  ...TOWER_WALLS,
  block(-1.05, 0, MOUTH.z, 1.05, FLOOR, DOORWAY.front),
  block(-DOORWAY.half, DOORWAY.top, -1.5, DOORWAY.half, TALL, DOORWAY.front),
  ...TROUGH,
  ...TOYS,
  block(MAT.x - MAT.wide / 2, 0, MAT.z - MAT.deep / 2, MAT.x + MAT.wide / 2, MAT.top, MAT.z + MAT.deep / 2),
];

/** `bounds` must take in the whole yard, because a ride may start from anywhere in it. */
export const SLIDE_ROOM: Room = {
  bounds: block(-WIDE / 2, -0.2, -DEEP, WIDE / 2, 3.4, 0.3),
  solids: [
    ...SLIDE_SOLIDS,
    block(-1, -0.1, MOUTH.z, 1, PODIUM.top, PODIUM.front),
    block(DOLL.x - 0.3, 0, DOLL.z - 0.32, DOLL.x + 0.4, 1.8, DOLL.z + 0.24),
    block(-1.2, 0, RACK.z - RACK.long / 2, RACK.x + RACK.wide / 2, RACK.high + 0.3, RACK.z + RACK.long / 2),
  ],
};

const EYE = 1.7;

export const SLIDE_ENTRANCE: Entrance = {
  way: ({ x, z }) => {
    const ahead = new THREE.Vector3(0, EYE + BOARDS, -0.5);
    if (z < 0.2 && Math.abs(x) < 0.9) return [ahead];
    return [new THREE.Vector3(THREE.MathUtils.clamp(x, -0.5, 0.5), EYE + BOARDS, 0.75), ahead];
  },
  inside: () => [new THREE.Vector3(0, EYE + FLOOR, -1.5), new THREE.Vector3(0, EYE + FLOOR, -2.25)],
  solids: SLIDE_SOLIDS,
  roof: block(-1.2, -0.1, -3.7, 1.2, 3.4, DOORWAY.front),
};
