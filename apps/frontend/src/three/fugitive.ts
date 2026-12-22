import * as THREE from 'three';

export interface Fugitive {
  group: THREE.Group;
  /** Chest height, for framing and tracking. */
  chest: THREE.Vector3;
  walk: (t: number) => void;
  /** Stand still and raise a hand to the hat brim, 0 to 1. */
  tipHat: (amount: number) => void;
  dispose: () => void;
}

export function buildFugitive(): Fugitive {
  const group = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: 0x15151b, roughness: 0.72, side: THREE.DoubleSide });
  const felt = new THREE.MeshStandardMaterial({ color: 0x1d1c22, roughness: 0.9 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98c72, roughness: 0.8 });
  const ribbon = new THREE.MeshStandardMaterial({ color: 0x9d2620, roughness: 0.7 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x5a3420, roughness: 0.55 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const profile = [
    [0.36, 0.42],
    [0.3, 0.72],
    [0.215, 1.02],
    [0.25, 1.3],
    [0.235, 1.46],
    [0.09, 1.56],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const coat = add(new THREE.LatheGeometry(profile, 18), cloth);
  coat.scale.z = 0.78;
  const collar = add(new THREE.CylinderGeometry(0.17, 0.12, 0.17, 14, 1, true), cloth);
  collar.position.y = 1.59;
  add(new THREE.SphereGeometry(0.115, 16, 12), skin).position.y = 1.69;
  add(new THREE.CylinderGeometry(0.225, 0.235, 0.022, 24), felt).position.y = 1.755;
  add(new THREE.CylinderGeometry(0.108, 0.135, 0.15, 20), felt).position.y = 1.835;
  add(new THREE.CylinderGeometry(0.133, 0.138, 0.036, 20), ribbon).position.y = 1.784;

  const limb = (x: number, y: number, length: number, radius: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    group.add(pivot);
    add(new THREE.CapsuleGeometry(radius, length, 4, 10), cloth, pivot).position.y = -length / 2;
    return pivot;
  };
  const legs = [limb(-0.105, 0.72, 0.6, 0.068), limb(0.105, 0.72, 0.6, 0.068)];
  const arms = [limb(-0.285, 1.39, 0.52, 0.062), limb(0.285, 1.39, 0.52, 0.062)];
  const handToBrim = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0.16, 0.4, 0.24).normalize()
  );
  const briefcase = add(new THREE.BoxGeometry(0.1, 0.28, 0.42), leather, arms[1]);
  briefcase.position.y = -0.74;

  return {
    group,
    chest: new THREE.Vector3(0, 1.25, 0),
    walk: (t) => {
      const stride = Math.sin(t * 7.2);
      legs[0].rotation.x = stride * 0.5;
      legs[1].rotation.x = -stride * 0.5;
      arms[0].rotation.x = -stride * 0.34;
      arms[1].rotation.x = stride * 0.16;
      group.position.y = Math.abs(Math.cos(t * 7.2)) * 0.03;
    },
    tipHat: (amount) => {
      for (const limb of [...legs, arms[1]]) limb.rotation.x = 0;
      arms[0].quaternion.identity().slerp(handToBrim, amount);
    },
    dispose: () => {
      group.traverse((obj) => {
        (obj as THREE.Mesh).geometry?.dispose();
      });
      for (const material of [cloth, felt, skin, ribbon, leather]) material.dispose();
    },
  };
}
