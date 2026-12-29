import * as THREE from 'three';
import { ledge } from './front-shapes';
import { carvedHouse } from './house-front';
import { bayFaces, bayRows, type House, houseHeight, upperWindows } from './house-plan';
import { bayRoof, chimney, roofline } from './house-roofs';
import { bayLedges, paintedWindow } from './house-windows';
import { pickFrom } from './rng';
import { type StreetKit, wallUv } from './street-kit';

type Rng = () => number;

function bayWindow(kit: StreetKit, house: House, x: number, near: boolean, rng: Rng) {
  const { groundHeight, floorHeight, wall, trim, lit, dark, home } = house;
  const tall = groundHeight + floorHeight;
  for (const { yaw, w, at, z, pane, windows: spots } of bayFaces(x).faces) {
    kit.at(at, 0, z, yaw, () => {
      kit.sheet('wall', wall, [-w / 2, 0, 0], [w, 0, 0], [0, tall, 0], wall, wallUv(0, 0, w, tall));
      for (const row of bayRows(house)) {
        for (const dx of spots) kit.pane(pickFrom(rng, rng() < home ? lit : dark), dx, row.y, 0.02, pane, row.h);
        if (near) bayLedges(kit, trim, w, row);
      }
    });
  }
}

function plainHouse(kit: StreetKit, house: House, rng: Rng, near: boolean) {
  const { width, depth, groundHeight, wall, trim, windows } = house;
  kit.box('wall', wall, [0, 0, -depth / 2], [width, houseHeight(house), depth], house.wallTop ?? wall);
  const dressed = near && house.ledges !== false ? trim : undefined;
  for (const hole of upperWindows(house))
    paintedWindow(kit, pickFrom(rng, rng() < house.home ? house.lit : house.dark), hole, dressed);
  if (house.balcony && house.floors > 0) {
    const y = groundHeight + windows.rise;
    const [origin, across] = [[-width / 2 + 0.15, y - 0.14, 0.78] as const, [width - 0.3, 0, 0] as const];
    ledge(kit, trim, [0, y - 0.3, 0], [width - 0.3, 0.16, 0.8]);
    kit.sheet('pane', 0xffffff, origin, across, [0, 0.95, 0], 0xffffff, house.balcony);
  }
  if (house.bay) {
    bayWindow(kit, house, -width / 2 + 1.75, near, rng);
    bayRoof(kit, house, -width / 2 + 1.75);
  }
  house.ground(kit, width, groundHeight, rng, near);
}

/** `end` is the side whose wall `endWall` draws. */
export function buildHouse(kit: StreetKit, house: House, rng: Rng, near: boolean, end?: 1 | -1) {
  kit.frontage(() => raiseHouse(kit, house, rng, near, end));
}

function raiseHouse(kit: StreetKit, house: House, rng: Rng, near: boolean, end?: 1 | -1) {
  if (house.build) return house.build(kit, house, near, end);
  const height = houseHeight(house);
  if (kit.fine) carvedHouse(kit, house, rng, near, end);
  else plainHouse(kit, house, rng, near);
  const base = roofline(kit, house, height, rng, near);
  if (house.chimneys) chimney(kit, house, base, house.width / 2 - 0.7, near);
  house.extra?.(kit, house, height, rng, near);
}

export function nightWall(colour: number, glow: number, share: number): THREE.Color {
  return new THREE.Color(colour).lerp(new THREE.Color(glow), share);
}
