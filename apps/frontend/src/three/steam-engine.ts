import { CONE, DISC, DRUM, FINE_RING } from './front-shapes';
import { lit, type Shade, type StreetKit, tinted } from './street-kit';

interface Livery {
  paint: Shade;
  trim: Shade;
  dark: Shade;
  lamp: number;
}

const LYING: readonly [number, number, number] = [Math.PI / 2, 0, 0];
const ON_ITS_SIDE: readonly [number, number, number] = [0, 0, Math.PI / 2];

/** The front half of an engine: it faces z, stands on y = 0 and runs back to z = -length. */
export function steamEngine(kit: StreetKit, { paint, trim, dark, lamp }: Livery, length = 7) {
  const [radius, axle] = [0.98, 2.35];
  const box = 1.3;
  kit.shape(DRUM, 'solid', dark, [0, axle, -box - 0.35], [radius + 0.05, box, radius + 0.05], LYING);
  kit.shape(DRUM, 'solid', paint, [0, axle, -length], [radius, length - box - 0.35, radius], LYING);
  kit.shape(DISC, 'solid', dark, [0, axle, -0.34], [radius + 0.05, radius + 0.05, 1]);
  kit.shape(FINE_RING, 'trim', trim, [0, axle, -0.34], [radius - 0.14, radius - 0.14, 0.5]);
  kit.shape(DISC, 'trim', trim, [0, axle, -0.29], [0.17, 0.17, 1]);
  for (const turn of [0.4, 2.0]) kit.slab('trim', trim, [0, axle, -0.27], [0.07, 0.95, 0.05], [0, 0, turn]);
  for (let z = -box - 0.5; z > -length; z -= 1.15) {
    kit.shape(DRUM, 'trim', trim, [0, axle, z], [radius + 0.03, 0.09, radius + 0.03], LYING);
  }

  kit.shape(DRUM, 'solid', dark, [0, axle + radius - 0.12, -1.05], [0.25, 0.8, 0.25]);
  kit.shape(CONE, 'solid', dark, [0, axle + radius + 1.1, -1.05], [0.42, -0.6, 0.42]);
  kit.shape(DRUM, 'trim', trim, [0, axle + radius + 1.02, -1.05], [0.43, 0.1, 0.43]);
  kit.ball('trim', trim, [0, axle + radius, -3.1], [0.42, 0.5, 0.42]);
  kit.ball('trim', trim, [0, axle + radius, -5], [0.3, 0.42, 0.3]);

  kit.box('solid', paint, [0, 0.95, 0], [2.5, 0.52, 0.24]);
  kit.box('solid', dark, [0, 1.2, -length / 2 - 0.1], [2.3, 0.2, length - 0.2]);
  for (const side of [-1, 1]) {
    kit.shape(DRUM, 'trim', trim, [side * 0.85, 1.21, 0.1], [0.09, 0.42, 0.09], LYING);
    kit.shape(DISC, 'trim', dark, [side * 0.85, 1.21, 0.53], [0.24, 0.24, 1]);
    kit.shape(DISC, 'glow', lit(lamp, 3), [side * 0.85, 1.68, 0.14], [0.17, 0.17, 1]);
    kit.shape(DRUM, 'trim', trim, [side * 0.85, 1.68, -0.1], [0.2, 0.23, 0.2], LYING);
    for (const [z, r] of [
      [-1, 0.42],
      [-2.1, 0.42],
      [-3.7, 0.86],
      [-5.6, 0.86],
    ]) {
      if (z - r < -length) continue;
      kit.shape(
        DISC,
        'solid',
        tinted(0xffffff, 0.5),
        [side * 1.09, r, z],
        [r * 0.86, r * 0.86, 1],
        [0, (side * Math.PI) / 2, 0]
      );
      kit.shape(DRUM, 'solid', paint, [side * 1.04 + 0.07, r, z], [r, 0.14, r], ON_ITS_SIDE);
      kit.shape(FINE_RING, 'solid', paint, [side * 1.12, r, z], [r * 0.93, r * 0.93, 0.5], [0, Math.PI / 2, 0]);
    }
    kit.rod('trim', trim, [side * 1.17, 0.86, -3.2], [side * 1.17, 0.86, -5.9], 0.06);
  }
  kit.shape(DISC, 'glow', lit(lamp, 3.4), [0, axle + radius + 0.24, -0.2], [0.2, 0.2, 1]);
  kit.shape(DRUM, 'trim', trim, [0, axle + radius + 0.24, -0.5], [0.23, 0.3, 0.23], LYING);
}
