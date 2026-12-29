import * as THREE from 'three';
import { heart } from '../confections';
import { LID } from '../dream-lids';
import { CONE, DISC, DRUM, FINE_RING, RING } from '../front-shapes';
import { lathed, type Profile } from '../lathe';
import { modelled } from '../modelled';
import { makeRng, pickFloat } from '../rng';
import { type Point, type Shade, type StreetKit, tinted } from '../street-kit';
import { bow } from './ribbon-bow';

const CREAM = 0xfff6ee;
const ROSE = 0xff5c9e;
const GOLD = 0xf0bf5a;
const PLUM = 0x4a2338;
const LEVEL: Point = [-Math.PI / 2, 0, 0];

const shell = (kit: StreetKit, colour: Shade, profile: Profile, at: Point = [0, 0, 0]) =>
  kit.shape(lathed(profile, kit.fine ? 30 : 14), 'trim', colour, at, [1, 1, 1]);

const hoop = (kit: StreetKit, colour: Shade, y: number, r: number, thick = 1, layer: 'iron' | 'trim' = 'iron') =>
  kit.shape(kit.fine ? FINE_RING : RING, layer, colour, [0, y, 0], [r, r, thick], LEVEL);

/** Two shining eyes, a smile and warm cheeks, on a round thing of radius `r` at the height `y`. */
function smile(kit: StreetKit, y: number, r: number, size: number) {
  for (const side of [-1, 1]) {
    const at = (x: number, up: number, out: number): Point => {
      const angle = (x * size) / r;
      return [Math.sin(angle) * (r + out), y + up * size, Math.cos(angle) * (r + out)];
    };
    kit.ball('trim', PLUM, at(side * 0.5, 0.18, 0), [size * 0.13, size * 0.18, size * 0.08]);
    kit.ball('trim', 0xffffff, at(side * 0.5 + 0.05, 0.25, size * 0.06), [size * 0.045, size * 0.055, size * 0.04]);
    kit.ball('trim', 0xff8fb8, at(side * 0.86, -0.08, -size * 0.02), [size * 0.17, size * 0.1, size * 0.05]);
    for (let i = 0; i < 3; i++)
      kit.ball('trim', PLUM, at(side * (0.04 + i * 0.085), -0.13 + i * i * 0.028, 0), [
        size * 0.06,
        size * 0.038,
        size * 0.04,
      ]);
  }
}

const CUP: Profile = [
  [1.12, 0],
  [1.2, 0.05],
  [1.64, 4.1],
];
const wide = (y: number) => 1.2 + ((y - 0.05) / 4.05) * 0.44;

/** Stands on y = 0. A glass of strawberry milk tea with its pearls at the bottom and a very fat straw. */
export function bubbleTea(kit: StreetKit) {
  const shades = [0xff8db8, 0xffa3c6, 0xffbbd4, 0xffd2e1, 0xffe6ee, CREAM];
  shades.forEach((colour, i) => {
    const [y0, y1] = [(i * 4.1) / shades.length, ((i + 1) * 4.1) / shades.length];
    shell(kit, colour, [
      [i ? wide(y0) : CUP[0][0], y0],
      [wide(y1), y1],
    ]);
  });
  const pearls = kit.fine ? 34 : 14;
  for (let i = 0; i < pearls; i++) {
    const row = i % 2;
    const angle = (Math.floor(i / 2) / Math.ceil(pearls / 2) + row / 13) * Math.PI * 2;
    const y = 0.2 + row * 0.34 + ((i * 13) % 5) * 0.02;
    const r = wide(y) - 0.05;
    kit.ball('trim', PLUM, [Math.sin(angle) * r, y, Math.cos(angle) * r], [0.2, 0.2, 0.2]);
  }
  smile(kit, 1.34, wide(1.34), 0.84);
  hoop(kit, ROSE, 4.12, 1.68, 1.4, 'trim');
  shell(kit, 0xffeaf2, [
    [1.66, 4.14],
    [1.6, 4.5],
    [1.3, 5],
    [0.8, 5.3],
    [0.34, 5.36],
  ]);
  const lean = new THREE.Matrix4().makeRotationZ(-0.16).setPosition(0.1, 5.1, 0);
  kit.within(lean, () => {
    for (let i = 0; i < 6; i++) kit.shape(DRUM, 'trim', i % 2 ? CREAM : ROSE, [0, i * 0.36, 0], [0.27, 0.36, 0.27]);
    kit.shape(DISC, 'trim', tinted(ROSE, 0.6), [0, 2.16, 0], [0.24, 0.24, 1], LEVEL);
  });
  bow(kit, [-0.55, 4.05, 1.62], 0.62, 0xff3f94);
}

const STACK = 3.3;

/** Bamboo steamers with three contented buns looking out. Stands on y = 0. */
export function steamer(kit: StreetKit) {
  const [bamboo, dark] = [0xfbe6bf, 0xe3bd84];
  for (const tier of [0, 1, 2]) {
    const y = tier * 1.12;
    kit.shape(DRUM, 'trim', bamboo, [0, y, 0], [2.1, 1, 2.1]);
    for (const [at, r] of [
      [0.06, 2.14],
      [0.94, 2.14],
    ])
      hoop(kit, dark, y + at, r, 1, 'trim');
    if (!kit.fine) continue;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 15 - 0.5) * Math.PI * 0.95;
      kit.at(Math.sin(angle) * 2.12, y + 0.5, Math.cos(angle) * 2.12, angle, () =>
        kit.slab('trim', dark, [0, 0, 0], [0.05, 0.78, 0.03])
      );
    }
  }
  kit.shape(DISC, 'trim', 0xe6b878, [0, STACK, 0], [2.05, 2.05, 1], LEVEL);
  const bun: Profile = [
    [0.78, 0],
    [0.98, 0.3],
    [0.94, 0.72],
    [0.66, 1.1],
    [0.26, 1.32],
    [0.1, 1.42],
    [0, 1.42],
  ];
  for (const [x, z, colour, turn] of [
    [-1.04, 0.98, 0xffffff, -0.3],
    [1.04, 0.98, 0xffd3e2, 0.3],
    [0, -0.7, 0xfff1d6, 0],
  ] as const) {
    kit.at(x, STACK, z, turn, () => {
      shell(kit, colour, bun);
      if (z > 0) smile(kit, 0.72, 0.94, 0.7);
      if (kit.fine)
        for (let i = 0; i < 9; i++) {
          const angle = (i / 9) * Math.PI * 2;
          kit.rod(
            'trim',
            tinted(colour, 0.88),
            [Math.sin(angle) * 0.68, 1.1, Math.cos(angle) * 0.68],
            [Math.sin(angle + 0.6) * 0.14, 1.42, Math.cos(angle + 0.6) * 0.14],
            0.03
          );
        }
      heart(kit, [0, 1.36, 0], 0.34, ROSE);
    });
  }
}

/** The shelf that a giant treat stands on, `y` being its top. */
export function shelf(kit: StreetKit, x: number, y: number, z: number, r: number) {
  kit.shape(DRUM, 'trim', 0xffa9cf, [x, y - 0.22, z], [r, 0.22, r]);
  kit.shape(LID, 'trim', CREAM, [x, y, z], [r, r, 1], LEVEL);
  kit.shape(LID, 'trim', 0xe07aa6, [x, y - 0.22, z], [r, r, 1], [Math.PI / 2, 0, 0]);
  const count = kit.fine ? 18 : 9;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const at: Point = [x + Math.sin(angle) * r, y - 0.24, z + Math.cos(angle) * r];
    kit.ball('trim', i % 2 ? CREAM : 0xffa9cf, at, [0.24, 0.2, 0.24]);
  }
  for (const side of [-1, 1])
    kit.rod('trim', GOLD, [x + side * r * 0.7, y - 0.3, z + 0.3], [x + side * r * 0.55, y - 1.1, -13.9], 0.07);
}

export function silkParasol() {
  return modelled((kit) => {
    const ribs = 16;
    const [reach, drop] = [1, 0.36];
    for (let i = 0; i < ribs; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / ribs) * Math.PI * 2);
      const at = (angle: number, r: number): Point => [
        Math.sin(angle) * r * reach,
        -drop * r ** 1.35,
        Math.cos(angle) * r * reach,
      ];
      for (const [r0, r1, tone] of [
        [0, 0.62, 1],
        [0.62, 0.8, 0.72],
        [0.8, 1, 1.05],
      ]) {
        const [p, q, s] = [at(a, r0), at(a, r1), at(b, r1)];
        const across: Point = [s[0] - q[0], s[1] - q[1], s[2] - q[2]];
        const up: Point = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
        kit.sheet('solid', new THREE.Color(tone, tone, tone), q, across, up);
      }
      kit.rod('solid', 0xe2b06a, [0, -0.1, 0], at(a, 0.99), 0.011);
    }
    kit.rod('solid', 0xc98a5a, [0, 0.12, 0], [0, -1.15, 0], 0.024);
    kit.shape(CONE, 'solid', 0xf0bf5a, [0, 0, 0], [0.06, 0.16, 0.06]);
  });
}

/** Bubbles from the straw, drifting off over the street. */
export function bubbles(group: THREE.Group, [x, y, z]: Point, count: number) {
  const soap = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 12, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe3f0,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      emissive: 0xff9cc8,
      emissiveIntensity: 0.25,
    }),
    count
  );
  soap.name = 'straw-bubbles';
  soap.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  soap.frustumCulled = false;
  group.add(soap);
  const rng = makeRng(77);
  const lives = Array.from({ length: count }, (_, i) => ({
    from: i / count,
    lean: pickFloat(rng, -5.5, 0.5),
    size: pickFloat(rng, 0.16, 0.4),
  }));
  const bubble = new THREE.Object3D();
  return (t: number) => {
    lives.forEach(({ from, lean, size }, i) => {
      const life = (from + t * 0.07) % 1;
      const sway = Math.sin(life * 11 + i);
      bubble.position.set(x + lean * life ** 1.3 + sway * 0.25, y + life * 4.6, z + life * 2 + sway * 0.2);
      bubble.scale.setScalar(size * Math.min(1, life * 9) * (life > 0.97 ? 0 : 1) * (1 + sway * 0.05));
      bubble.updateMatrix();
      soap.setMatrixAt(i, bubble.matrix);
    });
    soap.instanceMatrix.needsUpdate = true;
  };
}
