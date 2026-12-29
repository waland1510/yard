import type { Direction } from './directions';
import {
  ALL_DIRS,
  ARM_LENGTH,
  armSideQuadrant,
  BUILDING_LINE,
  FRONTAGE,
  QUADRANTS,
  type Quadrant,
  quadrantAt,
  quadrantDirs,
  SIDE_STREET,
} from './street-plan';
import { STATION_FOOTPRINT } from './vehicles';

export interface StreetSite {
  roads: readonly Direction[];
  rivers: ReadonlySet<Direction>;
  stations: readonly { x: number; z: number }[];
  scene: ReadonlySet<Quadrant>;
  terracesFrom?: number | null;
}

type Mouth = 'road' | 'court' | 'river' | 'scene';

export const CORNER = 10;
export const STREET_END = ARM_LENGTH + 2;
export const PAST_END = 48;
const BEND = 0.009;
export const BESIDE_RIVER = 20;
const BESIDE_SCENE = 24.5;
const PARTY_GAP = 0.3;

export function mouthOf({ roads, rivers, scene }: StreetSite, dir: Direction): Mouth {
  if (roads.includes(dir)) return 'road';
  const beside = QUADRANTS.filter((q) => quadrantDirs(q).includes(dir));
  if (beside.every((q) => scene.has(q))) return 'scene';
  const wet = beside.some((q) => !scene.has(q) && quadrantDirs(q).some((each) => rivers.has(each)));
  return wet ? 'river' : 'court';
}

export function onRiver(site: StreetSite, q: Quadrant): boolean {
  return quadrantDirs(q).some((dir) => mouthOf(site, dir) === 'river');
}

function stationIn({ stations }: StreetSite, q: Quadrant): boolean {
  return stations.some(({ x, z }) => quadrantAt(x, z) === q);
}

export function cornerIsBuilt(site: StreetSite, q: Quadrant): boolean {
  return !site.scene.has(q) && !onRiver(site, q) && !stationIn(site, q);
}

function facesArm({ x, z }: { x: number; z: number }, dir: Direction): boolean {
  return (dir === 'north' || dir === 'south') === Math.abs(z) > Math.abs(x);
}

export function stationFacing({ stations }: StreetSite, dir: Direction, side: 1 | -1): boolean {
  return stations.some((at) => quadrantAt(at.x, at.z) === armSideQuadrant(dir, side) && facesArm(at, dir));
}

function pastStations({ stations }: StreetSite, dir: Direction, side: 1 | -1): number {
  const q = armSideQuadrant(dir, side);
  let reach = 0;
  for (const at of stations) {
    if (quadrantAt(at.x, at.z) !== q) continue;
    const along = Math.max(Math.abs(at.x), Math.abs(at.z));
    const end = facesArm(at, dir)
      ? along + STATION_FOOTPRINT.width / 2
      : BUILDING_LINE + PARTY_GAP + STATION_FOOTPRINT.depth;
    reach = Math.max(reach, end + PARTY_GAP);
  }
  return reach;
}

export function terraceFrom(site: StreetSite, dir: Direction, side: 1 | -1): number | null {
  const q = armSideQuadrant(dir, side);
  if (site.scene.has(q)) {
    if (site.terracesFrom === null) return null;
    return Math.max(site.terracesFrom ?? BESIDE_SCENE, pastStations(site, dir, side));
  }
  if (onRiver(site, q)) return BESIDE_RIVER;
  return stationIn(site, q) ? pastStations(site, dir, side) : FRONTAGE + CORNER;
}

export function courtReach(site: StreetSite, dir: Direction, side: 1 | -1): number {
  const q = armSideQuadrant(dir, side);
  return stationIn(site, q) ? pastStations(site, dir, side) - PARTY_GAP * 1.5 : FRONTAGE + CORNER;
}

export function hasSideStreet(from: number | null): from is number {
  return from !== null && from < SIDE_STREET.from - 8;
}

export function bendOf(site: StreetSite, nodeId: number, dir: Direction): 1 | -1 | 0 {
  const [left, right] = ([-1, 1] as const).map(
    (side) => terraceFrom(site, dir, side) === null || onRiver(site, armSideQuadrant(dir, side))
  );
  if (left && right) return 0;
  if (left || right) return left ? 1 : -1;
  return (nodeId + ALL_DIRS.indexOf(dir)) % 2 ? 1 : -1;
}

export function roundTheBend(turn: 1 | -1 | 0, on: number): { x: number; z: number; yaw: number } {
  return { x: turn * BEND * on * on, z: STREET_END + on, yaw: Math.atan(turn * 2 * BEND * on) };
}
