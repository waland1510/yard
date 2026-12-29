import { lathed, type Profile } from './lathe';
import { BULB, lit, type Point, type Shade, type StreetKit } from './street-kit';

export const DIAMOND = lit(0xe8f2ff, 3.4);

const SHOULDERS: Profile = [
  [0.225, 0],
  [0.243, 0.02],
  [0.252, 0.09],
  [0.253, 0.17],
  [0.246, 0.23],
  [0.228, 0.275],
  [0.195, 0.308],
  [0.152, 0.334],
  [0.115, 0.36],
  [0.094, 0.395],
  [0.085, 0.44],
  [0.082, 0.5],
  [0.085, 0.55],
  [0.078, 0.578],
  [0.05, 0.595],
  [0, 0.6],
];
const [DEEP, SIZE] = [0.62, 1.25];
const BUST = lathed(SHOULDERS, 18).scale(1, 1, DEEP);

function girthAt(height: number): number {
  const above = Math.max(
    1,
    SHOULDERS.findIndex(([, y]) => y >= height)
  );
  const [[r0, y0], [r1, y1]] = [SHOULDERS[above - 1], SHOULDERS[above]];
  return r0 + ((r1 - r0) * (height - y0)) / (y1 - y0);
}

function onBust([x, y, z]: Point, turn: number, height: number, clear: number): Point {
  const out = girthAt(height) + clear;
  return [x + SIZE * out * Math.sin(turn), y + SIZE * height, z + SIZE * DEEP * out * Math.cos(turn)];
}

export function necklace(goods: StreetKit, at: Point, velvet: Shade, stone: Shade) {
  goods.shape(BUST, 'solid', velvet, at, [SIZE, SIZE, SIZE]);
  for (let i = -9; i <= 9; i++) {
    const t = i / 9;
    const size = 0.012 + 0.012 * (1 - Math.abs(t));
    const spot = onBust(at, t * 1.9, 0.44 - 0.17 * (1 - t * t), size * 0.4);
    goods.shape(BULB, i % 2 ? 'glow' : 'solid', i % 2 ? DIAMOND : stone, spot, [size, size, size]);
  }
  goods.shape(BULB, 'solid', stone, onBust(at, 0, 0.235, 0.012), [0.032, 0.045, 0.024]);
}
