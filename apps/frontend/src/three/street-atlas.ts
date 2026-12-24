import * as THREE from 'three';
import type { UvRect } from './mesh-batch';
import { setDress } from './set-dress';

export type Ctx = CanvasRenderingContext2D;
export type Painter = (ctx: Ctx, glow: Ctx, w: number, h: number) => void;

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
  private readonly ink: Ctx;
  private readonly light: Ctx;
  private readonly rects = new Map<string, UvRect>();
  private x = GUTTER;
  private y = GUTTER;
  private row = 0;

  /** Cell sizes are always in full-size texels, whatever `scale` is. */
  constructor(
    private readonly width = 2048,
    private readonly height = 2048,
    scale = 1
  ) {
    const faint = scale * GLOW_SCALE;
    this.ink = canvas(width * scale, height * scale);
    this.light = canvas(width * faint, height * faint);
    this.light.fillStyle = '#000';
    this.light.fillRect(0, 0, width, height);
    if (scale !== 1) this.ink.scale(scale, scale);
    this.light.scale(faint, faint);
  }

  cell(name: string, w: number, h: number, paint: Painter): UvRect {
    const known = this.rects.get(name);
    if (known) return known;
    if (this.x + w + GUTTER > this.width) {
      this.x = GUTTER;
      this.y += this.row + GUTTER * 2;
      this.row = 0;
    }
    if (this.y + h > this.height) throw new Error(`No room left on the street atlas for ${name}`);
    for (const ctx of [this.ink, this.light]) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
    }
    const { signs = {} } = setDress();
    (signs[name] ?? paint)(this.ink, this.light, w, h);
    for (const ctx of [this.ink, this.light]) ctx.restore();
    const inset = 1.5;
    const rect: UvRect = [
      (this.x + inset) / this.width,
      1 - (this.y + h - inset) / this.height,
      (this.x + w - inset) / this.width,
      1 - (this.y + inset) / this.height,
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

export function wallTexture(paint: (ctx: Ctx, size: number) => void): THREE.CanvasTexture {
  const size = 512;
  const ctx = canvas(size, size);
  paint(ctx, size);
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
