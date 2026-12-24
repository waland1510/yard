import type { Layer, Shade, StreetKit } from './street-kit';

export type Node = readonly [x: number, y: number];

export interface Bar {
  layer?: Layer;
  colour: Shade;
  thick: number;
  deep: number;
}

export function strut(kit: StreetKit, bar: Bar, [x0, y0]: Node, [x1, y1]: Node, z: number): void {
  const { layer = 'solid', colour, thick, deep } = bar;
  const [dx, dy] = [x1 - x0, y1 - y0];
  const share = thick / Math.max(1e-6, Math.hypot(dx, dy));
  const [nx, ny] = [-dy * share, dx * share];
  const [near, far] = [z + deep / 2, z - deep / 2];
  kit.sheet(layer, colour, [x0 - nx / 2, y0 - ny / 2, near], [dx, dy, 0], [nx, ny, 0]);
  if (!kit.fine) return;
  kit.sheet(layer, colour, [x0 - nx / 2, y0 - ny / 2, far], [dx, dy, 0], [0, 0, deep]);
  kit.sheet(layer, colour, [x0 + nx / 2, y0 + ny / 2, near], [dx, dy, 0], [0, 0, -deep]);
}

export interface TrussLook {
  chord: Bar;
  web: Bar;
  crossed?: boolean;
}

export function truss(kit: StreetKit, look: TrussLook, top: readonly Node[], low: readonly Node[], z: number): void {
  const { chord, crossed } = look;
  const web = kit.fine ? look.web : { ...look.web, thick: look.web.thick * 1.4 };
  for (let i = 0; i < top.length; i++) {
    strut(kit, web, low[i], top[i], z);
    if (i === 0) continue;
    strut(kit, chord, low[i - 1], low[i], z);
    strut(kit, chord, top[i - 1], top[i], z);
    if (crossed || i % 2) strut(kit, web, low[i - 1], top[i], z);
    if (crossed || i % 2 === 0) strut(kit, web, top[i - 1], low[i], z);
  }
}

export function nodes(count: number, at: (share: number) => Node): Node[] {
  return Array.from({ length: count + 1 }, (_, i) => at(i / count));
}
