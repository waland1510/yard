import type { UvRect } from '../mesh-batch';
import { nameBoard } from '../name-board';
import { FACETS, relit } from '../stagecraft/piccadilly-circus-plan';
import type { Painter } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { bannerPicture } from './emblem';
import { countdown } from './piccadilly-circus-clock';
import { AMBER, scoreLines, screenPicture } from './piccadilly-circus-screens';
import { GILT, screen } from './pieces';
import { hovercraft, searchlights } from './sky';

const FOOT = 4.55;
const TALL = 11.6;
const OUT = 0.5;
const SHOPS = [
  'WIGS & POWDER',
  'THE SPONSORS’ BUREAU',
  'THE GILDED SPOON',
  'TAILOR TO THE VICTORS',
  'ROSEWATER PERFUMERY',
  'ODDS & WAGERS',
  'FEATHERS & LACQUER',
];

const shopBoard = (text: string): Painter =>
  nameBoard({ text, field: '#f1ede4', ink: '#7d1a1a', edge: '#e7c15a', font: '700 {} Georgia, serif', size: 0.56 });

function shopSigns(kit: StreetKit, signs: readonly UvRect[]) {
  const out = kit.fine ? 0.76 : 1;
  let bay = 0;
  for (const { side, x, z, yaw, middle } of FACETS) {
    const [count, clear] = side ? [2, 10.5] : [3, 16.8];
    kit.at(x, 0, z, yaw, () => {
      for (let i = 0; i < count; i++) {
        const at = middle + ((i + 0.5) / count - 0.5) * clear;
        kit.slab('solid', GILT, [at, 3.62, out], [4.1, 0.7, 0.05]);
        kit.pane(signs[bay++], at, 3.31, out + 0.04, 3.96, 0.62);
      }
    });
  }
}

export const piccadillyCircus: Restyle = {
  without: ['piccadilly-screen', 'screen-reflections', 'piccadilly-shop-names', 'piccadilly-bills'],
  atlas: [1024, 1024],
  add: ({ kit, atlas, group, london, fine, onTick }) => {
    relit(london, [0xffb45e, 0xff8a5a]);
    const clock = atlas.cell(
      'countdown-screen',
      560,
      396,
      screenPicture({
        seal: [0.5, 0.115, 0.07],
        rules: [0.325, 0.665],
        lines: [
          { text: 'MANDATORY  VIEWING', size: 0.075, y: 0.255 },
          { text: 'UNTIL THE GAMES BEGIN', size: 0.07, y: 0.75, ink: AMBER },
          { text: 'EVERY DISTRICT IS WATCHING', size: 0.042, y: 0.88 },
        ],
      })
    );
    const scores = atlas.cell(
      'scores-screen',
      340,
      388,
      screenPicture({
        field: '#101a2c',
        rules: [0.2],
        lines: [
          { text: 'TRAINING SCORES', size: 0.075, y: 0.11, ink: AMBER },
          ...scoreLines([
            ['KATNISS', 11],
            ['PEETA', 8],
            ['FINNICK', 10],
            ['JOHANNA', 9],
            ['GALE', 9],
          ]),
        ],
      })
    );
    const long = atlas.cell('joint-banner', 72, 288, bannerPicture());
    const address = atlas.cell(
      'address-screen',
      340,
      388,
      screenPicture({
        field: '#2a0d10',
        seal: [0.5, 0.3, 0.2],
        lines: [
          { text: 'THE PRESIDENT', size: 0.085, y: 0.61 },
          { text: 'ADDRESSES PANEM', size: 0.085, y: 0.72 },
          { text: 'TONIGHT  ·  ALL SCREENS', size: 0.048, y: 0.87, ink: AMBER },
        ],
      })
    );
    shopSigns(
      kit,
      SHOPS.map((shop) => atlas.cell(shop, 300, 48, shopBoard(shop)))
    );

    for (const { side, x, z, yaw, middle } of FACETS)
      kit.at(x, 0, z, yaw, () => {
        if (side) screen(kit, side < 0 ? scores : address, [middle, FOOT, OUT], [10.2, TALL]);
        else screen(kit, clock, [0, FOOT, OUT], [16.4, TALL]);
      });
    for (const side of [-1, 1]) {
      kit.at(side * 8.45, 16.6, -23.2, side * 0.245, () => {
        kit.rod('solid', GILT, [-0.9, 0, 0], [0.9, 0, 0], 0.05);
        kit.pane(long, 0, -6, 0, 1.5, 6);
      });
    }
    onTick(countdown(group, [0, FOOT + TALL * 0.505, FACETS[1].z + OUT + 0.04], 3));
    if (fine)
      onTick(
        searchlights(group, [
          { at: [-13.6, 19.8, -28], reach: 70, speed: 0.2 },
          { at: [13.6, 19.8, -28], reach: 70, speed: 0.24, from: 2.1 },
        ])
      );
    onTick(hovercraft(group, [{ centre: [0, 30, -22], radius: 26, speed: 6.5, from: 16.2 }]));
  },
};
