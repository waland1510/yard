import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { Growth, taper, v3 } from '../growth';
import { modelled } from '../modelled';
import { lit, type Point, type StreetKit } from '../street-kit';

export const RED = lit(0xd9281a, 0.95);
export const CRIMSON = lit(0x8f0f1c, 0.85);
export const GOLD = lit(0xf6a01e, 1.05);
export const PALE = lit(0xffc766, 0.92);
export const JADE = lit(0x1fa384, 0.85);
const PLAIN = new THREE.Color(1, 1, 1);

const EGG = new THREE.SphereGeometry(1, 16, 10);

/** Paper lit from within has no light side, so the folds are laid into its colours. */
export function folded(shape: THREE.BufferGeometry) {
  const { normal, color } = shape.attributes;
  for (let i = 0; i < color.count; i++) {
    const tone = 0.74 + 0.2 * normal.getY(i) + 0.14 * normal.getZ(i) + 0.12 * Math.abs(normal.getX(i));
    color.setXYZ(i, color.getX(i) * tone, color.getY(i) * tone, color.getZ(i) * tone);
  }
  return shape;
}

function whip(kit: StreetKit, colour: THREE.Color, points: readonly Point[], from: number, to: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => v3(x, y, z)));
  const grown = new Growth();
  grown.limb(curve.getSpacedPoints(12), taper(from, to, 12), { sides: 5, tone: PLAIN });
  kit.shape(grown.geometry(), 'solid', colour, [0, 0, 0], [1, 1, 1]);
}

export const head = () =>
  modelled((kit) => {
    const egg = (colour: THREE.Color, at: Point, size: Point, tilt: Point = [0, 0, 0]) =>
      kit.shape(EGG, 'solid', colour, at, size, tilt);
    const spike = (colour: THREE.Color, at: Point, size: Point, tilt: Point) =>
      kit.shape(CONE, 'solid', colour, at, size, tilt);
    for (const [ring, colour] of [CRIMSON, GOLD, JADE].entries()) {
      const count = 15;
      for (let i = 0; i < count; i++) {
        const angle = ((i + ring / 3) / count) * Math.PI * 2;
        const long = 1.05 - ring * 0.2;
        const out = 0.34 - ring * 0.03;
        const sweep = new THREE.Vector3(Math.sin(angle) * 0.62, Math.cos(angle) * 0.62, -1).normalize();
        const root = v3(Math.sin(angle) * out, Math.cos(angle) * out, 0.02 - ring * 0.12);
        const turn = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), sweep);
        kit.within(new THREE.Matrix4().compose(root, turn, v3(0.085, long, 0.085)), () =>
          spike(colour, [0, 0, 0], [1, 1, 1], [0, 0, 0])
        );
      }
    }
    egg(RED, [0, 0.08, 0.1], [0.5, 0.42, 0.62]);
    egg(GOLD, [0, 0.36, 0.2], [0.24, 0.16, 0.42]);
    egg(RED, [0, -0.02, 0.78], [0.38, 0.22, 0.5]);
    egg(GOLD, [0, 0.12, 1.1], [0.27, 0.16, 0.2]);
    egg(PALE, [0, -0.13, 0.8], [0.4, 0.07, 0.5]);
    egg(CRIMSON, [0, -0.32, 0.52], [0.31, 0.1, 0.52], [0.24, 0, 0]);
    egg(lit(0xff6a5a, 1.2), [0, -0.27, 0.72], [0.16, 0.05, 0.42], [0.14, 0, 0]);
    egg(GOLD, [0, -0.44, 0.94], [0.16, 0.12, 0.14]);
    for (const side of [-1, 1]) {
      egg(lit(0xfff3d8, 1.25), [side * 0.36, 0.2, 0.46], [0.19, 0.2, 0.19]);
      egg(JADE, [side * 0.47, 0.19, 0.53], [0.105, 0.125, 0.12]);
      egg(lit(0x140a10, 1), [side * 0.53, 0.18, 0.57], [0.055, 0.08, 0.07]);
      egg(GOLD, [side * 0.38, 0.4, 0.44], [0.2, 0.07, 0.24], [0.15, 0, side * -0.3]);
      egg(CRIMSON, [side * 0.13, 0.19, 1.26], [0.06, 0.05, 0.05]);
      egg(GOLD, [side * 0.42, -0.1, 0.4], [0.1, 0.12, 0.2]);
      spike(RED, [side * 0.42, 0.24, 0.02], [0.12, 0.42, 0.07], [-0.5, 0, side * -1.15]);
      for (const z of [0.62, 0.8, 0.98, 1.14])
        spike(lit(0xfff6e0, 1.2), [side * (0.33 - (z - 0.6) * 0.22), -0.1, z], [0.035, 0.12, 0.035], [Math.PI, 0, 0]);
      whip(
        kit,
        GOLD,
        [
          [side * 0.2, 0.42, 0.05],
          [side * 0.34, 0.86, -0.18],
          [side * 0.5, 1.12, -0.6],
          [side * 0.46, 1.5, -0.86],
        ],
        0.075,
        0.03
      );
      whip(
        kit,
        GOLD,
        [
          [side * 0.4, 1, -0.38],
          [side * 0.66, 1.2, -0.3],
          [side * 0.72, 1.46, -0.42],
        ],
        0.045,
        0.02
      );
      whip(
        kit,
        PALE,
        [
          [side * 0.26, 0.06, 1.14],
          [side * 0.74, 0.12, 1.3],
          [side * 1.12, 0.3, 0.8],
          [side * 1.3, 0.02, 0.1],
          [side * 1.62, 0.24, -0.6],
        ],
        0.045,
        0.012
      );
      spike(JADE, [side * 0.12, -0.42, 0.72], [0.07, 0.5, 0.06], [2.6, 0, side * 0.2]);
    }
    spike(JADE, [0, -0.46, 0.86], [0.09, 0.62, 0.07], [2.75, 0, 0]);
  });

export const leg = () =>
  modelled((kit) => {
    kit.rod('solid', RED, [0, 0, 0], [0.42, -0.3, 0.12], 0.13);
    kit.rod('solid', RED, [0.42, -0.3, 0.12], [0.5, -0.74, -0.2], 0.09);
    kit.ball('solid', GOLD, [0.42, -0.3, 0.12], [0.14, 0.14, 0.14]);
    kit.shape(CONE, 'solid', JADE, [0.36, -0.2, 0], [0.1, 0.5, 0.05], [-1.9, 0, 0]);
    for (const turn of [-0.6, -0.2, 0.2, 0.6])
      kit.shape(CONE, 'solid', GOLD, [0.5, -0.74, -0.18], [0.045, 0.34, 0.045], [1.9, turn, 0]);
  });

export const tail = () =>
  modelled((kit) => {
    for (let i = -3; i <= 3; i++) {
      const colour = i % 2 ? GOLD : JADE;
      kit.shape(
        CONE,
        'solid',
        colour,
        [0, 0, 0.1],
        [0.07, 1.25 - Math.abs(i) * 0.17, 0.12],
        [-Math.PI / 2 + i * 0.24, 0, 0]
      );
    }
  });

export const pearl = () =>
  modelled((kit) => {
    kit.shape(EGG, 'solid', lit(0xffe9b0, 1.5), [0, 0, 0], [0.34, 0.34, 0.34]);
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      kit.shape(
        CONE,
        'solid',
        i % 2 ? GOLD : RED,
        [Math.sin(angle) * 0.26, Math.cos(angle) * 0.26, -0.1],
        [0.13, 0.55, 0.06],
        [-0.55, 0, -angle]
      );
    }
  });
