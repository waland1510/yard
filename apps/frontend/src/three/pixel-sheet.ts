import * as THREE from 'three';
import type { UvRect } from './mesh-batch';
import { later, paintedInTurns } from './paint-later';

export type Ink = readonly [number, number, number];

export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Coordinates are pixels with y upwards, as in texture space. */
export class PixelSheet {
  readonly data: Uint8ClampedArray;

  constructor(
    readonly width: number,
    readonly height: number,
    ground: Ink
  ) {
    this.data = new Uint8ClampedArray(width * height * 4);
    this.data.set(ground);
    for (let filled = 4; filled < this.data.length; filled *= 2) this.data.copyWithin(filled, 0, filled);
  }

  rect({ x, y, w, h }: Region, inset = 1): UvRect {
    return [
      (x + inset) / this.width,
      (y + inset) / this.height,
      (x + w - inset) / this.width,
      (y + h - inset) / this.height,
    ];
  }

  blend(x: number, y: number, r: number, g: number, b: number, cover: number) {
    if (cover <= 0) return;
    const at = (y * this.width + x) * 4;
    const { data } = this;
    const under = data[at + 3] / 255;
    const over = Math.min(1, cover);
    const alpha = over + under * (1 - over);
    const share = over / alpha;
    data[at] += (r - data[at]) * share;
    data[at + 1] += (g - data[at + 1]) * share;
    data[at + 2] += (b - data[at + 2]) * share;
    data[at + 3] = Math.round(alpha * 255);
  }

  around(
    region: Region,
    cx: number,
    cy: number,
    reach: number,
    paint: (dx: number, dy: number, x: number, y: number) => void
  ) {
    const [x0, x1] = [Math.max(region.x, Math.floor(cx - reach)), Math.min(region.x + region.w - 1, cx + reach)];
    const [y0, y1] = [Math.max(region.y, Math.floor(cy - reach)), Math.min(region.y + region.h - 1, cy + reach)];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) paint(x + 0.5 - cx, y + 0.5 - cy, x, y);
  }

  stroke(
    region: Region,
    [ax, ay]: readonly [number, number],
    [bx, by]: readonly [number, number],
    half: number,
    ink: Ink,
    cover = 1
  ) {
    const [r, g, b] = ink;
    const [dx, dy] = [bx - ax, by - ay];
    const span = dx * dx + dy * dy || 1;
    const reach = Math.sqrt(span) / 2 + half + 1;
    this.around(region, (ax + bx) / 2, (ay + by) / 2, reach, (px, py, x, y) => {
      const qx = px + dx / 2;
      const qy = py + dy / 2;
      const t = Math.min(1, Math.max(0, (qx * dx + qy * dy) / span));
      const away = Math.hypot(qx - dx * t, qy - dy * t);
      this.blend(x, y, r, g, b, Math.min(1, half - away + 0.5) * cover);
    });
  }

  /** `solidAt` must be the material's alphaTest, or distant crowns thin out to nothing. */
  texture(
    pieces: readonly (() => void)[],
    { solidAt, cell = this.width }: { solidAt?: number; cell?: number } = {}
  ): THREE.DataTexture {
    const parts = pieces.map(later);
    const levels = [{ data: this.data, width: this.width, height: this.height }];
    const texture = paintedInTurns(new THREE.DataTexture(), function* () {
      for (const part of parts) part();
      levels.length = 1;
      for (let level = levels[0]; level.width > 1 || level.height > 1; level = levels[levels.length - 1]) {
        levels.push(halved(level));
        yield;
      }
      if (solidAt !== undefined) keepCoverage(levels, solidAt * 255, cell);
      texture.mipmaps = levels;
      return levels[0];
    });
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
  }
}

interface Level {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

function halved({ data, width, height }: Level): Level {
  const [w, h] = [Math.max(1, width >> 1), Math.max(1, height >> 1)];
  const [sx, sy] = [width / w, height / h];
  const made = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let [r, g, b, a, weight] = [0, 0, 0, 0, 0];
      for (let j = 0; j < sy; j++) {
        for (let i = 0; i < sx; i++) {
          const at = ((y * sy + j) * width + x * sx + i) * 4;
          const share = data[at + 3] + 1;
          r += data[at] * share;
          g += data[at + 1] * share;
          b += data[at + 2] * share;
          a += data[at + 3];
          weight += share;
        }
      }
      const at = (y * w + x) * 4;
      made[at] = r / weight;
      made[at + 1] = g / weight;
      made[at + 2] = b / weight;
      made[at + 3] = a / (sx * sy);
    }
  }
  return { data: made, width: w, height: h };
}

function keepCoverage(levels: readonly Level[], cutoff: number, cell: number) {
  const across = levels[0].width / cell;
  const cells = across * (levels[0].height / cell);
  const count = new Uint32Array(256);
  for (let i = 0; i < cells; i++) {
    let wanted = 0;
    for (let depth = 0; cell >> depth >= 4; depth++) {
      const { data, width } = levels[depth];
      const size = cell >> depth;
      const corner = (Math.floor(i / across) * size * width + (i % across) * size) * 4 + 3;
      count.fill(0);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) count[data[corner + (y * width + x) * 4]]++;
      if (depth === 0) {
        for (let alpha = Math.ceil(cutoff); alpha < 256; alpha++) wanted += count[alpha] / (size * size);
        continue;
      }
      let last = 255;
      for (let seen = count[255]; last > 1 && seen < wanted * size * size; seen += count[last]) last--;
      const lift = Math.min(6, cutoff / last);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) data[corner + (y * width + x) * 4] *= lift;
    }
  }
}
