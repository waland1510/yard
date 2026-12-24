import { paintTexture } from './canvas-textures';
import type { UvRect } from './mesh-batch';
import { cutLetters } from './raised-word';
import type { Painter, StreetAtlas } from './street-atlas';
import { clockDial } from './wall-clock';

export function gildedSign(word: string) {
  return paintTexture(1536, 192, (ctx) => {
    ctx.fillStyle = '#073936';
    ctx.fillRect(0, 0, 1536, 192);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#d49a48';
    ctx.strokeRect(9, 9, 1518, 174);
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 1500, 156);
    ctx.font = 'bold 143px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffdd89';
    ctx.shadowColor = '#ffa337';
    ctx.shadowBlur = 16;
    ctx.fillText(word, 768, 105, 1284);
    for (const x of [75, 1461]) {
      ctx.save();
      ctx.translate(x, 96);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-18, -18, 36, 36);
      ctx.restore();
    }
  });
}

const SERIF = '700 {} Georgia, "Times New Roman", serif';

const gilded = (text: string, glow: number) =>
  cutLetters({ text, face: '#e9c473', edge: '#5a3d16', font: SERIF, glow });

const fascia =
  (text: string, ground: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b08a48';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `600 ${h * 0.56}px Georgia, serif`;
    ctx.fillStyle = '#1a1412';
    ctx.fillText(text, w / 2 + 2, h * 0.55 + 2, w * 0.86);
    ctx.fillStyle = '#e3c27c';
    ctx.fillText(text, w / 2, h * 0.55, w * 0.86);
    glow.fillStyle = 'rgba(80, 52, 26, .4)';
    glow.fillRect(0, 0, w, h);
  };

const priceBoard: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#23282a';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#7a5434';
  ctx.lineWidth = 9;
  ctx.strokeRect(0, 0, w, h);
  ctx.fillStyle = '#efe8d8';
  ctx.textAlign = 'center';
  ctx.font = '700 27px "Marker Felt", "Comic Sans MS", cursive';
  ctx.fillText('CUT FLOWERS', w / 2, h * 0.24, w * 0.82);
  ctx.font = '500 23px "Marker Felt", "Comic Sans MS", cursive';
  ['roses  £6', 'peonies  £8', 'lavender  £4'].forEach((line, i) => {
    ctx.fillText(line, w / 2, h * (0.44 + i * 0.18), w * 0.8);
  });
  glow.fillStyle = 'rgba(60, 46, 30, .3)';
  glow.fillRect(0, 0, w, h);
};

export interface PiazzaArt {
  name: UvRect;
  apples: UvRect;
  flowers: UvRect;
  dial: UvRect;
  shops: readonly UvRect[];
  prices: UvRect;
}

export function piazzaArt(atlas: StreetAtlas): PiazzaArt {
  return {
    name: atlas.cell('name', 1180, 150, gilded('COVENT GARDEN', 0.5)),
    dial: atlas.cell('dial', 260, 260, clockDial),
    prices: atlas.cell('prices', 200, 170, priceBoard),
    apples: atlas.cell('apples', 640, 92, gilded('APPLE MARKET', 0.36)),
    flowers: atlas.cell('flowers', 440, 92, gilded('FLOWERS', 0.36)),
    shops: (
      [
        ['Pippin & Rose', '#1d3b35'],
        ['The Tea Loft', '#4a1f2c'],
        ['Marlow Prints', '#243246'],
        ['Finch Toys', '#5a3a1c'],
        ['Quill & Co', '#2c2a36'],
        ['Honey & Rye', '#4a2c1a'],
        ['Larkspur', '#2d3f2a'],
        ['Hallam Gloves', '#3a1c22'],
      ] as const
    ).map(([text, ground]) => atlas.cell(text, 320, 56, fascia(text, ground))),
  };
}
