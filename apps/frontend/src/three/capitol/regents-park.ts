import { gateName } from '../stagecraft/regents-park-gate';
import type { Painter } from '../street-atlas';
import type { Restyle } from '../world-set';
import { emblem } from './emblem';
import { landedGift, SOOT, supplies, target, tributePlate } from './pieces';
import { hovercraft, songbirds, sponsorGifts } from './sky';
import { ordersPicture } from './tower-hill-orders';

const PAVEMENT = 0.07;
const PATH = 0.085;
const NOTICE = { x: -6.55, z: -9.86 };

const name: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#14231a';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e7c15a';
  ctx.lineWidth = 4;
  ctx.strokeRect(7, 7, w - 14, h - 14);
  glow.globalAlpha = 0.7;
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#f4dc9a';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `700 ${h * 0.58}px Georgia, serif`;
    layer.fillText('REGENT’S  PARK  ARENA', w / 2, h * 0.54, w * 0.72);
    for (const x of [0.075, 0.925]) emblem(layer, w * x, h * 0.5, h * 0.32);
  }
};

export const regentsPark: Restyle = {
  without: ['park-name', 'park-sunrise', 'park-dapples'],
  atlas: [1024, 512],
  add: ({ kit, atlas, group, onTick }) => {
    gateName(kit, atlas.cell('name', 1010, 124, name));
    const rules = atlas.cell(
      'arena-rules',
      480,
      250,
      ordersPicture([
        { text: 'TRAINING WOODS', size: 0.15, y: 0.36, ink: '#8f1d1b' },
        { text: 'TRIBUTES WAIT ON THEIR PLATES', size: 0.085, y: 0.56 },
        { text: 'GIFTS FALL WITHOUT WARNING', size: 0.085, y: 0.7 },
        { text: 'THE SONGBIRDS REPEAT WHAT THEY HEAR', size: 0.062, y: 0.85 },
      ])
    );
    kit.slab('solid', SOOT, [NOTICE.x, 1.72, NOTICE.z], [2.36, 1.24, 0.06]);
    kit.pane(rules, NOTICE.x, 1.14, NOTICE.z + 0.04, 2.24, 1.16);
    for (const side of [-1, 1]) kit.box('solid', SOOT, [NOTICE.x + side * 1.22, 0.06, NOTICE.z], [0.12, 2.5, 0.12]);

    for (const side of [-1, 1]) tributePlate(kit, [side * 3.3, PAVEMENT, -7.3]);
    tributePlate(kit, [0, PATH, -13.6]);
    landedGift(kit, [-1.2, PATH, -11.9], 0.6);
    supplies(kit, [3.1, PAVEMENT, -12.2], 1.3, -0.3);
    target(kit, [6.4, PAVEMENT, -8.9], -0.25);

    onTick(
      sponsorGifts(group, [
        { x: -0.6, z: -12.6, top: 16 },
        { x: 1.5, z: -19.5, top: 20, from: 0.4 },
      ])
    );
    onTick(
      songbirds(group, [
        { centre: [0, 6.3, -12], radius: 3.6, speed: 2.6 },
        { centre: [-4, 7.6, -14.5], radius: 5.5, speed: -3, from: 1.7 },
        { centre: [3.5, 9.2, -17], radius: 6.5, speed: 3.4, from: 3.9 },
        { centre: [-1, 5.2, -9.6], radius: 2.4, speed: -2.2, from: 5.1 },
        { centre: [5.6, 4.4, -10.4], radius: 1.8, speed: 2, from: 0.6 },
      ])
    );
    onTick(hovercraft(group, [{ centre: [0, 25, -18], radius: 15, speed: 4.5, from: 12.3 }]));
  },
};
