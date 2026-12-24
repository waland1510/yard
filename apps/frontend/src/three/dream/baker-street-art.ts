import { makeRng, pickFrom } from '../rng';
import type { Ctx, Painter } from '../street-atlas';

const SWEET = ['#ff5fa8', '#ff9fcb', '#fff1e4', '#ffd36e', '#8fd8cc', '#c6b2f2', '#d81b78'];

function heel(ctx: Ctx, w: number, h: number) {
  ctx.moveTo(0, h);
  ctx.quadraticCurveTo(w * 0.3, h * 0.92, w * 0.62, h * 0.42);
  ctx.quadraticCurveTo(w * 0.8, h * 0.04, w, 0);
  ctx.lineTo(w * 0.97, h);
  ctx.lineTo(w * 0.9, h);
  ctx.lineTo(w * 0.86, h * 0.5);
  ctx.quadraticCurveTo(w * 0.6, h * 0.98, w * 0.3, h);
}

function handbag(ctx: Ctx, w: number, h: number) {
  ctx.moveTo(w * 0.08, h * 0.4);
  ctx.lineTo(w * 0.92, h * 0.4);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.moveTo(w * 0.72, h * 0.4);
  ctx.arc(w * 0.5, h * 0.4, w * 0.24, 0, Math.PI, true);
  ctx.arc(w * 0.5, h * 0.4, w * 0.16, Math.PI, 0);
}

function hat(ctx: Ctx, w: number, h: number) {
  ctx.ellipse(w / 2, h * 0.86, w * 0.56, h * 0.14, 0, 0, 7);
  ctx.moveTo(w * 0.82, h * 0.84);
  ctx.ellipse(w / 2, h * 0.84, w * 0.32, h * 0.5, 0, 0, Math.PI, true);
}

/** Shoes, handbags and hats where London keeps its books. */
export const boutique: Painter = (ctx, glow, w, h) => {
  const rng = makeRng(221);
  const both = [ctx, glow];
  const fill = (colour: string, x: number, y: number, wide: number, tall: number) => {
    for (const layer of both) {
      layer.fillStyle = colour;
      layer.fillRect(x, y, wide, tall);
    }
  };
  fill('#b01760', 0, 0, w, h);
  const rows = 4;
  const row = h / rows;
  for (let r = 0; r < rows; r++) {
    const foot = (r + 1) * row - row * 0.12;
    for (let x = 14; x < w - 50; x += 62) {
      const size = 40 + rng() * 10;
      const tall = size * (0.85 + rng() * 0.3);
      const draw = pickFrom(rng, [heel, heel, handbag, hat]);
      const colour = pickFrom(rng, SWEET);
      for (const layer of both) {
        layer.save();
        layer.translate(x, foot - tall);
        layer.fillStyle = colour;
        layer.beginPath();
        draw(layer, size, tall);
        layer.fill();
        layer.restore();
      }
    }
    fill('#ffffff', 0, foot, w, row * 0.07);
    fill('#e88bb4', 0, foot + row * 0.07, w, row * 0.03);
  }
  for (let x = 0; x <= w; x += w / 4) fill('#fff3f8', x - 5, 0, 10, h);
  glow.fillStyle = 'rgba(20, 0, 10, 0.86)';
  glow.fillRect(0, 0, w, h);
};

/** The boutique's plan of the suspect. */
export const sketch: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#fff6ee';
    layer.fillRect(0, 0, w, h);
    layer.strokeStyle = '#ff5fa8';
    layer.lineWidth = 6;
    layer.strokeRect(6, 6, w - 12, h - 12);
    layer.fillStyle = '#e23f8f';
    layer.save();
    layer.translate(w * 0.2, h * 0.24);
    layer.beginPath();
    heel(layer, w * 0.5, h * 0.42);
    layer.fill();
    layer.restore();
    layer.font = `700 ${h * 0.2}px Georgia, serif`;
    layer.textAlign = 'center';
    layer.fillText('WANTED', w / 2, h * 0.88);
  }
  glow.fillStyle = 'rgba(0, 0, 0, 0.8)';
  glow.fillRect(0, 0, w, h);
};
