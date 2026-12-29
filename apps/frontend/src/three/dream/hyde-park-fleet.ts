import * as THREE from 'three';
import { HEART, SWEETS } from '../confections';
import { CONE, DRUM } from '../front-shapes';
import { CUP } from '../goods-shapes';
import { WATER_LEVEL } from '../serpentine';
import { type Point, StreetKit } from '../street-kit';
import { loft, type Rib } from './hyde-park-loft';
import { sitter } from './hyde-park-people';

const [WHITE, BLUSH, GOLD, PINK] = [0xffffff, 0xffe3ee, 0xffc84a, 0xff5fa8];

const rib = (z: number, y: number, w: number, h: number, tone = WHITE): Rib => ({ at: [0, y, z], size: [w, h], tone });

const HULL = [
  rib(-2.05, 1.24, 0.05, 0.03),
  rib(-1.8, 0.95, 0.34, 0.12),
  rib(-1.3, 0.55, 0.74, 0.34),
  rib(-0.4, 0.3, 1, 0.46),
  rib(0.6, 0.28, 0.98, 0.48),
  rib(1.35, 0.42, 0.7, 0.5),
  rib(1.85, 0.62, 0.3, 0.32),
  rib(2.02, 0.7, 0.05, 0.06),
];
const NECK = [
  rib(1.3, 0.62, 0.42, 0.4),
  rib(1.74, 1.05, 0.3, 0.3),
  rib(1.84, 1.6, 0.2, 0.2),
  rib(1.58, 2.15, 0.165, 0.165),
  rib(1.42, 2.62, 0.16, 0.16),
  rib(1.62, 2.98, 0.19, 0.18),
  rib(1.95, 2.98, 0.215, 0.2),
  rib(2.2, 2.84, 0.13, 0.12),
  rib(2.28, 2.8, 0.05, 0.05),
];
const FLAMINGO = [
  rib(0.62, 0.22, 0.2, 0.2, 0xff6fb0),
  rib(0.86, 0.55, 0.16, 0.16, 0xff7fb8),
  rib(0.86, 0.95, 0.13, 0.13, 0xff7fb8),
  rib(0.66, 1.3, 0.115, 0.115, 0xff7fb8),
  rib(0.66, 1.6, 0.125, 0.125, 0xff7fb8),
  rib(0.88, 1.7, 0.15, 0.14, 0xff7fb8),
  rib(1.06, 1.58, 0.09, 0.08, 0xffd9e8),
  rib(1.13, 1.42, 0.06, 0.05, 0x2a1a22),
  rib(1.1, 1.32, 0.02, 0.02, 0x2a1a22),
];

/** A raised wing, seen from the side: its leading edge first and then feather by feather back to the root. */
function wing(feathers: number, thick: number, fine: boolean) {
  const shape = new THREE.Shape();
  shape.moveTo(0.95, 0);
  shape.bezierCurveTo(1.05, 0.62, 0.2, 0.92, -1.3, 1.2);
  let [x, y] = [-1.3, 1.2];
  for (let i = 1; i <= feathers; i++) {
    const t = i / feathers;
    const [nx, ny] = [-1.3 + 0.75 * t ** 1.5, 1.2 - 1.32 * t];
    shape.quadraticCurveTo(Math.min(x, nx) - 0.36 * (1 - t * 0.5), (y + ny) / 2 + 0.05, nx, ny);
    [x, y] = [nx, ny];
  }
  shape.quadraticCurveTo(0.3, -0.24, 0.95, 0);
  return new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    curveSegments: fine ? 5 : 2,
    bevelEnabled: fine,
    bevelSegments: 1,
    bevelSize: 0.045,
    bevelThickness: 0.045,
  }).rotateY(-Math.PI / 2);
}

function face(kit: StreetKit, [x, y, z]: Point, size: number) {
  for (const side of [-1, 1]) {
    kit.ball('solid', 0x20131a, [side * x, y, z], [0.035 * size, 0.062 * size, 0.05 * size]);
    if (!kit.fine) continue;
    kit.ball('solid', WHITE, [side * (x + 0.02 * size), y + 0.025 * size, z + 0.018 * size], [0.016, 0.018, 0.016]);
    for (const lash of [0, 1, 2])
      kit.rod(
        'solid',
        0x20131a,
        [side * x, y + 0.04 * size, z - 0.03 * size * (lash - 1)],
        [side * (x + 0.05 * size), y + 0.12 * size, z - 0.075 * size * (lash - 1)],
        0.008 * size
      );
  }
}

const using = (geometry: THREE.BufferGeometry, draw: (geometry: THREE.BufferGeometry) => void) => {
  draw(geometry);
  geometry.dispose();
};

function swanBoat(kit: StreetKit) {
  const [sides, steps] = kit.fine ? [18, 4] : [9, 2];
  using(loft(HULL, sides, steps), (hull) => kit.shape(hull, 'solid', WHITE, [0, 0, 0], [1, 1, 1]));
  using(loft(NECK, kit.fine ? 14 : 7, steps), (neck) => kit.shape(neck, 'solid', WHITE, [0, 0, 0], [1, 1, 1]));
  for (const [i, tone] of [WHITE, BLUSH, 0xffc4dc].entries()) {
    if (i === 2 && !kit.fine) continue;
    using(wing(kit.fine ? 6 : 4, 0.07, kit.fine), (feathers) => {
      for (const side of [-1, 1])
        kit.shape(
          feathers,
          'solid',
          tone,
          [side * (0.97 + i * 0.09), 0.46 - i * 0.02, 0.1 + i * 0.16],
          [side * (1 - i * 0.12), 1 - i * 0.2, 1 - i * 0.2],
          [0, 0, side * -0.16]
        );
    });
  }
  kit.shape(CONE, 'solid', 0xff9a4d, [0, 2.79, 2.22], [0.105, 0.46, 0.075], [1.78, 0, 0]);
  face(kit, [0.185, 3.04, 2.02], 1);
  kit.shape(DRUM, 'solid', GOLD, [0, 3.13, 1.76], [0.15, 0.1, 0.15]);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    kit.shape(CONE, 'solid', GOLD, [Math.sin(angle) * 0.13, 3.21, 1.76 + Math.cos(angle) * 0.13], [0.05, 0.15, 0.05]);
  }
  for (const side of [-1, 1])
    kit.shape(CONE, 'solid', PINK, [side * 0.42, 1.36, 2.02], [0.2, 0.4, 0.1], [0, 0, (side * Math.PI) / 2]);
  kit.ball('solid', 0xe0408c, [0, 1.36, 2.05], [0.1, 0.11, 0.1]);
  kit.slab('solid', 0xff9cc8, [0, 0.82, -0.32], [1.5, 0.14, 0.74]);
  for (const side of [-1, 1]) {
    kit.shape(HEART, 'solid', PINK, [side * 0.4, 0.8, -0.72], [0.86, 0.95, 0.8], [-0.16, 0, 0]);
    sitter(kit, side < 0 ? 0 : 1, [side * 0.38, 0.38, -0.38], side * -0.12, 0.5);
  }
}

function float(kit: StreetKit) {
  using(new THREE.TorusGeometry(0.66, 0.25, kit.fine ? 10 : 6, kit.fine ? 26 : 12).rotateX(Math.PI / 2), (tyre) =>
    kit.shape(tyre, 'solid', 0xff86bd, [0, 0.12, 0], [1, 0.9, 1.08])
  );
  using(loft(FLAMINGO, kit.fine ? 12 : 6, kit.fine ? 4 : 2), (neck) =>
    kit.shape(neck, 'solid', WHITE, [0, 0, 0], [1, 1, 1])
  );
  face(kit, [0.13, 1.74, 0.9], 0.75);
  for (const side of [-1, 1])
    kit.shape(CONE, 'solid', 0xff5fa8, [side * 0.72, 0.3, -0.2], [0.13, 0.5, 0.3], [-1.1, 0, side * 0.35]);
  kit.shape(CONE, 'solid', 0xff5fa8, [0, 0.3, -0.72], [0.24, 0.42, 0.12], [-0.8, 0, 0]);
  sitter(kit, 3, [0, 0.02, -0.28], 0, 0.12, {
    lean: -0.5,
    feet: [
      [0.13, 0.4, 0.82],
      [-0.1, 0.4, 0.86],
    ],
    hands: [
      [0.62, 0.42, 0.05],
      [-0.6, 0.42, 0.02],
    ],
  });
  if (kit.fine) {
    kit.shape(CUP, 'solid', 0xfff0c0, [-0.62, 0.34, 0.06], [0.08, 0.16, 0.08]);
    kit.clump('solid', SWEETS[0], [-0.62, 0.5, 0.06], [0.07, 0.06, 0.07]);
  }
}

function fleet(group: THREE.Group, name: string, fine: boolean, count: number, draw: (kit: StreetKit) => void) {
  const kit = new StreetKit(fine);
  draw(kit);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide });
  material.userData.surface = 'none';
  const boats = new THREE.InstancedMesh(kit.layer('solid').geometry(), material, count);
  boats.name = name;
  boats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  boats.frustumCulled = false;
  group.add(boats);
  return boats;
}

const SWANS = 4;
const MOORINGS = [
  [-6.4, -16.9, 0.5],
  [7.1, -18, -0.9],
  [-9.4, -23.5, 1.4],
] as const;

export function swanFleet(group: THREE.Group, fine: boolean) {
  const swans = fleet(group, 'swan-boats', fine, SWANS, swanBoat);
  const floats = fleet(group, 'flamingo-floats', fine, MOORINGS.length, float);
  const boat = new THREE.Object3D();
  return (t: number) => {
    const wide = window.innerWidth / window.innerHeight < 0.64 ? 5.32 : 6.42;
    for (let i = 0; i < SWANS; i++) {
      const heading = 0.108 * t - 0.462 - (i * Math.PI * 2) / SWANS;
      const [s, c] = [Math.sin(heading), Math.cos(heading)];
      boat.position.set(-wide * s, WATER_LEVEL - 0.06 + 0.04 * Math.sin(t * 1.4 + i * 2), -25 + 6 * c);
      boat.rotation.set(0.025 * Math.sin(t * 1.3 + i), Math.atan2(-wide * c, -6 * s), 0.04 * Math.sin(t + i), 'YXZ');
      boat.scale.setScalar(1);
      boat.updateMatrix();
      swans.setMatrixAt(i, boat.matrix);
    }
    MOORINGS.forEach(([x, z, way], i) => {
      boat.position.set(
        x + 0.3 * Math.sin(t * 0.21 + i),
        WATER_LEVEL + 0.03 * Math.sin(t * 1.6 + i * 2),
        z + 0.3 * Math.cos(t * 0.17 + i)
      );
      boat.rotation.set(
        0.05 * Math.sin(t * 1.2 + i),
        way + 0.5 * Math.sin(t * 0.13 + i),
        0.05 * Math.sin(t * 0.9 + i),
        'YXZ'
      );
      boat.scale.setScalar(1.15);
      boat.updateMatrix();
      floats.setMatrixAt(i, boat.matrix);
    });
    swans.instanceMatrix.needsUpdate = true;
    floats.instanceMatrix.needsUpdate = true;
  };
}
