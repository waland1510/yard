import * as THREE from 'three';
import { modelled } from '../modelled';
import type { Stage } from '../world-set';

/** Out of the bookshop's bay window, over the café and home again. */
const ROUTE = new THREE.CatmullRomCurve3(
  [
    [-8.65, 5.5, -15.1],
    [-7.4, 6, -13.2],
    [-4.4, 7.6, -11.8],
    [-0.6, 9.3, -12.2],
    [2, 11, -13.4],
    [0.4, 12.6, -14.6],
    [-3.6, 12.4, -13.4],
    [-7.2, 10.2, -12.2],
    [-8.9, 7.6, -13],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  true
);
const COVERS = [0x9c2f3a, 0x2f6a5a, 0xb07a2a, 0x3a4a8a, 0x7a3a7a, 0xc9a45a];

const board = () =>
  modelled((kit) => {
    kit.slab('solid', 0xffffff, [0.24, -0.03, 0], [0.48, 0.03, 0.66]);
    kit.slab('solid', 0xf0c860, [0.24, -0.047, 0.2], [0.36, 0.008, 0.03]);
    kit.slab('solid', 0xf0c860, [0.24, -0.047, -0.2], [0.36, 0.008, 0.03]);
  });
const pages = () =>
  modelled((kit) => {
    kit.slab('solid', 0xf6ecd2, [0.215, 0.01, 0], [0.42, 0.05, 0.6]);
    kit.slab('solid', 0xe4d3a8, [0.2, 0.05, 0], [0.38, 0.014, 0.58], [0, 0, 0.13]);
    for (let i = 0; i < 5; i++) kit.slab('solid', 0x9a8a72, [0.23, 0.037, -0.2 + i * 0.09], [0.28, 0.004, 0.022]);
  });

/** Books that fly like birds, in two drawing calls. */
export function flightOfBooks({ group, onTick }: Stage, count: number) {
  const cloth = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.75,
    emissive: 0x2a1a12,
    emissiveIntensity: 0.6,
  });
  const paper = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    emissive: 0x6a5838,
    emissiveIntensity: 0.45,
  });
  const [covers, leaves] = [
    new THREE.InstancedMesh(board(), cloth, count * 2),
    new THREE.InstancedMesh(pages(), paper, count * 2),
  ];
  for (const flock of [covers, leaves]) {
    flock.name = 'flying-books';
    flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flock.frustumCulled = false;
    group.add(flock);
  }
  for (let i = 0; i < count * 2; i++) covers.setColorAt(i, new THREE.Color(COVERS[Math.floor(i / 2) % COVERS.length]));
  const [book, half] = [new THREE.Object3D(), new THREE.Object3D()];
  book.add(half);
  const [here, ahead] = [new THREE.Vector3(), new THREE.Vector3()];
  onTick((t) => {
    for (let i = 0; i < count; i++) {
      const along = (((i + 0.35 * Math.sin(i * 5.1)) / count + t * 0.017) % 1) as number;
      ROUTE.getPoint(along, here);
      ROUTE.getPoint((along + 0.01) % 1, ahead);
      const near = Math.min(1, Math.min(along, 1 - along) * 14 + 0.25);
      const beat = t * (5.2 + (i % 3) * 0.8) + i * 1.9;
      here.x += Math.sin(i * 2.3) * 0.5 * near;
      here.y += (Math.sin(i * 3.7) * 0.5 + 0.12 * Math.sin(beat - 1)) * near;
      book.position.copy(here);
      const level = Math.hypot(ahead.x - here.x, ahead.z - here.z);
      book.rotation.set(
        THREE.MathUtils.clamp((here.y - ahead.y) / Math.max(0.2, level), -0.5, 0.5) + 0.35,
        Math.atan2(ahead.x - here.x, ahead.z - here.z),
        0.2 * Math.sin(t * 0.8 + i),
        'YXZ'
      );
      book.scale.setScalar(1.35 * near);
      for (const side of [0, 1]) {
        half.rotation.set(0, side * Math.PI, 0.22 + 0.62 * Math.sin(beat));
        book.updateMatrixWorld(true);
        covers.setMatrixAt(i * 2 + side, half.matrixWorld);
        leaves.setMatrixAt(i * 2 + side, half.matrixWorld);
      }
    }
    covers.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
  });
}
