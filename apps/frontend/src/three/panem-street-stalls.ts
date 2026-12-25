import { cord } from './cord';
import { DISC, DRUM } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { BULB, type Point, type Shade, type StreetKit, tinted } from './street-kit';

type Rng = () => number;
export type Goods = 'coal' | 'nets' | 'apples' | 'bread' | 'wool';

const [PLANK, POST, WICKER] = [0x8a6a48, 0x5e432c, 0xa9814e];

const CLOTHS: Record<Goods, readonly [Shade, Shade]> = {
  coal: [0x4a4a4c, 0x8d877c],
  nets: [0x2f6f78, 0xd8d2bf],
  apples: [0x4f6b34, 0xd8cda8],
  bread: [0xa6622f, 0xe0d2ac],
  wool: [0x7c4d6b, 0xd9cdbd],
};

/** Round on a desktop; eight facets on a phone, where a stall is a few pixels of colour. */
function lump(kit: StreetKit, colour: Shade, at: Point, size: Point) {
  if (kit.fine) kit.ball('trim', colour, at, size);
  else kit.shape(BULB, 'trim', colour, at, [size[0] * 1.15, size[1] * 1.15, size[2] * 1.15]);
}

const HEAPS: Record<Goods, (kit: StreetKit, rng: Rng, i: number) => void> = {
  coal: (kit, rng) => {
    for (let k = 0; k < (kit.fine ? 22 : 8); k++) {
      const up = k / 22;
      const r = 0.24 * (1 - up);
      kit.bud(
        'trim',
        tinted(0x232226, 0.8 + rng() * 0.8),
        [Math.cos(k * 2.4) * r, 0.05 + up * 0.26, Math.sin(k * 2.4) * r],
        kit.fine ? 0.075 : 0.12,
        k
      );
    }
  },
  nets: (kit, _, i) => {
    kit.shape(DRUM, 'trim', 0xb9a67e, [0, 0, 0], [0.24, 0.12, 0.24]);
    kit.shape(DISC, 'trim', 0xcdbb92, [0, 0.12, 0], [0.24, 0.24, 1], [-Math.PI / 2, 0, 0]);
    for (let k = 0; k < 4; k++)
      lump(
        kit,
        k % 2 ? 0xd8522f : 0x3f8f97,
        [Math.cos(k * 1.6 + i) * 0.17, 0.16, Math.sin(k * 1.6 + i) * 0.17],
        [0.07, 0.06, 0.06]
      );
  },
  apples: (kit, rng, i) => {
    kit.shape(DRUM, 'trim', WICKER, [0, 0, 0], [0.24, 0.14, 0.24]);
    kit.shape(DISC, 'trim', 0x5a3f24, [0, 0.13, 0], [0.23, 0.23, 1], [-Math.PI / 2, 0, 0]);
    for (let k = 0; k < (kit.fine ? 13 : 6); k++) {
      const r = 0.18 * Math.sqrt((k + 0.5) / 13);
      kit.shape(
        BULB,
        'trim',
        tinted([0xc23a2c, 0x9db23c, 0xd8842c][(i + (rng() < 0.15 ? 1 : 0)) % 3], 1),
        [Math.cos(k * 2.4) * r, 0.17 + (0.18 - r) * 0.5, Math.sin(k * 2.4) * r],
        [0.068, 0.062, 0.068]
      );
    }
  },
  bread: (kit, rng, i) => {
    for (let k = 0; k < 5; k++) {
      const long = i % 2 ? 0.3 : 0.16;
      lump(
        kit,
        tinted(0xb87436, 0.85 + rng() * 0.35),
        [(k % 3) * 0.17 - 0.17 + (k > 2 ? 0.08 : 0), 0.08 + (k > 2 ? 0.12 : 0), 0],
        [0.085, 0.085, long]
      );
    }
  },
  wool: (kit, _, i) => {
    for (let k = 0; k < 5; k++)
      lump(
        kit,
        [0xd8b25a, 0xa04a5e, 0x4f7f8c, 0xe6dcc8, 0x7a5a94][(i + k) % 5],
        [(k % 3) * 0.19 - 0.19 + (k > 2 ? 0.1 : 0), 0.1 + (k > 2 ? 0.15 : 0), 0.02],
        [0.11, 0.1, 0.11]
      );
  },
};

/** The honest end of the court: a trestle, a patched awning and something somebody made. Faces +z. */
export function districtStall(kit: StreetKit, rng: Rng, goods: Goods, board: UvRect) {
  const [w, d, top] = [2.6, 1, 0.86];
  const [dark, pale] = CLOTHS[goods];
  kit.box('trim', PLANK, [0, top - 0.07, 0], [w, 0.07, d]);
  for (const side of [-1, 1])
    for (const z of [-0.42, 0.42]) kit.box('trim', POST, [side * (w / 2 - 0.12), 0, z], [0.08, top - 0.07, 0.08]);
  const drop = 0.56;
  const panels = 6;
  for (let i = 0; i < panels; i++)
    kit.sheet(
      'trim',
      i % 2 ? pale : dark,
      [-w / 2 + (i * w) / panels, top - drop, d / 2 + 0.01],
      [w / panels, 0, 0],
      [0, drop, 0]
    );
  for (let i = 0; i < 4; i++) kit.at((i - 1.5) * 0.62, top, (i % 2) * 0.16 - 0.04, 0, () => HEAPS[goods](kit, rng, i));
  const tall = 2.5;
  for (const side of [-1, 1]) {
    kit.rod('trim', POST, [side * (w / 2), 0, -0.5], [side * (w / 2), tall, -0.5], 0.04);
    kit.rod('trim', POST, [side * (w / 2), 0, 0.62], [side * (w / 2), tall - 0.45, 0.62], 0.035);
  }
  const strips = 8;
  for (let i = 0; i < strips; i++) {
    const x = -w / 2 - 0.12 + (i * (w + 0.24)) / strips;
    const wide = (w + 0.24) / strips;
    const patch = i === 5;
    const colour = patch ? 0x9a8f6a : i % 2 ? pale : dark;
    kit.sheet('trim', colour, [x, tall - 0.5, 0.8], [wide, 0, 0], [0, 0.52, -1.36]);
    kit.sheet('trim', tinted(0x6a5f50, 0.8), [x + wide, tall - 0.51, 0.8], [-wide, 0, 0], [0, 0.52, -1.36]);
    kit.sheet('trim', colour, [x, tall - 0.68, 0.8], [wide, 0, 0], [0, 0.18, 0]);
  }
  const [bw, bh] = [1.25, 0.46];
  for (const side of [-1, 1])
    cord(kit, POST, [side * bw * 0.4, tall - 0.6, 0.72], [side * bw * 0.4, tall - 0.78, 0.72], 0.01);
  kit.pane(board, 0, tall - 0.78 - bh, 0.72, bw, bh);
  if (goods !== 'nets' || !kit.fine) return;
  const rope = 0xc6b58c;
  for (let i = 0; i <= 9; i++) {
    const x = -1.1 + i * 0.24;
    if (i < 9) kit.rod('trim', rope, [x, 2.42, -0.48], [x + 0.24, 1.3, -0.48], 0.006);
    if (i) kit.rod('trim', rope, [x, 2.42, -0.48], [x - 0.24, 1.3, -0.48], 0.006);
  }
}
