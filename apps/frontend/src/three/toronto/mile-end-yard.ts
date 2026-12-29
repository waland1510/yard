import * as THREE from 'three';
import { darker, peg, WHOLE } from '../court-kit';
import { CONE, DISC, DRUM, RING } from '../front-shapes';
import { BALL } from '../goods-shapes';
import type { Profile } from '../lathe';
import { limb } from '../stagecraft/bank-limb';
import { bevelled, turned } from '../street-furniture';
import { DOME, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { WALL_TILE } from '../wall-relief';
import { CASK_BOARDS, CASK_HOOPS } from '../wizard-cask';
import { DARK } from './pieces';

const COPPER = 0xc26a34;
const OAK = 0x7d5030;
const IRON = 0x35383c;
const BRASS = 0xd2a03c;
const STAVES = new THREE.LatheGeometry(
  [
    [0, 0],
    [0.76, 0],
    [0.93, 0.25],
    [1, 0.5],
    [0.93, 0.75],
    [0.76, 1],
    [0, 1],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  12
);
/** `HEIGHT` in wizard-cask.ts, and the widest that its `belly` gets. */
const COOPED = { tall: 0.9, thick: 0.46 };

/** An oak barrel. Standing on y, or on its side with its lid to the front. */
export function cask(kit: StreetKit, [x, y, z]: Point, size: number, lying = false, tone = 1) {
  const [r, tall] = [0.44 * size, 1.15 * size];
  const tilt: Point = lying ? [Math.PI / 2, 0, 0] : [0, 0, 0];
  const at = (share: number): Point => (lying ? [x, y + r, z + share * tall] : [x, y + share * tall, z]);
  if (kit.fine) {
    const wide = r / COOPED.thick;
    const by: Point = [wide, tall / COOPED.tall, wide];
    kit.shape(CASK_BOARDS, 'solid', tinted(0x9a6238, tone * 1.1), at(0), by, tilt);
    kit.shape(CASK_HOOPS, 'solid', IRON, at(0), by, tilt);
    if (!lying) return;
    kit.shape(DISC, 'solid', darker(OAK, 0.7), [x, y + r, z + 0.02], [r * 0.78, r * 0.78, 1], [0, Math.PI, 0]);
    peg(kit, 'solid', 0xc9a06a, [x, y + r * 0.5, z + tall * 0.93], [x, y + r * 0.5, z + tall * 0.985], 0.034 * size);
    return;
  }
  kit.shape(STAVES, 'solid', tinted(OAK, tone), at(0), [r, tall, r], tilt);
  for (const share of [0.2, 0.8]) {
    const wide = r * (0.79 + 0.23 * Math.sin(Math.PI * share));
    kit.shape(DRUM, 'solid', IRON, at(share - 0.03), [wide, tall * 0.06, wide], tilt);
  }
  if (lying) kit.ball('solid', DARK, [x, y + r * 0.6, z + tall + 0.02], [0.05 * size, 0.05 * size, 0.04]);
}

/** Barrels in a heap, `rows` wide at the foot. Their lids look along z. */
export function caskHeap(kit: StreetKit, [x, y, z]: Point, rows: number, size: number) {
  const wide = 0.9 * size;
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < rows - row; i++)
      cask(
        kit,
        [x + (i - (rows - row - 1) / 2) * wide, y + row * wide * 0.86, z],
        size,
        true,
        0.85 + ((row * 3 + i * 2) % 4) * 0.1
      );
  if (!kit.fine) return;
  for (const side of [-1, 1])
    for (const at of [0.25, 0.85])
      kit.at(x + side * (rows / 2) * wide, y, z + at * size, side < 0 ? Math.PI : 0, () =>
        kit.shape(CHOCK, 'solid', 0x8a6a48, [-0.12, 0, 0.08], WHOLE)
      );
}

const CHOCK = new THREE.ExtrudeGeometry(
  new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.36, 0), new THREE.Vector2(0, 0.24)]),
  { depth: 0.14, bevelEnabled: false }
);

function brickRing(size: number) {
  const [radius, tall] = [1.75, 0.9];
  const ring = new THREE.CylinderGeometry(radius, radius, tall, 36, 1, true).translate(0, tall / 2, 0);
  const { uv } = ring.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (uv.getX(i) * Math.PI * 2 * radius * size) / WALL_TILE, (uv.getY(i) * tall * size) / WALL_TILE);
  return ring;
}

const POT: Profile = [
  [1.5, 0.86],
  [1.58, 1.05],
  [1.64, 1.5],
  [1.62, 1.95],
  [1.52, 2.35],
  [1.3, 2.75],
  [0.98, 3.04],
  [0.72, 3.22],
  [0.62, 3.4],
  [0.56, 3.8],
  [0.42, 4.6],
  [0.34, 5.15],
];
const HATCH: Profile = [
  [0.42, -0.06],
  [0.4, 0.02],
  [0.3, 0.05],
  [0, 0.07],
];
const band = (radius: number, y: number, tall: number, out = 0.05): Profile => [
  [radius - 0.02, y],
  [radius + out, y + 0.02],
  [radius + out, y + tall - 0.02],
  [radius - 0.02, y + tall],
];
const NECK = [
  [0, 5.05, 0, 0.345],
  [0.05, 5.6, 0, 0.32],
  [0.5, 6, 0, 0.3],
  [1.15, 5.85, 0, 0.27],
  [1.95, 5, 0, 0.23],
  [2.6, 4.1, 0, 0.2],
  [2.95, 3.3, 0, 0.18],
  [2.95, 2.4, 0, 0.17],
] as const;

function copperPot(kit: StreetKit, s: number) {
  const copper = lit(COPPER, 1.1);
  const dark = tinted(COPPER, 0.6);
  const ring = brickRing(s);
  kit.shape(ring, 'wall', 0xffffff, [0, 0, 0], WHOLE);
  ring.dispose();
  kit.shape(turned('still ledge', [...band(1.75, 0.82, 0.12), [1.4, 0.95]], 36), 'solid', 0xb9ab95, [0, 0, 0], WHOLE);
  kit.shape(turned('still pot', POT, 36), 'solid', copper, [0, 0, 0], WHOLE);
  for (const [i, [radius, y, tall]] of [
    [1.57, 0.96, 0.12],
    [1.63, 1.9, 0.14],
    [0.63, 3.34, 0.12],
    [0.35, 5.05, 0.12],
  ].entries()) {
    kit.shape(turned(`still band ${i}`, band(radius, y, tall), 36), 'solid', dark, [0, 0, 0], WHOLE);
    if (i !== 1) continue;
    for (let rivet = 0; rivet < 28; rivet++) {
      const turn = (rivet / 28) * Math.PI * 2;
      const at: Point = [Math.sin(turn) * (radius + 0.05), y + tall / 2, Math.cos(turn) * (radius + 0.05)];
      kit.shape(BALL, 'solid', darker(COPPER, 0.8), at, [0.028, 0.028, 0.028]);
    }
  }
  const neck = limb(NECK, { sides: 16, steps: 40 });
  kit.shape(neck, 'solid', copper, [0, 0, 0], WHOLE);
  neck.dispose();

  kit.at(0, 0, 0, -0.34, () => {
    kit.within(new THREE.Matrix4().makeRotationX(-0.42).setPosition(0, 2.42, 1.42), () => {
      kit.shape(turned('still hatch', HATCH, 26), 'solid', dark, [0, 0, 0], WHOLE, [Math.PI / 2, 0, 0]);
      for (let bolt = 0; bolt < 8; bolt++) {
        const turn = (bolt / 8) * Math.PI * 2;
        kit.shape(BALL, 'solid', BRASS, [Math.sin(turn) * 0.34, Math.cos(turn) * 0.34, 0.05], [0.032, 0.032, 0.03]);
      }
      for (const side of [-1, 1]) peg(kit, 'solid', BRASS, [side * 0.12, 0, 0.04], [side * 0.12, 0, 0.14], 0.018);
      peg(kit, 'solid', BRASS, [-0.16, 0, 0.14], [0.16, 0, 0.14], 0.022);
    });
  });
  kit.at(0, 0, 0, 0.36, () => {
    kit.shape(DISC, 'solid', 0xf4ead0, [0, 1.52, 1.7], [0.2, 0.2, 1]);
    kit.shape(RING, 'solid', BRASS, [0, 1.52, 1.68], [0.21, 0.21, 0.5]);
    kit.slab('solid', 0xb3262a, [0.05, 1.57, 1.708], [0.018, 0.17, 0.006], [0, 0, -0.75]);
    for (let tick = 0; tick < 7; tick++) {
      const turn = -2 + (tick / 6) * 4;
      const at: Point = [Math.sin(turn) * 0.155, 1.52 + Math.cos(turn) * 0.155, 1.706];
      kit.slab('solid', DARK, at, [0.012, 0.045, 0.004], [0, 0, -turn]);
    }
  });
  kit.shape(bevelled(0.98, 0.66, 0.12, 0.02), 'solid', IRON, [0, 0.42, 1.73], WHOLE);
  kit.box('glow', lit(0xff8a3a, 1.5), [0, 0.24, 1.75], [0.72, 0.36, 0.1]);
  for (const x of [-0.24, -0.08, 0.08, 0.24]) kit.slab('solid', IRON, [x, 0.42, 1.81], [0.04, 0.38, 0.03]);
  kit.slab('solid', IRON, [0, 0.42, 1.815], [0.74, 0.04, 0.03]);
}

/** The copper pot, its swan's neck, and the tub where the good part comes out. */
export function still(kit: StreetKit, [x, y, z]: Point, s: number) {
  if (kit.fine) {
    kit.within(new THREE.Matrix4().makeTranslation(x, y, z).scale(new THREE.Vector3(s, s, s)), () => {
      copperPot(kit, s);
      const wide = 1.02 / COOPED.thick;
      const by: Point = [wide, 2.6 / COOPED.tall, wide];
      kit.shape(CASK_BOARDS, 'solid', 0x9a6238, [2.95, 0, 0], by);
      kit.shape(CASK_HOOPS, 'solid', IRON, [2.95, 0, 0], by);
      kit.shape(turned('still collar', band(0.18, 2.44, 0.12, 0.08), 20), 'solid', BRASS, [2.95, 0, 0], WHOLE);
      peg(kit, 'solid', BRASS, [2.95, 0.62, 0.8], [2.95, 0.62, 1.22], 0.045);
      peg(kit, 'solid', BRASS, [2.95, 0.64, 1.19], [2.95, 0.5, 1.19], 0.04);
      peg(kit, 'solid', BRASS, [2.95, 0.62, 1.08], [2.95, 0.76, 1.08], 0.02);
      peg(kit, 'solid', 0xb3262a, [2.85, 0.76, 1.08], [3.05, 0.76, 1.08], 0.022);
      cask(kit, [2.95, 0, 1.42], 0.4);
    });
    return;
  }
  const copper = lit(COPPER, 1.1);
  const dark = tinted(COPPER, 0.6);
  kit.at(x, y, z, 0, () => {
    kit.shape(DRUM, 'wall', 0xffffff, [0, 0, 0], [1.75 * s, 0.9 * s, 1.75 * s]);
    kit.box('glow', lit(0xff8a3a, 1.5), [0, 0.2 * s, 1.68 * s], [0.8 * s, 0.5 * s, 0.2 * s]);
    kit.shape(DRUM, 'solid', copper, [0, 0.9 * s, 0], [1.6 * s, 1.1 * s, 1.6 * s]);
    kit.shape(DOME, 'solid', copper, [0, 2 * s, 0], [1.6 * s, 1.35 * s, 1.6 * s]);
    for (const at of [1.9, 0.94]) kit.shape(DRUM, 'solid', dark, [0, at * s, 0], [1.66 * s, 0.15 * s, 1.66 * s]);
    kit.shape(CONE, 'solid', copper, [0, 3 * s, 0], [0.72 * s, 3.6 * s, 0.72 * s]);
    for (const [i, [nx, ny, , r]] of NECK.entries()) {
      if (i === 0) continue;
      const [px, py] = NECK[i - 1];
      kit.rod('solid', copper, [px * s, py * s, 0], [nx * s, ny * s, 0], r * s);
    }
    kit.shape(DRUM, 'solid', OAK, [2.95 * s, 0, 0], [0.95 * s, 2.6 * s, 0.95 * s]);
    kit.shape(DISC, 'solid', darker(OAK, 0.8), [2.95 * s, 2.59 * s, 0], [0.95 * s, 0.95 * s, 1], [-Math.PI / 2, 0, 0]);
    for (const at of [0.3, 1.3, 2.3])
      kit.shape(DRUM, 'solid', IRON, [2.95 * s, at * s, 0], [0.98 * s, 0.1 * s, 0.98 * s]);
  });
}

/** A heart of lamps for people to stand in front of. */
export function heartOfLamps(kit: StreetKit, [x, y, z]: Point, size: number) {
  const count = kit.fine ? 34 : 22;
  const spot = (i: number): Point => {
    const t = (i / count) * Math.PI * 2;
    const [dx, dy] = [
      16 * Math.sin(t) ** 3,
      13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t),
    ];
    return [x + (dx / 32) * size, y + ((dy + 17) / 32) * size, z];
  };
  if (kit.fine) {
    const line = new THREE.CatmullRomCurve3(
      Array.from({ length: 48 }, (_, i) => new THREE.Vector3(...spot((i / 48) * count))),
      true
    );
    const tube = new THREE.TubeGeometry(line, 96, 0.09, 9, true);
    kit.shape(tube, 'solid', 0x8c1a26, [0, 0, 0], WHOLE);
    tube.dispose();
  }
  for (let i = 0; i < count; i++) {
    if (!kit.fine) kit.rod('solid', 0x8c1a26, spot(i), spot(i + 1), 0.1);
    const [bx, by, bz] = spot(i);
    const glow = i % 2 ? lit(0xff4a4a, 1.7) : lit(0xffd9a0, 1.8);
    kit.ball('glow', glow, [bx, by, bz + 0.12], [0.11, 0.11, 0.11]);
    if (kit.fine) kit.shape(BALL, 'glow', glow, [bx, by, bz - 0.11], [0.09, 0.09, 0.09]);
  }
  const top: Point = [x, y + 0.25 * size, z - 0.05];
  for (const side of [-1, 1]) {
    const foot: Point = [x + side * 1.1, 0.12, z - 0.5];
    if (kit.fine) peg(kit, 'solid', DARK, top, foot, 0.05);
    else kit.rod('solid', DARK, top, foot, 0.06);
    if (kit.fine) kit.shape(bevelled(0.34, 0.05, 0.34, 0.012), 'solid', DARK, [foot[0], 0.17, foot[2]], WHOLE);
  }
}
