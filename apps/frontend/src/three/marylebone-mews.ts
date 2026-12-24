import { type CarvedFront, carvedFront } from './carved-front';
import { panels } from './front-doors';
import { beam } from './front-shapes';
import type { StreetKit } from './street-kit';

const FRAME = 0xe9e0cc;
const [LOWER, UPPER] = [3, 2.9];
export const EAVES = LOWER + UPPER;
const STABLES = [0x2f5a55, 0x6b3a2a, 0x39465e, 0x7a6a3c];

export function mews(kit: StreetKit, rng: () => number) {
  const [middle, half, long] = [5.35, 2, 21];
  const row: Omit<CarvedFront, 'wall'> = {
    width: long,
    trim: 0xb9ad97,
    frame: FRAME,
    home: 0.45,
    near: false,
    cornice: 'plain',
    storeys: [
      { height: LOWER, columns: 6, blind: [0, 2, 3, 5], opening: { width: 1.2, height: 1.4, sill: 1, panes: [2, 2] } },
      { height: UPPER, columns: 6, opening: { width: 1.2, height: 1.5, sill: 0.7, panes: [2, 4] } },
    ],
  };
  for (const side of [-1, 1]) {
    kit.at(middle + side * half, 0, -long / 2, (-side * Math.PI) / 2, () => {
      carvedFront(kit, { ...row, wall: side < 0 ? 0x94755a : 0x85614f }, rng);
      for (const [i, column] of [0, 2, 3, 5].entries()) {
        const x = ((column + 0.5) / 6 - 0.5) * long;
        const paint = STABLES[(i + (side < 0 ? 0 : 2)) % STABLES.length];
        kit.sheet('trim', paint, [x - 1.1, 0, 0.02], [2.2, 0, 0], [0, 2.4, 0]);
        panels(kit, paint, [x, 0.05, 0.02], [2.16, 2.3], 4, [1.3, 1]);
        beam(kit, 'trim', 0xb9ad97, [x - 1.25, 2.4, x + 1.25, 2.62], 0, 0.1);
      }
    });
  }
  const end: CarvedFront = {
    ...row,
    width: 5,
    wall: 0x9a7a5e,
    storeys: [
      { height: 3.4, columns: 2, opening: { width: 1.2, height: 1.9, sill: 0.8, panes: [2, 4] } },
      { height: 3.2, columns: 2, opening: { width: 1.2, height: 1.9, sill: 0.6, panes: [2, 4] } },
      { height: 3, columns: 2, opening: { width: 1.2, height: 1.6, sill: 0.6, panes: [2, 4] } },
    ],
  };
  kit.at(middle, 0, -long - 0.4, 0, () => carvedFront(kit, end, rng));
  kit.light({ colour: 0xffb066, intensity: 0.45, reach: 9, size: 0.5, hooded: true }, [middle, 3.4, -9]);
}
