import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { modelled } from '../modelled';
import { gunwale, hull } from '../river-craft';
import { BULB, lit } from '../street-kit';

const HULL = { beam: 0.62, stern: -1.5, bow: 1.7, keel: -0.2, deck: 0.42, sheer: 0.42 };
const WOOD = 0x6b4326;
const ROBES = [0x2c2448, 0x3a2852, 0x22354a];
const SCARVES = [0xa3222c, 0xd9a648, 0x2f7a58, 0x3a5fa8];

const boat = (fine: boolean) =>
  modelled((kit) => {
    hull(
      kit,
      HULL,
      [
        { to: 0.8, paint: WOOD },
        { to: 1, paint: 0x9a6c42 },
      ],
      0x4a2f1c
    );
    if (fine)
      for (const side of [-1, 1]) {
        const line = gunwale(HULL, side, 0.02);
        for (let i = 1; i < line.length; i++) kit.rod('solid', 0xb98a4a, line[i - 1], line[i], 0.035);
      }
    kit.rod('solid', 0x3a2a1e, [0, 0.6, 1.5], [0, 1.95, 1.72], 0.035);
    kit.rod('solid', 0x3a2a1e, [0, 1.95, 1.72], [0, 1.9, 2.05], 0.03);
    kit.shape(CONE, 'solid', 0x2a2018, [0, 1.72, 2.05], [0.17, 0.14, 0.17]);
    for (const [i, [x, z, tall]] of [
      [0.2, 0.55, 0.94],
      [-0.22, -0.1, 1],
      [0.18, -0.85, 0.9],
    ].entries()) {
      kit.shape(CONE, 'solid', ROBES[i], [x, 0.36, z], [0.3, tall, 0.28]);
      kit.ball('solid', 0xe2b592, [x, 0.4 + tall * 0.88, z + 0.03], [0.115, 0.13, 0.12]);
      kit.ball('solid', SCARVES[i], [x, 0.4 + tall * 0.75, z], [0.15, 0.07, 0.15]);
      kit.shape(CONE, 'solid', ROBES[i], [x, 0.4 + tall * 0.95, z], [0.23, 0.05, 0.23]);
      kit.shape(CONE, 'solid', ROBES[i], [x, 0.4 + tall * 0.96, z], [0.12, 0.36, 0.12], [-0.25, 0, 0.12 * (i - 1)]);
    }
  });

const lantern = () =>
  modelled((kit) => {
    kit.shape(BULB, 'solid', lit(0xffb54a, 2.6), [0, 1.54, 2.05], [0.2, 0.27, 0.2]);
  });

/** New pupils cross the water in small boats with a lamp at the bow. Two drawing calls. */
export function lanternBoats(group: THREE.Group, count: number, fine: boolean) {
  const planks = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide });
  const fleet = [
    new THREE.InstancedMesh(boat(fine), planks, count),
    new THREE.InstancedMesh(lantern(), new THREE.MeshBasicMaterial({ vertexColors: true }), count),
  ];
  for (const part of fleet) {
    part.name = 'lantern-boats';
    part.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    part.frustumCulled = false;
    group.add(part);
  }
  const craft = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const angle = t * 0.035 + (i / count) * Math.PI * 2 + Math.sin(i * 2.4) * 0.16;
      const [wide, deep] = [10.5 + Math.sin(i * 1.9) * 1.6, 6 + Math.cos(i * 2.7) * 0.8];
      craft.position.set(Math.sin(angle) * wide, 0.06 + Math.sin(t * 1.5 + i) * 0.035, -29 + Math.cos(angle) * deep);
      craft.rotation.set(
        Math.sin(t * 1.1 + i) * 0.025,
        Math.atan2(Math.cos(angle) * wide, -Math.sin(angle) * deep),
        0,
        'YXZ'
      );
      craft.scale.setScalar(1.15);
      craft.updateMatrix();
      for (const part of fleet) part.setMatrixAt(i, craft.matrix);
    }
    for (const part of fleet) part.instanceMatrix.needsUpdate = true;
  };
}
