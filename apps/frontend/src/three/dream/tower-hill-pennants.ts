import * as THREE from 'three';
import { markRestless } from '../mesh-flags';

export interface Pennant {
  at: readonly [x: number, y: number, z: number];
  long: number;
  colours: readonly [number, number];
}

const STEPS = 12;

/** Long swallow-free pennants that fly from their poles, all of them in one drawing call. */
export function pennants(group: THREE.Group, flags: readonly Pennant[]) {
  const corners = flags.length * (STEPS + 1) * 2;
  const position = new THREE.BufferAttribute(new Float32Array(corners * 3), 3);
  const tones: number[] = [];
  const index: number[] = [];
  flags.forEach(({ colours }, f) => {
    const [near, far] = colours.map((colour) => new THREE.Color(colour));
    for (let i = 0; i <= STEPS; i++) {
      const { r, g, b } = i % 4 < 2 ? near : far;
      tones.push(r, g, b, r, g, b);
      if (i === STEPS) continue;
      const a = (f * (STEPS + 1) + i) * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  const silk = new THREE.BufferGeometry();
  silk.setAttribute('position', position);
  silk.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  silk.setIndex(index);
  const cloth = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    flatShading: true,
    roughness: 0.6,
  });
  cloth.userData.surface = 'none';
  const mesh = new THREE.Mesh(silk, cloth);
  mesh.name = 'castle-pennants';
  mesh.frustumCulled = false;
  markRestless(mesh);
  group.add(mesh);
  return (t: number) => {
    let corner = 0;
    flags.forEach(({ at: [x, y, z], long }, f) => {
      for (let i = 0; i <= STEPS; i++) {
        const out = i / STEPS;
        const wave = out * 8.5 - t * 4.2 + f * 1.9;
        const [along, side] = [out * long, Math.sin(wave) * long * 0.085 * out];
        const sag = Math.sin(wave * 0.6 + 1) * long * 0.05 * out - out * out * long * 0.12;
        const half = long * 0.13 * (1 - out) + 0.02;
        for (const edge of [half, -half])
          position.setXYZ(corner++, x + along * 0.94 - side * 0.3, y + sag + edge, z + side + along * 0.3);
      }
    });
    position.needsUpdate = true;
  };
}
