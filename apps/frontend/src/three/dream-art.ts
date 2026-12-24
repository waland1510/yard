import { makeRng } from './rng';
import type { Ctx, Painter } from './street-atlas';
import { lettering } from './street-shops';
import { quiet } from './street-windows';

type Tile = (ctx: Ctx, size: number) => void;

export const stucco: Tile = (ctx, size) => {
  const rng = makeRng(2024);
  ctx.fillStyle = '#f4f0ea';
  ctx.fillRect(0, 0, size, size);
  const wrapped = (x: number, y: number, r: number, squash: number) => {
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.ellipse(x + dx, y + dy, r, r * squash, 0, 0, Math.PI * 2);
        ctx.fill();
      }
  };
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(120, 96, 84, 0.03)' : 'rgba(255, 255, 255, 0.09)';
    wrapped(rng() * size, rng() * size, 20 + rng() * 70, 0.5);
  }
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 420; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(110, 90, 80, 0.06)' : 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.arc(rng() * size, rng() * size, 10 + rng() * 30, rng() * 6, rng() * 6 + 0.7);
    ctx.stroke();
  }
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(90, 74, 66, 0.08)' : 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(rng() * size, rng() * size, 1.5, 1.5);
  }
};

export const scallops: Painter = (ctx, _, w, h) => {
  const rng = makeRng(909);
  const [columns, rows] = [12, 12];
  const [each, course] = [w / columns, h / rows];
  ctx.fillStyle = '#8c8488';
  ctx.fillRect(0, 0, w, h);
  for (let r = rows; r >= 0; r--) {
    const tones = Array.from({ length: columns }, () => 196 + rng() * 58);
    for (let c = -1; c <= columns; c++) {
      const tone = tones[(c + columns) % columns];
      const [x, y] = [(c + 0.5 + (r % 2) * 0.5) * each, r * course];
      for (const [dy, colour] of [
        [5, 'rgba(70, 40, 60, 0.42)'],
        [0, `rgb(${tone}, ${tone - 6}, ${tone - 6})`],
      ] as const) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y + course * 0.42 + dy, each * 0.49, 0, Math.PI);
        ctx.rect(x - each * 0.49, y - course * 0.7, each * 0.98, course * 1.14 + dy);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(x - each * 0.26, y - course * 0.1, 3.5, course * 0.62);
    }
  }
};

export const glaze: Painter = (ctx, _, w, h) => {
  const rng = makeRng(77);
  ctx.fillStyle = '#e9dfd8';
  ctx.fillRect(0, 0, w, h);
  const each = 8;
  const [tw, th] = [w / each, h / each];
  for (let r = 0; r < each; r++)
    for (let c = 0; c < each; c++) {
      const tone = ((r + c) % 2 ? 252 : 222) - rng() * 16;
      ctx.fillStyle = `rgb(${tone}, ${tone}, ${tone})`;
      ctx.fillRect(c * tw + 1.5, r * th + 1.5, tw - 3, th - 3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(c * tw + 4, r * th + 4, tw - 8, 2.4);
      ctx.fillStyle = 'rgba(80, 50, 70, 0.12)';
      ctx.fillRect(c * tw + 1.5, (r + 1) * th - 5, tw - 3, 3.5);
    }
};

export const blossoms: Painter = (ctx, _, w, h) => {
  const rng = makeRng(404);
  for (let i = 0; i < 250; i++) {
    const [angle, reach] = [rng() * Math.PI * 2, rng() ** 0.6 * w * 0.45];
    const [x, y, size] = [
      w / 2 + Math.cos(angle) * reach,
      h / 2 + Math.sin(angle) * reach,
      w * (0.012 + rng() * 0.016),
    ];
    const tone = 205 + Math.floor(rng() * 50);
    ctx.fillStyle = `rgb(${tone}, ${tone}, ${tone})`;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(
        x + Math.cos(k * 1.257 + angle) * size,
        y + Math.sin(k * 1.257 + angle) * size,
        size * 0.9,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
};

const WHITE = '#fbf3ea';
const ironwork = (ctx: Ctx) => {
  ctx.strokeStyle = WHITE;
  ctx.fillStyle = WHITE;
  ctx.lineCap = 'round';
};

export const petalRail: Painter = (ctx, _, w, h) => {
  ironwork(ctx);
  ctx.fillRect(0, 0, w, h * 0.08);
  ctx.fillRect(0, h * 0.92, w, h * 0.08);
  const bays = 6;
  const each = w / bays;
  ctx.lineWidth = 6;
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * each;
    ctx.fillRect(i * each - 3.5, 0, 7, h);
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.92);
      ctx.quadraticCurveTo(x + k * each * 0.24, h * 0.6, x + k * each * 0.18, h * 0.22);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, h * 0.92, each * 0.17, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, h * 0.3, each * 0.42, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  }
};

export const balusters: Painter = (ctx, _, w, h) => {
  const count = 11;
  const each = w / count;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * each;
    const body = ctx.createLinearGradient(x - each * 0.34, 0, x + each * 0.34, 0);
    body.addColorStop(0, '#cdbdb4');
    body.addColorStop(0.35, '#fffaf2');
    body.addColorStop(1, '#a8958f');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(x - each * 0.26, 0);
    ctx.quadraticCurveTo(x - each * 0.06, h * 0.2, x - each * 0.1, h * 0.34);
    ctx.quadraticCurveTo(x - each * 0.48, h * 0.66, x - each * 0.16, h * 0.88);
    ctx.lineTo(x - each * 0.3, h);
    ctx.lineTo(x + each * 0.3, h);
    ctx.lineTo(x + each * 0.16, h * 0.88);
    ctx.quadraticCurveTo(x + each * 0.48, h * 0.66, x + each * 0.1, h * 0.34);
    ctx.quadraticCurveTo(x + each * 0.06, h * 0.2, x + each * 0.26, 0);
    ctx.fill();
  }
};

export const valance: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#fff';
  const lobes = 8;
  for (let i = 0; i < lobes; i++) {
    ctx.beginPath();
    ctx.rect((i * w) / lobes + 1, 0, w / lobes - 2, h * 0.42);
    ctx.ellipse(((i + 0.5) * w) / lobes, h * 0.42, w / lobes / 2 - 1, h * 0.52, 0, 0, Math.PI);
    ctx.fill();
  }
};

export const louvres: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#f2f2f2';
  ctx.fillRect(0, 0, w, h);
  for (const [y0, y1] of [
    [0.05, 0.47],
    [0.53, 0.95],
  ])
    for (let y = h * y0; y < h * y1; y += 11) {
      ctx.fillStyle = '#6e6e74';
      ctx.fillRect(w * 0.13, y, w * 0.74, 4);
      ctx.fillStyle = '#fff';
      ctx.fillRect(w * 0.13, y + 4, w * 0.74, 5);
    }
};

/** Only phones hang this leaf, and they draw without smoothing: blades much finer than these sparkle there. */
export const pennant: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(w - 1, 0);
  ctx.lineTo(w / 2, h - 2);
  ctx.fill();
};

export const spray: Painter = (ctx, _, w, h) => {
  const rng = makeRng(3);
  ctx.fillStyle = '#f2fdff';
  for (let i = 0; i < 520; i++) {
    const t = rng();
    const x = w * (0.04 + t * 0.92) + (rng() - 0.5) * w * 0.05 * (0.4 + t);
    const y = h * (0.94 - 3.5 * t * (1 - t) * 0.98 - t * 0.02) + (rng() - 0.5) * h * 0.09 * (0.3 + t);
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + rng() * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
};

const GLASS = { frame: '#fff8f0', columns: 2, rows: 3, bar: 6, glass: ['#a9dcec', '#3d6a7c'] as const };

export const glazing = (
  curtain: string | null,
  high: string = GLASS.glass[0],
  low: string = GLASS.glass[1],
  arch = 0
) => quiet({ ...GLASS, glass: [high, low], arch }, curtain);

const SCRIPT = '"Brush Script MT", "Snell Roundhand", "Segoe Script", "Apple Chancery", cursive';

export function neonScript(text: string, tube: string, back: string): Painter {
  return (ctx, glow, w, h) => {
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillStyle = 'rgba(80, 30, 60, 0.18)';
    ctx.fillRect(0, h - 5, w, 5);
    const draw = (target: Ctx, colour: string, dy: number, blur: number) => {
      target.fillStyle = colour;
      target.shadowColor = colour;
      target.shadowBlur = blur;
      lettering(target, text, w / 2, h * 0.52 + dy, w * 0.86, h * 0.74, SCRIPT);
      target.shadowBlur = 0;
    };
    draw(ctx, 'rgba(90, 30, 60, 0.28)', 4, 3);
    draw(ctx, tube, 0, 5);
    draw(glow, tube, 0, 9);
    for (const target of [ctx, glow]) {
      target.strokeStyle = tube;
      target.lineWidth = 3;
      target.beginPath();
      target.moveTo(w * 0.12, h * 0.9);
      target.quadraticCurveTo(w * 0.5, h * 0.82, w * 0.88, h * 0.9);
      target.stroke();
    }
  };
}

export type Treat = 'gelato' | 'flowers' | 'cakes' | 'shells' | 'skates' | 'gowns' | 'records' | 'hats';

const SWEET = ['#f08aa4', '#f6c667', '#8ed0c4', '#c9a0dc', '#f7a07a', '#8bbbe6', '#fff2dc'];

const DISPLAY: Record<Treat, (ctx: Ctx, x: number, s: number, i: number) => void> = {
  gelato: (ctx, x, s, i) => {
    ctx.fillStyle = '#d99a52';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.16, -s * 0.5);
    ctx.lineTo(x + s * 0.16, -s * 0.5);
    ctx.lineTo(x, 0);
    ctx.fill();
    for (const [dx, dy, k] of [
      [-0.1, 0.58, 0],
      [0.1, 0.58, 1],
      [0, 0.75, 2],
    ]) {
      ctx.fillStyle = SWEET[(i + k * 2) % SWEET.length];
      ctx.beginPath();
      ctx.arc(x + dx * s, -s * dy, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  flowers: (ctx, x, s, i) => {
    ctx.fillStyle = ['#e9d3c4', '#a8cfc8', '#e6a9b4'][i % 3];
    ctx.fillRect(x - s * 0.14, -s * 0.34, s * 0.28, s * 0.34);
    for (let k = 0; k < 9; k++) {
      const [angle, reach] = [k * 2.4, s * (0.08 + (k % 3) * 0.08)];
      ctx.fillStyle = k % 4 === 3 ? '#5f8f5a' : SWEET[(i + k) % 6];
      ctx.beginPath();
      ctx.arc(x + Math.cos(angle) * reach, -s * 0.58 + Math.sin(angle) * reach, s * 0.085, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  cakes: (ctx, x, s, i) => {
    for (const [k, r] of [0.32, 0.23, 0.14].entries()) {
      ctx.fillStyle = SWEET[(i + k) % SWEET.length];
      ctx.fillRect(x - r * s, -s * (0.32 + k * 0.2), r * 2 * s, s * 0.2);
      ctx.fillStyle = '#fffaf2';
      ctx.fillRect(x - r * s, -s * (0.32 + k * 0.2), r * 2 * s, s * 0.05);
    }
    ctx.fillStyle = '#b08a52';
    ctx.fillRect(x - s * 0.36, -s * 0.12, s * 0.72, s * 0.04);
    ctx.fillRect(x - s * 0.03, -s * 0.1, s * 0.06, s * 0.1);
  },
  shells: (ctx, x, s, i) => {
    for (let k = -3; k <= 3; k++) {
      ctx.fillStyle = k % 2 ? SWEET[i % 6] : '#fff0e4';
      ctx.beginPath();
      ctx.moveTo(x, -s * 0.06);
      ctx.arc(x, -s * 0.06, s * 0.42, -Math.PI / 2 + k * 0.32 - 0.16, -Math.PI / 2 + k * 0.32 + 0.17);
      ctx.fill();
    }
  },
  skates: (ctx, x, s, i) => {
    ctx.fillStyle = SWEET[i % SWEET.length];
    ctx.fillRect(x - s * 0.2, -s * 0.72, s * 0.2, s * 0.5);
    ctx.fillRect(x - s * 0.2, -s * 0.36, s * 0.44, s * 0.2);
    for (const dx of [-0.12, 0.16]) {
      ctx.fillStyle = '#6a4a5a';
      ctx.beginPath();
      ctx.arc(x + dx * s, -s * 0.09, s * 0.085, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  gowns: (ctx, x, s, i) => {
    ctx.fillStyle = SWEET[(i * 2) % SWEET.length];
    ctx.beginPath();
    ctx.moveTo(x - s * 0.09, -s * 0.86);
    ctx.lineTo(x + s * 0.09, -s * 0.86);
    ctx.lineTo(x + s * 0.07, -s * 0.56);
    ctx.quadraticCurveTo(x + s * 0.28, -s * 0.3, x + s * 0.3, -s * 0.06);
    ctx.lineTo(x - s * 0.3, -s * 0.06);
    ctx.quadraticCurveTo(x - s * 0.28, -s * 0.3, x - s * 0.07, -s * 0.56);
    ctx.fill();
    ctx.fillStyle = '#e6cdb8';
    ctx.fillRect(x - s * 0.02, -s * 0.97, s * 0.04, s * 0.12);
  },
  records: (ctx, x, s, i) => {
    ctx.fillStyle = SWEET[(i * 3) % SWEET.length];
    ctx.fillRect(x - s * 0.34, -s * 0.72, s * 0.68, s * 0.7);
    ctx.fillStyle = '#4a3444';
    ctx.beginPath();
    ctx.arc(x, -s * 0.37, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = SWEET[(i + 2) % SWEET.length];
    ctx.beginPath();
    ctx.arc(x, -s * 0.37, s * 0.09, 0, Math.PI * 2);
    ctx.fill();
  },
  hats: (ctx, x, s, i) => {
    ctx.fillStyle = SWEET[i % SWEET.length];
    ctx.beginPath();
    ctx.ellipse(x, -s * 0.44, s * 0.38, s * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(x, -s * 0.48, s * 0.2, s * 0.24, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#8a5a6a';
    ctx.fillRect(x - s * 0.2, -s * 0.53, s * 0.4, s * 0.06);
    ctx.fillRect(x - s * 0.02, -s * 0.36, s * 0.04, s * 0.36);
  },
};

export function vitrine(treat: Treat, room: string): Painter {
  return (ctx, _, w, h) => {
    const depth = ctx.createLinearGradient(0, 0, 0, h);
    depth.addColorStop(0, '#6f5a66');
    depth.addColorStop(0.22, room);
    depth.addColorStop(1, '#7e6672');
    ctx.fillStyle = depth;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#fff3da';
      ctx.beginPath();
      ctx.arc(((i + 0.5) * w) / 5, h * 0.12, h * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(((i + 0.5) * w) / 5 - 1, 0, 2, h * 0.1);
    }
    for (const [shelf, y] of [0.6, 0.97].entries()) {
      const count = 7 - shelf * 2;
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = 'rgba(70, 40, 60, 0.22)';
        ctx.fillRect(((i + 0.2) * w) / count, h * y - 5, (w / count) * 0.6, 5);
        ctx.save();
        ctx.translate(0, h * y);
        DISPLAY[treat](ctx, ((i + 0.5) * w) / count, h * (0.36 + shelf * 0.1), i + shelf * 3);
        ctx.restore();
      }
      ctx.fillStyle = '#f3e4d8';
      ctx.fillRect(0, h * y, w, 8);
    }
    const sky = ctx.createLinearGradient(0, 0, w * 0.5, h);
    sky.addColorStop(0, 'rgba(196, 232, 246, 0.42)');
    sky.addColorStop(0.5, 'rgba(196, 232, 246, 0.05)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (const at of [0.12, 0.58]) {
      ctx.beginPath();
      ctx.moveTo(w * at, h);
      ctx.lineTo(w * (at + 0.2), 0);
      ctx.lineTo(w * (at + 0.29), 0);
      ctx.lineTo(w * (at + 0.09), h);
      ctx.fill();
    }
  };
}

export const glassDoor =
  (paint: string): Painter =>
  (ctx, _, w, h) => {
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(w * 0.06, h * 0.02, w * 0.88, 4);
    const [x, y, gw] = [w * 0.2, h * 0.08, w * 0.6];
    const glass = ctx.createLinearGradient(0, 0, w, h * 0.6);
    glass.addColorStop(0, '#b9e2ec');
    glass.addColorStop(0.6, '#4f7484');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.roundRect(x, y, gw, h * 0.56, gw / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80, 40, 60, 0.4)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = paint;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(w / 2, y);
    ctx.lineTo(w / 2, y + h * 0.56);
    ctx.moveTo(x, y + h * 0.28);
    ctx.lineTo(x + gw, y + h * 0.28);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(80, 40, 60, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.2, h * 0.7, w * 0.6, h * 0.24);
    ctx.fillStyle = '#e2b866';
    ctx.beginPath();
    ctx.arc(w * 0.88, h * 0.52, 8, 0, Math.PI * 2);
    ctx.fill();
  };
