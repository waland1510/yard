import { darker, WHOLE } from './court-kit';
import { FINE_RING } from './front-shapes';
import { onApproach } from './near-front';
import { BRONZE, CREAM, eagle, GOLD, GRANITE, METAL } from './panem-houses-parts';
import { LAUREL } from './panem-houses-shapes';
import { bevelled, turned } from './street-furniture';
import type { StreetKit } from './street-kit';

export const FOOT_TOP = 0.58;
const PLINTH_TOP = 0.43;

const BASE = turned(
  'torch base',
  [
    [0.185, 0],
    [0.203, 0.008],
    [0.21, 0.026],
    [0.203, 0.044],
    [0.18, 0.054],
    [0.158, 0.06],
    [0.146, 0.078],
    [0.15, 0.094],
    [0.164, 0.1],
    [0.172, 0.112],
    [0.166, 0.126],
    [0.136, 0.134],
    [0.112, 0.142],
    [0.102, 0.16],
  ],
  36
);
const LEAVES = 11;

function wrought(kit: StreetKit) {
  const block = (wide: number, high: number, from: number, stone: number, edge: number) =>
    kit.shape(bevelled(wide, high, wide, edge), 'trim', stone, [0, from + high / 2, 0], WHOLE);
  block(0.56, 0.09, 0, GRANITE, 0.016);
  block(0.45, 0.245, 0.09, GRANITE, 0.012);
  block(0.5, 0.04, 0.335, CREAM, 0.014);
  block(0.455, 0.055, 0.375, CREAM, 0.012);
  kit.shape(BASE, METAL, BRONZE, [0, PLINTH_TOP, 0], WHOLE);
  for (const [y, r] of [
    [0.026, 0.207],
    [0.112, 0.169],
  ])
    kit.shape(FINE_RING, METAL, GOLD, [0, PLINTH_TOP + y, 0], [r, r, 0.12], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < LEAVES; i++)
    kit.at(0, PLINTH_TOP + 0.13, 0, (i / LEAVES) * Math.PI * 2, () =>
      kit.shape(LAUREL, METAL, darker(GOLD, i % 2 ? 0.86 : 1), [0, 0, 0.128], [0.2, 0.27, 0.2], [-0.05, 0, 0])
    );
  for (let side = 0; side < 4; side++)
    kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
      kit.shape(bevelled(0.31, 0.17, 0.012, 0.005), 'trim', darker(GRANITE, 1.5), [0, 0.212, 0.226], WHOLE);
      if (side % 2) {
        kit.shape(bevelled(0.13, 0.13, 0.012, 0.005), METAL, GOLD, [0, 0.212, 0.231], WHOLE, [0, 0, Math.PI / 4]);
        return;
      }
      kit.shape(FINE_RING, METAL, GOLD, [0, 0.212, 0.234], [0.068, 0.068, 0.09]);
      eagle(kit, [0, 0.165, 0.236], 0.1);
    });
}

export function torchFoot(kit: StreetKit) {
  onApproach(kit, (own, close) => {
    if (close) return wrought(own);
    own.slab('trim', GRANITE, [0, 0.17, 0], [0.5, 0.34, 0.5]);
    own.slab('trim', CREAM, [0, 0.385, 0], [0.42, 0.09, 0.42]);
  });
}
