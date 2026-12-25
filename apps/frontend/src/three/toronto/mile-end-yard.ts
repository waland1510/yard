import * as THREE from 'three';
import { CONE, DRUM, FINE_RING, RING } from '../front-shapes';
import { DOME, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { DARK } from './pieces';

const COPPER = 0xc26a34;
const OAK = 0x7d5030;
const STAVES = new THREE.LatheGeometry(
  [
    [0, 0],
    [0.76, 0],
    [0.93, 0.25],
    [1, 0.5],
    [0.93, 0.75],
    [0.76, 1],
    [0, 1],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  12
);

/** An oak barrel. Standing on y, or on its side with its lid to the front. */
export function cask(kit: StreetKit, [x, y, z]: Point, size: number, lying = false, tone = 1) {
  const [r, tall] = [0.44 * size, 1.15 * size];
  const tilt: Point = lying ? [Math.PI / 2, 0, 0] : [0, 0, 0];
  const at = (share: number): Point => (lying ? [x, y + r, z + share * tall] : [x, y + share * tall, z]);
  kit.shape(STAVES, 'solid', tinted(OAK, tone), at(0), [r, tall, r], tilt);
  for (const share of kit.fine ? [0.1, 0.32, 0.68, 0.9] : [0.2, 0.8]) {
    const wide = r * (0.79 + 0.23 * Math.sin(Math.PI * share));
    kit.shape(DRUM, 'solid', 0x35383c, at(share - 0.03), [wide, tall * 0.06, wide], tilt);
  }
  if (lying) kit.ball('solid', DARK, [x, y + r * 0.6, z + tall + 0.02], [0.05 * size, 0.05 * size, 0.04]);
}

/** Barrels in a heap, `rows` wide at the foot. Their lids look along z. */
export function caskHeap(kit: StreetKit, [x, y, z]: Point, rows: number, size: number) {
  const wide = 0.9 * size;
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < rows - row; i++)
      cask(
        kit,
        [x + (i - (rows - row - 1) / 2) * wide, y + row * wide * 0.86, z],
        size,
        true,
        0.85 + ((row * 3 + i * 2) % 4) * 0.1
      );
}

/** The copper pot, its swan's neck, and the tub where the good part comes out. */
export function still(kit: StreetKit, [x, y, z]: Point, s: number) {
  const copper = lit(COPPER, 1.1);
  const dark = tinted(COPPER, 0.6);
  kit.at(x, y, z, 0, () => {
    kit.shape(DRUM, 'wall', 0xffffff, [0, 0, 0], [1.75 * s, 0.9 * s, 1.75 * s]);
    kit.box('glow', lit(0xff8a3a, 1.5), [0, 0.2 * s, 1.68 * s], [0.8 * s, 0.5 * s, 0.2 * s]);
    kit.shape(DRUM, 'solid', copper, [0, 0.9 * s, 0], [1.6 * s, 1.1 * s, 1.6 * s]);
    kit.shape(DOME, 'solid', copper, [0, 2 * s, 0], [1.6 * s, 1.35 * s, 1.6 * s]);
    kit.shape(DRUM, 'solid', dark, [0, 1.9 * s, 0], [1.66 * s, 0.16 * s, 1.66 * s]);
    kit.shape(DRUM, 'solid', dark, [0, 0.94 * s, 0], [1.66 * s, 0.14 * s, 1.66 * s]);
    kit.shape(CONE, 'solid', copper, [0, 3 * s, 0], [0.72 * s, 3.6 * s, 0.72 * s]);
    const neck: readonly Point[] = [
      [0, 5.2 * s, 0],
      [0.12 * s, 5.75 * s, 0],
      [0.55 * s, 6.05 * s, 0],
      [1.1 * s, 5.95 * s, 0],
      [1.9 * s, 5.2 * s, 0],
      [2.75 * s, 4.1 * s, 0],
      [2.95 * s, 3.4 * s, 0],
      [2.95 * s, 2.6 * s, 0],
    ];
    for (let i = 1; i < neck.length; i++) {
      kit.rod('solid', copper, neck[i - 1], neck[i], (0.3 - i * 0.018) * s);
      kit.ball('solid', copper, neck[i], [(0.3 - i * 0.018) * s, (0.3 - i * 0.018) * s, (0.3 - i * 0.018) * s]);
    }
    kit.shape(DRUM, 'solid', OAK, [2.95 * s, 0, 0], [0.95 * s, 2.6 * s, 0.95 * s]);
    for (const at of [0.3, 1.3, 2.3])
      kit.shape(DRUM, 'solid', 0x35383c, [2.95 * s, at * s, 0], [0.98 * s, 0.1 * s, 0.98 * s]);
    kit.shape(
      kit.fine ? FINE_RING : RING,
      'solid',
      dark,
      [0, 2.45 * s, 1.38 * s],
      [0.42 * s, 0.42 * s, 0.5 * s],
      [-0.6, 0, 0]
    );
    kit.ball('solid', 0xf4ead0, [0.72 * s, 1.45 * s, 1.45 * s], [0.17 * s, 0.17 * s, 0.07 * s]);
  });
}

/** A heart of lamps for people to stand in front of. */
export function heartOfLamps(kit: StreetKit, [x, y, z]: Point, size: number) {
  const count = kit.fine ? 34 : 22;
  const spot = (i: number): Point => {
    const t = (i / count) * Math.PI * 2;
    const [dx, dy] = [
      16 * Math.sin(t) ** 3,
      13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t),
    ];
    return [x + (dx / 32) * size, y + ((dy + 17) / 32) * size, z];
  };
  for (let i = 0; i < count; i++) {
    kit.rod('solid', 0x8c1a26, spot(i), spot(i + 1), 0.1);
    const [bx, by, bz] = spot(i);
    kit.ball('glow', i % 2 ? lit(0xff4a4a, 1.7) : lit(0xffd9a0, 1.8), [bx, by, bz + 0.12], [0.11, 0.11, 0.11]);
  }
  for (const side of [-1, 1])
    kit.rod('solid', DARK, [x, y + 0.25 * size, z - 0.05], [x + side * 1.1, 0.1, z - 0.5], 0.06);
}
