import * as THREE from 'three';
import { CONE, DRUM } from '../front-shapes';
import { DOME, lit, type Point, type StreetKit, tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { condo, condoPicture, crane, DARK, hoarding, raccoon } from './pieces';
import { notice, shopBoard } from './signs';
import { raze } from './tower-hill-raze';

const LOG = 0x9a7a58;
const SHINGLE = 0x5c4a3c;
const TURF = 0x4f6b3f;
const COAT = 0xc62f2a;
const [BERM, WALL] = [1.5, -24.4];
const SIDES = [-1, 1] as const;
const HIP = new THREE.CylinderGeometry(0.16, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);

function log(kit: StreetKit, [x, y, z]: Point, radius: number, height: number) {
  const tone = tinted(LOG, 0.82 + kit.extra() * 0.3);
  kit.rod('solid', tone, [x, y, z], [x, y + height, z], radius);
  kit.shape(CONE, 'solid', tinted(LOG, 1.25), [x, y + height, z], [radius, radius * 2.4, radius]);
}

function palisade(kit: StreetKit, side: number) {
  const step = kit.fine ? 0.36 : 0.5;
  kit.sheet('solid', tinted(TURF, 0.8), [side * 20.5 - 16.5, 0, -21.6], [33, 0, 0], [0, BERM, -2.2], TURF);
  kit.box('solid', TURF, [side * 20.5, 0, -30.8], [33, BERM, 14]);
  for (let x = 4.2; x < 37; x += step) {
    const lift = Math.sin(x * 7.3) * 0.16;
    log(kit, [side * x, BERM - 0.1, WALL], step * 0.52, 3.1 + lift);
  }
  for (const y of [0.9, 2.3])
    kit.box('solid', tinted(LOG, 0.7), [side * 20.5, BERM + y, WALL + step * 0.52], [32.8, 0.16, 0.08]);
}

function blockhouse(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  const courses = (at: number, high: number, wide: number, deep: number) => {
    const count = kit.fine ? Math.round(high / 0.4) : 4;
    for (let i = 0; i < count; i++)
      kit.box(
        'solid',
        tinted(LOG, 0.92 + (i % 2) * 0.2),
        [0, at + (i / count) * high, 0],
        [wide + (i % 2) * 0.08, (high / count) * 0.94, deep + (i % 2) * 0.08]
      );
  };
  kit.at(x, y, z, yaw, () => {
    kit.box('solid', DARK, [0, 0, 0], [6.8, 6.3, 6.8]);
    courses(0, 3.2, 7, 7);
    courses(3.3, 3, 8.6, 8.6);
    kit.shape(HIP, 'solid', SHINGLE, [0, 6.3, 0], [9.6, 2.9, 9.6]);
    kit.box('solid', 0x8f5a44, [0, 8.6, 0], [1, 1.5, 1]);
    for (const at of [-3, -1, 1, 3]) {
      kit.sheet('glow', lit(0xffb868, 1.1), [at - 0.38, 4.5, 4.38], [0.76, 0, 0], [0, 0.5, 0]);
      kit.sheet(
        'glow',
        lit(0xffb868, 1.1),
        [-side(x) * 4.38, 4.5, at - 0.38 * side(x)],
        [0, 0, 0.76 * side(x)],
        [0, 0.5, 0]
      );
    }
    kit.sheet('glow', lit(0xffa850, 0.7), [-0.6, 0.1, 3.6], [1.2, 0, 0], [0, 2.2, 0]);
  });
}

const side = (x: number) => (x < 0 ? -1 : 1);

function cannon(kit: StreetKit, [x, y, z]: Point, yaw: number, rise: number) {
  kit.at(x, y, z, yaw, () => {
    for (const wheel of SIDES) {
      kit.rod('solid', 0x6a4a34, [0, 0.62, wheel * 0.62], [0, 0.62, wheel * 0.72], 0.62);
      kit.rod('solid', 0xb9925c, [0, 0.62, wheel * 0.6], [0, 0.62, wheel * 0.74], 0.44);
      kit.rod('solid', DARK, [0, 0.62, wheel * 0.58], [0, 0.62, wheel * 0.78], 0.13);
    }
    kit.rod('solid', 0x6a4a34, [0, 0.7, 0], [-1.9, 0.08, 0], 0.17);
    const [run, lift] = [Math.cos(rise), Math.sin(rise)];
    kit.rod('solid', 0x56626b, [-0.9 * run, 1 - 0.9 * lift, 0], [0.7 * run, 1 + 0.7 * lift, 0], 0.27);
    kit.rod('solid', 0x66727c, [0.6 * run, 1 + 0.6 * lift, 0], [1.9 * run, 1 + 1.9 * lift, 0], 0.2);
    kit.ball('solid', 0x56626b, [-0.95 * run, 1 - 0.95 * lift, 0], [0.26, 0.26, 0.26]);
  });
}

function sentry(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  raccoon(kit, [x, y, z], { size: 1.5, yaw });
  kit.at(x, y, z, yaw, () => {
    kit.ball('solid', COAT, [0, 0.42, -0.01], [0.37, 0.42, 0.32]);
    for (const way of SIDES) kit.rod('solid', 0xf4f0e4, [way * 0.2, 0.74, 0.2], [-way * 0.16, 0.24, 0.31], 0.035);
    kit.shape(DRUM, 'solid', DARK, [0, 1.12, 0.04], [0.2, 0.34, 0.2]);
    kit.shape(DOME, 'solid', DARK, [0, 1.46, 0.04], [0.2, 0.05, 0.2]);
    kit.ball('solid', 0xe8b84a, [0, 1.28, 0.24], [0.07, 0.08, 0.03]);
    kit.ball('solid', COAT, [0, 1.56, 0.14], [0.06, 0.14, 0.06]);
    kit.rod('solid', 0xb9925c, [0.42, 0, 0.12], [0.42, 1.5, 0.12], 0.03);
    kit.shape(CONE, 'solid', 0xd9b35c, [0.42, 1.95, 0.12], [0.16, -0.5, 0.1]);
  });
}

function gate(kit: StreetKit, name: Parameters<StreetKit['pane']>[0]) {
  for (const way of SIDES) {
    for (const x of [3.05, 3.65]) log(kit, [way * x, 0, WALL + 0.2], 0.34, 7.6);
    kit.at(way * 2.75, 0, WALL + 0.3, way * 1.15, () => {
      for (let i = 0; i < 6; i++) log(kit, [-way * (0.2 + i * 0.4), 0.1, 0], 0.2, 3.4 - i * 0.12);
      kit.rod('solid', DARK, [0, 1.2, 0.2], [-way * 2.3, 1.2, 0.2], 0.06);
      kit.rod('solid', DARK, [0, 2.8, 0.2], [-way * 2.3, 2.8, 0.2], 0.06);
    });
  }
  for (const y of [4.5, 6.9]) kit.rod('solid', LOG, [-4.3, y, WALL + 0.45], [4.3, y, WALL + 0.45], 0.2);
  kit.slab('solid', DARK, [0, 5.7, WALL + 0.62], [7.3, 2.1, 0.1]);
  kit.pane(name, 0, 4.72, WALL + 0.69, 7.1, 1.96);
}

export const towerHill: Restyle = {
  without: ['gate-name', 'raven'],
  atlas: [1024, 512],
  add: ({ kit, atlas, london }) => {
    raze(london, ({ z }, part) => z < -17.5 && z > -58 && part !== 'rolling-fog');
    const glass = atlas.cell('condo', 160, 320, condoPicture);
    const name = atlas.cell('fort', 460, 128, (ctx, glow, w, h) => {
      shopBoard('FORT YORK', '#3a2618', '#ffe2a5', 0.8)(ctx, glow, w, h * 0.58);
      for (const layer of [ctx, glow]) layer.translate(0, h * 0.58);
      shopBoard('UNDER SIEGE SINCE 1813', '#b3262a', '#fff6e0', 0.6)(ctx, glow, w, h * 0.42);
    });
    const sales = atlas.cell(
      'sales',
      340,
      200,
      notice({ title: 'NOW SELLING', lines: ['FORT CONDOS', 'CANNON VIEW', 'FROM $1.9M'], band: '#e4572e' })
    );

    for (const way of SIDES) palisade(kit, way);
    gate(kit, name);
    blockhouse(kit, [-12.6, BERM, -30.4], 0.2);
    blockhouse(kit, [13, BERM, -30.4], -0.2);
    cannon(kit, [-12.4, BERM, -23.1], 0.3, 0.3);
    cannon(kit, [11.4, BERM, -23.1], Math.PI - 0.3, 0.3);

    condo(kit, glass, [13, 9.6, -30.4], [6.4, 30, 6.4]);
    for (const [x, z, w, h] of [
      [-0.5, -46, 12, 42],
      [-13.6, -49, 9, 33],
      [-24, -46, 9, 19],
      [-37, -47, 11, 38],
      [27.5, -47, 10, 48],
      [39.5, -43, 9, 30],
    ])
      condo(kit, glass, [x, 0, z], [w, h, 9]);
    kit.sheet('glow', lit(0xffd9a0, 0.9), [-5, 0.1, -41.3], [10, 0, 0], [0, 3.6, 0]);
    for (const x of [-3, -1, 1, 3]) kit.box('solid', DARK, [x, 0.1, -41.2], [0.14, 3.6, 0.1]);
    crane(kit, [-18.8, 0, -45], 40, 0.5);

    kit.at(18.6, BERM, -22.8, -0.55, () => {
      hoarding(kit, [0, 0, 0], 5.9, 3.7, 0x1c7a8c);
      kit.pane(sales, 0, 0.2, 0.06, 5.5, 3.24);
    });
    sentry(kit, [1.1, 0.18, -11], -0.12);
  },
};
