import * as THREE from 'three';
import { darker, WHOLE } from './court-kit';
import { limb } from './stagecraft/bank-limb';
import type { Point, Shade, StreetKit } from './street-kit';

interface Petal {
  long: number;
  wide: number;
  cup: number;
  curl: number;
  ruffle?: number;
  belly?: number;
  point?: number;
  rows?: number;
}

const THIN = 0.0025;

export function petal({ long, wide, cup, curl, ruffle = 0, belly = 0.62, point = 0.55, rows = 4 }: Petal) {
  const columns = 2;
  const [spots, tones, faces]: number[][] = [[], [], []];
  for (const side of [1, -1]) {
    const first = spots.length / 3;
    for (let row = 0; row <= rows; row++) {
      const v = row / rows;
      const swell =
        v < belly
          ? Math.sin((v / belly) * (Math.PI / 2))
          : Math.cos(((v - belly) / (1 - belly)) * (Math.PI / 2)) ** point;
      const half = (wide / 2) * (0.14 + 0.86 * Math.max(0.04, swell));
      for (let column = 0; column <= columns; column++) {
        const u = (column / columns) * 2 - 1;
        const wave = ruffle * v * Math.cos(u * Math.PI + v * 3);
        spots.push(
          u * half,
          v * long * (1 - 0.06 * u * u),
          cup * u * u * Math.sin(v * 2.4) + curl * v * v + wave + side * THIN
        );
        const tone = (0.55 + 0.55 * v) * (side > 0 ? 1 : 0.86) * (u ? 1 : 0.92);
        tones.push(tone, tone, tone);
        if (row === rows || column === columns) continue;
        const a = first + row * (columns + 1) + column;
        const [b, c, d] = [a + 1, a + columns + 1, a + columns + 2];
        if (side > 0) faces.push(a, b, c, b, d, c);
        else faces.push(a, c, b, b, c, d);
      }
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(faces);
  made.computeVertexNormals();
  return made;
}

interface Ring {
  shape: THREE.BufferGeometry;
  count: number;
  open: number;
  colour: Shade;
  from?: number;
}

function blossom(kit: StreetKit, at: Point, rings: readonly Ring[], heart: Shade, size: number) {
  kit.within(new THREE.Matrix4().makeTranslation(...at), () => {
    for (const { shape, count, open, colour, from = 0 } of rings) {
      for (let i = 0; i < count; i++) {
        const turn = new THREE.Matrix4()
          .makeRotationZ(from + (i / count) * Math.PI * 2)
          .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2 - open));
        kit.within(turn, () => kit.shape(shape, 'solid', darker(colour, 0.92 + (i % 3) * 0.08), [0, 0, 0], WHOLE));
      }
      shape.dispose();
    }
    kit.ball('solid', heart, [0, 0, size * 0.1], [size * 0.18, size * 0.18, size * 0.13]);
  });
}

export function peony(kit: StreetKit, at: Point, size: number, colours: readonly number[], near = true) {
  const [pale, deep] = colours;
  const leaf = (long: number, wide: number, cup: number, curl: number) =>
    petal({
      long: long * size,
      wide: wide * size,
      cup: cup * size,
      curl: curl * size,
      ruffle: 0.03 * size,
      rows: near ? 4 : 2,
    });
  blossom(
    kit,
    at,
    [
      { shape: leaf(1, 0.95, 0.12, 0.1), count: near ? 7 : 5, open: 1.45, colour: pale },
      { shape: leaf(0.8, 0.8, 0.18, 0.2), count: near ? 6 : 4, open: 1.02, colour: deep, from: 0.4 },
      ...(near ? [{ shape: leaf(0.55, 0.6, 0.18, 0.26), count: 5, open: 0.62, colour: pale, from: 0.9 }] : []),
    ],
    0xf2c23c,
    size
  );
}

export function iris(kit: StreetKit, [x, y, z]: Point, size: number, colours: readonly number[]) {
  const [deep, pale] = colours;
  const standard = petal({ long: size, wide: size * 0.72, cup: size * 0.26, curl: size * 0.3, ruffle: size * 0.03 });
  const fall = petal({
    long: size * 1.05,
    wide: size * 0.62,
    cup: size * -0.1,
    curl: size * -0.62,
    ruffle: size * 0.04,
    belly: 0.72,
  });
  for (let i = 0; i < 3; i++) {
    const turn = (i / 3) * Math.PI * 2;
    kit.at(x, y, z, turn, () => {
      kit.shape(standard, 'solid', pale, [0, 0, -0.1 * size], WHOLE, [-0.34, 0, 0]);
      kit.shape(fall, 'solid', deep, [0, 0, 0.04 * size], WHOLE, [1.12, 0, 0]);
      kit.ball('solid', 0xf0c040, [0, 0.13 * size, 0.24 * size], [0.05 * size, 0.045 * size, 0.17 * size]);
    });
  }
  standard.dispose();
  fall.dispose();
}

export function blade(
  kit: StreetKit,
  at: Point,
  yaw: number,
  [long, wide]: readonly [number, number],
  lean: number,
  colour: Shade
) {
  const shape = petal({ long, wide, cup: wide * 0.18, curl: long * 0.42, belly: 0.42, point: 1 });
  kit.at(...at, yaw, () => kit.shape(shape, 'solid', colour, [0, 0, 0], WHOLE, [lean, 0, 0]));
  shape.dispose();
}

export function stalk(kit: StreetKit, joints: Parameters<typeof limb>[0], colour: Shade, sides = 6) {
  const shape = limb(joints, { sides, steps: joints.length * 2 });
  kit.shape(shape, 'solid', colour, [0, 0, 0], WHOLE);
  shape.dispose();
}
