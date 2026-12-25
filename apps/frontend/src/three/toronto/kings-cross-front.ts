import * as THREE from 'three';
import { DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { type StreetKit, tinted } from '../street-kit';

const STONE = 0xb9b4a6;
const DARK_STONE = 0x8f8b80;
const GLASS = 0x2c3a44;
const HEAD = 9.7;
const [COLUMNS, APART] = [12, 2.3];
const SHAFT = new THREE.CylinderGeometry(0.85, 1, 1, 14, 1, true).translate(0, 0.5, 0);

export const PORCH = { columns: -25.1, face: -24.2, foot: 0.62 };

function column(kit: StreetKit, x: number) {
  const { columns: z, foot } = PORCH;
  const r = 0.62;
  kit.box('trim', STONE, [x, foot, z], [r * 2.5, 0.3, r * 2.5]);
  kit.shape(DRUM, 'trim', STONE, [x, foot + 0.3, z], [r * 1.14, 0.2, r * 1.14]);
  kit.shape(SHAFT, 'trim', STONE, [x, foot + 0.5, z], [r, HEAD - foot - 1.1, r]);
  kit.shape(DRUM, 'trim', DARK_STONE, [x, HEAD - 0.86, z], [r * 0.93, 0.08, r * 0.93]);
  kit.shape(DRUM, 'trim', STONE, [x, HEAD - 0.6, z], [r * 1.12, 0.22, r * 1.12]);
  kit.box('trim', STONE, [x, HEAD - 0.38, z], [r * 2.6, 0.38, r * 2.6]);
}

/** Twelve limestone columns and the long name over them, in front of London's two arches. */
export function colonnade(kit: StreetKit, name: UvRect) {
  const { columns: z, face, foot } = PORCH;
  for (let i = 0; i < 3; i++)
    kit.box(
      'trim',
      tinted(DARK_STONE, 0.86 + i * 0.1),
      [0, 0.05 + i * 0.19, -25.8 + i * 0.16],
      [29 - i * 0.3, 0.2, 3.6 - i * 0.34]
    );
  for (let i = 0; i < COLUMNS; i++) column(kit, (i - (COLUMNS - 1) / 2) * APART);

  kit.box('trim', STONE, [0, HEAD, z - 1], [27.6, 1.7, 3.7]);
  kit.box('trim', DARK_STONE, [0, HEAD + 0.02, face + 0.06], [27.7, 0.12, 0.14]);
  kit.pane(name, 0, HEAD + 0.27, face - 0.03, 13.6, 1.24);
  kit.box('trim', tinted(STONE, 1.08), [0, HEAD + 1.7, z - 0.9], [28.6, 0.3, 4.9]);
  kit.box('trim', STONE, [0, HEAD + 2, z - 1.3], [26.6, 1.9, 3.4]);
  kit.box('trim', tinted(STONE, 1.08), [0, HEAD + 3.9, z - 1.2], [27, 0.24, 3.7]);
  if (kit.fine)
    for (let i = 0; i < 56; i++)
      kit.box('trim', DARK_STONE, [(i - 27.5) * 0.5, HEAD + 1.52, face + 0.02], [0.22, 0.18, 0.3]);

  for (const side of [-1, 1]) {
    const x = side * 15.5;
    kit.box('trim', STONE, [x, 0.05, -26.1], [3.5, 12.4, 4.6]);
    kit.box('trim', tinted(STONE, 1.08), [x, 12.45, -26], [4, 0.34, 5]);
    kit.box('trim', DARK_STONE, [x, 0.05, -26], [3.5, foot, 4.46]);
    for (const [y, tall] of [
      [1.5, 3.4],
      [6.2, 2.9],
    ]) {
      kit.box('trim', tinted(STONE, 1.08), [x, y - 0.2, -23.8], [2, tall + 0.4, 0.12]);
      kit.box('trim', GLASS, [x, y, -23.76], [1.5, tall, 0.1]);
      kit.box('trim', DARK_STONE, [x, y, -23.72], [0.08, tall, 0.1]);
      kit.box('trim', DARK_STONE, [x, y + tall / 2, -23.72], [1.5, 0.08, 0.1]);
    }
  }
}
