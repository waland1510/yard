import type * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import type { Ctx, Painter } from '../street-atlas';
import type { Rect } from '../vehicle-atlas';
import { cachedTexture } from '../vehicle-kit';
import { ledBoard, notice, roadworks, shopBoard } from './signs';
import { riders, saloon } from './vehicle-art-riders';

export const ART_SHEET = [1024, 1024] as const;
export const ART = {
  subway: [0, 0, 640, 128],
  dock: [640, 0, 192, 288],
  totem: [832, 0, 192, 288],
  board: [0, 128, 384, 192],
  paper: [384, 128, 256, 192],
  sorry: [0, 320, 704, 112],
  bikes: [704, 320, 320, 112],
  mitten: [0, 432, 704, 112],
  eventually: [704, 432, 320, 64],
  ship: [704, 496, 320, 64],
  riderA: [0, 560, 160, 160],
  riderB: [160, 560, 160, 160],
  riderC: [320, 560, 160, 160],
  riderD: [480, 560, 160, 160],
  goose: [640, 560, 256, 160],
  rush: [0, 720, 224, 304],
  commuters: [224, 720, 224, 304],
  behind: [448, 720, 256, 176],
  saloon: [448, 896, 576, 128],
  berth: [704, 720, 320, 64],
  short: [704, 784, 320, 112],
} as const satisfies Record<string, Rect>;

export type ArtName = keyof typeof ART;

const SANS = '"Gill Sans", "Trebuchet MS", "Helvetica Neue", sans-serif';

const lines =
  (field: string, rows: readonly (readonly [text: string, size: number, ink: string, weight?: number])[]): Painter =>
  (ctx, _, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    const total = rows.reduce((sum, [, size]) => sum + size, 0);
    const gap = (h - total) / (rows.length + 1);
    let y = gap;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [text, size, ink, weight = 800] of rows) {
      ctx.font = `${weight} ${size}px ${SANS}`;
      ctx.fillStyle = ink;
      ctx.fillText(text, w / 2, y + size * 0.54, w * 0.92);
      y += size + gap;
    }
  };

export function mask(ctx: Ctx, x: number, y: number, size: number) {
  const dot = (colour: string, dx: number, dy: number, rx: number, ry: number) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x + dx * size, y + dy * size, rx * size, ry * size, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const side of [-1, 1]) {
    dot('#8f8d8a', side * 0.36, -0.38, 0.17, 0.2);
    dot('#1d1b1d', side * 0.36, -0.36, 0.09, 0.12);
  }
  dot('#8f8d8a', 0, 0, 0.56, 0.46);
  for (const side of [-1, 1]) dot('#1d1b1d', side * 0.24, 0, 0.24, 0.16);
  dot('#f2ede4', 0, 0.22, 0.24, 0.2);
  dot('#1d1b1d', 0, 0.12, 0.07, 0.055);
  for (const side of [-1, 1]) dot('#fff6da', side * 0.22, -0.01, 0.065, 0.065);
}

const totem: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#15324f';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffcf4a';
  ctx.beginPath();
  const [steps, left, top] = [4, w * 0.1, h * 0.42];
  const [tread, rise] = [(w * 0.8) / steps, (h * 0.28) / steps];
  ctx.moveTo(left, h * 0.76);
  for (let i = 0; i < steps; i++) {
    ctx.lineTo(left + i * tread, top + i * rise);
    ctx.lineTo(left + (i + 1) * tread, top + i * rise);
  }
  ctx.lineTo(w * 0.9, h * 0.76);
  ctx.fill();
  mask(ctx, w * 0.36, h * 0.24, 92);
  ctx.fillStyle = '#fff6da';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 42px ${SANS}`;
  ctx.fillText('SUBWAY', w / 2, h * 0.88, w * 0.9);
};

const commuters: Painter = (ctx, glow, w, h) => {
  lines('#2d6a63', [])(ctx, glow, w, h);
  mask(ctx, w / 2, h * 0.32, 150);
  ctx.fillStyle = '#fff3d2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 34px ${SANS}`;
  ['DO NOT FEED', 'THE OTHER', 'PASSENGERS'].forEach((text, i) => {
    ctx.fillText(text, w / 2, h * 0.66 + i * 36, w * 0.9);
  });
};

const PICTURES: Record<ArtName, Painter> = {
  subway: shopBoard('SUBWAY', '#16334d', '#fff4d4', 1),
  dock: lines('#0c2229', [
    ['1 BIKE HAS', 34, '#8ff0dc'],
    ['BOTH', 62, '#ffcf4a'],
    ['PEDALS', 50, '#ffcf4a'],
    ['Good luck.', 28, '#8ff0dc', 600],
  ]),
  totem,
  board: ledBoard([
    ['NEXT TRAIN', '2 MIN'],
    ['ONE AFTER', '2 MIN'],
    ['HONESTLY', '2 MIN'],
  ]),
  paper: notice({ title: 'IMPROVED!', lines: ['ESCALATOR', 'IS NOW', 'STAIRS'] }),
  sorry: lines('#f3c53c', [
    ['SORRY!  THE MUSICAL', 58, '#7a1f2a'],
    ['Now in its ninth detour', 30, '#2b2320', 600],
  ]),
  bikes: lines('#f4ead2', [
    ['CITY BIKES', 54, '#17585c'],
    ['Return it by Tuesday', 27, '#17585c', 600],
  ]),
  mitten: lines('#2f6f8f', [
    ['LOST A MITTEN?', 58, '#fff6da'],
    ['We have 4,012. All of them left.', 30, '#ffe08a', 600],
  ]),
  eventually: ledBoard(['EVENTUALLY']),
  ship: lines('#fdfbf3', [['SLOW GOOSE', 46, '#1f5b45']]),
  berth: lines('#1f5b45', [['WARD ISLAND, ISH', 38, '#fdfbf3']]),
  riderA: riders(['toque', 'raccoon']),
  riderB: riders(['asleep', 'tall']),
  riderC: riders(['beard', 'toque']),
  riderD: riders(['raccoon', 'hockey']),
  goose: lines('#fdfbf3', [
    ['PRIORITY', 40, '#1f5b45'],
    ['SEATING', 40, '#1f5b45'],
    ['FOR THE GOOSE', 30, '#b3262a'],
  ]),
  rush: lines('#e8e0cc', [
    ['RUSH HOUR', 36, '#b3262a'],
    ['6 to 10', 34, '#1c2530'],
    ['10 to 3', 34, '#1c2530'],
    ['3 to 7', 34, '#1c2530'],
    ['Plan ahead', 24, '#1c2530', 600],
  ]),
  commuters,
  behind: lines('#f4ead2', [
    ['NEXT CAR IN', 34, '#7a1f2a'],
    ['2 MINUTES', 44, '#7a1f2a'],
    ['(since Tuesday)', 26, '#2b2320', 600],
  ]),
  saloon,
  short: roadworks('NOT LOST,', 'JUST DETOURING'),
};

export function vehicleArt(): THREE.Texture {
  return cachedTexture('toronto-vehicle-art', () =>
    paintTexture(...ART_SHEET, (ctx) => {
      for (const name of Object.keys(ART) as ArtName[]) {
        const [x, y, w, h] = ART[name];
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.translate(x, y);
        PICTURES[name](ctx, ctx, w, h);
        ctx.restore();
      }
    })
  );
}
