import { paintTexture } from '../canvas-textures';
import { gildedSign } from '../piazza-art';
import { fascia } from '../signboards';
import { crescent, gilded, star } from '../stagecraft/camden-market-signs';
import { hangBoards } from '../stagecraft/notting-hill-boards';
import type { Ctx, Painter } from '../street-atlas';
import type { Stage } from '../world-set';

const NAMES = { books: 'PORTOBELLO SPELLBOOKS', records: 'SINGING RECORDS', bakery: 'CAULDRON CAKES' } as const;

function plate(ctx: Ctx, w: number, h: number) {
  ctx.fillStyle = '#efe3c4';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#3a2350';
  ctx.lineWidth = h * 0.03;
  ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
  ctx.fillStyle = '#2c1a3e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${h * 0.4}px Georgia, serif`;
  ctx.fillText('PORTOBELLO ROAD', w / 2, h * 0.4, w * 0.8);
  ctx.font = `italic 600 ${h * 0.19}px Georgia, serif`;
  ctx.fillText('please keep to the left of the broomsticks', w / 2, h * 0.76, w * 0.8);
  crescent(ctx, w * 0.06, h * 0.45, h * 0.13, 1);
  crescent(ctx, w * 0.94, h * 0.45, h * 0.13, -1);
}

export const hangWizardBoards = (stage: Stage) =>
  hangBoards(stage, {
    books: fascia({ text: NAMES.books, ground: '#2a1c44', ink: '#f0cf82' }),
    records: fascia({ text: NAMES.records, ground: '#143a34', ink: '#f0cf82' }),
    bakery: fascia({ text: NAMES.bakery, ground: '#5a1f2c', ink: '#f0cf82' }),
    street: { tall: 256, paint: plate },
    title: (name) => gildedSign(NAMES[name]),
    plate: () => paintTexture(1280, 256, (ctx) => plate(ctx, 1280, 256)),
  });

const plank = (ctx: Ctx, w: number, h: number, ground: string) => {
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += h / 4) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(0, y, w, 2);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255, 220, 170, 0.05)' : 'rgba(0, 0, 0, 0.1)';
      ctx.fillRect(((i * 97 + y * 3) % w) - 60, y + ((i * 13) % (h / 4)), 150, 2);
    }
  }
  ctx.strokeStyle = '#b98d42';
  ctx.lineWidth = h * 0.035;
  ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
};

export const nameBoard: Painter = (ctx, glow, w, h) => {
  plank(ctx, w, h, '#2f1d42');
  glow.fillStyle = '#2a1c14';
  glow.fillRect(0, 0, w, h);
  for (const layer of [ctx, glow]) {
    layer.save();
    layer.translate(w * 0.1, 0);
  }
  gilded('NOTTING HILL', '#ffe09a', '#5a2f12', 0.75)(ctx, glow, w * 0.8, h);
  for (const layer of [ctx, glow]) layer.restore();
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? '#ffe09a' : '#8a6a34';
    for (const side of [-1, 1] as const) {
      crescent(layer, w / 2 + side * w * 0.44, h * 0.55, h * 0.2, side);
      star(layer, w / 2 + side * w * 0.468, h * 0.24, h * 0.055);
    }
  }
};

export const stallBoard =
  (word: string, small: string, ground: string): Painter =>
  (ctx, glow, w, h) => {
    plank(ctx, w, h, ground);
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === ctx ? '#ffdf96' : '#6a5030';
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * 0.5}px Georgia, serif`;
      layer.fillText(word, w / 2, h * 0.4, w * 0.86);
      layer.font = `italic 600 ${h * 0.2}px Georgia, serif`;
      layer.fillText(small, w / 2, h * 0.79, w * 0.86);
    }
  };
