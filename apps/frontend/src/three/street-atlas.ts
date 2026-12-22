import * as THREE from 'three';
import type { UvRect } from './mesh-batch';

export type Ctx = CanvasRenderingContext2D;
export type Painter = (ctx: Ctx, glow: Ctx, w: number, h: number) => void;

const WIDTH = 2048;
const HEIGHT = 2048;
const GUTTER = 6;
const GLOW_SCALE = 0.5;

function canvas(width: number, height: number): Ctx {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  const ctx = element.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  return ctx;
}

export class StreetAtlas {
  private readonly ink = canvas(WIDTH, HEIGHT);
  private readonly light = canvas(WIDTH * GLOW_SCALE, HEIGHT * GLOW_SCALE);
  private readonly rects = new Map<string, UvRect>();
  private x = GUTTER;
  private y = GUTTER;
  private row = 0;

  constructor() {
    this.light.fillStyle = '#000';
    this.light.fillRect(0, 0, WIDTH, HEIGHT);
    this.light.scale(GLOW_SCALE, GLOW_SCALE);
  }

  cell(name: string, w: number, h: number, paint: Painter): UvRect {
    const known = this.rects.get(name);
    if (known) return known;
    if (this.x + w + GUTTER > WIDTH) {
      this.x = GUTTER;
      this.y += this.row + GUTTER * 2;
      this.row = 0;
    }
    if (this.y + h > HEIGHT) throw new Error(`No room left on the street atlas for ${name}`);
    for (const ctx of [this.ink, this.light]) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
    }
    paint(this.ink, this.light, w, h);
    for (const ctx of [this.ink, this.light]) ctx.restore();
    const inset = 1.5;
    const rect: UvRect = [
      (this.x + inset) / WIDTH,
      1 - (this.y + h - inset) / HEIGHT,
      (this.x + w - inset) / WIDTH,
      1 - (this.y + inset) / HEIGHT,
    ];
    this.rects.set(name, rect);
    this.x += w + GUTTER * 2;
    this.row = Math.max(this.row, h);
    return rect;
  }

  textures() {
    const [map, glow] = [this.ink, this.light].map((ctx) => {
      const texture = new THREE.CanvasTexture(ctx.canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      return texture;
    });
    return { map, glow };
  }
}

export function wallTexture(size: number, paint: (ctx: Ctx, size: number) => void): THREE.CanvasTexture {
  const ctx = canvas(size, size);
  paint(ctx, size);
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
