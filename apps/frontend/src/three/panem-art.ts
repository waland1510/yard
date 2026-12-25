import { seal } from './panem-regalia';
import { makeRng } from './rng';
import type { Ctx, Painter } from './street-atlas';

type Drawing = (ctx: Ctx, ink: string) => void;

/** Raised gold: a shadow, a lit edge, and the metal between them. */
export function gilded(ctx: Ctx, draw: Drawing, by = 1.6, metal = '#d2a03c') {
  for (const [shift, ink] of [
    [by, 'rgba(62, 36, 8, 0.85)'],
    [-by * 0.6, '#fff2c4'],
    [0, metal],
  ] as const) {
    ctx.save();
    ctx.translate(shift, shift);
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    draw(ctx, ink);
    ctx.restore();
  }
}

function leaf(ctx: Ctx, x: number, y: number, long: number, turn: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(long * 0.45, -long * 0.3, long, 0);
  ctx.quadraticCurveTo(long * 0.45, long * 0.3, 0, 0);
  ctx.fill();
  ctx.restore();
}

export const laurels: Painter = (ctx, _, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const bays = 3;
  const each = w / bays;
  gilded(ctx, () => {
    for (let b = 0; b < bays; b++) {
      const x = (b + 0.5) * each;
      ctx.beginPath();
      ctx.arc(x, h / 2, h * 0.3, 0, Math.PI * 2);
      ctx.arc(x, h / 2, h * 0.2, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.beginPath();
      ctx.arc(x, h / 2, h * 0.11, 0, Math.PI * 2);
      ctx.fill();
      for (const side of [-1, 1]) {
        const reach = each / 2 - h * 0.34;
        const leaves = 6;
        for (let i = 0; i < leaves; i++) {
          const at = x + side * (h * 0.36 + (reach * i) / leaves);
          const long = h * 0.4 * (1 - i * 0.05);
          for (const lift of [-1, 1]) leaf(ctx, at, h / 2, long, side > 0 ? lift * 0.62 : Math.PI - lift * 0.62);
        }
        ctx.fillRect(side > 0 ? x + h * 0.34 : x - h * 0.34 - reach, h / 2 - 1, reach, 2.4);
      }
    }
  });
};

export const meander: Painter = (ctx, _, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const count = 10;
  const each = w / count;
  gilded(ctx, () => {
    ctx.fillRect(0, 1, w, h * 0.09);
    ctx.fillRect(0, h * 0.9, w, h * 0.09);
    ctx.lineWidth = h * 0.11;
    for (let i = 0; i < count; i++) {
      const x = i * each;
      ctx.beginPath();
      ctx.moveTo(x, h * 0.78);
      ctx.lineTo(x + each * 0.86, h * 0.78);
      ctx.lineTo(x + each * 0.86, h * 0.22);
      ctx.lineTo(x + each * 0.22, h * 0.22);
      ctx.lineTo(x + each * 0.22, h * 0.56);
      ctx.lineTo(x + each * 0.56, h * 0.56);
      ctx.lineTo(x + each * 0.56, h * 0.4);
      ctx.stroke();
    }
  });
};

/** A rising sun of gold blades, its middle at the bottom of the cell. */
export const sunburst: Painter = (ctx, _, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const reach = Math.min(w / 2, h) - 4;
  gilded(ctx, () => {
    const blades = 13;
    for (let i = 0; i < blades; i++) {
      const [a, b] = [(i + 0.12) / blades, (i + 0.88) / blades].map((t) => Math.PI * (1 + t));
      const out = reach * (i % 2 ? 0.86 : 1);
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * reach * 0.36, h - 3 + Math.sin(a) * reach * 0.36);
      ctx.lineTo(w / 2 + Math.cos(a) * out, h - 3 + Math.sin(a) * out);
      ctx.lineTo(w / 2 + Math.cos(b) * out, h - 3 + Math.sin(b) * out);
      ctx.lineTo(w / 2 + Math.cos(b) * reach * 0.36, h - 3 + Math.sin(b) * reach * 0.36);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(w / 2, h - 3, reach * 0.29, Math.PI, 0);
    ctx.fill();
  });
};

/** Black glass with gold chevrons, for the panels between one floor's windows and the next. */
export const obsidian: Painter = (ctx, glow, w, h) => {
  const deep = ctx.createLinearGradient(0, 0, w, h);
  deep.addColorStop(0, '#2c333d');
  deep.addColorStop(0.4, '#14171c');
  deep.addColorStop(0.55, '#222831');
  deep.addColorStop(1, '#0c0e11');
  ctx.fillStyle = deep;
  ctx.fillRect(0, 0, w, h);
  gilded(
    ctx,
    () => {
      ctx.lineWidth = w * 0.03;
      ctx.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9);
      ctx.lineWidth = w * 0.05;
      for (let i = 0; i < 4; i++) {
        const y = h * (0.24 + i * 0.16);
        ctx.beginPath();
        ctx.moveTo(w * 0.14, y + h * 0.13);
        ctx.lineTo(w * 0.5, y);
        ctx.lineTo(w * 0.86, y + h * 0.13);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(w / 2, h * 0.16, w * 0.06, 0, Math.PI * 2);
      ctx.fill();
    },
    1.2
  );
  glow.fillStyle = '#000';
  glow.fillRect(0, 0, w, h);
};

/** Pale on purpose: the colour comes from whoever lays it. */

/** A balcony rail of spread wings between two bars, clear in between. */
export const wingRail: Painter = (ctx, _, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const bays = 5;
  const each = w / bays;
  gilded(ctx, () => {
    ctx.fillRect(0, 2, w, h * 0.09);
    ctx.fillRect(0, h * 0.88, w, h * 0.1);
    ctx.fillRect(0, h * 0.16, w, h * 0.03);
    for (let b = 0; b <= bays; b++) ctx.fillRect(b * each - 3, 0, 6, h);
    for (let b = 0; b < bays; b++) {
      const x = (b + 0.5) * each;
      ctx.lineWidth = h * 0.045;
      for (const side of [-1, 1])
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(x, h * (0.8 - i * 0.05));
          ctx.quadraticCurveTo(
            x + side * each * (0.2 + i * 0.05),
            h * (0.8 - i * 0.12),
            x + side * each * 0.44,
            h * (0.62 - i * 0.13)
          );
          ctx.stroke();
        }
      ctx.beginPath();
      ctx.arc(x, h * 0.38, h * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 3, h * 0.4, 6, h * 0.5);
    }
  });
};

const SQUARES = 2;

export function bronzeDoor(metal: string, glass: string): Painter {
  return (ctx, glow, w, h) => {
    const leafed = ctx.createLinearGradient(0, 0, w, 0);
    for (const [at, ink] of [
      [0, '#1d1209'],
      [0.12, metal],
      [0.48, '#2a1a0c'],
      [0.52, '#2a1a0c'],
      [0.7, metal],
      [1, '#1d1209'],
    ] as const)
      leafed.addColorStop(at, ink);
    ctx.fillStyle = leafed;
    ctx.fillRect(0, 0, w, h);
    const [half, inset] = [w / 2, w * 0.05];
    for (const [i, x] of [0, half].entries()) {
      for (const target of [ctx, glow]) {
        const pane = target.createLinearGradient(0, h * 0.08, 0, h * 0.52);
        pane.addColorStop(0, glass);
        pane.addColorStop(1, '#5a2f12');
        target.fillStyle = pane;
        target.fillRect(x + inset * 1.6, h * 0.08, half - inset * 3.2, h * 0.44);
      }
      gilded(
        ctx,
        () => {
          ctx.lineWidth = 3;
          ctx.strokeRect(x + inset, h * 0.06, half - inset * 2, h * 0.48);
          for (let k = 1; k < 4; k++) {
            const y = h * (0.08 + k * 0.11);
            ctx.beginPath();
            ctx.moveTo(x + inset * 1.6, y);
            ctx.lineTo(x + half / 2, y - h * 0.05);
            ctx.lineTo(x + half - inset * 1.6, y);
            ctx.stroke();
          }
          for (let k = 0; k < SQUARES; k++) {
            const y = h * (0.6 + k * 0.18);
            ctx.strokeRect(x + inset, y, half - inset * 2, h * 0.15);
            ctx.beginPath();
            ctx.arc(x + half / 2, y + h * 0.075, w * 0.055, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillRect(i ? x + 4 : x + half - 10, h * 0.42, 6, h * 0.2);
        },
        1.2
      );
    }
    ctx.fillStyle = '#0c0805';
    ctx.fillRect(half - 1.5, 0, 3, h);
    ctx.fillStyle = '#8a6a34';
    ctx.fillRect(0, h * 0.965, w, h * 0.035);
  };
}

/** The Capitol's seal let into the paving: gold on black, with a ring of rays. */
export const inlaidSeal: Painter = (ctx, _, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const [x, y, r] = [w / 2, h / 2, w / 2 - 3];
  ctx.fillStyle = '#24252b';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  const rng = makeRng(75);
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 60; i++) {
    ctx.strokeStyle = i % 3 ? 'rgba(255, 255, 255, 0.05)' : 'rgba(190, 160, 110, 0.12)';
    ctx.lineWidth = 0.6 + rng() * 1.4;
    ctx.beginPath();
    const [sx, sy] = [rng() * w, rng() * h];
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + rng() * 90 - 45, sy + rng() * 60, sx + rng() * 160 - 80, sy + rng() * 120);
    ctx.stroke();
  }
  ctx.restore();
  const gold = '#b98f3f';
  ctx.fillStyle = gold;
  ctx.strokeStyle = gold;
  for (const [ring, wide] of [
    [0.965, 5],
    [0.66, 3.5],
  ]) {
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.arc(x, y, r * ring, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 48; i++) {
    const at = (i / 48) * Math.PI * 2;
    const [from, to, half] = [0.7, i % 4 ? 0.83 : 0.92, i % 4 ? 0.018 : 0.036];
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(at - half) * r * from, y + Math.sin(at - half) * r * from);
    ctx.lineTo(x + Math.cos(at) * r * to, y + Math.sin(at) * r * to);
    ctx.lineTo(x + Math.cos(at + half) * r * from, y + Math.sin(at + half) * r * from);
    ctx.fill();
  }
  seal(ctx, x, y, r * 0.58, gold);
};

/** Fire for the `cloth` layer. */
export const fire: Painter = (ctx, _, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const tongue = (dx: number, wide: number, tall: number, colour: string) => {
    const [x, foot] = [w / 2 + dx * w, h * 0.985];
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x, foot);
    ctx.bezierCurveTo(
      x - wide * w,
      foot,
      x - wide * w * 1.05,
      foot - tall * h * 0.42,
      x - wide * w * 0.3,
      foot - tall * h * 0.66
    );
    ctx.quadraticCurveTo(x - wide * w * 0.02, foot - tall * h * 0.8, x + wide * w * 0.1, foot - tall * h);
    ctx.quadraticCurveTo(x + wide * w * 0.32, foot - tall * h * 0.74, x + wide * w * 0.74, foot - tall * h * 0.52);
    ctx.bezierCurveTo(x + wide * w * 1.12, foot - tall * h * 0.3, x + wide * w, foot, x, foot);
    ctx.fill();
  };
  tongue(-0.2, 0.2, 0.62, '#e0410f');
  tongue(0.21, 0.19, 0.7, '#e0410f');
  tongue(0, 0.36, 0.97, '#f0560f');
  tongue(-0.1, 0.2, 0.62, '#ff8a1f');
  tongue(0.08, 0.24, 0.74, '#ff9426');
  tongue(0.01, 0.17, 0.52, '#ffc84a');
  tongue(0, 0.1, 0.32, '#fff2b0');
};
