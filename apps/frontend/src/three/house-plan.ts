import type { Hole } from './front-shapes';
import type { Casement } from './house-windows';
import type { UvRect } from './mesh-batch';
import type { Shade, StreetKit } from './street-kit';

type Rng = () => number;

export interface Cladding {
  colour: Shade;
  height: number;
  out: number;
}

export type Carve = (holes: readonly Hole[], cladding?: Cladding) => void;

/** When `carve` is given, call it, with no holes if need be: nothing else draws that wall. */
export type GroundFloor = (
  kit: StreetKit,
  width: number,
  height: number,
  rng: Rng,
  near: boolean,
  carve?: Carve
) => void;

export interface House {
  width: number;
  depth: number;
  floors: number;
  groundHeight: number;
  floorHeight: number;
  wall: Shade;
  wallTop?: Shade;
  paint?: number;
  trim: Shade;
  roof: Shade;
  windows: { every: number; width: number; height: number; rise: number };
  dark: readonly UvRect[];
  lit: readonly UvRect[];
  casement: Casement;
  home: number;
  top: 'cornice' | 'parapet' | 'gable' | 'mansard' | 'pitched' | 'flat';
  chimneys?: boolean;
  bay?: boolean;
  balcony?: UvRect;
  ledges?: boolean;
  ground: GroundFloor;
  extra?: (kit: StreetKit, house: House, height: number, rng: Rng, near: boolean) => void;
  build?: (kit: StreetKit, house: House, near: boolean, end?: 1 | -1) => void;
  ownEnd?: boolean;
}

export function freshPaint(rng: Rng, colours: readonly number[], beside?: House): number {
  const others = colours.filter((colour) => colour !== beside?.paint);
  return others[Math.floor(rng() * others.length)];
}

export function houseHeight({ floors, groundHeight, floorHeight }: House): number {
  return groundHeight + floors * floorHeight;
}

export function bayFaces(x: number) {
  const [half, out] = [1.05, 0.95];
  const side = Math.hypot(0.6, out);
  const angle = Math.atan2(out, 0.6);
  return {
    half,
    out,
    faces: [
      { yaw: 0, w: half * 2, at: x, z: out, pane: 0.82, windows: [-0.5, 0.5] },
      { yaw: -angle, w: side, at: x - half - 0.3, z: out / 2, pane: side * 0.72, windows: [0] },
      { yaw: angle, w: side, at: x + half + 0.3, z: out / 2, pane: side * 0.72, windows: [0] },
    ],
  } as const;
}

export const bayRows = ({ groundHeight, floorHeight, windows }: House) => [
  { y: 0.95, h: groundHeight - 1.35, up: groundHeight, sill: 0.95 },
  { y: groundHeight + windows.rise, h: windows.height, up: floorHeight, sill: windows.rise },
];

export function* upperWindows(house: House): Generator<Hole & { floor: number; gap: number }> {
  const { width, floors, groundHeight, floorHeight, windows } = house;
  if (windows.width === 0) return;
  const columns = Math.max(1, Math.round((width - 0.5) / windows.every));
  const gap = width / columns;
  const bayAt = house.bay ? -width / 2 + 1.75 : null;
  for (let floor = 0; floor < floors; floor++) {
    const y = groundHeight + floor * floorHeight + windows.rise;
    const h = windows.height * (floor === floors - 1 && floors > 2 ? 0.82 : 1);
    for (let i = 0; i < columns; i++) {
      const x = (i + 0.5) * gap - width / 2;
      if (bayAt !== null && floor === 0 && Math.abs(x - bayAt) < 1.9) continue;
      yield { x, y, w: windows.width, h, floor, gap };
    }
  }
}
