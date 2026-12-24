import { DIRECTION_FORWARD, type Direction } from './directions';

export const ROAD_HALF = 5;
export const SIDEWALK = 2.5;
export const ARM_LENGTH = 90;

export const BUILDING_LINE = ROAD_HALF + SIDEWALK;

export const FRONTAGE = 8.2;
/** Feet and the sets' plazas have their own heights, set to fit this one. */
export const PAVEMENT_Y = 0.05;
export const SIDE_STREET = { from: 44, to: 54 } as const;

export const ALL_DIRS: readonly Direction[] = ['north', 'south', 'east', 'west'];

export type Quadrant = 'NE' | 'NW' | 'SE' | 'SW';
export const QUADRANTS: readonly Quadrant[] = ['NE', 'NW', 'SE', 'SW'];

export function rotYForDirection(dir: Direction): number {
  const { x, z } = DIRECTION_FORWARD[dir];
  return Math.atan2(x, z);
}

export function quadrantAt(x: number, z: number): Quadrant {
  if (z < 0) return x < 0 ? 'NW' : 'NE';
  return x < 0 ? 'SW' : 'SE';
}

export function quadrantSign(q: Quadrant): { sx: 1 | -1; sz: 1 | -1 } {
  return { sx: q.endsWith('E') ? 1 : -1, sz: q.startsWith('S') ? 1 : -1 };
}

export function quadrantDirs(q: Quadrant): [Direction, Direction] {
  return [q.startsWith('S') ? 'south' : 'north', q.endsWith('E') ? 'east' : 'west'];
}

export function armSideQuadrant(dir: Direction, side: 1 | -1): Quadrant {
  const yaw = rotYForDirection(dir);
  return quadrantAt(side * Math.cos(yaw) + Math.sin(yaw), Math.cos(yaw) - side * Math.sin(yaw));
}
