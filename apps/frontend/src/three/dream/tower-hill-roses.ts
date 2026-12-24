import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { pickFloat, pickFrom } from '../rng';
import type { Point, StreetKit } from '../street-kit';

const ROSES = [0xff5fa8, 0xffa9cf, 0xfff1f6, 0xf0388c, 0xffc9dc];
const LEAF = 0x7cc796;

/** A full rose looking up along y: petals that wind round a tight middle. */
const ROSE = (() => {
  const bloom = new THREE.SphereGeometry(1, 20, 9, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const { position } = bloom.attributes;
  const petal = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    petal.fromBufferAttribute(position, i);
    const [around, out] = [Math.atan2(petal.z, petal.x), Math.hypot(petal.x, petal.z)];
    const turn = (around / (Math.PI * 2)) * 2 + out * 2.6;
    const fold = turn - Math.floor(turn);
    petal.multiplyScalar(0.74 + 0.3 * fold);
    petal.y -= Math.max(0, 0.32 - out) * 0.7;
    position.setXYZ(i, petal.x, petal.y, petal.z);
  }
  bloom.computeVertexNormals();
  return bloom;
})();

const UP = new THREE.Vector3(0, 1, 0);
const aim = new THREE.Quaternion();
const tilt = new THREE.Euler();

/** `way` is where the flower looks. */
export function rose(kit: StreetKit, rng: () => number, [x, y, z]: Point, way: Point, size: number) {
  const [colour, spin] = [pickFrom(rng, ROSES), rng() * 6];
  if (!kit.fine) return kit.bud('trim', colour, [x, y, z], size, spin);
  tilt.setFromQuaternion(aim.setFromUnitVectors(UP, new THREE.Vector3(...way).normalize()));
  kit.shape(ROSE, 'trim', colour, [x, y, z], [size, size, size], [tilt.x, tilt.y, tilt.z]);
}

/** Over the gate, from one foot of the arch to the other. */
export function roseArch(kit: StreetKit, rng: () => number, middle: number, reach: number, z: number) {
  for (let i = 0; i <= 26; i++) {
    const angle = Math.PI * (i / 26);
    const [jitter, size] = [pickFloat(rng, -0.12, 0.12), pickFloat(rng, 0.2, 0.31)];
    const [x, y] = [Math.cos(angle), Math.sin(angle)];
    rose(kit, rng, [x * (reach + 0.2 + jitter), middle + y * (reach + jitter), z], [x * 0.5, y * 0.4, 1], size);
    if (i % 2) kit.ball('trim', LEAF, [x * (reach + 0.44), middle + y * (reach + 0.2), z - 0.08], [0.2, 0.2, 0.06]);
  }
}

export function bouquet(kit: StreetKit, rng: () => number, [x, y, z]: Point) {
  for (let i = 0; i < 13; i++) {
    const [turn, up] = [i * 2.4, i / 12];
    const out = Math.cos(up * 1.4);
    const way: Point = [Math.cos(turn) * out, 0.35 + up, Math.sin(turn) * out];
    rose(kit, rng, [x + way[0] * 0.36, y + 0.12 + up * 0.5, z + way[2] * 0.36], way, pickFloat(rng, 0.17, 0.24));
  }
  for (let i = 0; i < 9; i++) {
    const turn = i * 0.7;
    const [out, aside] = [Math.cos(turn), Math.sin(turn)];
    kit.shape(
      CONE,
      'trim',
      i % 2 ? LEAF : 0x5fb380,
      [x + out * 0.36, y + 0.08, z + aside * 0.36],
      [0.13, 0.36, 0.13],
      [aside * 1.9, 0, out * -1.9]
    );
  }
}
