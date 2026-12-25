import * as THREE from 'three';
import { around, type Grain, mix, type Station, smooth, station, type Tone } from './figure-sculpt';
import type { Wearer } from './outfit-kit';

type Rgb = readonly [number, number, number];

export const GREY: Rgb = [138, 134, 132];
export const DARK: Rgb = [74, 70, 74];
export const BLACK: Rgb = [30, 25, 30];
export const CREAM: Rgb = [244, 236, 221];
export const PINK: Rgb = [196, 150, 136];
export const AMBER: Rgb = [226, 142, 28];

export const CLOSE = 0.95;

export const HEAD: readonly Station[] = [
  [-0.142, 0, 0, 0],
  [-0.138, 0.044, 0.044, 0.044],
  [-0.12, 0.094, 0.08, 0.074],
  [-0.085, 0.142, 0.102, 0.1],
  [-0.045, 0.164, 0.113, 0.118],
  [0, 0.155, 0.116, 0.125],
  [0.045, 0.138, 0.108, 0.123],
  [0.085, 0.114, 0.09, 0.108],
  [0.118, 0.08, 0.064, 0.077],
  [0.138, 0.04, 0.034, 0.038],
  [0.144, 0, 0, 0],
];
export const [CHIN, CROWN] = [HEAD[0][0], HEAD[HEAD.length - 1][0]];

const CHARTS: Record<Grain, readonly [width: number, height: number]> = { near: [512, 256], far: [256, 128] };

const blended = (a: Rgb, b: Rgb, k: number): Rgb => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

export const toneOf = ([r, g, b]: Rgb, light = 1): Tone => {
  const color = new THREE.Color(r / 255, g / 255, b / 255).convertSRGBToLinear().multiplyScalar(light);
  return [color.r, color.g, color.b];
};

const oval = (x: number, y: number, wide: number, tall: number) => (x / wide) ** 2 + (y / tall) ** 2;

function furAt(x: number, y: number, front: number, hair: number): Rgb {
  const wide = Math.abs(x);
  const face = smooth(-0.05, 0.3, front);
  const slope = y + 0.34 * Math.max(0, wide - 0.045);
  const rough = 1 + 0.12 * hair;
  const pale = Math.max(
    smooth(1.12, 0.92, oval(wide - 0.074, slope - 0.022, 0.092, 0.056) * rough),
    smooth(-0.022, -0.036, y + 0.01 * hair) * smooth(-0.142, -0.1, y)
  );
  const stripe = smooth(0.021, 0.014, wide * rough) * smooth(-0.05, -0.02, y) * smooth(0.12, 0.08, y);
  const mask = Math.max(
    smooth(1.08, 0.94, oval(wide - 0.069, slope - 0.004, 0.07, 0.036) * rough),
    smooth(0.03, 0.022, wide) * smooth(0.014, 0.004, Math.abs(y + 0.008))
  );
  const coat = blended(GREY, DARK, 0.4 * smooth(0.02, 0.13, y) + 0.22 * hair);
  return blended(blended(blended(coat, CREAM, pale * face), DARK, stripe * face), BLACK, mask * face);
}

const charts = new Map<Grain, Uint8Array>();

function paintChart(grain: Grain) {
  const [width, height] = CHARTS[grain];
  const pixels = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    const y = mix(CHIN, CROWN, row / (height - 1));
    const ring = station(HEAD, y);
    for (let column = 0; column < width; column++) {
      const angle = (column / (width - 1)) * Math.PI * 2 - Math.PI;
      const hair =
        0.5 * Math.sin(column * 1.7 + Math.sin(row * 0.33) * 2.2) + 0.5 * Math.sin(column * 0.61 + row * 0.5);
      pixels.set([...furAt(around(ring, angle, CLOSE)[0], y, Math.cos(angle), hair), 255], (row * width + column) * 4);
    }
  }
  return pixels;
}

function furPicture(grain: Grain) {
  const [width, height] = CHARTS[grain];
  const chart = charts.get(grain) ?? paintChart(grain);
  charts.set(grain, chart);
  const texture = new THREE.DataTexture(chart, width, height);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export interface Fur {
  /** The painted face. */
  face: THREE.MeshStandardMaterial;
  /** Takes its colours from the geometry. */
  coat: THREE.MeshStandardMaterial;
  shine: THREE.MeshStandardMaterial;
  paw: THREE.MeshStandardMaterial;
}

export function furFor({ grain, paint }: Wearer): Fur {
  const coat = paint(0xffffff, { roughness: 0.85, weave: 'hair' });
  const shine = paint(0xffffff, { roughness: 0.18 });
  for (const material of [coat, shine]) material.vertexColors = true;
  return {
    face: paint(0xffffff, { roughness: 0.85, weave: 'hair', picture: furPicture(grain) }),
    coat,
    shine,
    paw: paint(0x2b2529, { roughness: 0.75, weave: 'smooth' }),
  };
}
