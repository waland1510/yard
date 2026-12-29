import * as THREE from 'three';
import { bend, type Vec } from '../figure-maths';
import { BONE, HINGE, halberd, suitOfArmour, sword } from './buckingham-palace-plates';

const HIP = 0.92;
const NECK = 1.55;
const SHOULDER: Vec = [0.265, 1.42, 0];

/** Hands and all else in the figure's own frame, right side at minus x. */
export interface Pose {
  hands: readonly [left: Vec, right: Vec];
  legs?: readonly [left: number, right: number];
  drop?: number;
  look?: number;
  nod?: number;
  /** 0 is shut, 1 is up. */
  visor?: number;
  helm?: Vec;
  weapon: Vec;
  tilt?: number;
}

export interface Knight {
  at: Vec;
  yaw: number;
  size: number;
  arms: 'halberd' | 'sword';
}

const DOWN = new THREE.Vector3(0, -1, 0);
const SIDES = [1, -1] as const;

/** Suits of armour with nobody in them. */
export function armoury(group: THREE.Group, near: boolean, knights: readonly Knight[], dressed = near) {
  const steel = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: near ? 0.7 : 0.2,
    roughness: 0.36,
    envMapIntensity: 1.3,
    side: THREE.DoubleSide,
  });
  steel.userData.surface = 'none';
  const count = knights.length;
  const row = (name: string, shape: THREE.BufferGeometry, copies = count, material: THREE.Material = steel) => {
    const mesh = new THREE.InstancedMesh(shape, material, copies);
    mesh.name = `armour-${name}`;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.castShadow = near;
    mesh.receiveShadow = near;
    group.add(mesh);
    return mesh;
  };
  const shapes = suitOfArmour(near, dressed);
  const [trunk, helm, visor] = [shapes.trunk, shapes.helm, shapes.visor].map((shape, i) =>
    row(['trunk', 'helm', 'visor'][i], shape)
  );
  const [upper, fore, leg] = [shapes.upper, shapes.fore, shapes.leg].map((shape, i) =>
    row(['upper', 'fore', 'leg'][i], shape, count * 2)
  );
  const glow = row('eyes', shapes.eyes, count, new THREE.MeshBasicMaterial({ vertexColors: true }));
  const meshes = [trunk, helm, visor, upper, fore, leg, glow];
  const weapons = (['halberd', 'sword'] as const).flatMap((arms) => {
    const bearers = knights.flatMap((knight, i) => (knight.arms === arms ? [i] : []));
    if (bearers.length === 0) return [];
    const mesh = row(arms, arms === 'sword' ? sword() : halberd(), bearers.length);
    meshes.push(mesh);
    return bearers.map((bearer, slot) => ({ mesh, bearer, slot }));
  });

  const [stand, head, part] = [new THREE.Object3D(), new THREE.Object3D(), new THREE.Object3D()];
  stand.add(head, part);
  const [face, way] = [new THREE.Object3D(), new THREE.Vector3()];
  head.add(face);
  const place = (mesh: THREE.InstancedMesh, slot: number, object: THREE.Object3D) => {
    object.updateWorldMatrix(true, false);
    mesh.setMatrixAt(slot, object.matrixWorld);
  };
  const bone = (mesh: THREE.InstancedMesh, slot: number, from: Vec, to: Vec) => {
    part.position.set(...from);
    part.quaternion.setFromUnitVectors(DOWN, way.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize());
    place(mesh, slot, part);
  };

  return {
    pose(
      i: number,
      { hands, legs = [0, 0], drop = 0, look = 0, nod = 0, visor: open = 0, helm: held, weapon, tilt = 0 }: Pose
    ) {
      const { at, yaw, size } = knights[i];
      stand.position.set(at[0], at[1] - drop * size, at[2]);
      stand.rotation.y = yaw;
      stand.scale.setScalar(size);
      place(trunk, i, stand);
      head.position.set(...(held ?? ([0, NECK, 0] as const)));
      head.rotation.set(nod, look, 0, 'YXZ');
      place(helm, i, head);
      face.position.set(0, HINGE, 0);
      face.rotation.x = -1.25 * open;
      place(visor, i, face);
      place(glow, i, head);
      SIDES.forEach((side, k) => {
        const from: Vec = [side * SHOULDER[0], SHOULDER[1], SHOULDER[2]];
        const elbow = bend(from, hands[k], BONE, BONE, [side * 0.9, -0.5, -0.6]);
        bone(upper, i * 2 + k, from, elbow);
        bone(fore, i * 2 + k, elbow, hands[k]);
        part.position.set(side * 0.115, HIP, 0);
        part.rotation.set(-legs[k], 0, side * 0.03);
        place(leg, i * 2 + k, part);
      });
      part.position.set(...weapon);
      part.rotation.set(tilt, 0, 0);
      for (const { mesh, bearer, slot } of weapons) if (bearer === i) place(mesh, slot, part);
    },
    commit() {
      for (const { instanceMatrix } of meshes) instanceMatrix.needsUpdate = true;
    },
  };
}
