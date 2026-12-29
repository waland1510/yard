import * as THREE from 'three';
import { DRUM } from '../front-shapes';
import { prism } from '../masonry';
import type { UvRect } from '../mesh-batch';
import { type StreetKit, tinted } from '../street-kit';
import { behindGlass, strip } from './lobbies';

const STONE = 0xb9b4a6;
const DARK_STONE = 0x8f8b80;
const BRONZE = { colour: new THREE.Color(0x4a4030), width: 0.05 };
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

type Plan = readonly (readonly [x: number, z: number])[];

const WING: Plan = [
  [-1.75, 2.05],
  [-1.5, 2.05],
  [1.75, -1.2],
  [1.75, -1.8],
  [-1.75, -1.8],
];
const FACE = { x: 0.125, z: 0.425, wide: 4.6 } as const;

const grown = (by: number): Plan =>
  WING.map(([x, z]) => [x + (x > 0 ? by : -by), z + (z > 0 ? by : z < -1.5 ? -by : by * 0.4)] as const);
const mirrored = (plan: Plan): Plan => plan.map(([x, z]) => [-x, z] as const).reverse();

function corner(kit: StreetKit, side: 1 | -1, picture: UvRect) {
  const standing = (by: number, y: number, tall: number, stone: THREE.Color | number) => {
    const plan = grown(by);
    const solid = prism(side > 0 ? plan : mirrored(plan));
    kit.shape(solid, 'trim', stone, [0, y, 0], [1, tall, 1]);
    solid.dispose();
  };
  kit.at(side * 15.5, 0.05, -26.6, 0, () => {
    standing(0, 0, 12.4, STONE);
    standing(0.09, 0, PORCH.foot, DARK_STONE);
    standing(0.1, 5.36, 0.24, tinted(STONE, 1.08));
    standing(0.24, 12.4, 0.34, tinted(STONE, 1.08));
    kit.at(side * FACE.x, 0, FACE.z, (side * Math.PI) / 4, () => {
      for (const [y, tall] of [
        [1.2, 3.7],
        [6.3, 4],
      ]) {
        const wide = 2.5;
        kit.box('trim', tinted(STONE, 1.08), [0, y - 0.28, 0.1], [wide + 0.9, 0.24, 0.36]);
        kit.box('trim', tinted(STONE, 1.08), [0, y + tall, 0.08], [wide + 0.7, 0.3, 0.3]);
        for (const edge of [-1, 1])
          kit.box('trim', tinted(STONE, 1.04), [edge * (wide / 2 + 0.14), y - 0.04, 0.05], [0.28, tall + 0.04, 0.2]);
        const room = [FACE.wide, tall + 0.6, 6, y < 2 ? 1.2 : 0.6] as const;
        const part = strip(picture, y < 2 ? 0.06 : 0.6, y < 2 ? 0.27 : 0.81);
        behindGlass(kit, part, [0, y, 0.03], [wide, tall], { room, panes: [3, 4], bars: BRONZE });
      }
    });
  });
}

/** Twelve limestone columns and the long name over them, in front of London's two arches. */
export function colonnade(kit: StreetKit, name: UvRect, hall: UvRect) {
  const { columns: z, face } = PORCH;
  const back = -27.6;
  for (let i = 0; i < 3; i++) {
    const front = -23.42 - i * 0.34;
    kit.box(
      'trim',
      tinted(DARK_STONE, 0.86 + i * 0.1),
      [0, 0.05 + i * 0.19, (front + back) / 2],
      [23.4 + i * 1.9, 0.19, front - back]
    );
  }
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
  corner(kit, -1, hall);
  corner(kit, 1, hall);
}
