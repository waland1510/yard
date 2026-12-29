import * as THREE from 'three';
import { darker, WHOLE } from '../court-kit';
import { smooth } from '../figure-sculpt';
import { DISC } from '../front-shapes';
import { flock } from '../stagecraft/camden-market-tools';
import type { StreetKit } from '../street-kit';
import { gather, Throng } from '../throng';
import { blade, iris, peony, stalk } from '../wizard-blooms';
import { glazed } from '../wizard-lathe';
import type { Stage } from '../world-set';

const GROUND = 0.066;
const HOP = 0.62;
const [CLAY, ROOT, SOIL, GREEN] = [0xb8683c, 0x8a6238, 0x2a1b12, 0x4f8a3c];

const potOf = (sides: number) =>
  glazed(
    [
      [0, 0.004],
      [0.14, 0],
      [0.152, 0.02],
      [0.182, 0.12],
      [0.216, 0.225],
      [0.23, 0.29],
      [0.262, 0.297],
      [0.274, 0.33],
      [0.27, 0.378],
      [0.252, 0.386],
      [0.228, 0.36],
      [0.222, 0.32],
    ],
    sides,
    (up, turn) =>
      new THREE.Color().setScalar((up > 0.7 && up < 0.8 ? 0.72 : 0.92 + 0.14 * up) * (0.97 + 0.05 * Math.sin(turn * 3)))
  );

function pottedOne(kit: StreetKit, kind: 'peony' | 'iris', colours: readonly number[], fine: boolean) {
  const clay = potOf(fine ? 22 : 10);
  kit.shape(clay, 'solid', CLAY, [0, 0.07, 0], WHOLE);
  clay.dispose();
  kit.shape(DISC, 'solid', SOIL, [0, 0.41, 0], [0.225, 0.225, 1], [-Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    for (const toe of fine ? [-0.5, 0, 0.5] : [0])
      stalk(
        kit,
        [
          [side * 0.07, 0.1, 0, 0.034],
          [side * 0.1, 0.055, 0.07, 0.032],
          [side * 0.1 + toe * 0.07, 0.028, 0.15, 0.024],
          [side * 0.1 + toe * 0.12, 0.012, 0.215 - Math.abs(toe) * 0.05, 0.009],
        ],
        darker(ROOT, 0.92 + toe * 0.12),
        fine ? 6 : 5
      );
    const [x, y, z] = [side * 0.074, 0.262, 0.198];
    kit.ball('solid', 0xfff6e2, [x, y, z], [0.05, 0.055, 0.032]);
    kit.ball('solid', 0x5a3416, [x * 0.96, y - 0.004, z + 0.018], [0.029, 0.032, 0.016]);
    kit.ball('solid', 0x120c08, [x * 0.95, y - 0.004, z + 0.028], [0.015, 0.018, 0.009]);
    kit.shape(DISC, 'solid', 0xffffff, [x * 0.95 + 0.007, y + 0.008, z + 0.0385], [0.006, 0.006, 1]);
    const lid = new THREE.SphereGeometry(1, fine ? 12 : 6, fine ? 5 : 3, 0, Math.PI * 2, 0, 1.12);
    kit.shape(lid, 'solid', darker(CLAY, 0.86), [x, y + 0.001, z], [0.055, 0.059, 0.04], [0.32, 0, -side * 0.16]);
  }
  const smile = new THREE.TorusGeometry(0.042, 0.0065, 4, 8, 1.9);
  kit.shape(smile, 'solid', 0x3a1c10, [0, 0.205, 0.194], WHOLE, [0.26, 0, -Math.PI / 2 - 0.95]);
  smile.dispose();
  const tall = kind === 'iris' ? 0.8 : 0.76;
  stalk(
    kit,
    [
      [0, 0.4, 0, 0.026],
      [0.025, 0.54, -0.02, 0.021],
      [0.035, 0.67, 0, 0.018],
      [0.03, tall, 0.045, 0.024],
    ],
    GREEN
  );
  const leaves = fine ? 7 : 4;
  for (let i = 0; i < leaves; i++)
    blade(
      kit,
      [0, 0.41 + (i % 3) * 0.045, 0],
      i * 2.4 + 0.6,
      kind === 'iris' ? [0.38, 0.06] : [0.27, 0.13],
      kind === 'iris' ? 0.32 : 0.78 + (i % 2) * 0.24,
      i % 2 ? 0x3f7a38 : 0x5f9e48
    );
  if (kind === 'iris') iris(kit, [0.03, tall, 0.05], 0.2, colours);
  else
    kit.within(new THREE.Matrix4().makeRotationX(-0.42).setPosition(0.03, tall + 0.05, 0.06), () =>
      peony(kit, [0, 0, 0], 0.2, colours, fine)
    );
}

/** They cross the square one behind another, stop when somebody looks, and carry on. */
export function restlessPots({ group, fine, onTick }: Stage) {
  const kinds = fine
    ? [
        { name: 'restless-peonies', kind: 'peony', petals: [0xff8aa8, 0xe04a74], count: 3 } as const,
        { name: 'restless-irises', kind: 'iris', petals: [0x7a58e8, 0xc8b4ff], count: 3 } as const,
      ]
    : [{ name: 'restless-peonies', kind: 'peony', petals: [0xff8aa8, 0xe04a74], count: 5 } as const];
  const flocks = kinds.map(({ name, kind, petals, count }) =>
    flock(group, name, count, (kit) => pottedOne(kit, kind, petals, fine))
  );
  const walkers = new Throng();
  gather(group, walkers);
  const step = (each: THREE.Object3D, i: number, t: number) => {
    const time = t / HOP;
    const beat = Math.floor(time) + smooth(0.25, 0.9, time % 1);
    const walked = Math.floor(beat / 8) * 5 + Math.min(5, beat % 8);
    const walking = Math.floor(time) % 8 < 5;
    const a = (walked * 0.36 - i * 0.98) / 2.05;
    const lift = walking ? Math.sin(Math.PI * smooth(0.25, 0.9, time % 1)) : 0;
    each.position.set(6.35 + Math.cos(a) * 2.2, GROUND + 0.1 * lift, -9.05 + Math.sin(a) * 0.5);
    const along = Math.atan2(-Math.sin(a) * 2.25, Math.cos(a) * 0.5);
    const look = walking ? 0 : 1;
    each.rotation.set(
      0.12 * lift,
      along * (1 - look * 0.75),
      (Math.floor(time) % 2 ? 0.14 : -0.14) * (walking ? lift : 0)
    );
    each.scale.set(1, 1 - 0.1 * (walking ? 1 - lift : 0), 1);
    each.scale.multiplyScalar(0.9 + ((i * 7) % 5) * 0.06);
    walkers.stands(each.position.x, GROUND, each.position.z, 0.22, 0.9);
  };
  onTick((t) => {
    let first = 0;
    kinds.forEach(({ count }, k) => {
      const from = first;
      flocks[k].pose((each, i) => step(each, fine ? i * kinds.length + k : from + i, t));
      first += count;
    });
    walkers.settle();
  });
}
