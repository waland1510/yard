import type * as THREE from 'three';
import { raiseFronts } from './carved-front';
import { DISC, FINE_RING } from './front-shapes';
import { makeRng } from './rng';
import { bevelled } from './street-furniture';
import { StreetKit, tinted } from './street-kit';

const [OAK, BRASS] = [0x94684a, 0xb78a3e];
const LEAF = { wide: 0.98, high: 2.98, stile: 0.13, proud: 0.05 } as const;
const PANELS = [
  [0.36, 1.08],
  [1.24, 1.56],
  [1.72, 2.82],
] as const;

function leaf(kit: StreetKit, meets: 1 | -1) {
  const { wide, high, stile, proud } = LEAF;
  const field = wide - stile * 2;
  kit.sheet('ware', tinted(OAK, 0.42), [-wide / 2, 0, 0], [wide, 0, 0], [0, high, 0]);
  for (const side of [-1, 1])
    kit.relief('ware', tinted(OAK, 0.96), [(side * (wide - stile)) / 2, 0, proud / 2], [stile, high, proud]);
  let from = 0;
  for (const [foot, top] of [...PANELS, [high, high] as const]) {
    kit.relief('ware', OAK, [0, from, proud / 2], [field, foot - from, proud]);
    for (let i = 0; i < 6; i++)
      kit.shape(
        DISC,
        'ware',
        BRASS,
        [((i + 0.5) / 6 - 0.5) * field, (from + foot) / 2, proud + 0.004],
        [0.014, 0.014, 1]
      );
    if (top > foot) {
      const size = [field - 0.07, top - foot - 0.07, 1] as const;
      kit.shape(bevelled(1, 1, 0.03, 0.013), 'ware', tinted(OAK, 1.12), [0, (foot + top) / 2, 0.012], [...size]);
    }
    from = top;
  }
  const hand = meets * (wide / 2 - 0.08);
  kit.relief('ware', tinted(BRASS, 0.8), [0, 0.05, proud + 0.006], [wide - 0.08, 0.2, 0.012]);
  kit.shape(DISC, 'ware', tinted(BRASS, 0.8), [hand, 1.26, proud + 0.006], [0.045, 0.045, 1]);
  kit.ball('ware', BRASS, [hand, 1.26, proud + 0.02], [0.024, 0.024, 0.024]);
  kit.shape(FINE_RING, 'ware', BRASS, [hand, 1.2, proud + 0.034], [0.06, 0.06, 0.1], [0.12, 0, 0]);
}

export function cathedralDoors(group: THREE.Group, places: readonly (readonly [x: number, y: number, z: number])[]) {
  const kit = new StreetKit(true, makeRng(1710));
  for (const [x, y, z] of places)
    kit.at(x, y, z, 0, () => {
      for (const side of [-1, 1] as const)
        kit.at((side * (LEAF.wide + 0.02)) / 2, 0, 0, 0, () => leaf(kit, side < 0 ? 1 : -1));
      for (const side of [-1, 1]) kit.relief('ware', tinted(OAK, 0.7), [side * 1.01, 0, 0.02], [0.05, LEAF.high, 0.04]);
      kit.relief('ware', tinted(OAK, 0.86), [0.012, 0, LEAF.proud + 0.014], [0.05, LEAF.high, 0.028]);
    });
  raiseFronts(kit, { recipe: { kind: 'stone', seed: 1 }, shine: 0 }, group);
}
