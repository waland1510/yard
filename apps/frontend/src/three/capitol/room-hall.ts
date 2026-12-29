import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Interior } from '../interior';
import { METAL, type Paint, WOOD } from '../saloon-kit';
import { type Spot, TubeKit, type TubeLight, tubeLight, tubeMesh, tubePrints } from '../tube-light';
import { block, vehicleNight } from '../vehicle-kit';
import { rectangle, rounded } from '../vehicle-shell';
import { ARCH, BERTH, COLUMNS, HALL, PORTAL, paneOf, SKIN, TRAIN, TRAIN_DOOR, TRAIN_PANES } from './room-comet-plan';
import {
  banquette,
  bottle,
  CHINA,
  cake,
  coupe,
  drum,
  GOLD,
  guest,
  padding,
  rosesInUrn,
  roundTable,
  tableLamp,
  tieredLamp,
  tubChair,
  VELVET,
  velvetRope,
} from './room-finery';
import { GUESTS, inHand, SERVING, toasting } from './room-guests';
import { edged, Lining } from './room-lining';
import { type RidePrint, ridePrints } from './room-prints';

const { half: HALF, front: FRONT, edge: EDGE, back: BACK, ceiling: CEILING } = HALL;
const { floor: FLOOR } = ARCH;
const SIDES = [1, -1] as const;
const QUARTER = Math.PI / 2;
const [LONG, MIDDLE] = [FRONT - EDGE, (FRONT + EDGE) / 2];
const [DADO, FRIEZE] = [1.22, 3.42];

const CREAM: Paint = { colour: 0xf4ead4, gloss: 0.5 };
const MALACHITE: Paint = { colour: 0x1c6b57, gloss: 0.85 };
const INK: Paint = { colour: 0x0e2c25, gloss: 0.85 };
const GILDED: Paint = { colour: GOLD, ...METAL };
const PLASTER: Paint = { colour: 0xf6eeda, gloss: 0.2 };
const NAVY: Paint = { colour: 0x1b3a78, gloss: 0.78 };
const ROOF: Paint = { colour: 0xe6dfcd, gloss: 0.6 };
const RASPBERRY: Paint = { colour: 0xb3245a, ...VELVET };
const TEAL: Paint = { colour: 0x1c7f79, ...VELVET };
const WALNUT = 0x5f3820;
const ROSES = [0xf7f3ea, 0xf7f3ea, 0xf2b9c8];

const STAGE = { z: MIDDLE + 0.12, radius: 0.94 };

const look = ({ colour: _, ...rest }: Paint) => rest;

function floor(kit: TubeKit, fine: boolean) {
  const flat = (geometry: THREE.BufferGeometry, paint: Paint, lift: number, at: readonly [number, number]) =>
    kit.shape(geometry.rotateX(-QUARTER), paint.colour, [at[0], FLOOR + lift, at[1]], look(paint));
  flat(new THREE.PlaneGeometry(HALF * 2, LONG), GILDED, 0.002, [0, MIDDLE]);
  flat(new THREE.PlaneGeometry(ARCH.half * 2, ARCH.deep + 0.02), CREAM, 0.003, [0, FRONT / 2]);
  for (const z of [FRONT, EDGE + 0.06])
    kit.box([z === FRONT ? ARCH.half * 2 : HALF * 2, 0.014, 0.06], GOLD, [0, FLOOR + 0.004, z], METAL);

  const { z, radius } = STAGE;
  const sides = fine ? 48 : 20;
  const star = (points: number, out: number, within: number) => {
    const corners = Array.from({ length: points * 2 }, (_, i) => {
      const turn = (i / (points * 2)) * Math.PI * 2;
      const reach = i % 2 ? within : out;
      return new THREE.Vector2(Math.sin(turn) * reach, Math.cos(turn) * reach);
    });
    return new THREE.ShapeGeometry(new THREE.Shape(corners));
  };
  flat(new THREE.CircleGeometry(radius, sides), INK, 0.006, [0, z]);
  flat(new THREE.RingGeometry(radius - 0.05, radius, sides), GILDED, 0.008, [0, z]);
  flat(new THREE.CircleGeometry(radius - 0.12, sides), CREAM, 0.008, [0, z]);
  flat(star(16, radius - 0.14, 0.34), { ...GILDED, gloss: 0.7 }, 0.01, [0, z]);
  if (fine) flat(star(16, 0.56, 0.24).rotateZ(Math.PI / 16), { colour: 0xb8452c, gloss: 0.8 }, 0.012, [0, z]);
  flat(new THREE.CircleGeometry(0.22, 24), MALACHITE, 0.014, [0, z]);
}

function slab(seed: number, dark: boolean, wide: number, tall: number) {
  const [across, up] = [((seed * 0.37) % 1) * (1 - wide), ((seed * 0.61) % 1) * (1 - tall)];
  const cut = new THREE.PlaneGeometry(wide, tall);
  return ridePrints.printed(cut, dark ? 'malachite' : 'carrara', [across, up, across + wide, up + tall]);
}

function slabs(fine: boolean) {
  const made: THREE.BufferGeometry[] = [];
  const size = fine ? 0.48 : 0.96;
  for (let i = 0; i < (HALF * 2) / size - 0.01; i++)
    for (let k = 0; k < LONG / size - 0.01; k++) {
      const piece = slab(i * 7 + k * 3 + 1, (i + k) % 2 === 0, size - 0.008, size - 0.008);
      piece.rotateZ(((i * 5 + k * 3) % 4) * QUARTER).rotateX(-QUARTER);
      made.push(piece.translate((i + 0.5) * size - HALF, FLOOR + 0.004, FRONT - (k + 0.5) * size));
    }
  const [low, tall] = [FLOOR + 0.2, DADO - FLOOR - 0.26];
  for (const side of SIDES) {
    const [from, to] = [COLUMNS[0] + 0.2, COLUMNS[1] - 0.2];
    const wide = (to - from) / 3;
    for (let i = 0; i < 3; i++) {
      const panel = slab(i * 3 + side + 2, true, wide - 0.05, tall).rotateY(-side * QUARTER);
      made.push(panel.translate(side * (HALF - 0.004), low + tall / 2, from + (i + 0.5) * wide));
    }
    const [near, far] = [ARCH.half + 0.16, HALF - 0.06];
    const panel = slab(side + 5, true, Math.min(1, far - near), tall).rotateY(Math.PI);
    made.push(panel.translate((side * (near + far)) / 2, low + tall / 2, FRONT - 0.018));
  }
  return made;
}

function torch(kit: TubeKit, [x, y, z]: Spot, side: number, fine: boolean) {
  const sides = fine ? 9 : 5;
  kit.shape(new THREE.CylinderGeometry(0.075, 0.018, 0.3, sides, 1, true), GOLD, [x, y, z], METAL);
  kit.shape(new THREE.SphereGeometry(0.028, 7, 5), GOLD, [x, y - 0.16, z], METAL);
  kit.box([0.12, 0.03, 0.03], GOLD, [x + side * 0.06, y - 0.05, z], METAL);
  const flame = [
    [0.034, 0],
    [0.062, 0.07],
    [0.05, 0.14],
    [0.022, 0.23],
    [0, 0.31],
  ].map(([radius, up]) => new THREE.Vector2(radius, up));
  kit.glow(new THREE.LatheGeometry(flame, sides), 0xff9b3a, 1.25, [x, y + 0.14, z]);
}

function walls(kit: TubeKit, fine: boolean) {
  for (const side of SIDES) {
    const strip = (low: number, high: number, { colour, ...rest }: Paint, far = EDGE) =>
      kit.wall(side * HALF, [low, high], [far, FRONT], colour, rest);
    strip(FLOOR, DADO, MALACHITE);
    strip(DADO, FRIEZE, CREAM);
    strip(FRIEZE, FRIEZE + 0.3, MALACHITE);
    strip(FRIEZE + 0.3, CEILING, PLASTER);
    kit.wall(side * HALF, [0, PORTAL], [BACK, EDGE], 0x0b1512, { gloss: 0.1 });
    kit.wall(side * HALF, [PORTAL, CEILING], [BACK, EDGE], CREAM.colour, look(CREAM));
    kit.box([0.06, 0.08, EDGE - BACK], GOLD, [side * (HALF - 0.03), PORTAL, (EDGE + BACK) / 2], METAL);
    kit.box([0.06, PORTAL - FLOOR, 0.06], GOLD, [side * (HALF - 0.03), (PORTAL + FLOOR) / 2, EDGE], METAL);
    const rail = (y: number, thick: number) =>
      kit.box([thick, thick, LONG], GOLD, [side * (HALF - thick / 2), y, MIDDLE], METAL);
    rail(DADO, 0.05);
    rail(FRIEZE, 0.03);
    rail(FRIEZE + 0.3, 0.05);
    kit.box([0.03, 0.16, LONG], INK.colour, [side * (HALF - 0.015), FLOOR + 0.08, MIDDLE], look(INK));
    for (const z of COLUMNS) {
      const x = side * (HALF - 0.055);
      const [low, high] = [FLOOR + 0.18, FRIEZE - 0.02];
      kit.box([0.11, high - low, 0.3], CREAM.colour, [x, (low + high) / 2, z], look(CREAM));
      kit.box([0.15, 0.2, 0.36], INK.colour, [x, FLOOR + 0.1, z], look(INK));
      kit.box([0.17, 0.1, 0.38], GOLD, [x, high - 0.05, z], METAL);
      kit.box([0.14, 0.04, 0.34], GOLD, [x, high - 0.18, z], METAL);
      for (const dz of fine ? [-0.09, 0, 0.09] : [])
        kit.box(
          [0.02, high - low - 0.44, 0.024],
          GOLD,
          [side * (HALF - 0.115), (low + high) / 2 - 0.06, z + dz],
          METAL
        );
      torch(kit, [side * (HALF - 0.24), 2.3, z], side, fine);
    }
    const [from, to] = [ARCH.half + 0.06, HALF];
    kit.box(
      [to - from, DADO - FLOOR, 0.012],
      MALACHITE.colour,
      [(side * (from + to)) / 2, (FLOOR + DADO) / 2, FRONT - 0.01],
      look(MALACHITE)
    );
    kit.box([to - from, 0.05, 0.05], GOLD, [(side * (from + to)) / 2, DADO, FRONT - 0.025], METAL);
    kit.box(
      [0.1, ARCH.spring - FLOOR, 0.09],
      GOLD,
      [side * (ARCH.half + 0.05), (ARCH.spring + FLOOR) / 2, FRONT - 0.03],
      METAL
    );
  }
  const front = new THREE.Shape(rectangle(-HALF, FLOOR, HALF, CEILING).map(([x, y]) => new THREE.Vector2(x, y)));
  const mouth = new THREE.Path();
  mouth.moveTo(-ARCH.half, FLOOR);
  mouth.lineTo(ARCH.half, FLOOR);
  mouth.lineTo(ARCH.half, ARCH.spring);
  mouth.absarc(0, ARCH.spring, ARCH.half, 0, Math.PI, false);
  front.holes.push(mouth);
  const around = fine ? 24 : 10;
  kit.shape(new THREE.ShapeGeometry(front, around), CREAM.colour, [0, 0, FRONT - 0.004], look(CREAM));
  kit.shape(
    new THREE.TorusGeometry(ARCH.half + 0.05, 0.05, fine ? 6 : 4, around, Math.PI),
    GOLD,
    [0, ARCH.spring, FRONT - 0.03],
    METAL
  );
}

const CRYSTAL = [
  [0xfff1d2, 1.25],
  [0xffcf8c, 0.85],
  [0xe9a95a, 0.6],
] as const;

function chandelier(kit: TubeKit, [x, y, z]: Spot, fine: boolean) {
  const sides = fine ? 24 : 9;
  const tiers = fine
    ? [
        [0.62, 0],
        [0.43, 0.2],
        [0.24, 0.38],
      ]
    : [
        [0.6, 0],
        [0.32, 0.24],
      ];
  for (const [radius, drop] of tiers) {
    const low = y - drop;
    kit.shape(new THREE.CylinderGeometry(radius, radius, 0.055, sides, 1, true), GOLD, [x, low, z], METAL);
    kit.glow(new THREE.CylinderGeometry(radius * 0.94, radius * 0.7, 0.13, sides, 1, true), 0xffc878, 1.05, [
      x,
      low - 0.03,
      z,
    ]);
    const drops = Math.round(radius * (fine ? 44 : 20));
    for (let i = 0; i < drops; i++) {
      const [turn, long] = [(i / drops) * Math.PI * 2, i % 2 ? 0.2 : 0.13];
      const [colour, power] = CRYSTAL[i % CRYSTAL.length];
      const spike = new THREE.ConeGeometry(0.021, long, 4, 1, true).rotateX(Math.PI);
      kit.glow(spike, colour, power, [x + Math.cos(turn) * radius, low - 0.03 - long / 2, z + Math.sin(turn) * radius]);
    }
  }
  const [last, drop] = tiers[tiers.length - 1];
  kit.glow(new THREE.SphereGeometry(last * 0.62, sides, 6, 0, Math.PI * 2, QUARTER, QUARTER), 0xffe2b0, 1.2, [
    x,
    y - drop - 0.09,
    z,
  ]);
}

const SUN = { y: 2.5, radius: 1.74, inner: 0.5 };

function ceiling(kit: TubeKit, fine: boolean) {
  kit.shape(
    new THREE.PlaneGeometry(HALF * 2, FRONT - BACK).rotateX(QUARTER),
    PLASTER.colour,
    [0, CEILING, (FRONT + BACK) / 2],
    look(PLASTER)
  );
  for (const x of [-1.92, 1.92])
    kit.box([0.16, 0.12, FRONT - BACK], GOLD, [x, CEILING - 0.05, (FRONT + BACK) / 2], METAL);
  for (const z of [FRONT - 0.1, EDGE]) kit.box([HALF * 2, 0.12, 0.16], GOLD, [0, CEILING - 0.05, z], METAL);
  const rays = fine ? 24 : 10;
  for (let i = 0; i < rays; i++) {
    const turn = (i / rays) * Math.PI * 2;
    const [near, far] = [0.5, i % 2 ? 0.94 : 1.22];
    const ray = new THREE.BoxGeometry(0.045, 0.03, far - near).translate(0, 0, (near + far) / 2).rotateY(turn);
    kit.shape(ray, GOLD, [0, CEILING - 0.015, STAGE.z], METAL);
  }
  kit.glow(new THREE.CircleGeometry(0.5, fine ? 28 : 12).rotateX(QUARTER), 0xffe6b8, 1.1, [0, CEILING - 0.02, STAGE.z]);
  for (const [x, z] of [
    [0.3, 0],
    [-0.15, 0.26],
    [-0.15, -0.26],
  ])
    kit.box([0.014, 0.42, 0.014], GOLD, [x, CEILING - 0.22, STAGE.z + z], METAL);
  chandelier(kit, [0, CEILING - 0.42, STAGE.z], fine);

  kit.shape(new THREE.PlaneGeometry(HALF * 2, CEILING), PLASTER.colour, [0, CEILING / 2, BACK + 0.004], look(PLASTER));
  const panes = fine ? 13 : 7;
  const { y, radius, inner } = SUN;
  const at = (i: number, r: number, z: number): Spot => {
    const turn = (i / panes) * Math.PI;
    return [Math.cos(turn) * r, y + Math.sin(turn) * r, z];
  };
  for (let i = 0; i < panes; i++) {
    const pane = new THREE.BufferGeometry();
    const corners = [at(i, inner, 0), at(i + 1, inner, 0), at(i, radius, 0), at(i + 1, radius, 0)];
    pane.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
    pane.setIndex([0, 2, 1, 1, 2, 3]);
    pane.computeVertexNormals();
    kit.glow(pane, [0xffb43c, 0xf0643c, 0x38b89e][i % 3], 0.95, [0, 0, BACK + 0.03]);
  }
  for (let i = 0; i <= panes; i++)
    kit.pipe([at(i, inner, BACK + 0.05), at(i, radius, BACK + 0.05)], 0.02, GOLD, METAL, 4);
  kit.shape(new THREE.TorusGeometry(radius, 0.05, 4, fine ? 26 : 13, Math.PI), GOLD, [0, y, BACK + 0.05], METAL);
}

const LEVELS = [0.08, 0.62, 0.92];
const OVER = [2.34, 2.52, 2.72, 2.88, 3.02];
const CAB = [1.52, 1.78, 2.02, 2.24, 2.42, 2.54, 2.62];

function train(kit: TubeKit, fine: boolean) {
  const side = new Lining(kit, TRAIN, 0, BERTH);
  const curve = fine ? 3 : 1;
  const trim = fine ? 0.02 : 0;
  const { half, head } = TRAIN_DOOR;
  const nose = fine ? CAB : [1.52, 2.02, 2.42, 2.62];
  const levels = fine ? LEVELS : [0.08, 0.92];
  const over = fine ? OVER : [2.34, 2.72, 3.02];
  const abaft = [-2.95, -2.7, -0.8, -half];
  const across = [0, 0.5, 0.76, 0.92, 1];
  const band: readonly [number, number] = [0.92, 2.34];
  const rows = fine ? [0.92, 1.4, 1.88, 2.34] : [0.92, 2.34];
  for (const zs of [abaft, [half, 0.8, ...nose]]) side.net('left', zs, levels, NAVY);
  const all = [...abaft, half, 0.8, ...nose];
  side.net('left', all, over, NAVY);
  side.net('top', across, all, ROOF);
  side.net('front', across, levels, NAVY);
  side.net('front', across, rows, NAVY);
  side.net('front', across, over, NAVY);
  for (const [from, to] of TRAIN_PANES) {
    const pane = paneOf([from, to], curve);
    side.cut('left', edged([from - 0.06, to + 0.06], band, [], from > 0 ? rows : []), [pane], NAVY);
    side.reveal('left', pane, GILDED, trim);
    if (fine) side.bead('left', pane, 0.018, GILDED, 4, true);
  }
  side.net('left', [-half - 0.2, -half], band, NAVY);
  side.net('left', [half, 0.8], band, NAVY);
  side.net('left', [-2.95, -2.68], band, NAVY);
  side.net('left', nose, rows, NAVY);
  side.net('left', [-half, 0, half], [head, 2.34], NAVY);

  const line = (y: number, from: number, to: number) =>
    all.filter((z) => z >= from && z <= to).map((z): [number, number] => [z, y]);
  for (const [y, thick] of [
    [0.92, 0.022],
    [0.62, 0.012],
  ]) {
    side.bead('left', line(y, -3, -half), thick, GILDED);
    side.bead('left', line(y, half, 3), thick, GILDED);
    side.bead('front', across.map((x): [number, number] => [x, y]).reverse(), thick, GILDED);
  }
  side.bead('left', line(2.52, -3, 3), 0.026, GILDED);
  side.bead('front', across.map((x): [number, number] => [x, 2.52]).reverse(), 0.026, GILDED);
  const frame = [
    [-half, FLOOR],
    [-half, 1.2],
    [-half, head],
    [0, head],
    [half, head],
    [half, 1.2],
    [half, FLOOR],
  ] as const;
  side.bead('left', frame, 0.04, GILDED, fine ? 6 : 4);
  const screen = rounded(rectangle(1.72, 1.5, 2.34, 2.02), 0.14, curve, 0.4);
  const place = (geometry: THREE.BufferGeometry) => geometry.applyMatrix4(BERTH);
  kit.shape(place(TRAIN.patch('left', screen, 0.012)), 0x0c1620, [0, 0, 0], { gloss: 1 });
  side.bead('left', screen, 0.022, GILDED, 4, true);
  for (const [a, y, size] of [
    [0.42, 1.24, 0.17],
    [0.6, 0.74, 0.08],
  ]) {
    const seat = TRAIN.seat('front', a, y, 0.02).premultiply(BERTH);
    kit.shape(
      new THREE.CylinderGeometry(size, size * 0.8, 0.12, fine ? 16 : 8).rotateX(QUARTER).applyMatrix4(seat),
      GOLD,
      [0, 0, 0],
      METAL
    );
    kit.glow(
      new THREE.CircleGeometry(size * 0.82, fine ? 16 : 8).translate(0, 0, 0.066).applyMatrix4(seat),
      0xfff0cc,
      1.6,
      [0, 0, 0]
    );
  }
  kit.shape(new THREE.PlaneGeometry(HALF * 2, EDGE - BACK).rotateX(-QUARTER), 0x15110f, [0, 0.03, (EDGE + BACK) / 2], {
    ground: 'ballast',
  });
  kit.shape(new THREE.PlaneGeometry(HALF * 2, FLOOR), CREAM.colour, [0, FLOOR / 2, EDGE], look(CREAM));
  kit.box([HALF * 2, 0.05, 0.05], 0x8d8f92, [0, 0.12, EDGE - 0.32], METAL);
}

const ABOARD = { front: SKIN - 0.07, back: BACK + 0.03, left: -1.54, top: 2.5 };
const TABLE = { x: 1.76, z: -3.86, high: 0.7 };

function within(kit: TubeKit, fine: boolean) {
  const { front, back, left, top } = ABOARD;
  const [long, deep, middle] = [HALF - left, front - back, (HALF + left) / 2];
  kit.shape(new THREE.PlaneGeometry(long, top - FLOOR), WALNUT, [middle, (top + FLOOR) / 2, back], WOOD);
  kit.shape(
    new THREE.PlaneGeometry(long, deep).rotateX(-QUARTER),
    0x2a1a40,
    [middle, FLOOR + 0.004, (front + back) / 2],
    {
      ground: 'moquette',
      gloss: 0.05,
    }
  );
  kit.shape(
    new THREE.PlaneGeometry(long, deep).rotateX(QUARTER),
    PLASTER.colour,
    [middle, top, (front + back) / 2],
    look(PLASTER)
  );
  for (const x of [left, HALF - 0.02]) kit.wall(x, [FLOOR, top], [back, front], WALNUT, WOOD);
  for (const y of [FLOOR + 0.92, 2.24]) kit.box([long, 0.03, 0.03], GOLD, [middle, y, back + 0.015], METAL);
  kit.box([long, 0.14, 0.03], 0x2c1a10, [middle, FLOOR + 0.07, back + 0.015], WOOD);
  for (const x of fine ? [-1.1, -0.66, 0.66, 1.2, 2.32] : [-0.66, 0.66])
    kit.box([0.03, top - FLOOR, 0.03], GOLD, [x, (top + FLOOR) / 2, back + 0.015], METAL);
  kit.shape(new THREE.TorusGeometry(0.47, 0.035, 5, fine ? 30 : 12), GOLD, [0, 1.68, back + 0.03], METAL);
  for (const x of fine ? [-0.5, 0.5] : []) torch(kit, [x, 1.72, back + 0.13], 0, false);
  kit.box([1.2, 0.02, 0.12], GOLD, [0, FLOOR + 0.004, front + 0.03], METAL);
  for (const x of fine ? [0, TABLE.x] : [TABLE.x]) tieredLamp(kit, [x, top - 0.01, -3.82], 0.18, 0xffe2b0, 1.4, false);
}

interface Lasting {
  light: () => TubeLight;
  daylight: number;
  build: (kit: TubeKit, fine: boolean) => void;
  prints?: (fine: boolean) => THREE.BufferGeometry[];
}

const lamp = { colour: 0xffdcaa };
/** The shader adds up the three nearest lamps of a row: here that is one lamp three times. */
const point = (x: number, y: number, z: number, power: number, reach: number, colour = lamp.colour) => ({
  at: [x, y] as const,
  gap: 0.001,
  first: z,
  span: [z - 0.001, z] as const,
  colour,
  power: power / 3,
  reach,
});

const hallLight = () =>
  tubeLight(
    [
      { ...lamp, at: [0, 3.5], gap: 0, first: 0, span: [STAGE.z - 0.5, STAGE.z + 0.5], power: 1.5, reach: 1.8 },
      ...SIDES.map((side) => ({
        at: [side * (HALF - 0.34), 2.62] as const,
        gap: 1.26,
        first: COLUMNS[0],
        span: [COLUMNS[0], COLUMNS[COLUMNS.length - 1]] as const,
        colour: 0xffb868,
        power: 0.62,
        reach: 0.85,
      })),
      point(0.4, 2.1, SKIN - 0.1, 0.8, 0.9),
    ],
    0x66573f,
    [0, 100, 1]
  );
const trainLight = () =>
  tubeLight(
    [point(TABLE.x, 2.3, -3.8, 1.25, 1.1), point(0, 2.35, -3.8, 1.2, 1.1), point(-1.2, 2.2, -3.8, 0.9, 0.9)],
    0x6a5038,
    [0, 100, 1]
  );

const hang = (name: RidePrint, [x, y, z]: Spot, turn: number, lean = 0, size = 1) =>
  ridePrints.printSheet(name).scale(size, size, 1).rotateX(lean).rotateY(turn).translate(x, y, z);

const BOARD: Spot = [HALF, 2.32, -1.87];
const LASTING: readonly Lasting[] = [
  {
    light: hallLight,
    daylight: 0xa6977a,
    build: (kit, fine) => {
      floor(kit, fine);
      walls(kit, fine);
      ceiling(kit, fine);
      train(kit, fine);
      if (!fine) for (const piece of [counter, sofa]) piece(kit, fine);
      kit.box([0.05, 0.84, 1.58], GOLD, [BOARD[0] - 0.02, BOARD[1], BOARD[2]], METAL);
      kit.box([1.3, 0.32, 0.05], GOLD, [0, 2.78, SKIN + 0.3], METAL);
      for (const x of [-0.5, 0.5])
        kit.box([0.016, CEILING - 2.9, 0.016], GOLD, [x, (CEILING + 2.9) / 2, SKIN + 0.3], METAL);
    },
    prints: (fine) => [
      ...slabs(fine),
      hang('crest', [0, 1.68, BACK + 0.05], 0),
      hang('departures', [BOARD[0] - 0.048, BOARD[1], BOARD[2]], -QUARTER),
      hang('platform', [0, 2.78, SKIN + 0.33], 0),
      hang('mind', [0, FLOOR + 0.012, EDGE + 0.34], 0, -QUARTER),
      hang('bird', [1.76, 2.7, SKIN - 0.01], 0, -0.32),
      hang('tickets', [-HALF + 0.03, 2.5, -1.87], QUARTER),
    ],
  },
  {
    light: trainLight,
    daylight: 0x8a7452,
    build: (kit, fine) => {
      within(kit, fine);
      if (fine) supper(kit, fine);
    },
  },
];

const eye = new THREE.Vector3();
const bright = new THREE.Color();

/** `mergeStatic` replaces a station's meshes, so the material must carry `onBeforeRender`. */
function followed<M extends THREE.Material>(material: M, light: TubeLight, daylight: number): M {
  const dark = light.dim.value.clone();
  material.onBeforeRender = (_, __, camera, ___, object) => {
    light.eye.value.copy(object.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld)));
    const night = THREE.MathUtils.clamp(vehicleNight.value, 0, 1);
    light.dim.value.copy(dark).lerp(bright.set(daylight), 1 - night);
  };
  return material;
}

interface Shapes {
  solid: THREE.BufferGeometry;
  shining: THREE.BufferGeometry;
  prints: THREE.BufferGeometry | null;
}
const built = new Map<boolean, Shapes[]>();

export function marbleHall(fine: boolean): THREE.Mesh[] {
  const shapes =
    built.get(fine) ??
    LASTING.map(({ build, prints }): Shapes => {
      const kit = new TubeKit(fine);
      build(kit, fine);
      const [solid, shining] = kit.geometries();
      return { solid, shining, prints: prints ? mergeGeometries(prints(fine)) : null };
    });
  built.set(fine, shapes);
  const glass = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return shapes.flatMap(({ solid, shining, prints }, i) => {
    const { light, daylight } = LASTING[i];
    const lit = light();
    const walls = tubeMesh(solid.clone(), lit);
    const made: THREE.Mesh[] = [walls, new THREE.Mesh(shining.clone(), glass)];
    followed(walls.material as THREE.Material, lit, daylight);
    if (prints) made.push(tubePrints(ridePrints.picture(), prints.clone(), lit, 0.55));
    return made;
  });
}

const COUNTER = { x0: -2.4, x1: -2.06, z0: -2.42, z1: -1.12, high: 1.04 };
const CLERK: Spot = [-2.63, FLOOR, -1.7];
const USHER: Spot = [-1.0, FLOOR, -3.02];
const SOFA = { z0: -2.74, z1: -1.0 };

function counter(kit: TubeKit, fine: boolean) {
  const { x0, x1, z0, z1, high } = COUNTER;
  const top = FLOOR + high;
  const [long, middle] = [z1 - z0, (z0 + z1) / 2];
  padding(kit, [x1 - 0.06, FLOOR + 0.12, middle], QUARTER, long, high - 0.18, TEAL, fine);
  kit.box([0.1, 0.12, long], GOLD, [x1 - 0.06, FLOOR + 0.06, middle], METAL);
  kit.block(
    [x1 - x0 + 0.1, 0.045, long + 0.06],
    CREAM.colour,
    [(x0 + x1) / 2 + 0.02, top - 0.02, middle],
    { gloss: 0.9 },
    undefined,
    0.014
  );
  kit.box([0.014, 0.034, long + 0.06], GOLD, [x1 + 0.075, top - 0.024, middle], METAL);
  for (const z of [z0, z1])
    kit.box([x1 - x0, high - 0.06, 0.05], WALNUT, [(x0 + x1) / 2, FLOOR + high / 2 - 0.02, z], WOOD);
  tableLamp(kit, [-2.2, top, z0 + 0.16], 0xffc98a, 1.5, fine, 1.25);
}

function reception(kit: TubeKit, fine: boolean) {
  const { z0, z1, high } = COUNTER;
  const top = FLOOR + high;
  const [long, middle] = [z1 - z0, (z0 + z1) / 2];
  counter(kit, fine);
  kit.shape(
    new THREE.SphereGeometry(0.045, fine ? 10 : 6, 4, 0, Math.PI * 2, 0, QUARTER),
    GOLD,
    [-2.16, top, -1.5],
    METAL
  );
  cake(kit, [-2.2, top, z1 - 0.2], [0xf0b83c, 0xe0407e, 0x8a5fd0], fine, 0.9);
  guest(
    kit,
    GUESTS.heiress,
    {
      ...SERVING,
      lean: 0.1,
      hands: [
        [0.266, 1.122, 0.274],
        [-0.254, 1.121, 0.258],
      ],
      holds: [
        { twist: -1.4, curl: -0.1, elbow: [0.8, -0.6, -0.4] },
        { twist: -1.4, curl: -0.1, elbow: [-0.8, -0.6, -0.4] },
      ],
      glance: 0.35,
    },
    { at: CLERK, turn: QUARTER, grain: fine ? 'near' : 'far' }
  );
  for (let row = 0; row < 3; row++) {
    const y = 1.36 + row * 0.26;
    kit.box([0.12, 0.02, long], WALNUT, [-HALF + 0.06, y, middle], WOOD);
    for (let i = 0; i < (fine ? 5 : 0); i++) {
      const hue = [0xb3245a, 0x1c7f79, 0xf0b83c, 0x5a2f9a][(i + row) % 4];
      kit.box([0.09, 0.13 + ((i + row) % 3) * 0.025, 0.06], hue, [-HALF + 0.07, y + 0.08, z0 + 0.14 + i * 0.25], {
        gloss: 0.3,
      });
    }
  }
}

function hatbox(
  kit: TubeKit,
  [x, y, z]: Spot,
  radius: number,
  tall: number,
  [colour, ribbon]: readonly [number, number],
  fine: boolean
) {
  const sides = fine ? 14 : 8;
  kit.shape(new THREE.CylinderGeometry(radius, radius, tall, sides, 1, true), colour, [x, y + tall / 2, z], {
    gloss: 0.35,
  });
  kit.shape(drum(radius + 0.01, radius + 0.01, 0.05, sides), ribbon, [x, y + tall - 0.02, z], { gloss: 0.4 });
  kit.box([0.03, 0.012, radius * 2], GOLD, [x, y + tall + 0.008, z], METAL);
}

function sofa(kit: TubeKit, fine: boolean) {
  const { z0, z1 } = SOFA;
  banquette(kit, [HALF - 0.04, FLOOR, (z0 + z1) / 2], -QUARTER, z1 - z0, RASPBERRY, fine);
}

function lounge(kit: TubeKit, fine: boolean) {
  sofa(kit, fine);
  const pose = toasting(0.43, { glance: 0.5, nod: -0.04 });
  const seat: Spot = [HALF - 0.32, FLOOR, -2.34];
  guest(kit, GUESTS.dandy, pose, { at: seat, turn: -QUARTER, grain: fine ? 'near' : 'far' });
  coupe(kit, inHand(pose, seat, -QUARTER), 0xff4f9a, fine);
  const trunk = -0.72;
  kit.block([0.5, 0.42, 0.42], 0x7a2350, [2.54, FLOOR + 0.22, trunk], { gloss: 0.4 }, undefined, 0.03);
  for (const x of [2.36, 2.72]) kit.box([0.05, 0.44, 0.44], GOLD, [x, FLOOR + 0.22, trunk], METAL);
  hatbox(kit, [2.54, FLOOR + 0.44, trunk], 0.2, 0.2, [0xf4ead4, 0x1c7f79], fine);
  hatbox(kit, [2.52, FLOOR + 0.66, trunk + 0.02], 0.16, 0.16, [0xf0b83c, 0xb3245a], fine);
  hatbox(kit, [2.55, FLOOR + 0.84, trunk], 0.12, 0.13, [0x5a2f9a, 0xf4ead4], fine);

  rosesInUrn(kit, [-2.5, FLOOR, -0.74], ROSES, fine);

  const turn = 0.5;
  guest(kit, GUESTS.steward, SERVING, { at: USHER, turn, grain: fine ? 'near' : 'far' });
  const tray = inHand(SERVING, USHER, turn);
  kit.shape(
    new THREE.CylinderGeometry(0.15, 0.14, 0.014, fine ? 16 : 8),
    GOLD,
    [tray[0], tray[1] + 0.02, tray[2]],
    METAL
  );
  for (const [i, dx] of [-0.06, 0.06].entries())
    coupe(kit, [tray[0] + dx, tray[1] + 0.028, tray[2]], [0x37e0c8, 0xffc23c][i], fine);
  velvetRope(kit, [1.0, FLOOR, -2.96], [1.0, FLOOR, -2.3], RASPBERRY.colour, fine);
}

function supper(kit: TubeKit, fine: boolean) {
  const { x, z, high } = TABLE;
  const top = FLOOR + high;
  roundTable(kit, [x, FLOOR, z], 0.23, high, CHINA, fine, 0xf4ead4);
  tableLamp(kit, [x, top, z - 0.02], 0xffc98a, 1.5, fine, 1.2);
  coupe(kit, [x - 0.1, top, z + 0.13], 0xffc23c, fine);
  for (const [who, side] of [
    ['bachelor', 1],
    ['countess', -1],
  ] as const) {
    const isBesideTheDoor = side < 0;
    const [at, turn]: [Spot, number] = [[x - side * 0.62, FLOOR, z], side * QUARTER];
    tubChair(kit, at, turn, side > 0 ? TEAL : RASPBERRY, fine);
    const pose = toasting(0.43, { glance: side * 0.35 });
    guest(kit, GUESTS[who], pose, { at, turn, grain: fine && isBesideTheDoor ? 'near' : 'far' });
    coupe(kit, inHand(pose, at, turn), side > 0 ? 0x37e0c8 : 0xff4f9a, fine);
  }
  kit.block([0.72, 0.86, 0.3], WALNUT, [-1.14, FLOOR + 0.43, -4.08], WOOD, undefined, 0.02);
  kit.box([0.76, 0.03, 0.34], CREAM.colour, [-1.14, FLOOR + 0.88, -4.08], { gloss: 0.9 });
  cake(kit, [-1.3, FLOOR + 0.9, -4.06], [0x2fb4a8, 0xf0b83c, 0xe0407e], false);
  for (let i = 0; i < 3; i++)
    bottle(kit, [-1.02 + i * 0.1, FLOOR + 0.9, -4.1], i, [0x0f8f7f, 0xc2185b, 0xe08a1e][i], fine);
}

export const hallInterior: Interior = {
  key: 'comet-hall',
  reach: 15,
  print: { picture: ridePrints.picture, gloss: 0.35 },
  parts: [
    {
      light: hallLight,
      daylight: LASTING[0].daylight,
      build: (kit, fine) => {
        reception(kit, fine);
        lounge(kit, fine);
        for (const side of SIDES) kit.box([0.78, 1.16, 0.03], GOLD, [side * 2.16, 2.2, FRONT - 0.02], METAL);
      },
      prints: () => [
        hang('wave', [2.16, 2.2, FRONT - 0.037], Math.PI),
        hang('cake', [-2.16, 2.2, FRONT - 0.037], Math.PI),
      ],
    },
  ],
};

const { half: DOOR, head: LINTEL } = TRAIN_DOOR;
export const HALL_SOLIDS = [
  ...SIDES.flatMap((side) => [
    block(side * ARCH.half, 0, FRONT, side * 3.2, 4, 0.16),
    block(side * HALF, 0, -4.6, side * 3.2, 4, FRONT),
    block(side * DOOR, 0, -4.6, side * 3.2, 4, SKIN),
  ]),
  block(-HALF, 0, -4.6, HALF, 4, BACK + 0.02),
  block(-DOOR, LINTEL, -4.6, DOOR, 4, SKIN),
  block(-HALF, 0, -4.3, HALF, FLOOR, 0.73),
  block(-2, 0, 0.41, 2, 0.12, 1.03),
  block(-HALF, 0, COUNTER.z0 - 0.04, COUNTER.x1, 2.2, COUNTER.z1 + 0.04),
  block(2.26, 0, SOFA.z0, HALF, 1.3, SOFA.z1),
];

export const HALL_FITTINGS = [
  block(2.26, 0, SOFA.z1, HALF, 1.3, FRONT),
  block(-HALF, 0, -1.0, -2.24, 1.4, FRONT),
  block(USHER[0] - 0.24, 0, USHER[2] - 0.22, USHER[0] + 0.2, 2, USHER[2] + 0.22),
  block(0.96, 0, -3.02, 1.04, 1.2, -2.24),
];
