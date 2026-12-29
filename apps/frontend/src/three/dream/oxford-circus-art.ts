import { paintTexture } from '../canvas-textures';
import { nameBoard } from '../name-board';
import type { Ctx, Painter } from '../street-atlas';

const SCRIPT = 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive';
const CAPITALS = '900 {} "Avenir Next", Futura, Arial, sans-serif';
const PASTELS = ['#ff6fae', '#7fd3c4', '#ffc95e', '#b79bee', '#ff9b83'];

export const sugarBoard = (text: string, field: string, ink = '#ffffff', script = false, size = 0.6): Painter =>
  nameBoard({ text, field, ink, edge: '#fff3e6', font: script ? SCRIPT : CAPITALS, size, glow: 0.3 });

function hearts(c: Ctx, text: string, x: number, y: number, size: number, ink: string) {
  c.font = `${size}px Georgia, serif`;
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y);
}

/** The long board that runs round the corner. */
export const shoeBoard: Painter = (ctx, light, w, h) => {
  const field = ctx.createLinearGradient(0, 0, w, 0);
  field.addColorStop(0, '#ff9cc6');
  field.addColorStop(0.5, '#f23a92');
  field.addColorStop(1, '#ff9cc6');
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  for (let x = -h; x < w; x += h * 0.36) {
    if (x > w * 0.16 && x < w * 0.78) continue;
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + h, 0);
    ctx.lineTo(x + h * 1.16, 0);
    ctx.lineTo(x + h * 0.16, h);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3e6';
  for (let x = 0; x < w; x += h * 0.2)
    for (const y of [0, h]) {
      ctx.beginPath();
      ctx.arc(x + h * 0.1, y, h * 0.085, 0, Math.PI * 2);
      ctx.fill();
    }
  light.globalAlpha = 0.3;
  for (const c of [ctx, light]) {
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = SCRIPT.replace('{}', `${h * 0.68}px`);
    c.fillText('Oxford Circus', w / 2, h * 0.42, w * 0.6);
    c.font = CAPITALS.replace('{}', `${h * 0.12}px`);
    c.fillText('SHOES  ·  MORE SHOES  ·  ONE LAST PAIR', w / 2, h * 0.82, w * 0.5);
  }
  for (const side of [-1, 1])
    for (const [i, size] of [0.62, 0.42, 0.3].entries())
      hearts(ctx, '♥', w / 2 + side * w * (0.36 + i * 0.05), h * (0.5 + (i % 2) * 0.12), h * size, '#fff3e6');
};

function heel(c: Ctx, x: number, y: number, s: number, ink: string) {
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(x - s * 0.5, y);
  c.quadraticCurveTo(x - s * 0.34, y - s * 0.24, x - s * 0.1, y - s * 0.3);
  c.quadraticCurveTo(x + s * 0.12, y - s * 0.42, x + s * 0.3, y - s * 0.72);
  c.quadraticCurveTo(x + s * 0.46, y - s * 0.72, x + s * 0.44, y - s * 0.5);
  c.lineTo(x + s * 0.42, y);
  c.lineTo(x + s * 0.36, y);
  c.lineTo(x + s * 0.32, y - s * 0.38);
  c.quadraticCurveTo(x + s * 0.06, y - s * 0.06, x - s * 0.18, y);
  c.fill();
}

function handbag(c: Ctx, x: number, y: number, s: number, ink: string) {
  c.strokeStyle = ink;
  c.lineWidth = s * 0.07;
  c.beginPath();
  c.arc(x, y - s * 0.46, s * 0.22, Math.PI, 0);
  c.stroke();
  c.fillStyle = ink;
  c.beginPath();
  c.moveTo(x - s * 0.3, y - s * 0.48);
  c.lineTo(x + s * 0.3, y - s * 0.48);
  c.lineTo(x + s * 0.4, y);
  c.lineTo(x - s * 0.4, y);
  c.fill();
  hearts(c, '♥', x, y - s * 0.2, s * 0.26, '#fff3e6');
}

export const shelves =
  (goods: 'shoes' | 'handbags', wall: string): Painter =>
  (ctx, light, w, h) => {
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    for (let i = 0; i < 9; i += 2) ctx.fillRect((i / 9) * w, 0, w / 9, h);
    for (let row = 0; row < 4; row++) {
      const y = h * (0.26 + row * 0.225);
      for (let i = 0; i < 3; i++) {
        const spot = [ctx, w * (0.19 + i * 0.31), y, w * 0.25, PASTELS[(i + row * 2) % 5]] as const;
        if (goods === 'shoes') heel(...spot);
        else handbag(...spot);
      }
      ctx.fillStyle = '#f3c14e';
      ctx.fillRect(w * 0.03, y, w * 0.94, h * 0.018);
    }
    light.globalAlpha = 0.2;
    light.fillStyle = '#fff3e6';
    light.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff3e6';
    ctx.fillRect(w / 2 - 4, 0, 8, h);
  };

export const bag =
  (lines: readonly string[], field: string, ink: string, dots: boolean): Painter =>
  (ctx, _, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (let i = 0; i < 9; i++) {
      if (!dots) ctx.fillRect(((i + 0.25) / 9) * w, 0, w / 18, h);
      else
        for (let row = 0; row < 14; row++) {
          ctx.beginPath();
          ctx.arc(((i + (row % 2) / 2) / 8) * w, ((row + 0.5) / 14) * h, w * 0.026, 0, Math.PI * 2);
          ctx.fill();
        }
    }
    ctx.fillStyle = '#fff8f2';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.33, w * 0.44, h * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = SCRIPT.replace('{}', `${w * 0.32}px`);
    lines.forEach((line, i) => ctx.fillText(line, w / 2, h * (0.33 + (i - (lines.length - 1) / 2) * 0.17), w * 0.74));
  };

function dressed(ctx: Ctx, w: number, h: number, field: string, trim: string) {
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = trim;
  ctx.lineWidth = Math.min(w, h) * 0.03;
  const edge = Math.min(w, h) * 0.06;
  ctx.strokeRect(edge, edge, w - edge * 2, h - edge * 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
}

export const poster =
  (goods: 'shoes' | 'handbags', [cry, small]: readonly [string, string], field: string, ink: string): Painter =>
  (ctx, light, w, h) => {
    dressed(ctx, w, h, field, '#fff3e6');
    ctx.fillStyle = '#fff3e6';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.36, w * 0.36, 0, Math.PI * 2);
    ctx.fill();
    if (goods === 'shoes') heel(ctx, w * 0.51, h * 0.46, w * 0.52, ink);
    else handbag(ctx, w / 2, h * 0.47, w * 0.54, ink);
    ctx.fillStyle = '#ffffff';
    ctx.font = SCRIPT.replace('{}', `${w * 0.16}px`);
    ctx.fillText(cry, w / 2, h * 0.73, w * 0.8);
    ctx.font = CAPITALS.replace('{}', `${w * 0.075}px`);
    ctx.fillText(small, w / 2, h * 0.86, w * 0.78);
    light.globalAlpha = 0.16;
    light.fillStyle = '#ffffff';
    light.fillRect(0, 0, w, h);
  };

export const heelBoard: Painter = (ctx, light, w, h) => {
  dressed(ctx, w, h, '#fff3e6', '#f3c14e');
  heel(ctx, w * 0.46, h * 0.8, h * 0.78, '#e0237c');
  for (const [x, y, size] of [
    [0.16, 0.3, 0.26],
    [0.82, 0.68, 0.32],
    [0.78, 0.26, 0.18],
  ])
    hearts(ctx, '♥', w * x, h * y, h * size, '#ff6fae');
  light.globalAlpha = 0.18;
  light.fillStyle = '#fff3e6';
  light.fillRect(0, 0, w, h);
};

/** A four-pointed glint. */
export const glint = () =>
  paintTexture(64, 64, (c) => {
    c.fillStyle = '#000000';
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = '#ffffff';
    for (const [long, thin] of [
      [31, 2.4],
      [2.4, 31],
      [6, 6],
    ]) {
      c.beginPath();
      c.moveTo(32, 32 - long);
      c.quadraticCurveTo(32, 32, 32 + thin, 32);
      c.quadraticCurveTo(32, 32, 32, 32 + long);
      c.quadraticCurveTo(32, 32, 32 - thin, 32);
      c.quadraticCurveTo(32, 32, 32, 32 - long);
      c.fill();
    }
  });
