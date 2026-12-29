import * as THREE from 'three';
import { DRUM, FINE_RING, flatUv, made, type Quad } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { BULB, lit, type Point, type StreetKit, tinted } from '../street-kit';

type Spot = readonly [x: number, y: number];

const STONE = 0xcbb692;
const OAK = 0x4d3322;
const IRON = 0x1b1e22;
const SIDES = [-1, 1] as const;

const FRONT = { z: -39.4, wide: 8, tall: 20 };
const MOUTH = { wide: 3.6, tall: 6.4 };
const DOOR = { wide: 2.7, tall: 4.7 };
const DEEP = 2.45;
const BACK = FRONT.z - DEEP;
const LANDING = 0.6;
const SILL = LANDING + 0.09;
/** The palace loses the treads above its first step, so these lie over the risers it keeps. */
const STEPS = [
  { top: 0.3, wide: 18.32, front: -37.3 },
  { top: 0.45, wide: 17.62, front: -37.71 },
  { top: LANDING, wide: 16.92, front: -38.11 },
];

function pointed({ wide, tall }: { wide: number; tall: number }, parts: number, out = 0): Spot[] {
  const [half, spring] = [wide / 2, tall - wide * 0.75];
  const crown = spring + wide * 0.45;
  const bend = (t: number): Spot => [
    -half * ((1 - t) ** 2 + 2 * t * (1 - t)),
    spring * (1 - t) ** 2 + 2 * t * (1 - t) * crown + tall * t * t,
  ];
  const left: Spot[] = [[-half, 0], ...Array.from({ length: parts + 1 }, (_, i) => bend(i / parts))];
  const grown = left.map(([x, y], i): Spot => {
    const [a, b] = [left[Math.max(0, i - 1)], left[Math.min(left.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (i === left.length - 1) return [0, y + out * 1.25];
    return i === 0 ? [x - out, 0] : [x - ((b[1] - a[1]) / long) * out, y + ((b[0] - a[0]) / long) * out];
  });
  return [
    ...grown,
    ...grown
      .slice(0, -1)
      .map(([x, y]): Spot => [-x, y])
      .reverse(),
  ];
}

const pairs = <T>(list: readonly T[]) => list.slice(1).map((to, i) => [list[i], to] as const);

const vault = (line: readonly Spot[]) =>
  made(
    pairs(line).map(
      ([[x0, y0], [x1, y1]]): Quad => [
        [x0, y0, 0],
        [x0, y0, -1],
        [x1, y1, -1],
        [x1, y1, 0],
      ]
    ),
    flatUv
  );

function rib(inner: readonly Spot[], outer: readonly Spot[]): THREE.BufferGeometry {
  const stones = pairs(inner.map((spot, i) => [spot, outer[i]] as const));
  const geometry = made(
    stones.flatMap(([[a, b], [c, d]]): Quad[] => [
      [
        [a[0], a[1], 1],
        [c[0], c[1], 1],
        [d[0], d[1], 1],
        [b[0], b[1], 1],
      ],
      [
        [b[0], b[1], 1],
        [d[0], d[1], 1],
        [d[0], d[1], 0],
        [b[0], b[1], 0],
      ],
      [
        [a[0], a[1], 0],
        [c[0], c[1], 0],
        [c[0], c[1], 1],
        [a[0], a[1], 1],
      ],
    ]),
    flatUv
  );
  const tones = stones.flatMap((_, i) => Array.from({ length: 36 }, () => 0.84 + ((i * 5) % 4) * 0.07));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  return geometry;
}

function wallRoundTheMouth(kit: StreetKit, porch: UvRect) {
  const { z, wide, tall } = FRONT;
  const wall = new THREE.Shape();
  for (const [x, y] of [
    [-wide / 2, 0],
    [-wide / 2, tall],
    [wide / 2, tall],
    [wide / 2, 0],
  ])
    wall.lineTo(x, y);
  for (const [x, y] of pointed(MOUTH, 8).reverse()) wall.lineTo(x, y);
  const face = new THREE.ShapeGeometry(wall);
  const { position, uv } = face.attributes;
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / wide + 0.5, position.getY(i) / tall);
  kit.shape(face, 'pane', 0xffffff, [0, 0, z], [1, 1, 1], [0, 0, 0], porch);
  face.dispose();
}

function ashlar(kit: StreetKit, long: number, courses: number, lightAt: number) {
  const each = 0.46;
  for (let row = 0; row < courses; row++) {
    const y = row * each;
    const glow = 1.1 - Math.abs(y + 0.23 - lightAt) * 0.11;
    const cuts = row % 2 ? [0, 0.36, 0.7, 1] : [0, 0.22, 0.55, 0.86, 1];
    for (const [i, [from, to]] of pairs(cuts).entries()) {
      const tone = tinted(STONE, glow * (0.9 + ((row * 3 + i * 5) % 4) * 0.055));
      kit.tooth(
        'solid',
        tone,
        [((from + to) / 2 - 0.5) * long, y + 0.008, 0.012],
        [(to - from) * long - 0.018, each - 0.016, 0.024]
      );
    }
  }
}

function leaf(kit: StreetKit, side: 1 | -1) {
  const planks = 5;
  const wide = DOOR.wide / 2 / planks;
  const spring = DOOR.tall - DOOR.wide * 0.75;
  const arch = pointed(DOOR, 24).slice(1, 26);
  const height = (x: number) => {
    const at = arch.findIndex(([px]) => px >= -Math.abs(x));
    const [[x0, y0], [x1, y1]] = [arch[Math.max(0, at - 1)], arch[Math.max(1, at)]];
    return y0 + ((y1 - y0) * (-Math.abs(x) - x0)) / (x1 - x0);
  };
  kit.at(0, 0, 0.06, 0, () => {
    for (let i = 0; i < planks; i++) {
      const [near, far] = [i * wide + 0.007, (i + 1) * wide - 0.007];
      const [left, right] = side > 0 ? [near, far] : [-far, -near];
      kit.outline('solid', tinted(OAK, [1, 0.84, 1.1, 0.9, 1.03][i]), [
        [left, 0.02],
        [right, 0.02],
        [right, height(right)],
        [left, height(left)],
      ]);
    }
  });
  const middle = (side * DOOR.wide) / 4;
  for (const y of [0.42, 1.5, spring + 0.24]) {
    const long = DOOR.wide / 2 - 0.16;
    kit.relief('solid', IRON, [middle + side * 0.05, y, 0.068], [long, 0.085, 0.016]);
    const tip = side * 0.12;
    kit.shape(BULB, 'solid', IRON, [tip, y + 0.043, 0.068], [0.075, 0.075, 0.014]);
    if (!kit.fine) continue;
    for (let i = 0; i < 4; i++)
      kit.shape(BULB, 'solid', 0x3a3f45, [side * (0.24 + i * 0.3), y + 0.043, 0.079], [0.021, 0.021, 0.015]);
    kit.shape(DRUM, 'solid', IRON, [side * (DOOR.wide / 2 - 0.03), y - 0.03, 0.075], [0.034, 0.145, 0.034]);
  }
  kit.shape(BULB, 'solid', IRON, [side * 0.2, 1.24, 0.072], [0.075, 0.1, 0.026]);
  kit.shape(FINE_RING, 'solid', 0x9a7a3c, [side * 0.2, 1.15, 0.1], [0.085, 0.1, 0.12]);
}

function lantern(kit: StreetKit, [x, y, z]: Point, drop: number) {
  kit.at(x, y, z, 0, () => {
    kit.rod('solid', IRON, [0, 0, 0], [0, -drop, 0], 0.014);
    kit.shape(BULB, 'solid', IRON, [0, 0, 0], [0.09, 0.05, 0.09]);
    const foot = -drop - 0.62;
    kit.box('solid', IRON, [0, foot, 0], [0.34, 0.045, 0.34]);
    for (const a of SIDES)
      for (const b of SIDES) {
        kit.box('solid', IRON, [a * 0.145, foot + 0.045, b * 0.145], [0.026, 0.4, 0.026]);
      }
    kit.box('solid', IRON, [0, foot + 0.445, 0], [0.36, 0.035, 0.36]);
    kit.shape(ROOF, 'solid', IRON, [0, foot + 0.48, 0], [0.24, 0.16, 0.24], [0, Math.PI / 4, 0]);
    kit.box('glow', lit(0xffc777, 1.9), [0, foot + 0.05, 0], [0.13, 0.28, 0.13]);
    kit.shape(BULB, 'glow', lit(0xffe9bd, 2.4), [0, foot + 0.37, 0], [0.05, 0.075, 0.05]);
  });
}

const ROOF = new THREE.ConeGeometry(1, 1, 4, 1).translate(0, 0.5, 0);

export function castlePorch(kit: StreetKit, porch: UvRect) {
  const { z } = FRONT;
  const fine = kit.fine ? 8 : 4;
  wallRoundTheMouth(kit, porch);

  const mouth = pointed(MOUTH, fine);
  const spring = MOUTH.tall - MOUTH.wide * 0.75;
  const inside = vault(mouth);
  kit.shape(inside, 'solid', tinted(STONE, 0.74), [0, 0, z], [1, 1, DEEP]);
  inside.dispose();
  const arch = rib(mouth, pointed(MOUTH, fine, 0.4));
  kit.shape(arch, 'solid', tinted(STONE, 1.08), [0, 0, z], [1, 1, 0.17]);
  arch.dispose();
  const [slim, wall] = [
    { wide: MOUTH.wide - 0.3, tall: MOUTH.tall - 0.2 },
    { wide: MOUTH.wide, tall: MOUTH.tall },
  ];
  const across = rib(pointed(slim, fine), pointed(wall, fine));
  for (const at of [-0.72, -1.52]) kit.shape(across, 'solid', tinted(STONE, 0.98), [0, 0, z + at], [1, 1, 0.24]);
  across.dispose();

  for (const [i, { top, wide, front }] of STEPS.entries())
    kit.box('solid', tinted(STONE, 0.94 + i * 0.03), [0, top - 0.15, (front - 42) / 2], [wide, 0.15, front + 42]);
  if (kit.fine) {
    const [tiles, rows] = [6, 4];
    for (let i = 0; i < tiles * rows; i++) {
      const [col, row] = [i % tiles, Math.floor(i / tiles)];
      const [w, d] = [MOUTH.wide / tiles, DEEP / rows];
      const [x, at] = [(col + 0.5) * w - MOUTH.wide / 2, z - (row + 0.5) * d];
      const tone = (col + row) % 2 ? 0x8e3b2d : 0xd8c49c;
      kit.floor(
        'solid',
        tone,
        x - w / 2 + 0.01,
        at - d / 2 + 0.01,
        x + w / 2 - 0.01,
        at + d / 2 - 0.01,
        LANDING + 0.004
      );
    }
    for (const side of SIDES)
      kit.at((side * MOUTH.wide) / 2, LANDING, z - DEEP / 2, (-side * Math.PI) / 2, () => ashlar(kit, DEEP, 6, 2.6));
    kit.box('solid', tinted(STONE, 1.02), [0, LANDING, BACK + 0.17], [DOOR.wide + 0.5, SILL - LANDING, 0.34]);
  }

  const [doorway, field] = [pointed(DOOR, fine), new THREE.Shape()];
  for (const [x, y] of pointed(MOUTH, fine)) field.lineTo(x, y);
  const end = new THREE.ShapeGeometry(field);
  kit.shape(end, 'solid', tinted(STONE, 0.7), [0, 0, BACK], [1, 1, 1]);
  end.dispose();
  const frame = rib(doorway, pointed(DOOR, fine, 0.26));
  kit.shape(frame, 'solid', tinted(STONE, 1.04), [0, SILL, BACK], [1, 1, 0.15]);
  frame.dispose();
  kit.at(0, SILL, BACK + 0.004, 0, () => {
    kit.outline('solid', tinted(OAK, 0.35), pointed(DOOR, fine));
    for (const side of SIDES) leaf(kit, side);
  });
  lantern(kit, [0, spring + 2.36, z - 1.18], 1.55);
}
