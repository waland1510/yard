import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { makeRng } from './rng';
import { cachedTexture, nightLit, paintMat } from './vehicle-kit';
import type { Outline, SheetPlace, ShellFace } from './vehicle-shell';

export interface PaintPlan {
  key: string;
  width: number;
  height: number;
  rear: number;
  front: number;
  sill: number;
  wheels: readonly { z: number; y: number; radius: number }[];
  seams: Partial<Record<ShellFace, readonly Outline[]>>;
  grime: number;
}

type Rect = readonly [x: number, y: number, w: number, h: number];

const AREAS: Record<ShellFace, Rect> = {
  left: [0, 0, 1, 0.5],
  right: [0, 0, 1, 0.5],
  rear: [0, 0.5, 0.5, 0.5],
  front: [0.5, 0.5, 0.5, 0.25],
  top: [0.5, 0.75, 0.5, 0.25],
};

const spread = (value: number, from: number, to: number) => (value - from) / (to - from);

function flat({ width, height, rear, front }: PaintPlan, face: ShellFace, a: number, b: number) {
  const half = width / 2 + 0.05;
  if (face === 'left' || face === 'right') return [spread(a, rear, front), spread(b, 0, height)] as const;
  if (face === 'top') return [spread(b, rear, front), spread(a, -half, half)] as const;
  return [spread(a, -half, half), spread(b, 0, height)] as const;
}

export function paintPlace(plan: PaintPlan): SheetPlace {
  return (face, a, b) => {
    const [x, y, w, h] = AREAS[face];
    const [u, v] = flat(plan, face, a, b);
    return [x + THREE.MathUtils.clamp(u, 0.004, 0.996) * w, 1 - (y + (1 - THREE.MathUtils.clamp(v, 0.004, 0.996)) * h)];
  };
}

const SELF_LIGHT = { night: 0.09, day: 0.05 };

interface Dirt {
  film: string;
  strength: number;
}

function soil(ctx: CanvasRenderingContext2D, plan: PaintPlan, size: number, { film, strength }: Dirt) {
  const rng = makeRng(plan.key.length * 977 + 31);
  const shade = (alpha: number) => `rgba(${film},${Math.min(1, alpha * strength).toFixed(3)})`;
  for (const face of ['left', 'rear', 'front', 'top'] as const) {
    const [x, y, w, h] = AREAS[face].map((v) => v * size);
    const down = (level: number) => y + h - (level / plan.height) * h;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    if (face === 'top') {
      ctx.fillStyle = shade(0.1);
      ctx.fillRect(x, y, w, h);
    } else {
      const reach = face === 'rear' ? 1.25 : 0.75;
      const splash = ctx.createLinearGradient(0, down(plan.sill), 0, down(plan.sill + reach));
      splash.addColorStop(0, shade(face === 'rear' ? 0.62 : 0.55));
      splash.addColorStop(0.35, shade(0.22));
      splash.addColorStop(1, shade(0));
      ctx.fillStyle = splash;
      ctx.fillRect(x, y, w, h);
      for (let i = 0; i < 90; i++) {
        const [px, level] = [x + rng() * w, plan.sill + rng() ** 2 * reach];
        const spot = (0.05 + rng() * 0.16) * (size / 8);
        const cloud = ctx.createRadialGradient(px, down(level), 0, px, down(level), spot);
        cloud.addColorStop(0, shade(0.16));
        cloud.addColorStop(1, shade(0));
        ctx.fillStyle = cloud;
        ctx.fillRect(px - spot, down(level) - spot, spot * 2, spot * 2);
      }
      for (let i = 0; i < 46; i++) {
        ctx.fillStyle = shade(0.05 + rng() * 0.08);
        ctx.fillRect(x + rng() * w, y + rng() * h * 0.7, 1 + rng() * 2, h * (0.08 + rng() * 0.2));
      }
    }
    if (face === 'left') {
      for (const { z, y: level, radius } of plan.wheels) {
        const [px] = [x + spread(z, plan.rear, plan.front) * w];
        const across = w / (plan.front - plan.rear);
        ctx.save();
        ctx.translate(px, down(level));
        ctx.scale(1, h / plan.height / across);
        const halo = ctx.createRadialGradient(0, 0, radius * across, 0, 0, (radius + 0.3) * across);
        halo.addColorStop(0, shade(0.75));
        halo.addColorStop(0.16, shade(0.3));
        halo.addColorStop(1, shade(0));
        ctx.fillStyle = halo;
        ctx.fillRect(-w, -w, w * 2, w * 2);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

function strokeSeams(ctx: CanvasRenderingContext2D, plan: PaintPlan, size: number, shift: number) {
  for (const [face, seams] of Object.entries(plan.seams) as [ShellFace, readonly Outline[]][]) {
    const [x, y, w, h] = AREAS[face].map((v) => v * size);
    for (const seam of seams) {
      ctx.beginPath();
      seam.forEach(([a, b], i) => {
        const [u, v] = flat(plan, face, a, b);
        const [px, py] = [x + u * w + shift, y + (1 - v) * h + shift];
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
  }
}

function colourSheet(plan: PaintPlan, size: number) {
  return paintTexture(size, size, (ctx) => {
    ctx.fillStyle = '#f6f6f6';
    ctx.fillRect(0, 0, size, size);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = size / 400;
    ctx.strokeStyle = '#ffffff';
    strokeSeams(ctx, plan, size, size / 480);
    ctx.strokeStyle = 'rgba(12,10,9,0.9)';
    strokeSeams(ctx, plan, size, 0);
    soil(ctx, plan, size, { film: '74,64,52', strength: plan.grime });
  });
}

/** Three takes clearcoat from red and roughness from green. */
function finishSheet(plan: PaintPlan, size: number) {
  const texture = paintTexture(size, size, (ctx) => {
    ctx.fillStyle = 'rgb(255,92,0)';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgb(0,230,0)';
    ctx.lineWidth = size / 320;
    strokeSeams(ctx, plan, size, 0);
    soil(ctx, plan, size, { film: '20,220,0', strength: plan.grime * 1.7 });
  });
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

export function coachPaint(colour: number, metalness: number, plan: PaintPlan, fine: boolean) {
  const paint = paintMat(colour, metalness);
  paint.emissive.setHex(colour);
  nightLit(paint, SELF_LIGHT);
  if (!fine) return paint;
  paint.map = cachedTexture(`paint-${plan.key}`, () => colourSheet(plan, 1024));
  const finish = cachedTexture(`paint-finish-${plan.key}`, () => finishSheet(plan, 512));
  paint.roughness = 1;
  paint.roughnessMap = finish;
  paint.clearcoatMap = finish;
  return paint;
}
