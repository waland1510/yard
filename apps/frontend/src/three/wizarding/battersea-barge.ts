import { CONE, DRUM, FINE_RING } from '../front-shapes';
import { type Hull, hull } from '../river-craft';
import { DOME, lit, type Point, type StreetKit, tinted } from '../street-kit';

const BARGE: Hull = { beam: 1.75, stern: -5.6, bow: 5.6, keel: -0.3, deck: 1.05, sheer: 0.9 };
const [OAK, IRON, BRASS] = [0x6b4730, 0x35303c, 0xc9963f];

function barrel(kit: StreetKit, [x, y, z]: Point, colour: number) {
  kit.shape(DRUM, 'solid', 0x8a5c38, [x, y, z], [0.36, 0.95, 0.36]);
  for (const up of [0.18, 0.7]) kit.shape(DRUM, 'solid', IRON, [x, y + up, z], [0.385, 0.09, 0.385]);
  kit.shape(DOME, 'glow', lit(colour, 1.4), [x, y + 0.92, z], [0.32, 0.18, 0.32]);
}

function vat(kit: StreetKit, z: number, size: number, colour: number) {
  kit.ball('solid', IRON, [0, 1.1 + size * 0.8, z], [size, size * 0.86, size]);
  kit.shape(FINE_RING, 'solid', BRASS, [0, 1.1 + size * 1.45, z], [size * 0.78, size * 0.78, 1], [Math.PI / 2, 0, 0]);
  kit.shape(DOME, 'glow', lit(colour, 1.5), [0, 1.1 + size * 1.42, z], [size * 0.74, size * 0.36, size * 0.74]);
  for (let i = 0; i < 4; i++)
    kit.ball(
      'glow',
      lit(colour, 1.7),
      [Math.sin(i * 2.1) * size * 0.45, 1.1 + size * 1.72, z + Math.cos(i * 2.1) * size * 0.45],
      [0.2, 0.2, 0.2]
    );
}

function cabin(kit: StreetKit) {
  kit.slab('solid', 0x7a5136, [0, 2, -3.8], [2.3, 1.9, 2.4], [0, 0, 0.03]);
  for (const side of [-1, 1]) {
    kit.slab('solid', 0x3b3450, [side * 0.72, 3.35, -3.8], [1.85, 0.13, 2.9], [0, 0, side * -0.72]);
    for (const z of [-4.35, -3.25]) {
      kit.slab('solid', 0x3a271c, [side * 1.16, 2.15, z], [0.06, 0.86, 0.72]);
      kit.slab('glow', lit(0xffb95e, 1.7), [side * 1.2, 2.15, z], [0.05, 0.68, 0.54]);
      kit.slab('solid', 0x3a271c, [side * 1.23, 2.15, z], [0.04, 0.68, 0.06]);
    }
  }
  kit.slab('solid', 0x7a5136, [0, 3.2, -2.66], [1.2, 0.9, 0.1], [0, 0, Math.PI / 4]);
  kit.rod('solid', IRON, [0.4, 3.4, -4.4], [0.5, 4.25, -4.5], 0.12);
  kit.shape(CONE, 'solid', IRON, [0.5, 4.3, -4.5], [0.26, 0.24, 0.26]);
}

function bargeman(kit: StreetKit) {
  const [z, robe] = [4, 0x2c2745];
  kit.shape(CONE, 'solid', robe, [0, 1.5, z], [0.46, 1.6, 0.46]);
  kit.ball('solid', 0xdcb092, [0, 2.85, z], [0.19, 0.22, 0.19]);
  kit.ball('solid', 0xd8d4da, [0, 2.62, z + 0.12], [0.2, 0.34, 0.14]);
  kit.shape(CONE, 'solid', robe, [0, 2.98, z], [0.42, 0.07, 0.42]);
  kit.shape(CONE, 'solid', robe, [0, 3, z], [0.24, 0.85, 0.24], [-0.22, 0, 0.12]);
  kit.rod('solid', robe, [0, 2.4, z], [0.72, 2.25, z + 0.3], 0.11);
  kit.rod('solid', 0x8f6a44, [0.95, 0.1, z - 1.4], [0.62, 4.2, z + 1.2], 0.06);
}

/** It lies along z with its bow at +z and its waterline at y = 0. */
export function potionBarge(kit: StreetKit, brews: readonly number[]) {
  hull(
    kit,
    BARGE,
    [
      { to: 0.4, paint: tinted(OAK, 0.6) },
      { to: 0.86, paint: OAK },
      { to: 1, paint: 0x8a3a44 },
    ],
    0x5a3f2c
  );
  cabin(kit);
  vat(kit, 0.6, 1.15, brews[1]);
  barrel(kit, [-0.75, 1.1, -1.5], brews[0]);
  barrel(kit, [0.75, 1.1, -1.5], brews[2]);
  barrel(kit, [0.8, 1.1, 2.4], brews[3]);
  barrel(kit, [-0.7, 1.1, 2.6], brews[2]);
  bargeman(kit);
  kit.rod('solid', 0x3a2a1c, [0, 1.6, 5.3], [0, 3.4, 5.9], 0.05);
  kit.ball('glow', lit(0xffbe62, 3), [0, 3.1, 6.05], [0.17, 0.25, 0.17]);
  kit.shape(CONE, 'solid', 0x241d22, [0, 3.32, 6.05], [0.26, 0.24, 0.26]);
  kit.ball('solid', 0x121016, [0.2, 3.95, -3.2], [0.16, 0.24, 0.26]);
  kit.ball('solid', 0x121016, [0.2, 4.22, -3], [0.14, 0.13, 0.13]);
  for (const side of [-1, 1]) {
    kit.shape(CONE, 'solid', 0x121016, [0.2 + side * 0.08, 4.3, -3], [0.05, 0.13, 0.05]);
    kit.ball('glow', lit(0xe8e04a, 2), [0.33, 4.24, -3 + side * 0.06], [0.03, 0.03, 0.025]);
  }
}
