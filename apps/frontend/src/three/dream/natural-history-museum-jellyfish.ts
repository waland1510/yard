import * as THREE from 'three';
import { modelled } from '../modelled';
import { makeRng, pickFloat, pickFrom } from '../rng';
import { swept } from '../stagecraft/natural-history-museum-bones';
import { lit } from '../street-kit';
import type { Stage } from '../world-set';

const jellyShape = (fine: boolean) =>
  modelled((kit) => {
    const bell = new THREE.SphereGeometry(1, fine ? 18 : 10, fine ? 8 : 5, 0, Math.PI * 2, 0, Math.PI / 2);
    kit.shape(bell, 'solid', 0xffffff, [0, 0, 0], [0.62, 0.5, 0.62]);
    kit.shape(bell, 'solid', 0xc8b0c8, [0, 0, 0], [0.6, -0.12, 0.6]);
    bell.dispose();
    const frills = fine ? 10 : 6;
    for (let i = 0; i < frills; i++) {
      const a = (i / frills) * Math.PI * 2;
      const [s, c] = [Math.sin(a), Math.cos(a)];
      kit.ball('solid', 0xffffff, [s * 0.6, -0.02, c * 0.6], [0.1, 0.07, 0.1]);
      const long = i % 2 ? 1.1 : 0.75;
      const strand = swept(
        [
          [s * 0.45, 0, c * 0.45],
          [s * 0.52, -long * 0.4, c * 0.38],
          [s * 0.36, -long * 0.7, c * 0.46],
          [s * 0.42, -long, c * 0.36],
        ],
        (t) => 0.035 * (1 - t * 0.7),
        4,
        fine ? 9 : 5
      );
      kit.shape(strand, 'solid', 0xffe9f4, [0, 0, 0], [1, 1, 1]);
      strand.dispose();
    }
  });

export function jellyfish({ group, fine, rng, onTick }: Stage) {
  const own = makeRng(Math.floor(rng() * 1e6));
  const spots = Array.from({ length: fine ? 18 : 10 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * pickFloat(own, 3.4, 8.6),
    y: pickFloat(own, 10.4, 13.6),
    z: -7.5 - i * (fine ? 1.35 : 2.4),
    size: pickFloat(own, 0.8, 1.3),
    at: own() * 6,
    tint: pickFrom(own, [0xff9ccb, 0xffc6e2, 0xa9ece0, 0xd4bcff, 0xffdf9c]),
  }));
  const paper = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const mesh = new THREE.InstancedMesh(jellyShape(fine), paper, spots.length);
  mesh.name = 'jellyfish-lamps';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  spots.forEach(({ tint }, i) => {
    mesh.setColorAt(i, lit(tint, 1.12));
  });
  group.add(mesh);
  const place = new THREE.Matrix4();
  onTick((t) => {
    spots.forEach(({ x, y, z, size, at }, i) => {
      const beat = Math.sin(t * 1.5 + at);
      place.makeScale(size * (1 + beat * 0.07), size * (1 - beat * 0.1), size * (1 + beat * 0.07));
      mesh.setMatrixAt(i, place.setPosition(x, y - (Math.abs(x) / 8.6) ** 2 + Math.sin(t * 0.75 + at - 0.6) * 0.3, z));
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
}
