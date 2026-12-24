import { DISC, type Hole, pierced } from './front-shapes';
import { type Casement, fitWindow } from './house-windows';
import { course } from './masonry';
import type { UvRect } from './mesh-batch';
import { lit, type Shade, type StreetKit, shade, tinted } from './street-kit';

type Cladding = 'boards' | 'seams' | 'panels';
type Rect = readonly [x0: number, y0: number, x1: number, y1: number];

const CLADDINGS: readonly Cladding[] = ['boards', 'panels', 'seams'];
const PIECE: Record<Cladding, readonly [width: number, height: number, gap: number]> = {
  boards: [0.15, 99, 0.013],
  seams: [0.42, 99, 0],
  panels: [0.86, 0.62, 0.018],
};
const CONCRETE = 0xcfc9bd;
const ZINC = 0x7f8789;
const OUT = 0.95;
const FOOT = 3.98;
const PARAPET = 1.05;

interface CornerTower {
  width: number;
  height: number;
  paint: number;
  accent: number;
  turn: number;
  casement: Casement;
  window: UvRect;
  from: number;
  storey: number;
}

const cuts = (from: number, to: number, step: number) => {
  const list = [from];
  for (let at = (Math.floor(from / step + 1e-4) + 1) * step; at < to - 1e-3; at += step) list.push(at);
  return [...list, to];
};

function clad(kit: StreetKit, kind: Cladding, paint: Shade, tones: readonly number[], [x0, y0, x1, y1]: Rect) {
  const [across, up, gap] = PIECE[kind];
  const [xs, ys] = [cuts(x0, x1, across), cuts(y0, y1, up)];
  const base = shade(paint);
  for (let i = 1; i < xs.length; i++) {
    for (let k = 1; k < ys.length; k++) {
      const [column, row] = [Math.floor(xs[i - 1] / across + 1e-3), Math.floor(ys[k - 1] / up + 1e-3)];
      const pick = (offset: number) =>
        tones[(((column * 7 + row * 13 + offset) % tones.length) + tones.length) % tones.length];
      const colour = base.clone().multiplyScalar(pick(0));
      const under = k === ys.length - 1 ? colour.clone().multiplyScalar(pick(17) * 0.86) : colour;
      const [w, h] = [xs[i] - xs[i - 1] - gap, ys[k] - ys[k - 1] - (up < 90 ? gap : 0)];
      kit.sheet('trim', colour, [xs[i - 1] + gap / 2, ys[k - 1], 0], [w, 0, 0], [0, h, 0], under);
      if (kind === 'seams' && i > 1)
        kit.box('trim', colour.clone().multiplyScalar(0.92), [xs[i - 1], y0, 0.014], [0.026, y1 - y0, 0.028]);
    }
  }
}

export function cornerTower(kit: StreetKit, tower: CornerTower): void {
  const { width, height, paint, accent, turn, window, from, storey } = tower;
  const [body, wide] = [shade(paint), width - 0.16];
  const top = height + PARAPET;
  if (!kit.fine) {
    kit.box('wall', body, [0, FOOT, 0.28], [wide, top - FOOT, OUT * 2 - 0.56]);
    for (let y = from + 1.05; y < height; y += storey) kit.pane(window, 0, y, OUT + 0.02, 1.7, 1.55);
    kit.slab('solid', CONCRETE, [0, top + 0.08, 0.2], [width + 0.1, 0.16, 1.7]);
    return;
  }
  const kind = CLADDINGS[turn % CLADDINGS.length];
  const tones = Array.from({ length: 47 }, () => 0.84 + kit.extra() * 0.26);
  const floors = Math.max(1, Math.round((height - from) / storey));
  const joint = tinted(0x26221f, 1);
  const holes = Array.from(
    { length: floors },
    (_, i): Hole => ({ x: 0, y: from + i * storey + 1 - FOOT, w: wide - 0.9, h: 1.72 })
  );
  kit.at(0, FOOT, OUT, 0, () => {
    const high = top - FOOT;
    const skin = (x0: number, y0: number, x1: number, y1: number) => {
      if (kind !== 'seams') kit.sheet('trim', joint, [x0, y0, -0.014], [x1 - x0, 0, 0], [0, y1 - y0, 0]);
      clad(kit, kind, body, tones, [x0, y0, x1, y1]);
    };
    pierced(wide, high, holes, skin);
    holes.forEach((hole) => {
      const [on, luck] = [kit.extra() < 0.2, kit.extra()];
      const room = [wide, storey, 1] as const;
      fitWindow(kit, hole, { casement: tower.casement, brick: body, trim: CONCRETE, lit: on, luck, room });
      slab(kit, wide, hole.y - 1);
    });
  });
  for (const side of [-1, 1]) {
    kit.at((side * wide) / 2, FOOT, OUT / 2, (side * Math.PI) / 2, () => {
      const rect: Rect = [-OUT / 2, 0, OUT / 2, top - FOOT];
      if (kind !== 'seams') kit.sheet('trim', joint, [-OUT / 2, 0, -0.014], [OUT, 0, 0], [0, top - FOOT, 0]);
      clad(kit, kind, body.clone().multiplyScalar(0.94), tones, rect);
    });
  }
  blade(kit, accent, [(turn % 2 ? 1 : -1) * (wide / 2 + 0.03), top]);
  soffit(kit, wide);
  kit.box('iron', ZINC, [0, top, OUT / 2 - 0.1], [wide + 0.12, 0.05, OUT + 0.36]);
}

function slab(kit: StreetKit, wide: number, y: number) {
  if (y < 0.2) return;
  course(kit, CONCRETE, [-wide / 2 - 0.05, wide / 2 + 0.05], y - 0.13, 0.26, 0.07);
}

function blade(kit: StreetKit, accent: number, [x, top]: readonly [number, number]) {
  const [foot, high] = [FOOT + 0.35, top + 1.1 - FOOT - 0.35];
  kit.slab('solid', tinted(accent, 0.8), [x, foot + high / 2, OUT + 0.1], [0.09, high, 0.66]);
  for (let y = foot + 1.4; y < top; y += 3) kit.slab('iron', ZINC, [x, y, OUT - 0.06], [0.13, 0.1, 0.12]);
}

function soffit(kit: StreetKit, wide: number) {
  kit.sheet('trim', 0x5b4a3a, [-wide / 2, FOOT, 0], [wide, 0, 0], [0, 0, OUT]);
  for (const x of [-0.9, 0.9]) {
    kit.shape(DISC, 'iron', 0x2b2f30, [x, FOOT - 0.006, OUT * 0.55], [0.085, 0.085, 1], [Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'glow', lit(0xfff0cf, 1), [x, FOOT - 0.01, OUT * 0.55], [0.055, 0.055, 1], [Math.PI / 2, 0, 0]);
  }
}
