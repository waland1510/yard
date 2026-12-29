import * as THREE from 'three';
import { TONGUE } from './awnings';
import type { Reach } from './district-look';
import { growBush, growHedge, underLeaves } from './foliage';
import { bushColours } from './foliage-season';
import type { Spray } from './foliage-sheet';
import { FINE_RING, pierced, reveal, wallSkin } from './front-shapes';
import { BALL } from './goods-shapes';
import type { Profile } from './lathe';
import type { Canvas } from './market-stall';
import { makeRng } from './rng';
import { type StillLook, type StillPose, stillFigure } from './still-figure';
import { bevelled, turned } from './street-furniture';
import { BULB, type Layer, type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';
import { FRONTAGE } from './street-plan';
import { CORNER } from './street-site';

type Rng = () => number;

export const WHOLE: Point = [1, 1, 1];
const WHITE = 0xffffff;
const IRON = 0x17191d;
const BRASS = 0x9a7836;

/** Must draw once from the street's rng on either tier, or the layouts drift apart. */
const ownRng = (rng: Rng) => makeRng(rng() * 2 ** 32);

export const metal = ({ fine }: StreetKit): Layer => (fine ? 'iron' : 'trim');

export const darker = (colour: Shade, by: number): THREE.Color => shade(colour).clone().multiplyScalar(by);

const PEG = turned(
  'peg',
  [
    [0.001, 0],
    [0.94, 0],
    [1, 0.02],
    [1, 0.98],
    [0.94, 1],
    [0.001, 1],
  ],
  14
);

export function peg(kit: StreetKit, layer: Layer, colour: Shade, from: Point, to: Point, radius: number) {
  const run = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const long = run.length();
  const lie = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.normalize());
  kit.within(new THREE.Matrix4().makeRotationFromQuaternion(lie).setPosition(...from), () =>
    kit.shape(PEG, layer, colour, [0, 0, 0], [radius, long, radius])
  );
}

export function bulb(kit: StreetKit, layer: Layer, colour: Shade, [x, y, z]: Point, radius: number, hang = 0) {
  if (!kit.fine || kit.seenFrom(x, y, z) > 0) {
    kit.bud(layer, colour, [x, y, z], radius * 1.15, x);
    return;
  }
  kit.shape(BALL, layer, colour, [x, y, z], [radius, radius * 1.12, radius]);
  if (hang) kit.rod('iron', 0x2a2628, [x, y + radius * 0.8, z], [x, y + hang, z], radius * 0.5);
}

export function clerk(kit: StreetKit, look: StillLook, pose: StillPose, at: Point, yaw = 0) {
  const { body, head } = stillFigure(look, pose, kit.seenFrom() === 0 ? 'near' : 'far');
  kit.at(...at, yaw, () => {
    for (const part of [body, ...head]) {
      kit.shape(part, 'ware', 0xffffff, [0, 0, 0], WHOLE);
      part.dispose();
    }
  });
}

const seams = ([a, b, c]: Point, [d, e, f]: Point): Point => [a + d, b + e, c + f];

/** Must not use the `cloth` layer: in a street that one shows the atlas of signs. */
export const STREET_CANVAS: Canvas = {
  sheet: (kit, colour, origin, across, up, _, top = colour) => {
    const back: Point = [-across[0], -across[1], -across[2]];
    kit.sheet('solid', colour, origin, across, up, top);
    kit.sheet('solid', darker(colour, 0.62), seams(origin, across), back, up, darker(top, 0.62));
  },
  scallop: (kit, colour, at, width) => kit.shape(TONGUE, 'solid', colour, at, [width, 0.1, 1]),
};

interface Bush {
  size: Point;
  colours: readonly number[];
  spray?: Spray;
  cards?: number;
  leaf?: number;
}

/** Must not ask `bushColours` itself: a stall may be built when the season is no longer known. */
export function shrub(kit: StreetKit, rng: Rng, spec: Bush, at: Point) {
  if (!kit.fine) return;
  const leaves = growBush(rng, spec);
  kit.shape(leaves, 'leaf', WHITE, at, WHOLE);
  leaves.dispose();
}

export function hedge(kit: StreetKit, rng: Rng, [x, y, z]: Point, [w, h, d]: Point, colours: readonly number[]) {
  const own = ownRng(rng);
  const greens = bushColours(colours);
  if (!kit.fine) {
    kit.slab('solid', tinted(greens[0], 0.8), [x, y + h / 2, z], [w, h, d]);
    return;
  }
  kit.slab('solid', underLeaves(greens[0]), [x, y + (h - 0.07) / 2, z], [w - 0.12, h - 0.07, d - 0.12]);
  const leaves = growHedge(own, { size: [w, h, d], colours: greens });
  kit.shape(leaves, 'leaf', WHITE, [x, y, z], WHOLE);
  leaves.dispose();
}

const ROUND = 9;
const BALL_FINIAL: Profile = [
  [0.17, 0],
  [0.17, 0.03],
  [0.1, 0.06],
  [0.075, 0.1],
  [0.11, 0.135],
  ...Array.from({ length: ROUND + 1 }, (_, i) => {
    const angle = -0.95 + ((Math.PI / 2 + 0.95) * i) / ROUND;
    return [Math.max(0.001, Math.cos(angle) * 0.2), 0.32 + Math.sin(angle) * 0.2] as const;
  }),
];

export function pier(kit: StreetKit, x: number, z: number, stone: Shade) {
  kit.at(x, 0, z, 0, () => {
    if (!kit.fine) {
      kit.slab('solid', stone, [0, 0.81, 0], [0.48, 1.62, 0.48]);
      kit.slab('solid', stone, [0, 1.7, 0], [0.62, 0.16, 0.62]);
      kit.shape(turned('pier ball', BALL_FINIAL, 9), 'solid', stone, [0, 1.76, 0], WHOLE);
      return;
    }
    const block = (w: number, h: number, y: number, tone: Shade = stone, edge = 0.012) =>
      kit.shape(bevelled(w, h, w, edge), 'solid', tone, [0, y + h / 2, 0], WHOLE);
    block(0.6, 0.17, 0, darker(stone, 0.86), 0.02);
    block(0.53, 0.05, 0.17, darker(stone, 0.94));
    block(0.46, 1.4, 0.22);
    block(0.5, 0.035, 1.6);
    block(0.55, 0.04, 1.635);
    block(0.62, 0.07, 1.675, stone, 0.018);
    block(0.5, 0.035, 1.745);
    for (let side = 0; side < 4; side++)
      kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
        kit.shape(bevelled(0.3, 1.16, 0.03, 0.014), 'solid', darker(stone, 0.9), [0, 0.92, 0.228], WHOLE);
        kit.shape(bevelled(0.22, 1.08, 0.02, 0.009), 'solid', stone, [0, 0.92, 0.244], WHOLE);
      });
    kit.shape(turned('pier ball', BALL_FINIAL, 28), 'solid', stone, [0, 1.78, 0], WHOLE);
  });
}

const swanNeck = (t: number) => 1.16 + 0.42 * (1 - t) ** 2.4;
const SWAN = Array.from({ length: 11 }, (_, i) => i / 10);
const NECK = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3(SWAN.map((t) => new THREE.Vector3(t, swanNeck(t), 0))),
  16,
  0.017,
  6
);

export function gateLeaf(kit: StreetKit, iron: Shade = IRON) {
  if (!kit.fine) {
    for (const y of [0.14, 0.64, 1.18]) kit.slab('trim', iron, [0.5, y, 0], [1, 0.04, 0.03]);
    for (let i = 0; i < 6; i++) {
      const top = swanNeck(i / 5) + 0.06;
      kit.slab('trim', iron, [i / 5, (0.1 + top) / 2, 0], [0.03, top - 0.1, 0.03]);
    }
    return;
  }
  const rail = (y: number, h: number) => kit.shape(bevelled(1, h, 0.032, 0.006), 'iron', iron, [0.5, y, 0], [1, 1, 1]);
  rail(0.13, 0.035);
  rail(0.62, 0.03);
  rail(0.72, 0.02);
  kit.shape(NECK, 'iron', iron, [0, 0, 0], WHOLE);
  for (const [t, thick] of [
    [0, 0.045],
    [1, 0.036],
  ])
    kit.shape(bevelled(thick, 1, thick, 0.008), 'iron', iron, [t, swanNeck(t) / 2 + 0.05, 0], [1, swanNeck(t), 1]);
  for (const t of [0, 1]) kit.ball('iron', iron, [t, swanNeck(t) + 0.12, 0], [0.036, 0.05, 0.036]);
  for (let i = 1; i < 9; i++) {
    const t = i / 9;
    kit.rod('iron', iron, [t, 0.12, 0], [t, swanNeck(t) + 0.06, 0], 0.0085);
    kit.shape(BULB, 'iron', iron, [t, swanNeck(t) + 0.11, 0], [0.018, 0.062, 0.018]);
    kit.shape(FINE_RING, 'iron', iron, [t - 0.055, 0.67, 0], [0.042, 0.042, 0.1]);
    if (i > 8) continue;
    kit.rod('iron', iron, [t - 0.055, 0.12, 0], [t - 0.055, 0.4, 0], 0.0075);
    kit.shape(BULB, 'iron', iron, [t - 0.055, 0.44, 0], [0.015, 0.05, 0.015]);
  }
  kit.shape(bevelled(0.05, 0.12, 0.06, 0.008), 'iron', BRASS, [0.95, 0.95, 0], WHOLE);
  for (const side of [-1, 1])
    kit.shape(FINE_RING, 'iron', BRASS, [0.93, 0.93, side * 0.045], [0.035, 0.035, 0.12], [0.2 * side, 0, 0]);
}

interface GardenWall {
  wall: Shade;
  coping: Shade;
  door: Shade;
  climber: readonly number[];
  height?: number;
}

const DOOR = { w: 1.04, h: 2.04 };
const TALL = 2.45;
const LONG = 9;

function plankDoor(kit: StreetKit, paint: Shade) {
  const { w, h } = DOOR;
  if (!kit.fine) {
    kit.sheet('trim', darker(paint, 0.8), [-w / 2, 0, 0], [w, 0, 0], [0, h, 0], paint);
    return;
  }
  const planks = 6;
  const each = (w - 0.1) / planks;
  kit.sheet('trim', darker(paint, 0.25), [-w / 2, 0, 0], [w, 0, 0], [0, h, 0]);
  for (const side of [-1, 1])
    kit.shape(bevelled(0.05, h, 0.07, 0.008), 'iron', darker(paint, 0.85), [side * (w / 2 - 0.025), h / 2, 0], WHOLE);
  kit.shape(bevelled(w, 0.05, 0.07, 0.008), 'iron', darker(paint, 0.85), [0, h - 0.025, 0], WHOLE);
  for (let i = 0; i < planks; i++)
    kit.shape(
      bevelled(each - 0.007, h - 0.08, 0.03, 0.006),
      'iron',
      darker(paint, 0.86 + ((i * 5) % 4) * 0.06),
      [(i - (planks - 1) / 2) * each, (h - 0.08) / 2 + 0.02, 0.018],
      WHOLE
    );
  for (const y of [0.42, 1.62]) {
    kit.shape(bevelled(0.72, 0.055, 0.014, 0.004), 'iron', IRON, [-w / 2 + 0.41, y, 0.039], WHOLE);
    kit.shape(BULB, 'iron', IRON, [-w / 2 + 0.78, y, 0.039], [0.06, 0.045, 0.01]);
    for (let i = 0; i < 4; i++) kit.ball('iron', IRON, [-w / 2 + 0.14 + i * 0.18, y, 0.046], [0.013, 0.013, 0.01]);
  }
  kit.shape(bevelled(0.09, 0.2, 0.014, 0.004), 'iron', IRON, [w / 2 - 0.17, 1.02, 0.039], WHOLE);
  kit.shape(FINE_RING, 'iron', IRON, [w / 2 - 0.17, 1.0, 0.062], [0.048, 0.048, 0.13], [0.22, 0, 0]);
}

function wallPiece(kit: StreetKit, width: number, { wall, coping, door, height = TALL }: GardenWall) {
  const gate = { x: -0.35, y: 0, ...DOOR };
  pierced(width, height, [gate], wallSkin(kit, darker(wall, 0.84), wall, height));
  reveal(kit, gate, 0.17, darker(coping, 0.85));
  kit.at(gate.x, 0, -0.17, 0, () => plankDoor(kit, door));
  if (!kit.fine) {
    kit.box('solid', coping, [0, height, -0.14], [width, 0.1, 0.42]);
    return;
  }
  const stones = Math.round(width / 0.78);
  for (let i = 0; i < stones; i++)
    kit.shape(
      bevelled(0.98, 0.09, 0.44, 0.022),
      'solid',
      darker(coping, 0.86 + kit.extra() * 0.18),
      [((i + 0.5) / stones - 0.5) * width, height + 0.045, -0.14],
      [width / stones, 1, 1]
    );
  kit.box('solid', darker(coping, 0.8), [0, height - 0.07, 0.02], [width, 0.05, 0.05]);
  kit.shape(bevelled(DOOR.w + 0.36, 0.2, 0.1, 0.014), 'solid', coping, [gate.x, DOOR.h + 0.1, 0.02], WHOLE);
  kit.shape(bevelled(DOOR.w + 0.2, 0.1, 0.34, 0.014), 'solid', darker(coping, 0.9), [gate.x, 0.05, 0.05], WHOLE);
}

const CORNER_HOUSES: Reach = [FRONTAGE + CORNER, FRONTAGE + CORNER];

export function shutSides(kit: StreetKit, rng: Rng, to: number, look: GardenWall, reach: Reach = CORNER_HOUSES) {
  const own = ownRng(rng);
  const { height = TALL } = look;
  for (const [i, side] of [-1, 1].entries()) {
    const from = reach[i];
    const width = to - from;
    kit.at(side * (FRONTAGE + 0.04), 0, (from + to) / 2, (-side * Math.PI) / 2, () => {
      kit.stall((near) => wallPiece(near, width, look), { plain: true });
      for (const [x, y, w, h] of [
        [width / 2 - 0.9, height - 0.3, 0.8, 0.55],
        [width / 2 - 1.2, height - 0.95, 0.42, 0.5],
        [-width / 2 + 0.8, height - 0.25, 0.6, 0.42],
        ...(width > LONG
          ? [
              [-width / 4, height - 0.2, 0.9, 0.5],
              [-width / 4 - 0.5, height - 0.8, 0.5, 0.6],
            ]
          : []),
      ])
        shrub(
          kit,
          own,
          { size: [w, h, 0.15], colours: bushColours(look.climber), spray: 'broad', cards: 70, leaf: 0.27 },
          [x, y, 0.06]
        );
    });
  }
}
