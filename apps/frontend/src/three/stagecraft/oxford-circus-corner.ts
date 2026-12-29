import * as THREE from 'three';
import { darker } from '../court-kit';
import type { UvRect } from '../mesh-batch';
import { CENTRE, RADIUS } from '../oxford-lights';
import type { StreetKit } from '../street-kit';

/** Stands on the round front, `out` metres before the wall, and faces the street. */
export function around(kit: StreetKit, angle: number, out: number, draw: () => void) {
  const r = RADIUS + out;
  kit.at(Math.sin(angle) * r, 0, Math.cos(angle) * r - CENTRE, angle, draw);
}

interface Curve {
  /** Before the wall, in metres. */
  out: number;
  /** Radians along the front, and where the middle is. */
  span: number;
  at?: number;
  y: number;
  height: number;
}

export function curvedSign(kit: StreetKit, sign: UvRect, { out, span, at = 0, y, height }: Curve) {
  const r = RADIUS + out;
  const sheet = new THREE.CylinderGeometry(
    r,
    r,
    height,
    Math.max(6, Math.round(span * 28)),
    1,
    true,
    at - span / 2,
    span
  );
  kit.shape(sheet, 'pane', 0xffffff, [0, y + height / 2, -CENTRE], [1, 1, 1], [0, 0, 0], sign);
  sheet.dispose();
}

interface Awning {
  from: number;
  to: number;
  y: number;
  drop: number;
  out: number;
  stripes: number;
  colours: readonly [number, number];
}

export function awning(kit: StreetKit, { from, to, y, drop, out, stripes, colours }: Awning) {
  const spot = (angle: number, reach: number, up: number) =>
    [Math.sin(angle) * (RADIUS + reach), up, Math.cos(angle) * (RADIUS + reach) - CENTRE] as const;
  for (let i = 0; i < stripes; i++) {
    const [a, b] = [from + ((to - from) * i) / stripes, from + ((to - from) * (i + 1)) / stripes];
    const colour = colours[i % 2];
    const [left, right] = [spot(a, out, y - drop), spot(b, out, y - drop)];
    const wall = spot(a, 0.3, y);
    const across = [right[0] - left[0], 0, right[2] - left[2]] as const;
    kit.sheet('trim', colour, left, across, [wall[0] - left[0], drop, wall[2] - left[2]]);
    const [near, far] = [spot(b, out - 0.01, y - drop), spot(b, 0.3, y - 0.01)];
    const back = [-across[0], 0, -across[2]] as const;
    const shaded = darker(colour, 0.72);
    kit.sheet('trim', shaded, near, back, [far[0] - near[0], drop - 0.01, far[2] - near[2]]);
    kit.sheet('trim', shaded, [near[0], near[1] - 0.2, near[2]], back, [0, 0.2, 0]);
    around(kit, (a + b) / 2, out, () => {
      const wide = Math.hypot(across[0], across[2]);
      kit.box('trim', colour, [0, y - drop - 0.2, 0], [wide, 0.2, 0.03]);
      if (kit.fine) kit.ball('trim', colour, [0, y - drop - 0.2, 0], [wide / 2, 0.13, 0.016]);
    });
  }
}
