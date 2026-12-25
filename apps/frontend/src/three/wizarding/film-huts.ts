import * as THREE from 'three';
import { BOX, GABLE, POLE, SPIRE } from '../aerial-sights';
import type { CityStage } from '../city-look';
import { makeRng } from '../rng';
import { COMMON } from './film-site';
import { DAUB, SLATE, Stonework, TIMBER } from './film-stonework';

const HIP = 0.74;
const PACE = 0.4;
const STRIDE = 0.62;
const RADIUS = 2.35;
const FAMILY = [
  { size: 1.45, behind: 0 },
  { size: 0.62, behind: 1.75 },
  { size: 0.5, behind: 2.6 },
  { size: 0.39, behind: 3.3 },
] as const;

function house() {
  const m = new Stonework(makeRng(6));
  m.stand({ x: 0, z: 0, turn: 0 });
  m.put(BOX, TIMBER, [0, 0, 0], [0.86, 0.07, 0.78]);
  m.put(BOX, DAUB, [0, 0.06, 0], [0.74, 0.46, 0.66]);
  for (const x of [-0.37, 0.37]) for (const z of [-0.33, 0.33]) m.put(BOX, TIMBER, [x, 0.06, z], [0.06, 0.47, 0.06]);
  m.put(BOX, TIMBER, [0, 0.27, 0], [0.76, 0.045, 0.68]);
  m.put(GABLE, SLATE, [0, 0.5, 0], [0.96, 0.92, 0.92], [0, Math.PI / 2, 0.05]);
  m.put(GABLE, DAUB, [0, 0.5, 0.02], [0.7, 0.78, 0.76], [0, Math.PI / 2, 0]);
  m.chimney([0.24, 0.78, -0.2], 0.56, 0.12);
  m.lamp([-0.17, 0.32, 0.335], [0.15, 0.16, 0.02]);
  m.lamp([0.17, 0.32, 0.335], [0.15, 0.16, 0.02]);
  m.lamp([0, 0.68, 0.402], [0.13, 0.19, 0.02]);
  for (const side of [-1, 1]) for (const z of [-0.14, 0.14]) m.lamp([side * 0.375, 0.3, z], [0.02, 0.15, 0.13]);
  m.put(BOX, 0x7a3a3a, [0, 0.06, 0.34], [0.15, 0.25, 0.03]);
  return m;
}

function leg() {
  const m = new Stonework(makeRng(7));
  m.stand({ x: 0, z: 0, turn: 0 });
  const [thigh, shin] = [0xc88a4a, 0xe0a850];
  m.put(SPIRE, 0xa87a5a, [0, 0.02, 0], [0.13, 0.36, 0.13], [Math.PI + 0.5, 0, 0]);
  m.put(POLE, thigh, [0, -0.32, -0.16], [0.045, 0.14, 0.045]);
  m.put(POLE, shin, [0, -HIP, 0], [0.034, 0.46, 0.034], [-0.36, 0, 0]);
  for (const turn of [-0.5, 0, 0.5, Math.PI])
    m.put(SPIRE, shin, [0, -HIP + 0.025, 0], [0.035, turn === Math.PI ? 0.13 : 0.24, 0.035], [Math.PI / 2, 0, -turn]);
  return m;
}

/** A house on hen's legs taking its three sheds for a walk round the pond. */
export function raiseHuts({ group }: CityStage, stone: THREE.ShaderMaterial, moon: THREE.Vector3) {
  const houses = new THREE.InstancedMesh(house().finish(moon, 0.1), stone, FAMILY.length);
  const legs = new THREE.InstancedMesh(leg().finish(moon, 0.3), stone, FAMILY.length * 2);
  houses.name = 'huts';
  legs.name = 'hut-legs';
  for (const part of [houses, legs]) part.frustumCulled = false;
  group.add(houses, legs);
  const pose = new THREE.Object3D();
  pose.rotation.order = 'YXZ';
  return (t: number) => {
    for (let i = 0; i < FAMILY.length; i++) {
      const { size, behind } = FAMILY[i];
      const walked = t * PACE - behind;
      const turn = walked / RADIUS;
      const step = (t * PACE * Math.PI) / (STRIDE * size) + i;
      const x = COMMON.x + Math.sin(turn) * RADIUS;
      const z = COMMON.z + Math.cos(turn) * RADIUS;
      const heading = turn + Math.PI / 2;
      const bob = Math.abs(Math.cos(step)) * 0.05 * size;
      pose.position.set(x, HIP * size + bob, z);
      pose.rotation.set(Math.sin(step * 2) * 0.03, heading, Math.sin(step) * 0.07);
      pose.scale.setScalar(size);
      pose.updateMatrix();
      houses.setMatrixAt(i, pose.matrix);
      for (let side = -1; side <= 1; side += 2) {
        const swing = Math.sin(step) * side;
        const lift = Math.max(0, Math.cos(step) * side) * 0.13 * size;
        const out = side * 0.2 * size;
        pose.position.set(x + Math.cos(heading) * out, HIP * size + lift, z - Math.sin(heading) * out);
        pose.rotation.set(-swing * 0.42, heading, 0);
        pose.updateMatrix();
        legs.setMatrixAt(i * 2 + (side + 1) / 2, pose.matrix);
      }
    }
    houses.instanceMatrix.needsUpdate = true;
    legs.instanceMatrix.needsUpdate = true;
  };
}
