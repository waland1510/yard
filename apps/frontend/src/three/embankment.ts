import * as THREE from 'three';
import { block } from './masonry';
import { castBin, fishLamp, slattedBench, turned } from './street-furniture';
import { lit, type Point, type StreetKit, tinted } from './street-kit';

const IRON = 0x1b2320;
const KERB = 0x85827a;
const BRASS = 0x8a6a35;

export function quayRailing(kit: StreetKit, [from, to]: readonly [number, number], z: number, foot = 0.06): void {
  const length = to - from;
  const bays = Math.max(1, Math.round(length / 2.7));
  kit.at((from + to) / 2, foot, z, 0, () => {
    kit.box('trim', KERB, [0, 0, 0], [length, 0.16, 0.36]);
    for (const [y, high, deep] of [
      [0.3, 0.05, 0.07],
      [0.98, 0.04, 0.05],
      [1.16, 0.075, 0.1],
    ])
      kit.box('iron', IRON, [0, y, 0], [length, high, deep]);
    for (let i = 0; i <= bays; i++) {
      const x = (i / bays - 0.5) * length;
      kit.box('iron', IRON, [x, 0.16, 0], [0.13, 1.1, 0.13]);
      block(kit, 'iron', IRON, [x, 1.24, 0], [0.19, 0.06, 0.19]);
      kit.ball('iron', BRASS, [x, 1.37, 0], [0.075, 0.085, 0.075]);
      if (i === bays) continue;
      const bars = kit.fine ? 15 : 5;
      for (let k = 1; k < bars; k++) {
        const at = x + ((k / bars) * length) / bays;
        kit.box('iron', IRON, [at, 0.33, 0], [0.026, 0.68, 0.026]);
        if (kit.fine && k % 2) kit.shape(HOOP, 'iron', IRON, [at, 1.07, 0], [0.075, 0.075, 0.1]);
      }
    }
  });
}

const HOOP = new THREE.TorusGeometry(1, 0.16, 4, 10);

interface QuayLamp {
  at: Point;
  height: number;
  warmth: number;
}

export function quayLamp(kit: StreetKit, { at: [x, y, z], height, warmth }: QuayLamp): void {
  const scale = height / 3.76;
  kit.within(new THREE.Matrix4().makeScale(scale, scale, scale).setPosition(x, y, z), () => {
    fishLamp(kit, IRON);
  });
  kit.light({ colour: warmth, intensity: 1.3, reach: 13 }, [x, y + height, z]);
}

const COLUMN = [
  [0.3, 0],
  [0.3, 0.16],
  [0.23, 0.24],
  [0.19, 0.32],
  [0.18, 0.92],
  [0.22, 0.98],
  [0.2, 1.06],
  [0.12, 1.2],
  [0.09, 1.5],
  [0.07, 4.9],
  [0.12, 4.98],
  [0.07, 5.08],
  [0.05, 6],
] as const;
const CROWN = [
  [0.17, 0],
  [0.18, 0.04],
  [0.09, 0.1],
  [0.04, 0.14],
  [0.06, 0.2],
  [0.004, 0.34],
] as const;
const GLOBE = new THREE.SphereGeometry(1, 16, 10);

export function tripleLamp(kit: StreetKit, { at: [x, y, z], height, warmth }: QuayLamp, reach = 14): void {
  const glow = lit(warmth, 2.4);
  kit.within(new THREE.Matrix4().makeScale(1, height / 6.6, 1).setPosition(x, y, z), () => {
    kit.shape(turned('quay column', COLUMN, kit.fine ? 14 : 8, true), 'iron', IRON, [0, 0, 0], [1, 1, 1]);
  });
  kit.at(x, y, z, 0, () => {
    for (const dx of [-0.78, 0, 0.78]) {
      const top = dx ? height - 1.05 : height;
      if (dx) {
        kit.rod('iron', IRON, [0, top - 0.75, 0], [dx * 0.6, top - 0.86, 0], 0.035);
        kit.rod('iron', IRON, [dx * 0.6, top - 0.86, 0], [dx, top - 0.62, 0], 0.035);
        kit.rod('iron', IRON, [dx, top - 0.62, 0], [dx, top - 0.3, 0], 0.03);
        if (kit.fine) kit.shape(HOOP, 'iron', BRASS, [dx * 0.42, top - 0.62, 0], [0.14, 0.14, 0.2]);
      }
      kit.shape(turned('quay cup', CROWN, 10), 'iron', IRON, [dx, top - 0.16, 0], [1, 1, 1], [Math.PI, 0, 0]);
      kit.shape(GLOBE, 'glow', glow, [dx, top, 0], [0.25, 0.27, 0.25]);
      kit.shape(turned('quay crown', CROWN, 10), 'iron', IRON, [dx, top + 0.22, 0], [1, 1, 1]);
    }
    kit.light({ colour: warmth, intensity: 1.5, reach, size: 0.5 }, [0, height - 0.6, 0]);
  });
}

export function quaySeat(kit: StreetKit, x: number, z: number): void {
  if (!kit.fine) return;
  kit.at(x, 0.06, z, 0, () => {
    block(kit, 'trim', KERB, [0, 0, 0], [2.3, 0.14, 0.9]);
    kit.at(0, 0.14, 0, Math.PI, () => slattedBench(kit, 0, 0, tinted(0x5b4630, 0.9 + kit.extra() * 0.2)));
    castBin(kit, 1.9, 0);
  });
}
