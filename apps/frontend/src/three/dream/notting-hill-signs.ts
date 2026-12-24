import { paintTexture } from '../canvas-textures';
import { hangBoards } from '../stagecraft/notting-hill-boards';
import type { Ctx, Painter } from '../street-atlas';
import type { Stage } from '../world-set';
import { icing, loveHeart, SCRIPT, sweetBoard } from './camden-market-signs';

const SHOPS = {
  books: ['Portobello Love Stories', '#e8468f', '#ffffff'],
  records: ['Pop Records', '#7f6fd8', '#ffffff'],
  bakery: ['Cupcakes', '#46b8b0', '#ffffff'],
} as const;

function shopBoard(ctx: Ctx, w: number, h: number, [text, field, ink]: readonly [string, string, string]) {
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = ink;
  ctx.lineWidth = h * 0.03;
  ctx.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
  ctx.fillStyle = ink;
  for (const side of [0.05, 0.95]) loveHeart(ctx, w * side, h * 0.52, h * 0.3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = SCRIPT.replace('{}', `${h * 0.68}px`);
  ctx.fillText(text, w / 2, h * 0.53, w * 0.82);
}

function plate(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = '#fff6fa';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ff5fa8';
  ctx.lineWidth = h * 0.04;
  ctx.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88);
  ctx.fillStyle = '#e31b7c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = SCRIPT.replace('{}', `${h * 0.6}px`);
  ctx.fillText('Portobello Road', w / 2, h * 0.53, w * 0.76);
  for (const side of [0.07, 0.93]) loveHeart(ctx, w * side, h * 0.52, h * 0.3);
}

export const hangSweetBoards = (stage: Stage) =>
  hangBoards(stage, {
    books: { tall: 112, paint: (ctx, w, h) => shopBoard(ctx, w, h, SHOPS.books) },
    records: { tall: 112, paint: (ctx, w, h) => shopBoard(ctx, w, h, SHOPS.records) },
    bakery: { tall: 112, paint: (ctx, w, h) => shopBoard(ctx, w, h, SHOPS.bakery) },
    street: { tall: 256, paint: plate },
    title: (name) => paintTexture(1536, 192, (ctx) => shopBoard(ctx, 1536, 192, SHOPS[name])),
    plate: () => paintTexture(1280, 256, (ctx) => plate(ctx, 1280, 256)),
  });

export const nameBoard: Painter = (ctx, glow, w, h) => {
  sweetBoard('#ff8cc0', '#ffc6de')(ctx, glow, w, h);
  for (const layer of [ctx, glow]) {
    layer.save();
    layer.translate(w * 0.13, h * 0.03);
  }
  icing('Notting Hill', '#ffffff', '#e31b7c', undefined, 0.6)(ctx, glow, w * 0.74, h * 0.88);
  for (const layer of [ctx, glow]) layer.restore();
};

export const gelatoSign: Painter = (ctx, glow, w, h) => {
  sweetBoard('#fff6fa', '#ffe3ef', '#ff7db8')(ctx, glow, w, h);
  icing('Gelato', '#e31b7c', '#ffd6e6', undefined, 0.5)(ctx, glow, w, h);
};
