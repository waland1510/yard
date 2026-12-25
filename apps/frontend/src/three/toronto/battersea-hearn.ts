import * as THREE from 'three';
import { DISC, DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { DOME, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { CONCRETE, DARK, STEEL } from './pieces';

const SIDES = [-1, 1] as const;
const [BRICK, SOOT, COPING] = [0x6d4a42, 0x4a3532, 0x8a7f78];
const LAND = 1.1;
const SHAFT = new THREE.CylinderGeometry(0.93, 1, 1, 28, 1, true).translate(0, 0.5, 0);

export const FRONT = -43;
export const CHIMNEY = { x: 9, z: -58, height: 43.4, foot: 3.5 };

const luck = (column: number, row: number) => (column * 31 + row * 17 + ((column * row) % 7) * 5) % 13;

export const brokenGlass =
  (party: boolean): Painter =>
  (ctx, glow, w, h) => {
    const [columns, rows] = [4, 14];
    ctx.fillStyle = '#1d1a1c';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < rows; row++)
      for (let column = 0; column < columns; column++) {
        const chance = luck(column, row);
        const pane = [(column / columns) * w + 1.5, (row / rows) * h + 1.5, w / columns - 3, h / rows - 3] as const;
        const lamp = party && chance > 3 ? ['#ff9a3c', '#ff5f8a', '#ffc45c'][chance % 3] : '';
        ctx.fillStyle = lamp || (chance < 5 ? '#0b0b0f' : ['#4a5878', '#5b6a8c', '#3a4662'][chance % 3]);
        ctx.fillRect(...pane);
        if (!lamp) continue;
        glow.globalAlpha = 0.85;
        glow.fillStyle = lamp;
        glow.fillRect(...pane);
      }
  };

interface Hall {
  from: number;
  to: number;
  height: number;
  z: number;
  deep: number;
}

function hall(kit: StreetKit, { from, to, height, z, deep }: Hall, glass: (bay: number) => UvRect | undefined) {
  const wide = to - from;
  const middle = (from + to) / 2;
  const bays = Math.round(wide / 3.8);
  const bay = wide / bays;
  const foot = tinted(SOOT, 0.8);
  kit.box('wall', SOOT, [middle, LAND, z - deep / 2], [wide, height, deep], 0x2f2a2c);
  kit.box('solid', COPING, [middle, LAND + height, z - deep / 2 + 0.1], [wide + 0.5, 0.45, deep + 0.4]);
  kit.box('solid', foot, [middle, LAND, z + 0.1], [wide, 0.9, 0.3]);
  for (let i = 0; i <= bays; i++) {
    const x = from + i * bay;
    kit.box('wall', BRICK, [x, LAND, z + 0.25], [1, height - 0.6, 0.6], COPING);
    const picture = i < bays ? glass(i) : undefined;
    if (!picture) continue;
    kit.pane(picture, x + bay / 2, LAND + 2.4, z + 0.04, bay - 1.2, height - 4.4);
    kit.box('solid', COPING, [x + bay / 2, LAND + 2.1, z + 0.12], [bay - 1, 0.3, 0.3]);
  }
}

export function chimney(kit: StreetKit, { x, z, height, foot }: typeof CHIMNEY) {
  const rings = 9;
  const radius = (share: number) => foot * (1 - share * 0.47);
  kit.at(x, LAND, z, 0, () => {
    for (let i = 0; i < rings; i++) {
      const [low, tall] = [(i / rings) * height, height / rings];
      const r = radius(i / rings);
      kit.shape(SHAFT, 'solid', tinted(CONCRETE, 1.15 - i * 0.045), [0, low, 0], [r, tall, r]);
      if (kit.fine) kit.shape(DRUM, 'solid', tinted(CONCRETE, 0.8), [0, low, 0], [r * 1.012, 0.14, r * 1.012]);
    }
    const lip = radius(1);
    kit.shape(DRUM, 'solid', 0x55504e, [0, height - 1.3, 0], [lip * 1.13, 1.5, lip * 1.13]);
    for (const share of [0.55, 0.78, 0.985])
      for (let i = 0; i < 6; i++) {
        const turn = (i / 6) * Math.PI * 2;
        const r = radius(share) + 0.3;
        kit.ball(
          'pulse',
          lit(0xff3a2a, 2.8),
          [Math.sin(turn) * r, share * height, Math.cos(turn) * r],
          [0.3, 0.3, 0.3]
        );
      }
    for (const side of SIDES)
      kit.rod('solid', DARK, [side * 0.35, 0, radius(0) + 0.1], [side * 0.35, height, lip + 0.12], 0.05);
  });
}

export function powerHouse(kit: StreetKit, [dark, party]: readonly [UvRect, UvRect]) {
  hall(kit, { from: -13, to: 19, height: 20.5, z: -51, deep: 14 }, () => dark);
  hall(kit, { from: -25, to: 24, height: 14.6, z: FRONT, deep: 8 }, (bay) => {
    if (bay < 7) return bay ? undefined : dark;
    return bay > 7 && bay < 10 ? party : dark;
  });
  hall(kit, { from: 24, to: 38, height: 7.6, z: FRONT - 1, deep: 8 }, () => dark);
  for (const x of [-20, -6, 15]) {
    kit.box('solid', 0x4c4f55, [x, LAND + 14.6, -47], [3.4, 1.6, 2.6]);
    kit.shape(DISC, 'solid', DARK, [x, LAND + 15.5, -45.68], [0.6, 0.6, 1]);
  }
  for (const [x, w] of [
    [-18.8, 4.4],
    [6.5, 4.8],
  ]) {
    kit.box('solid', 0x59606a, [x, LAND, FRONT + 0.3], [w, 3.8, 0.4]);
    for (let i = 1; i < 8; i++) kit.box('solid', 0x3f454d, [x, LAND + i * 0.47, FRONT + 0.52], [w - 0.1, 0.06, 0.04]);
  }
}

/** Arms run along x. */
export function pylon(kit: StreetKit, [x, y, z]: Point, height: number) {
  const width = (share: number) => (1 - share) * height * 0.105 + 0.32;
  const levels = kit.fine ? 7 : 4;
  kit.at(x, y, z, 0.22, () => {
    for (const side of SIDES)
      for (const depth of SIDES)
        kit.rod('trim', STEEL, [side * width(0), 0, depth * width(0)], [side * 0.32, height, depth * 0.32], 0.11);
    for (let i = 0; i < levels; i++) {
      const [a, b] = [i / levels, (i + 1) / levels];
      for (const side of SIDES)
        kit.rod('trim', STEEL, [side * width(a), a * height, width(a)], [-side * width(b), b * height, width(b)], 0.06);
    }
    for (const [share, reach] of [
      [0.66, 0.2],
      [0.79, 0.26],
      [0.92, 0.17],
    ]) {
      const [at, arm] = [share * height, reach * height];
      kit.rod('trim', STEEL, [-arm, at, 0], [arm, at, 0], 0.1);
      for (const side of SIDES) {
        kit.rod('trim', STEEL, [side * arm, at, 0], [0, at + height * 0.055, 0], 0.07);
        kit.rod('trim', 0xd8d2c4, [side * arm, at, 0], [side * arm, at - 0.9, 0], 0.13);
      }
    }
    kit.ball('pulse', lit(0xff3a2a, 2.4), [0, height + 0.2, 0], [0.22, 0.22, 0.22]);
  });
}

export function silos(kit: StreetKit, [x, y, z]: Point, count: number, height: number) {
  for (let i = 0; i < count; i++) {
    const at = x + i * 4.3;
    kit.shape(DRUM, 'trim', tinted(CONCRETE, i % 2 ? 0.66 : 0.72), [at, y, z], [2.2, height, 2.2]);
    kit.shape(DOME, 'trim', tinted(CONCRETE, 0.6), [at, y + height, z], [2.2, 0.7, 2.2]);
  }
  kit.box('trim', tinted(CONCRETE, 0.55), [x + ((count - 1) * 4.3) / 2, y + height + 0.5, z], [count * 4.3, 1.5, 1.8]);
}
