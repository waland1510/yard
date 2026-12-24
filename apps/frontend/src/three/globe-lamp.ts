import { bevelled, turned } from './street-furniture';
import { lit, type Point, type StreetKit } from './street-kit';

const WHOLE: Point = [1, 1, 1];
const IRON = 0x1a1d20;
const COLUMN = [
  [0.2, 0.1],
  [0.2, 0.17],
  [0.13, 0.24],
  [0.105, 0.62],
  [0.15, 0.68],
  [0.15, 0.73],
  [0.085, 0.8],
  [0.074, 1.12],
  [0.1, 1.17],
  [0.1, 1.21],
  [0.062, 1.27],
  [0.046, 3.08],
  [0.09, 3.14],
  [0.09, 3.2],
  [0.04, 3.27],
  [0.034, 3.76],
  [0.075, 3.82],
  [0.075, 3.85],
] as const;
const CUP = [
  [0.02, -0.09],
  [0.034, -0.05],
  [0.1, -0.005],
  [0.112, 0.022],
] as const;
const CAP = [
  [0.075, 0],
  [0.04, 0.035],
  [0.018, 0.05],
  [0.026, 0.085],
  [0.002, 0.13],
] as const;
const GLOBE = [
  [0.52, -0.854],
  [0.79, -0.61],
  [0.95, -0.3],
  [1, 0],
  [0.95, 0.3],
  [0.79, 0.61],
  [0.52, 0.854],
] as const;

function globe(kit: StreetKit, [x, y, z]: Point, r: number) {
  kit.shape(turned('lamp cup', CUP, 14), 'iron', IRON, [x, y, z], [r / 0.17, 1, r / 0.17]);
  const middle: Point = [x, y + r * 0.87, z];
  for (let i = 1; i < GLOBE.length; i++) {
    const band = turned(`opal band ${i}`, [GLOBE[i - 1], GLOBE[i]], 18);
    kit.shape(band, 'glow', lit(0xffd5a0, 1.5 - i * 0.09), middle, [r, r, r]);
  }
  kit.shape(turned('lamp cap', CAP, 12), 'iron', IRON, [x, y + r * 1.72, z], [(r / 0.17) * 1.25, 1, (r / 0.17) * 1.25]);
}

export function globeLamp(kit: StreetKit) {
  kit.shape(bevelled(0.46, 0.11, 0.46, 0.02), 'iron', IRON, [0, 0.055, 0], WHOLE);
  kit.shape(turned('lamp column', COLUMN, 16, true), 'iron', IRON, [0, 0, 0], WHOLE);
  for (const side of [-1, 1]) {
    const arm: Point[] = [
      [0, 3.02, 0],
      [side * 0.16, 3.1, 0],
      [side * 0.33, 3.12, 0],
      [side * 0.44, 3.2, 0],
      [side * 0.46, 3.34, 0],
    ];
    for (let i = 1; i < arm.length; i++) kit.rod('iron', IRON, arm[i - 1], arm[i], 0.021);
    kit.rod('iron', IRON, [side * 0.08, 2.72, 0], [side * 0.3, 3.1, 0], 0.012);
    kit.ball('iron', IRON, [side * 0.3, 3.05, 0], [0.034, 0.034, 0.034]);
    globe(kit, [side * 0.46, 3.42, 0], 0.17);
  }
  globe(kit, [0, 3.92, 0], 0.205);
  kit.light({ colour: 0xffb870, intensity: 1, reach: 13, size: 0.5, key: true }, [0, 3.95, 0]);
}
