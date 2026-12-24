import { paintTexture } from '../canvas-textures';
import { nameBoard } from '../name-board';
import type { Ctx, Painter } from '../street-atlas';

const SERIF = '"Rockwell", "Clarendon", Georgia, serif';
export const SWIFTS = { field: 0x1c8f8a, trim: 0xf6ecd2 };
export const WYVERNS = { field: 0xe07a22, trim: 0x221a22 };

export const pitchBoard = (text: string, size = 0.62): Painter =>
  nameBoard({ text, field: '#231430', ink: '#ffdc8a', edge: '#c08a35', font: `900 {} ${SERIF}`, size, glow: 0.75 });

export const scoreBoard: Painter = (ctx, light, w, h) => {
  ctx.fillStyle = '#f3e6c4';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1c8f8a';
  ctx.fillRect(0, h * 0.36, w * 0.5, h * 0.64);
  ctx.fillStyle = '#d96f1b';
  ctx.fillRect(w * 0.5, h * 0.36, w * 0.5, h * 0.64);
  light.globalAlpha = 0.55;
  for (const c of [ctx, light]) {
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = `900 ${h * 0.24}px ${SERIF}`;
    c.fillStyle = c === ctx ? '#4a1a26' : '#7a5a3a';
    c.fillText('THE CUP FINAL  ·  NOW IN ITS NINTH DAY', w / 2, h * 0.2, w * 0.92);
    c.font = `900 ${h * 0.44}px ${SERIF}`;
    c.fillStyle = '#fff3d6';
    c.fillText('SWIFTS 240', w * 0.25, h * 0.7, w * 0.44);
    c.fillText('230 WYVERNS', w * 0.75, h * 0.7, w * 0.46);
  }
};

function swift(c: Ctx, x: number, y: number, s: number) {
  c.fillStyle = '#f6ecd2';
  c.beginPath();
  c.moveTo(x, y - s * 0.42);
  c.quadraticCurveTo(x + s * 0.12, y - s * 0.3, x + s * 0.12, y - s * 0.16);
  c.quadraticCurveTo(x + s * 0.62, y - s * 0.3, x + s, y + s * 0.34);
  c.quadraticCurveTo(x + s * 0.5, y - s * 0.02, x + s * 0.12, y + s * 0.14);
  c.lineTo(x + s * 0.26, y + s * 0.72);
  c.lineTo(x, y + s * 0.36);
  c.lineTo(x - s * 0.26, y + s * 0.72);
  c.lineTo(x - s * 0.12, y + s * 0.14);
  c.quadraticCurveTo(x - s * 0.5, y - s * 0.02, x - s, y + s * 0.34);
  c.quadraticCurveTo(x - s * 0.62, y - s * 0.3, x - s * 0.12, y - s * 0.16);
  c.quadraticCurveTo(x - s * 0.12, y - s * 0.3, x, y - s * 0.42);
  c.fill();
}

function wyvern(c: Ctx, x: number, y: number, s: number) {
  c.fillStyle = '#e8842a';
  for (const side of [-1, 1]) {
    const at = (dx: number, dy: number) => [x + side * dx * s, y + dy * s] as const;
    c.beginPath();
    c.moveTo(...at(0.06, -0.1));
    c.lineTo(...at(0.5, -0.62));
    c.lineTo(...at(0.98, -0.3));
    c.quadraticCurveTo(...at(0.78, -0.14), ...at(0.84, 0.12));
    c.quadraticCurveTo(...at(0.62, -0.02), ...at(0.52, 0.26));
    c.quadraticCurveTo(...at(0.36, 0.04), ...at(0.1, 0.3));
    c.fill();
    c.beginPath();
    c.moveTo(...at(0.03, -0.62));
    c.lineTo(...at(0.17, -0.92));
    c.lineTo(...at(0.16, -0.52));
    c.fill();
  }
  c.beginPath();
  c.ellipse(x, y - s * 0.46, s * 0.17, s * 0.22, 0, 0, Math.PI * 2);
  c.ellipse(x, y, s * 0.17, s * 0.4, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#e8842a';
  c.lineWidth = s * 0.11;
  c.beginPath();
  c.moveTo(x, y + s * 0.3);
  c.bezierCurveTo(x + s * 0.1, y + s * 0.7, x - s * 0.44, y + s * 0.66, x - s * 0.3, y + s * 0.46);
  c.stroke();
  c.fillStyle = '#ffe27a';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.ellipse(x + side * s * 0.07, y - s * 0.5, s * 0.045, s * 0.03, side * 0.5, 0, Math.PI * 2);
    c.fill();
  }
}

export const teamBanner =
  (team: 'swifts' | 'wyverns'): Painter =>
  (ctx, light, w, h) => {
    const [field, stripe, ink] =
      team === 'swifts' ? ['#157a77', '#f6ecd2', '#f6ecd2'] : ['#221a22', '#d96f1b', '#ffc070'];
    light.fillStyle = '#2a2622';
    light.fillRect(0, 0, w, h);
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = stripe;
    for (const x of [0.05, 0.89]) ctx.fillRect(w * x, 0, w * 0.06, h);
    if (team === 'swifts') swift(ctx, w / 2, h * 0.36, w * 0.36);
    else wyvern(ctx, w / 2, h * 0.41, w * 0.36);
    const words =
      team === 'swifts' ? ['SOHO', 'SWIFTS', 'Fast, but often lost'] : ['WAPPING', 'WYVERNS', 'Mostly house-trained'];
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${w * 0.16}px ${SERIF}`;
    ctx.fillText(words[0], w / 2, h * 0.7, w * 0.72);
    ctx.fillText(words[1], w / 2, h * 0.8, w * 0.72);
    ctx.font = `italic 700 ${w * 0.085}px Georgia, serif`;
    ctx.fillText(words[2], w / 2, h * 0.91, w * 0.72);
  };

export const notice =
  (head: string, lines: readonly string[]): Painter =>
  (ctx, light, w, h) => {
    light.fillStyle = '#3a3226';
    light.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ecdcb4';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#5a1a26';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${w * 0.22}px ${SERIF}`;
    ctx.fillText(head, w / 2, h * 0.2, w * 0.88);
    ctx.font = `700 ${w * 0.13}px Georgia, serif`;
    lines.forEach((line, i) => ctx.fillText(line, w / 2, h * (0.46 + i * 0.16), w * 0.86));
  };

/** Mown in stripes, as pitches are. `v` runs from the player to the doors. */
export const turf = () =>
  paintTexture(256, 1024, (c) => {
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 2 ? '#3f8a3a' : '#2f7331';
      c.fillRect(0, (i / 12) * 1024, 256, 1024 / 12 + 1);
    }
    c.strokeStyle = '#efeedd';
    c.lineWidth = 8;
    c.strokeRect(14, 10, 228, 1004);
    c.beginPath();
    c.moveTo(14, 512);
    c.lineTo(242, 512);
    c.stroke();
    c.beginPath();
    c.ellipse(128, 760, 74, 74, 0, 0, Math.PI * 2);
    c.stroke();
  });
