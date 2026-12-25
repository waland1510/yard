import type { Clearing } from '../city-look';
import { makeRng, pickFloat } from '../rng';

/** Every sight stands on ground that no road, stop or river touches. */
export const SITES = {
  tower: { x: -1.4, z: 12.4, radius: 0.9 },
  dome: { x: 1, z: 13.9, radius: 1.7 },
  cityHall: { x: 27.4, z: -10.6, radius: 1.5 },
  oldCityHall: { x: 13.2, z: 0.2, radius: 1.3 },
  castle: { x: 11.5, z: -2.6, radius: 1.7 },
  hearn: { x: -31.2, z: 45.6, radius: 2.5 },
  fort: { x: 28, z: 10, radius: 1.4 },
} as const satisfies Record<string, Clearing>;

/** Nothing hides the clock from its own stop. */
const FORECOURT: Clearing = { x: 14.3, z: 1.3, radius: 0.6 };

const QUARTERS: readonly (Clearing & { towers: number })[] = [
  { x: 10, z: 28.2, radius: 3, towers: 7 },
  { x: 25, z: 23, radius: 3, towers: 7 },
  { x: -10.2, z: 14.6, radius: 1.7, towers: 3 },
  { x: -16.4, z: 7, radius: 3, towers: 6 },
  { x: 45, z: 7, radius: 3.8, towers: 8 },
  { x: -24.2, z: 27.6, radius: 2.4, towers: 5 },
  { x: -56, z: -9.6, radius: 4, towers: 6 },
  { x: SITES.fort.x, z: SITES.fort.z, radius: 2.4, towers: 6 },
];

export interface Condo extends Clearing {
  turn: number;
  wide: number;
  tall: number;
  crane: boolean;
}

function goUp(): Condo[] {
  const rng = makeRng(647);
  return QUARTERS.flatMap(({ x, z, radius, towers }) =>
    Array.from({ length: towers }, (_, i) => {
      const turn = (i / towers) * Math.PI * 2 + pickFloat(rng, -0.15, 0.15);
      const wide = pickFloat(rng, 0.55, 0.8);
      const crane = i === towers - 1;
      return {
        x: x + Math.cos(turn) * radius * 0.8,
        z: z + Math.sin(turn) * radius * 0.8,
        radius: wide * 0.7,
        turn: rng() * 0.8,
        wide,
        tall: crane ? pickFloat(rng, 3.6, 4.2) : pickFloat(rng, 2, 3.8),
        crane,
      };
    })
  );
}

export const CONDOS: readonly Condo[] = goUp();

export const CLEARINGS: readonly Clearing[] = [...Object.values(SITES), FORECOURT, ...CONDOS].map(
  ({ x, z, radius }) => ({
    x,
    z,
    radius: radius + 0.15,
  })
);

export const CAR_LINES: readonly (readonly number[])[] = [
  [100, 63, 65, 67, 102, 127, 116, 118, 105, 89],
  [14, 13, 52, 86, 116, 142, 157, 185, 199],
  [190, 180, 153, 154, 156, 157, 133, 127, 102],
  [1, 46, 58, 77, 124, 123, 144, 163, 191],
];
