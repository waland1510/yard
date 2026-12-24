import * as THREE from 'three';
import { Growth, taper, v3 } from '../growth';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { makeRng, pickFloat, pickFrom } from '../rng';
import type { Layer, Point, Shade, StreetKit } from '../street-kit';

const PLAIN = new THREE.Color(1, 1, 1);

/** A limb that may bend, narrow or widen: sleeves, horns of hats, moustaches. */
export function sleeve(
  kit: StreetKit,
  layer: Layer,
  colour: Shade,
  points: readonly Point[],
  [from, to]: readonly [number, number],
  { steps = 8, sides = 8 } = {}
) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => v3(x, y, z)));
  const grown = new Growth();
  grown.limb(curve.getSpacedPoints(steps), taper(from, to, steps), { sides, tone: PLAIN });
  kit.shape(grown.geometry(), layer, colour, [0, 0, 0], [1, 1, 1]);
}

/** The brim is two units across and lies on y = 0. */
export function pointedHat(kit: StreetKit, layer: Layer, cloth: Shade, band: Shade, sides = 14) {
  const brim = lathed(
    [
      [0.5, 0.02],
      [0.94, -0.04],
      [1, 0.03],
      [0.52, 0.12],
    ],
    sides
  );
  kit.shape(brim, layer, cloth, [0, 0, 0], [1, 1, 1]);
  sleeve(
    kit,
    layer,
    cloth,
    [
      [0, 0.04, 0],
      [0.02, 0.7, 0],
      [0.14, 1.3, 0],
      [0.52, 1.66, 0.04],
    ],
    [0.56, 0.05],
    { sides }
  );
  const ribbon = lathed(
    [
      [0.575, 0.08],
      [0.535, 0.3],
    ],
    sides
  );
  kit.shape(ribbon, layer, band, [0, 0, 0], [1, 1, 1]);
}

const CLOTHS = [0x6a3fb0, 0x1f7a68, 0xa32a44, 0x3350b8, 0xb06a1c];

/** Hats that have left the shop by the upstairs window and go round over its roof like rooks. */
export function looseHats(group: THREE.Group, [x, y, z]: Point, count: number) {
  const hat = modelled((kit) => pointedHat(kit, 'solid', 0xffffff, 0xffd070, 10));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 });
  material.emissive.set(0x2c2040);
  const flock = new THREE.InstancedMesh(hat, material, count);
  flock.name = 'loose-hats';
  flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  flock.frustumCulled = false;
  const rng = makeRng(913);
  const flights = Array.from({ length: count }, (_, i) => {
    flock.setColorAt(i, new THREE.Color(pickFrom(rng, CLOTHS)).multiplyScalar(1.5));
    return { from: (i / count) * 6.28 + rng() * 0.5, far: pickFloat(rng, 2.2, 4.2), high: pickFloat(rng, -1.2, 1.6) };
  });
  group.add(flock);
  const one = new THREE.Object3D();
  return (t: number) => {
    flights.forEach(({ from, far, high }, i) => {
      const angle = from + t * 0.42;
      const flap = Math.sin(t * 7 + i * 1.7);
      one.position.set(
        x + Math.cos(angle) * far * 1.25,
        y + high + Math.sin(angle * 2 + i) * 0.5 + flap * 0.07,
        z + Math.sin(angle) * far
      );
      one.rotation.set(0.25 + flap * 0.1, -angle, Math.sin(t * 1.4 + i) * 0.3, 'YXZ');
      one.scale.set(0.62 * (1 + flap * 0.12), 0.62 * (1 - flap * 0.14), 0.62);
      one.updateMatrix();
      flock.setMatrixAt(i, one.matrix);
    });
    flock.instanceMatrix.needsUpdate = true;
  };
}
