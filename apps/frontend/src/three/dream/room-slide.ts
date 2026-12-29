import * as THREE from 'three';
import type { Interior } from '../interior';
import type { Span } from '../saloon-kit';
import { type Spot, type TubeKit, tubeLight } from '../tube-light';
import { closeDoll } from './close-doll';
import {
  boards,
  CLOTH,
  DOLLS,
  discoBall,
  doll,
  fairyLights,
  PLASTIC,
  puffyHeart,
  SILVER,
  SUGAR,
  slab,
  type Tile,
  tiles,
} from './room-kit';
import { dreamPrints } from './room-prints';
import { CEILING, DOLL, DOORWAY, FLOOR, MOUTH, overDoor, PODIUM, RACK, TOWER, within } from './room-slide-plan';
import { hung } from './room-toys';

const DADO = 0.95;
const APEX = 3.42;
const [DOOR_EDGE, BACK_EDGE] = [0.5, 2.36];

const onWall = (turn: number, y: number, off = 0): Spot => {
  const reach = within(y) - off;
  return [Math.sin(turn) * reach, y, TOWER.z + Math.cos(turn) * reach];
};

const PAPER = { gloss: 0.32 };

const FLANKS: readonly Span[] = [
  [DOOR_EDGE, BACK_EDGE],
  [-BACK_EDGE, -DOOR_EDGE],
];

function walls(kit: TubeKit, fine: boolean) {
  const wide = fine ? 0.115 : 0.23;
  const pieces: Tile[] = [];
  const stripe = (from: number, to: number, low: number, high: number, colour: number) =>
    pieces.push({
      corners: [onWall(from, low), onWall(to, low), onWall(to, high), onWall(from, high)],
      colour,
      tones: [0.86, 0.86, 1, 1],
    });
  for (const [from, to] of FLANKS) {
    boards(kit, onWall, [from, to], [FLOOR, DADO], SUGAR.hot, fine ? 0.1 : 0.2);
    const count = Math.round((to - from) / wide);
    const each = (to - from) / count;
    for (let i = 0; i < count; i++)
      stripe(from + i * each, from + (i + 1) * each, DADO, CEILING, i % 2 ? SUGAR.petal : SUGAR.rose);
    const line = (y: number, off: number, steps: number) =>
      Array.from({ length: steps + 1 }, (_, i) => onWall(from + ((to - from) * i) / steps, y, off));
    kit.pipe(line(DADO, 0.012, fine ? 14 : 7), 0.022, SUGAR.gold, SILVER, fine ? 6 : 4);
    kit.pipe(line(FLOOR + 0.03, 0.01, fine ? 14 : 7), 0.03, SUGAR.pearl, PLASTIC, fine ? 5 : 4);
  }
  const over = fine ? 9 : 5;
  for (let i = 0; i < over; i++) {
    const [from, to] = [i, i + 1].map((k) => ((k / over) * 2 - 1) * DOOR_EDGE);
    const [low, next] = [from, to].map((turn) => overDoor(Math.sin(turn) * within(2)));
    pieces.push({
      corners: [onWall(from, low), onWall(to, next), onWall(to, CEILING), onWall(from, CEILING)],
      colour: i % 2 ? SUGAR.petal : SUGAR.rose,
    });
  }
  tiles(kit, pieces, PAPER);
  if (!fine) return;
  for (const [from, to] of FLANKS)
    for (let turn = from + wide * 1.5; turn < to; turn += wide * 4)
      for (const y of [1.45, 2.05])
        kit.shape(puffyHeart(0.075, 0.03, 12, 2, false), SUGAR.hot, onWall(turn, y, 0.004), PLASTIC, [
          0,
          turn + Math.PI,
          0,
        ]);
}

function tent(kit: TubeKit, fine: boolean) {
  const count = fine ? 24 : 12;
  const pieces: Tile[] = [];
  const inks = [SUGAR.hot, SUGAR.pearl];
  const spot = (turn: number, y: number, reach: number): Spot => [
    Math.sin(turn) * reach,
    y,
    TOWER.z + Math.cos(turn) * reach,
  ];
  const rim = within(CEILING) + 0.02;
  for (let i = 0; i < count; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / count) * Math.PI * 2);
    const colour = inks[i % 2];
    pieces.push({
      corners: [spot(a, CEILING, rim), spot(b, CEILING, rim), spot(b, 3.12, rim * 0.5), spot(a, 3.12, rim * 0.5)],
      colour,
      tones: [0.95, 0.95, 0.85, 0.85],
    });
    const tip = spot(a, APEX, 0.01);
    pieces.push({
      corners: [spot(a, 3.12, rim * 0.5), spot(b, 3.12, rim * 0.5), tip, tip],
      colour,
      tones: [0.85, 0.85, 0.7, 0.7],
    });
    const drops = fine ? 4 : 2;
    for (let k = 0; k < drops; k++) {
      const [from, to] = [k, k + 1].map((step) => a + ((b - a) * step) / drops);
      const deep = (step: number) => CEILING - 0.07 - 0.1 * Math.sin((step / drops) * Math.PI);
      pieces.push({
        corners: [
          spot(from, deep(k), rim - 0.05),
          spot(to, deep(k + 1), rim - 0.05),
          spot(to, CEILING + 0.01, rim - 0.04),
          spot(from, CEILING + 0.01, rim - 0.04),
        ],
        colour: inks[(i + 1) % 2],
        tones: [1, 1, 0.8, 0.8],
      });
    }
  }
  tiles(kit, pieces, CLOTH);
  discoBall(kit, [0, 2.7, TOWER.z], fine ? 0.13 : 0.12, APEX - 0.05, fine);
  if (!fine) return;
  const hooks = Array.from({ length: 9 }, (_, i): Spot => spot((i / 8) * Math.PI * 2 + 0.2, 2.72, within(2.72) - 0.05));
  fairyLights(kit, hooks, 6, 0.09, 2);
}

function ground(kit: TubeKit, fine: boolean) {
  const rings = fine ? [0, 0.16, 0.34, 0.54, 0.76, 0.98, 1.2] : [0, 0.4, 0.8, 1.2];
  const count = fine ? 24 : 16;
  const twist = fine ? 0.16 : 0.32;
  const pieces: Tile[] = [];
  const spot = (ring: number, k: number): Spot => {
    const turn = (k / count) * Math.PI * 2 + ring * twist;
    return [Math.sin(turn) * rings[ring], FLOOR, TOWER.z + Math.cos(turn) * rings[ring]];
  };
  const shade = (ring: number) => 1 - 0.4 * THREE.MathUtils.smoothstep(rings[ring], 0.75, 1.15);
  for (let ring = 0; ring + 1 < rings.length; ring++)
    for (let k = 0; k < count; k++)
      pieces.push({
        corners: [spot(ring, k), spot(ring + 1, k), spot(ring + 1, k + 1), spot(ring, k + 1)],
        colour: Math.floor(k / 2) % 2 ? SUGAR.hot : SUGAR.pearl,
        tones: [shade(ring), shade(ring + 1), shade(ring + 1), shade(ring)],
      });
  tiles(kit, pieces, { gloss: 0.6 });
  const sill = DOORWAY.front + 1.28;
  slab(kit, [DOORWAY.half * 2, 0.04, sill], SUGAR.gold, [0, FLOOR - 0.022, DOORWAY.front - sill / 2], SILVER, 0.008);
}

const dome = (radius: number, sides: number) =>
  new THREE.SphereGeometry(radius, sides, 2, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);

function start(kit: TubeKit, fine: boolean) {
  const { y, z, radius } = MOUTH;
  const board = new THREE.Shape([
    new THREE.Vector2(-1.02, FLOOR),
    new THREE.Vector2(1.02, FLOOR),
    new THREE.Vector2(0.74, CEILING + 0.05),
    new THREE.Vector2(-0.74, CEILING + 0.05),
  ]);
  board.holes.push(new THREE.Path().absarc(0, y, radius, 0, Math.PI * 2, true));
  kit.shape(new THREE.ShapeGeometry(board, fine ? 20 : 10), SUGAR.aqua, [0, 0, z], PLASTIC);
  kit.shape(new THREE.TorusGeometry(radius + 0.035, 0.06, fine ? 9 : 5, fine ? 40 : 20), SUGAR.hot, [0, y, z + 0.02], {
    gloss: 0.8,
  });
  const bulbs = fine ? 26 : 13;
  for (let i = 0; i < bulbs; i++) {
    const turn = (i / bulbs) * Math.PI * 2;
    const reach = radius + 0.15;
    const at: Spot = [Math.cos(turn) * reach, y + Math.sin(turn) * reach, z + 0.022];
    if (at[1] > PODIUM.top + 0.04) kit.glow(dome(0.027, fine ? 12 : 6), i % 2 ? 0xffd6e8 : 0xfff2c4, 2.1, at);
  }
  kit.shape(
    new THREE.RingGeometry(radius + 0.09, radius + 0.21, fine ? 40 : 20),
    SUGAR.pearl,
    [0, y, z + 0.006],
    PLASTIC
  );
  for (const side of [1, -1]) {
    kit.shape(puffyHeart(0.2, 0.09, fine ? 20 : 12), SUGAR.hot, [side * 0.62, 2.12, z + 0.03], PLASTIC, [
      0,
      0,
      side * -0.2,
    ]);
    const grip = side * 0.8;
    kit.pipe(
      [
        [grip, 0.85, z],
        [grip, 0.88, z + 0.07],
        [grip, 1.05, z + 0.09],
        [grip, 1.25, z + 0.09],
        [grip, 1.42, z + 0.07],
        [grip, 1.45, z],
      ],
      0.02,
      SUGAR.gold,
      SILVER,
      fine ? 7 : 4,
      fine ? 2 : 1
    );
  }

  const { front, half, top } = PODIUM;
  const deep = front - z;
  const rows = [0, 0.25, 0.5, 0.75, 1].map((share) => share * deep);
  const wall = (back: number) => Math.sqrt((within(top) + 0.02) ** 2 - (front - back - TOWER.z) ** 2);
  const outline = new THREE.Shape([
    ...rows.map((back) => new THREE.Vector2(wall(back), back)),
    ...rows.map((back) => new THREE.Vector2(-wall(back), back)).reverse(),
  ]);
  const podium = new THREE.ExtrudeGeometry(outline, { depth: top - FLOOR, bevelEnabled: false });
  kit.shape(podium.rotateX(-Math.PI / 2), SUGAR.rose, [0, FLOOR, front], PLASTIC);
  slab(kit, [half * 1.6, 0.012, deep - 0.12], SUGAR.pearl, [0, top + 0.003, front - deep / 2], { gloss: 0.5 }, 0.005);
  kit.glow(new THREE.BoxGeometry(1.9, 0.014, 0.012), 0xffa6d6, 1.6, [0, FLOOR + 0.035, front + 0.006]);
  if (fine)
    kit.shape(puffyHeart(0.26, 0.016, 24, 2, false), SUGAR.hot, [0, top + 0.01, front - deep / 2], CLOTH, [
      -Math.PI / 2,
      0,
      0,
    ]);
}

function rack(kit: TubeKit, fine: boolean) {
  const { x, z, wide, long, high } = RACK;
  slab(kit, [wide, high - 0.05, long], SUGAR.aqua, [x, FLOOR + (high - 0.05) / 2, z], PLASTIC, 0.03);
  slab(kit, [wide + 0.03, 0.05, long + 0.03], SUGAR.pearl, [x, FLOOR + high - 0.03, z], PLASTIC, 0.015);
  const inks = [SUGAR.rose, SUGAR.lemon, SUGAR.lilac, SUGAR.hot, SUGAR.petal, SUGAR.lemon, SUGAR.rose];
  for (const [i, colour] of inks.entries()) {
    const at: Spot = [x - 0.065 + 0.13 * (i % 2), FLOOR + high + 0.06 + 0.05 * Math.sin(i * 2.3), z - 0.21 + 0.07 * i];
    const lean: Spot = [0.1 * Math.sin(i * 1.9), 0, 0.09 * Math.cos(i * 2.7)];
    kit.shape(new THREE.CylinderGeometry(0.052, 0.052, 0.42, fine ? 10 : 6, 1, true), colour, at, CLOTH, lean);
    const top = new THREE.CircleGeometry(0.052, fine ? 10 : 6).rotateX(-Math.PI / 2).translate(0, 0.205, 0);
    kit.shape(top, SUGAR.pearl, at, CLOTH, lean);
    if (fine) {
      const roll = new THREE.TorusGeometry(0.028, 0.006, 3, 10).rotateX(-Math.PI / 2).translate(0, 0.207, 0);
      kit.shape(roll, colour, at, CLOTH, lean);
    }
  }
}

function host(kit: TubeKit, fine: boolean) {
  const wave = {
    hips: 0.94,
    lean: 0.02,
    glance: 0.12,
    nod: 0.04,
    feet: [
      [0.09, 0.08, 0.02],
      [-0.1, 0.08, -0.02],
    ],
    hands: [
      [0.25, 0.93, 0.12],
      [-0.44, 1.74, 0.06],
    ],
    curl: 0.2,
  } as const;
  // Any nearer to the round wall, the left elbow goes through it.
  const at: Spot = [DOLL.x - 0.1, FLOOR, DOLL.z - 0.02];
  (fine ? closeDoll : doll)(kit, DOLLS.honey, wave, at, -Math.PI / 2 + 0.42);
}

const MIRROR = { turn: 1.98, y: 1.6, lean: 0.06, size: 0.62 };

function mirrorFrame(kit: TubeKit) {
  const { turn, y, lean, size } = MIRROR;
  const [half, tall, rim] = [0.25 * size, 0.35 * size, 0.024];
  const place = new THREE.Matrix4().makeRotationY(Math.PI + turn).multiply(new THREE.Matrix4().makeRotationX(lean));
  place.setPosition(...onWall(turn, y, 0.03));
  const facing = new THREE.Euler().setFromRotationMatrix(place);
  const on = (x: number, up: number, out: number): Spot => new THREE.Vector3(x, up, out).applyMatrix4(place).toArray();
  const turned: Spot = [facing.x, facing.y, facing.z];
  for (const way of [1, -1]) {
    slab(kit, [half * 2 + rim * 2, rim, 0.024], SUGAR.gold, on(0, way * (tall + rim / 2), 0), SILVER, 0.008, turned);
    slab(kit, [rim, tall * 2 + rim, 0.02], SUGAR.gold, on(way * (half + rim / 2), 0, 0), SILVER, 0.008, turned);
  }
  kit.shape(puffyHeart(0.062, 0.03, 14, 2, false), SUGAR.hot, on(0, tall + rim * 1.2, 0.012), PLASTIC, turned);
}

function printsOf() {
  const poster = (turn: number, y: number) => {
    const [x, , z] = onWall(turn, y, 0.03);
    return [x, y, z] as const;
  };
  return [
    hung('slideway', [0, 2.1, MOUTH.z + 0.012]),
    hung('mats', [RACK.x + RACK.wide / 2 + 0.006, FLOOR + 0.36, RACK.z], Math.PI / 2),
    hung('rules', poster(-1.02, 1.72), Math.PI - 1.02, 0.06),
    hung('tower', poster(MIRROR.turn, MIRROR.y), Math.PI + MIRROR.turn, MIRROR.lean, MIRROR.size),
  ];
}

const light = () =>
  tubeLight(
    [
      { at: [0, 2.45], gap: 0, first: 0, span: [-2.9, -1.7], colour: 0xffeadb, power: 0.62, reach: 1.5 },
      { at: [0, MOUTH.y], gap: 0, first: 0, span: [-3.02, -2.98], colour: 0xff9ccd, power: 0.55, reach: 0.8 },
      { at: [0, 1.5], gap: 0, first: 0, span: [-0.95, -0.9], colour: 0xf4f1ff, power: 0.5, reach: 0.9 },
    ],
    0x6b4f60,
    [0, 100, 1]
  );

export const slideInterior: Interior = {
  key: 'dream-slide',
  reach: 11,
  print: { picture: dreamPrints.picture, gloss: 0.3 },
  parts: [
    {
      light,
      daylight: 0x8f7d88,
      build: (kit, fine) => {
        walls(kit, fine);
        tent(kit, fine);
        ground(kit, fine);
        start(kit, fine);
        rack(kit, fine);
        mirrorFrame(kit);
        host(kit, fine);
      },
      prints: printsOf,
    },
  ],
};
