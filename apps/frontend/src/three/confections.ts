import * as THREE from 'three';
import { CONE, DISC } from './front-shapes';
import { pickFloat, pickFrom } from './rng';
import { type Layer, type Point, type Shade, type StreetKit, tinted } from './street-kit';

type Rng = () => number;

export const SWEETS = [0xff5fa8, 0xffa9cf, 0xfff1e4, 0xffd36e, 0xa8e6dc, 0xc6b2f2];

function outlined(draw: (shape: THREE.Shape) => void, thick: number) {
  const shape = new THREE.Shape();
  draw(shape);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    curveSegments: 7,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.05,
    bevelThickness: 0.05,
  });
  return geometry.translate(0, 0, -thick / 2);
}

/** One unit across, standing on its point at y = 0 and facing z. */
export const HEART = outlined((shape) => {
  shape.moveTo(0, 0.05);
  shape.bezierCurveTo(-0.18, 0.24, -0.46, 0.38, -0.46, 0.64);
  shape.bezierCurveTo(-0.46, 0.94, -0.1, 0.98, 0, 0.74);
  shape.bezierCurveTo(0.1, 0.98, 0.46, 0.94, 0.46, 0.64);
  shape.bezierCurveTo(0.46, 0.38, 0.18, 0.24, 0, 0.05);
}, 0.16);

/** One unit across, centred, facing z. */
export const STAR = outlined((shape) => {
  for (let i = 0; i < 10; i++) {
    const [r, a] = [i % 2 ? 0.22 : 0.5, (i * Math.PI) / 5 + Math.PI / 2];
    shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
}, 0.12);

export function heart(kit: StreetKit, [x, y, z]: Point, size: number, colour: Shade, layer: Layer = 'trim', turn = 0) {
  kit.shape(HEART, layer, colour, [x, y, z], [size, size, size], [0, turn, 0]);
}

/** A bow that faces z, with its knot at the point given. */
export function bow(kit: StreetKit, [x, y, z]: Point, size: number, colour: number) {
  const under = tinted(colour, 0.78);
  for (const side of [-1, 1]) {
    kit.shape(
      CONE,
      'trim',
      colour,
      [x + side * size * 0.52, y + size * 0.06, z],
      [size * 0.3, size * 0.54, size * 0.13],
      [0, 0, (side * Math.PI) / 2]
    );
    kit.shape(
      DISC,
      'trim',
      under,
      [x + side * size * 0.52, y + size * 0.06, z],
      [size * 0.13, size * 0.3, 1],
      [0, (side * Math.PI) / 2, 0]
    );
    kit.slab(
      'trim',
      colour,
      [x + side * size * 0.17, y - size * 0.36, z - size * 0.03],
      [size * 0.17, size * 0.68, size * 0.05],
      [0, 0, side * 0.34]
    );
  }
  kit.ball('trim', under, [x, y + size * 0.03, z + size * 0.03], [size * 0.12, size * 0.14, size * 0.12]);
}

/** Balloons along an arch that stands on y = 0 and spans `half` either way. */
export function balloonArch(
  kit: StreetKit,
  rng: Rng,
  [x, y, z]: Point,
  [half, height]: readonly [number, number],
  colours: readonly number[] = SWEETS
) {
  const count = Math.round((half + height) * 4.2);
  for (let i = 0; i <= count; i++) {
    const angle = Math.PI * (i / count);
    const at = [x - Math.cos(angle) * half, y + Math.sin(angle) * height, z] as const;
    for (let k = 0; k < 3; k++) {
      const [colour, size] = [pickFrom(rng, colours), pickFloat(rng, 0.2, 0.36)];
      const [dx, dy, dz] = [0, 1, 2].map(() => pickFloat(rng, -0.24, 0.24));
      if (k === 2 && !kit.fine) continue;
      kit.ball('trim', colour, [at[0] + dx, Math.max(y + size, at[1] + dy), at[2] + dz], [size, size * 1.12, size]);
    }
  }
}

export function lollipop(kit: StreetKit, [x, y, z]: Point, size: number, colours: readonly [number, number]) {
  kit.rod('trim', 0xfffaf2, [x, y, z], [x, y + size * 1.9, z], size * 0.045);
  const middle = y + size * 2.35;
  for (const face of [0, Math.PI]) {
    for (let i = 0; i < 5; i++) {
      const r = size * 0.5 * (1 - i * 0.19);
      const out = (0.07 + i * 0.004) * size * (face ? -1 : 1);
      kit.shape(DISC, 'trim', colours[i % 2], [x, middle, z + out], [r, r, 1], [0, face, 0]);
    }
  }
}
