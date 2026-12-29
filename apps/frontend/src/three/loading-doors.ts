import { type Hole, reveal } from './front-shapes';
import { type Shade, type StreetKit, shade, tinted } from './street-kit';

const IRON = 0x24282b;
const BACK = 0.22;
const LATH = 0.115;

export function rollerShutter(kit: StreetKit, hole: Hole, paint: Shade, side: Shade): void {
  const { x, y, w, h } = hole;
  const seam = tinted(0xffffff, 0.3).multiply(shade(paint));
  reveal(kit, hole, BACK, side, 0x6b655d);
  kit.at(x, y, -BACK, 0, () => {
    kit.sheet('solid', seam, [-w / 2, 0, 0], [w, 0, 0], [0, h, 0]);
    for (let at = 0.1; at < h; at += LATH)
      kit.sheet('solid', paint, [-w / 2, at, 0.028], [w, 0, 0], [0, LATH * 0.86, -0.008]);
    for (const edge of [-1, 1]) kit.box('solid', IRON, [edge * (w / 2 - 0.05), 0, 0.05], [0.1, h, 0.1]);
    kit.box('solid', IRON, [0, 0, 0.03], [w, 0.1, 0.07]);
    kit.box('iron', 0x8a8d8c, [0, 0.12, 0.06], [0.16, 0.05, 0.05]);
  });
}

const darker = (paint: Shade) => tinted(0xffffff, 0.6).multiply(shade(paint));

export function plankedLeaves(kit: StreetKit, w: number, h: number, paint: Shade, open = false): void {
  const [planks, batten] = [5, darker(paint)];
  if (!open) kit.sheet('trim', 0x101213, [-w / 2, 0, 0.014], [w, 0, 0], [0, h, 0]);
  for (const side of [-1, 1])
    kit.at((side * w) / 2, 0, 0, open ? side * 1.75 : 0, () => {
      for (let i = 0; i < planks; i++) {
        const tone = shade(paint)
          .clone()
          .multiplyScalar(0.84 + kit.extra() * 0.26);
        const [x, wide] = [(-side * (i + 0.5) * w) / 2 / planks, w / 2 / planks - 0.012];
        if (open) kit.slab('trim', tone, [x, h / 2, 0], [wide, h, 0.048]);
        else kit.sheet('trim', tone, [x - wide / 2, 0, 0.024], [wide, 0, 0], [0, h, 0]);
      }
      for (const at of [0.28, h - 0.42]) {
        kit.box('trim', batten, [(-side * w) / 4, at, 0.035], [w / 2 - 0.03, 0.13, 0.03]);
        kit.box('iron', IRON, [-side * 0.3, at + 0.035, 0.055], [0.62, 0.05, 0.02]);
      }
      kit.slab('trim', batten, [(-side * w) / 4, h / 2, 0.035], [0.1, h * 0.72, 0.03], [0, 0, side * 0.42]);
    });
}

export function loadingDoor(kit: StreetKit, { x, y, w, h }: Hole, paint: Shade): void {
  const frame = darker(paint);
  kit.at(x, y, 0, 0, () => {
    for (const edge of [-1, 1]) kit.box('trim', frame, [edge * (w / 2 + 0.05), 0, 0.05], [0.14, h + 0.08, 0.14]);
    kit.box('trim', frame, [0, h, 0.05], [w + 0.24, 0.14, 0.16]);
    plankedLeaves(kit, w, h, paint);
    kit.box('solid', 0x8d867b, [0, -0.14, 0.2], [w + 0.5, 0.14, 0.4]);
    for (const edge of [-1, 1])
      kit.rod('iron', IRON, [edge * (w / 2 + 0.16), 0.7, 0.05], [edge * (w / 2 + 0.16), 1.3, 0.05], 0.016);
  });
}
