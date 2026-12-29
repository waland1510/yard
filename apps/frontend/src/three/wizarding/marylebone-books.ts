import * as THREE from 'three';
import { beatOf, bookFlock } from '../wizard-books';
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

export function flightOfBooks({ group, onTick }: Stage, count: number) {
  const [here, ahead] = [new THREE.Vector3(), new THREE.Vector3()];
  onTick(
    bookFlock(group, count, COVERS, (t, i, book) => {
      const along = (((i + 0.35 * Math.sin(i * 5.1)) / count + t * 0.017) % 1) as number;
      ROUTE.getPoint(along, here);
      ROUTE.getPoint((along + 0.01) % 1, ahead);
      const near = Math.min(1, Math.min(along, 1 - along) * 14 + 0.25);
      here.x += Math.sin(i * 2.3) * 0.5 * near;
      here.y += (Math.sin(i * 3.7) * 0.5 + 0.12 * Math.sin(beatOf(t, i) - 1)) * near;
      book.position.copy(here);
      const level = Math.hypot(ahead.x - here.x, ahead.z - here.z);
      book.rotation.set(
        THREE.MathUtils.clamp((here.y - ahead.y) / Math.max(0.2, level), -0.5, 0.5) + 0.35,
        Math.atan2(ahead.x - here.x, ahead.z - here.z),
        0.2 * Math.sin(t * 0.8 + i),
        'YXZ'
      );
      book.scale.setScalar(1.25 * near);
    })
  );
}
