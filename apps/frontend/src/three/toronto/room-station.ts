import * as THREE from 'three';
import { block, type Entrance } from '../vehicle-kit';
import {
  APRON,
  BARRIER,
  BENCH,
  BINS,
  BOOTH,
  CAUTION,
  D,
  DOOR,
  FENCE,
  FLOOR,
  GATES,
  HALL,
  middle,
  PAPERS,
  type Span,
  TOP_UP,
  TRANSFERS,
  W,
} from './vehicle-subway-plan';

const TALL = 3.4;
/** `FLOOR` rounded up: footing.ts counts in tenths of a metre and would take 0.17 for 0.1. */
const FEET = 0.2;
const SIDES = [-1, 1] as const;
const { half: HALF, front: FRONT, back: BACK } = HALL;

const upTo = (y: number, x: Span, z: Span) => block(x[0], 0, z[0], x[1], y, z[1]);
const against = (side: number, deep: number, z: number, wide: number, y: number) =>
  upTo(y, [side * HALF, side * (HALF - deep)], [z - wide / 2, z + wide / 2]);

const SOLIDS: readonly THREE.Box3[] = [
  ...SIDES.flatMap((side) => [
    upTo(TALL, [side * (DOOR.half + 0.01), (side * W) / 2], [FRONT - 0.01, 0.03]),
    upTo(TALL, [side * HALF, (side * W) / 2], [-D, FRONT]),
    upTo(TALL, [side * 2.64, side * 2.86], [0.55, 0.77]),
  ]),
  upTo(TALL, [-W / 2, W / 2], [-D, BACK + 0.01]),
  upTo(FEET, [-HALF, HALF], [BACK, 0.03]),
  upTo(FEET, [-W / 2, W / 2], [0.03, APRON]),
  block(W / 2 - 0.36, 0, 1.94, W / 2 - 0.24, TALL, 2.06),

  upTo(BOOTH.head, BOOTH.x, BOOTH.z),
  ...GATES.posts.map((x) => upTo(FLOOR + GATES.high, x, GATES.z)),
  ...[GATES.shut, FENCE].map((x) => upTo(FLOOR + GATES.high, x, [GATES.hinge - 0.09, GATES.hinge + 0.09])),
  upTo(FLOOR + 1.2, BARRIER.x, [BARRIER.z - 0.17, BARRIER.z + 0.21]),

  against(-1, TRANSFERS.deep, TRANSFERS.z, TRANSFERS.wide, TRANSFERS.top),
  against(-1, TOP_UP.deep, TOP_UP.z, TOP_UP.wide, TOP_UP.top),
  against(-1, TOP_UP.deep + 0.66, TOP_UP.z + 0.05, 0.44, FLOOR + 1.6),
  upTo(BINS.top, BINS.x, [FRONT - BINS.deep, FRONT]),
  against(1, BENCH.deep, middle(BENCH.z), BENCH.z[1] - BENCH.z[0], 1.5),
  upTo(PAPERS.top, [PAPERS.x - PAPERS.wide / 2, PAPERS.x + PAPERS.wide / 2], [FRONT - PAPERS.deep, FRONT]),
  upTo(
    FLOOR + 0.62,
    [CAUTION.x - CAUTION.half, CAUTION.x + CAUTION.half],
    [CAUTION.z - CAUTION.half, CAUTION.z + CAUTION.half]
  ),
];

const eyes = (x: number, z: number) => new THREE.Vector3(x, FLOOR + 1.7, z);
const LANE = middle(GATES.open[0]);

export const STATION_ENTRANCE: Entrance = {
  way: () => [new THREE.Vector3(0, 1.7, 1.3)],
  inside: () => [eyes(-0.2, 0.1), eyes(LANE, -1.7), eyes(LANE, -3.75)],
  solids: SOLIDS,
  roof: block(-W / 2, 0, -D, W / 2, TALL, APRON - 0.05),
};
