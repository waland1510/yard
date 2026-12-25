import { CONE, DISC, DRUM } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { BRONZE, CREAM, GOLD, GRANITE, METAL, type PanemArt } from './panem-houses-parts';
import { domeFor, flameFor } from './panem-houses-shapes';
import { DOME, lit, type Point, type Shade, type StreetKit } from './street-kit';

const HEAT = lit(0xffffff, 1.9);
const SILK_FIRE = lit(0xffffff, 2.6);

const upsideDown = ([u0, v0, u1, v1]: UvRect): UvRect => [u0, v1, u1, v0];

/** Fire with its foot at the given point. The tips blow about, because `cloth` lets go of a sheet's first two corners. */
export function blaze(kit: StreetKit, fire: UvRect, [x, y, z]: Point, size: number, near = true) {
  kit.shape(flameFor(kit), 'glow', HEAT, [x, y, z], [size * 0.7, size * (near ? 0.72 : 1), size * 0.7]);
  if (!near) return;
  const [wide, tall] = [size * 0.86, size * 1.25];
  for (const turn of kit.fine ? [0.5, 0.5 + Math.PI / 2] : [0.5])
    kit.at(x, y, z, turn + x, () =>
      kit.sheet(
        'cloth',
        SILK_FIRE,
        [-wide / 2, tall - 0.04, 0],
        [wide, 0, 0],
        [0, -tall, 0],
        SILK_FIRE,
        upsideDown(fire)
      )
    );
}

/** A dish of fire on whatever stands below `at`. */
export function fireBowl(kit: StreetKit, art: Pick<PanemArt, 'fire'>, [x, y, z]: Point, r: number, near = true) {
  kit.shape(kit.fine ? DOME : domeFor(kit), METAL, GOLD, [x, y + r * 0.72, z], [r, r * 0.72, r], [Math.PI, 0, 0]);
  kit.shape(DRUM, METAL, GOLD, [x, y + r * 0.68, z], [r * 1.08, r * 0.12, r * 1.08]);
  kit.shape(DISC, 'glow', lit(0xff8a2a, 1.4), [x, y + r * 0.76, z], [r * 0.94, r * 0.94, 1], [-Math.PI / 2, 0, 0]);
  blaze(kit, art.fire, [x, y + r * 0.7, z], r * 2, near);
}

/** A torch on a wall. */
export function sconce(
  { kit, art, near }: { kit: StreetKit; art: PanemArt; near: boolean },
  x: number,
  y: number,
  size = 1
) {
  if (!near) return;
  const out = 0.3 * size;
  kit.box(METAL, BRONZE, [x, y - 0.16 * size, 0.03], [0.16 * size, 0.46 * size, 0.06]);
  kit.rod(METAL, GOLD, [x, y - 0.06 * size, 0.02], [x, y - 0.02 * size, out], 0.025 * size);
  kit.shape(CONE, METAL, GOLD, [x, y + 0.16 * size, out], [0.13 * size, -0.42 * size, 0.13 * size]);
  kit.shape(DRUM, METAL, GOLD, [x, y + 0.13 * size, out], [0.15 * size, 0.05 * size, 0.15 * size]);
  blaze(kit, art.fire, [x, y + 0.13 * size, out], 0.34 * size, kit.fine);
}

export function bistroSet(kit: StreetKit, x: number, z: number, cloth: Shade) {
  kit.shape(DRUM, 'trim', cloth, [x, 0.32, z], [0.37, 0.44, 0.37]);
  kit.shape(DISC, 'trim', CREAM, [x, 0.765, z], [0.38, 0.38, 1], [-Math.PI / 2, 0, 0]);
  kit.shape(DRUM, METAL, GOLD, [x, 0.05, z], [0.22, 0.04, 0.22]);
  kit.rod(METAL, GOLD, [x, 0.05, z], [x, 0.4, z], 0.04);
  if (kit.fine) {
    kit.shape(DOME, 'trim', 0x3a3436, [x + 0.1, 0.85, z + 0.08], [0.1, 0.08, 0.1], [Math.PI, 0, 0]);
    kit.shape(DISC, 'trim', 0xc06a2c, [x + 0.1, 0.845, z + 0.08], [0.09, 0.09, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(CONE, METAL, 0xe9edef, [x - 0.12, 0.96, z - 0.05], [0.045, -0.12, 0.045]);
    kit.rod(METAL, 0xe9edef, [x - 0.12, 0.77, z - 0.05], [x - 0.12, 0.86, z - 0.05], 0.008);
  }
  for (const side of [-1, 1]) {
    const cx = x + side * 0.66;
    kit.box('trim', GRANITE, [cx, 0.42, z], [0.4, 0.07, 0.4]);
    kit.box(METAL, GOLD, [cx + side * 0.19, 0.42, z], [0.04, 0.62, 0.4]);
    if (!kit.fine) {
      kit.rod(METAL, GOLD, [cx, 0.05, z], [cx, 0.42, z], 0.05);
      continue;
    }
    for (const dx of [-0.16, 0.16])
      for (const dz of [-0.16, 0.16]) kit.rod(METAL, GOLD, [cx + dx, 0.05, z + dz], [cx + dx, 0.42, z + dz], 0.015);
  }
}
