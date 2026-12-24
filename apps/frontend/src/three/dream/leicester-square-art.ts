import { paintTexture } from '../canvas-textures';
import type { Ctx, Painter } from '../street-atlas';

const SCRIPT = 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive';
const CAPITALS = '900 {} "Avenir Next", Futura, Arial, sans-serif';

function write(c: Ctx, text: string, x: number, y: number, size: number, ink: string, width: number, font = CAPITALS) {
  c.font = font.replace('{}', `${size}px`);
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, x, y, width);
}

function star(c: Ctx, x: number, y: number, r: number, ink: string) {
  c.fillStyle = ink;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const [reach, a] = [i % 2 ? r * 0.46 : r, (i * Math.PI) / 5 - Math.PI / 2];
    c.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach);
  }
  c.fill();
}

export const nameInLights: Painter = (ctx, light, w, h) => {
  const field = ctx.createLinearGradient(0, 0, w, 0);
  field.addColorStop(0, '#ff7fb4');
  field.addColorStop(0.5, '#e8267f');
  field.addColorStop(1, '#ff7fb4');
  ctx.fillStyle = field;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffd36e';
  for (const y of [0, h - 6]) ctx.fillRect(0, y, w, 6);
  light.globalAlpha = 0.5;
  for (const c of [ctx, light]) write(c, 'Leicester Square', w / 2, h * 0.52, h * 0.9, '#fff6ee', w * 0.8, SCRIPT);
  for (const side of [-1, 1]) star(ctx, w / 2 + side * w * 0.45, h / 2, h * 0.3, '#ffe39a');
};

export const premiereBoard: Painter = (ctx, light, w, h) => {
  ctx.fillStyle = '#fff1e8';
  ctx.fillRect(0, 0, w, h);
  light.fillStyle = '#5a4a48';
  light.fillRect(0, 0, w, h);
  write(ctx, 'WORLD PREMIERE  ·  BRING TISSUES', w / 2, h * 0.2, h * 0.17, '#b0427a', w * 0.8);
  write(ctx, 'THE PINK ALIBI', w / 2, h * 0.62, h * 0.5, '#e8267f', w * 0.74);
  for (const side of [-1, 1])
    write(ctx, '♥', w / 2 + side * w * 0.44, h * 0.56, h * 0.6, '#ff7fb4', w * 0.1, '{} Georgia, serif');
};

export const slate: Painter = (ctx, light, w, h) => {
  ctx.fillStyle = '#e8267f';
  ctx.fillRect(0, 0, w, h);
  light.fillStyle = '#3a1a28';
  light.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#ffe3ee';
  ctx.lineWidth = 7;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.beginPath();
  for (const y of [0.56, 0.8]) {
    ctx.moveTo(20, h * y);
    ctx.lineTo(w - 20, h * y);
  }
  for (const x of [0.34, 0.66]) {
    ctx.moveTo(w * x, h * 0.56);
    ctx.lineTo(w * x, h * 0.8);
  }
  ctx.stroke();
  write(ctx, 'The Pink Alibi', w / 2, h * 0.25, h * 0.33, '#fff6ee', w * 0.86, SCRIPT);
  for (const [i, [label, value]] of [
    ['SCENE', '3'],
    ['TAKE', '97'],
    ['SHOES', '42'],
  ].entries()) {
    const x = w * [0.18, 0.5, 0.82][i];
    write(ctx, label, x - w * 0.055, h * 0.685, h * 0.07, '#ffc7dd', w * 0.14);
    write(ctx, value, x + w * 0.075, h * 0.685, h * 0.17, '#fff6ee', w * 0.14);
  }
  write(ctx, 'DIRECTED BY EVERYBODY AT ONCE', w / 2, h * 0.48, h * 0.075, '#fff6ee', w * 0.84);
};

function sleuth(c: Ctx, x: number, y: number, s: number) {
  c.fillStyle = '#c71f6b';
  c.beginPath();
  c.moveTo(x - s * 0.62, y + s);
  c.quadraticCurveTo(x - s * 0.5, y + s * 0.42, x - s * 0.12, y + s * 0.34);
  c.lineTo(x + s * 0.12, y + s * 0.34);
  c.quadraticCurveTo(x + s * 0.5, y + s * 0.42, x + s * 0.62, y + s);
  c.fill();
  c.beginPath();
  c.ellipse(x, y + s * 0.06, s * 0.23, s * 0.31, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#f6c54e';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.ellipse(x + side * s * 0.25, y + s * 0.2, s * 0.11, s * 0.36, side * -0.12, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#ff5fa2';
  c.beginPath();
  c.ellipse(x, y - s * 0.12, s * 0.56, s * 0.12, -0.1, 0, Math.PI * 2);
  c.ellipse(x, y - s * 0.3, s * 0.27, s * 0.26, -0.1, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#ffd36e';
  c.lineWidth = s * 0.07;
  c.beginPath();
  c.arc(x + s * 0.42, y + s * 0.34, s * 0.23, 0, Math.PI * 2);
  c.moveTo(x + s * 0.57, y + s * 0.52);
  c.lineTo(x + s * 0.8, y + s * 0.84);
  c.stroke();
  write(c, '♥', x + s * 0.42, y + s * 0.37, s * 0.32, '#ff2f86', s, '{} Georgia, serif');
}

export const filmPoster =
  (title: readonly [string, string], line: string, tones: readonly [string, string], ink: string): Painter =>
  (ctx, light, w, h) => {
    light.fillStyle = '#4a3a3c';
    light.fillRect(0, 0, w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, tones[0]);
    sky.addColorStop(1, tones[1]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.4, w * 0.4, 0, Math.PI * 2);
    ctx.fill();
    sleuth(ctx, w / 2, h * 0.36, w * 0.42);
    ctx.fillStyle = tones[1];
    ctx.fillRect(0, h * 0.6, w, h * 0.4);
    write(ctx, title[0], w / 2, h * 0.69, w * 0.2, ink, w * 0.86, SCRIPT);
    write(ctx, title[1], w / 2, h * 0.79, w * 0.2, ink, w * 0.86, SCRIPT);
    write(ctx, line, w / 2, h * 0.91, w * 0.072, ink, w * 0.84);
    star(ctx, w * 0.14, h * 0.07, w * 0.07, '#ffd36e');
    star(ctx, w * 0.86, h * 0.07, w * 0.07, '#ffd36e');
  };

export const treatCard =
  (head: string, line: string, field: string): Painter =>
  (ctx, light, w, h) => {
    light.fillStyle = '#4a3a3c';
    light.fillRect(0, 0, w, h);
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    write(ctx, '♥', w / 2, h * 0.28, w * 0.5, '#ffffff', w, '{} Georgia, serif');
    write(ctx, head, w / 2, h * 0.62, w * 0.2, '#b01e63', w * 0.88);
    write(ctx, line, w / 2, h * 0.8, w * 0.12, '#b01e63', w * 0.88);
  };

/** `v` runs from the player to the doors. */
export const pinkCarpet = () =>
  paintTexture(512, 2048, (c) => {
    c.fillStyle = '#f04d97';
    c.fillRect(0, 0, 512, 2048);
    c.fillStyle = '#ff9cc6';
    for (const x of [26, 470]) c.fillRect(x, 0, 16, 2048);
    c.fillStyle = '#ffe0a0';
    for (const x of [48, 458]) c.fillRect(x, 0, 6, 2048);
    for (let i = 0; i < 8; i++) {
      const y = 1880 - i * 250;
      if (i % 2) star(c, 256, y, 86, '#ffd9e8');
      else write(c, '♥', 256, y, 230, '#ffc2da', 260, '{} Georgia, serif');
      for (const side of [-1, 1]) star(c, 256 + side * 150, y - 125, 24, '#ffe9c4');
    }
  });
