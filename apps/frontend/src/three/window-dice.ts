export type Dice = readonly [number, number, number, number];

/** Whole numbers only: with fractions, a graphics card and this page would not roll the same. */
export const ROOM_DICE = /* glsl */ `
  vec4 roomDice(vec2 cell) {
    uvec4 h = uint(int(cell.x)) * 0x9E3779B1u + uint(int(cell.y)) * 0x85EBCA77u + uvec4(1u, 2u, 3u, 4u) * 0xC2B2AE3Du;
    h = (h ^ (h >> 15u)) * 0x2C1B3C6Du;
    h = (h ^ (h >> 12u)) * 0x297A2D39u;
    h ^= h >> 15u;
    return vec4(h >> 8u) / 16777216.;
  }`;

export function roomDice(x: number, y: number): Dice {
  const from = Math.imul(x, 0x9e3779b1) + Math.imul(y, 0x85ebca77);
  const roll = (i: number) => {
    let h = (from + Math.imul(i, 0xc2b2ae3d)) | 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    h ^= h >>> 15;
    return (h >>> 8) / 16777216;
  };
  return [roll(1), roll(2), roll(3), roll(4)];
}
