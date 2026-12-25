import { mix, Sculpt, type Tone } from './figure-sculpt';
import type { Prop } from './street-puppets';
import { tint } from './street-tint';

type Spot = readonly [number, number, number];
const TURN = Math.PI * 2;

const [PAPER, FOLD, WAX, INK] = [0xf7ecd0, 0xc9b88e, 0xb3202c, 0x2a211c].map((hex) => tint(hex));
const HOLLOW = tint(0x2a1a0e);
/** Brighter than any cloth, to be read by lamplight. */
const [SCARLET, CRIMSON, THROAT] = [0xf0242e, 0xc0141e, 0x9a1a34].map((hex) => tint(hex, 2));

const CORNERS = [
  [-1, -1],
  [-1, 1],
  [1, 1],
  [1, -1],
] as const;

/** `Sculpt.block` is open underneath, which shows on anything that is thin and overhead. */
export function slab(sculpt: Sculpt, [x, y, z]: Spot, [w, h, d]: Spot, tone: Tone = 1) {
  return sculpt.sheet(4, 4, (r, c) => {
    const size = r === 0 || r === 3 ? 0 : 0.5;
    return { x: x + CORNERS[c][0] * size * w, y: y + (r < 2 ? -h / 2 : h / 2), z: z + CORNERS[c][1] * size * d, tone };
  });
}

export const LETTER: Prop = {
  name: 'letter',
  model: (grain) => {
    const sculpt = slab(new Sculpt(), [0, 0, 0], [1, 0.04, 0.68], PAPER);
    for (const side of [-1, 1]) {
      sculpt.bar([side * 0.48, -0.023, 0.32], [0, -0.025, -0.02], 0.012, 0.012, 3, FOLD);
      sculpt.bar([side * 0.48, -0.023, -0.32], [side * 0.1, -0.025, -0.02], 0.008, 0.008, 3, FOLD);
    }
    sculpt.ball(0, -0.028, 0, 0.1, 0.022, 0.1, grain === 'near' ? 10 : 6, 4, WAX);
    if (grain === 'near')
      for (const [z, half] of [
        [-0.08, 0.2],
        [0, 0.26],
        [0.08, 0.16],
      ])
        sculpt.bar([0.02 - half, 0.022, z], [0.02 + half, 0.022, z], 0.012, 0.01, 3, INK);
    return sculpt.finish();
  },
};

const jaw = (upper: boolean): Prop => ({
  name: upper ? 'scold-upper' : 'scold-lower',
  model: (grain) => {
    const near = grain === 'near';
    const side = upper ? 1 : -1;
    const [rows, columns] = near ? [6, 9] : [3, 5];
    const sculpt = new Sculpt();
    for (const lining of [false, true]) {
      sculpt.sheet(
        rows,
        columns,
        (r, c) => {
          const [along, across] = [r / (rows - 1), (c / (columns - 1)) * 2 - 1];
          const turned = side > 0 === lining ? across : -across;
          const pout = 0.1 * Math.sin(Math.PI * Math.min(1, along * 0.9 + 0.1)) * (1 - turned * turned * 0.7);
          return {
            x: turned * 0.5 * mix(0.94, 1, along),
            y: side * (0.012 + (lining ? pout * 0.25 : pout + 0.02)),
            z: along * 0.66,
            tone: lining ? THROAT : along > 0.88 ? CRIMSON : SCARLET,
          };
        },
        false
      );
    }
    const teeth = near ? 8 : 5;
    for (let i = 0; i < teeth; i++) {
      const x = ((i + 0.5) / teeth) * 2 - 1;
      sculpt.bar([x * 0.46, side * 0.02, 0.63], [x * 0.44, side * -0.085, 0.655], 0.05, 0.004, 4, PAPER);
    }
    if (!upper) {
      const links = near ? 6 : 3;
      sculpt.tube(
        Array.from({ length: links }, (_, r) => {
          const along = r / (links - 1);
          return {
            at: [0, 0.03 + 0.09 * Math.sin(along * 2.6), 0.12 + along * 0.66] as const,
            rx: 0.1 * (along === 1 ? 0.3 : 1),
            ry: 0.012,
            tone: tint(0xff7f8f),
          };
        }),
        near ? 8 : 5,
        'z'
      );
      return sculpt.finish();
    }
    for (const eye of [-1, 1]) {
      sculpt.ball(eye * 0.2, 0.19, 0.36, 0.13, 0.14, 0.11, near ? 10 : 6, near ? 6 : 4, tint(0xffffff));
      sculpt.ball(eye * 0.235, 0.185, 0.425, 0.075, 0.07, 0.055, near ? 8 : 5, 4, [0.01, 0.01, 0.01]);
      sculpt.bar([eye * 0.36, 0.38, 0.36], [eye * 0.04, 0.25, 0.47], 0.042, 0.034, 5, INK);
    }
    return sculpt.finish();
  },
});

export const UPPER_JAW = jaw(true);
export const LOWER_JAW = jaw(false);

export const MAILBAG: Prop = {
  name: 'mailbag',
  model: (grain) => {
    const near = grain === 'near';
    const [sacking, seam] = [tint(0xa98a5c), tint(0x6b5232)];
    const columns = near ? 14 : 8;
    const sculpt = new Sculpt();
    const rings = [
      [-0.46, 0.09, 0.02, 0.02],
      [-0.42, 0.13, 0.16, 0.13],
      [-0.26, 0.19, 0.25, 0.19],
      [-0.04, 0.19, 0.25, 0.19],
      [0.12, 0.155, 0.19, 0.155],
      [0.18, 0.15, 0.17, 0.15],
      [0.28, 0.165, 0.225, 0.17],
      [0.27, 0.16, 0.19, 0.14],
      [0.1, 0.15, 0.12, 0.09],
      [0, 0.15, 0, 0],
    ] as const;
    sculpt.sheet(rings.length, columns, (r, c) => {
      const [z, y, wide, tall] = rings[r];
      const angle = (c / columns) * TURN;
      const crease = 1 + 0.05 * Math.sin(angle * 5 + r);
      return {
        x: Math.sin(angle) * wide * crease,
        y: Math.max(0.005, y + Math.cos(angle) * tall * crease),
        z,
        tone: r > 6 ? HOLLOW : r === 5 ? seam : sacking,
      };
    });
    const letters = near ? 13 : 7;
    for (let i = 0; i < letters; i++) {
      const angle = i * 2.4;
      const out = 0.07 * Math.sqrt(i);
      const [x, z] = [Math.sin(angle) * out * 1.5, 0.42 + Math.cos(angle) * out * 0.8];
      const y = 0.012 + Math.max(0, 5 - i) * 0.024 + (i % 3) * 0.008;
      const turn = i * 1.7;
      const [s, k] = [Math.sin(turn), Math.cos(turn)];
      const tone = tint([0xf7ecd0, 0xefe0bd, 0xe6d6f0, 0xf2dcc0][i % 4]);
      const at = (u: number, v: number, up: number) =>
        [x + u * k + v * s, y + up + 0.05 * u * Math.sin(i), z + v * k - u * s] as const;
      sculpt.sheet(4, 4, (r, c) => {
        const size = r === 0 || r === 3 ? 0 : 1;
        const [u, v] = CORNERS[c];
        const [px, py, pz] = at(u * 0.125 * size, v * 0.085 * size, r < 2 ? 0 : 0.012);
        return { x: px, y: py, z: pz, tone };
      });
      if (near && i % 2 === 0) {
        const [px, py, pz] = at(0, 0, 0.012);
        sculpt.ball(px, py, pz, 0.02, 0.008, 0.02, 7, 3, WAX);
      }
    }
    const parcel = [0.34, 0, 0.1] as const;
    sculpt.block([parcel[0], 0, parcel[2]], [0.24, 0.17, 0.3], { belly: 0.02, foot: 0.8, tone: tint(0xb98a56) });
    sculpt.block([parcel[0], 0.001, parcel[2]], [0.25, 0.174, 0.022], { belly: 0.02, foot: 0.9, tone: tint(0xf2e2c0) });
    sculpt.block([parcel[0], 0.001, parcel[2]], [0.022, 0.176, 0.31], { belly: 0.02, foot: 0.9, tone: tint(0xf2e2c0) });
    return sculpt.finish();
  },
};
