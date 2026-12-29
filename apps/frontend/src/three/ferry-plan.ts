import * as THREE from 'three';
import { every, type Outline, rectangle, rounded, Shell, type ShellFace } from './vehicle-shell';

export type Side = 1 | -1;
export const SIDES: readonly Side[] = [1, -1];
export const flank = (side: Side) => (side === 1 ? 'left' : 'right');

const { clamp } = THREE.MathUtils;

interface HullLines {
  width: number;
  top: number;
  stern: number;
  bow: number;
  sheer: number;
}

export function hullShell({ width, top, stern, bow, sheer }: HullLines): Shell {
  const bottom = -0.35;
  const turn = stern + (bow - stern) * 0.52;
  return new Shell({
    width,
    bottom,
    top,
    rear: stern,
    front: bow,
    round: [0.2, 0.07, 0.3],
    shape: (p) => {
      const up = clamp((p.y - bottom) / (top - bottom), 0, 1.2);
      const fore = clamp((p.z - turn) / (bow - turn), 0, 1);
      const aft = clamp((turn - p.z) / (turn - stern), 0, 1);
      p.x *= (0.8 + 0.2 * up ** 0.7) * (1 - 0.985 * fore ** (1.7 + up * 0.9)) * (1 - 0.13 * aft ** 2);
      p.z -= 0.75 * (1 - up) ** 1.3 * fore ** 2;
      p.y += up * (sheer * fore ** 2 + 0.06 * aft ** 2);
    },
  });
}

export const FERRY_HULL = hullShell({ width: 3.2, top: 0.96, stern: -3.9, bow: 4.6, sheer: 0.5 });
export const DECK = 0.9;

export const SALOON = new Shell({
  width: 2.35,
  bottom: DECK - 0.05,
  top: 2.7,
  rear: -2.55,
  front: 1.0,
  round: [0.12, 0.1, 0.16],
  shape: (p) => {
    p.x *= 1 - 0.04 * clamp(p.y - 1, 0, 1);
  },
});

export const WHEELHOUSE = new Shell({
  width: 1.7,
  bottom: DECK - 0.05,
  top: 3.5,
  rear: 0.7,
  front: 2.15,
  round: [0.12, 0.1, 0.16],
  shape: (p) => {
    p.z -= 0.22 * clamp((p.y - 2.1) / 1.4, 0, 1) * clamp((p.z - 1) / 1.1, 0, 1);
  },
});

export interface FerryPane {
  shell: Shell;
  face: Exclude<ShellFace, 'top'>;
  outline: Outline;
}

const pane = (fine: boolean, a0: number, b0: number, a1: number, b1: number) =>
  rounded(rectangle(a0, b0, a1, b1), 0.07, fine ? 3 : 1, 1);

export function saloonPanes(fine = true): FerryPane[] {
  const beside = SIDES.flatMap((side) =>
    every(-2.32, -0.1, 0.74).map((z) => ({ face: flank(side), outline: pane(fine, z, 1.6, z + 0.62, 2.4) }) as const)
  );
  return [...beside, { face: 'rear', outline: pane(fine, -0.94, 1.6, -0.4, 2.4) } as const].map((made) => ({
    shell: SALOON,
    ...made,
  }));
}

export function wheelhousePanes(fine = true): FerryPane[] {
  return [
    { shell: WHEELHOUSE, face: 'left', outline: pane(fine, 1.12, 2.35, 1.86, 3.2) },
    { shell: WHEELHOUSE, face: 'front', outline: pane(fine, -0.66, 2.33, -0.03, 3.2) },
    { shell: WHEELHOUSE, face: 'front', outline: pane(fine, 0.03, 2.33, 0.66, 3.2) },
  ];
}

export const AFT_DOOR = { from: -0.245, to: 0.385, low: 0.92, high: 2.58 };
export const SIDE_DOOR = { from: 1.12, to: 1.86, low: 1.2, high: 3.2 };

export const doorway = ({ from, to, low, high }: typeof AFT_DOOR, fine = true): Outline => {
  const sharp = rectangle(from, low, to, high);
  return fine ? rounded(sharp, 0.001, 1, 0.45) : sharp;
};

export const ferryDoors = (fine: boolean): FerryPane[] => [
  { shell: SALOON, face: 'rear', outline: doorway(AFT_DOOR, fine) },
  { shell: WHEELHOUSE, face: 'right', outline: doorway(SIDE_DOOR, fine) },
];

export const WELL: readonly Outline[] = [rectangle(-1.13, -2.52, 1.13, 0.98), rectangle(-0.82, 0.9, 0.82, 2.1)];

export const deckHalf = (z: number) => FERRY_HULL.at('left', z, FERRY_HULL.spec.top - 0.08).x - 0.1;
export const deckAt = (z: number) => FERRY_HULL.at('top', 0, z).y - 0.05;

export const FLOOR = 0.56;
export const BRIDGE = 1.2;
export const CEILING = 2.64;
export const DEEP = 0.05;
export const WALL = 1.1;
export const SILL = 1.5;
export const BULKHEAD = 0.64;
export const STAIRS = { from: -0.8, to: -0.08, foot: 0.12, rise: (BRIDGE - FLOOR) / 3 };
