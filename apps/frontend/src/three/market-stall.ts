import * as THREE from 'three';
import { DISC, FINE_RING, RING } from './front-shapes';
import { KNOB } from './goods-shapes';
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

export interface Canvas {
  sheet: typeof drape;
  scallop: (kit: StreetKit, colour: Shade, at: Point, width: number) => void;
}

const SAILCLOTH: Canvas = {
  sheet: drape,
  scallop: (kit, colour, at, width) => kit.shape(SCALLOP, 'cloth', colour, at, [width, 0.2, 1]),
};

export function canopy(
  kit: StreetKit,
  colours: readonly [Shade, Shade],
  width: number,
  [frontY, frontZ]: readonly [number, number],
  [backY, backZ]: readonly [number, number],
  { sheet, scallop }: Canvas = SAILCLOTH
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
      sheet(kit, colour, [x, y0, z0], [each, 0, 0], [0, y1 - y0, z1 - z0]);
    }
    sheet(kit, colour, [x, frontY - 0.15, frontZ + 0.012], [each, 0, 0], [0, 0.155, -0.012], 0.25);
    scallop(kit, colour, [x + each / 2, frontY - 0.148, frontZ + 0.012], each);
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
  cloth?: Canvas;
  goods: (kit: StreetKit, width: number) => void;
}

export const COUNTER = 0.84;

export function marketStall(kit: StreetKit, { width, canvas, barrow, skirt, cloth = SAILCLOTH, goods }: Stall) {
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
  canopy(kit, canvas, width + 0.36, [2.3, front + 0.42], [2.92, back - 0.12], cloth);
  cloth.sheet(kit, canvas[0], [-half, 2.5, back - 0.06], [half * 2, 0, 0], [0, 0.34, 0], 0.2);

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
      const tone = tinted(0xffffff, i % 2 ? 0.8 : 1).multiply(shade(skirt));
      cloth.sheet(
        kit,
        tone.clone().multiplyScalar(0.7),
        [a, 0.1, za],
        [b - a, 0, zb - za],
        [0, COUNTER - 0.1, 0],
        0,
        tone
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
      for (const end of kit.fine ? [-1, 1] : [1])
        kit.box('solid', wood, [0, y - 0.027, (end * d) / 2], [w, 0.055, 0.012]);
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

const FIGURES = [
  '22 48 45 15 02 20 42 48',
  '07 29 20',
  '07 29 48 46 00 40',
  '08 39 47 25 43 41 20 01',
  '39 03 43 30 39',
  '49 09 06 36 43 41 20 01',
  '39 05 02 20 41 43 25 04',
  '09 49 20',
  '25 07 29 47 25 03 20 43 25',
  '45 25 07 29 47 44 20',
].map((strokes) => strokes.split(' ').map((spot) => [Number(spot[0]) / 8, Number(spot[1]) / 9] as const));

function painted(kit: StreetKit, digit: number, [x, y, z]: Point, tall: number) {
  const line = FIGURES[digit];
  const thick = tall * 0.13;
  for (const [i, to] of line.slice(1).entries()) {
    const [from, end] = [line[i], to].map(([a, b]) => [x + a * tall, y + b * tall] as const);
    const [dx, dy] = [end[0] - from[0], end[1] - from[1]];
    const long = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / long, dy / long];
    const half = thick / 2;
    kit.sheet(
      'solid',
      0x2a2a2e,
      [from[0] - ux * half + uy * half, from[1] - uy * half - ux * half, z],
      [dx + ux * thick, dy + uy * thick, 0],
      [-uy * thick, ux * thick, 0]
    );
  }
}

export function price(kit: StreetKit, [x, y, z]: Point) {
  const [dice, card] = [kit.extra, 0xf2ecd8];
  const yaw = (dice() - 0.5) * 0.5;
  const isClose = kit.fine && kit.seenFrom(x, y, z) === 0;
  kit.rod('solid', 0x9c8258, [x, y - 0.1, z], [x, y + 0.05, z], 0.005);
  kit.within(
    new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.12, yaw, 0)).setPosition(x, y + 0.09, z),
    () => {
      if (isClose) kit.shape(bevelled(0.16, 0.105, 0.007, 0.002), 'solid', card, [0, 0, 0], WHOLE);
      else kit.slab('solid', card, [0, 0, 0], [0.16, 0.105, 0.007]);
      painted(kit, 1 + Math.floor(dice() * 9), [-0.055, -0.034, 0.0045], 0.068);
      for (const [i, digit] of [Math.floor(dice() * 10), dice() < 0.5 ? 0 : 5].entries())
        painted(kit, digit, [0.004 + i * 0.03, -0.006, 0.0045], 0.04);
      kit.sheet('solid', 0x2a2a2e, [0.004, -0.02, 0.0045], [0.052, 0, 0], [0, 0.004, 0]);
    }
  );
}
