import * as THREE from 'three';
import { guestOf, MANNERS, type Manner, overTable, SERVES, WAITER } from './dining-guests';
import { DISC } from './front-shapes';
import { chequers } from './hall-floor';
import type { HallLight, Lamplight } from './hall-light';
import type { UvRect } from './mesh-batch';
import { INDOORS, type SetKit } from './set-kit';
import { DOME, type Point, type Shade, type StreetKit } from './street-kit';

const DIM = 0.6;
const tone = (r: number, g: number, b: number) => new THREE.Color(r, g, b).multiplyScalar(DIM);
const FLOOR = 0.1;
const TOP = 0.745;
const [LINEN, SCARLET, WOOD, BAMBOO, CHINA] = [0xf4ead6, 0x9c1a1c, 0x4a2417, 0xc79a5c, 0xf2ece0];
const TILES = [tone(0.17, 0.075, 0.05), tone(0.29, 0.14, 0.085)];

const FLAT: Point = [-Math.PI / 2, 0, 0];
const HEAP = new THREE.SphereGeometry(1, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2);
const BUN = new THREE.SphereGeometry(1, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2);
const PLATE = new THREE.CircleGeometry(1, 10);
const POT = new THREE.SphereGeometry(1, 8, 5);
const BOWL = new THREE.CylinderGeometry(1, 0.62, 1, 9).translate(0, 0.5, 0);
const BASKET = new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0);
const BLOCK = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const LEG = new THREE.CylinderGeometry(0.62, 0.62, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const FIN = new THREE.CircleGeometry(1, 3);

function drape(flare: number, folds: number) {
  const around = folds * 2;
  const rows = [
    { r: 1, y: 0 },
    { r: 1.03, y: -0.06 },
    { r: 1.03 + flare, y: -1 },
  ];
  const cloth = new THREE.CylinderGeometry(1, 1, 1, around, rows.length - 1, true);
  const { position } = cloth.attributes;
  rows.forEach(({ r, y }, row) => {
    for (let i = 0; i <= around; i++) {
      const angle = (i / around) * Math.PI * 2;
      const out = r + (row > 1 && i % 2 ? flare * 0.9 : 0);
      position.setXYZ(row * (around + 1) + i, Math.sin(angle) * out, y, Math.cos(angle) * out);
    }
  });
  cloth.computeVertexNormals();
  return cloth;
}

const OVERLAY = drape(0.05, 8);
const UNDERCLOTH = drape(0.09, 6);

function chair(kit: StreetKit, [x, z]: readonly [number, number], yaw: number) {
  kit.at(x, FLOOR, z, yaw, () => {
    kit.shape(BLOCK, 'solid', SCARLET, [0, 0.42, 0.02], [0.42, 0.05, 0.42]);
    kit.shape(BLOCK, 'solid', WOOD, [0, 0.74, -0.2], [0.4, 0.2, 0.03]);
    for (const dx of [-0.19, 0.19]) {
      kit.shape(LEG, 'solid', WOOD, [dx, 0, -0.2], [0.04, 0.94, 0.04]);
      kit.shape(LEG, 'solid', WOOD, [dx, 0, 0.2], [0.04, 0.42, 0.04]);
    }
  });
}

function laidTable(kit: StreetKit, x: number, z: number, r: number) {
  const lay = (source: THREE.BufferGeometry, colour: Shade, at: Point, size: Point, tilt?: Point) =>
    kit.shape(source, 'solid', colour, at, size, tilt);
  lay(UNDERCLOTH, SCARLET, [x, TOP - 0.01, z], [r * 0.96, TOP - 0.01 - FLOOR, r * 0.96]);
  lay(OVERLAY, LINEN, [x, TOP, z], [r, 0.24, r]);
  lay(DISC, LINEN, [x, TOP, z], [r, r, 1], FLAT);
  lay(BASKET, 0x6b3a22, [x, TOP, z], [r * 0.46, 0.022, r * 0.46]);
  const turn = kit.extra() * 6;
  const dishes = [0x9a3a16, 0x5d7a2a, 0xe8c25a, 0xc4622a];
  for (let i = 0; i < 4; i++) {
    const angle = turn + (i * Math.PI) / 2;
    const [px, pz] = [x + Math.cos(angle) * r * 0.27, z + Math.sin(angle) * r * 0.27];
    if (i !== 1) {
      lay(PLATE, CHINA, [px, TOP + 0.03, pz], [0.105, 0.105, 1], FLAT);
      lay(HEAP, dishes[i], [px, TOP + 0.03, pz], [0.078, 0.05, 0.078]);
      continue;
    }
    for (const level of [0, 1]) lay(BASKET, BAMBOO, [px, TOP + 0.024 + level * 0.052, pz], [0.088, 0.046, 0.088]);
    for (const [dx, dz] of [
      [-0.035, 0.02],
      [0.035, 0.022],
      [0, -0.036],
    ])
      lay(BUN, 0xf6ecd8, [px + dx, TOP + 0.118, pz + dz], [0.03, 0.03, 0.03]);
  }
  lay(POT, 0x2f5f78, [x, TOP + 0.09, z], [0.066, 0.07, 0.066]);
  lay(BUN, 0x2f5f78, [x, TOP + 0.145, z], [0.03, 0.03, 0.03]);
}

function place(kit: StreetKit, manner: Manner, [x, z]: readonly [number, number], yaw: number) {
  kit.at(x, 0, z, yaw, () => {
    const [bowl, cup]: readonly Point[] = [
      manner === 'eats' ? [0.1, TOP + 0.045, 0.43] : [0, TOP, 0.42],
      manner === 'drinks' ? [-0.035, 1.12, 0.33] : [0.17, TOP, 0.47],
    ];
    kit.shape(BOWL, 'solid', CHINA, bowl, [0.058, 0.045, 0.058]);
    kit.shape(BOWL, 'solid', CHINA, cup, [0.032, 0.055, 0.032]);
    if (manner !== 'eats') return;
    for (const dx of [-0.012, 0.012])
      kit.rod('solid', 0xb8683a, [-0.12 + dx, 1.21, 0.42], [-0.02 + dx * 0.4, 1.235, 0.27], 0.0045);
  });
}

const roundTables = (tables: readonly Point[]) => (x: number, z: number) => {
  let light = 0.62;
  for (const [tx, , tz] of tables) {
    const far = Math.hypot(x - tx, z - tz);
    light += 0.75 * Math.exp(-(((far - 0.95) / 0.5) ** 2)) - 0.5 * Math.exp(-((far / 0.72) ** 2));
  }
  return Math.max(0.14, light);
};

function fishTank(kit: StreetKit, x: number, z: number) {
  const [w, h, d, y] = [1.24, 0.66, 0.36, 1.02];
  const cabinet = tone(0.12, 0.035, 0.025);
  kit.sheet(INDOORS, tone(0.05, 0.018, 0.014), [x - w / 2 - 0.05, FLOOR, z], [w + 0.1, 0, 0], [0, y, 0], cabinet);
  for (const side of [-1, 1]) {
    const from = side < 0 ? z - d : z;
    const run = side < 0 ? d : -d;
    const at = x + side * (w / 2 + 0.05);
    kit.sheet(INDOORS, tone(0.03, 0.012, 0.01), [at, FLOOR, from], [0, 0, run], [0, y, 0], tone(0.08, 0.03, 0.02));
    const pane = x + (side * w) / 2;
    const water = tone(0.16, 0.6, 0.6);
    kit.sheet(INDOORS, tone(0.04, 0.2, 0.24), [pane, FLOOR + y, from], [0, 0, run], [0, h, 0], water);
  }
  kit.sheet(INDOORS, cabinet, [x - w / 2 - 0.05, FLOOR + y, z], [w + 0.1, 0, 0], [0, 0, -d]);
  kit.sheet(INDOORS, tone(0.05, 0.26, 0.3), [x - w / 2, FLOOR + y, z], [w, 0, 0], [0, h, 0], tone(0.24, 0.8, 0.76));
  const [low, lid] = [FLOOR + y, FLOOR + y + h];
  for (const [px, py, pw, ph] of [
    [x, low, w + 0.06, 0.05],
    [x, lid, w + 0.06, 0.07],
    [x - w / 2 - 0.01, low, 0.03, h],
    [x + w / 2 + 0.01, low, 0.03, h],
  ])
    kit.sheet(INDOORS, tone(0.02, 0.014, 0.014), [px - pw / 2, py, z + 0.012], [pw, 0, 0], [0, ph, 0]);
  for (let i = 0; i < 7; i++) {
    const [fx, fy] = [x + (kit.extra() - 0.5) * w * 0.78, low + 0.16 + kit.extra() * (h - 0.28)];
    const way = kit.extra() > 0.5 ? 1 : -1;
    const gold = tone(1, 0.3 + kit.extra() * 0.25, 0.06);
    kit.shape(DISC, INDOORS, gold, [fx, fy, z + 0.006], [0.062, 0.028, 1]);
    kit.shape(FIN, INDOORS, gold, [fx - way * 0.075, fy, z + 0.006], [0.032 * way, 0.036, 1]);
  }
  for (let i = 0; i < 5; i++) {
    const px = x - w * 0.42 + (i / 4) * w * 0.84;
    const tall = 0.16 + ((i * 7) % 4) * 0.06;
    kit.sheet(
      INDOORS,
      tone(0.03, 0.16, 0.06),
      [px, low + 0.04, z + 0.004],
      [0.05, 0, 0],
      [0.03, tall, 0],
      tone(0.1, 0.42, 0.14)
    );
  }
}

function serve(kit: StreetKit, { room, people }: Lamplight, light: HallLight, [x, z]: readonly [number, number]) {
  const yaw = -1.9;
  people.add(kit, light, WAITER, SERVES, [x, FLOOR, z], yaw);
  room.draw(kit, light, (own) =>
    own.at(x, 1.13, z, yaw, () => {
      own.shape(BASKET, 'solid', 0x2a1512, [0, 0, 0.42], [0.24, 0.018, 0.24]);
      for (const level of [0, 1, 2])
        own.shape(BASKET, 'solid', BAMBOO, [0, 0.02 + level * 0.056, 0.42], [0.11, 0.05, 0.11]);
    })
  );
}

const SIDE: readonly Manner[] = ['talks', 'eats', 'listens'];
const BACK: readonly (readonly [Manner, Manner])[] = [
  ['listens', 'eats'],
  ['drinks', 'talks'],
  ['eats', 'listens'],
];

export interface Dining {
  x: number;
  w: number;
  foot: number;
  top: number;
  fortune: UvRect;
}

export function diningRoom({ kit, glaze }: SetKit, lamplight: Lamplight, { x, w, foot, top, fortune }: Dining) {
  const deep = 3.6;
  const [left, right, high] = [x - w / 2 - 0.25, x + w / 2 + 0.25, 3.04];
  const [dado, wall, head] = [tone(0.24, 0.045, 0.03), tone(0.5, 0.27, 0.12), tone(0.95, 0.6, 0.3)];
  const wide = right - left;
  const tables = Math.max(1, Math.round(w / 1.9));
  const spots = Array.from(
    { length: tables },
    (_, i): Point => [x + ((i + 0.5) / tables - 0.5) * w * 0.94, 2.13, -1.15 - (i % 2) * 0.62]
  );
  chequers(kit, INDOORS, { from: [left, FLOOR, 0], wide, deep, tile: 0.44, colours: TILES, light: roundTables(spots) });
  kit.sheet(INDOORS, dado, [left, FLOOR, -deep], [wide, 0, 0], [0, 1, 0], tone(0.36, 0.07, 0.04));
  kit.sheet(INDOORS, wall, [left, 1.1, -deep], [wide, 0, 0], [0, high - 1.1, 0], head);
  kit.sheet(INDOORS, tone(0.62, 0.4, 0.14), [left, 1.08, -deep + 0.01], [wide, 0, 0], [0, 0.06, 0]);
  for (const side of [-1, 1]) {
    const run = side < 0 ? -deep : deep;
    const from = side < 0 ? 0 : -deep;
    const at = side < 0 ? left : right;
    kit.sheet(INDOORS, dado, [at, FLOOR, from], [0, 0, run], [0, 1, 0]);
    kit.sheet(INDOORS, tone(0.4, 0.21, 0.1), [at, 1.1, from], [0, 0, run], [0, high - 1.1, 0], tone(0.78, 0.48, 0.24));
    kit.sheet(INDOORS, tone(0.5, 0.32, 0.11), [at - side * 0.01, 1.08, from], [0, 0, run], [0, 0.06, 0]);
  }
  kit.sheet(INDOORS, tone(0.34, 0.2, 0.12), [left, high, -deep], [wide, 0, 0], [0, 0, deep], tone(0.16, 0.08, 0.05));

  const mark = x + (kit.extra() - 0.5) * w * 0.4;
  for (const [r, colour, out] of [
    [0.52, tone(0.9, 0.62, 0.2), 0.03],
    [0.46, tone(0.42, 0.05, 0.035), 0.04],
    [0.38, tone(0.9, 0.62, 0.2), 0.05],
    [0.36, tone(0.3, 0.03, 0.025), 0.06],
  ] as const)
    kit.shape(DISC, INDOORS, colour, [mark, 2, -deep + out], [r, r, 1]);
  kit.sheet('pane', 0xffffff, [mark, 1.74, -deep + 0.07], [0.26, 0.26, 0], [-0.26, 0.26, 0], 0xffffff, fortune);
  if (w > 3) fishTank(kit, x + (mark < x ? 1 : -1) * w * 0.31, -deep + 0.42);

  const first = Math.floor(kit.extra() * 12);
  spots.forEach((lamp, i) => {
    const [at, , z] = lamp;
    const r = 0.56;
    const far = r + 0.26;
    const seats: (readonly [readonly [number, number], number, Manner])[] = [
      [[at - 0.34, z - far + 0.06], 0.42, BACK[i % 3][0]],
      [[at + 0.36, z - far + 0.08], -0.42, BACK[i % 3][1]],
    ];
    const side = i % 2 ? 1 : -1;
    if (i !== 1) seats.push([[at + side * far, z + 0.12], (-side * Math.PI) / 2 - side * 0.1, SIDE[i % 3]]);
    const light = overTable(lamp);
    lamplight.room.draw(kit, light, (own) => {
      laidTable(own, at, z, r);
      for (const [spot, yaw, manner] of seats) {
        chair(own, spot, yaw);
        place(own, manner, spot, yaw);
      }
    });
    seats.forEach(([[sx, sz], yaw, manner], seat) => {
      lamplight.people.add(kit, light, guestOf(first, i * 3 + seat), MANNERS[manner], [sx, FLOOR, sz], yaw);
    });
    if (i === 1) serve(kit, lamplight, light, [at + far + 0.1, z + 0.1]);
    kit.sheet(INDOORS, tone(0.03, 0.02, 0.02), [at - 0.008, 2.3, z], [0.016, 0, 0], [0, high - 2.3, 0]);
    kit.shape(DOME, INDOORS, tone(2.2, 0.4, 0.1), [at, 2.14, z], [0.27, 0.2, 0.27]);
    kit.shape(DISC, INDOORS, tone(4, 2.5, 1.1), [at, 2.13, z], [0.24, 0.24, 1], [Math.PI / 2, 0, 0]);
  });
  glaze([x, foot, 0.02], [w, top - foot]);
}
