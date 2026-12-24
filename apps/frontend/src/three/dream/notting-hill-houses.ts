import * as THREE from 'three';
import { rowOf, TERRACE } from '../portobello-row';
import { type Shade, type StreetKit, shade, tinted } from '../street-kit';
import type { Stage } from '../world-set';

const FACE = -19.64;
const FLAVOURS = [
  0xffb3cd, 0xfff0bd, 0xb6ead8, 0xc9b8f2, 0xffcba4, 0xa9dcf5, 0xff9fc2, 0xfff0bd, 0xa8e8cf, 0xc3b2f0, 0xffc79c,
  0xb0e0f6, 0xffb3cd,
];
const ICING = [0xffffff, 0xff7db8, 0xffffff, 0xfff6e4, 0xffffff, 0xff9ac8, 0xfffaf4];

const HOUSES = (() => {
  const middles = rowOf(TERRACE.map(({ width }) => width));
  return TERRACE.map(({ width, floors }, i) => ({
    x: middles[i],
    width,
    top: 0.079 + floors[0] + floors[1] + floors[2],
    flavour: FLAVOURS[i],
  }));
})();

/** The plain tier's houses are wider and fewer. */
const PLAIN_HOUSES = Array.from({ length: 9 }, (_, i) => ({
  x: (i - 4) * 7.431,
  width: 7.431,
  top: 10.64 + (i % 2) * 0.51,
  flavour: FLAVOURS[(i + 2) % FLAVOURS.length],
}));

const flavourAt = (x: number, houses: typeof HOUSES) =>
  houses.find((house) => Math.abs(x - house.x) <= house.width / 2)?.flavour ?? FLAVOURS[0];

/** Keeps the painted shadows of the wall and changes only what it tastes of. */
export function iceCreamHouses({ london, fine }: Stage) {
  const taste = new THREE.Color();
  if (!fine) {
    const at = new THREE.Matrix4();
    london.traverse((part) => {
      if (!(part instanceof THREE.InstancedMesh && part.material instanceof THREE.MeshStandardMaterial)) return;
      part.getMatrixAt(0, at);
      const { elements } = at;
      if (elements[5] < 9 || Math.abs(elements[0] - 7.431) > 0.01) return;
      taste.set(flavourAt(elements[12], PLAIN_HOUSES));
      part.material.color.copy(taste);
      part.material.emissive.copy(taste);
    });
    return;
  }
  for (const mesh of london.children) {
    if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.InstancedMesh || mesh.name !== '') continue;
    const { material, geometry }: { material: THREE.Material; geometry: THREE.BufferGeometry } = mesh;
    const { color, position } = geometry.attributes;
    if (!(material instanceof THREE.MeshStandardMaterial && material.map && color && position)) continue;
    const { index } = geometry;
    const done = new Set<number>();
    for (let i = 0; i < (index?.count ?? 0); i += 3) {
      const corners = [0, 1, 2].map((k) => index?.getX(i + k) ?? 0);
      const middle = corners.reduce((sum, corner) => sum + position.getX(corner) / 3, 0);
      for (const corner of corners) {
        if (done.has(corner) || position.getZ(corner) > FACE + 1.2) continue;
        done.add(corner);
        const light = color.getX(corner) * 0.3 + color.getY(corner) * 0.59 + color.getZ(corner) * 0.11;
        taste.set(flavourAt(middle, HOUSES)).multiplyScalar(THREE.MathUtils.clamp(light * 1.7, 0.62, 1.12));
        color.setXYZ(corner, taste.r, taste.g, taste.b);
      }
    }
    color.needsUpdate = true;
  }
}

function drip(kit: StreetKit, x: number, top: number, z: number, long: number, wide: number, colour: Shade) {
  kit.slab('solid', colour, [x, top - long / 2, z], [wide * 2, long, wide * 0.9]);
  kit.ball('solid', colour, [x, top - long, z], [wide, wide * 1.15, wide * 0.62]);
  if (kit.fine)
    kit.ball(
      'solid',
      tinted(0xffffff, 1.15),
      [x - wide * 0.35, top - long + wide * 0.1, z + wide * 0.5],
      [wide * 0.16, wide * 0.42, 0.02]
    );
}

/** Icing that has run over the edge of every roof and set there. */
export function meltedRoofs({ kit, rng, fine }: Stage) {
  const houses = fine ? HOUSES : PLAIN_HOUSES;
  houses.forEach(({ x, width, top }, i) => {
    if (Math.abs(x) > 19) return;
    const colour = shade(ICING[i % ICING.length]);
    const z = FACE + 0.42;
    kit.box('solid', colour, [x, top - 0.1, FACE + 0.16], [width - 0.08, 0.34, 0.66]);
    const count = Math.round(width / 0.52);
    for (let k = 0; k < count; k++) {
      const at = x + ((k + 0.5) / count - 0.5) * (width - 0.34);
      drip(kit, at, top + 0.1, z, 0.34 + rng() * 0.85 * (k % 2 ? 1 : 0.45), 0.17 + rng() * 0.05, colour);
    }
  });
}
