import type { Vec } from './figure-maths';
import { Sculpt, type Tone } from './figure-sculpt';
import type { Prop } from './street-puppets';

const TAU = Math.PI * 2;
export const LADDER = 0.5;
export const FLASH: Vec = [0, 0.13, 0.12];

const [BLACK, RUBBER, GLASS, ALLOY]: Tone[] = [
  [0.022, 0.023, 0.026],
  [0.035, 0.035, 0.038],
  [0.05, 0.1, 0.16],
  [0.42, 0.43, 0.46],
];

/** The eyepiece is the origin; the lens looks along +z. */
export const CAMERA: Prop = {
  name: 'press-camera',
  model: (grain) => {
    const near = grain === 'near';
    const columns = near ? 12 : 6;
    const barrel = [
      [0.08, 0.046, RUBBER],
      [0.13, 0.048, RUBBER],
      [0.132, 0.041, BLACK],
      [0.21, 0.043, RUBBER],
      [0.212, 0.052, BLACK],
      [0.285, 0.056, BLACK],
      [0.286, 0.049, GLASS],
      [0.272, 0, GLASS],
    ] as const;
    const sculpt = new Sculpt()
      .block([0, -0.09, 0.045], [0.15, 0.1, 0.075], { tone: BLACK, top: 0.94, belly: 0.05 })
      .block([0, 0.004, 0.045], [0.066, 0.036, 0.085], { tone: BLACK, top: 0.6, belly: 0 })
      .sheet(barrel.length, columns, (r, c) => {
        const [z, wide, tone] = barrel[r];
        const angle = -(c / columns) * TAU;
        return { x: Math.sin(angle) * wide, y: -0.035 + Math.cos(angle) * wide, z, tone };
      })
      .block([0, 0.036, 0.05], [0.044, 0.07, 0.05], { tone: BLACK, top: 1, belly: 0 })
      .block([0, 0.1, 0.07], [0.078, 0.058, 0.09], { tone: BLACK, top: 1.05, belly: 0 });
    if (near) {
      sculpt
        .block([0.066, -0.092, 0.075], [0.03, 0.098, 0.05], { tone: RUBBER, top: 0.9, belly: 0.4 })
        .block([0, 0.105, 0.117], [0.074, 0.048, 0.006], { tone: [0.62, 0.68, 0.76], top: 1, belly: 0 });
    }
    return sculpt.finish();
  },
};

export const TRIPOD: Prop = {
  name: 'tripod',
  model: (grain) => {
    const columns = grain === 'near' ? 6 : 4;
    const sculpt = new Sculpt()
      .bar([0, 0.62, 0], [0, 1.5, 0], 0.015, 0.015, columns, BLACK)
      .bar([0, 1.46, 0], [0, 2.28, 0], 0.01, 0.01, columns, ALLOY);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * TAU;
      sculpt.bar([Math.sin(angle) * 0.42, 0, Math.cos(angle) * 0.42], [0, 0.72, 0], 0.01, 0.01, columns, BLACK);
    }
    return sculpt.finish();
  },
};

export const LADDER_FRAME: Prop = {
  name: 'press-ladder',
  model: (grain) => {
    const sides = grain === 'near' ? 6 : 4;
    const sculpt = new Sculpt();
    for (const side of [1, -1]) {
      sculpt
        .bar([side * 0.24, 0, -0.36], [side * 0.17, LADDER + 0.34, 0.16], 0.016, 0.014, sides, ALLOY)
        .bar([side * 0.23, 0, 0.36], [side * 0.18, LADDER - 0.02, 0.1], 0.014, 0.012, sides, ALLOY);
    }
    for (const [y, z] of [
      [0.24, -0.21],
      [LADDER, -0.04],
    ]) {
      sculpt.block([0, y - 0.014, z], [0.42, 0.028, y === LADDER ? 0.2 : 0.09], { tone: ALLOY, top: 1, belly: 0 });
    }
    return sculpt.bar([-0.17, LADDER + 0.33, 0.155], [0.17, LADDER + 0.33, 0.155], 0.013, 0.013, sides, ALLOY).finish();
  },
};

export const BOW_TIE: Prop = {
  name: 'bow-tie',
  model: () => {
    const at: Vec = [0, 1.452, 0.097];
    const sculpt = new Sculpt().ball(...at, 0.012, 0.013, 0.01, 6, 4, BLACK);
    for (const side of [1, -1]) {
      sculpt.block([side * 0.036, at[1] - 0.02, at[2] - 0.004], [0.052, 0.04, 0.014], {
        tone: BLACK,
        top: 1.1,
        belly: 0.3,
      });
    }
    return sculpt.finish();
  },
};

export const EARRINGS: Prop = {
  name: 'earrings',
  model: () => {
    const sculpt = new Sculpt();
    for (const side of [1, -1]) {
      for (const [y, size] of [
        [0.066, 0.007],
        [0.049, 0.006],
        [0.033, 0.009],
      ]) {
        sculpt.ball(side * 0.081, y, 0.004, size, size * 1.3, size, 6, 4, [0.9, 0.72, 0.36]);
      }
    }
    return sculpt.finish();
  },
};
