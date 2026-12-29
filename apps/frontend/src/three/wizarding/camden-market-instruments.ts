import * as THREE from 'three';
import { darker, WHOLE } from '../court-kit';
import { DISC } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import { spun } from '../wizard-lathe';

const [SHELL, CREAM, BRASS, STEEL, RUBBER] = [0x8e2030, 0xefe6d2, 0xd9a648, 0x8f8a80, 0x1c161c];

const [TUBE, HOOP] = [
  [new THREE.CylinderGeometry(1, 1, 1, 26, 1, true), new THREE.CylinderGeometry(1, 1, 1, 14, 1, true)],
  [new THREE.TorusGeometry(1, 0.035, 5, 26), new THREE.TorusGeometry(1, 0.035, 4, 14)],
] as const;

interface Drum {
  at: Point;
  wide: number;
  deep: number;
  tilt?: Point;
  face?: UvRect;
}

function drum(kit: StreetKit, { at, wide, deep, tilt = [0, 0, 0], face }: Drum, near: boolean) {
  const grain = near ? 0 : 1;
  kit.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(...at), () => {
    kit.shape(TUBE[grain], 'solid', SHELL, [0, -deep / 2, 0], [wide * 0.97, deep, wide * 0.97]);
    if (face) kit.shape(DISC, 'pane', 0xffffff, [0, 0, 0], [wide * 0.98, wide * 0.98, 1], [-Math.PI / 2, 0, 0], face);
    else kit.shape(DISC, 'solid', CREAM, [0, 0, 0], [wide * 0.98, wide * 0.98, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(DISC, 'solid', darker(CREAM, 0.9), [0, -deep, 0], [wide * 0.98, wide * 0.98, 1], [Math.PI / 2, 0, 0]);
    for (const y of [-0.006, -deep + 0.006])
      kit.shape(HOOP[grain], 'solid', BRASS, [0, y, 0], [wide, wide, 0.42], [Math.PI / 2, 0, 0]);
    if (!near) return;
    const lugs = wide > 0.3 ? 10 : 6;
    for (let i = 0; i < lugs; i++) {
      const turn = ((i + 0.5) / lugs) * Math.PI * 2;
      const [x, z] = [Math.sin(turn) * (wide + 0.008), Math.cos(turn) * (wide + 0.008)];
      kit.rod('solid', STEEL, [x, -0.01, z], [x, 0.01 - deep, z], 0.005);
      kit.slab(
        'solid',
        BRASS,
        [x * 0.98, -deep / 2, z * 0.98],
        [0.026, Math.min(0.09, deep * 0.4), 0.022],
        [0, turn, 0]
      );
    }
  });
}

const CYMBAL = spun(
  [
    [0, 0.01],
    [0.17, 0.004],
    [0.25, -0.05],
    [1, -0.13],
    [1.005, -0.118],
    [0.26, -0.028],
    [0.18, 0.032],
    [0.08, 0.056],
    [0, 0.058],
  ],
  26
);

function tripod(kit: StreetKit, [x, y, z]: Point, reach: number, turn = 0) {
  const hub = Math.min(0.34, y * 0.45);
  kit.rod('solid', STEEL, [x, hub * 0.55, z], [x, y, z], 0.013);
  for (let i = 0; i < 3; i++) {
    const way = turn + (i / 3) * Math.PI * 2;
    const foot: Point = [x + Math.sin(way) * reach, 0.012, z + Math.cos(way) * reach];
    kit.rod('solid', STEEL, [x, hub, z], foot, 0.01);
    kit.rod('solid', STEEL, [x, hub * 0.6, z], [(x + foot[0]) / 2, hub * 0.5, (z + foot[2]) / 2], 0.007);
    kit.ball('solid', RUBBER, foot, [0.02, 0.017, 0.02]);
  }
}

function cymbal(kit: StreetKit, [x, y, z]: Point, wide: number, tilt: Point) {
  tripod(kit, [x, y, z], 0.25, x);
  kit.shape(CYMBAL, 'solid', 0xe3b850, [x, y, z], [wide, wide, wide], tilt);
  kit.ball('solid', RUBBER, [x, y + 0.03, z], [0.02, 0.022, 0.02]);
  kit.ball('solid', BRASS, [x, y + 0.055, z], [0.022, 0.01, 0.01]);
}

export function drumKit(kit: StreetKit, face: UvRect, near: boolean) {
  const ahead = Math.PI / 2;
  drum(kit, { at: [0, 0.44, 0.2], wide: 0.42, deep: 0.42, tilt: [ahead, 0, 0], face }, near);
  drum(kit, { at: [-0.58, 0.64, -0.08], wide: 0.2, deep: 0.16, tilt: [-0.12, 0, 0] }, near);
  drum(kit, { at: [0.24, 1.02, -0.06], wide: 0.16, deep: 0.18, tilt: [-0.2, 0, -0.1] }, near);
  drum(kit, { at: [-0.2, 1, -0.06], wide: 0.145, deep: 0.16, tilt: [-0.2, 0, 0.1] }, near);
  drum(kit, { at: [0.7, 0.62, -0.1], wide: 0.24, deep: 0.36, tilt: [-0.08, 0, 0] }, near);
  tripod(kit, [-0.58, 0.49, -0.08], 0.2);
  for (let i = 0; i < 3; i++) {
    const turn = 0.5 + (i / 3) * Math.PI * 2;
    const [x, z] = [0.7 + Math.sin(turn) * 0.25, -0.1 + Math.cos(turn) * 0.25];
    kit.rod('solid', STEEL, [x, 0.42, z], [x, 0.012, z], 0.009);
    kit.ball('solid', RUBBER, [x, 0.016, z], [0.018, 0.018, 0.018]);
  }
  kit.rod('solid', STEEL, [0, 0.8, -0.05], [0, 0.95, -0.08], 0.016);
  for (const side of [-1, 1]) {
    kit.rod('solid', STEEL, [0, 0.93, -0.08], [side * 0.16, 0.93, -0.08], 0.01);
    kit.rod('solid', STEEL, [side * 0.38, 0.3, 0.02], [side * 0.5, 0.015, 0.2], 0.011);
    kit.ball('solid', RUBBER, [side * 0.5, 0.018, 0.2], [0.02, 0.018, 0.02]);
  }
  cymbal(kit, [-0.76, 1.2, -0.4], 0.27, [0.16, 0, -0.18]);
  cymbal(kit, [0.88, 1.32, -0.4], 0.3, [0.18, 0, 0.16]);
}

export function drumstick(kit: StreetKit) {
  const stick = spun(
    [
      [0, 0],
      [0.013, 0.003],
      [0.0145, 0.03],
      [0.0145, 0.28],
      [0.0085, 0.4],
      [0.0085, 0.405],
      [0.013, 0.42],
      [0.0115, 0.437],
      [0, 0.444],
    ],
    8
  );
  kit.shape(stick, 'solid', 0xe0bd84, [0, 0, 0], WHOLE, [-Math.PI / 2, 0, 0]);
  stick.dispose();
}

function bellows(half: number, [high, deep]: readonly [number, number], folds: number) {
  const [spots, tones, faces]: number[][] = [[], [], []];
  const [ridge, valley] = [new THREE.Color(0xa3303c), new THREE.Color(0x3a1016)];
  for (let i = 0; i < folds * 2; i++) {
    const [from, to] = [i, i + 1].map((k) => ({
      x: -half + (k / folds) * half,
      size: k % 2 ? 1 : 0.84,
      hue: k % 2 ? ridge : valley,
    }));
    for (let k = 0; k < 4; k++) {
      const base = spots.length / 3;
      for (const { x, size, hue } of [from, to])
        for (const corner of [k, k + 1]) {
          const [y, z] = [corner % 4 < 2 ? 1 : -1, (corner + 1) % 4 < 2 ? 1 : -1];
          spots.push(x, (y * size * high) / 2, (z * size * deep) / 2);
          tones.push(hue.r, hue.g, hue.b);
        }
      faces.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(faces);
  made.computeVertexNormals();
  return made;
}

export function squeezebox(kit: StreetKit) {
  const pleats = bellows(0.22, [0.42, 0.21], 9);
  kit.shape(pleats, 'solid', 0xffffff, [0, 0, 0], WHOLE);
  pleats.dispose();
  for (const side of [-1, 1]) {
    kit.shape(bevelled(0.13, 0.46, 0.25, 0.022), 'solid', 0x7a1a28, [side * 0.28, 0, 0], WHOLE);
    kit.shape(bevelled(0.012, 0.4, 0.19, 0.004), 'solid', BRASS, [side * 0.347, 0, 0], WHOLE);
    for (const y of [-0.12, 0, 0.12])
      kit.slab('solid', 0x3a1016, [side * 0.28, y, 0.126], [0.07, 0.028, 0.006], [0, 0, side * 0.4]);
    for (const y of [-1, 1])
      for (const z of [-1, 1]) kit.ball('solid', BRASS, [side * 0.33, y * 0.215, z * 0.112], [0.018, 0.018, 0.018]);
  }
  kit.shape(bevelled(0.16, 0.44, 0.03, 0.006), 'solid', RUBBER, [0.4, 0, 0.09], WHOLE);
  for (let i = 0; i < 12; i++) {
    const y = 0.196 - i * 0.0357;
    kit.slab('solid', 0xf4ecda, [0.41, y, 0.112], [0.13, 0.0325, 0.018]);
    if (![2, 6, 9].includes(i) && i < 11) kit.slab('solid', RUBBER, [0.37, y - 0.018, 0.124], [0.075, 0.018, 0.016]);
  }
  for (let i = 0; i < 15; i++)
    kit.ball('solid', CREAM, [-0.352, 0.15 - (i % 5) * 0.075, 0.05 - Math.floor(i / 5) * 0.05], [0.01, 0.013, 0.013]);
  kit.slab('solid', 0x4a2a1a, [-0.375, 0, -0.02], [0.008, 0.4, 0.05]);
}
