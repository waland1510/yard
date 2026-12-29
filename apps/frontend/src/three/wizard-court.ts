import { cord } from './cord';
import { CONE, DRUM, TRIANGLE, tiled } from './front-shapes';
import { makeRng, pickFloat, pickFrom } from './rng';
import { lit, type StreetKit, tinted } from './street-kit';
import type { WizardArt } from './wizard-houses';
import { glassLantern } from './wizard-props';

type Rng = () => number;

const TINTS = [0xffb659, 0x9ad6ff, 0xc79bff, 0xffd98a, 0x8fe0b4];

export function lanternRope(kit: StreetKit, half: number, height: number, z: number, first: number) {
  const sag = (x: number) => height - 1.1 * (1 - (x / half) ** 2);
  const pieces = 14;
  for (let i = 0; i < pieces; i++) {
    const [a, b] = [i, i + 1].map((k) => -half + (k / pieces) * half * 2);
    cord(kit, 0x2a2226, [a, sag(a), z], [b, sag(b), z], 0.018);
    if (i > 0) glassLantern(kit, [a, sag(a), z], TINTS[(i + first) % TINTS.length], i % 2 ? 1 : 1.3);
  }
}

export function skyBridge(kit: StreetKit, art: WizardArt, rng: Rng, half: number, z: number) {
  const [low, high, deep] = [6.4, 8.7, 1.9];
  const [oak, wash, slates] = [0x4a362c, 0xd9b98a, 0x5d5a74];
  const lean = pickFloat(rng, -0.025, 0.025);
  const lift = (x: number) => 0.55 * (1 - (x / half) ** 2) + lean * x;
  const bays = 8;
  const wide = (half * 2) / bays;
  const ends = Array.from({ length: bays + 1 }, (_, i) => -half + i * wide);
  kit.at(0, 0, z, 0, () => {
    for (let i = 0; i < bays; i++) {
      const [x0, x1] = [ends[i], ends[i + 1]];
      const [y0, y1] = [low + lift(x0), low + lift(x1)];
      const across = [x1 - x0, y1 - y0, 0] as const;
      const home = rng() < 0.7;
      for (const yaw of [0, Math.PI]) {
        const front = yaw === 0;
        kit.at(0, 0, 0, yaw, () => {
          const [ax, ay] = front ? [x0, y0] : [-x1, y1];
          const run = [across[0], front ? across[1] : -across[1], 0] as const;
          tiled(kit, wash, art.daub, 2.6, [ax, ay, deep / 2], run, [0, high - low, 0]);
          for (const part of [0, 1])
            kit.sheet(
              'pane',
              0xffffff,
              [ax + run[0] * (0.17 + part * 0.33), ay + run[1] * (0.17 + part * 0.33) + 0.85, deep / 2 + 0.03],
              [run[0] * 0.33, run[1] * 0.33, 0],
              [0, 1.05, 0],
              0xffffff,
              pickFrom(rng, home ? art.lit : art.dark)
            );
          for (const [y, r] of [
            [0.06, 0.13],
            [0.8, 0.06],
            [1.95, 0.06],
            [2.24, 0.1],
          ])
            kit.rod('trim', oak, [ax, ay + y, deep / 2 + 0.03], [ax + run[0], ay + run[1] + y, deep / 2 + 0.03], r);
          for (const t of [0, 0.5]) {
            const [px, py] = [ax + run[0] * t, ay + run[1] * t];
            kit.box('trim', oak, [px, py, deep / 2 + 0.02], [t ? 0.09 : 0.2, high - low, 0.09]);
          }
          tiled(kit, slates, art.slate, 2.2, [ax, ay + high - low - 0.2, deep / 2 + 0.3], run, [
            0,
            1.35,
            -deep / 2 - 0.3,
          ]);
        });
      }
      kit.sheet('wall', tinted(oak, 0.5), [x0, y0, -deep / 2], [x1 - x0, y1 - y0, 0], [0, 0, deep]);
      kit.sheet('wall', 0x2a2136, [x0, y0, 0], [x1 - x0, y1 - y0, 0], [0, high - low + 1, 0]);
    }
    for (const side of [-1, 1])
      for (const dz of [-0.6, 0.6])
        kit.rod('solid', oak, [side * half, low - 2.1, dz], [side * (half - 2.4), low + lift(half - 2.4), dz], 0.11);
    for (const x of [-half / 3, half / 3]) glassLantern(kit, [x, low + lift(x), deep / 2 + 0.05], 0xffb659, 1.7);
  });
}

const TOWERS = [
  [-46, 34, 4.2, 0],
  [-31, 24, 3.4, 9],
  [-21, 43, 3.8, 14],
  [-13, 27, 2.6, 4],
  [2, 36, 5.2, 18],
  [12, 52, 3, 22],
  [21, 30, 4.4, 8],
  [33, 40, 3.2, 15],
  [47, 28, 4.6, 3],
] as const;

function wood(kit: StreetKit, seed: number, z: number) {
  const rng = makeRng(seed);
  const [half, step] = [84, kit.fine ? 2.4 : 4.8];
  kit.at(0, 0, z, Math.PI, () => {
    for (const [row, tall, colour] of [
      [0, 9.5, 0x2f2a48],
      [3, 6.5, 0x231f38],
    ] as const) {
      const bank = tall * 0.45;
      kit.sheet('trim', colour, [-half, 0, row], [half * 2, 0, 0], [0, bank, 0]);
      for (let x = -half + pickFloat(rng, 0, step); x < half; x += step * pickFloat(rng, 0.7, 1.3)) {
        const high = tall * pickFloat(rng, 0.45, 1);
        const wide = step * pickFloat(rng, 1.1, 1.7);
        kit.shape(TRIANGLE, 'trim', tinted(colour, pickFloat(rng, 0.85, 1.2)), [x, bank * 0.6, row], [wide, high, 1]);
      }
    }
  });
}

export function towers(kit: StreetKit, rng: Rng, z: number, scale: number) {
  const slide = pickFloat(rng, -9, 9);
  // A random number more from `rng` would change every street that follows.
  wood(kit, Math.round(slide * 1000), z - 9);
  kit.at(slide, 0, z, Math.PI, () => {
    for (const [x, h, r, back] of TOWERS) {
      const [tall, wide] = [h * scale * pickFloat(rng, 0.88, 1.12), r * scale];
      const stone = tinted(pickFrom(rng, [0x5a4f74, 0x4e4668, 0x665a7c]), pickFloat(rng, 0.8, 1.05));
      const at = x * scale;
      kit.shape(DRUM, 'trim', stone, [at, 0, -back], [wide, tall, wide]);
      kit.shape(
        DRUM,
        'trim',
        tinted(0xffffff, 1.1).multiply(stone),
        [at, tall * 0.94, -back],
        [wide * 1.16, tall * 0.06, wide * 1.16]
      );
      kit.shape(
        CONE,
        'trim',
        tinted(0x3a3658, 1),
        [at, tall - wide * 0.1, -back],
        [wide * 1.3, wide * 3.4, wide * 1.3]
      );
      if (r > 3.5) {
        kit.shape(DRUM, 'trim', stone, [at + wide * 1.05, tall * 0.62, -back], [wide * 0.38, tall * 0.34, wide * 0.38]);
        kit.shape(
          CONE,
          'trim',
          0x3a3658,
          [at + wide * 1.05, tall * 0.96 - wide * 0.1, -back],
          [wide * 0.52, wide * 1.5, wide * 0.52]
        );
      }
      for (let i = 0; i < 9; i++) {
        const turn = pickFloat(rng, -1.1, 1.1);
        const y = tall * pickFloat(rng, 0.42, 0.9);
        const glow = lit(0xffc06a, pickFloat(rng, 0.6, 1.2));
        const pane = [0.34 * scale, 0.8 * scale] as const;
        kit.at(at, y, -back, turn, () =>
          kit.sheet('glow', glow, [-pane[0] / 2, -pane[1] / 2, wide * 1.03], [pane[0], 0, 0], [0, pane[1], 0])
        );
      }
    }
  });
}
