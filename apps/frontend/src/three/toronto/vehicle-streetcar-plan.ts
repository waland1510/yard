import { every } from '../vehicle-shell';
import { CAR, FLANK, type Hole, inFlank } from './vehicle-streetcar-shell';

type Span = readonly [from: number, to: number];

export const FLOOR = CAR.floor;
export const LINING = -0.06;
export const SIDES = [1, -1] as const;

export const DOORWAYS: readonly Span[] = [
  [-0.6, 0.4],
  [2.2, 3.2],
];
export const DOOR_HEAD = 2.31;
export const STEP = { height: 0.21, edge: 0.88 } as const;

export const LIGHT: Span = [1.34, 2.2];
const SCREEN: Span = [1.42, LIGHT[1]];
const SLIT: Span = [DOOR_HEAD, 2.43];
const PANES: readonly Span[] = [
  ...every(-3.3, -1.32, 0.66).map((z): Span => [z, z + 0.56]),
  [0.57, 1.25],
  [1.35, 2.03],
];

const bent = (middle: number, from: number, to: number, [low, high]: Span): Hole[] =>
  [1, -1].map((side) => {
    const [a, b] = [middle + side * from, middle + side * to];
    return { from: Math.min(a, b), to: Math.max(a, b), low, high, curved: true };
  });

export const WINDOWS: readonly Hole[] = SIDES.flatMap((side) => PANES.map((pane) => inFlank(side, pane, ...LIGHT)));
export const BACK_WINDOWS: readonly Hole[] = [
  { from: FLANK.tail - 0.39, to: FLANK.tail + 0.39, low: LIGHT[0], high: LIGHT[1], curved: true },
  ...bent(FLANK.tail, 0.53, 1.37, LIGHT),
];
export const WINDSCREEN: readonly Hole[] = [...bent(0, 0.03, 0.81, SCREEN), ...bent(0, 0.87, 1.53, SCREEN)];
export const SLITS: readonly Hole[] = SIDES.flatMap((side) => PANES.map((pane) => inFlank(side, pane, ...SLIT)));
export const DOORS: readonly Hole[] = SIDES.flatMap((side) =>
  DOORWAYS.map((way) => inFlank(side, way, STEP.height, DOOR_HEAD))
);
const GLAZED: readonly Hole[] = [...WINDOWS, ...BACK_WINDOWS, ...WINDSCREEN];

export const openings = (fine: boolean): Hole[] => [...GLAZED, ...DOORS, ...(fine ? SLITS : [])];
