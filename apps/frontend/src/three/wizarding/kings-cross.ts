import { broomRider, owls } from '../enchantments';
import { steamPlumes } from '../marylebone-art';
import { nameBoard } from '../name-board';
import { engine, FUNNEL } from '../stagecraft/kings-cross-engine';
import type { Painter } from '../street-atlas';
import { clockDial } from '../wall-clock';
import type { Restyle } from '../world-set';
import { breach } from './kings-cross-breach';
import { skyExpress, skyRails } from './kings-cross-railway';
import { PLATFORM, pillar, stuckTrolley } from './kings-cross-trolley';

const dial: Painter = (ctx, glow, w, h) => {
  clockDial(ctx, glow, w, h);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#7d1420';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `italic 700 ${w * 0.115}px Georgia, serif`;
    layer.fillText('You are late', w / 2, h * 0.3, w * 0.62);
  }
};

const ROWS = [
  ['11:00', 'School Express', '9¾'],
  ['11:07', 'Castle Halt', '9¾'],
  ['11:13', 'Platform moved', '?'],
  ['NOW', 'Mind the wall', '!'],
] as const;

export const kingsCross: Restyle = {
  signs: {
    name: nameBoard({
      text: 'KING’S CROSS · 9¾',
      field: '#2a1016',
      ink: '#f3d58c',
      edge: '#a87b35',
      font: '700 {} Georgia, serif',
    }),
    dial,
    departures: (ctx, glow, w, h) => {
      ctx.fillStyle = '#0c0a10';
      ctx.fillRect(0, 0, w, h);
      for (const layer of [ctx, glow]) {
        layer.fillStyle = '#ffc45e';
        layer.font = '700 25px Georgia, serif';
        layer.textBaseline = 'middle';
        ROWS.forEach((row, i) => {
          for (const [k, x] of [14, 120, w - 62].entries()) layer.fillText(row[k], x, 22 + i * 34);
        });
      }
    },
  },
  add: ({ kit, atlas, group, fine, onTick }) => {
    onTick(breach(group, fine));
    onTick(engine(group, fine, { paint: 0x9c1f26, trim: 0xc99a45, dark: 0x1a171c, lamp: 0xffd28a }));
    skyRails(kit);
    onTick(skyExpress(group));
    pillar(kit, atlas.cell('platform', 200, 170, PLATFORM));
    onTick(stuckTrolley(group, fine));

    const { steam, time } = steamPlumes(group);
    steam(...FUNNEL, 5.5, 6);
    onTick((t) => {
      time.value = t;
    });
    if (!fine) return;
    steam(FUNNEL[0] + 0.5, FUNNEL[1] + 0.6, FUNNEL[2] + 0.1, 7.5, 7.5);
    onTick(
      owls(
        group,
        [
          { centre: [0, 11.5, -19], radius: 7, speed: 3 },
          { centre: [4, 14, -22], radius: 9, speed: -3.4, from: 2 },
          { centre: [-3, 16.5, -24], radius: 12, speed: 3.8, from: 4 },
        ],
        fine
      )
    );
    onTick(broomRider(group, { centre: [6, 19, -26], radius: 13, speed: 6, from: 1 }, 0x1d2a44, 0xb88a3c, fine));
  },
};
