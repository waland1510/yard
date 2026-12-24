import * as THREE from 'three';
import { smooth } from '../figure-sculpt';
import { CONE } from '../front-shapes';
import { puppet } from '../stagecraft/camden-market-tools';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const HIDE = 0x84261f;
const BELLY = 0xe0a860;
const HORN = 0xf0dfba;
const PERCH: Point = [-3.55, 3.9, -9.72];

function chain(
  kit: StreetKit,
  points: readonly (readonly [x: number, y: number, z: number, r: number])[],
  colour: number
) {
  points.forEach(([x, y, z, r], i) => {
    kit.ball('solid', colour, [x, y, z], [r, r, r]);
    const next = points[i + 1];
    if (next) kit.rod('solid', colour, [x, y, z], [next[0], next[1], next[2]], (r + next[3]) / 2);
  });
}

function sleeper(kit: StreetKit) {
  kit.ball('solid', HIDE, [0, 0.3, 0], [0.62, 0.32, 0.36]);
  kit.ball('solid', BELLY, [0.05, 0.22, 0.1], [0.5, 0.24, 0.3]);
  kit.ball('solid', HIDE, [0.42, 0.24, 0.12], [0.26, 0.26, 0.3]);
  chain(
    kit,
    [
      [0.5, 0.26, 0, 0.2],
      [0.92, 0.14, 0.06, 0.15],
      [1.22, 0.06, 0.2, 0.11],
      [1.36, -0.26, 0.27, 0.08],
      [1.34, -0.62, 0.27, 0.055],
      [1.46, -0.92, 0.27, 0.03],
    ],
    HIDE
  );
  kit.shape(CONE, 'solid', HORN, [1.48, -0.94, 0.27], [0.1, -0.24, 0.05]);
  for (let i = 0; i < 6; i++)
    kit.shape(CONE, 'solid', HORN, [-0.42 + i * 0.2, 0.52 - Math.abs(i - 2) * 0.035, 0], [0.05, 0.15, 0.09]);
  for (const x of [-0.42, 0.34]) {
    kit.ball('solid', HIDE, [x, 0.08, 0.3], [0.14, 0.09, 0.2]);
    for (const dx of [-0.07, 0, 0.07])
      kit.shape(CONE, 'solid', HORN, [x + dx, 0.05, 0.47], [0.025, 0.09, 0.025], [1.9, 0, 0]);
  }
  for (const side of [-1, 1]) {
    const [root, elbow, end]: [Point, Point, Point] = [
      [-0.12, 0.5, side * 0.22],
      [0.12, 1.12, side * 0.62],
      [0.95, 0.72, side * 0.8],
    ];
    kit.rod('solid', HIDE, root, elbow, 0.045);
    kit.rod('solid', HIDE, elbow, end, 0.03);
    const skin = lit(0xa83c2e, 1);
    for (const [a, b, c] of [
      [elbow, end, [0.62, 0.5, side * 0.5]],
      [elbow, [0.62, 0.5, side * 0.5], [0.28, 0.42, side * 0.3]],
      [elbow, [0.28, 0.42, side * 0.3], root],
    ] as [Point, Point, Point][])
      kit.ground('solid', skin, [a, b, c]);
  }
}

function head(kit: StreetKit) {
  chain(
    kit,
    [
      [0.42, 0.02, 0, 0.17],
      [0.2, 0.2, 0, 0.14],
      [0.02, 0.34, 0.02, 0.13],
    ],
    HIDE
  );
  kit.ball('solid', HIDE, [-0.12, 0.38, 0.02], [0.23, 0.17, 0.17]);
  kit.ball('solid', HIDE, [-0.34, 0.33, 0.02], [0.17, 0.1, 0.12]);
  kit.ball('solid', BELLY, [-0.28, 0.27, 0.02], [0.2, 0.07, 0.11]);
  for (const side of [-1, 1]) {
    kit.ball('solid', lit(0xffd54a, 1), [-0.17, 0.46, 0.02 + side * 0.13], [0.05, 0.06, 0.04]);
    kit.ball('solid', 0x120c10, [-0.195, 0.46, 0.02 + side * 0.158], [0.018, 0.045, 0.018]);
    kit.ball('solid', 0x2a0f12, [-0.47, 0.38, 0.02 + side * 0.05], [0.022, 0.022, 0.022]);
    kit.shape(CONE, 'solid', HORN, [0.0, 0.5, 0.02 + side * 0.1], [0.045, 0.3, 0.045], [side * 0.2, 0, -0.9]);
    kit.shape(CONE, 'solid', HIDE, [0.04, 0.4, 0.02 + side * 0.16], [0.05, 0.18, 0.09], [side * 0.9, 0, -0.8]);
  }
}

/** He runs the grill from the top of its sign, and clears his throat every few seconds. */
export function grillDragon({ group, onTick }: Stage) {
  const body = puppet(group, 'grill-dragon', sleeper);
  body.position.set(...PERCH);
  const neck = puppet(group, 'grill-dragon-head', head);
  neck.position.set(PERCH[0] - 0.78, PERCH[1] + 0.26, PERCH[2] + 0.1);
  const puff = new THREE.Group();
  puff.position.set(-0.5, 0.31, 0.02);
  neck.add(puff);
  puppet(
    puff,
    'dragon-fire',
    (kit) => {
      const ahead: Point = [0, 0, Math.PI / 2];
      kit.shape(CONE, 'solid', lit(0xff6a1a, 1.9), [-1.05, 0, 0], [0.24, -1.05, 0.24], ahead);
      kit.shape(CONE, 'solid', lit(0xffc24a, 2.6), [-0.72, 0, 0.06], [0.14, -0.72, 0.2], ahead);
      kit.ball('solid', lit(0xff8a2a, 1.8), [-1.02, 0, 0], [0.2, 0.25, 0.25]);
    },
    'glow'
  );
  onTick((t) => {
    const u = (t + 1.6) % 6;
    const breath = smooth(0.9, 1.25, u) * (1 - smooth(2.1, 2.7, u));
    body.scale.set(1, 1 + 0.03 * Math.sin(t * 1.5), 1);
    neck.rotation.z = 0.12 * Math.sin(t * 0.9) + 0.26 * breath - 0.16 * smooth(0, 0.8, u) * (1 - breath);
    neck.rotation.y = 0.25 * Math.sin(t * 0.43);
    const flicker = 0.9 + 0.16 * Math.sin(t * 31) + 0.1 * Math.sin(t * 47);
    puff.scale.setScalar(Math.max(0.001, breath * flicker));
  });
}
