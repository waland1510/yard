import * as THREE from 'three';
import type { UvRect } from './mesh-batch';
import { pickFrom } from './rng';
import { type Shade, type StreetKit, shade, tinted } from './street-kit';

type Rng = () => number;

export type GroundFloor = (kit: StreetKit, width: number, height: number, rng: Rng, near: boolean) => void;

export interface House {
  width: number;
  depth: number;
  floors: number;
  groundHeight: number;
  floorHeight: number;
  wall: Shade;
  wallTop?: Shade;
  trim: Shade;
  roof: Shade;
  windows: { every: number; width: number; height: number; rise: number };
  dark: readonly UvRect[];
  lit: readonly UvRect[];
  home: number;
  top: 'cornice' | 'parapet' | 'gable' | 'mansard' | 'pitched' | 'flat';
  chimneys?: boolean;
  bay?: boolean;
  balcony?: UvRect;
  ledges?: boolean;
  ground: GroundFloor;
  extra?: (kit: StreetKit, house: House, height: number, rng: Rng) => void;
}

function heightOf({ floors, groundHeight, floorHeight }: House): number {
  return groundHeight + floors * floorHeight;
}

export function ledge(
  kit: StreetKit,
  colour: Shade,
  [x, y, z]: readonly [number, number, number],
  [w, h, d]: readonly [number, number, number]
) {
  const [l, r] = [x - w / 2, x + w / 2];
  const under = tinted(0xffffff, 0.62).multiply(shade(colour));
  kit.sheet('trim', colour, [l, y, z + d], [w, 0, 0], [0, h, 0]);
  kit.sheet('trim', under, [l, y, z], [w, 0, 0], [0, 0, d]);
  kit.sheet('trim', colour, [l, y + h, z + d], [w, 0, 0], [0, 0, -d]);
  if (d < 0.2) return;
  kit.sheet('trim', colour, [l, y, z], [0, 0, d], [0, h, 0]);
  kit.sheet('trim', colour, [r, y, z + d], [0, 0, -d], [0, h, 0]);
}

function roofline(kit: StreetKit, house: House, height: number, rng: Rng) {
  const { width, depth, trim, roof, wall, top, wallTop = wall } = house;
  if (top === 'cornice' || top === 'parapet') {
    ledge(kit, trim, [0, height - 0.5, 0], [width, 0.16, 0.16]);
    ledge(kit, trim, [0, height - 0.12, 0], [width, 0.3, top === 'cornice' ? 0.5 : 0.26]);
    if (top === 'parapet') {
      kit.box('wall', wallTop, [0, height + 0.18, -0.2], [width, 0.62, 0.36]);
      ledge(kit, trim, [0, height + 0.8, -0.32], [width, 0.12, 0.46]);
    }
    return height + 0.4;
  }
  if (top === 'mansard') {
    ledge(kit, trim, [0, height - 0.15, 0], [width, 0.32, 0.46]);
    kit.sheet(
      'solid',
      roof,
      [-width / 2, height + 0.1, -0.15],
      [width, 0, 0],
      [0, 2.3, -1],
      tinted(0xffffff, 1.15).multiply(shade(roof))
    );
    const dormers = Math.max(1, Math.round(width / 3));
    for (let i = 0; i < dormers; i++) {
      const x = ((i + 0.5) / dormers - 0.5) * width;
      kit.box('solid', trim, [x, height + 0.35, -0.65], [1.15, 1.6, 0.9]);
      kit.pane(pickFrom(rng, rng() < house.home ? house.lit : house.dark), x, height + 0.5, -0.19, 0.86, 1.3);
    }
    return height + 2.2;
  }
  if (top === 'gable') {
    const peak = height + Math.min(3, width * 0.42);
    const tilt = Math.atan2(peak - height, width / 2);
    const run = Math.hypot(width / 2, peak - height) + 0.35;
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const y = height + ((peak - height) * i) / steps;
      const w = width * (1 - i / steps);
      kit.box('wall', wallTop, [0, y, -0.3], [w, (peak - height) / steps + 0.01, 0.6]);
    }
    for (const side of [-1, 1]) {
      kit.slab(
        'solid',
        trim,
        [(side * width) / 4, (height + peak) / 2 + 0.12, -0.06],
        [run, 0.2, 0.36],
        [0, 0, -side * tilt]
      );
      kit.slab(
        'solid',
        roof,
        [(side * width) / 4, (height + peak) / 2 + 0.06, -depth / 2],
        [run, 0.12, depth],
        [0, 0, -side * tilt]
      );
    }
    return height + 0.4;
  }
  if (top === 'pitched') {
    ledge(kit, trim, [0, height - 0.18, 0], [width, 0.2, 0.34]);
    kit.sheet(
      'solid',
      roof,
      [-width / 2, height, 0.38],
      [width, 0, 0],
      [0, 2.7, -3.6],
      tinted(0xffffff, 1.2).multiply(shade(roof))
    );
    return height + 1.6;
  }
  return height;
}

function chimney(kit: StreetKit, house: House, base: number, x: number, near: boolean) {
  const brick = tinted(0xffffff, 0.8).multiply(shade(house.wall));
  kit.box('wall', brick, [x, base - 1, -2.4], [1.15, 2.9, 0.7]);
  kit.box('solid', house.trim, [x, base + 1.9, -2.4], [1.3, 0.14, 0.84]);
  if (near)
    for (const dx of [-0.32, 0, 0.32])
      kit.rod('solid', 0xa65a3c, [x + dx, base + 2, -2.4], [x + dx, base + 2.45, -2.4], 0.11);
}

function bayWindow(kit: StreetKit, house: House, x: number, near: boolean, rng: Rng) {
  const { groundHeight, floorHeight, wall, trim, roof, windows, lit, dark, home } = house;
  const tall = groundHeight + floorHeight;
  const [half, out] = [1.05, 0.95];
  const side = Math.hypot(0.6, out);
  const angle = Math.atan2(out, 0.6);
  for (const [face, w, px, pz] of [
    [0, half * 2, x, out],
    [-angle, side, x - half - 0.3, out / 2],
    [angle, side, x + half + 0.3, out / 2],
  ] as const) {
    kit.at(px, 0, pz, face, () => {
      kit.sheet('wall', wall, [-w / 2, 0, 0], [w, 0, 0], [0, tall, 0], wall, [0, 0, w / 3, tall / 3]);
      for (const [y, h] of [
        [0.95, groundHeight - 1.35],
        [groundHeight + windows.rise, windows.height],
      ]) {
        const pw = face === 0 ? 0.82 : w * 0.72;
        for (const dx of face === 0 ? [-0.5, 0.5] : [0]) {
          kit.pane(pickFrom(rng, rng() < home ? lit : dark), dx, y, 0.02, pw, h);
        }
        if (near) {
          ledge(kit, trim, [0, y - 0.14, 0], [w, 0.14, 0.12]);
          ledge(kit, trim, [0, y + h, 0], [w, 0.2, 0.1]);
        }
      }
    });
  }
  ledge(kit, trim, [x, tall, 0], [half * 2 + 1, 0.2, out + 0.12]);
  kit.sheet('solid', roof, [x - half - 0.35, tall + 0.2, out], [half * 2 + 0.7, 0, 0], [0, 0.8, -out]);
}

export function buildHouse(kit: StreetKit, house: House, rng: Rng, near: boolean) {
  const { width, depth, floors, groundHeight, floorHeight, wall, trim, windows } = house;
  const height = heightOf(house);
  kit.box('wall', wall, [0, 0, -depth / 2], [width, height, depth], house.wallTop ?? wall);

  const columns = Math.max(1, Math.round((width - 0.5) / windows.every));
  const gap = width / columns;
  const bayAt = house.bay ? -width / 2 + 1.75 : null;
  for (let floor = 0; floor < floors; floor++) {
    const y = groundHeight + floor * floorHeight + windows.rise;
    const h = windows.height * (floor === floors - 1 && floors > 2 ? 0.82 : 1);
    for (let i = 0; i < columns; i++) {
      const x = (i + 0.5) * gap - width / 2;
      if (bayAt !== null && floor === 0 && Math.abs(x - bayAt) < 1.9) continue;
      kit.pane(pickFrom(rng, rng() < house.home ? house.lit : house.dark), x, y, 0.025, windows.width, h);
      if (near && house.ledges !== false) {
        ledge(kit, trim, [x, y - 0.13, 0], [windows.width + 0.22, 0.13, 0.15]);
        ledge(kit, trim, [x, y + h, 0], [windows.width + 0.18, 0.2, 0.1]);
      }
    }
    if (house.balcony && floor === 0) {
      ledge(kit, trim, [0, y - 0.3, 0], [width - 0.3, 0.16, 0.8]);
      kit.sheet(
        'pane',
        0xffffff,
        [-width / 2 + 0.15, y - 0.14, 0.78],
        [width - 0.3, 0, 0],
        [0, 0.95, 0],
        0xffffff,
        house.balcony
      );
    }
  }
  if (bayAt !== null) bayWindow(kit, house, bayAt, near, rng);
  house.ground(kit, width, groundHeight, rng, near);
  const base = roofline(kit, house, height, rng);
  if (house.chimneys) chimney(kit, house, base, width / 2 - 0.7, near);
  house.extra?.(kit, house, height, rng);
}

export function awning(kit: StreetKit, colours: readonly [number, number], x: number, y: number, width: number) {
  const stripes = Math.max(4, Math.round(width / 0.42));
  const each = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const colour = shade(colours[i % 2]);
    const left = x - width / 2 + i * each;
    const under = tinted(0xffffff, 0.6).multiply(colour);
    kit.sheet('solid', colour, [left, y, 1.45], [each, 0, 0], [0, 0.72, -1.4]);
    kit.sheet('solid', under, [left, y + 0.72, 0.04], [each, 0, 0], [0, -0.72, 1.4]);
    kit.sheet('solid', colour, [left, y - 0.24, 1.46], [each, 0, 0], [0, 0.25, 0]);
  }
}

export function railing(kit: StreetKit, rail: UvRect, x0: number, x1: number, z: number, height = 1.05) {
  const [u0, v0, u1, v1] = rail;
  const length = Math.abs(x1 - x0);
  const panel = 2.4;
  const from = Math.min(x0, x1);
  for (let done = 0; done < length - 0.01; done += panel) {
    const w = Math.min(panel, length - done);
    const part: UvRect = [u0, v0, u0 + ((u1 - u0) * w) / panel, v1];
    kit.sheet('cutout', 0xffffff, [from + done, 0.05, z], [w, 0, 0], [0, height, 0], 0xffffff, part);
  }
}

export function nightWall(colour: number, glow: number, share: number): THREE.Color {
  return new THREE.Color(colour).lerp(new THREE.Color(glow), share);
}
