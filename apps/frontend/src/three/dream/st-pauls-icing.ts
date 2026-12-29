import * as THREE from 'three';
import { heart } from '../confections';
import { lathed } from '../lathe';
import { makeRng, pickFloat } from '../rng';
import type { StreetKit } from '../street-kit';
import { bow } from './ribbon-bow';

const DOME = { y: 22.95, z: -43, radius: 7.35, rise: 7.95 } as const;
const CREAM = 0xfffaf4;
const CHERRY = 0xf0326f;
const THICK = 0.34;

type Coat = (down: number) => readonly [radius: number, y: number, outward: number, upward: number];

const overDome: Coat = (down) => {
  const [r, y] = [Math.sin(down) * DOME.radius, Math.cos(down) * DOME.rise];
  return [r + 0.1, DOME.y + y, Math.sin(down), Math.cos(down)];
};
const downDrum =
  (radius: number, top: number): Coat =>
  (down) => [radius, top - down, 1, 0];

interface Runs {
  from: number;
  /** Where the icing ends between two drips. */
  hem: number;
  /** Of the shortest and the longest drip. */
  drip: readonly [number, number];
  count: number;
  seed: number;
  steps: readonly [around: number, down: number];
}

function icing(coat: Coat, { from, hem, drip, count, seed, steps: [around, down] }: Runs) {
  const rng = makeRng(seed);
  const drips = Array.from({ length: count }, (_, i) => ({
    at: ((i + pickFloat(rng, 0.25, 0.75)) / count) * Math.PI * 2,
    long: pickFloat(rng, ...drip),
    wide: (Math.PI / count) * pickFloat(rng, 0.75, 1.05),
  }));
  const reach = (a: number) => {
    let most = 0;
    for (const { at, long, wide } of drips) {
      const away = Math.abs(THREE.MathUtils.euclideanModulo(a - at + Math.PI, Math.PI * 2) - Math.PI) / wide;
      if (away < 1) most = Math.max(most, long * Math.cos((away * Math.PI) / 2) ** 0.8);
    }
    return hem + most;
  };
  const spots: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= around; i++) {
    const a = (i / around) * Math.PI * 2;
    const end = reach(a);
    for (let k = 0; k <= down; k++) {
      const s = 1 - (1 - k / down) ** 2.2;
      const [r, y, out, up] = coat(from + (end - from) * s);
      const fat = THICK * Math.sqrt(Math.max(0, 1 - s ** 9));
      spots.push(Math.sin(a) * (r + out * fat), y + up * fat, Math.cos(a) * (r + out * fat));
      if (i === around || k === down) continue;
      const at = i * (down + 1) + k;
      index.push(at, at + 1, at + down + 1, at + 1, at + down + 2, at + down + 1);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

const DOLLOP = lathed(
  [
    [0.5, 0],
    [0.6, 0.14],
    [0.52, 0.3],
    [0.36, 0.36],
    [0.42, 0.5],
    [0.32, 0.66],
    [0.18, 0.7],
    [0.2, 0.82],
    [0, 1.12],
  ],
  9
);

function dollops(kit: StreetKit, count: number, radius: number, y: number, size: number, cherries: boolean) {
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.5) / count) * Math.PI * 2;
    const [x, z] = [Math.sin(a) * radius, Math.cos(a) * radius];
    kit.shape(DOLLOP, 'trim', i % 2 ? CREAM : 0xffd3e4, [x, y, z], [size, size, size], [0, a * 3, 0]);
    if (cherries && i % 2) kit.ball('trim', CHERRY, [x, y + size * 1.2, z], [size * 0.34, size * 0.34, size * 0.34]);
  }
}

export function weddingCake(kit: StreetKit) {
  const { fine } = kit;
  kit.at(0, 0, DOME.z, 0, () => {
    const coats = [
      icing(overDome, {
        from: 0.3,
        hem: 0.92,
        drip: [0.12, 0.52],
        count: 21,
        seed: 7,
        steps: fine ? [210, 14] : [105, 7],
      }),
      icing(downDrum(9.2, 20.84), {
        from: 0,
        hem: 0.62,
        drip: [0.5, 2.4],
        count: 27,
        seed: 11,
        steps: fine ? [216, 9] : [108, 5],
      }),
    ];
    for (const coat of coats) {
      kit.shape(coat, 'trim', CREAM, [0, 0, 0], [1, 1, 1]);
      coat.dispose();
    }
    dollops(kit, fine ? 28 : 14, 8.95, 20.7, fine ? 1.05 : 1.4, true);
    dollops(kit, 12, 2.15, 30.95, 0.55, false);
    const pearls = fine ? 72 : 36;
    for (let i = 0; i < pearls; i++) {
      const a = (i / pearls) * Math.PI * 2;
      kit.ball('trim', 0xffe7b8, [Math.sin(a) * 9.3, 15.35, Math.cos(a) * 9.3], [0.24, 0.24, 0.24]);
    }
    bow(kit, [0, 21.6, 10], 4.6, 0xff3f94);
    for (const side of [-1, 1]) heart(kit, [side * 6.4, 21.4, 7.2], 1.5, 0xff7ab4, 'trim', side * 0.72);
  });
}
