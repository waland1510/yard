import type { Point, Shade, StreetKit } from './street-kit';

/** Half a pixel's width on a phone held sideways, for each metre away. */
export const HALF_A_PIXEL = 0.0018;

/** The plain tier draws without smoothing: anything thinner than a pixel breaks into dashes there. */
export function cord(kit: StreetKit, colour: Shade, a: Point, b: Point, radius: number): void {
  const { x, z } = kit.world(...a);
  kit.rod('trim', colour, a, b, kit.fine ? radius : Math.max(radius, Math.hypot(x, z) * HALF_A_PIXEL));
}
