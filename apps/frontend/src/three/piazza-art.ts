import { paintTexture } from './canvas-textures';
import { cafeFront, upperWindow, windowAndDoor } from './market-pictures';
import type { UvRect } from './mesh-batch';
import { ARCADE, COUNTERS, ROWS } from './piazza-shops';
import { cutLetters } from './raised-word';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';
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

function boardOf(layer: Ctx, text: string, ground: string, w: number, h: number) {
  layer.fillStyle = ground;
  layer.fillRect(0, 0, w, h);
  layer.strokeStyle = '#b08a48';
  layer.lineWidth = 2;
  layer.strokeRect(5, 5, w - 10, h - 10);
  layer.textAlign = 'center';
  layer.textBaseline = 'middle';
  layer.font = `600 ${h * 0.56}px Georgia, serif`;
  layer.fillStyle = '#1a1412';
  layer.fillText(text, w / 2 + 2, h * 0.55 + 2, w * 0.86);
  layer.fillStyle = '#e3c27c';
  layer.fillText(text, w / 2, h * 0.55, w * 0.86);
}

const fascia =
  (text: string, ground: string): Painter =>
  (ctx, glow, w, h) => {
    boardOf(ctx, text, ground, w, h);
    glow.fillStyle = 'rgba(80, 52, 26, .4)';
    glow.fillRect(0, 0, w, h);
  };

const lampLit =
  (paint: (layer: Ctx, w: number, h: number) => void): Painter =>
  (ctx, glow, w, h) => {
    for (const [layer, dark] of [
      [ctx, 0.55],
      [glow, 0.42],
    ] as const) {
      paint(layer, w, h);
      layer.fillStyle = `rgba(10, 7, 8, ${dark})`;
      layer.fillRect(0, 0, w, h);
    }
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

const farewell = lampLit((layer, w, h) => {
  boardOf(layer, '', '#12302b', w, h);
  for (const [text, at] of [
    ['THANK YOU', 0.22],
    ['CALL AGAIN', 0.78],
  ] as const)
    layer.fillText(text, w * at, h * 0.55, w * 0.4);
  layer.save();
  layer.translate(w / 2, h / 2);
  layer.rotate(Math.PI / 4);
  layer.fillRect(-h * 0.13, -h * 0.13, h * 0.26, h * 0.26);
  layer.restore();
});

const directory: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#17332e';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#b08a48';
  ctx.lineWidth = 3;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e9c473';
  ctx.font = `700 ${h * 0.075}px Georgia, serif`;
  ctx.fillText('MARKET HALL', w / 2, h * 0.09, w * 0.84);
  ctx.fillRect(w * 0.1, h * 0.145, w * 0.8, 3);
  ctx.fillStyle = '#efe6cf';
  ctx.font = `500 ${h * 0.05}px Georgia, serif`;
  const names = [...ROWS, ...COUNTERS].map(({ name }) => name);
  for (const [i, name] of names.entries()) ctx.fillText(name, w / 2, h * (0.2 + i * 0.066), w * 0.84);
  ctx.fillStyle = '#e9c473';
  ctx.fillRect(w * 0.1, h * 0.855, w * 0.8, 3);
  ctx.font = `600 ${h * 0.056}px Georgia, serif`;
  ctx.fillText('The Lantern Café', w / 2, h * 0.92, w * 0.84);
  glow.fillStyle = 'rgba(80, 60, 34, .34)';
  glow.fillRect(0, 0, w, h);
};

const GROUNDS: Record<string, string> = {
  'Pippin & Rose': '#1d3b35',
  'The Tea Loft': '#4a1f2c',
  'Marlow Prints': '#243246',
  'Finch Toys': '#5a3a1c',
  'Quill & Co': '#2c2a36',
  'Honey & Rye': '#4a2c1a',
  Larkspur: '#2d3f2a',
  'Hallam Gloves': '#3a1c22',
};

interface Painted {
  arcade: readonly UvRect[];
  rows: readonly UvRect[];
  counters: readonly UvRect[];
  cafe: UvRect;
  upper: UvRect;
}

export interface PiazzaArt {
  name: UvRect;
  apples: UvRect;
  flowers: UvRect;
  dial: UvRect;
  shops: readonly UvRect[];
  prices: UvRect;
  rows: readonly UvRect[];
  counters: readonly UvRect[];
  cafe: UvRect;
  farewell: UvRect;
  directory: UvRect;
  painted?: Painted;
}

const paintedFronts = (atlas: StreetAtlas): Painted => ({
  arcade: ARCADE.map((shop, i) => atlas.cell(`front ${shop.name}`, 392, 338, windowAndDoor(shop, i > 3))),
  rows: ROWS.map((shop, i) => atlas.cell(`front ${shop.name}`, 240, 288, windowAndDoor(shop, i % 2 === 0))),
  counters: COUNTERS.map((shop, i) => atlas.cell(`front ${shop.name}`, 240, 288, windowAndDoor(shop, i > 0))),
  cafe: atlas.cell('cafe front', 560, 300, cafeFront),
  upper: atlas.cell('upper window', 128, 150, upperWindow),
});

export function piazzaArt(atlas: StreetAtlas, fine: boolean): PiazzaArt {
  const inside = (name: string, w: number, h: number) =>
    atlas.cell(
      name,
      w,
      h,
      lampLit((layer, wide, high) => boardOf(layer, name, '#17332e', wide, high))
    );
  return {
    name: atlas.cell('name', 1180, 150, gilded('COVENT GARDEN', 0.5)),
    dial: atlas.cell('dial', 260, 260, clockDial),
    prices: atlas.cell('prices', 200, 170, priceBoard),
    directory: atlas.cell('directory', 226, 300, directory),
    apples: atlas.cell('apples', 640, 92, gilded('APPLE MARKET', 0.36)),
    flowers: atlas.cell('flowers', 440, 92, gilded('FLOWERS', 0.36)),
    cafe: inside('THE LANTERN CAFÉ', 640, 72),
    shops: ARCADE.map(({ name }) => atlas.cell(name, 320, 56, fascia(name, GROUNDS[name]))),
    rows: ROWS.map(({ name }) => inside(name, 320, 56)),
    counters: COUNTERS.map(({ name }) => inside(name, 320, 56)),
    farewell: atlas.cell('farewell', 720, 84, farewell),
    ...(fine ? {} : { painted: paintedFronts(atlas) }),
  };
}
