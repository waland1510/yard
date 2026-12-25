import type * as THREE from 'three';
import { CONE } from '../front-shapes';
import { lit, type Point, type StreetKit } from '../street-kit';
import { CRIMSON, GILT, MARBLE, SOOT } from './pieces';

const TOP = 0.8;
const DEEP = 1.15;
const FRUIT = [0xd9772a, 0x8c1f2a, 0x6f8f2e, 0xe3b23c];

function candelabrum(kit: StreetKit, x: number, fires: THREE.Vector3[]) {
  kit.post('solid', GILT, [x, TOP, 0], 0.11, 0.03);
  kit.post('solid', GILT, [x, TOP, 0], 0.022, 0.5);
  kit.rod('solid', GILT, [x - 0.24, TOP + 0.4, 0], [x + 0.24, TOP + 0.4, 0], 0.016);
  for (const dx of [-0.24, 0, 0.24]) {
    const foot = TOP + (dx ? 0.4 : 0.5);
    kit.post('solid', MARBLE, [x + dx, foot, 0], 0.02, 0.2);
    fires.push(kit.world(x + dx, foot + 0.2, 0));
  }
}

function platter(kit: StreetKit, x: number, z: number, heap: (y: number) => void) {
  kit.post('solid', GILT, [x, TOP, z], 0.3, 0.025);
  heap(TOP + 0.025);
}

function fruit(kit: StreetKit, x: number, z: number, turn: number) {
  platter(kit, x, z, (y) => {
    for (let i = 0; i < 6; i++) {
      const angle = turn + i * 1.047;
      kit.ball(
        'solid',
        FRUIT[i % 4],
        [x + Math.cos(angle) * 0.16, y + 0.07, z + Math.sin(angle) * 0.16],
        [0.08, 0.08, 0.08]
      );
    }
    for (let i = 0; i < 3; i++) {
      const angle = turn + 0.5 + i * 2.094;
      kit.ball(
        'solid',
        FRUIT[(i + 1) % 4],
        [x + Math.cos(angle) * 0.08, y + 0.19, z + Math.sin(angle) * 0.08],
        [0.075, 0.075, 0.075]
      );
    }
    kit.ball('solid', FRUIT[3], [x, y + 0.3, z], [0.07, 0.07, 0.07]);
  });
}

function roast(kit: StreetKit, x: number, z: number) {
  platter(kit, x, z, (y) => {
    kit.ball('solid', 0x9a5424, [x, y + 0.11, z], [0.22, 0.13, 0.15]);
    for (const side of [-1, 1]) {
      kit.ball('solid', 0xa9622c, [x + side * 0.17, y + 0.1, z + 0.1], [0.07, 0.06, 0.09]);
      kit.ball('solid', 0x6f8f2e, [x + side * 0.2, y + 0.03, z - 0.13], [0.07, 0.04, 0.07]);
    }
  });
}

function goblet(kit: StreetKit, x: number, z: number) {
  kit.post('solid', GILT, [x, TOP, z], 0.035, 0.012);
  kit.post('solid', GILT, [x, TOP, z], 0.01, 0.09);
  kit.shape(CONE, 'solid', GILT, [x, TOP + 0.2, z], [0.042, 0.11, 0.042], [Math.PI, 0, 0]);
}

function cake(kit: StreetKit, fires: THREE.Vector3[]) {
  kit.post('solid', GILT, [0, TOP, 0], 0.44, 0.03);
  [0.36, 0.27, 0.18].forEach((radius, tier) => {
    const y = TOP + 0.03 + tier * 0.24;
    kit.post('solid', MARBLE, [0, y, 0], radius, 0.22);
    kit.post('solid', tier % 2 ? GILT : CRIMSON, [0, y + 0.07, 0], radius + 0.008, 0.045);
  });
  kit.post('solid', GILT, [0, TOP + 0.75, 0], 0.05, 0.07);
  fires.push(kit.world(0, TOP + 0.82, 0));
}

/** Read from +z. The fires it returns are for `flames`. */
export function feastTable(kit: StreetKit, [x, y, z]: Point, long: number): THREE.Vector3[] {
  const fires: THREE.Vector3[] = [];
  kit.at(x, y, z, 0, () => {
    for (const end of [-1, 0, 1])
      kit.box('solid', SOOT, [end * (long / 2 - 0.5), 0, 0], [0.12, TOP - 0.05, DEEP - 0.3]);
    kit.box('solid', MARBLE, [0, TOP - 0.05, 0], [long, 0.05, DEEP]);
    for (const face of [-1, 1]) kit.box('solid', 0xe4dfd4, [0, 0.28, face * (DEEP / 2)], [long, TOP - 0.3, 0.02]);
    for (const end of [-1, 1]) kit.box('solid', 0xe4dfd4, [end * (long / 2), 0.28, 0], [0.02, TOP - 0.3, DEEP]);
    kit.box('solid', CRIMSON, [0, TOP, 0], [long + 0.02, 0.006, 0.4]);
    for (const face of [-1, 1]) {
      kit.box('solid', CRIMSON, [0, 0.36, face * (DEEP / 2 + 0.012)], [0.4, TOP - 0.36, 0.006]);
      kit.box('glow', lit(0xffb14a, 0.9), [0, 0.28, face * (DEEP / 2 + 0.014)], [long, 0.03, 0.004]);
    }
    cake(kit, fires);
    const reach = long / 2;
    for (const side of [-1, 1]) {
      candelabrum(kit, side * reach * 0.33, fires);
      fruit(kit, side * reach * 0.56, -0.08, side);
      roast(kit, side * reach * 0.82, 0.04);
      for (const at of [0.2, 0.45, 0.69, 0.93]) goblet(kit, side * reach * at, 0.42);
    }
  });
  return fires;
}
