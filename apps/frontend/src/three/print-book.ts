import * as THREE from 'three';
import { underRoof } from './ground-cover';
import { paintedLater } from './paint-later';
import type { Picture } from './room-picture';
import { packed } from './sheet-packing';
import { cachedTexture, type Mat, nightLit, reflective } from './vehicle-kit';

export type { Picture } from './room-picture';

const [WIDTH, GUTTER] = [2048, 6];

type Part = readonly [x0: number, y0: number, x1: number, y1: number];

export function printBook<Name extends string>(key: string, pictures: Readonly<Record<Name, Picture>>) {
  const names = Object.keys(pictures) as Name[];
  const { places, height } = packed(
    names.map((name) => {
      const { wide, tall, scale } = pictures[name];
      return [Math.round(wide * scale), Math.round(tall * scale)];
    }),
    WIDTH,
    GUTTER
  );
  const HEIGHT = Math.ceil(height / 64) * 64;

  /** The uv of `geometry` must run from 0 to 1, or the prints beside it show too. */
  function printed(geometry: THREE.BufferGeometry, name: Name, [x0, y0, x1, y1]: Part = [0, 0, 1, 1]) {
    const { x, y, w, h } = places[names.indexOf(name)];
    const { uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      const [u, v] = [x0 + (x1 - x0) * uv.getX(i), y0 + (y1 - y0) * uv.getY(i)];
      uv.setXY(i, (x + 0.5 + u * (w - 1)) / WIDTH, 1 - (y + h - 0.5 - v * (h - 1)) / HEIGHT);
    }
    return geometry;
  }

  function printSheet(name: Name): THREE.BufferGeometry {
    const { wide, tall } = pictures[name];
    return printed(new THREE.PlaneGeometry(wide, tall), name);
  }

  function paint(canvas: HTMLCanvasElement) {
    [canvas.width, canvas.height] = [WIDTH, HEIGHT];
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    for (const [i, name] of names.entries()) {
      const { x, y, w, h } = places[i];
      const { wide, draw } = pictures[name];
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.translate(x + w / 2, y + h);
      ctx.scale(w / wide, -w / wide);
      draw(ctx);
      ctx.restore();
    }
    return canvas;
  }

  const picture = () =>
    cachedTexture(key, () => {
      const canvas = document.createElement('canvas');
      const made = paintedLater(new THREE.CanvasTexture(canvas), () => paint(canvas));
      made.colorSpace = THREE.SRGBColorSpace;
      made.anisotropy = 8;
      return made;
    });

  return { printed, printSheet, picture };
}

export function litPrints(picture: THREE.Texture, glow: { night: number; day: number }): Mat {
  const prints = new THREE.MeshStandardMaterial({
    map: picture,
    emissiveMap: picture,
    emissive: 0xffd0a0,
    roughness: 0.55,
  });
  return nightLit(underRoof(reflective(prints, 0.6)), glow);
}
