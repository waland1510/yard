import { cutLetters } from '../raised-word';
import type { Painter } from '../street-atlas';

const SANS = '"Gill Sans", "Trebuchet MS", "Helvetica Neue", sans-serif';
export const ORANGE = 0xf07f1e;

const YEARS = ['2020', '2021', '2022', '2023', '2024', '2025'];

export const nowOpen: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#f07f1e';
  ctx.fillRect(0, 0, w, h * 0.08);
  ctx.fillRect(0, h * 0.92, w, h * 0.08);
  glow.globalAlpha = 0.24;
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#d3262b';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `900 ${h * 0.68}px ${SANS}`;
    layer.fillText('NOW OPEN', w * 0.41, h * 0.53, w * 0.74);
    layer.font = `700 ${h * 0.3}px ${SANS}`;
    layer.fillText('(REALLY)', w * 0.89, h * 0.55, w * 0.19);
  }
};

export const promises: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#fbfaf4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1c2530';
  ctx.fillRect(0, 0, w, h * 0.2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${h * 0.13}px ${SANS}`;
  ctx.fillText('OPENING IN', w / 2, h * 0.11, w * 0.9);
  const row = h * 0.185;
  YEARS.forEach((year, i) => {
    const [x, y] = [w * (i % 2 ? 0.74 : 0.27), h * 0.31 + Math.floor(i / 2) * row];
    ctx.fillStyle = '#6b7480';
    ctx.font = `700 ${h * 0.145}px ${SANS}`;
    ctx.fillText(year, x, y, w * 0.4);
    ctx.strokeStyle = '#d3262b';
    ctx.lineWidth = h * 0.026;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.2, y + h * (0.03 - (i % 3) * 0.02));
    ctx.lineTo(x + w * 0.2, y - h * (0.04 - (i % 2) * 0.05));
    ctx.stroke();
  });
  ctx.fillStyle = '#2f7d46';
  ctx.font = `900 ${h * 0.19}px ${SANS}`;
  ctx.fillText('2026!', w / 2, h * 0.88, w * 0.8);
};

const five: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#f07f1e';
  ctx.fillRect(0, 0, w, h);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = '#ffffff';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `800 ${h * 0.78}px ${SANS}`;
    layer.fillText('5', w / 2, h * 0.55);
  }
};

export const SIGNS: Readonly<Record<string, Painter>> = {
  name: cutLetters({ text: 'EGLINTON', face: '#ffffff', edge: '#3a2a1c', font: `800 {} ${SANS}`, glow: 0.8 }),
  six: five,
  four: five,
};
