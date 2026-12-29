import type { UvRect } from '../mesh-batch';
import { shopBoards } from '../stagecraft/marylebone-boards';
import type { Ctx, Painter } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { landedGift } from './arena-gear';
import {
  banner,
  barrier,
  brazier,
  capitolArt,
  GILT,
  noticePicture,
  SOOT,
  scoresPicture,
  screen,
  sentryBox,
} from './pieces';
import { flames, hovercraft, sponsorGifts } from './sky';

const PAVEMENT = 0.063;
const FACE = -15.4;
const LANE = 5.35;
const [WIDE, TALL] = [900, 86];
const BANNERS = [-4.65, 2.85, 7.85];

const SCORES = [
  ['KATNISS', 11],
  ['FINNICK', 10],
  ['JOHANNA', 9],
  ['GALE', 9],
  ['PEETA', 8],
] as const;

const supper: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#1d1b1c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e7c15a';
  ctx.lineWidth = 6;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  const draw = (layer: Ctx) => {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    for (const [text, y, size, ink] of [
      ['TONIGHT', 0.14, 0.13, '#ffb84a'],
      ['THE SCORES', 0.3, 0.12, '#f6efe0'],
      ['SUPPER', 0.52, 0.1, '#f4dc9a'],
      ['SERVED THROUGH', 0.64, 0.085, '#f4dc9a'],
      ['THE BROADCAST', 0.76, 0.085, '#f4dc9a'],
      ['NO SEAT UNWATCHED', 0.9, 0.06, '#e2483a'],
    ] as const) {
      layer.fillStyle = ink;
      layer.font = `700 ${h * size}px Georgia, serif`;
      layer.fillText(text, w / 2, h * y, w * 0.82);
    }
  };
  draw(ctx);
  glow.globalAlpha = 0.5;
  draw(glow);
};

function guardedLane(kit: StreetKit, scores: UvRect, notice: UvRect) {
  screen(kit, scores, [LANE, 4.78, FACE + 0.1], [3.7, 2.4]);
  kit.slab('solid', SOOT, [LANE, 4.34, FACE], [4, 0.52, 0.16]);
  kit.pane(notice, LANE, 4.14, FACE + 0.09, 3.7, 0.42);
  kit.rod('solid', GILT, [LANE - 2, 4.07, FACE + 0.06], [LANE + 2, 4.07, FACE + 0.06], 0.035);
  kit.rod('solid', GILT, [LANE - 2, 7.36, FACE + 0.06], [LANE + 2, 7.36, FACE + 0.06], 0.035);
  sentryBox(kit, [LANE + 0.95, PAVEMENT, FACE - 0.75]);
  barrier(kit, [LANE - 0.8, PAVEMENT, FACE - 0.3], 2.1);
}

export const marylebone: Restyle = {
  atlas: [2048, 512],
  *add({ kit, atlas, group, fine, onTick }) {
    const board = (text: string, field: string, ink = '#f4dc9a') => noticePicture(text, { field, ink, size: 0.56 });
    shopBoards(kit, {
      books: atlas.cell('books', WIDE, TALL, board("VICTORS' MEMOIRS & ALMANACS", '#1d1b1c')),
      cafe: atlas.cell('cafe', WIDE, TALL, board('THE LAUREL · VIEWING SUPPERS', '#7d1a1a')),
      bakery: atlas.cell('bakery', WIDE, TALL, board('BREAD OF TWELVE DISTRICTS', '#f1ede4', '#7d1a1a')),
      menu: atlas.cell('menu', 150, 210, supper),
    });
    const { banner: cloth } = capitolArt(atlas);
    const scores = atlas.cell('scores', 320, 208, scoresPicture(SCORES));
    const notice = atlas.cell(
      'lodgings',
      500,
      57,
      noticePicture("TRIBUTES' LODGINGS · NO ADMITTANCE", { field: '#f1ede4', ink: '#7d1a1a', size: 0.56 })
    );
    guardedLane(kit, scores, notice);
    for (const x of BANNERS) {
      for (const side of [-0.5, 0.5])
        kit.rod('solid', GILT, [x + side, 10.45, FACE], [x + side, 10.45, FACE + 0.9], 0.03);
      banner(kit, cloth, [x, 10.45, FACE + 0.9], [0.9, 4.2]);
    }
    const fires = [-1.95, 1.95].map((side) => brazier(kit, [LANE + side, PAVEMENT, FACE + 0.9], 1.15));
    onTick(flames(group, fires, 1.15));
    landedGift(kit, [0.75, PAVEMENT, -9.25], 0.6);
    if (fine) landedGift(kit, [-5.6, PAVEMENT, -11.2], 2.4);
    onTick(
      sponsorGifts(group, [
        { x: -3.2, z: -11.8, top: 15 },
        { x: 1.6, z: -10.4, top: 13, from: 0.4 },
        { x: 4.9, z: -12.9, top: 16, from: 0.75 },
        { x: -0.5, z: -13.6, top: 14, from: 0.2 },
      ])
    );
    onTick(hovercraft(group, [{ centre: [0, 21, -24], radius: 22, speed: 7, from: 17.5 }]));
  },
};
