import * as THREE from 'three';
import { markRestless } from '../mesh-flags';
import type { Point } from '../street-kit';
import { solidly } from '../throng';
import { enamel } from './trafalgar-square-tin';
import { elephant, rooster, snail } from './trafalgar-square-toys';
import { wheel, windingKey } from './trafalgar-square-wheels';

const TRACK = { z: -23.5, wide: 13.1, deep: 10.8 };
const PACE = 1.35;
const WHEEL = 0.55;
const FLOOR = 0.075;
const STEPS = 360;

const TOYS = [
  { draw: rooster, axles: [1.1, -1.7], track: 0.86, key: [-0.86, 2.5, -0.05] },
  { draw: elephant, axles: [0.95, -1.25], track: 0.98, key: [-1.12, 2.25, -0.95] },
  { draw: snail, axles: [1.2, -1.7], track: 0.86, key: [-0.76, 1.12, 0.55] },
] as const satisfies readonly {
  draw: (fine: boolean) => THREE.BufferGeometry;
  axles: readonly [number, number];
  track: number;
  key: Point;
}[];

/** How far round the oval each angle is, so that nobody speeds up in the bends. */
function lapTable() {
  const gone = new Float32Array(STEPS + 1);
  for (let i = 1; i <= STEPS; i++) {
    const turn = ((i - 0.5) / STEPS) * Math.PI * 2;
    const step = Math.hypot(TRACK.wide * Math.cos(turn), TRACK.deep * Math.sin(turn)) * ((Math.PI * 2) / STEPS);
    gone[i] = gone[i - 1] + step;
  }
  return gone;
}

export function parade(group: THREE.Group, fine: boolean) {
  const paint = enamel();
  const laps = lapTable();
  const lap = laps[STEPS];
  const toys = TOYS.map(({ draw }, i) => {
    const mesh = new THREE.Mesh(draw(fine), paint);
    mesh.name = `tin-toy-${i}`;
    mesh.castShadow = fine;
    mesh.rotation.order = 'YXZ';
    markRestless(mesh);
    group.add(mesh);
    return mesh;
  });
  const copies = (shape: THREE.BufferGeometry, name: string, count: number) => {
    const mesh = new THREE.InstancedMesh(shape, paint, count);
    mesh.name = name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const wheels = copies(wheel(fine), 'tin-wheels', TOYS.length * 4);
  const keys = copies(windingKey(fine), 'winding-keys', TOYS.length);
  const inTheWay = solidly(
    group,
    toys.map((of) => ({ of, at: [1.5, 0, -1.6].map((z) => [0, 0, z] as const), wide: 1.05, tall: 3 }))
  );
  const part = new THREE.Object3D();
  const place = new THREE.Matrix4();

  function angleAfter(way: number) {
    let [low, high] = [0, STEPS];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (laps[middle] > way) high = middle;
      else low = middle;
    }
    return ((low + (way - laps[low]) / (laps[high] - laps[low])) / STEPS) * Math.PI * 2;
  }

  return (t: number) => {
    const gone = t * PACE;
    for (let i = 0; i < toys.length; i++) {
      const toy = toys[i];
      const { axles, track, key } = TOYS[i];
      const turn = angleAfter((gone + lap * (0.985 - i / toys.length + 1)) % lap);
      const [ahead, across] = [Math.cos(turn) * TRACK.wide, -Math.sin(turn) * TRACK.deep];
      toy.position.set(
        Math.sin(turn) * TRACK.wide,
        FLOOR + 0.03 * Math.abs(Math.sin(gone * 1.7 + i)),
        TRACK.z + Math.cos(turn) * TRACK.deep
      );
      toy.rotation.set(0.012 * Math.sin(gone * 3.4 + i), Math.atan2(ahead, across), 0.022 * Math.sin(gone * 1.7 + i));
      toy.updateMatrix();
      for (let k = 0; k < 4; k++) {
        part.position.set((k & 1 ? 1 : -1) * track, WHEEL, axles[k >> 1]);
        part.rotation.set(gone / WHEEL + k, 0, 0);
        part.updateMatrix();
        wheels.setMatrixAt(i * 4 + k, place.multiplyMatrices(toy.matrix, part.matrix));
      }
      part.position.set(key[0], key[1], key[2]);
      part.rotation.set(-t * 1.5 - i, 0, 0);
      part.updateMatrix();
      keys.setMatrixAt(i, place.multiplyMatrices(toy.matrix, part.matrix));
    }
    inTheWay();
    wheels.instanceMatrix.needsUpdate = true;
    keys.instanceMatrix.needsUpdate = true;
  };
}
