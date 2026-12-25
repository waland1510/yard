import * as THREE from 'three';
import { cord } from './cord';
import { CONE } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { BRONZE, GOLD, METAL, type PanemArt } from './panem-houses-parts';
import { flameFor } from './panem-houses-shapes';
import { lit, type Point, type StreetKit, tinted } from './street-kit';
import { festoon } from './street-props';

const HALF = 9.4;
const COLD = lit(0x6ff0e6, 1.5);

/** Its points are left and right, and it takes a whole picture. */
const HEXAGON = (() => {
  const plate = new THREE.CircleGeometry(1, 6).toNonIndexed();
  const { position, uv } = plate.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / 2 + 0.5, position.getY(i) / 2 + 0.5);
  return plate;
})();
const HEXAGON_RIM = new THREE.TorusGeometry(1, 0.035, 4, 6);

function wire(
  kit: StreetKit,
  z: number,
  height: number,
  sag: number,
  count: number,
  hang: (x: number, y: number, i: number, slope: number) => void
) {
  festoon(HALF, height, sag, count, hang, (a, b) => cord(kit, tinted(BRONZE, 0.7), a, b, 0.014), z);
}

function banners(kit: StreetKit, art: PanemArt, z: number) {
  wire(kit, z, 9.6, 0.5, 5, (x, y, i) => {
    const wide = i % 2 ? 0.86 : 1.1;
    const drop = i % 2 ? 1.9 : 2.5;
    kit.rod(METAL, GOLD, [x - wide * 0.58, y - 0.16, z], [x + wide * 0.58, y - 0.16, z], 0.035);
    if (kit.fine)
      for (const side of [-1, 1]) kit.ball(METAL, GOLD, [x + side * wide * 0.6, y - 0.16, z], [0.07, 0.07, 0.07]);
    const cloth = art.banners[i % 2];
    kit.sheet('cloth', 0xffffff, [x - wide / 2, y - 0.18 - drop, z], [wide, 0, 0], [0, drop, 0], 0xffffff, cloth);
  });
}

/** Little gold flames on a wire. They are lamps, and nobody in the Capitol finds that worrying. */
function tapers(kit: StreetKit, z: number) {
  const count = kit.fine ? 25 : 13;
  const grow = kit.fine ? 1 : 1.5;
  wire(kit, z, 8.1, 1.15, count, (x, y, i) => {
    const drop = i % 3 ? 0.12 : 0.34;
    if (kit.fine) kit.rod(METAL, GOLD, [x, y, z], [x, y - drop, z], 0.008);
    kit.shape(CONE, METAL, GOLD, [x, y - drop, z], [0.075 * grow, -0.1 * grow, 0.075 * grow]);
    kit.shape(
      flameFor(kit),
      'glow',
      lit(0xffffff, 1.8),
      [x, y - drop - 0.01, z],
      [0.24 * grow, 0.3 * grow, 0.24 * grow],
      [0, i, 0]
    );
  });
}

function hexagon(kit: StreetKit, picture: UvRect, [x, y, z]: Point, size: number) {
  for (const face of [0, Math.PI])
    kit.at(x, y, z, face, () =>
      kit.shape(HEXAGON, 'pane', 0xffffff, [0, 0, 0.03], [size, size, 1], [0, 0, 0], picture)
    );
  kit.shape(HEXAGON_RIM, METAL, GOLD, [x, y, z], [size * 1.02, size * 1.02, size * 1.4]);
  kit.shape(HEXAGON_RIM, kit.fine ? 'pulse' : 'glow', COLD, [x, y, z], [size * 1.12, size * 1.12, size * 0.5]);
}

function hologram(kit: StreetKit, art: PanemArt, rng: () => number, z: number) {
  const first = Math.floor(rng() * art.adverts.length);
  const size = 1.28;
  const y = 7.9;
  wire(kit, z, 9.9, 0.4, 1, (_, top) => {
    for (const side of [-1, 1])
      kit.rod(METAL, GOLD, [side * size * 0.5, y + size * 0.9, z], [side * size * 0.5, top, z], 0.02);
  });
  hexagon(kit, art.adverts[first], [0, y, z], size);
  for (const side of kit.fine ? [-1, 1] : []) {
    const at: Point = [side * size * 1.86, y + side * 0.16, z];
    kit.shape(HEXAGON_RIM, 'pulse', COLD, at, [size * 0.5, size * 0.5, size * 0.4]);
    kit.shape(
      HEXAGON_RIM,
      'pulse',
      tinted(0x6ff0e6, 0.7),
      [side * size * 2.5, y - side * 0.26, z],
      [size * 0.24, size * 0.24, size * 0.3]
    );
  }
}

export function overTheRoad(kit: StreetKit, art: PanemArt, rng: () => number, z: number) {
  const luck = rng();
  const own = rng();
  if (luck < 0.36) banners(kit, art, z);
  else if (luck < 0.74) tapers(kit, z);
  else hologram(kit, art, () => own, z);
}
