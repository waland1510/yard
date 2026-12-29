import { gilded } from './panem-art';
import { rebelBadge, seal } from './panem-regalia';
import { makeRng } from './rng';
import type { Ctx, Painter } from './street-atlas';
import { lettering } from './street-shops';

const DECO = '"Copperplate", "Copperplate Gothic Light", "Optima", "Trajan Pro", Georgia, serif';
const BLOCK = '"Futura", "Avenir Next", "Century Gothic", "Trebuchet MS", sans-serif';

export function fascia(name: string, field: string, metal: string): Painter {
  return (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    const sheen = ctx.createLinearGradient(0, 0, w, h);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
    sheen.addColorStop(0.35, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
    sheen.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);
    gilded(
      ctx,
      () => {
        ctx.lineWidth = 2.4;
        ctx.strokeRect(6, 6, w - 12, h - 12);
        for (const side of [-1, 1])
          for (let i = 0; i < 3; i++)
            ctx.fillRect(w / 2 + side * (w / 2 - 16 - i * 7) - 1.5, h * (0.24 + i * 0.08), 3, h * (0.52 - i * 0.16));
      },
      1,
      metal
    );
    gilded(ctx, () => lettering(ctx, name, w / 2, h * 0.54, w * 0.82, h * 0.52, DECO), 1.4, metal);
    glow.globalAlpha = 0.55;
    glow.fillStyle = metal;
    lettering(glow, name, w / 2, h * 0.54, w * 0.82, h * 0.52, DECO);
  };
}

/** Bright on both sheets, as a screen is. */
const onScreen = (draw: (ctx: Ctx, w: number, h: number) => void): Painter => {
  return (ctx, glow, w, h) => {
    for (const target of [ctx, glow]) {
      target.save();
      draw(target, w, h);
      target.restore();
    }
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  };
};

function hexagons(ctx: Ctx, w: number, h: number, size: number, ink: string) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  const rise = size * Math.sqrt(3);
  for (let c = 0; c * size * 1.5 < w + size; c++)
    for (let r = -1; r * rise < h + rise; r++) {
      const [x, y] = [c * size * 1.5, (r + (c % 2) / 2) * rise];
      ctx.beginPath();
      for (let k = 0; k <= 6; k++)
        ctx.lineTo(x + Math.cos((k * Math.PI) / 3) * size, y + Math.sin((k * Math.PI) / 3) * size);
      ctx.stroke();
    }
}

function studio(ctx: Ctx, w: number, h: number) {
  const set = ctx.createLinearGradient(0, 0, 0, h);
  set.addColorStop(0, '#123c50');
  set.addColorStop(0.6, '#1f7f8a');
  set.addColorStop(1, '#0c2530');
  ctx.fillStyle = set;
  ctx.fillRect(0, 0, w, h);
  hexagons(ctx, w, h, h * 0.13, 'rgba(140, 250, 240, 0.4)');
}

function presenter(ctx: Ctx, x: number, foot: number, s: number, hair: string, suit: string) {
  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.52, foot);
  ctx.quadraticCurveTo(x - s * 0.5, foot - s * 0.5, x, foot - s * 0.52);
  ctx.quadraticCurveTo(x + s * 0.5, foot - s * 0.5, x + s * 0.52, foot);
  ctx.fill();
  ctx.fillStyle = '#fbe8cf';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.12, foot - s * 0.5);
  ctx.lineTo(x, foot - s * 0.16);
  ctx.lineTo(x + s * 0.12, foot - s * 0.5);
  ctx.fill();
  ctx.fillStyle = '#e9b48c';
  ctx.beginPath();
  ctx.ellipse(x, foot - s * 0.74, s * 0.2, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.22, foot - s * 0.72);
  ctx.bezierCurveTo(x - s * 0.34, foot - s * 1.2, x - s * 0.02, foot - s * 1.22, x + s * 0.3, foot - s * 1.26);
  ctx.bezierCurveTo(x + s * 0.34, foot - s * 1.02, x + s * 0.24, foot - s * 0.9, x + s * 0.2, foot - s * 0.76);
  ctx.quadraticCurveTo(x + s * 0.04, foot - s * 0.98, x - s * 0.22, foot - s * 0.72);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x, foot - s * 0.63, s * 0.12, s * 0.055, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#2a1a18';
  for (const side of [-1, 1]) ctx.fillRect(x + side * s * 0.09 - s * 0.025, foot - s * 0.79, s * 0.05, s * 0.035);
}

function ticker(ctx: Ctx, w: number, h: number, words: string, field = '#b3261f') {
  ctx.fillStyle = field;
  ctx.fillRect(0, h * 0.84, w, h * 0.16);
  ctx.fillStyle = '#fff4d8';
  lettering(ctx, words, w / 2, h * 0.925, w * 0.92, h * 0.1, BLOCK);
}

export const liveShow = onScreen((ctx, w, h) => {
  studio(ctx, w, h);
  presenter(ctx, w * 0.32, h * 0.86, h * 0.56, '#3f7fe0', '#1b2a5c');
  presenter(ctx, w * 0.66, h * 0.86, h * 0.5, '#e9e4da', '#6a1f4a');
  ctx.fillStyle = '#e02a24';
  ctx.fillRect(w * 0.05, h * 0.07, w * 0.15, h * 0.12);
  ctx.fillStyle = '#ffffff';
  lettering(ctx, 'LIVE', w * 0.125, h * 0.135, w * 0.12, h * 0.09, BLOCK);
  seal(ctx, w * 0.91, h * 0.14, h * 0.1, '#ffe08a');
  ticker(ctx, w, h, 'YOU ARE ENJOYING THE SHOW');
});

export const oddsBoard = onScreen((ctx, w, h) => {
  ctx.fillStyle = '#101820';
  ctx.fillRect(0, 0, w, h);
  hexagons(ctx, w, h, h * 0.16, 'rgba(111, 240, 230, 0.14)');
  ctx.fillStyle = '#ffd27a';
  lettering(ctx, 'TONIGHT’S ODDS', w / 2, h * 0.12, w * 0.86, h * 0.14, BLOCK);
  const rows = [
    ['TRIDENT CATCHES FISH', '9–1'],
    ['CAPE CATCHES FIRE', '1–9'],
    ['CAT LIKES ANYBODY', '500–1'],
    ['ESCORT ON SCHEDULE', 'EVENS'],
  ];
  ctx.font = `bold ${h * 0.095}px ${BLOCK}`;
  ctx.textBaseline = 'middle';
  rows.forEach(([what, odds], i) => {
    const y = h * (0.31 + i * 0.15);
    ctx.fillStyle = i % 2 ? 'rgba(111, 240, 230, 0.08)' : 'rgba(111, 240, 230, 0.18)';
    ctx.fillRect(w * 0.04, y - h * 0.065, w * 0.92, h * 0.13);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9ff6ee';
    ctx.fillText(what, w * 0.07, y, w * 0.64);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd27a';
    ctx.fillText(odds, w * 0.93, y);
  });
  ticker(ctx, w, h, 'MAY THEY BE EVER IN YOUR FAVOUR', '#7a5a1c');
});

/** For a hexagon with its points left and right. */
export const hexAdvert = (big: string, small: string, tint: string): Painter =>
  onScreen((ctx, w, h) => {
    const air = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.55);
    air.addColorStop(0, '#0f4a52');
    air.addColorStop(1, '#072028');
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, w, h);
    hexagons(ctx, w, h, w * 0.09, 'rgba(111, 240, 230, 0.3)');
    ctx.fillStyle = tint;
    const lines = big.split('\n');
    lines.forEach((line, i) =>
      lettering(ctx, line, w / 2, h * (0.44 + (i - (lines.length - 1) / 2) * 0.2), w * 0.72, h * 0.19, BLOCK)
    );
    ctx.fillStyle = '#c9fff8';
    lettering(ctx, small, w / 2, h * 0.76, w * 0.56, h * 0.075, BLOCK);
    ctx.strokeStyle = tint;
    ctx.lineWidth = 3;
    for (const y of [0.2, 0.68]) {
      ctx.beginPath();
      ctx.moveTo(w * 0.3, h * y);
      ctx.lineTo(w * 0.7, h * y);
      ctx.stroke();
    }
  });

export const chalkBird: Painter = (ctx, _, w, h) => {
  ctx.clearRect(0, 0, w, h);
  rebelBadge(ctx, w / 2, h / 2, w * 0.42, '#f4efe2');
  ctx.globalCompositeOperation = 'destination-out';
  const rng = makeRng(12);
  for (let i = 0; i < 420; i++) ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 3, 1 + rng() * 2);
  ctx.globalCompositeOperation = 'source-over';
};

/** A Capitol poster that somebody with chalk has been at. */
export const poster = (title: string, lines: readonly string[], rebel: boolean): Painter => {
  return (ctx, _, w, h) => {
    ctx.fillStyle = '#efe3c8';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b3261f';
    ctx.fillRect(w * 0.05, h * 0.035, w * 0.9, h * 0.52);
    seal(ctx, w / 2, h * 0.3, w * 0.33, '#f0c667');
    ctx.fillStyle = '#2a1a16';
    lettering(ctx, title, w / 2, h * 0.65, w * 0.88, h * 0.105, BLOCK);
    lines.forEach((line, i) => lettering(ctx, line, w / 2, h * (0.77 + i * 0.08), w * 0.86, h * 0.055, BLOCK));
    if (rebel) rebelBadge(ctx, w * 0.52, h * 0.32, w * 0.42, 'rgba(24, 20, 22, 0.88)');
  };
};

export const plate = (words: string, field: string, ink: string): Painter => {
  return (ctx, _, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = ink;
    const lines = words.split('\n');
    lines.forEach((line, i) =>
      lettering(ctx, line, w / 2, (h * (i + 0.55)) / lines.length, w * 0.86, (h / lines.length) * 0.6, BLOCK)
    );
  };
};

export const plankSign = (words: string, planks = 2): Painter => {
  return (ctx, _, w, h) => {
    const rng = makeRng(words.length * 13 + 3);
    for (let i = 0; i < planks; i++) {
      const tone = 158 + rng() * 34;
      ctx.fillStyle = `rgb(${tone + 14}, ${tone - 18}, ${tone - 62})`;
      ctx.fillRect(0, (i * h) / planks, w, h / planks);
      ctx.fillStyle = 'rgba(40, 22, 10, 0.12)';
      for (let k = 0; k < 14; k++) ctx.fillRect(rng() * w * 0.7, (i + rng()) * (h / planks), w * 0.5 * rng(), 1.5);
      ctx.fillStyle = 'rgba(30, 14, 6, 0.6)';
      if (i) ctx.fillRect(0, (i * h) / planks - 1, w, 2);
    }
    ctx.fillStyle = 'rgba(28, 16, 10, 0.88)';
    lettering(ctx, words, w / 2, h * 0.54, w * 0.9, h * 0.56, BLOCK);
  };
};

/** The side of a crate, with its district stencilled on. */
export const crateSide = (district: string, goods: string): Painter => {
  return (ctx, _, w, h) => {
    const rng = makeRng(district.length * 7 + goods.length);
    const planks = 5;
    for (let i = 0; i < planks; i++) {
      const tone = 150 + rng() * 44;
      ctx.fillStyle = `rgb(${tone + 14}, ${tone - 18}, ${tone - 62})`;
      ctx.fillRect(0, (i * h) / planks, w, h / planks);
      ctx.fillStyle = 'rgba(40, 22, 10, 0.12)';
      for (let k = 0; k < 9; k++) ctx.fillRect(rng() * w * 0.6, (i + rng()) * (h / planks), w * 0.5 * rng(), 1.5);
      ctx.fillStyle = 'rgba(30, 14, 6, 0.75)';
      ctx.fillRect(0, ((i + 1) * h) / planks - 3, w, 3);
    }
    ctx.fillStyle = '#6a4626';
    for (const x of [0, w * 0.9]) ctx.fillRect(x, 0, w * 0.1, h);
    ctx.fillStyle = 'rgba(28, 16, 10, 0.86)';
    lettering(ctx, district, w / 2, h * 0.36, w * 0.74, h * 0.2, BLOCK);
    lettering(ctx, goods, w / 2, h * 0.62, w * 0.72, h * 0.14, BLOCK);
  };
};
