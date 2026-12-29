import * as THREE from 'three';
import type { Point } from './street-kit';

export function wingSkin(root: Point, a: Point, b: Point) {
  const [rows, columns] = [4, 4];
  const [from, one, two] = [root, a, b].map((at) => new THREE.Vector3(...at));
  const across = one.clone().sub(from).cross(two.clone().sub(from)).normalize();
  const [spots, tones, faces]: number[][] = [[], [], []];
  for (const side of [1, -1]) {
    const first = spots.length / 3;
    for (let r = 0; r <= rows; r++)
      for (let c = 0; c <= columns; c++) {
        const [out, turn] = [r / rows, c / columns];
        const slack = Math.sin(turn * Math.PI);
        const spot = one
          .clone()
          .lerp(two, turn)
          .sub(from)
          .multiplyScalar(out * (1 - 0.26 * slack * out))
          .add(from)
          .addScaledVector(across, side * 0.004 - 0.05 * slack * out);
        spots.push(...spot.toArray());
        const tone = 0.62 + 0.3 * out + (side > 0 ? 0.1 : 0) - 0.12 * slack;
        tones.push(tone, tone, tone);
        if (r === rows || c === columns) continue;
        const i = first + r * (columns + 1) + c;
        const [j, k, l] = [i + 1, i + columns + 1, i + columns + 2];
        if (side > 0) faces.push(i, k, j, j, k, l);
        else faces.push(i, j, k, j, l, k);
      }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(faces);
  made.computeVertexNormals();
  return made;
}
