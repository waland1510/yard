import type * as THREE from 'three';
import { Color } from 'three';
import { MeshBatch } from '../mesh-batch';

const WHITE = new Color(0xffffff);

export class Panels {
  readonly geometry: THREE.BufferGeometry;

  constructor(
    private readonly leaf: THREE.BufferGeometry,
    places: readonly THREE.Matrix4[]
  ) {
    const batch = new MeshBatch();
    for (const place of places) batch.add(leaf, place, WHITE);
    this.geometry = batch.geometry();
  }

  /** `place` has to mirror the leaf or not, as the first one did: its faces keep their winding. */
  move(which: number, place: THREE.Matrix4) {
    const [from, to] = [this.leaf.attributes, this.geometry.attributes];
    const count = from.position.count;
    const [m0, m1, m2, , m4, m5, m6, , m8, m9, m10, , m12, m13, m14] = place.elements;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = [from.position.getX(i), from.position.getY(i), from.position.getZ(i)];
      const [a, b, c] = [from.normal.getX(i), from.normal.getY(i), from.normal.getZ(i)];
      const at = which * count + i;
      to.position.setXYZ(
        at,
        m0 * x + m4 * y + m8 * z + m12,
        m1 * x + m5 * y + m9 * z + m13,
        m2 * x + m6 * y + m10 * z + m14
      );
      to.normal.setXYZ(at, m0 * a + m4 * b + m8 * c, m1 * a + m5 * b + m9 * c, m2 * a + m6 * b + m10 * c);
    }
    to.position.needsUpdate = true;
    to.normal.needsUpdate = true;
  }
}
