import * as THREE from 'three';
import { KNOB } from './counter-goods';
import { DISC, FINE_RING, RING } from './front-shapes';
import { drape } from './raise-set';
import { bevelled } from './street-furniture';
import { type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';

const WHOLE: Point = [1, 1, 1];
const TIMBER = 0x8a6a48;
const FOLDS = 4;

const SCALLOP = new THREE.CircleGeometry(0.5, 8, Math.PI, Math.PI);
{
  const { position, uv } = SCALLOP.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, 0.55, 0.5 + position.getY(i));
}

export function canopy(
  kit: StreetKit,
  colours: readonly [Shade, Shade],
  width: number,
  [frontY, frontZ]: readonly [number, number],
  [backY, backZ]: readonly [number, number]
) {
  const stripes = Math.max(5, Math.round(width / 0.31));
  const each = width / stripes;
  const at = (t: number) => {
    const sag = 0.11 * 4 * t * (1 - t);
    return [frontY + (backY - frontY) * t - sag, frontZ + (backZ - frontZ) * t] as const;
  };
  for (let i = 0; i < stripes; i++) {
    const x = i * each - width / 2;
    const colour = shade(colours[i % 2]);
    for (let fold = 0; fold < FOLDS; fold++) {
      const [[y0, z0], [y1, z1]] = [at(fold / FOLDS), at((fold + 1) / FOLDS)];
      drape(kit, colour, [x, y0, z0], [each, 0, 0], [0, y1 - y0, z1 - z0]);
    }
    drape(kit, colour, [x, frontY - 0.15, frontZ + 0.012], [each, 0, 0], [0, 0.155, -0.012], 0.25);
    kit.shape(SCALLOP, 'cloth', colour, [x + each / 2, frontY - 0.148, frontZ + 0.012], [each, 0.2, 1]);
  }
}

function wheel(kit: StreetKit, [x, y, z]: Point, radius: number, paint: Shade) {
  const ring = kit.fine ? FINE_RING : RING;
  kit.shape(ring, 'solid', paint, [x, y, z], [radius, radius, radius * 0.9]);
  kit.shape(ring, 'iron', 0x2a2826, [x, y, z], [radius * 1.05, radius * 1.05, radius * 0.6]);
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    kit.rod('solid', paint, [x, y, z], [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z], 0.014);
  }
  kit.shape(DISC, 'iron', 0x3a3632, [x, y, z + 0.06], [0.055, 0.055, 1]);
  kit.ball('solid', paint, [x, y, z], [0.075, 0.075, 0.07]);
}

interface Stall {
  width: number;
  canvas: readonly [Shade, Shade];
  barrow?: Shade;
  skirt?: Shade;
  goods: (kit: StreetKit, width: number) => void;
}

export const COUNTER = 0.84;

export function marketStall(kit: StreetKit, { width, canvas, barrow, skirt, goods }: Stall) {
  const half = width / 2 - 0.12;
  const [front, back] = [0.82, -0.78];
  for (const side of [-1, 1]) {
    const x = side * half;
    kit.shape(bevelled(0.07, 2.3, 0.07, 0.008), 'solid', TIMBER, [x, 1.15, front], WHOLE);
    kit.shape(bevelled(0.07, 2.86, 0.07, 0.008), 'solid', TIMBER, [x, 1.43, back], WHOLE);
    kit.rod('solid', TIMBER, [x, 2.14, front + 0.3], [x, 2.74, back - 0.1], 0.026);
    kit.rod('solid', TIMBER, [x, 0.6, front], [x, 0.6, back], 0.03);
    kit.rod('solid', TIMBER, [x, 1.75, front], [x - side * 0.5, 2.3, front], 0.02);
  }
  kit.shape(bevelled(1, 0.07, 0.05, 0.008), 'solid', TIMBER, [0, 2.27, front], [width + 0.1, 1, 1]);
  kit.shape(bevelled(1, 0.07, 0.05, 0.008), 'solid', TIMBER, [0, 2.82, back], [width + 0.1, 1, 1]);
  canopy(kit, canvas, width + 0.36, [2.3, front + 0.42], [2.92, back - 0.12]);
  drape(kit, canvas[0], [-half, 2.5, back - 0.06], [half * 2, 0, 0], [0, 0.34, 0], 0.2);

  const boards = 5;
  for (let i = 0; i < boards; i++) {
    const tone = tinted(0xa98259, 0.82 + kit.extra() * 0.3);
    kit.shape(
      bevelled(1, 0.035, 0.25, 0.006),
      'solid',
      tone,
      [0, COUNTER - 0.018, -0.56 + i * 0.258],
      [width - 0.1, 1, 1]
    );
  }
  if (barrow !== undefined) {
    kit.box('solid', barrow, [0, COUNTER - 0.24, 0.02], [width - 0.36, 0.2, 1.06]);
    kit.box(
      'solid',
      tinted(0xffffff, 0.7).multiply(shade(barrow)),
      [0, COUNTER - 0.29, 0.02],
      [width - 0.24, 0.055, 1.12]
    );
    for (const side of [-1, 1]) {
      wheel(kit, [side * (half - 0.62), 0.45, 0.68], 0.43, 0xb98a4c);
      kit.shape(bevelled(0.06, 0.62, 0.06, 0.008), 'solid', TIMBER, [side * (half - 0.12), 0.3, -0.42], WHOLE);
    }
  }
  if (skirt !== undefined) {
    const folds = Math.round(width / 0.2);
    for (let i = 0; i < folds; i++) {
      const [a, b] = [i, i + 1].map((k) => (k / folds - 0.5) * (width - 0.06));
      const [za, zb] = i % 2 ? [0.63, 0.67] : [0.67, 0.63];
      const cloth = tinted(0xffffff, i % 2 ? 0.8 : 1).multiply(shade(skirt));
      drape(
        kit,
        cloth.clone().multiplyScalar(0.7),
        [a, 0.1, za],
        [b - a, 0, zb - za],
        [0, COUNTER - 0.1, 0],
        0.12,
        cloth
      );
    }
  }
  goods(kit, width - 0.3);
}

interface Crate {
  at: Point;
  tilt?: number;
  fill: readonly number[];
  radius: number;
  stretch?: Point;
}

export function crate(kit: StreetKit, { at, tilt = 0.32, fill, radius, stretch = WHOLE }: Crate) {
  const rng = kit.extra;
  const [w, d] = [0.54, 0.38];
  const frame = new THREE.Matrix4().makeRotationX(tilt).setPosition(...at);
  kit.within(frame, () => {
    const wood = tinted(0xc09a68, 0.75 + rng() * 0.35);
    for (const y of [0.035, 0.105]) {
      kit.box('solid', wood, [0, y - 0.027, d / 2], [w, 0.055, 0.012]);
      for (const side of [-1, 1]) kit.box('solid', wood, [side * (w / 2), y - 0.027, 0], [0.012, 0.055, d]);
    }
    kit.sheet('solid', 0x4a3a28, [-w / 2, 0.06, d / 2], [w, 0, 0], [0, 0, -d]);
    const [across, deep] = [
      Math.floor((w - 0.02) / (radius * 1.95 * stretch[0])),
      Math.floor(d / (radius * 1.85 * stretch[2])),
    ];
    for (let i = 0; i < across; i++) {
      for (let k = 0; k < deep; k++) {
        const [u, v] = [(i + 0.5) / across - 0.5, (k + 0.5) / deep - 0.5];
        const heap = 0.07 * (1 - 2.6 * (u * u + v * v));
        const tone = tinted(fill[Math.floor(rng() * fill.length)], 0.8 + rng() * 0.38);
        kit.shape(
          KNOB,
          'solid',
          tone,
          [
            u * w + (rng() - 0.5) * radius * 0.5,
            0.06 + heap + rng() * radius * 0.4,
            v * d + (rng() - 0.5) * radius * 0.5,
          ],
          [radius * stretch[0], radius * stretch[1], radius * stretch[2]],
          [0, rng() * 3, 0]
        );
      }
    }
  });
}

export function price(kit: StreetKit, [x, y, z]: Point) {
  kit.rod('solid', 0x9c8258, [x, y - 0.1, z], [x, y + 0.05, z], 0.005);
  kit.slab('solid', 0xf2ecd8, [x, y + 0.09, z], [0.15, 0.1, 0.006], [-0.12, (kit.extra() - 0.5) * 0.5, 0]);
  kit.slab('solid', 0x2a2a2e, [x - 0.012, y + 0.095, z + 0.006], [0.07, 0.034, 0.003], [-0.12, 0, 0]);
}
