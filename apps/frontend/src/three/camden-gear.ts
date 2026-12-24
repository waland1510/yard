import type { Vec } from './figure-maths';
import { type Grain, mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import type { Prop } from './street-puppets';

const TAU = Math.PI * 2;
const STEEL: Tone = [0.6, 0.62, 0.66];
const BLACK: Tone = [0.018, 0.017, 0.02];
const BRASS: Tone = [0.62, 0.44, 0.17];

const round = (count: number, at: (angle: number) => readonly [number, number]) =>
  Array.from({ length: count }, (_, i) => at((i / count) * TAU));

/** Lies along x with the neck towards +x and the strings towards +z, the bridge at the origin. */
export const GUITAR: Prop = {
  name: 'guitar',
  model: (grain) => {
    const near = grain === 'near';
    const [lacquer, plate, maple, rosewood]: Tone[] = [
      [0.05, 0.27, 0.27],
      [0.62, 0.58, 0.47],
      [0.44, 0.26, 0.1],
      [0.05, 0.024, 0.014],
    ];
    const waist = (angle: number) => {
      const out = 0.158 + 0.02 * Math.cos(angle * 2) - 0.032 * Math.cos(angle * 2 + Math.PI) ** 6;
      const horn = 0.075 * smooth(0.42, 0.8, Math.cos(angle - 0.72)) + 0.05 * smooth(0.5, 0.9, Math.cos(angle + 0.66));
      const cutaway = -0.05 * smooth(0.86, 1, Math.cos(angle));
      return [Math.cos(angle) * (out + 0.02 + horn + cutaway) + 0.05, Math.sin(angle) * (out + horn * 0.5)] as const;
    };
    const sculpt = new Sculpt()
      .plate(round(near ? 32 : 14, waist), -0.022, 0.022, 0.007, lacquer)
      .plate(
        round(near ? 18 : 8, (a) => [0.1 + Math.cos(a) * 0.115, -0.03 + Math.sin(a) * (0.075 + 0.02 * Math.cos(a))]),
        0.02,
        0.0255,
        0.002,
        plate
      )
      .block([0.42, -0.021, 0.02], [0.52, 0.042, 0.022], { tone: maple, belly: 0 })
      .block([0.42, -0.02, 0.034], [0.52, 0.04, 0.007], { tone: rosewood, belly: 0 })
      .plate(
        [
          [0.675, -0.021],
          [0.72, -0.04],
          [0.86, -0.024],
          [0.875, 0.006],
          [0.84, 0.044],
          [0.72, 0.036],
          [0.675, 0.021],
        ],
        0.008,
        0.024,
        0.003,
        maple
      );
    if (!near) return sculpt.finish();
    for (const x of [0.055, 0.125, 0.185]) {
      sculpt.block([x, -0.036, 0.03], [0.018, 0.072, 0.012], { tone: BLACK, belly: 0 });
    }
    sculpt.block([-0.005, -0.04, 0.026], [0.03, 0.08, 0.014], { tone: STEEL, belly: 0 });
    for (let i = 0; i < 12; i++) {
      const x = 0.68 - 0.44 * (1 - 0.5 ** (i / 8));
      sculpt.block([x, -0.0195, 0.0375], [0.0025, 0.039, 0.0022], { tone: STEEL, belly: 0 });
    }
    for (let i = 0; i < 6; i++) {
      const y = (i - 2.5) * 0.0065;
      sculpt.bar([-0.005, y * 1.5, 0.042], [0.68, y, 0.0405], 0.0009, 0.0009, 3, STEEL);
      sculpt.ball(0.715 + i * 0.024, 0.047 - i * 0.0035, 0.016, 0.0055, 0.011, 0.0055, 5, 3, STEEL);
    }
    for (const [x, y] of [
      [0.03, -0.095],
      [0.075, -0.1],
    ]) {
      sculpt.bar([x, y, 0.022], [x, y, 0.036], 0.011, 0.01, 8, BLACK);
    }
    return sculpt.finish();
  },
};

export const STRAP: Prop = {
  name: 'guitar-strap',
  model: (grain) => {
    const path: readonly Vec[] = [
      [0.13, 1.03, 0.185],
      [0.135, 1.17, 0.163],
      [0.128, 1.3, 0.146],
      [0.115, 1.4, 0.11],
      [0.1, 1.455, 0.03],
      [0.085, 1.45, -0.07],
      [0.03, 1.36, -0.137],
      [-0.06, 1.22, -0.146],
      [-0.15, 1.08, -0.125],
      [-0.205, 1.0, -0.03],
      [-0.2, 0.96, 0.1],
    ];
    const used = grain === 'near' ? path : path.filter((_, i) => i % 2 === 0);
    return new Sculpt()
      .sheet(used.length, 4, (r, c) => {
        const [x, y, z] = used[r];
        const [across, deep] = [
          [-0.024, 0],
          [0.024, 0],
          [0.024, 0.006],
          [-0.024, 0.006],
        ][c];
        const out = Math.hypot(x, z) || 1;
        const flat = Math.abs(z) / out;
        return {
          x: x + across * flat + (deep * x) / out,
          y,
          z: z - across * (x / out) + (deep * z) / out,
          tone: c < 2 ? 0.5 : 1,
        };
      })
      .finish();
  },
};

/** The microphone itself is at [0.44, 1.54, -0.4] from the foot. */
export const MICROPHONE: Prop = {
  name: 'mic-stand',
  model: (grain) => {
    const near = grain === 'near';
    const columns = near ? 7 : 4;
    const sculpt = new Sculpt()
      .bar([0, 0.1, 0], [0, 1.0, 0], 0.013, 0.013, columns, BLACK)
      .bar([0, 0.98, 0], [0, 1.44, 0], 0.008, 0.008, columns, STEEL)
      .bar([-0.13, 1.37, 0.12], [0.41, 1.535, -0.37], 0.0075, 0.006, columns, STEEL)
      .bar([-0.17, 1.357, 0.157], [-0.11, 1.375, 0.1], 0.017, 0.017, columns, BLACK)
      .ball(0, 1.42, 0, 0.022, 0.026, 0.022, columns, 4, BLACK)
      .bar([0.345, 1.5, -0.3], [0.425, 1.535, -0.385], 0.012, 0.018, columns + 1, BLACK)
      .ball(0.44, 1.541, -0.402, 0.027, 0.026, 0.027, columns + 2, near ? 6 : 4, [0.3, 0.3, 0.32]);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * TAU + 0.4;
      sculpt.bar([0, 0.13, 0], [Math.sin(angle) * 0.3, 0.012, Math.cos(angle) * 0.3], 0.01, 0.009, 4, BLACK);
    }
    return sculpt.finish();
  },
};

interface Shell {
  at: Vec;
  r: number;
  tall: number;
  tilt?: number;
}

function drum(sculpt: Sculpt, columns: number, { at: [x, y, z], r, tall, tilt = 0 }: Shell, tone: Tone) {
  const rings: readonly (readonly [up: number, size: number, tone: Tone])[] = [
    [0, 0.96, STEEL],
    [0, 1.05, STEEL],
    [0.024, 1.05, STEEL],
    [0.026, 1, tone],
    [tall - 0.026, 1, tone],
    [tall - 0.024, 1.05, STEEL],
    [tall + 0.004, 1.05, STEEL],
    [tall + 0.004, 0.99, STEEL],
    [tall - 0.004, 0.98, [0.6, 0.58, 0.52]],
    [tall - 0.004, 0, [0.66, 0.64, 0.58]],
  ];
  const [sin, cos] = [Math.sin(tilt), Math.cos(tilt)];
  sculpt.sheet(rings.length, columns, (row, c) => {
    const [up, size, shade] = rings[row];
    const angle = (c / columns) * TAU;
    const [u, v] = [Math.sin(angle) * r * size, Math.cos(angle) * r * size];
    return { x: x + u, y: y + up * cos + v * sin, z: z + v * cos - up * sin, tone: shade };
  });
}

function cymbal(sculpt: Sculpt, columns: number, [x, y, z]: Vec, r: number, tilt: number) {
  const profile = [
    [0, 0.028],
    [0.14, 0.024],
    [0.24, 0.007],
    [0.25, 0.006],
    [0.7, 0.001],
    [1, -0.006],
    [1, -0.009],
    [0.3, 0.001],
    [0, 0.004],
  ];
  sculpt.sheet(profile.length, columns, (row, c) => {
    const [size, up] = profile[row];
    const angle = (c / columns) * TAU;
    const groove = 0.86 + 0.14 * Math.sin(row * 2.4) + 0.12 * Math.cos(angle * 2 + row);
    const [u, v] = [Math.sin(angle) * r * size, Math.cos(angle) * r * size];
    return {
      x: x + u * Math.cos(tilt),
      y: y + up - u * Math.sin(tilt) + v * 0.12,
      z: z + v,
      tone: [0.6 * groove, 0.43 * groove, 0.17 * groove],
    };
  });
}

/** Measured from the foot of the stool. */
export const RIDE: Vec = [-0.52, 0.91, 0.46];
export const SNARE: Vec = [0.2, 0.66, 0.36];

export const DRUMS: Prop = {
  name: 'drum-kit',
  model: (grain) => {
    const near = grain === 'near';
    const columns = near ? 26 : 12;
    const [wrap, hoop, skin]: Tone[] = [
      [0.26, 0.022, 0.034],
      [0.055, 0.02, 0.016],
      [0.022, 0.021, 0.025],
    ];
    const sculpt = new Sculpt();
    const bass: readonly (readonly [z: number, size: number, tone: Tone])[] = [
      [0.42, 0, skin],
      [0.42, 0.27, skin],
      [0.415, 0.298, hoop],
      [0.46, 0.298, hoop],
      [0.462, 0.28, wrap],
      [0.86, 0.28, wrap],
      [0.862, 0.298, hoop],
      [0.905, 0.298, hoop],
      [0.905, 0.278, hoop],
      [0.892, 0.274, skin],
      [0.892, 0.222, skin],
      [0.8925, 0.216, [0.5, 0.36, 0.16]],
      [0.8925, 0.2, [0.5, 0.36, 0.16]],
      [0.893, 0.194, skin],
      [0.893, 0, skin],
    ];
    sculpt.sheet(bass.length, columns, (r, c) => {
      const [z, size, tone] = bass[r];
      const angle = (c / columns) * TAU;
      return { x: Math.sin(angle) * size, y: 0.3 + Math.cos(angle) * size, z, tone };
    });
    sculpt.plate(
      round(10, (a) => {
        const reach = Math.round((a / TAU) * 10) % 2 ? 0.068 : 0.165;
        return [Math.sin(a) * reach, 0.3 + Math.cos(a) * reach];
      }),
      0.888,
      0.8955,
      0.001,
      [0.62, 0.4, 0.14]
    );
    drum(sculpt, columns - 4, { at: [-0.17, 0.72, 0.62], r: 0.13, tall: 0.19, tilt: 0.3 }, wrap);
    drum(sculpt, columns - 4, { at: [0.16, 0.71, 0.62], r: 0.15, tall: 0.21, tilt: 0.3 }, wrap);
    drum(sculpt, columns - 4, { at: [-0.5, 0.22, 0.16], r: 0.2, tall: 0.38 }, wrap);
    drum(sculpt, columns - 4, { at: [SNARE[0], 0.5, SNARE[2]], r: 0.178, tall: 0.14 }, STEEL);
    const stands: readonly (readonly [Vec, number, number])[] = [
      [[RIDE[0] - 0.05, RIDE[1] - 0.02, RIDE[2] + 0.14], 0.24, -0.16],
      [[0.6, 1.16, 0.5], 0.21, 0.2],
      [[0.5, 0.84, 0.2], 0.17, 0],
    ];
    for (const [[x, y, z], r, tilt] of stands) {
      cymbal(sculpt, columns - 4, [x, y, z], r, tilt);
      sculpt.bar([x, 0.16, z], [x, y + 0.05, z], 0.011, 0.007, near ? 6 : 4, STEEL);
      for (let i = 0; i < 3; i++) {
        const angle = (i / 3) * TAU + x;
        const foot: Vec = [x + Math.sin(angle) * 0.2, 0.012, z + Math.cos(angle) * 0.2];
        sculpt.bar([x, 0.3, z], foot, 0.009, 0.009, 4, STEEL);
      }
    }
    cymbal(sculpt, columns - 4, [0.5, 0.82, 0.2], 0.17, 0);
    for (const angle of [0.5, 2.6, 4.7]) {
      const [s, c] = [Math.sin(angle), Math.cos(angle)];
      sculpt.bar([SNARE[0], 0.5, SNARE[2]], [SNARE[0] + s * 0.2, 0.012, SNARE[2] + c * 0.2], 0.01, 0.01, 4, STEEL);
      sculpt.bar(
        [-0.5 + s * 0.205, 0.42, 0.16 + c * 0.205],
        [-0.5 + s * 0.22, 0.012, 0.16 + c * 0.22],
        0.008,
        0.008,
        4,
        STEEL
      );
      sculpt.bar([0, 0.4, -0.02], [s * 0.2, 0.012, c * 0.2 - 0.02], 0.012, 0.012, 4, STEEL);
    }
    return sculpt
      .bar([0, 0.44, -0.02], [0, 0.52, -0.02], 0.17, 0.165, near ? 16 : 8, BLACK)
      .bar([0, 0.44, -0.02], [0, 0.38, -0.02], 0.17, 0.05, near ? 16 : 8, BLACK)
      .bar([0, 0.5, -0.02], [0, 0.525, -0.02], 0.16, 0, near ? 16 : 8, BLACK)
      .finish();
  },
};

export const AMPLIFIER: Prop = {
  name: 'guitar-amp',
  model: (grain) => {
    const near = grain === 'near';
    const cloth: Tone = [0.09, 0.075, 0.05];
    const sculpt = new Sculpt()
      .block([0, 0.02, 0], [0.66, 0.54, 0.27], { tone: BLACK, belly: 0.006 })
      .block([0, 0.055, 0.128], [0.58, 0.35, 0.016], { tone: cloth, belly: 0.005, foot: 0.9 })
      .block([0, 0.43, 0.128], [0.58, 0.075, 0.016], { tone: [0.35, 0.33, 0.29], belly: 0 })
      .bar([-0.1, 0.585, 0], [0.1, 0.585, 0], 0.014, 0.014, 5, BLACK);
    if (!near) return sculpt.finish();
    for (let i = 0; i < 7; i++) {
      const x = -0.22 + i * 0.062;
      sculpt.bar([x, 0.468, 0.13], [x, 0.468, 0.153], 0.014, 0.012, 8, BLACK);
    }
    for (let i = 0; i < 15; i++) {
      sculpt.block([-0.273 + i * 0.039, 0.06, 0.136], [0.003, 0.34, 0.006], { tone: [0.13, 0.11, 0.075], belly: 0 });
    }
    for (const [x, y] of [
      [-0.315, 0.03],
      [0.315, 0.03],
      [-0.315, 0.52],
      [0.315, 0.52],
    ]) {
      sculpt.ball(x, y, 0.12, 0.024, 0.024, 0.024, 6, 4, BRASS);
    }
    return sculpt.finish();
  },
};

const caseOutline = (count: number) =>
  round(count, (a) => {
    const x = Math.cos(a);
    const wide = mix(0.19, 0.075, smooth(-0.15, 0.3, x)) - 0.03 * smooth(-0.2, -0.05, x) * smooth(0.12, -0.05, x);
    return [x * 0.56, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * wide] as const;
  });

export const TAKINGS: Prop = {
  name: 'guitar-case',
  model: (grain) => {
    const near = grain === 'near';
    const plush: Tone = [0.2, 0.02, 0.04];
    const outline = caseOutline(near ? 34 : 14);
    const tray: readonly (readonly [size: number, y: number, tone: Tone])[] = [
      [0, 0, BLACK],
      [1, 0, BLACK],
      [1.02, 0.09, BLACK],
      [0.97, 0.095, BLACK],
      [0.95, 0.03, plush],
      [0, 0.028, plush],
    ];
    const sculpt = new Sculpt();
    for (const lid of [false, true]) {
      sculpt.sheet(tray.length, outline.length, (r, c) => {
        const [size, y, tone] = tray[r];
        const [x, across] = [outline[c][0] * size, outline[c][1] * size];
        if (!lid) return { x, y, z: -across, tone };
        const [back, up] = [across + 0.177, y];
        return { x, y: 0.09 + back * 0.94 + (up - 0.09) * 0.34, z: -0.178 - back * 0.34 + (up - 0.09) * 0.94, tone };
      });
    }
    for (let i = 0; i < (near ? 26 : 8); i++) {
      const [x, z] = [-0.26 + 0.17 * Math.sin(i * 13.1) * Math.cos(i), 0.11 * Math.sin(i * 4.3)];
      const tone: Tone = i % 3 ? BRASS : STEEL;
      sculpt.block([x, 0.031 + (i % 4) * 0.002, z], [0.027, 0.004, 0.027], { tone, foot: 0.9, belly: 0 });
    }
    for (const [x, z, turn, tone] of [
      [-0.12, 0.02, 0.5, [0.1, 0.2, 0.24]],
      [-0.33, -0.03, -0.3, [0.32, 0.16, 0.06]],
    ] as const) {
      sculpt.sheet(
        2,
        2,
        (r, c) => ({
          x: x + (c - 0.5) * 0.13 * Math.cos(turn) - (r - 0.5) * 0.068 * Math.sin(turn),
          y: 0.043,
          z: z - (c - 0.5) * 0.13 * Math.sin(turn) - (r - 0.5) * 0.068 * Math.cos(turn),
          tone,
        }),
        false
      );
    }
    return sculpt.finish();
  },
};

const RUG = { wide: 4.2, deep: 2.05 };

function woolAt(u: number, v: number): Tone {
  const [x, z] = [(u - 0.5) * RUG.wide, (v - 0.5) * RUG.deep];
  const edge = Math.min(RUG.wide / 2 - Math.abs(x), RUG.deep / 2 - Math.abs(z));
  const [wine, navy, sand]: Tone[] = [
    [0.13, 0.016, 0.022],
    [0.014, 0.02, 0.05],
    [0.3, 0.2, 0.1],
  ];
  if (edge < 0.06) return navy;
  if (edge < 0.1) return sand;
  if (edge < 0.29) return Math.sin(x * 19) * Math.sin(z * 19) > 0.35 ? sand : navy;
  if (edge < 0.33) return sand;
  const near = Math.min(...[-1.15, 0, 1.15].map((middle) => Math.abs(x - middle) / 0.52 + Math.abs(z) / 0.6));
  if (near < 0.45) return near < 0.2 ? sand : wine;
  if (near < 1) return near > 0.9 ? sand : navy;
  return Math.sin(x * 26 + z * 9) * Math.sin(z * 26) > 0.8 ? sand : wine;
}

export const CARPET: Prop = {
  name: 'band-rug',
  model: (grain: Grain) => {
    const [rows, columns] = grain === 'near' ? [42, 84] : [14, 28];
    return new Sculpt()
      .sheet(
        rows,
        columns,
        (r, c) => {
          const [v, u] = [r / (rows - 1), c / (columns - 1)];
          const rumple = 0.004 * Math.sin(u * 17 + v * 6) * Math.sin(v * 9 + u * 4);
          return {
            x: (u - 0.5) * RUG.wide,
            y: 0.012 + rumple,
            z: (0.5 - v) * RUG.deep,
            tone: woolAt(u, v),
          };
        },
        false
      )
      .finish();
  },
};

export const CABLE: Prop = {
  name: 'guitar-cable',
  model: (grain) => {
    const steps = grain === 'near' ? 40 : 14;
    return new Sculpt()
      .sheet(steps, 4, (r, c) => {
        const u = r / (steps - 1);
        const loop = smooth(0.25, 0.75, u) * TAU * 1.6;
        const [x, z] = [
          mix(-1.62, -1.0, u) + 0.17 * Math.sin(loop),
          mix(-0.02, 0.05, u) + 0.42 * Math.sin(u * 3) - 0.14 * Math.cos(loop),
        ];
        const up = 0.016 + 0.004 * smooth(0.4, 0.6, u) + 0.8 * smooth(0.93, 1, u) ** 2;
        const angle = (c / 4) * TAU;
        return {
          x: x + Math.sin(angle) * 0.0055,
          y: up + 0.004 * Math.cos(angle),
          z: z + Math.cos(angle) * 0.0055,
          tone: BLACK,
        };
      })
      .finish();
  },
};

export const CREST: Prop = {
  name: 'crest',
  model: (grain) => {
    const near = grain === 'near';
    const spikes = near ? 15 : 8;
    const sides = near ? 7 : 4;
    const sculpt = new Sculpt();
    for (let i = 0; i < spikes; i++) {
      const lean = mix(0.95, -1.8, i / (spikes - 1));
      const [s, c] = [Math.sin(lean), Math.cos(lean)];
      const lift = i % 2 ? 1 : -1;
      const root: Vec = [lift * 0.008, 0.09 + 0.093 * c, 0.002 + 0.09 * s];
      const long = 0.135 - 0.03 * Math.abs(lean + 0.2) + 0.012 * Math.sin(i * 3.1);
      const tip: Vec = [lift * 0.024 + 0.008 * Math.sin(i * 5), root[1] + c * long, root[2] + (s - 0.2) * long];
      sculpt.sheet(4, sides, (r, k) => {
        const up = r / 3;
        const angle = (k / sides) * TAU;
        const wide = 0.034 * (1 - up) ** 0.75;
        return {
          x: mix(root[0], tip[0], up) + Math.sin(angle) * wide * 0.7,
          y: mix(root[1] - 0.014, tip[1], up) + Math.cos(angle) * wide * -s,
          z: mix(root[2], tip[2], up) + Math.cos(angle) * wide * c,
          tone: [mix(0.2, 0.6, up), mix(0.02, 0.07, up), mix(0.08, 0.26, up)],
        };
      });
    }
    return sculpt.finish();
  },
};
