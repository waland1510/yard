import * as THREE from 'three';
import { heart, STAR } from '../confections';
import { CONE, DISC, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import type { Point, StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const PINK = 0xff7fb8;
const HOT = 0xff3f94;
const CREAM = 0xfff3e6;
const MINT = 0x9fe6d6;
const LILAC = 0xc9b2ff;
const GOLD = 0xe9b85a;

const SHOP = { x: 5.85, z: -8, yaw: -0.62 };
const CLAM = { x: -5.8, z: -7.9, yaw: 0.62 };

function plushRex(kit: StreetKit, [x, y, z]: Point, size: number, colour: number, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    const s = size;
    kit.ball('trim', colour, [0, s * 0.42, 0], [s * 0.26, s * 0.32, s * 0.24]);
    kit.ball('trim', CREAM, [0, s * 0.4, s * 0.09], [s * 0.18, s * 0.24, s * 0.17]);
    kit.ball('trim', colour, [0, s * 0.86, s * 0.06], [s * 0.22, s * 0.2, s * 0.24]);
    kit.ball('trim', colour, [0, s * 0.8, s * 0.24], [s * 0.15, s * 0.11, s * 0.15]);
    kit.shape(CONE, 'trim', colour, [0, s * 0.26, -s * 0.12], [s * 0.16, s * 0.6, s * 0.16], [-1.9, 0, 0]);
    for (const side of [-1, 1]) {
      kit.ball('trim', colour, [side * s * 0.16, s * 0.1, s * 0.08], [s * 0.12, s * 0.1, s * 0.18]);
      kit.ball('trim', 0x3a1c30, [side * s * 0.11, s * 0.93, s * 0.24], [s * 0.035, s * 0.045, s * 0.03]);
      kit.ball('trim', colour, [side * s * 0.24, s * 0.5, s * 0.14], [s * 0.05, s * 0.05, s * 0.11]);
    }
  });
}

function giftShop({ kit, fine }: Stage, sign: UvRect) {
  kit.at(SHOP.x, 0.07, SHOP.z, SHOP.yaw, () => {
    kit.box('solid', PINK, [0, 0, 0], [2.7, 0.94, 0.9]);
    kit.box('trim', CREAM, [0, 0.94, 0.04], [2.86, 0.08, 1.04]);
    for (let i = 0; i < 5; i++) heart(kit, [-1.04 + i * 0.52, 0.26, 0.46], 0.4, i % 2 ? CREAM : HOT);
    for (const x of [-1.26, 1.26])
      for (const z of [-0.38, 0.38]) kit.rod('solid', CREAM, [x, 0.94, z], [x, 2.5, z], 0.045);
    kit.box('solid', LILAC, [0, 0.94, -0.42], [2.5, 1.5, 0.05]);
    kit.box('trim', CREAM, [0, 1.62, -0.28], [2.44, 0.06, 0.3]);
    const stripes = 10;
    for (let i = 0; i < stripes; i++) {
      const [x, wide] = [-1.5 + i * 0.3, 0.3];
      const colour = i % 2 ? CREAM : HOT;
      kit.sheet('solid', colour, [x, 2.4, 0.86], [wide, 0, 0], [0, 0.4, -0.96]);
      kit.sheet('solid', colour, [x, 2.2, 0.86], [wide, 0, 0], [0, 0.2, 0]);
      kit.shape(DISC, 'solid', colour, [x + 0.15, 2.2, 0.859], [0.15, 0.13, 1]);
    }
    kit.slab('trim', GOLD, [0, 3.1, 0.12], [2.56, 0.66, 0.08]);
    kit.pane(sign, 0, 2.81, 0.17, 2.46, 0.58);
    plushRex(kit, [-0.86, 1.02, 0.12], 0.56, MINT, 0.2);
    plushRex(kit, [-0.28, 1.02, 0.16], 0.5, PINK, -0.1);
    plushRex(kit, [0.86, 1.02, 0.12], 0.62, LILAC, -0.3);
    if (!fine) return;
    for (const [x, colour] of [
      [-0.9, PINK],
      [-0.35, GOLD],
      [0.2, MINT],
      [0.78, HOT],
    ] as const)
      plushRex(kit, [x, 1.68, -0.26], 0.4, colour, x * -0.3);
    kit.shape(RING, 'trim', GOLD, [0.32, 1.12, 0.2], [0.13, 0.13, 0.2], [0.4, 0, 0]);
    for (let i = 0; i < 3; i++) {
      kit.rod('trim', CREAM, [0.24 + i * 0.09, 1.02, 0.36], [0.24 + i * 0.09, 1.3, 0.36], 0.008);
      kit.shape(STAR, 'trim', [HOT, GOLD, MINT][i], [0.24 + i * 0.09, 1.34, 0.36], [0.13, 0.13, 0.13]);
    }
  });
}

const RIBS = 11;

/** Hinged at the origin and opening towards +z, hollow side down. */
function valve(fine: boolean) {
  const [steps, rows] = [RIBS * (fine ? 6 : 3), fine ? 12 : 6];
  const [spots, inks, index]: [number[], number[], number[]] = [[], [], []];
  const [deep, pale, tone] = [new THREE.Color(HOT), new THREE.Color(0xffc4de), new THREE.Color()];
  for (let k = 0; k <= rows; k++) {
    const v = k / rows;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const ridge = Math.abs(Math.sin(u * RIBS * Math.PI)) * v;
      const [a, r] = [(u - 0.5) * 2.7, v * (1 + 0.07 * ridge)];
      spots.push(
        Math.sin(a) * r * 1.12,
        0.42 * Math.sin(Math.min(1, v * 1.02) * Math.PI) ** 0.7 + 0.05 * ridge,
        Math.cos(a) * r
      );
      tone
        .copy(deep)
        .lerp(pale, 0.25 + 0.75 * ridge + 0.2 * Math.sin(v * 22))
        .toArray(inks, inks.length);
      if (k === rows || i === steps) continue;
      const base = k * (steps + 1) + i;
      index.push(base, base + steps + 1, base + 1, base + 1, base + steps + 1, base + steps + 2);
    }
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shell.setAttribute('color', new THREE.Float32BufferAttribute(inks, 3));
  shell.setIndex(index);
  shell.computeVertexNormals();
  return shell;
}

const pearlShape = () =>
  modelled((kit) => {
    kit.shape(new THREE.SphereGeometry(1, 20, 14), 'solid', 0xfffaf6, [0, 0, 0], [0.42, 0.42, 0.42]);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const [a, b] = [i, i + 1].map((n) => Math.PI * (1.12 + (n / 5) * 0.76));
        const at = (angle: number): Point => [
          side * 0.15 + Math.cos(angle) * 0.065,
          0.07 + Math.sin(angle) * 0.05,
          0.4,
        ];
        kit.rod('solid', 0x4a2038, at(a), at(b), 0.011);
      }
      for (const lash of [-0.6, 0, 0.6])
        kit.rod(
          'solid',
          0x4a2038,
          [side * 0.15 + lash * 0.06, 0.02, 0.41],
          [side * 0.15 + lash * 0.1, -0.03, 0.42],
          0.008
        );
      kit.shape(DISC, 'solid', 0xff9cc4, [side * 0.25, -0.05, 0.34], [0.065, 0.045, 1], [0, side * 0.62, 0]);
    }
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i, i + 1].map((n) => Math.PI * (1.15 + (n / 6) * 0.7));
      kit.rod(
        'solid',
        HOT,
        [Math.cos(a) * 0.09, -0.04 + Math.sin(a) * 0.07, 0.418],
        [Math.cos(b) * 0.09, -0.04 + Math.sin(b) * 0.07, 0.418],
        0.012
      );
    }
  });

function shyClam({ kit, group, fine, onTick }: Stage, sign: UvRect) {
  const place = new THREE.Group();
  place.name = 'shy-clam';
  place.position.set(CLAM.x, 0.62, CLAM.z);
  place.rotation.y = CLAM.yaw;
  group.add(place);
  const nacre = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.28,
    emissive: 0x3a1a2a,
    side: THREE.DoubleSide,
  });
  const shape = valve(fine);
  const [lower, upper] = [new THREE.Mesh(shape, nacre), new THREE.Mesh(shape, nacre)];
  for (const [half, name] of [
    [lower, 'clam-base'],
    [upper, 'clam-lid'],
  ] as const) {
    half.name = name;
    half.position.set(0, 0.06, -0.75);
    half.scale.set(1.35, 1.35, 1.35);
    place.add(half);
  }
  lower.scale.y = -1.1;
  const pearl = new THREE.Mesh(pearlShape(), nacre);
  pearl.name = 'pearl';
  place.add(pearl);
  kit.at(CLAM.x, 0.07, CLAM.z, CLAM.yaw, () => {
    kit.box('solid', LILAC, [0, 0, 0], [1.9, 0.12, 1.4]);
    kit.box('trim', CREAM, [0, 0.12, 0], [1.7, 0.08, 1.2]);
    for (const x of [1.35, 2.15]) kit.rod('solid', GOLD, [x, 0, 0.4], [x, 1.02, 0.4], 0.026);
    kit.slab('trim', GOLD, [1.75, 1.22, 0.41], [1.28, 0.6, 0.04]);
    kit.pane(sign, 1.75, 0.96, 0.44, 1.2, 0.52);
  });
  onTick((t) => {
    const at = (t + 2) % 9;
    const { smoothstep } = THREE.MathUtils;
    const open = smoothstep(at, 0, 1.2) * (1 - smoothstep(at, 6.6, 7));
    upper.rotation.x = -0.14 - open * 0.95 + Math.sin(t * 1.3) * 0.025;
    pearl.position.set(Math.sin(t * 1.7) * 0.03, 0.16 + open * 0.16 + Math.sin(t * 2.1) * 0.02, 0.02);
    pearl.rotation.set(-0.12, Math.sin(t * 0.9) * 0.24, Math.sin(t * 1.7) * 0.09);
  });
}

export function stalls(stage: Stage, signs: { shop: UvRect; clam: UvRect }) {
  giftShop(stage, signs.shop);
  shyClam(stage, signs.clam);
}
