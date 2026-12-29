import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { limb } from '../stagecraft/bank-limb';
import { flock } from '../stagecraft/camden-market-tools';
import { beforeTheBoughs } from '../stagecraft/notting-hill-boards';
import type { Point, StreetKit } from '../street-kit';
import { lit } from '../street-kit';
import { blade } from '../wizard-blooms';
import { ringed } from '../wizard-lathe';
import { perchedOwl } from '../wizard-owls';
import type { Stage } from '../world-set';

const BARK = 0x3d3040;
const [WOOL, NAVY] = [0xf3ead8, 0x3f5fa8];

/** Fast asleep, in a striped nightcap that has slipped to one side. */
const sleeper = (fine: boolean) => (kit: StreetKit) => {
  perchedOwl(kit, [0, 0, 0], 0, { feathers: 0x9a7650, tufts: false, asleep: true, look: 0.1, tall: 0.68 }, fine);
  const cap = ringed(
    [
      [0, 0.6, -0.005, 0.146],
      [0.012, 0.665, -0.01, 0.132],
      [0.045, 0.74, -0.012, 0.1],
      [0.115, 0.79, -0.004, 0.066],
      [0.2, 0.77, 0.012, 0.042],
      [0.25, 0.68, 0.025, 0.02],
    ],
    [NAVY, WOOL],
    fine ? { rings: 11, sides: 14, flat: 0.92 } : { rings: 6, sides: 7 }
  );
  kit.shape(cap, 'solid', 0xffffff, [0, 0, 0], WHOLE);
  cap.dispose();
  const cuff = new THREE.TorusGeometry(0.146, 0.021, fine ? 7 : 4, fine ? 18 : 9);
  kit.shape(cuff, 'solid', WOOL, [0, 0.605, -0.005], [1, 0.92, 1], [Math.PI / 2 - 0.05, 0.1, 0]);
  cuff.dispose();
  kit.ball('solid', WOOL, [0.255, 0.655, 0.027], [0.042, 0.042, 0.042]);
};

interface Bough {
  from: Point;
  to: Point;
  owls: readonly number[];
}

const BOUGHS: readonly Bough[] = [
  { from: [-6.9, 3.1, -9.4], to: [-4.0, 3.62, -8.35], owls: [0.42, 0.62, 0.86] },
  { from: [6.9, 3.2, -9.4], to: [4.1, 3.75, -8.3], owls: [0.5, 0.78] },
  { from: [-7.6, 4.9, -9.0], to: [-6.7, 5.55, -6.5], owls: [0.86] },
  { from: [7.4, 4.8, -9.0], to: [6.3, 5.6, -6.4], owls: [0.95] },
];

export const nameBoardPlace = () => beforeTheBoughs({ y: 4.75, z: -8.9, wide: 5.6, high: 0.8 });

export function sleepingOwls({ kit, group, fine, onTick }: Stage) {
  const perches: { at: Point; yaw: number; size?: number }[] = [];
  for (const { from, to, owls } of BOUGHS) {
    const on = (t: number): Point => [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t + 0.12 * Math.sin(t * Math.PI),
      from[2] + (to[2] - from[2]) * t,
    ];
    const bough = limb(
      [0, 0.25, 0.5, 0.75, 1].map((t) => [...on(t), 0.09 - t * 0.062] as const),
      fine ? { sides: 8, steps: 12 } : { sides: 5, steps: 5 }
    );
    kit.shape(bough, 'solid', BARK, [0, 0, 0], WHOLE);
    bough.dispose();
    if (fine)
      for (const [t, way] of [
        [0.3, 1],
        [0.72, -1],
      ]) {
        const [x, y, z] = on(t);
        kit.rod('solid', BARK, [x, y, z], [x + way * 0.18, y + 0.3, z - 0.1], 0.017);
        blade(kit, [x + way * 0.18, y + 0.3, z - 0.1], way, [0.16, 0.09], 0.4, 0x6a7a5c);
      }
    for (const t of owls) {
      const [x, y, z] = on(t);
      perches.push({ at: [x, y + 0.045, z], yaw: Math.atan2(-x, -z) });
    }
  }
  const { y, z, wide, high } = nameBoardPlace();
  for (const x of [-0.39, 0.31]) perches.push({ at: [x * wide, y + high + 0.04, z], yaw: -x * 0.4, size: wide / 5.6 });

  const owls = flock(group, 'sleeping-owls', perches.length, sleeper(fine));
  perches.forEach((_, i) => {
    owls.mesh.setColorAt(i, new THREE.Color(...TINTS[i % TINTS.length]));
  });
  const snores = flock(group, 'owl-snores', fine ? perches.length * 2 : perches.length, letterZ, 'glow');
  onTick((t) => {
    owls.pose((each, i) => {
      const { at, yaw, size = 1 } = perches[i];
      const breath = Math.sin(t * 1.25 + i * 1.7);
      const nod = Math.max(0, Math.sin(t * 0.31 + i * 2.3)) ** 6;
      each.position.set(...at);
      each.rotation.set(0.05 + 0.2 * nod, yaw, 0.07 * Math.sin(i * 5) + 0.02 * breath);
      each.scale.set(1.22 + 0.025 * breath, 1.22 + 0.012 * breath, 1.22 + 0.035 * breath).multiplyScalar(size);
    });
    snores.pose((each, i) => {
      const { at } = perches[i % perches.length];
      const life = (t * 0.2 + i * 0.37 + (i >= perches.length ? 0.5 : 0)) % 1;
      each.position.set(at[0] + 0.3 + life * 0.34 + 0.05 * Math.sin(life * 9), at[1] + 0.95 + life * 0.75, at[2] + 0.1);
      each.rotation.set(0, 0, -0.2 + 0.25 * Math.sin(life * 6 + i));
      each.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * life) * (0.6 + life * 0.7)));
    });
  });
}

const TINTS = [
  [1, 1, 1],
  [1.25, 1.2, 1.15],
  [0.86, 0.8, 0.82],
  [1.1, 0.95, 0.8],
] as const;

function letterZ(kit: StreetKit) {
  const ink = lit(0xcfe0ff, 0.9);
  for (const y of [-0.08, 0.08]) kit.slab('solid', ink, [0, y, 0], [0.17, 0.034, 0.014]);
  kit.slab('solid', ink, [0, 0, 0], [0.205, 0.034, 0.014], [0, 0, 0.8]);
}
