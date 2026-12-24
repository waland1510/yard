import * as THREE from 'three';

/** A square of level ground around the origin, and which of its cells the sun does not reach. */
interface Shade {
  side: number;
  cell: number;
  dark: Uint8Array;
}

export function sunlitGround(reach: number, cell: number): Shade {
  const side = Math.round((reach * 2) / cell);
  return { side, cell, dark: new Uint8Array(side * side) };
}

function fill({ side, dark }: Shade, x: readonly number[], z: readonly number[]) {
  const top = Math.max(0, Math.ceil(Math.min(...z) - 0.5));
  const bottom = Math.min(side - 1, Math.floor(Math.max(...z) - 0.5));
  for (let row = top; row <= bottom; row++) {
    const level = row + 0.5;
    let [from, to] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (let i = 0; i < 3; i++) {
      const k = (i + 1) % 3;
      if (z[i] > level === z[k] > level) continue;
      const at = x[i] + ((level - z[i]) / (z[k] - z[i])) * (x[k] - x[i]);
      from = Math.min(from, at);
      to = Math.max(to, at);
    }
    const [first, last] = [Math.max(0, Math.ceil(from - 0.5)), Math.min(side - 1, Math.floor(to - 0.5))];
    if (first <= last) dark.fill(1, row * side + first, row * side + last + 1);
  }
}

/** Like the renderer, it lets the light through a surface that faces the sun. What lies below the ground is left out. */
export function throwShade(shade: Shade, mesh: THREE.Mesh, sun: THREE.Vector3): void {
  const { position } = mesh.geometry.toNonIndexed().attributes;
  const corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < position.count; i += 3) {
    corners.forEach((corner, k) => {
      corner.fromBufferAttribute(position, i + k).applyMatrix4(mesh.matrixWorld);
    });
    if (corners.every(({ y }) => y <= 0)) continue;
    const x = corners.map((corner) => (corner.x - (corner.y * sun.x) / sun.y) / shade.cell + shade.side / 2);
    const z = corners.map((corner) => (corner.z - (corner.y * sun.z) / sun.y) / shade.cell + shade.side / 2);
    const facesSun = (x[1] - x[0]) * (z[2] - z[0]) < (z[1] - z[0]) * (x[2] - x[0]);
    if (!facesSun) fill(shade, x, z);
  }
}
