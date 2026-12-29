import * as THREE from 'three';
import { DISC, type Hole, reveal, within } from './front-shapes';
import { GOLD, GRANITE, METAL, type Site } from './panem-houses-parts';
import { GOODS } from './panem-houses-wares';
import { lit, tinted } from './street-kit';

const CLOSE = 33;
const DEEP = 0.95;
const CLEAR = 0.03;

export const showcaseDepth = (site: Site) => (site.fine && within(site.kit, CLOSE) ? DEEP : 0);

interface Bay {
  bow?: number;
  lined?: number;
}

export function showcase(site: Site, hole: Hole, frame: number, { bow = 0, lined = 0.02 }: Bay = {}) {
  const { kit, art, shop, fine } = site;
  const { x, y, w, h } = hole;
  const deep = showcaseDepth(site);
  if (!deep) {
    kit.pane(shop.window, x, y, fine ? -frame : 0.04, w, h);
    if (fine) reveal(kit, hole, frame, tinted(shop.paint, 1.2), GOLD, METAL);
    return;
  }
  const back = deep - CLEAR;
  const [l, r] = [x - w / 2, x + w / 2];
  const wall = tinted(shop.stripe[1], 0.62);
  const dim = tinted(shop.stripe[1], 0.3);
  kit.sheet('ware', dim, [l, y, -back], [w, 0, 0], [0, h, 0], wall);
  kit.sheet('ware', dim, [l, y, -lined], [0, 0, lined - back], [0, h, 0], wall);
  kit.sheet('ware', dim, [r, y, -back], [0, 0, back - lined], [0, h, 0], wall);
  kit.sheet('ware', GRANITE, [l, y + 0.01, -0.02], [w, 0, 0], [0, 0, 0.02 - back]);
  kit.sheet('ware', 0x1c1a1c, [l, y + h - 0.01, -back], [w, 0, 0], [0, 0, back]);
  if (shop.trade === 'odds') {
    const wide = Math.min(w * 0.86, 2.6);
    kit.pane(art.screens[1], x, y + h * 0.3, 0.03 - back, wide, Math.min(wide * 0.5625, h * 0.66));
  } else {
    const high = Math.min(h * 0.5, w * 0.24);
    kit.sheet(
      'cutout',
      0xffffff,
      [x - high, y + h - high - 0.12, 0.03 - back],
      [high * 2, 0, 0],
      [0, high, 0],
      0xffffff,
      art.sunburst
    );
  }
  const lamps = Math.max(2, Math.round(w / 0.7));
  for (let i = 0; i < lamps; i++)
    kit.shape(
      DISC,
      'glow',
      lit(0xfff0cf, 3),
      [l + ((i + 0.5) / lamps) * w, y + h - 0.02, -back * 0.45],
      [0.06, 0.06, 1],
      [Math.PI / 2, 0, 0]
    );
  const sell = GOODS[shop.trade];
  const lots = Math.max(1, Math.round(w / 0.72));
  const size = Math.min(0.95, h * 0.44);
  const scale = new THREE.Matrix4().makeScale(size, size, size);
  kit.at(x, y, 0, 0, () =>
    kit.stall((own) => {
      for (let i = 0; i < lots; i++) {
        const at = ((i + 0.5) / lots - 0.5) * (w - 0.1);
        const tall = i % 2 ? 0.52 : 0.16;
        const z = (i % 2 ? -0.66 : -0.36) + bow * 0.42;
        own.relief('ware', tinted(shop.paint, 1.5), [at, 0, z], [0.42, tall, 0.4]);
        own.relief('ware', GOLD, [at, tall, z], [0.45, 0.025, 0.43]);
        own.at(at, tall + 0.025, z, (own.extra() - 0.5) * 0.7, () => {
          own.within(scale, () => sell(own, i));
        });
      }
    })
  );
  if (bow) return;
  kit.sheet('glass', 0xffffff, [l, y, -0.03], [w, 0, 0], [0, h, 0]);
  for (const side of [l + 0.02, r - 0.02]) kit.relief(METAL, GOLD, [side, y, -0.03], [0.04, h, 0.05]);
}
