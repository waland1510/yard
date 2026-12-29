export const PELVIS = 0;
export const CHEST = 1;
export const UPPER = 2;
export const FORE = 3;
export const THIGH = 4;
export const SHIN = 5;
export const FOOT = 6;
/** Added to a limb's bone for the figure's right side. */
export const RIGHT = 5;
/** Left hand; the right one is `FINGERS + 1`, not `+ RIGHT`. */
export const FINGERS = 12;
export const BONES = 14;

export const SHOULDER_X = 0.176;

/** Indexed by bone, in the pose the clothes are modelled in; the two must match. */
export const RESTS: readonly (readonly [number, number, number])[] = [
  [0, 0.92, 0],
  [0, 1.08, 0],
  ...[1, -1].flatMap((side) => [
    [side * SHOULDER_X, 1.37, -0.005] as const,
    [side * SHOULDER_X, 1.115, -0.005] as const,
    [side * 0.09, 0.91, 0] as const,
    [side * 0.09, 0.49, 0] as const,
    [side * 0.09, 0.08, -0.01] as const,
  ]),
  [SHOULDER_X - 0.004, 0.79, 0],
  [0.004 - SHOULDER_X, 0.79, 0],
];

export const LENGTHS = { upper: 0.255, fore: 0.25, thigh: 0.42, shin: 0.41, ankle: 0.08 } as const;

/** The cloth shader tests these numbers. */
export const DYES = { skin: 0, coat: 1, legs: 2, shoes: 3, shirt: 4, hands: 5, trim: 6 } as const;
