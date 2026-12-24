import { SWEETS } from '../confections';
import { DRUM, TRIANGLE } from '../front-shapes';
import { gunwale, type Hull, hull } from '../river-craft';
import { lit, type Point, type StreetKit } from '../street-kit';
import { flatHeart } from './battersea-heart';
import { anyDoll, doll } from './tower-bridge-dolls';

const BOAT: Hull = { beam: 1.95, stern: -5.8, bow: 6, keel: -0.3, deck: 0.95, sheer: 0.7 };
const [GOLD, ROOF] = [0xf6c667, 2.62];
export const BALL = { y: 5.1, z: -1.6 };
const MASTS: readonly Point[] = [
  [0, 4.6, -5],
  [0, 4.9, 1.9],
];

function balloons(kit: StreetKit, [x, y, z]: Point, count: number, seed: number) {
  for (let i = 0; i < count; i++) {
    const [angle, up] = [i * 2.4 + seed, (i % 4) * 0.36];
    const at: Point = [x + Math.cos(angle) * 0.46, y + up + 0.3 * Math.sin(i * 1.9), z + Math.sin(angle) * 0.46];
    kit.ball('solid', SWEETS[(i + seed) % SWEETS.length], at, [0.27, 0.33, 0.27]);
    kit.rod('solid', 0xffffff, at, [x, y - 1.2, z], 0.012);
  }
}

function bunting(kit: StreetKit, from: Point, to: Point, sag: number, first: number) {
  const count = Math.round(Math.abs(to[2] - from[2]) / 0.42);
  const spot = (i: number): Point => {
    const share = i / count;
    return [
      0,
      from[1] + (to[1] - from[1]) * share - Math.sin(share * Math.PI) * sag,
      from[2] + (to[2] - from[2]) * share,
    ];
  };
  for (let i = 0; i < count; i++) {
    const [a, b] = [spot(i), spot(i + 1)];
    kit.rod('solid', 0xffffff, a, b, 0.018);
    kit.shape(TRIANGLE, 'solid', SWEETS[(i + first) % SWEETS.length], b, [0.34, -0.42, 1], [0, Math.PI / 2, 0]);
  }
}

/** It lies along z with its bow at +z and its waterline at y = 0. */
export function partyBoat(kit: StreetKit) {
  hull(
    kit,
    BOAT,
    [
      { to: 0.3, paint: 0xe22a80 },
      { to: 0.38, paint: GOLD },
      { to: 0.86, paint: 0xffffff },
      { to: 1, paint: 0xff70b0 },
    ],
    0xf3cfa4
  );
  kit.slab('solid', 0xffd9e8, [0, 1.75, -1.6], [2.5, 1.6, 6.2]);
  kit.slab('solid', 0xff70b0, [0, ROOF - 0.04, -1.6], [2.95, 0.16, 6.7]);
  kit.slab('solid', GOLD, [0, ROOF - 0.16, -1.6], [2.85, 0.07, 6.6]);
  const porthole = flatHeart(kit.fine ? 10 : 5);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = -4 + i * 1.2;
      kit.shape(porthole, 'solid', 0xffffff, [side * 1.27, 1.75, z], [0.52, 0.52, 1], [0, (side * Math.PI) / 2, 0]);
      kit.shape(
        porthole,
        'glow',
        lit(0xff86bd, 1.1),
        [side * 1.29, 1.76, z],
        [0.39, 0.39, 1],
        [0, (side * Math.PI) / 2, 0]
      );
    }
    for (let i = 0; i <= 8; i++) {
      const z = -4.85 + i * 0.81;
      kit.rod('solid', GOLD, [side * 1.38, ROOF, z], [side * 1.38, ROOF + 0.62, z], 0.026);
    }
    kit.rod('solid', GOLD, [side * 1.38, ROOF + 0.62, -4.85], [side * 1.38, ROOF + 0.62, 1.63], 0.034);
    const rail = gunwale(BOAT, side);
    rail.forEach(([x, y, z], i) => {
      const next = rail[i + 1];
      if (z < 1.6 || !next) return;
      kit.rod('solid', GOLD, [x, y, z], [x, y + 0.6, z], 0.024);
      kit.rod('solid', GOLD, [x, y + 0.6, z], [next[0], next[1] + 0.6, next[2]], 0.03);
    });
  }
  porthole.dispose();
  kit.rod('solid', GOLD, [0, ROOF, BALL.z], [0, BALL.y - 0.4, BALL.z], 0.045);
  for (const [x, y, z] of MASTS) kit.rod('solid', 0xffffff, [x, 0.9, z], [x, y, z], 0.05);
  bunting(kit, MASTS[0], MASTS[1], 0.5, 0);
  bunting(kit, MASTS[1], [0, 1.9, 5.9], 0.3, 2);
  balloons(kit, [0, 5, -5], 11, 1);
  balloons(kit, [0, 5.3, 1.9], 9, 3);
  kit.shape(DRUM, 'solid', 0xf2388f, [0, ROOF, -3.9], [0.55, 0.75, 0.55]);
  kit.slab('solid', 0x4a2a44, [0, ROOF + 0.82, -3.9], [1.2, 0.12, 0.7]);
  doll(kit, [0, ROOF, -4.5], { ...anyDoll(4), arms: [1.1, 2.7] });
}

/** Everybody who is dancing: they bob together, so they are drawn apart from the boat. */
export function dancers(kit: StreetKit) {
  const places: readonly Point[] = [
    [-0.75, ROOF, -2.6],
    [0.6, ROOF, -1.9],
    [-0.6, ROOF, -0.9],
    [0.75, ROOF, -0.2],
    [-0.3, ROOF, 0.8],
    [0.35, 1.05, 2.9],
    [-0.35, 1.2, 3.9],
  ];
  places.forEach((at, i) =>
    doll(kit, at, { ...anyDoll(i), arms: i % 2 ? [2.7, 0.7] : [1.4, 2.9], turn: i % 3 ? Math.PI / 2 : 0.9 })
  );
}

/** A mirrored ball, one unit in radius, in little flat facets that each catch another light. */
export function mirrorBall(kit: StreetKit) {
  const [rows, columns] = kit.fine ? [11, 20] : [6, 9];
  for (let r = 0; r < rows; r++) {
    const tilt = ((r + 0.5) / rows - 0.5) * Math.PI;
    for (let c = 0; c < columns; c++) {
      const angle = (c / columns) * Math.PI * 2;
      const glint = 0.55 + 0.75 * Math.abs(Math.sin(c * 12.9 + r * 78.2));
      kit.at(0, 0, 0, angle, () =>
        kit.slab(
          'glow',
          lit([0xffe1ef, 0xcfe9ff, 0xffffff, 0xffc4de][(c * 3 + r) % 4], glint),
          [0, Math.sin(tilt), Math.cos(tilt)],
          [((Math.PI * 2) / columns) * Math.cos(tilt) * 0.93, (Math.PI / rows) * 0.93, 0.05],
          [-tilt, 0, 0]
        )
      );
    }
  }
}
