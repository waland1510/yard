import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { modelled } from '../modelled';
import { gunwale, hull } from '../river-craft';
import { posed } from '../stagecraft/bank-limb';
import { type StillLook, seated } from '../still-figure';
import { lit, type Point } from '../street-kit';
import { stormLantern } from '../wizard-lamps';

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
    for (const z of [0.42, -0.28, -0.98]) kit.slab('solid', 0x7d5636, [0, 0.36, z], [1.06, 0.045, 0.26]);
    const post: Point[] = [
      [0, 0.6, 1.5],
      [0, 1.55, 1.66],
      [0, 1.98, 1.72],
      [0, 2.1, 1.9],
      [0, 2.02, 2.05],
    ];
    for (let i = 1; i < post.length; i++) kit.rod('solid', 0x3a2a1e, post[i - 1], post[i], 0.036);
    kit.within(new THREE.Matrix4().makeScale(0.8, 0.8, 0.8).setPosition(0, 2.02, 2.05), () => stormLantern(kit, 8));
    for (const [i, [x, z]] of [
      [0.2, 0.4],
      [-0.22, -0.3],
      [0.18, -1],
    ].entries()) {
      if (fine) {
        posed(kit, pupil(i), PUPIL_SITS, { at: [x, -0.06, z], yaw: (i - 1) * 0.35, size: 0.82 });
        continue;
      }
      kit.shape(CONE, 'solid', ROBES[i], [x, 0.36, z], [0.3, 0.94, 0.28]);
      kit.ball('solid', 0xe2b592, [x, 1.23, z + 0.03], [0.115, 0.13, 0.12]);
      kit.ball('solid', SCARVES[i], [x, 1.1, z], [0.15, 0.07, 0.15]);
      kit.shape(CONE, 'solid', ROBES[i], [x, 1.29, z], [0.23, 0.05, 0.23]);
      kit.shape(CONE, 'solid', ROBES[i], [x, 1.3, z], [0.12, 0.36, 0.12], [-0.25, 0, 0.12 * (i - 1)]);
    }
  });

const pupil = (i: number): StillLook => ({
  skin: [0xe2b592, 0x8d5a3c, 0xf0c8a4][i],
  hair: [0x3a2618, 0x1c1614, 0xb8643a][i],
  hairstyle: i === 1 ? 'crop' : 'long',
  hat: { kind: 'wizard', colour: ROBES[i] },
  scarf: SCARVES[i],
  cut: 'robe',
  coat: ROBES[i],
  legs: 0x1a1620,
  shoes: 0x1a1518,
  shirt: 0xe8e0d0,
});
const PUPIL_SITS = seated(0.52, { nod: -0.12 });

const lantern = () =>
  modelled((kit) => {
    const glass = new THREE.CylinderGeometry(0.084, 0.1, 0.24, 8);
    kit.shape(glass, 'solid', lit(0xffb54a, 2.4), [0, 1.67, 2.05], [1, 1, 1]);
    glass.dispose();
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
