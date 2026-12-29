import type { Hole } from './front-shapes';
import { inParts, partsOf } from './near-front';
import type { Stand } from './shop-stand';
import type { Stock } from './stock-art';
import { type Shade, type StreetKit, shade } from './street-kit';

export interface Inside {
  goods: (stand: Stand) => void;
  busy?: boolean;
  back: { stock: Stock; light: number } | { screen: Shade };
  lining: Shade;
}

const darker = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

function screen(kit: StreetKit, { x, y, w, h }: Hole, z: number, colour: Shade) {
  kit.sheet('ware', darker(colour, 0.92), [x - w / 2, y, z], [w, 0, 0], [0, h, 0], colour);
  const stripes = Math.max(3, Math.round(w / 0.32));
  for (let i = 0; i < stripes; i += 2)
    kit.sheet(
      'ware',
      darker(colour, 1.1),
      [x - w / 2 + (i * w) / stripes, y, z + 0.004],
      [w / stripes, 0, 0],
      [0, h, 0]
    );
  kit.sheet('ware', darker(colour, 0.7), [x - w / 2, y, z + 0.008], [w, 0, 0], [0, 0.06, 0]);
}

export function openShop(
  kit: StreetKit,
  hole: Hole,
  { goods, busy, back, lining }: Inside,
  { glass, deep, standsAt = glass, pane = true }: { glass: number; deep: number; standsAt?: number; pane?: boolean }
) {
  const { x, y, w, h } = hole;
  const [l, r, end] = [x - w / 2, x + w / 2, glass - deep];
  if (pane) kit.sheet('glass', 0xffffff, [l, y, glass], [w, 0, 0], [0, h, 0]);
  kit.sheet('ware', lining, [l, y, glass], [w, 0, 0], [0, 0, -deep]);
  kit.sheet('ware', darker(lining, 0.8), [l, y, glass], [0, 0, -deep], [0, h, 0]);
  kit.sheet('ware', darker(lining, 0.8), [r, y, end], [0, 0, deep], [0, h, 0]);
  kit.sheet('ware', darker(lining, 0.9), [l, y + h, end], [w, 0, 0], [0, 0, deep]);
  if ('screen' in back) screen(kit, hole, end, back.screen);
  else
    kit.room(
      {
        kind: 'shop',
        room: [w + 1.2, y + h + 0.4, 4.6, y],
        panes: [1, 1],
        light: back.light,
        warmth: 1,
        drapes: 0,
        stock: back.stock,
      },
      [x, y, end],
      [w, h]
    );
  const size = { width: w - 0.08, height: h, depth: deep + standsAt - glass - 0.04 };
  kit.at(x, y, end, 0, () =>
    inParts(kit, busy ? partsOf(w) : 1, (own) => goods({ kit: own, rng: own.extra, ...size }))
  );
}
