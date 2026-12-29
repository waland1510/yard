import { type CarvedFront, carvedFront } from './carved-front';
import { darker, peg, WHOLE } from './court-kit';
import { panels } from './front-doors';
import { beam, FINE_RING } from './front-shapes';
import { gasLantern } from './market-lanterns';
import { bevelled, bicycle, clipped, slattedBench } from './street-furniture';
import type { StreetKit } from './street-kit';

const FRAME = 0xe9e0cc;
const [LOWER, UPPER] = [3, 2.9];
export const EAVES = LOWER + UPPER;
const STABLES = [0x2f5a55, 0x6b3a2a, 0x39465e, 0x7a6a3c];
const [IRON, STONE] = [0x1d2023, 0xb9ad97];
const LEAVES = { wide: 2.2, high: 2.4 } as const;

function coachDoor(kit: StreetKit, x: number, paint: number) {
  const { wide, high } = LEAVES;
  const half = wide / 2;
  kit.sheet('trim', darker(paint, 0.6), [x - half, 0, 0.02], [wide, 0, 0], [0, high, 0]);
  panels(kit, paint, [x, 0.12, 0.02], [wide - 0.06, high - 0.18], 4, [1.3, 1]);
  beam(kit, 'trim', STONE, [x - half - 0.15, high, x + half + 0.15, high + 0.22], 0, 0.14);
  kit.box('trim', STONE, [x, 0, 0.16], [wide + 0.36, 0.05, 0.4]);
  kit.relief('trim', darker(paint, 0.3), [x, 0.05, 0.036], [0.022, high - 0.05, 0.016]);
  for (const side of [-1, 1]) {
    kit.relief('trim', darker(paint, 0.82), [x + side * (half + 0.055), 0, 0.055], [0.11, high, 0.11]);
    kit.shape(
      bevelled(0.2, 0.42, 0.2, 0.05),
      'trim',
      darker(STONE, 0.8),
      [x + side * (half + 0.17), 0.21, 0.13],
      WHOLE
    );
    for (const y of [0.36, 1.26, 2.12]) {
      const hinge = x + side * (half - 0.012);
      kit.relief('iron', IRON, [x + side * (half - 0.36), y, 0.047], [0.68, 0.055, 0.022]);
      kit.relief('iron', IRON, [x + side * (half - 0.72), y - 0.016, 0.047], [0.06, 0.087, 0.022]);
      peg(kit, 'iron', IRON, [hinge, y - 0.04, 0.062], [hinge, y + 0.095, 0.062], 0.017);
    }
    const grip = x + side * 0.12;
    kit.relief('iron', IRON, [grip, 1.0, 0.044], [0.07, 0.2, 0.016]);
    kit.shape(FINE_RING, 'iron', 0x3a3d40, [grip, 1.07, 0.066], [0.05, 0.05, 0.09], [0.12, 0, 0]);
  }
  peg(kit, 'iron', IRON, [x - 0.16, 1.44, 0.062], [x + 0.16, 1.44, 0.062], 0.013);
}

function rainPipe(kit: StreetKit, x: number) {
  peg(kit, 'iron', IRON, [x, 0.12, 0.1], [x, EAVES - 0.5, 0.1], 0.045);
  peg(kit, 'iron', IRON, [x, 0.14, 0.1], [x, 0.03, 0.22], 0.045);
  kit.shape(bevelled(0.26, 0.24, 0.2, 0.03), 'iron', IRON, [x, EAVES - 0.42, 0.11], WHOLE);
  for (const y of [0.9, 2.7, 4.4]) kit.box('iron', 0x2c3034, [x, y, 0.07], [0.15, 0.04, 0.14]);
}

function lampOnBracket(kit: StreetKit, x: number) {
  const [y, out] = [2.86, 0.42];
  peg(kit, 'iron', IRON, [x, y + 0.36, 0], [x, y + 0.36, out + 0.04], 0.014);
  peg(kit, 'iron', IRON, [x, y + 0.08, 0.01], [x, y + 0.34, out - 0.1], 0.01);
  kit.relief('iron', IRON, [x, y, 0.012], [0.08, 0.44, 0.024]);
  gasLantern(kit, [x, y, out], 0.5, 0.1);
}

function doorstep(kit: StreetKit, side: number) {
  for (const x of [-5.25, 5.25])
    for (const beside of [-0.98, 0.98]) clipped(kit, x + beside, 0, 0.34, side < 0 ? 0x6b4a34 : 0x4a5358, side < 0);
  if (side < 0) slattedBench(kit, -5.25, 0.36, 0x8a6a48);
  else kit.at(5.25, 0, 0.3, 0.06, () => bicycle(kit, 0x7c2430));
}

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
        coachDoor(kit, x, STABLES[(i + (side < 0 ? 0 : 2)) % STABLES.length]);
      }
      for (const x of [-3.55, 3.55]) rainPipe(kit, x);
      lampOnBracket(kit, 0);
      doorstep(kit, side);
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
