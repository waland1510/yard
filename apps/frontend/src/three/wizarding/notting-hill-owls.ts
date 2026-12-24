import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { flock } from '../stagecraft/camden-market-tools';
import { beforeTheBoughs } from '../stagecraft/notting-hill-boards';
import type { Point, StreetKit } from '../street-kit';
import { lit } from '../street-kit';
import type { Stage } from '../world-set';

const BARK = 0x3d3040;

/** Fast asleep, in a striped nightcap that has slipped to one side. */
function sleeper(kit: StreetKit) {
  const [brown, pale, dark] = [0x8d6a48, 0xe9d8b6, 0x4a3426];
  kit.ball('solid', brown, [0, 0.26, 0], [0.2, 0.27, 0.18]);
  kit.ball('solid', pale, [0, 0.23, 0.05], [0.15, 0.21, 0.155]);
  for (let row = 0; row < 3; row++)
    for (let i = -1; i <= 1; i++)
      kit.ball(
        'solid',
        0xb48e62,
        [i * 0.07 + (row % 2) * 0.03, 0.14 + row * 0.08, 0.198 - Math.abs(i) * 0.02],
        [0.024, 0.017, 0.01]
      );
  for (const side of [-1, 1]) {
    kit.shape(WING, 'solid', dark, [side * 0.18, 0.27, -0.01], [0.07, 0.22, 0.15], [0.12, 0, side * 0.12]);
    kit.ball('solid', pale, [side * 0.08, 0.53, 0.135], [0.088, 0.092, 0.05]);
    for (let i = -2; i <= 2; i++)
      kit.slab(
        'solid',
        0x20161a,
        [side * 0.08 + i * 0.021, 0.519 + i * i * 0.0052, 0.186 - Math.abs(i) * 0.004],
        [0.024, 0.011, 0.01],
        [0, 0, i * 0.24]
      );
    kit.shape(CONE, 'solid', dark, [side * 0.13, 0.6, 0.02], [0.05, 0.15, 0.04], [0, 0, -side * 0.42]);
    for (const toe of [-0.03, 0.03])
      kit.ball('solid', 0xe0a040, [side * 0.08 + toe, 0.005, 0.09], [0.022, 0.025, 0.05]);
  }
  kit.ball('solid', brown, [0, 0.52, 0], [0.18, 0.165, 0.16]);
  kit.shape(CONE, 'solid', 0xe8a83a, [0, 0.5, 0.18], [0.028, 0.07, 0.03], [2.7, 0, 0]);
  const cap: Point[] = [
    [0, 0.62, -0.01],
    [0.035, 0.74, -0.02],
    [0.12, 0.81, -0.02],
    [0.21, 0.78, 0],
    [0.255, 0.68, 0.02],
  ];
  const wide = [0.155, 0.11, 0.07, 0.042];
  for (let i = 0; i < 4; i++)
    kit.ball(
      'solid',
      i % 2 ? 0xf3ead8 : 0x3f5fa8,
      [(cap[i][0] + cap[i + 1][0]) / 2, (cap[i][1] + cap[i + 1][1]) / 2, cap[i][2]],
      [wide[i], wide[i] * 0.72, wide[i]]
    );
  kit.ball('solid', 0xf3ead8, [0, 0.635, 0], [0.165, 0.035, 0.15]);
  kit.ball('solid', 0xf3ead8, cap[4], [0.045, 0.045, 0.045]);
}

const WING = new THREE.SphereGeometry(1, 9, 7);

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
    for (let i = 0; i < 5; i++) kit.rod('solid', BARK, on(i / 5), on((i + 1) / 5), 0.085 - i * 0.013);
    for (const t of owls) {
      const [x, y, z] = on(t);
      perches.push({ at: [x, y + 0.045, z], yaw: Math.atan2(-x, -z) });
    }
  }
  const { y, z, wide, high } = nameBoardPlace();
  for (const x of [-0.39, 0.31]) perches.push({ at: [x * wide, y + high + 0.04, z], yaw: -x * 0.4, size: wide / 5.6 });

  const owls = flock(group, 'sleeping-owls', perches.length, sleeper);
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
