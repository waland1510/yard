import { paintTexture } from './canvas-textures';
import { makeRng } from './rng';

type Glance = 'left' | 'ahead' | 'right' | 'blink' | 'wink';

export const GLANCES: readonly Glance[] = ['left', 'ahead', 'right', 'blink', 'wink'];

const WIDTH = 640;
const HEIGHT = 200;

interface Complexion {
  skin: readonly [number, number, number];
  brow: string;
  iris: readonly [string, string];
  brim: string;
  lashes: boolean;
}

export const CABBIE: Complexion = {
  skin: [178, 122, 92],
  brow: '#5d5348',
  iris: ['#7d8d72', '#2f3d30'],
  brim: '#26241f',
  lashes: false,
};

export const DOLL_DRIVER: Complexion = {
  skin: [226, 172, 140],
  brow: '#a9763a',
  iris: ['#5d9fd0', '#1d4a78'],
  brim: '#e8bd55',
  lashes: true,
};

const tone = ([r, g, b]: Complexion['skin'], light: number, alpha = 1) =>
  `rgba(${Math.round(r * light)}, ${Math.round(g * light)}, ${Math.round(b * light)}, ${alpha})`;

function soft(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  [rx, ry]: readonly [number, number],
  colour: string,
  clear: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  pool.addColorStop(0, colour);
  pool.addColorStop(1, clear);
  ctx.fillStyle = pool;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function almond(ctx: CanvasRenderingContext2D, side: number, open: number) {
  ctx.beginPath();
  ctx.moveTo(-side * 47, 6);
  ctx.bezierCurveTo(-side * 26, -24 * open, side * 18, -27 * open, side * 48, -3);
  ctx.bezierCurveTo(side * 26, 17 * open + 2, -side * 20, 21 * open + 2, -side * 47, 6);
  ctx.closePath();
}

function eye(ctx: CanvasRenderingContext2D, side: number, look: Complexion, open: number, glance: number) {
  const { skin, iris, lashes } = look;
  soft(ctx, 0, -14, [74, 46], tone(skin, 0.48, 0.75), tone(skin, 0.48, 0));
  soft(ctx, side * 6, 30, [60, 20], tone(skin, 0.62, 0.55), tone(skin, 0.62, 0));
  ctx.save();
  almond(ctx, side, open);
  ctx.clip();
  const white = ctx.createLinearGradient(0, -24, 0, 20);
  white.addColorStop(0, '#5f544e');
  white.addColorStop(0.45, '#cfc4b8');
  white.addColorStop(1, '#a99a8d');
  ctx.fillStyle = white;
  ctx.fillRect(-60, -34, 120, 70);
  const [x, y] = [glance * 17, -4];
  const ring = ctx.createRadialGradient(x, y + 4, 2, x, y, 22);
  ring.addColorStop(0, iris[0]);
  ring.addColorStop(0.62, iris[0]);
  ring.addColorStop(0.92, iris[1]);
  ring.addColorStop(1, 'rgba(20, 16, 14, 0.9)');
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b0908';
  ctx.beginPath();
  ctx.arc(x, y, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 250, 240, 0.9)';
  ctx.beginPath();
  ctx.ellipse(x + 8, y - 8, 4.5, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  const lid = ctx.createLinearGradient(0, -26, 0, -2);
  lid.addColorStop(0, 'rgba(20, 10, 6, 0.85)');
  lid.addColorStop(1, 'rgba(20, 10, 6, 0)');
  ctx.fillStyle = lid;
  ctx.fillRect(-60, -34, 120, 40);
  ctx.restore();

  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(38, 20, 13, 0.85)';
  ctx.lineWidth = open > 0.4 ? 4.4 : 3.4;
  ctx.beginPath();
  ctx.moveTo(-side * 48, 6);
  if (open > 0.4) ctx.bezierCurveTo(-side * 26, -24 * open, side * 18, -27 * open, side * 50, -3);
  else ctx.bezierCurveTo(-side * 24, 15, side * 20, 15, side * 50, 0);
  ctx.stroke();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = tone(skin, 0.42, 0.75);
  ctx.beginPath();
  ctx.moveTo(-side * 42, -11);
  ctx.bezierCurveTo(-side * 22, -36, side * 22, -39, side * 54, -12);
  ctx.stroke();
  ctx.strokeStyle = tone(skin, 1.14, 0.55);
  ctx.beginPath();
  ctx.moveTo(-side * 38, 14);
  ctx.quadraticCurveTo(0, 27, side * 42, 8);
  ctx.stroke();
  for (let i = 0; i < (lashes ? 9 : 0); i++) {
    const along = i / 8;
    const from = -side * 36 + side * 88 * along;
    const up = open > 0.4 ? -20 * open * Math.sin(Math.PI * (0.12 + along * 0.78)) : 10;
    ctx.strokeStyle = '#24140f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(from, up);
    ctx.quadraticCurveTo(from + side * 3, up - 9, from + side * (6 + 9 * along), up - 14);
    ctx.stroke();
  }
}

function face(ctx: CanvasRenderingContext2D, look: Complexion, glance: Glance) {
  const { skin, brow, brim, lashes } = look;
  const rng = makeRng(0x5ee);
  ctx.fillStyle = tone(skin, 0.86);
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  for (const x of [0, WIDTH]) soft(ctx, x, 110, [170, 190], tone(skin, 0.3, 0.95), tone(skin, 0.3, 0));
  soft(ctx, 320, 120, [44, 150], tone(skin, 1.2, 0.7), tone(skin, 1.2, 0));
  for (const x of [276, 364]) soft(ctx, x, 92, [30, 90], tone(skin, 0.55, 0.6), tone(skin, 0.55, 0));
  for (const x of [168, 472]) soft(ctx, x, 176, [92, 44], tone(skin, 1.16, 0.55), tone(skin, 1.16, 0));
  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = tone(skin, rng() < 0.5 ? 0.6 : 1.25, 0.05 + 0.06 * rng());
    ctx.fillRect(rng() * WIDTH, rng() * HEIGHT, 1.5 + rng() * 2, 1.5 + rng() * 2);
  }
  const shut = glance === 'blink' ? [0.1, 0.1] : glance === 'wink' ? [1, 0.1] : [1, 1];
  const turned = glance === 'left' ? -1 : glance === 'right' ? 1 : 0;
  for (const [i, side] of [-1, 1].entries()) {
    ctx.save();
    ctx.translate(320 + side * 116, 104);
    eye(ctx, side, look, shut[i], turned);
    const raised = glance === 'wink' && side < 0 ? -9 : 0;
    ctx.lineCap = 'round';
    for (let k = 0; k < 210; k++) {
      const along = rng();
      const x = side * (-52 + along * 118);
      const arch = -46 - 15 * Math.sin(Math.PI * (along * 0.86 + 0.1)) + raised + along * 6;
      const thick = (lashes ? 5 : 10) * (1 - along * 0.55);
      const y = arch + (rng() - 0.5) * 2 * thick;
      const lean = side * (6 + 9 * rng());
      ctx.strokeStyle = brow;
      ctx.globalAlpha = 0.35 + 0.45 * rng();
      ctx.lineWidth = 1.6 + rng();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + lean * 0.5, y - 5, x + lean, y - 3 + along * 6);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let k = 0; k < (lashes ? 0 : 4); k++) {
      ctx.strokeStyle = tone(skin, 0.5, 0.4);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(side * 62, -4 + k * 7);
      ctx.quadraticCurveTo(side * 78, -8 + k * 10, side * (92 + k * 3), -18 + k * 17);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (!lashes) {
    ctx.strokeStyle = tone(skin, 0.48, 0.5);
    ctx.lineWidth = 2.4;
    for (const x of [308, 331]) {
      ctx.beginPath();
      ctx.moveTo(x, 44);
      ctx.quadraticCurveTo(x + (x < 320 ? 4 : -4), 62, x, 78);
      ctx.stroke();
    }
  }
  const shade = ctx.createLinearGradient(0, 0, 0, 74);
  shade.addColorStop(0, brim);
  shade.addColorStop(0.24, brim);
  shade.addColorStop(0.32, 'rgba(12, 8, 6, 0.72)');
  shade.addColorStop(1, 'rgba(12, 8, 6, 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, WIDTH, 74);
  const glass = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  glass.addColorStop(0, 'rgba(150, 180, 215, 0.2)');
  glass.addColorStop(0.42, 'rgba(150, 180, 215, 0.02)');
  glass.addColorStop(0.46, 'rgba(200, 220, 245, 0.17)');
  glass.addColorStop(0.56, 'rgba(200, 220, 245, 0.12)');
  glass.addColorStop(0.6, 'rgba(20, 30, 50, 0.05)');
  glass.addColorStop(1, 'rgba(10, 16, 30, 0.45)');
  ctx.fillStyle = glass;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

export function mirrorSheet(look: Complexion) {
  return paintTexture(WIDTH, HEIGHT * GLANCES.length, (ctx) => {
    GLANCES.forEach((glance, i) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, i * HEIGHT, WIDTH, HEIGHT);
      ctx.clip();
      ctx.translate(0, i * HEIGHT);
      face(ctx, look, glance);
      ctx.restore();
    });
  });
}

export function glanceAt(seconds: number): Glance {
  if (seconds < 1) return 'left';
  if (seconds > 1.3 && seconds < 1.42) return 'blink';
  if (seconds > 2.12 && seconds < 2.38) return 'wink';
  if (seconds > 2.55 && seconds < 3.1) return 'right';
  return 'ahead';
}
