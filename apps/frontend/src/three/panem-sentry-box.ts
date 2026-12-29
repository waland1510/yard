import { TRIANGLE } from './front-shapes';
import { GOLD } from './panem-fire';
import { BULB, type Layer, type Point, type StreetKit, tinted } from './street-kit';

const [CREAM, GRANITE, SCARLET] = [0xf1ebdf, 0x25262b, 0xb3261f];
export const SENTRY_BOX = { wide: 1.15, deep: 0.95, high: 2.35, floor: 0.12 } as const;

export function sentryHouse(kit: StreetKit, stone: Layer, metal: Layer) {
  const { wide: w, deep: d, high: h, floor } = SENTRY_BOX;
  kit.slab(stone, GRANITE, [0, floor / 2, 0], [w + 0.2, floor, d + 0.2]);
  const stripes = 6;
  const each = (h - floor) / stripes;
  for (const [yaw, wide, out] of [
    [Math.PI / 2, d, w / 2],
    [-Math.PI / 2, d, w / 2],
    [Math.PI, w, d / 2],
  ])
    kit.at(0, 0, 0, yaw, () => {
      for (let i = 0; i < stripes; i++)
        kit.sheet(stone, i % 2 ? CREAM : SCARLET, [-wide / 2, floor + i * each, out], [wide, 0, 0], [0, each, 0]);
    });
  for (const side of [-1, 1]) {
    kit.box(metal, GOLD, [side * (w / 2 - 0.04), floor, d / 2], [0.1, h - floor, 0.06]);
    kit.sheet(
      stone,
      tinted(CREAM, 0.42),
      side < 0 ? [-w / 2 + 0.05, floor, d / 2] : [w / 2 - 0.05, floor, -d / 2],
      [0, 0, side < 0 ? -d : d],
      [0, h - floor, 0],
      tinted(CREAM, 0.26)
    );
  }
  kit.sheet(
    stone,
    tinted(CREAM, 0.36),
    [-w / 2, floor, 0.04 - d / 2],
    [w, 0, 0],
    [0, h - floor, 0],
    tinted(CREAM, 0.22)
  );
  kit.slab(stone, GRANITE, [0, h + 0.07, 0], [w + 0.24, 0.14, d + 0.24]);
  if (kit.fine) kit.box(metal, GOLD, [0, h - 0.17, d / 2 + 0.012], [w - 0.14, 0.15, 0.05]);
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
    kit.at(0, 0, 0, yaw, () => {
      const [half, reach] = yaw % Math.PI === 0 ? [w / 2 + 0.1, d / 2 + 0.1] : [d / 2 + 0.1, w / 2 + 0.1];
      const slope: Point = [-Math.atan2(reach, 0.6), 0, 0];
      kit.shape(TRIANGLE, metal, GOLD, [0, h + 0.14, reach], [half * 2, Math.hypot(0.6, reach), 1], slope);
    });
  kit.box(metal, GOLD, [0, h + 0.64, 0], [0.2, 0.08, 0.2]);
  kit.shape(BULB, metal, GOLD, [0, h + 0.82, 0], [0.11, 0.13, 0.11]);
  kit.rod(metal, GOLD, [0, h + 0.9, 0], [0, h + 1.3, 0], 0.02);
}
