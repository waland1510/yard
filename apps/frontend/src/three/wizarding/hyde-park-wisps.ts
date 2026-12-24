import * as THREE from 'three';
import { smooth } from '../figure-sculpt';
import { CONE, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { makeRng, pickFloat } from '../rng';
import { ARCH_SPAN, BRIDGE_DISTANCE } from '../serpentine';
import { lit } from '../street-kit';

const WISPS = 20;
const LURKERS = [
  [-0.85, 1.5, 0.3],
  [0.16, 0.9, 0.42],
  [1.05, 1.9, 0.26],
] as const;

/** Will-o'-the-wisps over the reeds, and whoever lives under the bridge. */
export function smallLights(group: THREE.Group) {
  const rng = makeRng(1713);
  const lights = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshBasicMaterial(),
    WISPS + LURKERS.length * 2
  );
  lights.name = 'wisps';
  lights.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  lights.frustumCulled = false;
  const paths = Array.from({ length: WISPS }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    lights.setColorAt(i, lit(i % 5 ? 0x7fe6dc : 0xd6ff9a, pickFloat(rng, 1.1, 2.2)));
    return {
      x: side * pickFloat(rng, 3, 11),
      y: pickFloat(rng, 0.8, 2.6),
      z: -pickFloat(rng, 7.4, 15),
      phase: rng() * 6.28,
      pace: pickFloat(rng, 0.25, 0.55),
      size: pickFloat(rng, 0.022, 0.045),
    };
  });
  for (let i = 0; i < LURKERS.length * 2; i++) lights.setColorAt(WISPS + i, lit(i < 2 ? 0xffd84a : 0xb8f07a, 1.5));
  group.add(lights);
  const light = new THREE.Object3D();
  return (t: number) => {
    paths.forEach(({ x, y, z, phase, pace, size }, i) => {
      const a = t * pace + phase;
      light.position.set(x + Math.sin(a) * 1.1, y + Math.sin(a * 1.7) * 0.35, z + Math.cos(a * 0.8) * 0.8);
      light.scale.setScalar(size * (0.6 + 0.5 * Math.sin(t * 2.3 + phase)));
      light.updateMatrix();
      lights.setMatrixAt(i, light.matrix);
    });
    LURKERS.forEach(([arch, y, size], i) => {
      const open = 1 - smooth(0.93, 0.99, Math.sin(t * 0.8 + i * 2.2));
      for (const side of [0, 1]) {
        light.position.set(arch * ARCH_SPAN + (side - 0.5) * size * 3.1, y, -BRIDGE_DISTANCE - 2.5);
        light.scale.set(size, size * Math.max(0.04, open) * 0.8, 0.1);
        light.updateMatrix();
        lights.setMatrixAt(WISPS + i * 2 + side, light.matrix);
      }
    });
    lights.instanceMatrix.needsUpdate = true;
  };
}

/** Pointed hats for the swan and her cygnets. */
export function swanHats(group: THREE.Group, london: THREE.Group) {
  const birds: THREE.Object3D[] = [];
  london.traverse((part) => {
    if (part.name === 'swan' || part.name === 'cygnet') birds.push(part);
  });
  const felt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  felt.userData.surface = 'none';
  const hats = new THREE.InstancedMesh(
    modelled((kit) => {
      kit.shape(CONE, 'solid', 0x37307a, [0, 0, 0], [0.17, 0.02, 0.17]);
      kit.shape(CONE, 'solid', 0x37307a, [0, 0.005, 0], [0.09, 0.17, 0.09]);
      kit.shape(CONE, 'solid', 0x2c2668, [-0.018, 0.13, 0], [0.042, 0.17, 0.042], [0, 0, 0.55]);
      kit.shape(DRUM, 'solid', 0xe0b04c, [0, 0.012, 0], [0.093, 0.03, 0.093]);
    }),
    felt,
    birds.length
  );
  hats.name = 'swan-hats';
  hats.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  hats.frustumCulled = false;
  group.add(hats);
  const [frame, seat] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const crown = birds.map(({ name }) =>
    name === 'swan'
      ? new THREE.Matrix4()
          .makeRotationZ(-0.12)
          .scale(new THREE.Vector3(1.4, 1.5, 1.4))
          .setPosition(0.215, 0.858, 0)
      : new THREE.Matrix4()
          .makeRotationZ(-0.1)
          .scale(new THREE.Vector3(2, 2.1, 2))
          .setPosition(0.2, 0.575, 0)
  );
  return () => {
    birds.forEach((bird, i) => {
      const [, neck] = bird.children;
      bird.updateMatrix();
      neck.updateMatrix();
      frame.multiplyMatrices(bird.matrix, neck.matrix);
      hats.setMatrixAt(i, seat.multiplyMatrices(frame, crown[i]));
    });
    hats.instanceMatrix.needsUpdate = true;
  };
}
