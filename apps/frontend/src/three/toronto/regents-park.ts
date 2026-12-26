import * as THREE from 'three';
import { petals } from '../dream/holborn-drift';
import { isTimeFor, seasonNow } from '../foliage-season';
import { gateName } from '../stagecraft/regents-park-gate';
import type { Point, StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { postedSign, raccoon } from './pieces';
import { notice, shopBoard } from './signs';

const PAVEMENT = 0.07;
const [FUR, SHADE, SNOUT] = [0x9a6a3e, 0x7d5230, 0x4a3222];
const BLOSSOM = [0xffd9e6, 0xffc4d8, 0xfff0f4, 0xffb3cd];
const hsl = { h: 0, s: 0, l: 0 };

function blossom(colour: THREE.Color, strength: number) {
  colour.getHSL(hsl, THREE.SRGBColorSpace);
  if (hsl.h > 0.16 && hsl.h < 0.8) return;
  colour.setHSL(0.92, 0.7, 0.76 + hsl.l * 0.2, THREE.SRGBColorSpace).multiplyScalar(strength);
}

/** The plain tier's crowns are nameless repeats of one shape. */
function plainBlossom(london: THREE.Group) {
  const colour = new THREE.Color();
  london.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh) || !part.instanceColor) return;
    if (!(part.geometry instanceof THREE.DodecahedronGeometry)) return;
    for (let i = 0; i < part.count; i++) {
      part.getColorAt(i, colour);
      blossom(colour, 1.1);
      part.setColorAt(i, colour);
    }
  });
}

/** Faces +z and stands 0.8 m tall when `size` is 1. */
function capybara(kit: StreetKit, [x, y, z]: Point, size: number, yaw: number, twig = false) {
  const s = size;
  kit.at(x, y, z, yaw, () => {
    kit.ball('solid', FUR, [0, 0.44 * s, -0.02 * s], [0.25 * s, 0.25 * s, 0.46 * s]);
    kit.ball('solid', SHADE, [0, 0.46 * s, -0.26 * s], [0.26 * s, 0.27 * s, 0.28 * s]);
    kit.ball('solid', FUR, [0, 0.58 * s, 0.32 * s], [0.17 * s, 0.2 * s, 0.22 * s]);
    kit.ball('solid', FUR, [0, 0.69 * s, 0.5 * s], [0.145 * s, 0.14 * s, 0.21 * s]);
    kit.slab('solid', FUR, [0, 0.67 * s, 0.63 * s], [0.21 * s, 0.2 * s, 0.17 * s], [0.12, 0, 0]);
    kit.slab('solid', SNOUT, [0, 0.72 * s, 0.722 * s], [0.17 * s, 0.09 * s, 0.02 * s], [0.12, 0, 0]);
    for (const side of [-1, 1]) {
      kit.ball('solid', SNOUT, [side * 0.12 * s, 0.82 * s, 0.38 * s], [0.045 * s, 0.05 * s, 0.03 * s]);
      kit.ball('solid', 0x14100d, [side * 0.135 * s, 0.75 * s, 0.52 * s], [0.02 * s, 0.025 * s, 0.03 * s]);
      for (const [step, back] of [
        [side * 0.09, -0.3],
        [side * -0.09, 0.24],
      ])
        kit.rod(
          'solid',
          SNOUT,
          [side * 0.14 * s, 0, (back + step) * s],
          [side * 0.14 * s, 0.32 * s, back * s],
          0.055 * s
        );
    }
    if (!twig) return;
    kit.rod('solid', 0x5a4036, [-0.34 * s, 0.6 * s, 0.7 * s], [0.36 * s, 0.66 * s, 0.7 * s], 0.014 * s);
    for (let i = 0; i < 9; i++)
      kit.bud(
        'solid',
        BLOSSOM[i % 4],
        [(i < 5 ? 0.18 + i * 0.06 : -0.4 + i * 0.03) * s, (0.65 + (i % 3) * 0.05) * s, (0.7 + (i % 2) * 0.05) * s],
        0.05 * s,
        i
      );
  });
}

export const regentsPark: Restyle = {
  without: ['park-name'],
  atlas: [1024, 512],
  paint: (colour, { name, ground }) => {
    if (name === 'grove-leaves' && !ground && !seasonNow()) blossom(colour, 1.9);
  },
  add: ({ kit, atlas, group, london, fine, onTick }) => {
    if (!fine && !seasonNow()) plainBlossom(london);
    gateName(kit, atlas.cell('name', 1010, 124, shopBoard('H I G H   P A R K', '#1c4a35', '#ffeec4', 0.4)));
    const bloom = atlas.cell(
      'bloom',
      420,
      240,
      notice({ title: 'PEAK BLOOM', lines: ['WAS', 'YESTERDAY'], band: '#d2447a', ink: '#3a1626' })
    );
    const wanted = atlas.cell(
      'wanted',
      360,
      240,
      notice({ title: 'ESCAPED', lines: ['2 CAPYBARAS', 'NO HURRY'], band: '#1f5d42' })
    );
    postedSign(kit, bloom, [-2.55, PAVEMENT, -8.5], [2.2, 1.26], 0.95, 0.2);
    postedSign(kit, wanted, [5.15, PAVEMENT, -9.1], [1.65, 1.1], 1.05, -0.2);

    capybara(kit, [1.35, PAVEMENT, -8.7], 1.35, -1.1, true);
    capybara(kit, [2.95, PAVEMENT, -9.2], 1.2, -1.35);
    raccoon(kit, [-6.15, 0.62, -7.95], { size: 1.05, yaw: 0.45 });
    if (isTimeFor('spring'))
      onTick(petals(group, { seed: 416, count: fine ? 90 : 36, centre: [0, 0.1, -12], size: [20, 9, 11] }));
  },
};
