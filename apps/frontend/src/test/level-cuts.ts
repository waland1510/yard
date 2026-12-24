import * as THREE from 'three';

export type Spot = readonly [x: number, z: number];

export function levelCuts(
  group: THREE.Group,
  heights: readonly number[],
  chosen: (part: THREE.Mesh) => boolean
): (readonly [Spot, Spot])[] {
  group.updateMatrixWorld(true);
  const cuts: (readonly [Spot, Spot])[] = [];
  const [place, copy] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  group.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || !chosen(part)) return;
    const { index, attributes } = part.geometry as THREE.BufferGeometry;
    const copies = part instanceof THREE.InstancedMesh ? part.count : 1;
    for (let n = 0; n < copies; n++) {
      place.copy(part.matrixWorld);
      if (part instanceof THREE.InstancedMesh) {
        part.getMatrixAt(n, copy);
        place.multiply(copy);
      }
      for (let i = 0; i < (index?.count ?? attributes.position.count); i += 3) {
        for (const [k, corner] of corners.entries())
          corner.fromBufferAttribute(attributes.position, index?.getX(i + k) ?? i + k).applyMatrix4(place);
        for (const height of heights) {
          const ends = corners.flatMap((a, k): Spot[] => {
            const b = corners[(k + 1) % 3];
            if (a.y > height === b.y > height) return [];
            const t = (height - a.y) / (b.y - a.y);
            return [[a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t]];
          });
          if (ends.length === 2) cuts.push([ends[0], ends[1]]);
        }
      }
    }
  });
  return cuts;
}
