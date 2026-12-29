import * as THREE from 'three';
import { HEART } from '../confections';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { shyOfTheEye } from '../shy-scraps';
import type { Point } from '../street-kit';

const PINKS = [0xffc4da, 0xffa6c8, 0xfff0f5, 0xff8fbb].map((colour) => new THREE.Color(colour));

const PETAL = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.bezierCurveTo(0.5, -0.2, 0.42, 0.42, 0.1, 0.5);
  shape.lineTo(0, 0.36);
  shape.lineTo(-0.1, 0.5);
  shape.bezierCurveTo(-0.42, 0.42, -0.5, -0.2, 0, -0.5);
  return new THREE.ShapeGeometry(shape, 3);
})();

const loose = (name: string, shape: THREE.BufferGeometry, material: THREE.Material, count: number) => {
  const made = new THREE.InstancedMesh(shape, material, count);
  made.name = name;
  made.frustumCulled = false;
  made.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return made;
};

/** Blossom coming down over a box that stands on the ground, in one drawing call. */
export function petals(
  group: THREE.Group,
  { seed, count, centre, size }: { seed: number; count: number; centre: Point; size: Point }
) {
  const rng = makeRng(seed);
  const flock = loose(
    'loose-petals',
    PETAL.clone(),
    shyOfTheEye(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 })),
    count
  );
  const falls = Array.from({ length: count }, (_, i) => {
    flock.setColorAt(i, pickFrom(rng, PINKS));
    return { x: rng() - 0.5, z: rng() - 0.5, from: rng(), pace: pickFloat(rng, 0.35, 0.7), spin: rng() * 6.28 };
  });
  group.add(flock);
  const petal = new THREE.Object3D();
  return (t: number) => {
    falls.forEach(({ x, z, from, pace, spin }, i) => {
      const down = (from + (t * pace) / size[1]) % 1;
      const angle = t * pace * 2.4 + spin;
      petal.position.set(
        centre[0] + x * size[0] + Math.sin(angle) * 0.5,
        centre[1] + (1 - down) * size[1],
        centre[2] + z * size[2] + Math.cos(angle * 0.8) * 0.3
      );
      petal.rotation.set(angle, spin + angle * 0.6, angle * 0.7);
      petal.scale.setScalar(0.17 * Math.min(1, down * 12, (1 - down) * 14));
      petal.updateMatrix();
      flock.setMatrixAt(i, petal.matrix);
    });
    flock.instanceMatrix.needsUpdate = true;
  };
}

/** Steam, as it looks here. */
export function heartSteam(
  group: THREE.Group,
  { from, height, size, count }: { from: Point; height: number; size: number; count: number }
) {
  const steam = loose(
    'heart-steam',
    HEART.clone(),
    new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0xff6fa8, emissiveIntensity: 0.35 }),
    count
  );
  for (let i = 0; i < count; i++) steam.setColorAt(i, PINKS[i % PINKS.length]);
  group.add(steam);
  const heart = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < count; i++) {
      const up = (i / count + t * 0.075) % 1;
      const sway = Math.sin(up * 7 + i * 2.4);
      heart.position.set(from[0] + sway * size * (0.4 + up), from[1] + up * height, from[2] + (i % 3) * 0.2);
      heart.rotation.set(0, sway * 0.7, sway * 0.22);
      heart.scale.setScalar(size * (0.35 + up * 0.9) * Math.min(1, up * 8, (1 - up) * 5));
      heart.updateMatrix();
      steam.setMatrixAt(i, heart.matrix);
    }
    steam.instanceMatrix.needsUpdate = true;
  };
}
