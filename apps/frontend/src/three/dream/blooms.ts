import * as THREE from 'three';
import type { Layer, Point, Shade, StreetKit } from '../street-kit';
import { ROSE as OPEN_ROSE } from './st-pauls-roses';

const BEAD = new THREE.IcosahedronGeometry(1, 0);
BEAD.setAttribute('normal', BEAD.attributes.position.clone());

export function bead(kit: StreetKit, layer: Layer, colour: Shade, at: Point, size: number, spin = 0) {
  kit.shape(BEAD, layer, colour, at, [size, size, size], [spin, spin * 2, 0]);
}

const FULL_ROSE = (() => {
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
const LIGHT_ROSE = OPEN_ROSE.clone()
  .rotateX(-Math.PI / 2)
  .scale(2, 2, 2);

const UP = new THREE.Vector3(0, 1, 0);
const [aim, twist, tilt] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler()];

interface Bloom {
  spin?: number;
  light?: boolean;
}

export function rose(
  kit: StreetKit,
  colour: Shade,
  at: Point,
  way: Point,
  size: number,
  { spin = 0, light = !kit.fine }: Bloom = {}
) {
  aim.setFromUnitVectors(UP, new THREE.Vector3(...way).normalize()).multiply(twist.setFromAxisAngle(UP, spin));
  tilt.setFromQuaternion(aim);
  kit.shape(light ? LIGHT_ROSE : FULL_ROSE, 'trim', colour, at, [size, size, size], [tilt.x, tilt.y, tilt.z]);
}
