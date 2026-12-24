import type * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import type { UvRect } from './mesh-batch';
import { makeRng } from './rng';

type Ctx = CanvasRenderingContext2D;

interface Board {
  tall: number;
  paint: (ctx: Ctx, w: number, h: number) => void;
}

const WIDE = 1024;

export function boardSheet<Name extends string>(
  boards: Record<Name, Board>
): { texture: THREE.CanvasTexture; rects: Record<Name, UvRect> } {
  const names = Object.keys(boards) as Name[];
  const total = names.reduce((sum, name) => sum + boards[name].tall, 0);
  const rects = {} as Record<Name, UvRect>;
  const texture = paintTexture(WIDE, total, (ctx) => {
    let top = 0;
    for (const name of names) {
      const { tall, paint } = boards[name];
      rects[name] = [0.002, 1 - (top + tall - 2) / total, 0.998, 1 - (top + 2) / total];
      ctx.save();
      ctx.translate(0, top);
      ctx.beginPath();
      ctx.rect(0, 0, WIDE, tall);
      ctx.clip();
      paint(ctx, WIDE, tall);
      ctx.restore();
      top += tall;
    }
  });
  texture.anisotropy = 8;
  return { texture, rects };
}

export function slice([u0, v0, u1, v1]: UvRect, from: number, to: number): UvRect {
  return [u0 + (u1 - u0) * from, v0, u0 + (u1 - u0) * to, v1];
}

function weather(ctx: Ctx, w: number, h: number, seed: number) {
  const rng = makeRng(seed);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = rng() < 0.5 ? 'rgba(255, 244, 220, 0.035)' : 'rgba(0, 0, 0, 0.05)';
    ctx.fillRect(rng() * w, rng() * h, 60 + rng() * 260, 1 + rng() * 5);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, h);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0.3)');
  shade.addColorStop(0.22, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.1)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
}

interface Lettering {
  text: string;
  ground: string;
  ink: string;
  line?: string;
  tall?: number;
}

export function fascia({ text, ground, ink, line = ink, tall = 112 }: Lettering): Board {
  return {
    tall,
    paint: (ctx, w, h) => {
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, w, h);
      weather(ctx, w, h, text.length * 131 + 7);
      ctx.strokeStyle = line;
      ctx.lineWidth = 2;
      ctx.strokeRect(9, 9, w - 18, h - 18);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const size = Math.round(Math.min(h * 0.62, (w * 1.3) / text.length));
      ctx.font = `600 ${size}px Georgia, "Times New Roman", serif`;
      for (const [dx, dy, colour] of [
        [3, 4, 'rgba(0, 0, 0, 0.55)'],
        [-1, -1.5, 'rgba(255, 250, 225, 0.5)'],
        [0, 0, ink],
      ] as const) {
        ctx.fillStyle = colour;
        ctx.fillText(text, w / 2 + dx, h * 0.53 + dy, w * 0.88);
      }
    },
  };
}
