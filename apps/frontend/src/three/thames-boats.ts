import * as THREE from 'three';
import { DRUM } from './front-shapes';
import { block, OCTAGON, OCTAGON_LID } from './masonry';
import { bulbs, guardRail, gunwale, type Hull, hull, RAIL, saloon, WARM } from './river-craft';
import { DOME, lit, type Point, type StreetKit } from './street-kit';

const ENAMEL = 0xe3ddcd;
const NAVY = 0x18232f;
const RED = 0x8e2b22;
const TEAK = 0x7c5638;
const BUFF = 0xc79a4e;
const BLACK = 0x15171a;
const ENSIGN = 0x9c1f26;
const PORT = lit(0xff2e22, 2.2);
const STARBOARD = lit(0x3cff8a, 1.6);
const LIFERING = new THREE.TorusGeometry(1, 0.27, 6, 18);

const STEAMER: Hull = { beam: 1.86, stern: -6.8, bow: 7.1, keel: -0.35, deck: 1.5, sheer: 0.75 };
const LAUNCH: Hull = { beam: 1.86, stern: -6.4, bow: 6.8, keel: -0.35, deck: 1.15, sheer: 0.5 };

function portholes(kit: StreetKit, shape: Hull, y: number) {
  for (const side of [-1, 1]) {
    const line = gunwale(shape, side, -0.01);
    for (let i = 3; i < 14; i += 2) {
      const [x, , z] = line[i];
      kit.at(x * 0.985, y, z, (side * Math.PI) / 2, () => {
        kit.shape(LIFERING, 'solid', BUFF, [0, 0, 0], [0.13, 0.13, 0.08]);
        kit.shape(DISC_PANE, 'glow', i % 4 === 1 ? lit(0xffc27a, 1) : 0x10151c, [0, 0, 0.01], [0.12, 0.12, 1]);
      });
    }
  }
}

const DISC_PANE = new THREE.CircleGeometry(1, 10);

function lifeRing(kit: StreetKit, [x, y, z]: Point) {
  kit.shape(LIFERING, 'solid', RED, [x, y, z], [0.26, 0.26, 0.26]);
  if (!kit.fine) return;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    kit.slab(
      'trim',
      RAIL,
      [x + Math.cos(angle) * 0.26, y + Math.sin(angle) * 0.26, z],
      [0.17, 0.08, 0.15],
      [0, 0, angle]
    );
  }
}

function flag(kit: StreetKit, [x, y, z]: Point, height: number, drop: number) {
  kit.rod('solid', TEAK, [x, y, z], [x, y + height, z], 0.028);
  kit.at(x, y + height - drop, z, -Math.PI / 2 + 0.3, () => {
    for (let i = 0; i < 4; i++)
      kit.sheet('trim', ENSIGN, [i * 0.26, -i * 0.04, Math.sin(i) * 0.05], [0.27, -0.04, 0.05], [0, drop * 0.94, 0]);
    for (let i = 0; i < 4; i++)
      kit.sheet(
        'trim',
        ENSIGN,
        [(i + 1) * 0.26, -(i + 1) * 0.04, Math.sin(i + 1) * 0.05],
        [-0.27, 0.04, -0.05],
        [0, drop * 0.94, 0]
      );
  });
}

function funnel(kit: StreetKit, z: number, foot: number, top: number) {
  const high = top - foot;
  const ring = (from: number, tall: number, radius: number, paint: number) =>
    kit.shape(DRUM, 'solid', paint, [0, foot + high * from, z], [radius, high * tall, radius]);
  ring(0, 0.62, 0.36, BUFF);
  ring(0.62, 0.12, 0.365, RED);
  ring(0.74, 0.26, 0.36, BLACK);
  ring(0.97, 0.03, 0.4, BLACK);
  ring(0, 0.05, 0.44, BLACK);
  if (kit.fine) {
    kit.shape(DRUM, 'solid', 0x0a0b0c, [0, top - 0.02, z], [0.3, 0.01, 0.3]);
    kit.rod('trim', BUFF, [0.26, foot, z + 0.3], [0.26, top - 0.5, z + 0.3], 0.03);
    for (const side of [-1, 1]) kit.rod('trim', BLACK, [side * 0.3, top - 0.6, z], [side * 1.4, foot, z + 0.8], 0.012);
  }
}

function lifeboat(kit: StreetKit, x: number, y: number, z: number) {
  kit.shape(DOME, 'solid', ENAMEL, [x, y + 0.42, z], [0.36, 0.42, 1], [Math.PI, 0, 0]);
  kit.shape(DOME, 'solid', 0x6d7468, [x, y + 0.42, z], [0.35, 0.16, 0.98]);
  if (!kit.fine) return;
  for (const end of [-0.8, 0.8]) {
    kit.rod('trim', RAIL, [x * 0.82, y, z + end], [x * 0.9, y + 0.95, z + end], 0.028);
    kit.rod('trim', RAIL, [x * 0.9, y + 0.95, z + end], [x * 1.12, y + 0.9, z + end], 0.026);
  }
}

export function paddler(kit: StreetKit): void {
  const bands = [
    { to: 0.36, paint: RED },
    { to: 0.4, paint: ENAMEL },
    { to: 0.88, paint: NAVY },
    { to: 1, paint: ENAMEL },
  ];
  hull(kit, STEAMER, bands, TEAK);
  portholes(kit, STEAMER, 0.95);
  for (const side of [-1, 1]) guardRail(kit, gunwale(STEAMER, side));
  saloon(kit, {
    at: [0, 1.52, 3.4],
    size: [2.86, 1.5, 8.3],
    paint: ENAMEL,
    roof: TEAK,
    windows: [4, 9],
    glass: [0.42, 1.2],
    lamp: 1,
  });
  const upper = 3.12;
  for (const side of [-1, 1]) {
    const line = Array.from({ length: 9 }, (_, i): Point => [side * 1.54, upper, 3.5 - i * 1.05]);
    guardRail(kit, line, 0.55);
    lifeboat(kit, side * 1.25, upper, -3.7);
  }
  saloon(kit, {
    at: [0, upper, 2.7],
    size: [1.9, 1.34, 1.7],
    paint: TEAK,
    roof: ENAMEL,
    windows: [3, 2],
    glass: [0.55, 1.12],
    lamp: 0.55,
  });
  lifeRing(kit, [0, upper + 0.28, 2.76]);
  if (kit.fine) {
    for (const z of [0.5, -0.4, -1.3])
      for (const side of [-1, 1]) {
        block(kit, 'trim', TEAK, [side * 0.75, upper + 0.38, z], [0.9, 0.06, 0.3]);
        block(kit, 'trim', TEAK, [side * 0.75, upper, z], [0.7, 0.36, 0.08]);
      }
    kit.shape(OCTAGON, 'solid', RAIL, [0.62, upper, -1.9], [0.14, 0.62, 0.14]);
    kit.shape(OCTAGON_LID, 'solid', RED, [0.62, upper + 0.62, -1.9], [0.14, 1, 0.14]);
    kit.rod('solid', BLACK, [0, 1.6, 6.1], [0, 1.95, 5.9], 0.09);
  }
  funnel(kit, -2.87, upper, 7.15);
  const mast = 10.4;
  kit.rod('solid', BUFF, [0, 4.5, 1.4], [0, mast, 1.4], 0.06);
  kit.rod('solid', BUFF, [-1.2, 8.3, 1.4], [1.2, 8.3, 1.4], 0.035);
  for (const side of [-1, 1]) {
    if (kit.fine) kit.rod('trim', BLACK, [0, 9.6, 1.4], [side * 1.6, 2.2, 0.4], 0.012);
    kit.bud('glow', WARM, [side * 1.2, 8.2, 1.4], 0.07, 0);
    kit.bud('glow', side === 1 ? PORT : STARBOARD, [side * 1.02, upper + 1.15, 2.4], 0.09, 0);
  }
  kit.bud('glow', lit(0xfff0dc, 3), [0, mast, 1.4], 0.1, 0);
  bulbs(kit, [0, mast - 0.4, 1.4], [0, 2.9, 6.9], 13, 0.35);
  bulbs(kit, [0, mast - 0.4, 1.4], [0, 3.6, -6.5], 15, 0.6);
  flag(kit, [0, 1.8, -6.6], 2, 0.72);
}

export function cruiser(kit: StreetKit): void {
  const bands = [
    { to: 0.4, paint: RED },
    { to: 0.45, paint: ENAMEL },
    { to: 0.9, paint: 0x1f3b46 },
    { to: 1, paint: ENAMEL },
  ];
  hull(kit, LAUNCH, bands, 0x8a8478);
  for (const side of [-1, 1]) guardRail(kit, gunwale(LAUNCH, side));
  saloon(kit, {
    at: [0, 1.16, 3.4],
    size: [2.9, 1.5, 8.6],
    paint: ENAMEL,
    roof: 0x2d4a54,
    windows: [3, 10],
    glass: [0.4, 1.28],
    lamp: 1,
  });
  saloon(kit, {
    at: [0, 2.8, 3],
    size: [1.7, 1.1, 1.6],
    paint: ENAMEL,
    roof: 0x2d4a54,
    windows: [3, 2],
    glass: [0.42, 0.94],
    lamp: 0.4,
  });
  if (kit.fine) {
    for (const side of [-1, 1]) {
      const line = Array.from({ length: 8 }, (_, i): Point => [side * 1.42, 2.76, 1.2 - i * 0.92]);
      guardRail(kit, line);
      for (let i = 0; i < 6; i++) block(kit, 'trim', 0x7a2f28, [side * 0.8, 2.78, 0.6 - i * 0.95], [1, 0.36, 0.34]);
    }
  }
  bulbs(kit, [0, 4.6, 2.2], [0, 3.6, -5.3], 11, 0.2);
  kit.rod('solid', RAIL, [0, 3.9, 2.2], [0, 4.75, 2.2], 0.035);
  kit.bud('glow', lit(0xfff0dc, 2.6), [0, 4.8, 2.2], 0.08, 0);
  for (const side of [-1, 1]) kit.bud('glow', side === 1 ? PORT : STARBOARD, [side * 0.92, 3.7, 2.6], 0.08, 0);
  flag(kit, [0, 1.3, -6.1], 1.5, 0.55);
}

const BUS: Hull = { beam: 1.06, stern: -4.76, bow: 5.23, keel: -0.3, deck: 0.55, sheer: 0.22 };

export function catamaran(kit: StreetKit): void {
  const bands = [
    { to: 0.34, paint: 0x6d2a25 },
    { to: 0.8, paint: 0x1b2d40 },
    { to: 1, paint: 0xd7d6cf },
  ];
  hull(kit, BUS, bands, 0x73777a);
  if (kit.fine) for (const side of [-1, 1]) guardRail(kit, gunwale(BUS, side, 0.1).slice(12), 0.36);
  saloon(kit, {
    at: [0, 0.54, 3],
    size: [1.8, 0.98, 7],
    paint: 0xdddbd3,
    roof: 0x24384c,
    windows: [2, 9],
    glass: [0.26, 0.8],
    lamp: 1,
  });
  saloon(kit, {
    at: [0, 1.6, 2.6],
    size: [1.3, 0.62, 1.5],
    paint: 0x24384c,
    roof: 0xdddbd3,
    windows: [2, 2],
    glass: [0.16, 0.52],
    lamp: 0.35,
  });
  kit.rod('solid', RAIL, [0, 2.3, 1.9], [0, 2.95, 1.9], 0.028);
  kit.bud('glow', lit(0xfff0dc, 2.4), [0, 3, 1.9], 0.07, 0);
  for (const side of [-1, 1]) {
    kit.box('solid', 0x24384c, [side * 0.55, 1.6, -3.2], [0.4, 0.42, 0.9]);
    kit.bud('glow', side === 1 ? PORT : STARBOARD, [side * 0.7, 1.96, 2.5], 0.06, 0);
  }
  if (!kit.fine) return;
  for (let i = 0; i < 4; i++) kit.box('trim', 0x9c3a30, [0, 1.62, 0.4 - i * 0.8], [1.2, 0.2, 0.26]);
  lifeRing(kit, [0, 1.92, 2.64]);
}
