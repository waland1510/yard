import * as THREE from 'three';
import { darker, WHOLE } from './court-kit';
import { DRUM } from './front-shapes';
import { modelled } from './modelled';
import { limb } from './stagecraft/bank-limb';
import type { Layer, Point, StreetKit } from './street-kit';
import { spun } from './wizard-lathe';

const TWIGS = spun(
  [
    [0, 0.05],
    [0.074, 0.045],
    [0.088, 0.13],
    [0.08, 0.26],
    [0.05, 0.4],
    [0.032, 0.48],
    [0.024, 0.55],
  ],
  9
);
const KNOT = new THREE.SphereGeometry(1, 8, 5);

export interface Besom {
  wood: number;
  straw: number;
  tie: number;
}

const cut = new Map<string, THREE.BufferGeometry>();

export function besom({ wood, straw, tie }: Besom, twigs = 15): THREE.BufferGeometry {
  const key = `${wood} ${straw} ${tie} ${twigs}`;
  const known = cut.get(key);
  if (known) return known;
  const made = modelled((kit) => {
    const handle = limb(
      [
        [0, 0.44, 0, 0.02],
        [0.012, 0.75, 0.006, 0.019],
        [-0.014, 1.05, -0.006, 0.0165],
        [0.01, 1.36, 0.004, 0.0165],
        [0, 1.6, 0, 0.0185],
      ],
      twigs > 9 ? { sides: 7, steps: 12 } : { sides: 4, steps: 6 }
    );
    kit.shape(handle, 'solid', wood, [0, 0, 0], WHOLE);
    handle.dispose();
    kit.shape(KNOT, 'solid', darker(wood, 0.8), [0, 1.605, 0], [0.024, 0.02, 0.024]);
    if (twigs > 9) kit.shape(KNOT, 'solid', darker(wood, 0.72), [-0.02, 1.02, 0.004], [0.012, 0.018, 0.012]);
    kit.shape(TWIGS, 'solid', darker(straw, 0.78), [0, 0, 0], WHOLE);
    for (let i = 0; i < twigs; i++) {
      const [turn, out] = [i * 2.4, 0.078 + ((i * 7) % 5) * 0.011];
      const [dx, dz] = [Math.cos(turn), Math.sin(turn)];
      const waist: Point = [dx * 0.087, 0.2, dz * 0.087];
      const tone = darker(straw, 0.72 + ((i * 5) % 6) * 0.12);
      kit.rod('solid', tone, [dx * out * 1.2, ((i * 3) % 4) * 0.022, dz * out * 1.2], waist, 0.0065);
      kit.rod('solid', tone, waist, [dx * 0.033, 0.48, dz * 0.033], 0.006);
    }
    for (const [y, r] of [
      [0.375, 0.064],
      [0.425, 0.051],
      [0.468, 0.041],
    ])
      kit.shape(DRUM, 'solid', tie, [0, y, 0], [r, 0.02, r]);
  });
  cut.set(key, made);
  return made;
}

const UP = new THREE.Vector3(0, 1, 0);

export function lay(
  kit: StreetKit,
  shape: THREE.BufferGeometry,
  foot: Point,
  head: Point,
  spin = 0,
  layer: Layer = 'solid'
) {
  const way = new THREE.Vector3(...head).sub(new THREE.Vector3(...foot));
  const size = way.length() / 1.62;
  const turn = new THREE.Quaternion().setFromUnitVectors(UP, way.normalize());
  turn.multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
  kit.within(new THREE.Matrix4().compose(new THREE.Vector3(...foot), turn, new THREE.Vector3(size, size, size)), () =>
    kit.shape(shape, layer, 0xffffff, [0, 0, 0], WHOLE)
  );
}
