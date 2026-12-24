import * as THREE from 'three';
import { corinthian } from './classical-order';
import { DRUM } from './front-shapes';
import { landseerLion } from './landseer-lion';
import { block, course } from './masonry';
import type { QualityTier } from './post-processing';
import { clay, sculpt } from './sculpture';
import type { StreetKit } from './street-kit';

const CENTRE = -26;
const GRANITE = 0x9a9087;
const PALE = 0xb3a99c;
const DEVON = 0xb8ab98;
const BRONZE = 0x463a2c;
const RELIEF = 0x6d5940;
const VERDIGRIS = 0x74786a;

const LIONS = [
  { x: 2.794, z: -18.44, yaw: 0.441 },
  { x: 3.71, z: -31.52, yaw: 2.24 },
];
const LIE = 1.02;

const ADMIRAL = clay(
  [
    { from: [0.13, 0.08, 0], to: [0.12, 0.95, 0], thick: [0.09, 0.12] },
    { from: [-0.13, 0.08, 0.05], to: [-0.12, 0.95, 0], thick: [0.09, 0.12] },
    { at: [0.14, 0.06, 0.1], size: [0.09, 0.07, 0.17] },
    { at: [-0.14, 0.06, 0.15], size: [0.09, 0.07, 0.17] },
    { at: [0, 0.98, -0.06], size: [0.27, 0.42, 0.2] },
    { at: [0, 1.42, 0], size: [0.26, 0.4, 0.18] },
    { at: [0, 1.69, 0], size: [0.34, 0.11, 0.16] },
    { from: [0, 1.72, 0], to: [0, 1.95, 0.02], thick: [0.09, 0.09] },
    { at: [0, 2.02, 0.03], size: [0.115, 0.155, 0.13] },
    { at: [0, 2.17, 0.02], size: [0.32, 0.075, 0.13] },
    { at: [0, 2.23, 0], size: [0.16, 0.12, 0.13] },
    { from: [0.33, 1.64, 0], to: [0.27, 1.3, 0.2], thick: [0.09, 0.05] },
    { from: [-0.34, 1.64, 0], to: [-0.44, 1.24, 0.05], thick: [0.09, 0.075] },
    { from: [-0.44, 1.24, 0.05], to: [-0.36, 1.08, 0.22], thick: [0.07, 0.06] },
    { at: [0.05, 0.34, -0.26], size: [0.3, 0.32, 0.2] },
  ],
  0.07
);

function plinths(kit: StreetKit) {
  for (const side of [-1, 1]) {
    for (const { x, z, yaw } of LIONS) {
      kit.at(side * x, 0, z, side * yaw, () => {
        block(kit, 'trim', GRANITE, [0, 0.06, 0], [3.1, 0.34, 6.9]);
        block(kit, 'trim', PALE, [0, 0.4, 0], [2.86, 0.14, 6.66]);
        kit.box('trim', GRANITE, [0, 0.54, 0], [2.6, 0.3, 6.4]);
        kit.box('solid', BRONZE, [0, 0.84, 0], [2.46, 0.05, 6.2]);
        kit.box('solid', 0x3b3128, [0, 0.89, 0], [2.3, LIE - 0.89, 6.02]);
      });
    }
  }
}

function battlePanel(kit: StreetKit, z: number) {
  const relief = kit.fine ? RELIEF : 0xa07c50;
  kit.box('solid', BRONZE, [0, 1.84, z + 0.03], [4.1, 2.15, 0.08]);
  for (const side of [-1, 1]) {
    kit.box('solid', relief, [side * 2.02, 1.8, z + 0.08], [0.1, 2.23, 0.1]);
    block(kit, 'solid', relief, [0, side < 0 ? 1.8 : 3.93, z + 0.08], [4.14, 0.1, 0.1]);
  }
  for (const [x, size] of [
    [-1.2, 0.76],
    [0, 1],
    [1.2, 0.76],
  ]) {
    kit.at(x, 2.2, z + 0.08, 0, () => {
      kit.ball('solid', relief, [0, 0.12, 0], [0.56 * size, 0.17, 0.1]);
      for (const mast of [-0.3, 0, 0.3]) {
        const high = (mast ? 1.05 : 1.35) * size;
        kit.box('solid', relief, [mast * size, 0.2, 0.02], [0.03, high, 0.04]);
        for (let i = 0; i < 3; i++) {
          const wide = (0.3 - i * 0.05) * size;
          kit.slab(
            'solid',
            relief,
            [mast * size, 0.42 + i * high * 0.26, 0.03],
            [wide, high * 0.2, 0.05],
            [-0.2, 0, 0.03]
          );
        }
      }
    });
  }
  for (let i = 0; i < 15; i++)
    kit.ball('solid', relief, [(i - 7) * 0.27, 2.1 + 0.05 * Math.sin(i * 1.7), z + 0.08], [0.18, 0.06, 0.06]);
}

export function columnBase(kit: StreetKit): void {
  plinths(kit);
  kit.at(0, 0, CENTRE, 0, () => {
    for (let i = 0; i < 6; i++) {
      const wide = 10.04 - i * 0.83;
      block(kit, 'trim', i % 2 ? GRANITE : PALE, [0, 0.05 + i * 0.193, 0], [wide, 0.193, wide]);
    }
    kit.box('trim', GRANITE, [0, 1.2, 0], [5.24, 3.3, 5.24]);
    for (const face of [0, 1, 3]) {
      kit.at(0, 0, 0, (face * Math.PI) / 2, () => {
        course(kit, PALE, [-2.95, 2.95], 1.2, 0.4, 0.34, 2.62);
        course(kit, PALE, [-2.8, 2.8], 4.1, 0.16, 0.12, 2.62);
        course(kit, PALE, [-3, 3], 4.42, 0.36, 0.42, 2.62);
        battlePanel(kit, 2.62);
      });
    }
    kit.box('trim', PALE, [0, 4.5, 0], [5.9, 0.28, 5.9]);
  });
}

export function nelsonColumn(kit: StreetKit): void {
  kit.at(0, 4.78, CENTRE, 0, () => {
    kit.box('trim', DEVON, [0, 0, 0], [3.6, 0.3, 3.6]);
    corinthian(kit, DEVON, [0, 0.3, 0], 1.02, 11.7, VERDIGRIS);
    kit.shape(DRUM, 'trim', DEVON, [0, 12, 0], [0.92, 0.42, 0.92]);
    block(kit, 'trim', DEVON, [0, 12.42, 0], [1.5, 0.14, 1.5]);
    const figure = sculpt(ADMIRAL, {
      low: [-0.62, -0.03, -0.55],
      high: [0.62, 2.42, 0.45],
      cell: kit.fine ? 0.04 : 0.09,
      colour: new THREE.Color(0xffffff),
      patina: new THREE.Color(0x6d6660),
    });
    kit.shape(figure, 'trim', DEVON, [0, 12.56, 0], [1.06, 1.06, 1.06]);
    kit.rod('trim', DEVON, [-0.42, 13.72, 0.22], [-0.46, 12.62, 0.3], 0.025);
  });
}

export function lions(quality: QualityTier): THREE.InstancedMesh[] {
  const fine = quality === 'high';
  const bronze = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.46,
    metalness: 0.5,
    envMapIntensity: 1.4,
  });
  bronze.userData.surface = 'none';
  const place = new THREE.Object3D();
  return LIONS.map(({ x, z, yaw }, i) => {
    const mesh = new THREE.InstancedMesh(landseerLion(i ? 0.13 : 0.066), bronze, 2);
    [-1, 1].forEach((side, k) => {
      place.position.set(side * x, LIE, z);
      place.rotation.y = side * yaw;
      place.updateMatrix();
      mesh.setMatrixAt(k, place.matrix);
    });
    mesh.name = 'landseer-lions';
    mesh.castShadow = fine;
    mesh.receiveShadow = fine;
    return mesh;
  });
}
