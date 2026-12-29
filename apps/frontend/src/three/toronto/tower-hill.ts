import * as THREE from 'three';
import { peg, WHOLE } from '../court-kit';
import { DISC } from '../front-shapes';
import { BALL, PEA } from '../goods-shapes';
import { LANDMARKS } from '../landmarks';
import type { Profile } from '../lathe';
import { limb } from '../stagecraft/bank-limb';
import { turned } from '../street-furniture';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import { through } from '../street-limits';
import type { Restyle } from '../world-set';
import { behindGlass, lobby } from './lobbies';
import { condo, condoPicture, crane, DARK, hoarding } from './pieces';
import { rocco } from './rocco';
import { notice, shopBoard } from './signs';
import { raze } from './tower-hill-raze';

const LOG = 0x9a7a58;
const SHINGLE = 0x5c4a3c;
const TURF = 0x4f6b3f;
const COAT = 0xc62f2a;
const [BERM, WALL] = [1.5, -24.4];
const SIDES = [-1, 1] as const;
const HIP = new THREE.CylinderGeometry(0.16, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);

const SHAFT = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0);
const TIP = new THREE.ConeGeometry(1, 1, 8, 1, true).translate(0, 0.5, 0);

function log(kit: StreetKit, [x, y, z]: Point, radius: number, height: number) {
  const tone = tinted(LOG, 0.82 + kit.extra() * 0.3);
  kit.shape(SHAFT, 'solid', tone, [x, y, z], [radius, height, radius]);
  kit.shape(TIP, 'solid', tinted(LOG, 1.25), [x, y + height, z], [radius, radius * 2.4, radius]);
}

function palisade(kit: StreetKit, side: number) {
  const step = kit.fine ? 0.36 : 0.5;
  kit.sheet('solid', tinted(TURF, 0.8), [side * 20.5 - 16.5, 0, -21.6], [33, 0, 0], [0, BERM, -2.2], TURF);
  kit.box('solid', TURF, [side * 20.5, 0, -30.8], [33, BERM, 14]);
  kit.at(side * 4, 0, -21.6, (-side * Math.PI) / 2, () =>
    kit.outline(
      'solid',
      tinted(TURF, 0.9),
      side < 0
        ? [
            [0, 0],
            [2.2, 0],
            [2.2, BERM],
          ]
        : [
            [0, 0],
            [-2.2, BERM],
            [-2.2, 0],
          ]
    )
  );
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

const [IRON, OAK] = [0x4d5860, 0x6a4a34];
const FELLOE: Profile = [
  [0.48, -0.05],
  [0.6, -0.05],
  [0.6, 0.05],
  [0.48, 0.05],
  [0.48, -0.05],
];
const TYRE: Profile = [
  [0.6, -0.056],
  [0.63, -0.056],
  [0.63, 0.056],
  [0.6, 0.056],
];
const NAVE: Profile = [
  [0, -0.13],
  [0.08, -0.13],
  [0.12, -0.05],
  [0.12, 0.05],
  [0.08, 0.13],
  [0, 0.13],
];
const BARREL: Profile = [
  [0, 0],
  [0.08, 0.05],
  [0.05, 0.12],
  [0.14, 0.16],
  [0.28, 0.24],
  [0.29, 0.36],
  [0.26, 0.4],
  [0.24, 1.06],
  [0.27, 1.1],
  [0.27, 1.2],
  [0.23, 1.24],
  [0.18, 2.5],
  [0.24, 2.62],
  [0.24, 2.72],
  [0.11, 2.74],
  [0.1, 2.4],
];

function cannon(kit: StreetKit, [x, y, z]: Point, yaw: number, rise: number) {
  const sides = kit.fine ? 24 : 12;
  kit.at(x, y, z, yaw, () => {
    for (const way of SIDES) {
      const along = way * 0.6;
      const upright: Point = [Math.PI / 2, 0, 0];
      kit.shape(turned('felloe', FELLOE, sides), 'solid', OAK, [0, 0.63, along], WHOLE, upright);
      kit.shape(turned('cannon tyre', TYRE, sides), 'solid', DARK, [0, 0.63, along], WHOLE, upright);
      kit.shape(turned('nave', NAVE, sides / 2), 'solid', 0xb9925c, [0, 0.63, along], WHOLE, upright);
      for (let i = 0; i < 10; i++) {
        const [dx, dy] = [Math.cos((i * Math.PI) / 5) * 0.52, Math.sin((i * Math.PI) / 5) * 0.52];
        kit.rod('solid', 0xb9925c, [0, 0.63, along], [dx, 0.63 + dy, along], 0.032);
      }
      kit.slab('solid', OAK, [-0.32, 0.82, way * 0.27], [1.5, 0.36, 0.1], [0, 0, 0.24]);
    }
    peg(kit, 'solid', DARK, [0, 0.63, -0.8], [0, 0.63, 0.8], 0.06);
    kit.slab('solid', OAK, [-1.35, 0.34, 0], [1.4, 0.22, 0.4], [0, 0, 0.4]);
    const [run, lift] = [Math.cos(rise), Math.sin(rise)];
    const barrel = turned('cannon barrel', BARREL, sides);
    kit.shape(barrel, 'solid', IRON, [-1.1 * run, 1.06 - 1.1 * lift, 0], WHOLE, [0, 0, rise - Math.PI / 2]);
    const bore: Point = [0, Math.PI / 2, rise];
    kit.shape(DISC, 'solid', 0x050607, [1.32 * run, 1.06 + 1.32 * lift, 0], [0.11, 0.11, 1], bore);
    peg(kit, 'solid', DARK, [0.12, 1.08, -0.36], [0.12, 1.08, 0.36], 0.06);
  });
}

const SHAKO: Profile = [
  [0.19, 0],
  [0.2, 0.06],
  [0.21, 0.36],
  [0.2, 0.4],
  [0, 0.41],
];
const BROOM: Profile = [
  [0, 0],
  [0.05, 0.02],
  [0.06, 0.12],
  [0.17, 0.5],
  [0.16, 0.54],
  [0, 0.52],
];

const BELTS = SIDES.map((way) =>
  limb(
    Array.from({ length: 9 }, (_, i) => {
      const turn = (i / 8) * Math.PI * 2;
      const [out, up] = [Math.sin(turn), Math.cos(turn)];
      const wide = Math.sqrt(1 - (up * 0.62) ** 2);
      return [way * up * 0.21 * wide, 0.45 + up * 0.26, out * 0.345 * wide, 0.034] as const;
    }),
    { sides: 5, steps: 18 }
  )
);

function sentry(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  rocco(kit, [x, y, z], { size: 1.5, yaw });
  kit.at(x, y, z, yaw, () => {
    const [round, cross] = kit.fine ? [BALL, 18] : [PEA, 8];
    kit.shape(round, 'solid', COAT, [0, 0.43, -0.01], [0.36, 0.42, 0.33]);
    for (const belt of BELTS) kit.shape(belt, 'solid', 0xf4f0e4, [0, 0, 0], WHOLE);
    kit.shape(turned('shako', SHAKO, cross), 'solid', DARK, [0, 1.06, 0.03], WHOLE);
    kit.shape(BALL, 'solid', DARK, [0, 1.09, 0.2], [0.16, 0.02, 0.11], [0.25, 0, 0]);
    kit.shape(PEA, 'solid', 0xe8b84a, [0, 1.28, 0.235], [0.065, 0.08, 0.03]);
    kit.shape(PEA, 'solid', COAT, [0, 1.54, 0.12], [0.055, 0.14, 0.055]);
    peg(kit, 'solid', 0xb9925c, [0.46, 0, 0.12], [0.46, 1.5, 0.12], 0.028);
    kit.shape(turned('broom', BROOM, cross), 'solid', 0xd9b35c, [0.46, 1.42, 0.12], [1, 1, 0.55]);
    peg(kit, 'solid', 0xb3262a, [0.46, 1.5, 0.12], [0.46, 1.54, 0.12], 0.07);
  });
}

function gate(kit: StreetKit, name: Parameters<StreetKit['pane']>[0]) {
  for (const way of SIDES) {
    for (const x of [3.05, 3.65]) log(kit, [way * x, 0, WALL + 0.2], 0.34, 7.6);
    kit.at(way * 2.75, 0, WALL + 0.3, way * 1.15, () => {
      for (let i = 0; i < 6; i++) log(kit, [-way * (0.2 + i * 0.4), 0.1, 0], 0.2, 3.4 - i * 0.12);
      for (const strap of [1.2, 2.8])
        for (const face of SIDES) kit.slab('solid', DARK, [-way * 1.2, strap, face * 0.2], [2.3, 0.13, 0.05]);
    });
  }
  for (const y of [4.5, 6.9]) peg(kit, 'solid', LOG, [-4.3, y, WALL + 0.45], [4.3, y, WALL + 0.45], 0.2);
  kit.slab('solid', DARK, [0, 5.7, WALL + 0.62], [7.3, 2.1, 0.1]);
  kit.pane(name, 0, 4.72, WALL + 0.69, 7.1, 1.96);
}

export const towerHill: Restyle = {
  without: ['gate-name', 'raven'],
  staging: { limits: [...(LANDMARKS['tower-hill'].limits ?? []), { line: through(-37.4, -4.1, -37.4, 4.1) }] },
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
    const hall = atlas.cell('lobby', 330, 126, lobby);
    kit.box('trim', DARK, [0, 0, -41.42], [12, 4.3, 0.16]);
    kit.at(0, 0, -41.3, 0, () =>
      behindGlass(kit, hall, [0, 0.12, 0], [11.4, 3.7], { room: [11.6, 3.8, 6, 0.02], panes: [6, 1] })
    );
    for (let i = 0; i <= 6; i++) kit.box('solid', DARK, [(i - 3) * 1.9, 0.02, -41.26], [0.12, 3.84, 0.1]);
    kit.box('solid', DARK, [0, 3.8, -41.1], [12, 0.3, 0.7]);
    crane(kit, [-18.8, 0, -45], 40, 0.5);

    kit.at(18.6, BERM, -22.8, -0.55, () => {
      hoarding(kit, [0, 0, 0], 5.9, 3.7, 0x1c7a8c);
      for (const x of [-2.7, -0.9, 0.9, 2.7]) kit.box('solid', 0x9a7248, [x, -BERM, -0.1], [0.14, BERM + 0.4, 0.12]);
      kit.pane(sales, 0, 0.2, 0.06, 5.5, 3.24);
    });
    sentry(kit, [1.1, 0.18, -11], -0.12);
  },
};
