import * as THREE from 'three';
import { vi } from 'vitest';
import { RESTS } from '../three/figure-bones';
import { Figures } from '../three/street-figures';

interface Corner {
  at: THREE.Vector3;
  bone: number;
}

function placed(blend: THREE.Matrix4, strongest: THREE.Matrix4, at: THREE.Vector3, core: THREE.Vector3) {
  const size = new THREE.Vector3().setFromMatrixScale(strongest);
  const [a, b, c] = [0, 1, 2].map((i) =>
    new THREE.Vector3().setFromMatrixColumn(blend, i).divideScalar(size.getComponent(i))
  );
  const cofactors = [b.clone().cross(c), c.clone().cross(a), a.clone().cross(b)];
  const narrowed = Math.sqrt(a.dot(cofactors[0]));
  const [left, up, front] = [a, b, c].map((axis, i) =>
    axis.addScaledVector(cofactors[i], 1 / narrowed).divideScalar(1 + narrowed)
  );
  const turn = new THREE.Matrix4().makeBasis(left, up, front);
  return at.sub(core).multiply(size).applyMatrix4(turn).add(core.applyMatrix4(blend));
}

/** Call it before anybody is posed. Must do the same sums as the shader in figure-cloth.ts. */
export function watchBodies() {
  const bones = new Map<number, THREE.Matrix4[]>();
  const roots = new Map<number, THREE.Matrix4>();
  vi.spyOn(Figures.prototype, 'bone').mockImplementation(
    ({ row }, bone, [x, y, z], [left, up, front], rest = RESTS[bone]) => {
      const line = (i: 0 | 1 | 2, to: number) =>
        [left[i], up[i], front[i], to - left[i] * rest[0] - up[i] * rest[1] - front[i] * rest[2]] as const;
      const pose = bones.get(row) ?? [];
      pose[bone] = new THREE.Matrix4().set(...line(0, x), ...line(1, y), ...line(2, z), 0, 0, 0, 1);
      bones.set(row, pose);
    }
  );
  vi.spyOn(Figures.prototype, 'root').mockImplementation(({ row }, x, y, z, sin, cos, size) => {
    const [s, c] = [sin * size, cos * size];
    roots.set(row, new THREE.Matrix4().set(c, 0, s, x, 0, size, 0, y, -s, 0, c, z, 0, 0, 0, 1));
  });

  return (who: number, body: THREE.BufferGeometry): Corner[] => {
    const { position, bones: which, pulls, core } = body.attributes;
    const [pose, root] = [bones.get(who), roots.get(who)];
    if (!pose || !root) return [];
    return Array.from({ length: position.count }, (_, i) => {
      const blend = new THREE.Matrix4().multiplyScalar(0);
      const { elements } = blend;
      const total = [0, 1, 2, 3].reduce((sum, k) => sum + pulls.getComponent(i, k), 0);
      let [bone, strongest] = [0, 0];
      for (let k = 0; k < 4; k++) {
        const pull = pulls.getComponent(i, k);
        if (pull === 0) continue;
        const next = which.getComponent(i, k);
        pose[next].elements.forEach((value, at) => {
          elements[at] += (value * pull) / total;
        });
        if (pull > strongest) [bone, strongest] = [next, pull];
      }
      const middle = new THREE.Vector3(core.getX(i), position.getY(i), core.getY(i));
      const corner = new THREE.Vector3().fromBufferAttribute(position, i);
      return { at: placed(blend, pose[bone], corner, middle).applyMatrix4(root), bone };
    });
  };
}
