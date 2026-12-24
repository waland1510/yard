import * as THREE from 'three';
import { HEART } from '../confections';
import { modelled } from '../modelled';
import { type Path, Skeleton } from '../stagecraft/natural-history-museum-bones';
import type { Point, StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import { glassesShape, headShape, jawShape } from './natural-history-museum-head';

const SUGAR = 0xfff0f4;
const BLUSH = 0xff9ccb;
const POLISH = 0xff2f8e;
const GOLD = 0xe9b85a;

const NECK: Point = [0, 8.9, 3.9];
const HIPS: Point = [0, 6.1, -1.2];
const BACK: Path = [NECK, [0, 9.1, 3.1], [0, 8.4, 2.3], [0, 7.4, 1.5], [0, 6.8, 0.2], HIPS];
const TAIL: Path = [
  [0, 0, 0],
  [0.1, -0.35, -1.6],
  [0.5, -0.4, -3.4],
  [1.5, 0.1, -5.2],
  [2.9, 1, -6.6],
  [4.1, 2.2, -7],
];
const { lerp, smoothstep } = THREE.MathUtils;

function ribCage(skeleton: Skeleton, count: number) {
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const [y, z] = [lerp(7.9, 6.35, t) - 0.1, lerp(1.9, -0.7, t)];
    const wide = 0.95 + 0.42 * Math.sin(t * Math.PI);
    const deep = 1.7 + 0.8 * Math.sin(t * Math.PI) - 0.5 * t;
    for (const side of [-1, 1])
      skeleton.curved(
        [
          [side * 0.16, y, z],
          [side * wide * 0.8, y - 0.2, z + 0.06],
          [side * wide, y - deep * 0.45, z + 0.24],
          [side * wide * 0.72, y - deep * 0.85, z + 0.5],
          [side * 0.16, y - deep, z + 0.6],
        ],
        (s) => 0.095 * (1 - s * 0.4)
      );
  }
}

function legs(skeleton: Skeleton) {
  for (const side of [-1, 1]) {
    const stride = side * 0.5;
    const [hip, knee, ankle, foot]: Point[] = [
      [side * 0.62, 5.9, -1.1],
      [side * 1.05, 4, 0.5 + stride],
      [side * 0.95, 2, -0.7 + stride],
      [side * 1, 0.62, 0.1 + stride],
    ];
    skeleton.long(hip, knee, 0.33);
    skeleton.long(knee, ankle, 0.23);
    skeleton.long(ankle, foot, 0.17);
    for (const k of [-1, 0, 1]) {
      const [x, , z] = foot;
      skeleton.digit(
        [foot, [x + k * 0.36, 0.34, z + 0.55], [x + k * 0.56, 0.2, z + 1.02], [x + k * 0.66, 0.06, z + 1.5]],
        0.13,
        POLISH
      );
    }
  }
}

function pearls(kit: StreetKit) {
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const r = 0.78 + 0.1 * Math.cos(a);
    kit.ball(
      'solid',
      0xfffaf0,
      [Math.sin(a) * r, 8.05 - Math.cos(a) * 0.62, 2.62 + Math.cos(a) * 0.62],
      [0.13, 0.13, 0.13]
    );
  }
}

function handbag(kit: StreetKit) {
  kit.at(-0.86, 4.42, 2.32, 0.5, () => {
    kit.slab('solid', POLISH, [0, 0, 0], [0.86, 0.6, 0.3]);
    kit.slab('solid', 0xff6fb2, [0, 0.12, 0.02], [0.88, 0.34, 0.3]);
    kit.shape(HEART, 'solid', GOLD, [0, -0.12, 0.2], [0.24, 0.24, 0.24]);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i, i + 1].map((n) => (n / 8) * Math.PI);
      kit.rod(
        'solid',
        GOLD,
        [Math.cos(a) * 0.3, 0.3 + Math.sin(a) * 0.62, 0],
        [Math.cos(b) * 0.3, 0.3 + Math.sin(b) * 0.62, 0],
        0.035
      );
    }
  });
}

const SHOULDER: Point = [0.92, 6.35, 1.95];

const bodyShape = (fine: boolean) =>
  modelled((kit) => {
    const skeleton = new Skeleton(kit, fine, SUGAR, BLUSH);
    skeleton.spine(
      BACK,
      fine ? 24 : 15,
      (t) => 0.24 + 0.2 * t,
      (t) => 0.45 + 0.35 * t
    );
    ribCage(skeleton, fine ? 9 : 6);
    legs(skeleton);
    kit.ball('solid', SUGAR, [0, 6, -1.2], [0.62, 0.62, 0.95]);
    skeleton.long([0, 5.8, -0.6], [0, 4.7, -0.1], 0.2, BLUSH);
    skeleton.long([-0.75, 7, 1.8], [-0.98, 6, 1.7], 0.13);
    skeleton.long([-0.98, 6, 1.7], [-0.88, 5.6, 2.25], 0.1);
    for (const k of [-1, 1]) skeleton.spike([-0.88 + k * 0.05, 5.62, 2.22], [-0.86 + k * 0.1, 5.3, 2.42], 0.07, POLISH);
    pearls(kit);
    handbag(kit);
    if (fine) return;
    const arm = armShape(false);
    kit.shape(arm, 'solid', 0xffffff, SHOULDER, [1, 1, 1]);
    arm.dispose();
  });

const armShape = (fine: boolean) =>
  modelled((kit) => {
    const skeleton = new Skeleton(kit, fine, SUGAR, BLUSH);
    skeleton.long([0, 0, 0], [0.34, 0.85, 0.22], 0.12);
    for (const k of [-1, 0, 1])
      skeleton.spike([0.34, 0.82, 0.22], [0.36 + k * 0.2, 1.3 - Math.abs(k) * 0.08, 0.34], 0.08, POLISH);
  });

const tailShape = (fine: boolean) =>
  modelled((kit) => {
    const skeleton = new Skeleton(kit, fine, SUGAR, BLUSH);
    skeleton.spine(
      TAIL,
      fine ? 34 : 20,
      (t) => 0.42 * (1 - t) + 0.05,
      (t) => 0.75 * (1 - t) + 0.1
    );
    kit.at(3.3, 1.55, -6.85, 0.4, () => {
      for (const side of [-1, 1]) {
        kit.shape(HEART, 'solid', POLISH, [side * 0.1, 0, 0.1], [0.62, 0.62, 0.8], [0, 0, side * -1.45]);
      }
      kit.ball('solid', GOLD, [0, 0, 0.16], [0.13, 0.15, 0.13]);
    });
  });

const ROUND = 17;

export function trixie({ group, fine, onTick }: Stage, [x, y, z]: Point, yaw: number) {
  const candy = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide });
  const lizard = new THREE.Group();
  lizard.name = 'trixie';
  lizard.position.set(x, y, z);
  lizard.rotation.y = yaw;
  lizard.scale.setScalar(1.16);
  group.add(lizard);
  const add = (name: string, shape: THREE.BufferGeometry, at: Point, holder: THREE.Object3D = lizard) => {
    const mesh = new THREE.Mesh(shape, candy);
    mesh.name = `trixie-${name}`;
    mesh.position.set(...at);
    mesh.castShadow = fine;
    holder.add(mesh);
    return mesh;
  };
  add('bones', bodyShape(fine), [0, 0, 0]);
  const tail = add('tail', tailShape(fine), HIPS);
  const arm = fine ? add('arm', armShape(fine), SHOULDER) : undefined;
  const head = add('skull', headShape(fine), NECK);
  head.scale.setScalar(1.55);
  const jaw = add('jaw', jawShape(fine), [0, -0.33, 0.05], head);
  const glasses = add('sunglasses', glassesShape(), [0, 0.5, 0.98], head);
  onTick((t, visit = t) => {
    const at = (visit + 1.5) % ROUND;
    const peek = smoothstep(at, 6, 7) * (1 - smoothstep(at, 10.4, 11));
    const beat = Math.sin(t * 2.4);
    tail.rotation.y = Math.sin(t * 1.2) * 0.13;
    if (arm) arm.rotation.z = -0.25 + Math.sin(t * 5.4) * 0.34 * (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.6)));
    head.rotation.set(
      0.2 + beat * 0.035 + peek * 0.2,
      lerp(Math.sin(t * 0.5) * 0.32, -yaw * 0.75, peek),
      Math.sin(t * 1.2) * 0.07,
      'YXZ'
    );
    jaw.rotation.x = 0.16 + beat * 0.04 - peek * 0.05;
    glasses.position.set(0, 0.5 - peek * 0.12, 0.98 + peek * 0.62);
    glasses.rotation.x = peek * 0.16;
  });
}
