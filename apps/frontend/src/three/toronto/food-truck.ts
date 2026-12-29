import * as THREE from 'three';
import type { ShowKit } from '../panem-vehicles';
import type { Point } from '../street-kit';

const WHITE = 0xf2f0e8;
const RED = 0xa5222b;
const CREAM = 0xf3e6c6;
const DARK = 0x191c20;
const GLASS = 0x1c2a33;
const CHROME = 0xc8cdd0;
const SHUTTER = 0xb9bfc2;

export const TRUCK = { nose: -2.02, tail: 1.75, half: 0.95, tall: 3.05 } as const;
export const HATCH = { x: 0.56, y: 1.98, wide: 2.04, tall: 1.2, proud: TRUCK.half + 0.05 } as const;
const WHEELS = [-1.32, 1.12] as const;
const TYRE = 0.37;
const ARCH = 0.45;
const SILL = 0.42;
const SLOPE = 0.24;

function side(): THREE.Shape {
  const { nose, tail, tall } = TRUCK;
  const outline = new THREE.Shape();
  outline.moveTo(nose, SILL);
  for (const wheel of WHEELS) {
    const reach = Math.sqrt(ARCH ** 2 - (SILL - TYRE) ** 2);
    outline.lineTo(wheel - reach, SILL);
    outline.absarc(wheel, TYRE, ARCH, Math.PI - Math.asin((SILL - TYRE) / ARCH), Math.asin((SILL - TYRE) / ARCH), true);
  }
  outline.lineTo(tail, SILL);
  outline.lineTo(tail, tall - 0.1);
  outline.lineTo(tail - 0.1, tall);
  outline.lineTo(-0.72, tall);
  outline.lineTo(-0.94, tall - 0.16);
  outline.lineTo(-1.26, 1.38);
  outline.lineTo(nose + 0.12, 1.24);
  outline.lineTo(nose, 1.08);
  outline.closePath();
  return outline;
}

function hull(kit: ShowKit) {
  const { half, nose, tail } = TRUCK;
  const bevel = 0.04;
  const body = new THREE.ExtrudeGeometry(side(), {
    depth: 2 * (half - bevel),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  kit.put('lacquer', WHITE, body, [0, 0, -(half - bevel)]);
  kit.box('satin', DARK, [tail - nose - 0.3, 0.62, 1.5], [(tail + nose) / 2, 0.6, 0], undefined, 0);
  for (const face of [-1, 1]) {
    kit.box('lacquer', RED, [1.42, 0.2, 0.02], [-0.1, 0.86, face * half], undefined, 0.006);
    kit.box('metal', CHROME, [1.42, 0.03, 0.03], [-0.1, 0.98, face * half], undefined, 0.006);
    kit.box('metal', CHROME, [tail - 0.1 + 0.72, 0.05, 0.05], [(tail - 0.82) / 2, 2.94, face * half], undefined, 0.01);
  }
}

function wheels(kit: ShowKit) {
  for (const x of WHEELS) {
    for (const face of [-1, 1]) {
      const on = (out: number): Point => [x, TYRE, face * (TRUCK.half - 0.12 + out)];
      const lying: Point = [Math.PI / 2, 0, 0];
      kit.put('satin', DARK, new THREE.CylinderGeometry(TYRE, TYRE, 0.22, 24), on(0), lying);
      kit.put('metal', 0x9aa0a4, new THREE.CylinderGeometry(0.2, 0.2, 0.03, 18), on(0.105), lying);
      kit.hoop('metal', CHROME, 0.21, 0.018, on(0.115));
      for (let i = 0; i < 6; i++) {
        const turn = (i / 6) * Math.PI * 2;
        const [cx, cy, cz] = on(0.125);
        kit.ball('metal', CHROME, [cx + Math.cos(turn) * 0.11, cy + Math.sin(turn) * 0.11, cz], 0.018);
      }
      const lip = Array.from({ length: 11 }, (_, i): Point => {
        const turn = (i / 10) * Math.PI;
        return [x + Math.cos(turn) * ARCH, TYRE + Math.sin(turn) * ARCH, face * (TRUCK.half + 0.004)];
      });
      kit.tube('satin', DARK, lip, 0.02);
    }
  }
}

function cab(kit: ShowKit) {
  const { half, nose } = TRUCK;
  const leaning: Point = [0, 0, -SLOPE];
  kit.box('lacquer', GLASS, [0.03, 1.12, 1.56], [-1.13, 2.1, 0], leaning, 0.01);
  kit.box('satin', DARK, [0.05, 1.12, 0.035], [-1.13, 2.1, 0], leaning, 0.006);
  for (const [y, x] of [
    [2.67, -0.985],
    [1.53, -1.265],
  ])
    kit.box('satin', DARK, [0.05, 0.05, 1.62], [x, y, 0], leaning, 0.006);
  for (const face of [-1, 1]) {
    kit.box('satin', DARK, [0.05, 1.16, 0.045], [-1.13, 2.1, face * 0.79], leaning, 0.006);
    kit.box('satin', DARK, [0.44, 0.84, 0.02], [-0.74, 2.06, face * half], undefined, 0.006);
    kit.box('lacquer', GLASS, [0.36, 0.76, 0.03], [-0.74, 2.06, face * half], undefined, 0.006);
    for (const x of [-1.0, -0.5]) kit.box('satin', 0x8c897f, [0.012, 2.1, 0.012], [x, 1.62, face * half], undefined, 0);
    kit.box('metal', CHROME, [0.16, 0.035, 0.05], [-0.6, 1.42, face * (half + 0.02)], undefined, 0.01);
    const arm: Point = [-1.2, 1.72, face * (half + 0.2)];
    kit.rod('satin', DARK, [-1.12, 1.62, face * half], arm, 0.014);
    kit.box('satin', DARK, [0.06, 0.34, 0.2], [-1.2, 1.88, face * (half + 0.2)], undefined, 0.025);
    kit.box('metal', 0xaebcc4, [0.01, 0.28, 0.15], [-1.165, 1.88, face * (half + 0.2)], undefined, 0);
    kit.ball('glow', 0xffffff, [nose + 0.02, 0.86, face * 0.66], [0.05, 0.12, 0.12]);
    kit.hoop('metal', CHROME, 0.125, 0.018, [nose - 0.01, 0.86, face * 0.66], [0, Math.PI / 2, 0]);
    kit.rod('satin', DARK, [-1.32, 1.5, face * 0.62], [-1.19, 2.02, face * 0.2], 0.01);
  }
  for (let i = 0; i < 6; i++)
    kit.box('satin', DARK, [0.03, 0.034, 0.84], [nose - 0.005, 0.68 + i * 0.066, 0], undefined, 0.008);
  kit.box('metal', CHROME, [0.12, 0.16, 1.86], [nose - 0.07, 0.46, 0], undefined, 0.04);
}

function hatch(kit: ShowKit) {
  const { x, y, wide, tall, proud } = HATCH;
  const face = TRUCK.half;
  kit.box('satin', DARK, [wide + 0.14, tall + 0.14, 0.04], [x, y, face], undefined, 0.012);
  const slats = 12;
  for (let i = 0; i < slats; i++) {
    const slat = tall / slats;
    const tone = i % 2 ? SHUTTER : 0xa6adb1;
    kit.box(
      'metal',
      tone,
      [wide, slat - 0.008, 0.03],
      [x, y - tall / 2 + (i + 0.5) * slat, face + 0.012],
      undefined,
      0.01
    );
  }
  const shelf = y - tall / 2 - 0.1;
  kit.box('metal', CHROME, [wide + 0.1, 0.03, 0.34], [x, shelf, face + 0.19], undefined, 0.01);
  for (const end of [-1, 1]) {
    const at = x + end * (wide / 2 - 0.12);
    kit.rod('satin', DARK, [at, shelf - 0.3, face + 0.01], [at, shelf - 0.02, face + 0.3], 0.012);
  }
  for (const [at, colour, size] of [
    [-0.82, 0xb3261c, 0.036],
    [-0.72, 0xe2b13a, 0.036],
    [-0.61, 0x6a3a1c, 0.03],
  ]) {
    kit.rod(
      'lacquer',
      colour,
      [x + at, shelf + 0.015, proud + 0.12],
      [x + at, shelf + 0.17, proud + 0.12],
      size,
      size * 0.8
    );
    kit.rod(
      'satin',
      colour,
      [x + at, shelf + 0.17, proud + 0.12],
      [x + at, shelf + 0.23, proud + 0.12],
      size * 0.6,
      0.006
    );
  }
  kit.box('metal', CHROME, [0.15, 0.13, 0.11], [x + 0.78, shelf + 0.08, proud + 0.1], undefined, 0.012);
  kit.box('satin', 0xffffff, [0.11, 0.04, 0.08], [x + 0.78, shelf + 0.155, proud + 0.1], undefined, 0.01);

  const [top, stripes] = [y + tall / 2 + 0.17, 12];
  for (let i = 0; i < stripes; i++) {
    const from = x - wide / 2 - 0.05 + (i * (wide + 0.1)) / stripes;
    kit.rod(
      'satin',
      i % 2 ? CREAM : RED,
      [from, top, face + 0.09],
      [from + (wide + 0.1) / stripes, top, face + 0.09],
      0.075
    );
  }
  for (const end of [-1, 1])
    kit.box('satin', DARK, [0.03, 0.2, 0.2], [x + end * (wide / 2 + 0.07), top, face + 0.08], undefined, 0.01);
}

function lights(kit: ShowKit) {
  const { half, tail } = TRUCK;
  const [from, bulbs] = [-0.66, 13];
  const hung = (i: number): Point => [
    from + (i / (bulbs - 1)) * (tail - 0.08 - from),
    2.95 - 0.035 * Math.sin((i % 3) * 1.6),
    half + 0.1,
  ];
  kit.tube(
    'satin',
    DARK,
    Array.from({ length: bulbs }, (_, i) => hung(i)),
    0.006
  );
  for (let i = 0; i < bulbs; i++) {
    const [x, y, z] = hung(i);
    kit.ball('glow', 0xffffff, [x, y - 0.045, z], 0.032);
  }
}

function back(kit: ShowKit) {
  const { half, tail } = TRUCK;
  for (const face of [-1, 1]) {
    kit.box('satin', 0xd9d6cc, [0.03, 2.1, 0.82], [tail + 0.005, 1.72, face * 0.43], undefined, 0.012);
    kit.rod('metal', CHROME, [tail + 0.05, 1.2, face * 0.09], [tail + 0.05, 1.75, face * 0.09], 0.014);
    for (const y of [0.95, 1.72, 2.5])
      kit.box('metal', CHROME, [0.05, 0.1, 0.06], [tail + 0.02, y, face * 0.86], undefined, 0.012);
    kit.box('lacquer', 0xd81f16, [0.03, 0.2, 0.1], [tail + 0.012, 0.66, face * (half - 0.12)], undefined, 0.01);
  }
  kit.box('metal', CHROME, [0.14, 0.12, 1.8], [tail + 0.08, 0.45, 0], undefined, 0.03);
}

function roof(kit: ShowKit) {
  const { tall } = TRUCK;
  kit.box('satin', 0xcfd2d2, [0.6, 0.26, 0.62], [1.18, tall + 0.13, -0.42], undefined, 0.04);
  for (let i = 0; i < 5; i++)
    kit.box('satin', 0x7c8286, [0.02, 0.16, 0.5], [0.965 + i * 0.045 - 0.1, tall + 0.14, -0.42], undefined, 0);
  kit.rod('metal', 0x9aa0a4, [-0.2, tall, -0.5], [-0.2, tall + 0.34, -0.5], 0.09);
  kit.rod('metal', 0x9aa0a4, [-0.2, tall + 0.34, -0.5], [-0.2, tall + 0.42, -0.5], 0.17, 0.04);
}

export function foodTruck(kit: ShowKit) {
  hull(kit);
  wheels(kit);
  cab(kit);
  hatch(kit);
  lights(kit);
  back(kit);
  roof(kit);
}
