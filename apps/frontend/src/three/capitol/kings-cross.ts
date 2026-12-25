import { steamPlumes } from '../marylebone-art';
import { nameBoard } from '../name-board';
import { engine, FUNNEL, WALL } from '../stagecraft/kings-cross-engine';
import type { Painter } from '../street-atlas';
import type { Restyle } from '../world-set';
import { bannerPicture } from './emblem';
import { capitolDress, LIVERY, trainWay } from './kings-cross-train';
import { barrier, broadcastPicture, GILT, screen, sentryBox, torch } from './pieces';
import { flames, hovercraft } from './sky';

const PAVED = 0.055;
const CARPET = { near: -13.6, far: -27.3, half: 1.25 };
const TOWER_FACE = WALL + 1.2;
const PIER_FACE = WALL + 0.62;

const ROWS = [
  ['18:42', 'DISTRICT TWELVE', '1'],
  ['18:51', 'DISTRICT FOUR', '1'],
  ['19:00', 'DISTRICT SEVEN', '1'],
  ['NOW', 'STAND BEHIND THE LINE', '!'],
] as const;

const arrivals: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#0c0a0b';
  ctx.fillRect(0, 0, w, h);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#ffb84a';
    layer.font = '700 24px "Courier New", monospace';
    layer.textBaseline = 'middle';
    ROWS.forEach((row, i) => {
      for (const [k, x] of [14, 120, w - 44].entries()) layer.fillText(row[k], x, 22 + i * 34);
    });
  }
};

export const kingsCross: Restyle = {
  signs: {
    name: nameBoard({
      text: 'KING’S CROSS  ·  TRIBUTE TRAINS',
      field: '#7d1a1a',
      ink: '#f4dc9a',
      edge: '#e7c15a',
      font: '700 {} Georgia, serif',
      glow: 0.5,
    }),
    departures: arrivals,
  },
  add: ({ kit, atlas, group, fine, onTick }) => {
    trainWay(kit);
    onTick(engine(group, fine, LIVERY, capitolDress));
    const { steam, time } = steamPlumes(group);
    steam(...FUNNEL, 5.5, 6);
    onTick((t) => {
      time.value = t;
    });

    const cloth = atlas.cell('long-banner', 120, 320, bannerPicture());
    const hang = (x: number, top: number, z: number, w: number) => {
      kit.rod('solid', GILT, [x - w / 2 - 0.12, top, z], [x + w / 2 + 0.12, top, z], 0.04);
      kit.pane(cloth, x, top - (w * 8) / 3, z, w, (w * 8) / 3);
    };
    hang(0, 11.95, TOWER_FACE, 2.4);
    for (const side of [-1, 1]) hang(side * 15.9, 12.3, PIER_FACE, 1.2);

    const live = atlas.cell(
      'platform-screen',
      352,
      192,
      broadcastPicture('THE  TRIBUTES  ARRIVE', 'PLATFORM ONE  ·  KEEP THE CARPET CLEAR')
    );
    screen(kit, live, [8.2, 5.25, WALL + 0.3], [8.1, 4.42]);

    const { near, far, half } = CARPET;
    kit.floor('solid', GILT, -half - 0.12, far, half + 0.12, near, 0.072);
    kit.floor('solid', 0x8f1d1b, -half, far, half, near + 0.1, 0.08);

    const fires = [];
    for (const side of [-1, 1]) {
      for (const z of [-14.3, -20.1]) fires.push(torch(kit, [side * 1.85, PAVED, z]));
      barrier(kit, [side * 4.25, PAVED, -20.1], 3.8);
      barrier(kit, [side * 4.9, PAVED, -23.3], 5.2);
      sentryBox(kit, [side * 3.3, PAVED, -24.4]);
    }
    onTick(flames(group, fires));
    onTick(hovercraft(group, [{ centre: [0, 31, -34], radius: 22, speed: 5.5, from: 5.9 }]));
  },
};
