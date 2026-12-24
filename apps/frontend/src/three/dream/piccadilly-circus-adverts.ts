import { paintTexture } from '../canvas-textures';
import { blob, type Ctx, line, oval, shaded, stamped } from '../stagecraft/piccadilly-circus-brush';
import type { Piece } from '../stagecraft/piccadilly-circus-living';
import { car, cloud, house, lift, SCENE_H, SCENE_W, sky, sun } from './piccadilly-circus-house';

export const ADVERT_SHEET = [2048, 1664] as const;
const [BILL_W, BILL_H] = [640, 727];

const CELLS = {
  sky: [0, 0, SCENE_W, SCENE_H],
  house: [1200, 0, 760, 640],
  sun: [1700, 1070, 260, 260],
  lift: [1480, 650, 104, 122],
  car: [1600, 650, 280, 120],
  cloud: [1480, 790, 210, 110],
  scent: [0, 830, BILL_W, BILL_H],
  shoes: [650, 830, BILL_W, BILL_H],
  bottle: [1300, 920, 330, 430],
  squeeze: [1640, 920, 130, 120],
  puff: [1790, 920, 120, 120],
  heel: [1300, 1360, 400, 290],
  twinkle: [1720, 1360, 110, 110],
} as const satisfies Record<string, Piece['cell']>;

const script = 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive';

function words(c: Ctx, text: string, y: number, size: number, ink: string, font = script) {
  c.font = font.replace('{}', `${size}px`);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  c.fillText(text, BILL_W / 2, y, BILL_W * 0.9);
}

function rays(c: Ctx, [x, y]: readonly [number, number], tones: readonly [string, string]) {
  c.fillStyle = tones[0];
  c.fillRect(0, 0, BILL_W, BILL_H);
  c.fillStyle = tones[1];
  for (let i = 0; i < 16; i++) {
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, 1000, (i * Math.PI) / 8, (i * Math.PI) / 8 + Math.PI / 16);
    c.fill();
  }
}

function scent(c: Ctx) {
  rays(c, [320, 400], ['#d9f4ee', '#c4ece4']);
  words(c, 'Pink Mist', 96, 128, '#ef2f86');
  words(c, 'SMELLS LIKE FRIDAY', 672, 46, '#b0427a', '900 {} "Avenir Next", Arial, sans-serif');
}

function shoes(c: Ctx) {
  rays(c, [320, 440], ['#ffe6f0', '#ffd0e2']);
  words(c, 'Two Left Feet?', 92, 104, '#ef2f86');
  words(c, 'BUY TWO PAIRS', 672, 54, '#b0427a', '900 {} "Avenir Next", Arial, sans-serif');
  oval(c, 'rgba(176, 66, 122, 0.22)', 320, 594, 270, 26);
}

function bottle(c: Ctx) {
  blob(c, shaded(c, [20, 0, 310, 0], '#ff8fbe', '#ffd3e5', '#ff6fa9'), [
    [165, 424],
    [30, 320],
    [4, 200],
    [60, 120],
    [165, 170],
    [270, 120],
    [326, 200],
    [300, 320],
  ]);
  blob(c, 'rgba(255, 255, 255, 0.55)', [
    [52, 240],
    [50, 176],
    [96, 158],
    [76, 210],
  ]);
  c.fillStyle = '#fff7fa';
  c.fillRect(92, 246, 146, 74);
  c.font = script.replace('{}', '58px');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#ef2f86';
  c.fillText('Mist', 165, 284, 136);
  c.fillStyle = '#f2c45c';
  c.fillRect(138, 86, 54, 78);
  c.fillRect(126, 74, 78, 18);
  for (const side of [-1, 1])
    blob(c, '#ef2f86', [
      [165, 128],
      [165 + side * 30, 92],
      [165 + side * 92, 92],
      [165 + side * 84, 156],
    ]);
  oval(c, '#c71f6b', 165, 128, 15);
}

function squeeze(c: Ctx) {
  line(c, '#f2c45c', 13, [
    [4, 64],
    [44, 60],
  ]);
  oval(c, shaded(c, [30, 0, 130, 0], '#ffb3d2', '#ef4f97'), 84, 60, 44, 38);
  line(c, '#f2c45c', 8, [
    [124, 60],
    [128, 116],
  ]);
}

function puff(c: Ctx) {
  oval(c, 'rgba(255, 255, 255, 0.75)', 60, 60, 54);
  c.font = '92px Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#ff5fa2';
  c.fillText('♥', 60, 66);
}

function heel(c: Ctx) {
  blob(c, '#c71f6b', [
    [330, 104],
    [372, 110],
    [366, 250],
    [360, 284],
    [348, 284],
    [346, 210],
  ]);
  blob(c, shaded(c, [0, 60, 380, 200], '#ff9ac5', '#f03f8e', '#d81b78'), [
    [6, 270],
    [30, 232],
    [120, 214],
    [220, 140],
    [300, 60],
    [366, 44],
    [388, 110],
    [330, 150],
    [250, 226],
    [160, 274],
    [60, 284],
  ]);
  blob(c, 'rgba(255, 255, 255, 0.45)', [
    [250, 128],
    [310, 72],
    [336, 72],
    [280, 140],
  ]);
  for (const side of [-1, 1])
    blob(c, '#fff3b8', [
      [120, 218],
      [120 + side * 24, 186],
      [120 + side * 62, 190],
      [120 + side * 52, 240],
    ]);
  oval(c, '#ffc64a', 120, 220, 13);
}

function twinkle(c: Ctx) {
  blob(c, '#ffffff', [
    [55, 0],
    [59, 51],
    [110, 55],
    [59, 59],
    [55, 110],
    [51, 59],
    [0, 55],
    [51, 51],
  ]);
  oval(c, 'rgba(255, 236, 160, 0.8)', 55, 55, 13);
}

const PAINTERS: Record<keyof typeof CELLS, (c: Ctx) => void> = {
  sky,
  house,
  sun,
  lift,
  car,
  cloud,
  scent,
  shoes,
  bottle,
  squeeze,
  puff,
  heel,
  twinkle,
};

export const advertSheet = (scale = 1) =>
  paintTexture(ADVERT_SHEET[0] * scale, ADVERT_SHEET[1] * scale, (c) => {
    c.scale(scale, scale);
    for (const [name, cell] of Object.entries(CELLS)) stamped(c, cell, () => PAINTERS[name as keyof typeof CELLS](c));
  });

const metres = ([, , w, h]: Piece['cell'], pixels: number) => [w / pixels, h / pixels] as const;
const inScene = (cell: Piece['cell'], x: number, y: number, pivot: Piece['pivot'] = [0.5, 0]): Piece => ({
  cell,
  at: [x, y],
  size: metres(cell, 80),
  pivot,
});
const onBill = (cell: Piece['cell'], x: number, y: number, pivot: Piece['pivot'] = [0.5, 0.5]): Piece => ({
  cell,
  at: [(x - BILL_W / 2) / 61.5, (BILL_H - y) / 61.5],
  size: metres(cell, 61.5),
  pivot,
});

export type ScenePart = 'sky' | 'sun' | 'cloud' | 'cloud2' | 'house' | 'lift' | 'car';
export const SCENE: readonly (readonly [ScenePart, Piece])[] = [
  ['sky', inScene(CELLS.sky, 0, 0)],
  ['sun', inScene(CELLS.sun, -5.4, 7.9, [0.5, 0.5])],
  ['cloud', inScene(CELLS.cloud, 0, 8)],
  ['cloud2', inScene(CELLS.cloud, 0, 6.6)],
  ['house', inScene(CELLS.house, 0, 1.15)],
  ['lift', inScene(CELLS.lift, 0, 1.25)],
  ['car', inScene(CELLS.car, 0, 0.35)],
];

export type ScentPart = 'scent' | 'puff1' | 'puff2' | 'puff3' | 'puff4' | 'squeeze' | 'bottle';
export const SCENT: readonly (readonly [ScentPart, Piece])[] = [
  ['scent', onBill(CELLS.scent, 320, 727, [0.5, 0])],
  ['squeeze', onBill(CELLS.squeeze, 340, 262, [0, 0.5])],
  ['puff1', onBill(CELLS.puff, 280, 250)],
  ['puff2', onBill(CELLS.puff, 280, 250)],
  ['puff3', onBill(CELLS.puff, 280, 250)],
  ['puff4', onBill(CELLS.puff, 280, 250)],
  ['bottle', onBill(CELLS.bottle, 320, 620, [0.5, 0])],
];

export type ShoePart = 'shoes' | 'left' | 'right' | 'star1' | 'star2' | 'star3';
export const SHOES: readonly (readonly [ShoePart, Piece])[] = [
  ['shoes', onBill(CELLS.shoes, 320, 727, [0.5, 0])],
  ['left', onBill(CELLS.heel, 230, 440, [0.1, 0])],
  ['right', onBill(CELLS.heel, 170, 604, [0.1, 0])],
  ['star1', onBill(CELLS.twinkle, 150, 250)],
  ['star2', onBill(CELLS.twinkle, 520, 300)],
  ['star3', onBill(CELLS.twinkle, 500, 540)],
];
