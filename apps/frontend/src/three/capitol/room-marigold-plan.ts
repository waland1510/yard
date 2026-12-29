import { hullShell } from '../vehicle-boats';

export const HULL = hullShell({ width: 2.9, top: 0.94, stern: -3.7, bow: 3.7, sheer: 0.62 });
export const deckAt = (z: number) => HULL.at('top', 0, z).y - 0.05;
export const railAt = (z: number) => HULL.at('left', z, 0.86).x - 0.1;

export const HOUSE = { half: 0.76, back: -2.4, front: -0.8, sill: 1.72, head: 2.76 };
export const DOORWAY = { from: 0.04, to: 0.64 };
export const WELL = { half: 0.7, back: -2.34, front: -0.86, floor: 0.5, step: 0.7, tread: -2.08 };
export const LANTERN = [-0.8, 2.4, -2.66] as const;
export const STOVE = { x: -0.48, z: -2.12 };

/** Must be beside the gap in the railing of the pier, `GATE` in river-pier.ts. */
export const GATE = { from: -3.6, to: -2.62 };
export const PULPIT = 3.2;
export const MAST = { x: -0.52, z: 0.55 };
export const NET = { from: 0.62, to: 2.75, x: -0.6 };
export const BENCH = { from: -0.62, to: 0.62, back: -0.74, seat: 0.43 };
