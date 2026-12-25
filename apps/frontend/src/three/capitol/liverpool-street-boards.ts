import { cutLetters } from '../raised-word';
import type { Ctx, Painter } from '../street-atlas';

const AMBER = '#ffb84a';
const CREAM = '#f2dfb4';
const SANS = '600 {} "Helvetica Neue", Arial, sans-serif';

const STATES = [
  'ARRIVED',
  'ARRIVED',
  'DUE 18:48',
  'ARRIVED',
  'DUE 18:53',
  'ARRIVED',
  'ARRIVED',
  'DUE 18:57',
  'ARRIVED',
  'ARRIVED',
  'DUE 19:02',
  'DELAYED',
] as const;
const ROWS = STATES.length / 2;

function print(layers: readonly Ctx[], text: string, x: number, y: number, size: number, ink: string, width: number) {
  for (const layer of layers) {
    layer.font = SANS.replace('{}', `${size}px`);
    layer.textAlign = 'left';
    layer.textBaseline = 'middle';
    layer.fillStyle = ink;
    layer.fillText(text, x, y, width);
  }
}

const arrivals: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#0c1013';
  ctx.fillRect(0, 0, w, h);
  const row = h / (ROWS + 1.2);
  const both = [ctx, glow];
  print(both, 'TRIBUTE TRAINS', w * 0.03, row * 0.62, row * 0.62, CREAM, w * 0.5);
  print(both, 'ALL DISTRICTS', w * 0.66, row * 0.66, row * 0.4, AMBER, w * 0.31);
  STATES.forEach((state, i) => {
    const [column, line] = [Math.floor(i / ROWS), i % ROWS];
    const [left, y] = [column * w * 0.5, row * (1.12 + line)];
    for (let k = 0; k < 13; k++) {
      ctx.fillStyle = (k + i) % 9 ? '#171d21' : '#1f262b';
      ctx.fillRect(left + w * 0.02 + k * w * 0.0362, y, w * 0.033, row * 0.86);
    }
    const middle = y + row * 0.45;
    print(both, `DISTRICT ${i + 1}`, left + w * 0.03, middle, row * 0.56, CREAM, w * 0.25);
    const ink = state === 'DELAYED' ? '#e2583c' : state === 'ARRIVED' ? '#d8c9a4' : AMBER;
    print(both, state, left + w * 0.3, middle, row * 0.4, ink, w * 0.18);
    ctx.fillStyle = '#05080a';
    ctx.fillRect(left, middle - 1, w * 0.5, 2);
  });
  ctx.fillStyle = '#05080a';
  ctx.fillRect(w * 0.5 - 2, row, 4, h - row);
};

const districtPlate =
  (district: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#5a1216';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e7c15a';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === ctx ? '#f4dc9a' : '#a08a5c';
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * 0.17}px Georgia, serif`;
      layer.fillText('DISTRICT', w / 2, h * 0.22, w * 0.78);
      layer.font = `700 ${h * 0.56}px Georgia, serif`;
      layer.fillText(district, w / 2, h * 0.62, w * 0.78);
    }
  };

export const SIGNS: Readonly<Record<string, Painter>> = {
  name: cutLetters({
    text: 'TRIBUTE TERMINUS',
    face: '#f4dc9a',
    edge: '#5a1216',
    font: '700 {} Georgia, "Times New Roman", serif',
    glow: 0.6,
  }),
  board: arrivals,
  six: districtPlate('12'),
  four: districtPlate('4'),
};
