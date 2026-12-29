import { darker, peg, WHOLE } from './court-kit';
import { DISC, made } from './front-shapes';
import { FLANK, SKIRT } from './southbank-van-galley';
import type { VanPictures } from './southbank-van-paint';
import { bevelled } from './street-furniture';
import { type Point, type StreetKit, tinted } from './street-kit';

const [CREAM, PINK] = [0xf3e6cb, 0xd4697d];
const [CHROME, RUBBER, PANE] = [0xc9cdcf, 0x17191b, 0x4d6067];
const LINE = tinted(CREAM, 0.42);
const TAIL = { upper: 2.2, skirt: 2.24 } as const;

const FAR_WINDOW = made(
  [
    [
      [-1.5, 1.46, 0],
      [-0.6, 1.46, 0],
      [-0.6, 2.08, 0],
      [-1.16, 2.08, 0],
    ],
  ],
  ([x, y]) => [(-x - 0.6) / 0.9, (y - 1.46) / 0.62]
);

function glazed(kit: StreetKit, [x, y, z]: Point, [w, h]: readonly [number, number]) {
  kit.shape(bevelled(w + 0.07, h + 0.07, 0.03, 0.012), 'iron', RUBBER, [x, y, z], WHOLE);
  kit.sheet('iron', PANE, [x - w / 2, y - h / 2, z + 0.016], [w, 0, 0], [0, h, 0], 0x9db4b9);
  kit.sheet('iron', 0xb9cdd0, [x - w * 0.36, y - h / 2, z + 0.017], [w * 0.16, 0, 0], [w * 0.3, h, 0]);
}

function lamps(kit: StreetKit, side: number) {
  const x = side * 0.8;
  kit.shape(bevelled(0.17, 0.34, 0.05, 0.02), 'iron', CHROME, [x, 0.76, 0.015], WHOLE);
  for (const [i, tone] of [0xe08a24, 0xc42a26, 0xece8dc].entries())
    kit.shape(
      bevelled(0.125, i === 1 ? 0.12 : 0.075, 0.03, 0.012),
      'iron',
      tone,
      [x, [0.88, 0.77, 0.655][i], 0.045],
      WHOLE
    );
}

export function tail(kit: StreetKit, { plate, tail: words }: VanPictures) {
  kit.at(-TAIL.upper, 0, 0, -Math.PI / 2, () => {
    for (const side of [-1, 1]) {
      const x = side * 0.39;
      kit.shape(bevelled(0.755, 1.14, 0.036, 0.014), 'iron', tinted(CREAM, 0.97), [x, 1.6, 0.002], WHOLE);
      glazed(kit, [x, 1.86, 0.022], [0.46, 0.4]);
      for (const y of [1.16, 1.6, 2.06]) {
        const out = side * 0.79;
        kit.shape(bevelled(0.09, 0.06, 0.02, 0.006), 'iron', CHROME, [out, y, 0.018], WHOLE);
        peg(kit, 'iron', CHROME, [side * 0.775, y - 0.04, 0.026], [side * 0.775, y + 0.04, 0.026], 0.011);
      }
      peg(kit, 'iron', CHROME, [side * 0.075, 1.3, 0.06], [side * 0.075, 1.48, 0.06], 0.013);
      for (const y of [1.32, 1.46]) kit.box('iron', CHROME, [side * 0.075, y - 0.01, 0.036], [0.022, 0.02, 0.05]);
    }
    kit.shape(DISC, 'iron', 0x50565a, [0.075, 1.24, 0.021], [0.016, 0.016, 1]);
    kit.shape(bevelled(1.66, 0.04, 0.05, 0.012), 'iron', CHROME, [0, 2.2, 0.012], WHOLE);
  });
  kit.at(-TAIL.skirt, 0, 0, -Math.PI / 2, () => {
    for (const side of [-1, 1]) lamps(kit, side);
    kit.pane(words, 0, 0.76, 0.004, 1.24, 0.17);
    kit.shape(bevelled(0.62, 0.15, 0.02, 0.006), 'iron', RUBBER, [0, 0.64, 0.004], WHOLE);
    kit.pane(plate, 0, 0.572, 0.016, 0.58, 0.135, 0xf2c62e);
    kit.shape(bevelled(1.96, 0.16, 0.16, 0.04), 'iron', CHROME, [0, 0.42, 0.09], WHOLE);
    kit.shape(bevelled(0.86, 0.012, 0.11, 0.004), 'solid', RUBBER, [0, 0.504, 0.1], WHOLE);
    for (const side of [-1, 1])
      kit.shape(bevelled(0.09, 0.24, 0.07, 0.025), 'solid', RUBBER, [side * 0.62, 0.43, 0.19], WHOLE);
    peg(kit, 'iron', 0x6d7072, [0.66, 0.27, -0.3], [0.66, 0.27, 0.13], 0.032);
    kit.shape(DISC, 'solid', 0x0c0d0e, [0.66, 0.27, 0.1315], [0.024, 0.024, 1]);
  });
}

export function farFlank(kit: StreetKit, { name, flank, window }: VanPictures) {
  kit.at(0, 0, 0, Math.PI, () => {
    kit.shape(FAR_WINDOW, 'iron', 0x2b2f31, [0, 0, FLANK + 0.002], WHOLE);
    kit.shape(FAR_WINDOW, 'pane', 0xffffff, [-0.05, 0.075, FLANK + 0.005], [0.95, 0.95, 1], [0, 0, 0], window);
    for (const [x, y, w, h] of [
      [-0.532, 1.0, 0.012, 1.14],
      [-1.632, 1.0, 0.012, 0.5],
      [-1.16, 2.13, 0.64, 0.012],
    ])
      kit.sheet('iron', LINE, [x, y, FLANK + 0.003], [w, 0, 0], [0, h, 0]);
    kit.shape(bevelled(0.15, 0.03, 0.04, 0.01), 'iron', CHROME, [-0.68, 1.345, FLANK + 0.02], WHOLE);
    peg(kit, 'iron', CHROME, [-1.5, 1.52, FLANK - 0.02], [-1.6, 1.62, FLANK + 0.2], 0.013);
    kit.shape(bevelled(0.06, 0.26, 0.18, 0.02), 'iron', PINK, [-1.61, 1.72, FLANK + 0.24], WHOLE);

    glazed(kit, [0.72, 1.78, FLANK + 0.004], [1.1, 0.4]);
    kit.box('iron', RUBBER, [0.72, 1.57, FLANK + 0.016], [0.03, 0.42, 0.014]);
    kit.box('iron', CHROME, [0.65, 1.76, FLANK + 0.022], [0.025, 0.08, 0.02]);
    kit.sheet('pane', 0xffffff, [-0.36, 1.1, FLANK + 0.004], [2.2, 0, 0], [0, 0.36, 0], 0xffffff, name);

    const [vent, deep] = [1.8, FLANK + 0.004];
    kit.sheet('iron', 0x15181a, [vent - 0.19, 1.66, deep], [0.38, 0, 0], [0, 0.28, 0]);
    for (let i = 0; i < 6; i++)
      kit.slab('iron', darker(CREAM, 0.86), [vent, 1.68 + i * 0.048, deep + 0.012], [0.38, 0.008, 0.045], [0.7, 0, 0]);
    for (const side of [-1, 1]) kit.box('iron', CREAM, [vent + side * 0.2, 1.64, deep + 0.01], [0.025, 0.32, 0.04]);
    for (const y of [1.635, 1.945]) kit.box('iron', CREAM, [vent, y, deep + 0.01], [0.425, 0.025, 0.04]);

    kit.sheet('pane', 0xffffff, [-1.0, 0.44, SKIRT + 0.004], [1.8, 0, 0], [0, 0.48, 0], 0xffffff, flank);
    kit.shape(DISC, 'iron', darker(PINK, 0.6), [1.98, 0.8, SKIRT + 0.002], [0.085, 0.085, 1]);
    kit.shape(bevelled(0.13, 0.13, 0.03, 0.012), 'iron', CHROME, [1.98, 0.8, SKIRT + 0.012], WHOLE);
  });
}
