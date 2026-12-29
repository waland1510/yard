import { nameBoard } from '../name-board';
import type { Ctx, Painter } from '../street-atlas';

const SERIF = '"Rockwell", "Clarendon", Georgia, serif';
const HARLEQUIN = ['#7a3f9c', '#e0762a', '#2f8f7a', '#c93348'];

function lozenges(c: Ctx, x0: number, x1: number, h: number) {
  const step = h / 3;
  for (let i = 0; x0 + i * step * 0.5 < x1; i++)
    for (let row = -1; row < 4; row++) {
      const [x, y] = [x0 + i * step * 0.5, (row + (i % 2) / 2 + 0.5) * step];
      c.fillStyle = HARLEQUIN[(i + row * 2 + 8) % 4];
      c.beginPath();
      c.moveTo(x, y - step / 2);
      c.lineTo(x + step / 2, y);
      c.lineTo(x, y + step / 2);
      c.lineTo(x - step / 2, y);
      c.fill();
    }
}

/** The long painted board that runs round the corner. */
export const jokersBoard: Painter = (ctx, light, w, h) => {
  ctx.fillStyle = '#2a1440';
  ctx.fillRect(0, 0, w, h);
  lozenges(ctx, 0, w * 0.17, h);
  lozenges(ctx, w * 0.83, w, h);
  ctx.fillStyle = '#e8b84a';
  for (const x of [w * 0.17, w * 0.83 - 6]) ctx.fillRect(x, 0, 6, h);
  for (const y of [0, h - 8]) ctx.fillRect(0, y, w, 8);
  light.globalAlpha = 0.75;
  for (const layer of [ctx, light]) {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `900 ${h * 0.56}px ${SERIF}`;
    layer.lineJoin = 'round';
    if (layer === ctx) {
      layer.strokeStyle = '#7c2030';
      layer.lineWidth = h * 0.09;
      layer.strokeText('OXFORD CIRCUS', w / 2, h * 0.41, w * 0.6);
    }
    layer.fillStyle = '#ffd36a';
    layer.fillText('OXFORD CIRCUS', w / 2, h * 0.39, w * 0.6);
    layer.font = `italic 700 ${h * 0.16}px Georgia, serif`;
    layer.fillStyle = '#f4d9a8';
    layer.fillText('Purveyors of nonsense since last Tuesday', w / 2, h * 0.81, w * 0.6);
    for (const side of [-1, 1]) {
      const x = w / 2 + side * w * 0.31;
      layer.fillStyle = '#ffd36a';
      layer.beginPath();
      for (let i = 0; i < 10; i++) {
        const [r, a] = [i % 2 ? h * 0.06 : h * 0.13, (i * Math.PI) / 5 - Math.PI / 2];
        layer.lineTo(x + Math.cos(a) * r, h * 0.8 + Math.sin(a) * r);
      }
      layer.fill();
    }
  }
};

export const jokeBoard = (text: string, field: string, size = 0.58): Painter =>
  nameBoard({ text, field, ink: '#ffdc8a', edge: '#d99a3a', font: `900 {} ${SERIF}`, size, glow: 0.7 });

type Shelf = (c: Ctx, x: number, y: number, s: number, i: number) => void;

const rockets: Shelf = (c, x, y, s, i) => {
  c.fillStyle = HARLEQUIN[i % 4];
  c.fillRect(x - s * 0.16, y - s * 0.72, s * 0.32, s * 0.72);
  c.fillStyle = '#ffd36a';
  c.fillRect(x - s * 0.16, y - s * 0.46, s * 0.32, s * 0.12);
  c.beginPath();
  c.moveTo(x - s * 0.24, y - s * 0.7);
  c.lineTo(x, y - s);
  c.lineTo(x + s * 0.24, y - s * 0.7);
  c.fill();
};

const noses: Shelf = (c, x, y, s, i) => {
  c.strokeStyle = '#241318';
  c.lineWidth = s * 0.06;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.arc(x + side * s * 0.22, y - s * 0.62, s * 0.17, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = i % 3 ? '#5a2f1a' : '#c8b8a0';
    c.beginPath();
    c.ellipse(x + side * s * 0.17, y - s * 0.22, s * 0.21, s * 0.09, side * 0.35, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = i % 2 ? '#e88a6c' : '#d8504a';
  c.beginPath();
  c.ellipse(x, y - s * 0.42, s * 0.11, s * 0.18, 0, 0, Math.PI * 2);
  c.fill();
};

const jars: Shelf = (c, x, y, s, i) => {
  c.fillStyle = 'rgba(255, 246, 220, 0.75)';
  c.fillRect(x - s * 0.28, y - s * 0.72, s * 0.56, s * 0.72);
  for (let k = 0; k < 12; k++) {
    c.fillStyle = HARLEQUIN[(k + i) % 4];
    c.beginPath();
    c.arc(x + ((k % 4) - 1.5) * s * 0.13, y - s * (0.1 + Math.floor(k / 4) * 0.15), s * 0.075, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = HARLEQUIN[(i + 1) % 4];
  c.fillRect(x - s * 0.3, y - s * 0.84, s * 0.6, s * 0.14);
};

const window =
  (shelf: Shelf, motto: string): Painter =>
  (ctx, light, w, h) => {
    for (const layer of [ctx, light]) {
      const back = layer.createLinearGradient(0, 0, 0, h);
      back.addColorStop(0, layer === ctx ? '#ffc56e' : '#8a5a24');
      back.addColorStop(1, layer === ctx ? '#a85a28' : '#4a2410');
      layer.fillStyle = back;
      layer.fillRect(0, 0, w, h);
      for (let row = 0; row < 3; row++) {
        const y = h * (0.42 + row * 0.27);
        if (layer === light) layer.globalAlpha = 0.45;
        for (let i = 0; i < 4; i++) shelf(layer, w * (0.15 + i * 0.235), y, w * 0.22, i + row * 3);
        layer.fillStyle = '#4a2413';
        layer.fillRect(0, y, w, h * 0.025);
      }
      layer.globalAlpha = 1;
    }
    ctx.fillStyle = '#f6e6c0';
    ctx.fillRect(w * 0.08, h * 0.03, w * 0.84, h * 0.115);
    ctx.fillStyle = '#7c2030';
    ctx.font = `900 ${h * 0.075}px ${SERIF}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(motto, w / 2, h * 0.09, w * 0.78);
    ctx.fillStyle = '#3a1c12';
    ctx.fillRect(w / 2 - w * 0.014, 0, w * 0.028, h);
  };

export const WINDOWS: readonly Painter[] = [
  window(rockets, 'PLEASE DO TOUCH'),
  window(noses, 'NOSES: 2 FOR 1'),
  window(jars, 'TASTE AT OWN RISK'),
];

const papered =
  (motto: string, paper: readonly [string, string]): Painter =>
  (ctx, light, w, h) => {
    for (const layer of [ctx, light]) {
      const back = layer.createLinearGradient(0, 0, 0, h);
      back.addColorStop(0, layer === ctx ? paper[0] : '#7a4c1e');
      back.addColorStop(1, layer === ctx ? paper[1] : '#33190c');
      layer.fillStyle = back;
      layer.fillRect(0, 0, w, h);
      layer.fillStyle = 'rgba(255, 226, 160, 0.16)';
      for (let i = 0; i < 9; i += 2) layer.fillRect((i * w) / 9, 0, w / 9, h);
    }
    ctx.fillStyle = 'rgba(58, 24, 14, 0.4)';
    for (let row = 0; row < 7; row++)
      for (let i = 0; i < 5; i++) {
        const [x, y] = [(i + 0.5 + (row % 2) * 0.5) * (w / 5), h * (0.24 + row * 0.115)];
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const [r, a] = [k % 2 ? w * 0.012 : w * 0.03, (k * Math.PI) / 4];
          ctx.lineTo(x + Math.sin(a) * r, y + Math.cos(a) * r);
        }
        ctx.fill();
      }
    for (const layer of [ctx, light]) {
      if (layer === light) layer.globalAlpha = 0.6;
      layer.fillStyle = '#f6e6c0';
      layer.fillRect(w * 0.08, h * 0.025, w * 0.84, h * 0.12);
      layer.globalAlpha = 1;
      layer.fillStyle = '#7c2030';
      layer.font = `900 ${h * 0.078}px ${SERIF}`;
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.fillText(motto, w / 2, h * 0.09, w * 0.78);
    }
    ctx.strokeStyle = '#7c2030';
    ctx.lineWidth = h * 0.006;
    ctx.strokeRect(w * 0.095, h * 0.035, w * 0.81, h * 0.1);
  };

export const BACKS: readonly Painter[] = [
  papered('PLEASE DO TOUCH', ['#d8924a', '#8a4420']),
  papered('NOSES: 2 FOR 1', ['#8fae9a', '#3f5a54']),
  papered('TASTE AT OWN RISK', ['#c98a9a', '#6a3050']),
];
