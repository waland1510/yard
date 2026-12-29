import * as THREE from 'three';
import type { Ground, Spot, TubeKit } from './tube-light';
import { block } from './vehicle-kit';

interface Look {
  ground?: Ground;
  gloss?: number;
}

export interface Paint extends Look {
  colour: number;
}

export type Span = readonly [from: number, to: number];
type Point = readonly [x: number, y: number];

export const METAL = { ground: 'steel', gloss: 0.8 } as const;
export const WOOD = { ground: 'timber', gloss: 0.5 } as const;

function quad(corners: readonly Spot[]) {
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  made.setIndex([0, 1, 2, 0, 2, 3]);
  made.computeVertexNormals();
  return made;
}

export function strip(
  kit: TubeKit,
  side: number,
  [low, high]: readonly [Point, Point],
  [z0, z1]: Span,
  { colour, ...look }: Paint
) {
  const at = ([x, y]: Point, z: number): Spot => [side * x, y, z];
  kit.shape(quad([at(low, z0), at(low, z1), at(high, z1), at(high, z0)]), colour, [0, 0, 0], look);
}

export function between(span: Span, holes: readonly Span[]): Span[] {
  const gaps: Span[] = [];
  let from = span[0];
  for (const [start, end] of holes) {
    if (start > from) gaps.push([from, start]);
    from = Math.max(from, end);
  }
  if (span[1] > from) gaps.push([from, span[1]]);
  return gaps;
}

interface Windows {
  panes: readonly Span[];
  light: Span;
  deep: number;
  pillar: Paint;
  frame: Paint;
}

export function pierced(
  kit: TubeKit,
  side: number,
  along: Span,
  halfAt: (y: number) => number,
  { panes, light: [low, high], deep, pillar, frame }: Windows
) {
  const [below, above]: Point[] = [
    [halfAt(low), low],
    [halfAt(high), high],
  ];
  for (const gap of between(along, panes)) strip(kit, side, [below, above], gap, pillar);
  const { colour, ...look } = frame;
  for (const [z0, z1] of panes) {
    const [middle, long] = [(z0 + z1) / 2, z1 - z0];
    for (const y of [low, high])
      kit.box([deep + 0.03, 0.022, long + 0.04], colour, [side * (halfAt(y) + deep / 2 - 0.012), y, middle], look);
    const lean = Math.atan2(halfAt(low) - halfAt(high), high - low);
    const x = side * ((halfAt(low) + halfAt(high)) / 2 + deep / 2 - 0.012);
    for (const z of [z0, z1])
      kit.box([deep + 0.03, high - low, 0.022], colour, [x, (low + high) / 2, z], look, [0, 0, side * lean]);
  }
}

export function vaulted(kit: TubeKit, profile: readonly Point[], [z0, z1]: Span, { colour, ...look }: Paint) {
  const made = new THREE.BufferGeometry();
  const corners = profile.flatMap(([x, y]) => [x, y, z0, x, y, z1]);
  made.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  made.setIndex(profile.slice(1).flatMap((_, i) => [2 * i, 2 * i + 2, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 1]));
  made.computeVertexNormals();
  kit.shape(made, colour, [0, 0, 0], look);
}

export const overVault = (profile: readonly Point[], [z0, z1]: Span, top: number, spare = 0): THREE.Box3[] =>
  profile.slice(1).map(([x, y], i) => block(profile[i][0], Math.min(y, profile[i][1]) - spare, z0, x, top, z1));

export interface SeatLook {
  cloth: Paint;
  shell: Paint;
  rail: number;
}

export const SEAT = { high: 0.44, deep: 0.44, back: 0.94 };
export const SITTING = 1.28;

export function seat(
  kit: TubeKit,
  [x, floor, z]: Spot,
  wide: number,
  aisle: number,
  { cloth, shell, rail }: SeatLook,
  fine: boolean
) {
  const { colour, ...weave } = cloth;
  const { high, deep, back } = SEAT;
  const lean = -0.13;
  const middle = floor + high + (back - high) / 2 + 0.02;
  kit.block([wide, 0.13, deep], colour, [x, floor + high - 0.065, z + 0.06 + deep / 2], weave, [-0.05, 0, 0], 0.045);
  kit.block([wide, back - high + 0.04, 0.085], colour, [x, middle, z + 0.035], weave, [lean, 0, 0], 0.036);
  const { colour: panel, ...sheen } = shell;
  kit.box([wide - 0.01, back - high + 0.02, 0.012], panel, [x, middle - 0.012, z - 0.018], sheen, [lean, 0, 0]);
  for (const end of [-1, 1])
    kit.pipe(
      [
        [x + end * (wide / 2 - 0.09), floor, z + 0.12],
        [x + end * (wide / 2 - 0.09), floor + high - 0.12, z + 0.12],
      ],
      0.016,
      rail,
      METAL
    );
  if (!fine) return;
  const [top, edge] = [floor + back + 0.03, x + (aisle * wide) / 2];
  const off = z - 0.03;
  kit.pipe(
    [
      [x - (aisle * wide) / 2 + aisle * 0.03, top - 0.05, off],
      [x - (aisle * wide) / 2 + aisle * 0.08, top, off],
      [edge - aisle * 0.08, top, off],
      [edge, top - 0.05, off],
      [edge, floor + high + 0.12, off + 0.05],
    ],
    0.013,
    rail,
    METAL,
    6,
    2
  );
}

export function ceilingLamp(kit: TubeKit, [x, y, z]: Spot, radius: number, rim: number, colour: number, power: number) {
  const down = Math.PI / 2;
  kit.glow(new THREE.CircleGeometry(radius, 16), colour, power, [x, y - 0.018, z], [down, 0, 0]);
  kit.shape(new THREE.CylinderGeometry(radius * 1.02, radius * 1.18, 0.03, 16, 1, true), rim, [x, y - 0.012, z], METAL);
}
