import * as THREE from 'three';
import type { ChinatownArt } from './chinatown-art';
import { DISC } from './front-shapes';
import { paperLantern } from './paper-lanterns';
import type { SetKit } from './set-kit';
import { turned } from './street-furniture';
import { type Shade, type StreetKit, shade, tinted } from './street-kit';

const GATE_Z = -16.9;
const HALF = 0.62;
const EAVES = 1.75;
const PAINT = {
  lacquer: 0x9c1418,
  dark: 0x5a0d10,
  gilt: 0xc8953a,
  blue: 0x17406e,
  green: 0x146350,
  glaze: 0x1f6b52,
  marble: 0xb9b2a4,
};

function sweptTiles(width: number, rise: number, rolls: number, rows: number, across: number) {
  const steps = rolls * across;
  const grid = new THREE.PlaneGeometry(1, 1, steps, rows);
  const { position } = grid.attributes;
  const color = new Float32Array(position.count * 3);
  for (let row = 0; row <= rows; row++) {
    const v = (row * 2) / rows - 1;
    const down = Math.abs(v);
    for (let col = 0; col <= steps; col++) {
      const u = (col * 2) / steps - 1;
      const roll = Math.cos((col * Math.PI * 2) / across);
      const at = row * (steps + 1) + col;
      position.setXYZ(at, u * width * 0.5 * (0.79 + 0.21 * down), eave(rise, u, down) + 0.045 * roll, v * EAVES);
      const tone = (0.72 + 0.4 * roll) * (0.82 + 0.18 * down) * (row % 2 ? 1 : 0.86);
      color.set([tone, tone, tone * 0.94], at * 3);
    }
  }
  grid.computeVertexNormals();
  grid.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return grid;
}

const eave = (rise: number, u: number, down: number) => rise * ((1 - down) ** 1.64 + 0.5 * u ** 6 * down);

function roof(kit: StreetKit, x: number, y: number, width: number, rise: number) {
  const rolls = Math.round(width / 0.23);
  const tiles = sweptTiles(width, rise, rolls, kit.fine ? 14 : 6, kit.fine ? 4 : 2);
  kit.shape(tiles, 'solid', PAINT.glaze, [x, y, GATE_Z], [1, 1, 1]);
  tiles.dispose();
  const ridge = y + rise;
  kit.box('solid', PAINT.glaze, [x, ridge - 0.02, GATE_Z], [width * 0.79, 0.2, 0.24]);
  kit.box('iron', PAINT.gilt, [x, ridge + 0.18, GATE_Z], [width * 0.8, 0.07, 0.17]);
  for (const side of [-1, 1]) {
    const end = x + side * width * 0.39;
    for (let i = 0; i < 4; i++) {
      const size = 0.3 - i * 0.05;
      kit.slab(
        'iron',
        PAINT.gilt,
        [end + side * i * 0.07, ridge + 0.26 + i * 0.13, GATE_Z],
        [size * 0.7, size, 0.14],
        [0, 0, side * (0.5 - i * 0.42)]
      );
    }
  }
  const front = GATE_Z + EAVES;
  const along = (i: number, count: number) => {
    const u = (i * 2) / count - 1;
    return [x + u * width * 0.5, y + eave(rise, u, 1)] as const;
  };
  for (let i = 0; i <= rolls; i++) {
    const [px, py] = along(i, rolls);
    kit.shape(DISC, 'iron', PAINT.gilt, [px, py - 0.02, front + 0.02], [0.075, 0.075, 1]);
  }
  const spread = kit.fine ? rolls : Math.round(rolls / 3);
  for (let i = 0; i < spread; i++) {
    const [px, py] = along(i, spread);
    const [nx, ny] = along(i + 1, spread);
    const span: readonly [number, number, number] = [nx - px, ny - py, 0];
    kit.sheet('solid', PAINT.dark, [px, py - 0.2, front - 0.03], span, [0, 0.22, 0]);
    kit.sheet('iron', PAINT.gilt, [px, py - 0.25, front - 0.01], span, [0, 0.06, 0]);
    const inner = y - 0.12;
    kit.sheet('solid', 0x2a1210, [px, inner, GATE_Z + 0.4], span, [0, py - 0.24 - inner, EAVES - 0.44], PAINT.dark);
    if (!kit.fine) continue;
    const middle = [(px + nx) / 2, (py + ny) / 2 - 0.31, front - 0.1] as const;
    kit.rod('solid', PAINT.green, [middle[0], inner - 0.05, GATE_Z + 0.4], middle, 0.05);
    kit.shape(DISC, 'iron', PAINT.gilt, [middle[0], middle[1], middle[2] + 0.02], [0.045, 0.045, 1]);
  }
}

function brackets(kit: StreetKit, x: number, y: number, width: number) {
  const sets = Math.round(width / 0.74);
  for (let i = 0; i < sets; i++) {
    const at = x + ((i + 0.5) / sets - 0.5) * width;
    for (let k = 0; k < 3; k++) {
      const [w, d, foot] = [0.2 + k * 0.19, 0.3 + k * 0.26, y + k * 0.17];
      const colour = (i + k) % 2 ? PAINT.blue : PAINT.green;
      kit.slab('solid', colour, [at, foot + 0.055, GATE_Z + HALF + d / 2], [w, 0.11, d]);
      if (!kit.fine) continue;
      kit.box('trim', 0xd9cda8, [at, foot + 0.11, GATE_Z + HALF + d / 2], [w + 0.03, 0.02, d + 0.02]);
      kit.box('solid', colour, [at, foot, GATE_Z + HALF + d / 2], [0.1, 0.13, d + 0.12]);
      for (const side of [-1, 1])
        kit.box(
          'iron',
          PAINT.gilt,
          [at + side * (w / 2 - 0.05), foot + 0.12, GATE_Z + HALF + d - 0.06],
          [0.09, 0.06, 0.09]
        );
    }
  }
}

function paintedBeam(kit: StreetKit, art: ChinatownArt, x: number, y: number, width: number, high: number) {
  kit.box('solid', PAINT.blue, [x, y, GATE_Z], [width, high, HALF * 2 - 0.02]);
  const panels = Math.max(1, Math.round(width / (high * 6)));
  for (let i = 0; i < panels; i++) {
    const w = width / panels;
    kit.pane(art.beamwork, x - width / 2 + (i + 0.5) * w, y + 0.05, GATE_Z + HALF + 0.005, w, high - 0.1);
    if (kit.fine && i) kit.box('iron', PAINT.gilt, [x - width / 2 + i * w, y, GATE_Z + HALF], [0.06, high, 0.06]);
  }
  for (const at of [y - 0.02, y + high - 0.05]) {
    kit.box('iron', PAINT.gilt, [x, at, GATE_Z + HALF], [width + 0.08, 0.07, 0.1]);
  }
  kit.sheet('solid', PAINT.dark, [x - width / 2, y, GATE_Z - HALF], [width, 0, 0], [0, 0, HALF * 2]);
}

const BASE: readonly (readonly [number, number])[] = [
  [1.5, 0],
  [1.5, 0.16],
  [1.36, 0.2],
  [1.46, 0.3],
  [1.5, 0.42],
  [1.42, 0.55],
  [1.22, 0.62],
  [1.3, 0.68],
  [1.3, 0.76],
  [1.04, 0.8],
];

function coil(r: number, height: number) {
  const turns = 2.4;
  const points = Array.from({ length: 40 }, (_, i) => {
    const t = i / 39;
    const angle = t * turns * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle) * r, t * height, Math.sin(angle) * r);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 72, 0.045, 5);
}

function column(kit: StreetKit, x: number, r: number, height: number, wound: boolean) {
  const z = GATE_Z;
  kit.box('trim', PAINT.marble, [x, 0, z], [r * 3.3, 0.26, r * 3.3]);
  if (!kit.fine) {
    kit.box('trim', PAINT.marble, [x, 0.26, z], [r * 2.7, 0.7, r * 2.7]);
    kit.post('solid', PAINT.lacquer, [x, 0.9, z], r, height - 0.9);
    for (const y of [1.1, height - 0.9, height - 0.3]) kit.post('iron', PAINT.gilt, [x, y, z], r * 1.1, 0.12);
    return;
  }
  kit.shape(turned('gate base', BASE, 18, true), 'trim', PAINT.marble, [x, 0.26, z], [r, 1, r]);
  kit.shape(
    new THREE.CylinderGeometry(0.95, 1, 1, 20, 1, true),
    'solid',
    PAINT.lacquer,
    [x, 0.9 + (height - 0.9) / 2, z],
    [r, height - 0.9, r]
  );
  for (const [y, tall, wide] of [
    [1.08, 0.1, 1.06],
    [1.3, 0.05, 1.05],
    [height - 1.5, 0.05, 1.05],
    [height - 1.3, 0.09, 1.07],
  ])
    kit.shape(
      new THREE.CylinderGeometry(1, 1, 1, 20, 1, true),
      'iron',
      PAINT.gilt,
      [x, y + tall / 2, z],
      [r * wide, tall, r * wide]
    );
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI - Math.PI / 2 + Math.PI / 2;
    for (const y of [1.18, height - 1.4]) {
      kit.ball('iron', PAINT.gilt, [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [0.05, 0.05, 0.05]);
    }
  }
  if (wound) {
    const band = coil(r, height - 3.2);
    kit.shape(band, 'iron', PAINT.gilt, [x, 1.5, z], [1, 1, 1]);
    band.dispose();
  }
}

function corner(kit: StreetKit, x: number, y: number, side: number) {
  const steps = kit.fine ? 6 : 3;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const [w, h] = [1.05 / steps, 0.5 * (1 - t) ** 1.6 + 0.12];
    const at = x + side * (t + 0.5 / steps) * 1.05;
    kit.box('solid', i % 2 ? PAINT.green : PAINT.blue, [at, y - h, GATE_Z + 0.3], [w, h, 0.16]);
    if (kit.fine) kit.box('iron', PAINT.gilt, [at, y - h - 0.03, GATE_Z + 0.31], [w, 0.045, 0.2]);
  }
}

export function chinatownGate({ kit }: SetKit, art: ChinatownArt) {
  const panel = (colour: Shade, x: number, y: number, w: number, h: number, d: number) =>
    kit.box('solid', colour, [x, y, GATE_Z], [w, h, d], tinted(0xffffff, 1.1).multiply(shade(colour)));
  roof(kit, 0, 8.45, 9.4, 1.8);
  brackets(kit, 0, 7.86, 7.7);
  panel(PAINT.dark, 0, 7.8, 7.7, 0.7, 1.1);
  paintedBeam(kit, art, 0, 7.24, 7.9, 0.6);
  panel(PAINT.lacquer, 0, 5.34, 7.2, 1.92, 0.9);
  paintedBeam(kit, art, 0, 4.7, 7.3, 0.66);
  kit.box('iron', PAINT.gilt, [0, 5.38, GATE_Z + 0.56], [5.3, 1.84, 0.12]);
  kit.pane(art.plaque, 0, 5.45, GATE_Z + 0.63, 5.1, 1.7);
  for (const side of [-1, 1]) {
    roof(kit, side * 5.4, 6.3, 4.9, 1.2);
    brackets(kit, side * 5.4, 5.72, 3.9);
    panel(PAINT.dark, side * 5.4, 5.66, 3.9, 0.7, 1.1);
    paintedBeam(kit, art, side * 5.4, 5.12, 4, 0.56);
    panel(PAINT.lacquer, side * 5.4, 4.5, 3.6, 0.64, 0.7);
    if (kit.fine) {
      for (let i = 0; i < 3; i++) {
        const x = side * 5.4 + (i - 1) * 1.16;
        kit.sheet(
          'cutout',
          PAINT.gilt,
          [x - 0.55, 4.55, GATE_Z + 0.37],
          [1.1, 0, 0],
          [0, 0.52, 0],
          PAINT.gilt,
          art.lattice
        );
      }
    }
    paintedBeam(kit, art, side * 5.4, 3.92, 3.8, 0.56);
    column(kit, side * 3.41, 0.36, 7.8, true);
    column(kit, side * 7.18, 0.29, 5.7, false);
    corner(kit, side * 3.05, 4.7, -side);
    corner(kit, side * 3.77, 3.92, side);
    corner(kit, side * 6.89, 3.92, -side);
    for (const x of [2.2, 4.5, 6.2]) paperLantern(kit, [side * x, x < 3 ? 3.55 : 3, GATE_Z + 0.7], 0.32, 'middle');
    kit.light({ colour: 0xffa55c, intensity: 1.6, reach: 11, size: 0.6, key: true }, [side * 3.3, 3.4, GATE_Z + 3.4]);
  }
}
