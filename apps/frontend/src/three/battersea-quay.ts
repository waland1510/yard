import * as THREE from 'three';
import { FRONT } from './battersea-lights';
import { dockCrane } from './dock-crane';
import { quayRailing } from './embankment';
import { type FarTower, farRow, farTower } from './far-roofs';
import type { GlowingLamp } from './lamp-auras';
import { block, course } from './masonry';
import { markRestless } from './mesh-flags';
import { type MonumentLook, raiseMonument } from './monument';
import { makeRng } from './rng';
import { castLantern } from './street-furniture';
import { lit, StreetKit } from './street-kit';
import { catamaran } from './thames-boats';

const GRANITE = 0x7a756e;
const IRON = 0x20262a;
const LAMP = lit(0xffc27e, 2);
const WALLS = [0x8c7a6b, 0x9a8f82, 0x7a6459, 0xa89a86, 0x6e5f58];

export const QUAY_GLOWS: readonly GlowingLamp[] = [
  ...Array.from({ length: 41 }, (_, i): GlowingLamp => [(i - 20) * 4, 3.22, -40.8]),
  [-7.256, 5, -6.94, 1.8],
  [7.256, 5, -6.94, 1.8],
];

function farShore(kit: StreetKit) {
  const rng = makeRng(1192);
  for (const side of [-1, 1]) {
    const [from, to] = side < 0 ? [-100, -24] : [24, 100];
    farRow(kit, { from, to, z: -55, low: 5, high: 10, walls: WALLS, home: 0.34, foot: 1.1 }, rng);
    for (let x = 29; x < 92; x += 8 + rng() * 6) {
      const tower: FarTower = { x: side * x, z: -68 - rng() * 12, size: [5 + rng() * 3, 11 + rng() * 14] };
      farTower(kit, tower, rng);
    }
  }
}

export function embankment(kit: StreetKit): void {
  farShore(kit);
  block(kit, 'trim', GRANITE, [0, -0.4, -FRONT - 1], [200, 1.5, 6]);
  course(kit, 0x9a948a, [-100, 100], 1, 0.24, 0.2, -FRONT + 2);
  if (kit.fine) course(kit, 0x5f5b55, [-100, 100], 0.36, 0.12, 0.1, -FRONT + 2);
  for (let i = -20; i <= 20; i++) {
    const x = i * 4;
    if (kit.fine) {
      kit.box('trim', 0x4d443c, [x + 2, -0.3, -FRONT + 2.1], [0.26, 1.3, 0.22]);
      for (const y of [1.5, 1.9]) kit.box('iron', IRON, [x, y, -40.95], [4, 0.04, 0.04]);
      for (let k = 0; k < 4; k++) kit.box('iron', IRON, [x - 1.5 + k, 1.2, -40.95], [0.045, 0.74, 0.045]);
    }
    kit.rod('iron', IRON, [x, 1.2, -41.1], [x, 3.1, -41.1], 0.045);
    kit.bud('glow', LAMP, [x, 3.22, -41.1], 0.16, 0);
  }
  for (const side of [-1, 1] as const) kit.at(side * 25.81, 0, -36.71, 0, () => dockCrane(kit, side));

  kit.box('trim', 0x6f6b66, [0, -0.02, -6.293], [160, 0.236, 1.626]);
  quayRailing(kit, [-72, 72], -7, 0.2);
  for (const side of [-1, 1]) {
    kit.at(side * 7.256, 0.2, -7.24, 0, () => {
      castLantern(kit, IRON, LAMP, 4.55);
      kit.light({ colour: 0xffc27e, intensity: 1.1, reach: 12, hooded: true }, [0, 4.8, 0]);
    });
  }
}

export function riverBus(look: MonumentLook): THREE.Group {
  const boat = new THREE.Group();
  boat.name = 'battersea-river-bus';
  const kit = new StreetKit(look.quality === 'high', makeRng(1999));
  kit.at(0, 0, 0, Math.PI / 2, () => catamaran(kit));
  raiseMonument(kit, boat, look);
  markRestless(boat);
  return boat;
}
