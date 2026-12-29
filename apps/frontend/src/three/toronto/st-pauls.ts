import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { peg, WHOLE } from '../court-kit';
import { flatUv, made } from '../front-shapes';
import type { Steps } from '../in-turns';
import type { UvRect } from '../mesh-batch';
import { type Joint, limb } from '../stagecraft/bank-limb';
import type { Painter } from '../street-atlas';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { LABEL, noRaccoons, raidedBin } from './kerb-finds';
import { behindGlass } from './lobbies';
import { balloons, CONCRETE, cnTower, DARK, STEEL, screen } from './pieces';
import { rocco } from './rocco';
import { ledBoard, shopBoard } from './signs';
import { concourse, hallTiles } from './st-pauls-art';
import { hallFolk, serveHall } from './st-pauls-hall';
import { raze } from './tower-hill-raze';

const CENTRE = { x: -2, z: -34 };
const [RADIUS, WALL, RISE] = [16.4, 6.6, 11.6];
const BLUE = 0x2f6fc4;
const SHELL = 0xf6f7f4;
const GORE = 0.13 * Math.PI;
const SIDES = [-1, 1] as const;
const roofing = new THREE.SphereGeometry(1, 3, 9, 0, GORE, 0, Math.PI / 2);

/** Runs of roof that slide under one another: where each starts, how many gores it has, and its size. */
const PANELS = [
  [0.97 * Math.PI, 10, 1],
  [0.22 * Math.PI, 1, 0.965],
  [0.31 * Math.PI, 1, 0.93],
] as const;

const ribbed: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#c3cad0';
  for (let i = 0; i < 4; i++) ctx.fillRect((i / 4) * w, 0, w * 0.035, h);
  ctx.fillStyle = '#dfe3e6';
  for (let i = 1; i < 10; i++) ctx.fillRect(0, (i / 10) * h, w, 2);
};

function roof(kit: StreetKit, skin: UvRect) {
  for (const [from, gores, size] of PANELS) {
    const [r, rise] = [RADIUS * size, RISE * size];
    for (let i = 0; i < gores; i++)
      kit.shape(roofing, 'cloth', SHELL, [0, WALL + 0.5, 0], [r, rise, r], [0, from + i * GORE, 0], skin);
    for (const phi of [from, from + gores * GORE]) {
      const seam = limb(
        Array.from({ length: 9 }, (_, step): Joint => {
          const tilt = (step / 8) * (Math.PI / 2);
          const out = Math.sin(tilt) * r;
          return [-Math.cos(phi) * out, WALL + 0.5 + Math.cos(tilt) * rise, Math.sin(phi) * out, 0.32];
        }),
        { sides: kit.fine ? 9 : 5, steps: kit.fine ? 20 : 10 }
      );
      kit.shape(seam, 'solid', 0xdde2e6, [0, 0, 0], WHOLE);
      seam.dispose();
    }
  }
}

const FACETS = 36;
const TURN = (Math.PI * 2) / FACETS;
const across = (radius: number) => radius * Math.tan(TURN / 2);
const WIDE = 2 * across(RADIUS);
const DOORS = 5;
const HALL = { deep: 2.8, floor: 0.07, tall: 2.72, head: 2.42 } as const;

function rim(inner: number, outer: number, tall: number) {
  const [i, o] = [across(inner), across(outer)];
  return made(
    [
      [
        [-o, 0, outer],
        [o, 0, outer],
        [o, tall, outer],
        [-o, tall, outer],
      ],
      [
        [-i, 0, inner],
        [i, 0, inner],
        [o, 0, outer],
        [-o, 0, outer],
      ],
      [
        [-o, tall, outer],
        [o, tall, outer],
        [i, tall, inner],
        [-i, tall, inner],
      ],
    ],
    flatUv
  );
}

const CANOPY = rim(RADIUS - 0.1, RADIUS + 1.55, 0.34);
const EAVES = rim(RADIUS - 0.4, RADIUS + 1.05, 0.9);
const FLOOR = made(
  [
    [
      [-across(RADIUS), 0, RADIUS],
      [across(RADIUS), 0, RADIUS],
      [across(RADIUS - HALL.deep), 0, RADIUS - HALL.deep],
      [-across(RADIUS - HALL.deep), 0, RADIUS - HALL.deep],
    ],
  ],
  ([x, , z]) => [x / WIDE + 0.5, (z - RADIUS) / HALL.deep + 1]
);

interface Halls {
  walls: readonly UvRect[];
  tiles: UvRect;
  folk: readonly THREE.BufferGeometry[][];
}

function gate({ kit, glaze }: Pick<Stage, 'kit' | 'glaze'>, { walls, tiles, folk }: Halls, place: number) {
  const kind = place % walls.length;
  const last = place === 0 ? -1 : place === DOORS * 2 ? 1 : 0;
  const { deep, floor, tall, head } = HALL;
  const back = RADIUS - deep;
  const half = WIDE / 2 - 0.26;
  kit.box('solid', tinted(CONCRETE, 0.96), [0, head, RADIUS], [WIDE, WALL - head, 0.3]);
  kit.shape(FLOOR, 'pane', 0xffffff, [0, floor, 0], WHOLE, [0, 0, 0], tiles);
  kit.shape(FLOOR, 'solid', 0xe9dcc4, [0, tall, 0], [1, -1, 1]);
  kit.pane(walls[kind], 0, floor, back, across(back) * 2, tall - floor);
  kit.at(0, floor, back, 0, () => serveHall(kit, folk, place, kind));
  if (last) {
    const [near, far] = [last * across(RADIUS), last * across(back)];
    const [from, to]: Point[] =
      last > 0
        ? [
            [near, floor, RADIUS],
            [far, floor, back],
          ]
        : [
            [far, floor, back],
            [near, floor, RADIUS],
          ];
    kit.sheet('glow', lit(0xe8c48c, 0.7), from, [to[0] - from[0], 0, to[2] - from[2]], [0, tall - floor, 0]);
  }
  kit.box('glow', lit(0xfff0d2, 1.3), [0, tall - 0.05, RADIUS - 1.2], [1.7, 0.05, 0.16]);
  for (const y of [floor, head - 0.08])
    kit.box('solid', DARK, [0, y, RADIUS + 0.05], [half * 2, y > 1 ? 0.08 : 0.2, 0.09]);
  for (let i = 0; i <= 4; i++)
    kit.box('solid', DARK, [(i / 2 - 1) * half, floor, RADIUS + 0.05], [0.07, head - floor, 0.09]);
  for (let i = 0; i < 4; i++) {
    const x = (i / 2 - 0.75) * half;
    kit.box('solid', STEEL, [x, 1.02, RADIUS + 0.12], [half / 2 - 0.16, 0.045, 0.045]);
  }
  glaze([0, floor, RADIUS + 0.06], [half * 2, head - floor]);
}

function* bowl(stage: Pick<Stage, 'kit' | 'glaze'>, halls: Halls): Steps<void> {
  const { kit } = stage;
  for (let i = -11; i <= 11; i++) {
    kit.at(0, 0, 0, i * TURN, () => {
      if (Math.abs(i) <= DOORS) gate(stage, halls, i + DOORS);
      else {
        kit.box('solid', tinted(CONCRETE, 0.96), [0, 0, RADIUS], [WIDE, WALL, 0.3]);
        const [w, h] = [WIDE * 0.68, 1.1];
        kit.box('solid', DARK, [0, 1.2, RADIUS + 0.13], [w + 0.14, h + 0.14, 0.08]);
        behindGlass(kit, halls.walls[(i + 11) % halls.walls.length], [0, 1.27, RADIUS + 0.18], [w, h], {
          room: [WIDE, 3, 5, 1.2],
          panes: [2, 1],
        });
      }
      kit.box('solid', tinted(CONCRETE, 1.1), [WIDE / 2, 0, RADIUS + 0.3], [0.5, WALL, 0.9]);
      kit.box('solid', 0x35506a, [0, 3.6, RADIUS + 0.12], [WIDE * 0.72, 0.62, 0.1]);
      kit.shape(CANOPY, 'solid', BLUE, [0, 2.76, 0], WHOLE);
      kit.shape(EAVES, 'solid', SHELL, [0, WALL - 0.1, 0], WHOLE);
    });
    yield;
  }
}

const FOAM = new THREE.Shape(
  [
    [-0.36, 0.06],
    [-0.3, 0],
    [0.24, 0],
    [0.31, 0.07],
    [0.31, 0.3],
    [0.54, 0.56],
    [0.55, 0.68],
    [0.45, 0.72],
    [0.3, 0.6],
    [0.3, 0.8],
    [0.23, 0.87],
    [-0.02, 0.87],
    [-0.02, 1.52],
    [-0.09, 1.62],
    [-0.26, 1.62],
    [-0.33, 1.52],
    [-0.36, 0.8],
  ].map(([x, y]) => new THREE.Vector2(x, y))
);
const HAND = new THREE.ExtrudeGeometry(FOAM, {
  depth: 0.16,
  bevelEnabled: true,
  bevelThickness: 0.045,
  bevelSize: 0.045,
  bevelSegments: 2,
}).translate(0, 0, -0.08);

function foamFinger(kit: StreetKit, at: Point, lean: number, size: number) {
  const held = new THREE.Matrix4()
    .makeRotationZ(-lean)
    .scale(new THREE.Vector3(size, size, size))
    .setPosition(...at);
  kit.within(held, () => {
    kit.shape(HAND, 'solid', BLUE, [0, 0, 0], WHOLE);
    for (const face of [0, Math.PI])
      kit.at(0, 0, 0, face, () => {
        for (const at of [0.06, 0.17])
          kit.box('solid', tinted(BLUE, 0.6), [at * (face ? -1 : 1), 0.6, 0.128], [0.02, 0.24, 0.01]);
        kit.box('solid', 0xffffff, [0, 0.12, 0.129], [0.1, 0.4, 0.012]);
        kit.slab('solid', 0xffffff, [-0.055, 0.47, 0.135], [0.12, 0.055, 0.012], [0, 0, 0.7]);
        kit.box('solid', 0xffffff, [0, 0.12, 0.13], [0.24, 0.05, 0.012]);
      });
  });
}

function superfan(kit: StreetKit) {
  const [strings, finger]: [Point, Point] = [
    [-0.58, 0.8, 0.17],
    [0.61, 0.82, 0.1],
  ];
  rocco(kit, [0, 0, 0], { size: 1.5, paws: [strings, finger] });
  foamFinger(kit, [0.65, 0.76, 0.1], 0.2, 0.86);
  balloons(kit, strings, [BLUE, 0xffffff, BLUE], 1.75);
  kit.rod('solid', 0xeceae4, strings, [strings[0] - 0.03, strings[1] - 0.2, strings[2] + 0.03], 0.006);
}

export const stPauls: Restyle = {
  without: ['cathedral-pigeons', 'pigeon-wings'],
  atlas: [1024, 768],
  *add(stage) {
    const { kit, atlas, group, london, quality, onTick } = stage;
    raze(london, ({ y, z }) => y > 0.12 && z > -58);
    const walls = [
      concourse('HOT DOGS', ['PLAIN 9', 'WITH BUN 14', 'WITH SEAT 80'], '#24497e'),
      concourse('LOST SEASONS', ['SCARVES, HOPES', 'AND ONE GLOVE'], '#8c1f26'),
      concourse('ROOF: OPEN?', ['ASK AGAIN', 'IN THE FIFTH'], '#1f5a4c'),
    ].map((painter, i) => atlas.cell(`hall ${i}`, 300, 334, painter));
    const skin = atlas.cell('roofing', 96, 160, ribbed);
    const name = atlas.cell('skydome', 560, 96, shopBoard('THE SKYDOME', '#2a5fa8', '#ffffff', 0.7));
    const label = atlas.cell('bin-label', ...LABEL, noRaccoons);
    const delays = atlas.cell('delays', 400, 200, ledBoard(['RAIN DELAY', 'ROOF DELAY', 'GAME DELAY']));
    const tiles = atlas.cell('hall tiles', 150, 150, hallTiles);

    const folk = yield* hallFolk(kit);
    yield* kit.atInTurns(CENTRE.x, 0, CENTRE.z, 0, bowl(stage, { walls, tiles, folk }));
    for (const part of folk.flat()) part.dispose();
    kit.at(CENTRE.x, 0, CENTRE.z, 0, () => {
      roof(kit, skin);
      for (const x of [2.4, 10.4]) kit.box('solid', STEEL, [x, WALL, 7.4], [0.4, 4.6, 0.4]);
      screen(kit, delays, [6.2, WALL + 4.3, 7.8], [10.6, 5.3]);
      kit.slab('solid', DARK, [0, 4.6, RADIUS + 1.2], [11.7, 1.9, 0.14]);
      kit.pane(name, 0, 3.7, RADIUS + 1.29, 11.5, 1.8);
      for (const way of SIDES)
        for (const y of [4, 5.2]) peg(kit, 'solid', STEEL, [way * 5, y, RADIUS - 1], [way * 5, y, RADIUS + 1.16], 0.07);
    });
    cnTower(kit, [13, 0, -51], 56);

    kit.at(-3.1, 0.06, -11.4, 0.15, () => superfan(kit));
    raidedBin(kit, label, [4.7, 0.06, -12.9], { yaw: -0.3, size: 1.2 });
    onTick(
      bystanders(group, {
        seed: 416,
        quality,
        wardrobe: 'toronto',
        ground: 0.06,
        people: [
          { at: [3.1, -12.2], yaw: 1.9, act: 'queue' },
          { at: [2.1, -12.5], yaw: 1.7, act: 'queue', woman: true },
          { at: [1.1, -12.8], yaw: 1.8, act: 'queue' },
          { at: [-6, -14.6], yaw: 2.6, act: 'chat', woman: true },
          { at: [-5, -15], yaw: -1.2, act: 'chat' },
        ],
      })
    );
  },
};
