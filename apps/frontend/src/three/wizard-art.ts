import { makeRng, pickFloat } from './rng';
import type { Ctx, Painter } from './street-atlas';
import { lettering } from './street-shops';
import { homely, quiet } from './street-windows';

const grey = (tone: number, warm = 0) =>
  `rgba(${Math.round(tone + warm)}, ${Math.round(tone)}, ${Math.round(tone - warm)}, 1)`;

const SHINGLES = 13;

export function shingles(seed: number, rounded: boolean): Painter {
  return (ctx, _, w, h) => {
    const rng = makeRng(seed);
    const [each, course] = [w / SHINGLES, h / SHINGLES];
    ctx.fillStyle = grey(70);
    ctx.fillRect(0, 0, w, h);
    for (let r = SHINGLES; r >= 0; r--) {
      const tones = Array.from({ length: SHINGLES }, () => [150 + rng() * 80, rng() * 14 - 5, rng() * 3] as const);
      for (let c = -1; c <= SHINGLES; c++) {
        const [tone, warm, slip] = tones[(c + SHINGLES) % SHINGLES];
        const x = (c + (r % 2) * 0.5) * each;
        const foot = (r + 1) * course + slip;
        const tile = (dy: number, colour: string) => {
          ctx.fillStyle = colour;
          ctx.beginPath();
          ctx.moveTo(x + 0.8, foot - course - 4);
          ctx.lineTo(x + each - 0.8, foot - course - 4);
          if (rounded) {
            ctx.lineTo(x + each - 0.8, foot - course * 0.45 + dy);
            ctx.quadraticCurveTo(x + each - 1, foot + dy, x + each / 2, foot + dy);
            ctx.quadraticCurveTo(x + 1, foot + dy, x + 0.8, foot - course * 0.45 + dy);
          } else {
            ctx.lineTo(x + each - 0.8, foot + dy);
            ctx.lineTo(x + 0.8, foot + dy);
          }
          ctx.fill();
        };
        tile(4, 'rgba(12, 10, 20, 0.55)');
        tile(0, grey(tone, warm));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(x + 2, foot - course * 0.5, each * 0.3, course * 0.4);
      }
    }
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = i % 3 ? 'rgba(96, 112, 66, 0.2)' : 'rgba(20, 18, 30, 0.16)';
      ctx.beginPath();
      ctx.ellipse(rng() * w, rng() * h, 8 + rng() * 26, 4 + rng() * 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  };
}

function limewash(ctx: Ctx, w: number, h: number, seed: number) {
  const rng = makeRng(seed);
  ctx.fillStyle = '#e9e1d2';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255, 252, 240, 0.12)' : 'rgba(96, 74, 56, 0.09)';
    ctx.beginPath();
    ctx.ellipse(rng() * w, rng() * h, 16 + rng() * 60, 8 + rng() * 30, rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 34; i++) {
    const [x, y] = [rng() * w, rng() * h * 0.6];
    ctx.fillStyle = `rgba(70, 54, 44, ${0.05 + rng() * 0.08})`;
    ctx.fillRect(x, y, 2 + rng() * 7, 40 + rng() * h * 0.35);
  }
  ctx.strokeStyle = 'rgba(66, 52, 44, 0.36)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 7; i++) {
    let [x, y] = [rng() * w, rng() * h];
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 6; k++) {
      x += pickFloat(rng, -14, 14);
      y += pickFloat(rng, 3, 16);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

export const daub: Painter = (ctx, _, w, h) => limewash(ctx, w, h, 71);

export function timbered(seed: number, braced: boolean): Painter {
  return (ctx, _, w, h) => {
    limewash(ctx, w, h, seed);
    const rng = makeRng(seed + 9);
    const stick = (x: number, y: number, sw: number, sh: number) => {
      ctx.fillStyle = 'rgba(20, 12, 14, 0.4)';
      ctx.fillRect(x - 2, y + 3, sw + 5, sh);
      ctx.fillStyle = grey(44 + rng() * 14, 9);
      ctx.fillRect(x, y, sw, sh);
    };
    const studs = braced ? 4 : 8;
    if (braced) {
      ctx.strokeStyle = grey(48, 9);
      ctx.lineWidth = 17;
      for (let i = 0; i < 4; i++) {
        const [a, b] = i % 2 ? [i, i + 1] : [i + 1, i];
        ctx.beginPath();
        ctx.moveTo((a * w) / 4, h * 0.52);
        ctx.quadraticCurveTo(((a + b) * w) / 8, h * 0.62, (b * w) / 4, h * 0.96);
        ctx.stroke();
      }
      stick(0, h * 0.48, w, 20);
    }
    for (let i = 0; i < studs; i++) stick((i * w) / studs - 9, 0, 18, h);
    stick(0, 0, w, 24);
    stick(0, h - 32, w, 32);
  };
}

export const boards: Painter = (ctx, _, w, h) => {
  const rng = makeRng(404);
  const planks = 8;
  for (let i = 0; i < planks; i++) {
    const y = (i * h) / planks;
    ctx.fillStyle = grey(150 + rng() * 60, 8);
    ctx.fillRect(0, y, w, h / planks);
    for (let k = 0; k < 16; k++) {
      ctx.fillStyle = `rgba(30, 18, 12, ${0.05 + rng() * 0.12})`;
      ctx.fillRect(rng() * w * 0.7, y + rng() * (h / planks), w * (0.15 + rng() * 0.5), 1.3);
    }
    ctx.fillStyle = 'rgba(12, 6, 8, 0.7)';
    ctx.fillRect(0, y + h / planks - 3, w, 3);
    ctx.fillStyle = 'rgba(16, 14, 18, 0.8)';
    for (const x of [0.04, 0.5, 0.95]) ctx.fillRect(x * w, y + h / planks / 2 - 2, 4, 4);
  }
};

export const rubble: Painter = (ctx, _, w, h) => {
  const rng = makeRng(1066);
  ctx.fillStyle = '#5d564f';
  ctx.fillRect(0, 0, w, h);
  const rows = 9;
  for (let r = 0; r < rows; r++) {
    let x = 0;
    while (x < w) {
      const wide = Math.min(w - x, 24 + rng() * 46);
      const left = w - x - wide < 20 ? w - x : wide;
      const tone = 138 + rng() * 74;
      ctx.fillStyle = grey(tone, 8 + rng() * 8);
      ctx.beginPath();
      ctx.roundRect(x + 1.5, (r * h) / rows + 1.5, left - 3, h / rows - 3, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 246, 226, 0.16)';
      ctx.fillRect(x + 4, (r * h) / rows + 2, left - 8, 3);
      ctx.fillStyle = 'rgba(24, 18, 26, 0.2)';
      ctx.fillRect(x + 4, ((r + 1) * h) / rows - 6, left - 8, 3);
      x += left;
    }
  }
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255, 250, 236, 0.1)' : 'rgba(30, 24, 30, 0.13)';
    ctx.fillRect(rng() * w, rng() * h, 2, 2);
  }
};

function leads(ctx: Ctx, w: number, h: number, colour: string) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2.6;
  const step = w / 4;
  const rise = step * 1.45;
  ctx.beginPath();
  for (let x = -h; x < w + h; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (h / rise) * step, h);
    ctx.moveTo(x, h);
    ctx.lineTo(x + (h / rise) * step, 0);
  }
  ctx.stroke();
}

function oldGlass(ctx: Ctx, w: number, h: number, seed: number, strength: number) {
  const rng = makeRng(seed);
  for (let i = 0; i < 26; i++) {
    const [x, y, r] = [rng() * w, rng() * h, w * 0.09];
    ctx.fillStyle = i % 3 ? `rgba(255, 226, 170, ${strength})` : `rgba(80, 40, 70, ${strength})`;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.45);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r * 1.45);
    ctx.lineTo(x - r, y);
    ctx.fill();
  }
}

const CASEMENT = { frame: '#2a1c18', columns: 1, rows: 1, glass: ['#6a5f9a', '#171428'] as const };

export function litLeads(resident: Parameters<typeof homely>[1], warm: string, cloth: string, seed: number): Painter {
  const room = homely(CASEMENT, resident, warm, cloth);
  return (ctx, glow, w, h) => {
    room(ctx, glow, w, h);
    oldGlass(ctx, w, h, seed, 0.16);
    oldGlass(glow, w, h, seed, 0.16);
    leads(ctx, w, h, '#1d1518');
    leads(glow, w, h, '#000');
  };
}

export function darkLeads(seed: number, curtain: string | null): Painter {
  const room = quiet(CASEMENT, curtain);
  return (ctx, glow, w, h) => {
    room(ctx, glow, w, h);
    oldGlass(ctx, w, h, seed, 0.1);
    leads(ctx, w, h, '#0f0c14');
  };
}

export type Trade =
  'cauldrons' | 'brooms' | 'books' | 'bottles' | 'cages' | 'hats' | 'sweets' | 'candles' | 'globes' | 'herbs';

const GLASS = ['#7fd6a8', '#c46fd0', '#f0a040', '#5fb0e8', '#e0566a', '#d8e070'];
const LEATHER = ['#7a2430', '#2e5a4c', '#8a6428', '#33406e', '#5c2f5e', '#c9b48a'];

const WARES: Record<Trade, (ctx: Ctx, x: number, s: number, i: number) => void> = {
  cauldrons: (ctx, x, s, i) => {
    ctx.fillStyle = ['#1b1820', '#7a4524', '#23262e'][i % 3];
    ctx.beginPath();
    ctx.ellipse(x, -s * 0.34, s * 0.38, s * 0.32, 0, 0, Math.PI * 2);
    ctx.rect(x - s * 0.34, -s * 0.72, s * 0.68, s * 0.1);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 214, 140, 0.35)';
    ctx.fillRect(x - s * 0.22, -s * 0.5, s * 0.07, s * 0.24);
  },
  brooms: (ctx, x, s, i) => {
    ctx.save();
    ctx.translate(x, 0);
    ctx.rotate((i % 3) * 0.09 - 0.09);
    ctx.fillStyle = ['#7a4a26', '#4a2c1c', '#96683a'][i % 3];
    ctx.fillRect(-s * 0.03, -s * 1.02, s * 0.06, s * 0.7);
    ctx.fillStyle = '#b8863c';
    ctx.beginPath();
    ctx.moveTo(-s * 0.06, -s * 0.4);
    ctx.quadraticCurveTo(-s * 0.26, -s * 0.2, -s * 0.13, 0);
    ctx.lineTo(s * 0.13, 0);
    ctx.quadraticCurveTo(s * 0.26, -s * 0.2, s * 0.06, -s * 0.4);
    ctx.fill();
    ctx.fillStyle = '#5a2030';
    ctx.fillRect(-s * 0.08, -s * 0.38, s * 0.16, s * 0.05);
    ctx.restore();
  },
  books: (ctx, x, s, i) => {
    for (let k = 0; k < 5; k++) {
      const tall = s * (0.62 + (((i * 5 + k * 3) % 7) / 7) * 0.34);
      ctx.fillStyle = LEATHER[(i * 2 + k) % LEATHER.length];
      ctx.fillRect(x + (k - 2.5) * s * 0.17, -tall, s * 0.15, tall);
      ctx.fillStyle = 'rgba(255, 222, 140, 0.65)';
      ctx.fillRect(x + (k - 2.5) * s * 0.17, -tall * 0.82, s * 0.15, 3);
    }
  },
  bottles: (ctx, x, s, i) => {
    for (const k of [-1, 0, 1]) {
      const cx = x + k * s * 0.28;
      const r = s * (0.09 + ((i + k + 3) % 3) * 0.02);
      ctx.fillStyle = GLASS[(i * 2 + k + 6) % GLASS.length];
      ctx.beginPath();
      if ((i + k) % 2) ctx.ellipse(cx, -r * 1.2, r * 1.2, r * 1.2, 0, 0, Math.PI * 2);
      else ctx.rect(cx - r, -r * 3.4, r * 2, r * 3.4);
      ctx.rect(cx - r * 0.35, -s * 0.52, r * 0.7, s * 0.4);
      ctx.fill();
      ctx.fillStyle = '#6a4528';
      ctx.fillRect(cx - r * 0.4, -s * 0.57, r * 0.8, s * 0.07);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillRect(cx - r * 0.5, -r * 1.8, 2.5, r * 1.1);
    }
  },
  cages: (ctx, x, s, i) => {
    ctx.fillStyle = ['#f3ead6', '#7a5a40', '#3a3440'][i % 3];
    ctx.beginPath();
    ctx.ellipse(x, -s * 0.32, s * 0.12, s * 0.2, 0, 0, Math.PI * 2);
    ctx.arc(x, -s * 0.54, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6a30';
    ctx.lineWidth = 2;
    for (const k of [-1, -0.5, 0, 0.5, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + k * s * 0.26, 0);
      ctx.lineTo(x + k * s * 0.26, -s * 0.6);
      ctx.quadraticCurveTo(x + k * s * 0.22, -s * 0.84, x, -s * 0.9);
      ctx.stroke();
    }
    ctx.strokeRect(x - s * 0.26, -s * 0.06, s * 0.52, s * 0.06);
  },
  hats: (ctx, x, s, i) => {
    ctx.fillStyle = ['#2b2350', '#24402f', '#571f33', '#1c1a22'][i % 4];
    ctx.beginPath();
    ctx.ellipse(x, -s * 0.1, s * 0.36, s * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - s * 0.2, -s * 0.12);
    ctx.quadraticCurveTo(x - s * 0.06, -s * 0.5, x + s * (i % 2 ? 0.2 : -0.12), -s * 0.92);
    ctx.quadraticCurveTo(x + s * 0.1, -s * 0.5, x + s * 0.2, -s * 0.12);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(x - s * 0.18, -s * 0.22, s * 0.36, s * 0.06);
  },
  sweets: (ctx, x, s, i) => {
    ctx.fillStyle = 'rgba(255, 248, 226, 0.5)';
    ctx.fillRect(x - s * 0.22, -s * 0.64, s * 0.44, s * 0.64);
    for (let k = 0; k < 16; k++) {
      ctx.fillStyle = GLASS[(k * 5 + i) % GLASS.length];
      ctx.beginPath();
      ctx.arc(x + (((k * 7) % 5) - 2) * s * 0.085, -s * (0.07 + Math.floor(k / 4) * 0.13), s * 0.055, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a3a4a';
    ctx.fillRect(x - s * 0.24, -s * 0.74, s * 0.48, s * 0.11);
  },
  candles: (ctx, x, s, i) => {
    for (const k of [-1, 0, 1]) {
      const [cx, tall] = [x + k * s * 0.24, s * (0.3 + ((i + k + 4) % 3) * 0.14)];
      ctx.fillStyle = '#f4e6c2';
      ctx.fillRect(cx - s * 0.05, -tall, s * 0.1, tall);
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.ellipse(cx, -tall - s * 0.09, s * 0.035, s * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8a6a30';
    ctx.fillRect(x - s * 0.34, -s * 0.05, s * 0.68, s * 0.05);
  },
  globes: (ctx, x, s, i) => {
    ctx.fillStyle = ['#35597e', '#7a4f2e', '#2d2a52'][i % 3];
    ctx.beginPath();
    ctx.arc(x, -s * 0.46, s * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    for (const tilt of [0.3, -0.7]) {
      ctx.beginPath();
      ctx.ellipse(x, -s * 0.46, s * 0.33, s * 0.11, tilt + i, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(x - s * 0.02, -s * 0.2, s * 0.04, s * 0.2);
    ctx.fillRect(x - s * 0.15, -s * 0.05, s * 0.3, s * 0.05);
  },
  herbs: (ctx, x, s, i) => {
    ctx.strokeStyle = ['#4f6a34', '#7a7a3a', '#6a4a5e'][i % 3];
    ctx.lineWidth = 3;
    for (let k = -4; k <= 4; k++) {
      ctx.beginPath();
      ctx.moveTo(x, -s * 0.96);
      ctx.quadraticCurveTo(x + k * s * 0.03, -s * 0.5, x + k * s * 0.07, -s * (0.2 + (k % 2) * 0.08));
      ctx.stroke();
    }
    ctx.fillStyle = '#d8b070';
    ctx.fillRect(x - s * 0.07, -s * 0.84, s * 0.14, s * 0.06);
  },
};

export function wares(trade: Trade): Painter {
  return (ctx, glow, w, h) => {
    for (const target of [ctx, glow]) {
      const room = target.createRadialGradient(w * 0.5, h * 0.3, 10, w * 0.5, h * 0.4, w * 0.62);
      room.addColorStop(0, '#ffe9b4');
      room.addColorStop(0.45, '#eda956');
      room.addColorStop(1, '#7a3f20');
      target.fillStyle = room;
      target.fillRect(0, 0, w, h);
      for (const [shelf, y] of [0.33, 0.66, 0.97].entries()) {
        target.fillStyle = 'rgba(70, 34, 20, 0.28)';
        target.fillRect(0, h * (y - 0.29), w, h * 0.05);
        const count = 8 - shelf;
        for (let i = 0; i < count; i++) {
          target.save();
          target.translate(0, h * y);
          WARES[trade](target, ((i + 0.5) * w) / count, h * (0.26 + shelf * 0.02), i + shelf * 3);
          target.restore();
        }
        target.fillStyle = '#4a2a1a';
        target.fillRect(0, h * y, w, 7);
      }
      const bar = target === ctx ? '#33211a' : '#000';
      target.fillStyle = bar;
      for (let i = 0; i <= 15; i++) target.fillRect((i * w) / 15 - 2, 0, 4, h);
      for (let i = 0; i <= 5; i++) target.fillRect(0, (i * h) / 5 - 2, w, 4);
    }
    ctx.fillStyle = 'rgba(200, 190, 255, 0.07)';
    for (let i = 0; i < 15; i += 4) ctx.fillRect((i * w) / 15, 0, w / 15, h);
  };
}

const HAND = '"Old English Text MT", "Luminari", "Palatino Linotype", Palatino, Georgia, serif';

export function shopBoard(name: string, paint: string, gilt: string): Painter {
  return (ctx, glow, w, h) => {
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, w, h);
    const rng = makeRng(name.length * 31);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 240, 210, 0.05)';
      ctx.fillRect(rng() * w * 0.8, rng() * h, w * (0.1 + rng() * 0.4), 1.6);
    }
    ctx.strokeStyle = gilt;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    lettering(ctx, name, w / 2 + 2, h * 0.52 + 2, w * 0.86, h * 0.56, HAND);
    ctx.fillStyle = gilt;
    lettering(ctx, name, w / 2, h * 0.52, w * 0.86, h * 0.56, HAND);
    glow.globalAlpha = 0.35;
    glow.fillStyle = gilt;
    lettering(glow, name, w / 2, h * 0.52, w * 0.86, h * 0.56, HAND);
  };
}

export function tradeSign(trade: Trade, field: string): Painter {
  return (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 5;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    for (const [target, alpha] of [
      [ctx, 1],
      [glow, 0.28],
    ] as const) {
      target.globalAlpha = alpha;
      target.fillStyle = '#f0cc7a';
      target.beginPath();
      target.arc(w / 2, h * 0.5, w * 0.35, 0, Math.PI * 2);
      target.fill();
      target.save();
      target.translate(0, h * 0.72);
      WARES[trade](target, w / 2, h * 0.5, 1);
      target.restore();
    }
  };
}

export const plankDoor =
  (colour: string, studs: boolean): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, w, h);
    const rng = makeRng(studs ? 5 : 6);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = `rgba(${i % 2 ? '255, 230, 190' : '0, 0, 0'}, ${0.03 + rng() * 0.07})`;
      ctx.fillRect((i * w) / 6, 0, w / 6, h);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect((i * w) / 6 - 1.5, 0, 3, h);
    }
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.09)';
      ctx.fillRect(rng() * w, rng() * h, 1.6, 30 + rng() * 80);
    }
    ctx.fillStyle = '#17141a';
    for (const y of [0.13, 0.8]) {
      ctx.fillRect(0, h * y, w * 0.78, 13);
      ctx.beginPath();
      ctx.arc(w * 0.78, h * y + 6.5, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(0, h * y, w * 0.78, 2);
      ctx.fillStyle = '#17141a';
    }
    if (studs)
      for (let r = 0; r < 9; r++)
        for (let c = 0; c < 6; c++) {
          ctx.beginPath();
          ctx.arc(((c + 0.5) * w) / 6, h * (0.06 + r * 0.11), 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
    for (const target of [ctx, glow]) {
      target.fillStyle = '#ffc873';
      target.beginPath();
      target.arc(w / 2, h * 0.28, w * 0.17, 0, Math.PI * 2);
      target.fill();
      target.fillStyle = target === ctx ? '#17141a' : '#000';
      target.fillRect(w / 2 - 2, h * 0.28 - w * 0.17, 4, w * 0.34);
      target.fillRect(w * 0.33, h * 0.28 - 2, w * 0.34, 4);
    }
    ctx.strokeStyle = '#c9973c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.53, 11, 0, Math.PI * 2);
    ctx.stroke();
  };

export const passage: Painter = (ctx, glow, w, h) => {
  for (const target of [ctx, glow]) {
    const air = target.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.46, h * 0.62);
    air.addColorStop(0, '#ffd28a');
    air.addColorStop(0.28, '#a8643c');
    air.addColorStop(1, target === ctx ? '#1a1322' : '#000');
    target.fillStyle = air;
    target.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      const [y, half] = [h * (0.56 + i * 0.056), w * (0.1 + i * 0.052)];
      target.fillStyle = `rgba(20, 12, 20, ${0.75 - i * 0.05})`;
      target.fillRect(w / 2 - half, y + h * 0.02, half * 2, h * 0.036);
    }
    target.fillStyle = target === ctx ? '#140e18' : '#000';
    for (const side of [0, 1]) {
      target.beginPath();
      target.moveTo(side * w, 0);
      target.lineTo(w * (side ? 0.64 : 0.36), h * 0.16);
      target.lineTo(w * (side ? 0.6 : 0.4), h * 0.56);
      target.lineTo(side * w, h);
      target.fill();
    }
    target.fillStyle = '#fff0c0';
    target.fillRect(w * 0.47, h * 0.24, w * 0.06, h * 0.05);
  }
};

export function notice(title: string, seed: number): Painter {
  return (ctx, _, w, h) => {
    const rng = makeRng(seed);
    ctx.fillStyle = '#d9c497';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(110, 70, 30, 0.24)';
    ctx.fillRect(0, 0, w, 6);
    ctx.fillRect(0, h - 8, w, 8);
    ctx.fillStyle = '#3a2118';
    lettering(ctx, title, w / 2, h * 0.17, w * 0.82, h * 0.16, HAND);
    for (let i = 0; i < 9; i++) ctx.fillRect(w * 0.12, h * (0.34 + i * 0.055), w * (0.5 + rng() * 0.26), 2.4);
    ctx.fillStyle = '#8c2430';
    ctx.beginPath();
    ctx.arc(w * 0.74, h * 0.88, w * 0.09, 0, Math.PI * 2);
    ctx.fill();
  };
}

export const ivyLeaves: Painter = (ctx, _, w, h) => {
  const rng = makeRng(33);
  const count = 96;
  for (let i = 0; i < count; i++) {
    const [angle, reach] = [rng() * Math.PI * 2, Math.sqrt(rng()) * w * 0.41];
    const tone = 74 + (i / count) * 120 + rng() * 60;
    ctx.save();
    ctx.translate(w / 2 + Math.cos(angle) * reach, h / 2 + Math.sin(angle) * reach);
    ctx.rotate(rng() * 6);
    const s = w * (0.05 + rng() * 0.03);
    ctx.fillStyle = grey(tone, 4);
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.45);
    ctx.quadraticCurveTo(s * 0.32, -s * 0.66, s * 0.4, -s * 0.5);
    ctx.lineTo(s * 1.15, -s * 0.36);
    ctx.quadraticCurveTo(s * 0.7, s * 0.24, s * 0.72, s * 0.86);
    ctx.quadraticCurveTo(0, s * 0.55, -s * 0.72, s * 0.86);
    ctx.quadraticCurveTo(-s * 0.7, s * 0.24, -s * 1.15, -s * 0.36);
    ctx.lineTo(-s * 0.4, -s * 0.5);
    ctx.quadraticCurveTo(-s * 0.32, -s * 0.66, 0, -s * 1.45);
    ctx.fill();
    ctx.strokeStyle = grey(tone + 62, 4);
    ctx.lineWidth = s * 0.1;
    for (const [x, y] of [
      [0, -1.2],
      [0.86, -0.26],
      [-0.86, -0.26],
    ]) {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.6);
      ctx.lineTo(x * s, y * s);
      ctx.stroke();
    }
    ctx.restore();
  }
};
