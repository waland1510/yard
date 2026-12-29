import * as THREE from 'three';
import { darker, WHOLE } from './court-kit';
import type { UvRect } from './mesh-batch';
import { bevelled } from './street-furniture';
import type { Point, Shade, StreetKit } from './street-kit';

const CLOTH = [0x8c2f38, 0x2f6b72, 0xc79a3a, 0x34508a, 0xd9cdb2, 0x5a3a68, 0x44683f, 0x2a2c33, 0xa85a34];
const PAGES = 0xeadfc4;
const GILT = 0xd9b45c;
const OAK = 0x7a4f2e;

const frameOf = (at: Point, tilt: Point) =>
  new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(...at);

interface Row {
  tall?: number;
  deep?: number;
}

export function bookRow(kit: StreetKit, width: number, { tall = 0.27, deep = 0.17 }: Row = {}) {
  if (!kit.fine) {
    const blocks = Math.max(2, Math.round(width / 0.3));
    for (let i = 0; i < blocks; i++) {
      const [w, h] = [width / blocks, tall * (0.8 + ((i * 3) % 4) * 0.06)];
      kit.shelved(
        'trim',
        CLOTH[(i * 4 + 1) % CLOTH.length],
        [(i + 0.5) * w - width / 2, 0, -deep / 2],
        [w * 0.94, h, deep]
      );
    }
    return;
  }
  const dice = kit.extra;
  let [x, last] = [-width / 2, -1];
  for (let i = 0; x < width / 2 - 0.05; i++) {
    const [thick, high] = [0.02 + dice() * 0.036, tall * (0.7 + dice() * 0.3)];
    const picked = Math.floor(dice() * CLOTH.length);
    const colour = picked === last ? (picked + 1) % CLOTH.length : picked;
    last = colour;
    const leans = dice() < 0.11 && x < width / 2 - 0.16;
    const lean = leans ? 0.2 + dice() * 0.12 : (dice() - 0.5) * 0.02;
    const foot = leans ? high * Math.sin(lean) : 0;
    kit.within(frameOf([x + foot + thick / 2, 0, dice() * -0.018], [0, 0, lean]), () =>
      volume(kit, thick, high, deep, CLOTH[colour], i)
    );
    x += foot + thick + 0.0015;
  }
}

function volume(kit: StreetKit, thick: number, high: number, deep: number, cover: Shade, kind: number) {
  kit.shape(bevelled(thick, high, deep, 0.004), 'solid', cover, [0, high / 2, -deep / 2], WHOLE);
  kit.slab('solid', PAGES, [0, high - 0.003, -deep / 2 - 0.004], [thick * 0.72, 0.008, deep * 0.94]);
  if (thick < 0.026) return;
  const band = (at: number, tall: number, ink: Shade) =>
    kit.slab('solid', ink, [0, high * at, 0.0005], [thick * 0.96, tall, 0.003]);
  if (kind % 3 !== 1) for (const at of [0.12, 0.88]) band(at, 0.006, GILT);
  band(0.66, high * 0.17, kind % 2 ? darker(cover, 0.45) : 0xf1e6cc);
}

export function lyingBook(
  kit: StreetKit,
  at: Point,
  yaw: number,
  [w, h, d]: Point,
  cover: Shade,
  pages: Shade = PAGES
) {
  kit.at(...at, yaw, () => {
    const board = Math.min(0.02, h * 0.14);
    for (const y of [board / 2, h - board / 2])
      kit.shape(bevelled(w, board, d, board * 0.4), 'solid', cover, [0, y, 0], WHOLE);
    kit.slab('solid', pages, [0, h / 2, -0.01], [w * 0.95, h - board * 2, d * 0.93]);
    kit.shape(bevelled(w, h, 0.03, 0.008), 'solid', darker(cover, 0.92), [0, h / 2, d / 2 - 0.008], WHOLE);
    for (const side of [-1, 1])
      kit.slab('solid', darker(cover, 1.35), [side * w * 0.36, h / 2, d / 2 + 0.008], [0.014, h * 0.98, 0.004]);
  });
}

export function openVolume(kit: StreetKit, size: number, cover: Shade, pages: Shade = PAGES, print: Shade = 0x6a5d4c) {
  const [w, h] = [0.19 * size, 0.27 * size];
  for (const side of [-1, 1]) {
    const tilt: Point = [0, side * -0.3, 0];
    const on = (x: number, z: number): Point => [side * x * Math.cos(0.3), 0, x * Math.sin(0.3) + z];
    kit.shape(bevelled(w, h, 0.008 * size, 0.002), 'solid', cover, on(w / 2, -0.014 * size), WHOLE, tilt);
    kit.shape(bevelled(w * 0.93, h * 0.94, 0.022 * size, 0.005), 'solid', pages, on(w * 0.47, 0), WHOLE, tilt);
    if (!kit.fine) continue;
    for (let i = 0; i < 9; i++) {
      const [x, , z] = on(w * 0.48, 0.0118 * size);
      kit.slab(
        'solid',
        print,
        [x, h * (0.34 - i * 0.082), z],
        [w * (i === 8 ? 0.36 : 0.7), h * 0.018, 0.0012 * size],
        tilt
      );
    }
  }
  kit.rod('solid', cover, [0, -h / 2, -0.016 * size], [0, h / 2, -0.016 * size], 0.014 * size);
}

export function bookBarrow(kit: StreetKit, sign: UvRect) {
  const wide = 1.96;
  const trough = (y: number, z: number) => {
    if (kit.fine) {
      kit.shape(bevelled(wide, 0.022, 0.24, 0.006), 'solid', darker(OAK, 0.8), [0, y, z - 0.09], WHOLE, [0.16, 0, 0]);
      kit.shape(bevelled(wide, 0.07, 0.022, 0.006), 'solid', OAK, [0, y + 0.012, z + 0.045], WHOLE, [0.16, 0, 0]);
      kit.shape(
        bevelled(wide, 0.36, 0.02, 0.006),
        'solid',
        darker(OAK, 0.7),
        [0, y + 0.17, z - 0.21],
        WHOLE,
        [-0.16, 0, 0]
      );
    } else kit.box('solid', OAK, [0, y - 0.02, z - 0.08], [wide, 0.06, 0.26]);
    kit.within(frameOf([0, y + 0.02, z + 0.02], [-0.16, 0, 0]), () => bookRow(kit, wide - 0.12, { tall: 0.25 }));
  };
  trough(0.56, 0.66);
  trough(0.94, 0.42);
  for (const side of [-1, 1]) {
    const x = side * (wide / 2 + 0.012);
    if (!kit.fine) {
      kit.slab('solid', darker(OAK, 0.85), [x, 0.68, 0.42], [0.04, 1.36, 0.5]);
      continue;
    }
    for (const [z, top] of [
      [0.7, 0.86],
      [0.18, 1.32],
    ])
      kit.shape(bevelled(0.05, top, 0.05, 0.008), 'solid', OAK, [x, top / 2, z], WHOLE);
    kit.shape(bevelled(0.03, 0.05, 0.74, 0.008), 'solid', OAK, [x, 1.1, 0.44], WHOLE, [0.72, 0, 0]);
    for (const y of [0.18, 0.5])
      kit.shape(bevelled(0.03, 0.06, 0.52, 0.008), 'solid', darker(OAK, 0.85), [x, y, 0.44], WHOLE);
    kit.shape(bevelled(0.02, 0.42, 0.5, 0.005), 'solid', darker(OAK, 0.7), [x, 0.74, 0.44], WHOLE);
  }
  if (!kit.fine) return;
  kit.shape(bevelled(wide, 0.03, 0.42, 0.008), 'solid', darker(OAK, 0.85), [0, 0.2, 0.44], WHOLE);
  const dice = kit.extra;
  for (let i = 0; i < 4; i++) {
    let y = 0.215;
    for (let k = 0; k < 2 + (i % 3); k++) {
      const size: Point = [0.2 + dice() * 0.05, 0.03 + dice() * 0.025, 0.15 + dice() * 0.04];
      const cover = CLOTH[Math.floor(dice() * CLOTH.length)];
      lyingBook(kit, [-0.72 + i * 0.46, y, 0.46], (dice() - 0.5) * 0.5, size, cover);
      y += size[1] + 0.001;
    }
  }
  kit.within(frameOf([0.5, 1.4, 0.24], [-0.1, 0, 0.02]), () => {
    kit.shape(bevelled(0.5, 0.25, 0.018, 0.005), 'solid', OAK, [0, 0, 0], WHOLE);
    kit.pane(sign, 0, -0.112, 0.0095, 0.47, 0.224);
  });
  kit.rod('solid', OAK, [0.5, 1.02, 0.2], [0.5, 1.36, 0.222], 0.012);
}
