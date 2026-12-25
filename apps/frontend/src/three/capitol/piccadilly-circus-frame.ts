import { DISC, DRUM, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { GOLD, torch } from '../panem-fire';
import { BLACK_GLASS } from '../panem-regalia';
import { FACETS } from '../stagecraft/piccadilly-circus-plan';
import { lit, type StreetKit, tinted } from '../street-kit';

const [FOOT, HEAD] = [4.45, 16.25];
const DIM = tinted(GOLD, 0.62);

function rail(kit: StreetKit, x: number, wide: number, up: number, thick: number) {
  kit.slab('trim', BLACK_GLASS, [x, up, 0.5], [wide, thick, 0.42]);
  for (const edge of [-1, 1]) kit.slab('trim', GOLD, [x, up + (edge * thick) / 2, 0.73], [wide, 0.07, 0.09]);
}

/** Gold fins that step out towards the street, taller in the middle. */
function pylon(kit: StreetKit, side: number) {
  kit.at(side * 8.42, 0, -23.86, side * 0.245, () => {
    for (const [dx, wide, top, out, tone] of [
      [0, 0.34, 18.7, 0.92, GOLD],
      [-0.36, 0.26, 17.9, 0.74, DIM],
      [0.36, 0.26, 17.9, 0.74, DIM],
    ] as const)
      kit.box('trim', tone, [dx, 4, out / 2 + 0.2], [wide, top - 4, out]);
    kit.box('trim', BLACK_GLASS, [0, 3.2, 0.62], [1.72, 0.9, 1.2]);
    kit.box('trim', GOLD, [0, 4.1, 0.62], [1.84, 0.1, 1.3]);
    for (const dx of [-0.19, 0.19]) kit.slab('glow', lit(0xffb04a, 1.5), [dx, 10.9, 1.02], [0.035, 13, 0.03]);
  });
  return torch(kit, [side * 8.3, 18.6, -23.2], 0.7, 1.35);
}

/** The seal in front of a sunrise that the Capitol had moved here. */
function crest(kit: StreetKit, badge: UvRect) {
  const [y, z] = [19.3, -23];
  const rays = kit.fine ? 25 : 13;
  for (let i = 0; i < rays; i++) {
    const turn = (i / (rays - 1) - 0.5) * Math.PI * 1.06;
    const long = i % 2 ? 1.5 : 2.3 - Math.abs(turn) * 0.5;
    kit.slab(
      'trim',
      i % 2 ? DIM : GOLD,
      [Math.sin(turn) * (1.05 + long / 2), y + Math.cos(turn) * (1.05 + long / 2), z - 0.1 - (i % 2) * 0.05],
      [0.15, long, 0.1],
      [0, 0, -turn]
    );
  }
  kit.shape(DISC, 'trim', BLACK_GLASS, [0, y, z + 0.1], [1.3, 1.3, 1]);
  kit.shape(RING, 'trim', GOLD, [0, y, z + 0.1], [1.32, 1.32, 1.6]);
  kit.pane(badge, 0, y - 1.12, z + 0.13, 2.24, 2.24);
}

export function gildedWall(kit: StreetKit, name: UvRect, badge: UvRect) {
  for (const { side, x, z, yaw, middle } of FACETS)
    kit.at(x, 0, z, yaw, () => {
      const wide = side ? 10.5 : 16.7;
      for (const up of [FOOT - 0.19, HEAD + 0.19]) rail(kit, middle, wide, up, 0.38);
      kit.slab('glow', lit(0xffb866, 1.3), [middle, HEAD + 0.42, 0.62], [wide, 0.035, 0.05]);
      if (side) {
        const end = middle + side * 5.36;
        kit.slab('trim', BLACK_GLASS, [end, 10.35, 0.5], [0.4, 12.6, 0.5]);
        for (const dx of [-0.2, 0.2]) kit.slab('trim', GOLD, [end + dx, 10.35, 0.78], [0.08, 12.6, 0.1]);
        kit.box('trim', GOLD, [end, 16.65, 0.5], [0.66, 0.18, 0.7]);
        kit.shape(DRUM, 'trim', DIM, [end, 16.8, 0.5], [0.2, 0.5, 0.2]);
        kit.ball('trim', GOLD, [end, 17.5, 0.5], [0.3, 0.3, 0.3]);
      }
    });
  kit.box('trim', BLACK_GLASS, [0, 16.62, -23.2], [13.4, 1.94, 0.34]);
  for (const up of [16.6, 18.52]) kit.box('trim', GOLD, [0, up, -23.12], [13.7, 0.09, 0.42]);
  kit.pane(name, 0, 16.74, -22.99, 13, 1.7);
  crest(kit, badge);
  return [-1, 1].map((side) => pylon(kit, side));
}

/** The archer was loosed once, for the opening. Nobody can reach the arrow. */
export function strayArrow(kit: StreetKit) {
  const [x, y, z] = [6.3, 17.75, -23];
  const at = (k: number) => [x - k * 0.62, y - k * 0.86, z + k * 0.95] as const;
  kit.rod('trim', 0xf2c765, at(-0.1), at(1.25), 0.035);
  for (const turn of [0, 1.05, 2.1]) kit.slab('trim', 0xb3261f, at(1.12), [0.34, 0.03, 0.42], [0.72, -0.55, turn]);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3;
    const reach = 0.24 + (i % 3) * 0.12;
    kit.rod('trim', 0x050608, [x, y, z + 0.03], [x + Math.cos(a) * reach, y + Math.sin(a) * reach, z + 0.03], 0.014);
  }
}
