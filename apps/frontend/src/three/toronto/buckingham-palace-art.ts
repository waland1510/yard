import type { Ctx, Painter } from '../street-atlas';

const SERIF = '700 {} Georgia, "Times New Roman", serif';
const SANS = '900 {} "Avenir Next", "Helvetica Neue", Arial, sans-serif';

function line(c: Ctx, text: string, x: number, y: number, size: number, width: number, ink: string, face = SANS) {
  c.font = face.replace('{}', `${size}px`);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  c.fillText(text, x, y, width);
}

type Opening = readonly [x: number, sill: number, width: number, height: number, kind?: 'dark' | 'door'];

function pointed(c: Ctx, x: number, foot: number, w: number, h: number) {
  const spring = foot - h + w * 0.75;
  c.beginPath();
  c.moveTo(x - w / 2, foot);
  c.lineTo(x - w / 2, spring);
  c.quadraticCurveTo(x - w / 2, spring - w * 0.45, x, foot - h);
  c.quadraticCurveTo(x + w / 2, spring - w * 0.45, x + w / 2, spring);
  c.lineTo(x + w / 2, foot);
  c.fill();
}

/** A castle wall measured in metres, with a lamp at its foot. */
export const castleWall =
  (wide: number, tall: number, openings: readonly Opening[]): Painter =>
  (ctx, glow, w, h) => {
    const m = w / wide;
    ctx.fillStyle = '#c7b28d';
    ctx.fillRect(0, 0, w, h);
    const courses = Math.round(tall / 0.75);
    for (let row = 0; row < courses; row++)
      for (let i = -1; i < wide / 1.5; i++) {
        const luck = (row * 7 + i * 13 + ((row * i) % 5) * 3 + 40) % 9;
        const shade = [0.92, 1, 0.84, 0.96, 1.06, 0.88, 1.02, 0.79, 0.98][luck];
        ctx.fillStyle = `rgb(${201 * shade}, ${180 * shade}, ${143 * shade})`;
        ctx.fillRect((i + (row % 2) / 2) * 1.5 * m + 1, (row / courses) * h + 1, 1.5 * m - 1.4, h / courses - 1.4);
      }
    const flood = glow.createLinearGradient(0, h, 0, h - 24 * m);
    flood.addColorStop(0, '#7d5a34');
    flood.addColorStop(0.5, '#4a3630');
    flood.addColorStop(1, '#262030');
    glow.fillStyle = flood;
    glow.fillRect(0, 0, w, h);
    for (const [x, sill, width, height, kind] of openings) {
      const [cx, foot] = [x * m, h - sill * m];
      ctx.fillStyle = '#efe2c4';
      pointed(ctx, cx, foot + 0.25 * m, (width + 0.7) * m, (height + 0.75) * m);
      for (const c of [ctx, glow]) {
        c.fillStyle = kind === 'door' ? '#5a2f1a' : kind === 'dark' ? '#1b2233' : c === ctx ? '#ffd58a' : '#f2b45c';
        pointed(c, cx, foot, width * m, height * m);
        if (kind === 'door') continue;
        c.fillStyle = '#2a2018';
        if (width > 1) c.fillRect(cx - 0.08 * m, foot - height * m, 0.16 * m, height * m);
        for (let y = 1.3; y < height - 0.8; y += 1.3)
          c.fillRect(cx - (width / 2) * m, foot - y * m, width * m, 0.13 * m);
      }
    }
  };

const both =
  (draw: (c: Ctx, w: number, h: number) => void, glows: number): Painter =>
  (ctx, glow, w, h) => {
    draw(ctx, w, h);
    glow.globalAlpha = glows;
    draw(glow, w, h);
  };

export const gateName = both((c, w, h) => {
  c.fillStyle = '#16201c';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#ffcf6a';
  c.lineWidth = h * 0.05;
  c.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h * 0.82);
  line(c, 'CASA LOMA', w / 2, h * 0.54, h * 0.72, w * 0.88, '#ffdf95', SERIF);
}, 0.8);

export const sold = both((c, w, h) => {
  c.fillStyle = '#f7f3ea';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#1f4a86';
  c.fillRect(0, 0, w, h * 0.24);
  line(c, '98 ROOMS', w / 2, h * 0.13, h * 0.17, w * 0.9, '#ffffff');
  line(c, 'SOLD', w / 2, h * 0.52, h * 0.46, w * 0.92, '#cf1f2b');
  line(c, 'OVER ASKING', w / 2, h * 0.85, h * 0.17, w * 0.92, '#1f2a36');
}, 0.6);

/** The arms of a family that got in through the attic. */
export function arms(c: Ctx) {
  c.fillStyle = '#ffd873';
  c.beginPath();
  c.moveTo(40, 40);
  c.lineTo(472, 40);
  c.quadraticCurveTo(500, 340, 256, 500);
  c.quadraticCurveTo(12, 340, 40, 40);
  c.fill();
  c.fillStyle = '#8c1a2c';
  c.beginPath();
  c.moveTo(70, 70);
  c.lineTo(442, 70);
  c.quadraticCurveTo(462, 325, 256, 462);
  c.quadraticCurveTo(50, 325, 70, 70);
  c.fill();
  const blob = (x: number, y: number, rx: number, ry: number, tone: string, turn = 0) => {
    c.fillStyle = tone;
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    c.fill();
  };
  for (const side of [-1, 1]) blob(256 + side * 92, 150, 34, 42, '#2b2a30');
  blob(256, 240, 138, 112, '#b9b7b6');
  for (const side of [-1, 1]) {
    blob(256 + side * 66, 238, 62, 40, '#2b2a30', side * 0.35);
    blob(256 + side * 56, 232, 17, 17, '#ffffff');
    blob(256 + side * 56, 234, 9, 9, '#101014');
  }
  blob(256, 300, 46, 36, '#f5f1e8');
  blob(256, 284, 18, 13, '#101014');
}

export function mapleFlag(c: Ctx, w: number, h: number) {
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#d5202c';
  c.fillRect(0, 0, w / 4, h);
  c.fillRect((w * 3) / 4, 0, w / 4, h);
  const half = [
    [0, -0.42],
    [0.08, -0.26],
    [0.17, -0.31],
    [0.13, -0.06],
    [0.25, -0.18],
    [0.28, -0.1],
    [0.41, -0.12],
    [0.36, 0.02],
    [0.42, 0.06],
    [0.2, 0.22],
    [0.23, 0.3],
    [0.025, 0.27],
    [0.025, 0.44],
  ];
  c.beginPath();
  for (const [x, y] of half) c.lineTo(w / 2 + x * h, h / 2 + y * h);
  for (const [x, y] of [...half].reverse()) c.lineTo(w / 2 - x * h, h / 2 + y * h);
  c.fill();
}
