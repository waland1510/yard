import * as THREE from 'three';
import { type Point, type StreetKit, shade } from './street-kit';
import { ROAD_HALF } from './street-plan';

type Plan = readonly [number, number];

const WHITE = 0xf1ede2;
const BOX_YELLOW = 0xc9a42f;
const SCRUBBED = new THREE.Color(0x4a4433);
const CROSSING = { from: ROAD_HALF + 0.35, to: ROAD_HALF + 2 };

function wornLine(kit: StreetKit, [x0, z0]: Plan, [x1, z1]: Plan, [wx, wz]: Plan) {
  const [dx, dz] = [x1 - x0, z1 - z0];
  const pieces = kit.fine ? Math.max(1, Math.round(Math.hypot(dx, dz) / 0.7)) : 1;
  const wear = () =>
    shade(BOX_YELLOW)
      .clone()
      .lerp(SCRUBBED, kit.fine ? 0.1 + 0.75 * kit.extra() ** 2.6 : 0);
  let before = wear();
  for (let i = 0; i < pieces; i++) {
    const after = wear();
    const at: Point = [x0 + (dx * i) / pieces - wx / 2, 0, z0 + (dz * i) / pieces - wz / 2];
    kit.sheet('trim', before, at, [wx, 0, wz], [dx / pieces, 0, dz / pieces], after);
    before = after;
  }
}

export function boxJunction(kit: StreetKit) {
  const half = ROAD_HALF - 0.35;
  kit.at(0, 0.017, 0, 0, () => {
    for (let c = -half * 2 + 1.55; c < half * 2; c += 1.55) {
      const [a, b] = [Math.max(-half, c - half), Math.min(half, c + half)];
      for (const turn of [1, -1]) wornLine(kit, [a * turn, c - a], [b * turn, c - b], [0.14, 0]);
    }
    if (!kit.fine) return;
    for (const side of [-1, 1]) {
      wornLine(kit, [-half, side * half], [half, side * half], [0, 0.16]);
      wornLine(kit, [side * half, -half], [side * half, half], [-0.16, 0]);
    }
  });
}

export function zebra(kit: StreetKit) {
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 1.09;
    kit.floor('trim', WHITE, x - 0.29, CROSSING.from, x + 0.29, CROSSING.to, 0.02);
  }
  const half = ROAD_HALF - 0.4;
  for (const z of [CROSSING.from - 0.23, CROSSING.to + 0.35]) {
    for (let x = -half; x < half; x += 0.9) kit.floor('trim', WHITE, x, z - 0.06, x + 0.45, z + 0.06, 0.02);
  }
}
