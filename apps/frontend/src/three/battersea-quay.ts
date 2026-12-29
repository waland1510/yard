import * as THREE from 'three';
import { FRONT } from './battersea-lights';
import { dockCrane } from './dock-crane';
import { quayRailing } from './embankment';
import { type FarTower, farRow, farTower } from './far-roofs';
import { laidGround, type Patch } from './laid-ground';
import type { GlowingLamp } from './lamp-auras';
import { block, course } from './masonry';
import { markRestless } from './mesh-flags';
import { type MonumentLook, raiseMonument } from './monument';
import { makeRng } from './rng';
import { bevelled, castLantern } from './street-furniture';
import { lit, StreetKit, tinted } from './street-kit';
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

const WALK = { front: -5.48, back: -7.106, top: 0.216, kerb: 0.34, stone: 1.2, long: 160 } as const;

function raisedWalk(kit: StreetKit) {
  const { front, back, top, kerb, stone, long } = WALK;
  const bed = (edge: number, high: number) =>
    kit.box('trim', 0x6f6b66, [0, -0.02, (edge + back) / 2], [long, high + 0.02, edge - back]);
  if (!kit.fine) {
    bed(front, top);
    return;
  }
  bed(front - 0.03, top - 0.03);
  const rng = makeRng(1933);
  const block = bevelled(stone - 0.012, 0.25, kerb, 0.018);
  for (let i = 0; i < long / stone; i++) {
    const worn = tinted(0x8d8982, 0.86 + rng() * 0.24);
    kit.shape(block, 'trim', worn, [(i + 0.5) * stone - long / 2, top - 0.121, front - kerb / 2], [1, 1, 1]);
  }
}

export function walkPaving() {
  const { front, back, top, kerb, long } = WALK;
  const inner = front - kerb;
  const patch: Patch = { middle: [0, top, (inner + back) / 2], width: long, depth: inner - back };
  return laidGround('paving', 'high', [patch], 0xb4aaa4);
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

  raisedWalk(kit);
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
