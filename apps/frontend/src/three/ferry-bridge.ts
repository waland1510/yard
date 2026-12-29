import * as THREE from 'three';
import { BRIDGE, BULKHEAD, CEILING, DEEP, doorway, SIDE_DOOR, STAIRS, WHEELHOUSE, wheelhousePanes } from './ferry-plan';
import { BRASS, CREAM, FRAME, type Hang, planked, STAINED, VARNISH, VARNISHED } from './ferry-saloon';
import { ceilingLamp, METAL, type Span, WOOD } from './saloon-kit';
import { type StillLook, stillFigure } from './still-figure';
import type { Spot, TubeKit } from './tube-light';
import { bent, cheeks, chunk, framed, look, walled } from './upholstery';
import { rectangle } from './vehicle-shell';

const HERE: Spot = [0, 0, 0];
const HALF = 0.8;
const BACK = WHEELHOUSE.spec.rear + DEEP;
const ROOF = 3.44;
const SHELF = { high: 2.25, from: 1.8, to: 2.09 };
const HELM: Spot = [0.24, 2.12, 1.68];
const TELEGRAPH: Spot = [-0.13, 2.18, 1.72];
const COMPASS: Spot = [0.24, SHELF.high + 0.02, 1.93];
const BAROMETER: Spot = [0.2, 2.97, BACK + 0.036];

const SKIPPER: StillLook = {
  skin: 0xc98a68,
  hair: 0xe8e4da,
  hairstyle: 'crop',
  cut: 'coat',
  coat: 0x1f2c44,
  legs: 0x20242e,
  shoes: 0x14110f,
  shirt: 0xe9e2d2,
  hat: { kind: 'cap', colour: 0x18202f },
  beard: true,
  trim: 0xc9a14c,
};

function matchboard(kit: TubeKit, [from, to]: Span, [low, high]: Span, z: number, facing: 1 | -1) {
  const count = Math.round((to - from) / 0.115);
  const [wide, turn] = [(to - from) / count, [0, facing > 0 ? 0 : Math.PI, 0]] as const;
  const middle = (low + high) / 2;
  kit.shape(new THREE.PlaneGeometry(to - from, high - low), 0x3c2010, [(from + to) / 2, middle, z], {}, turn);
  for (let i = 0; i < count; i++) {
    const board = new THREE.PlaneGeometry(wide - 0.009, high - low);
    const tint = [0x9a5c2b, 0xa66632, 0x93562a][(i * 2) % 3];
    kit.shape(board, tint, [from + (i + 0.5) * wide, middle, z + facing * 0.004], { gloss: 0.36 }, turn);
  }
}

function walls(kit: TubeKit, fine: boolean) {
  const [cream, sheen] = look(CREAM);
  const foot = BRIDGE - 0.03;
  const panes = wheelhousePanes(fine);
  const openings = wheelhousePanes(false);
  const holes = (face: string) => openings.filter((pane) => pane.face === face).map(({ outline }) => outline);
  const door = doorway(SIDE_DOOR);
  const stair = rectangle(STAIRS.from + 0.02, BRIDGE, STAIRS.to - 0.02, CEILING - 0.03);
  const up = [foot, 2.1, 3.4, 3.47, 3.5];
  const along = [0.7, 0.76, 0.86, 1, 1.99, 2.09, 2.15];
  const across = [-0.85, -0.8, -0.73, 0.73, 0.8, 0.85];
  for (const wall of [
    { face: 'left', across: along, up, holes: holes('left'), beyond: 0.6 },
    { face: 'right', across: along, up, holes: [door], beyond: 0.6 },
    { face: 'front', across, up, holes: holes('front'), beyond: 1.6 },
    { face: 'rear', across, up, holes: [stair], beyond: -1 },
  ] as const)
    kit.shape(walled(WHEELHOUSE, wall, DEEP), cream, HERE, sheen);
  kit.shape(bent(WHEELHOUSE, 'top', across, along, DEEP), cream, HERE, sheen);
  for (const { face, outline } of panes) framed(kit, WHEELHOUSE, face, outline, FRAME);

  const jamb = (lift: number) => door.map(([a, b]) => WHEELHOUSE.at('right', a, b, lift));
  kit.shape(cheeks(jamb(-DEEP), jamb(-0.002)), VARNISH, HERE, WOOD);
  kit.shape(WHEELHOUSE.bead('right', door, 0.026, { sides: 4, closed: true, lift: -DEEP }), VARNISH, HERE, WOOD);
  kit.box([0.1, 0.012, 0.72], BRASS, [-HALF - 0.02, BRIDGE + 0.004, (SIDE_DOOR.from + SIDE_DOOR.to) / 2], METAL);

  const [middle, wide] = [(STAIRS.from + STAIRS.to) / 2, STAIRS.to - STAIRS.from];
  for (const x of [STAIRS.from + 0.01, STAIRS.to - 0.01])
    chunk(kit, fine, [0.05, CEILING - BRIDGE, 0.13], VARNISHED, [x, (CEILING + BRIDGE) / 2, BACK - 0.05]);
  chunk(kit, fine, [wide, 0.07, 0.13], VARNISHED, [middle, CEILING, BACK - 0.05]);

  kit.box([HALF * 2 + 0.02, 0.012, 1.44], 0x9d7a4c, [0, BRIDGE - 0.006, BULKHEAD + 0.72], {
    ground: 'slats',
    gloss: 0.3,
  });
  planked(kit, 1, HALF - 0.002, [BRIDGE, 2.26], [BACK, SHELF.from]);
  chunk(kit, fine, [0.05, 0.03, SHELF.from - BACK], VARNISHED, [HALF - 0.01, 2.27, (SHELF.from + BACK) / 2]);
  matchboard(kit, [STAIRS.to + 0.03, HALF], [BRIDGE, 2.26], BACK + 0.008, 1);
  chunk(kit, fine, [HALF - STAIRS.to, 0.03, 0.04], VARNISHED, [(HALF + STAIRS.to) / 2, 2.27, BACK + 0.012]);
  ceilingLamp(kit, [0.05, ROOF, 1.22], 0.07, BRASS, 0xffcf92, 1.15);
}

function shelf(kit: TubeKit, fine: boolean) {
  const { high, from, to } = SHELF;
  const deep = to - from;
  matchboard(kit, [-HALF, HALF], [BRIDGE, high], from + 0.01, -1);
  chunk(kit, fine, [HALF * 2 - 0.01, 0.035, deep + 0.05], STAINED, [0, high, from + deep / 2 - 0.025], { edge: 0.012 });
  kit.pipe(
    [
      [-HALF + 0.03, high + 0.045, from - 0.035],
      [HALF - 0.03, high + 0.045, from - 0.035],
    ],
    0.009,
    BRASS,
    METAL
  );
  for (const x of [-0.74, -0.3, 0.74])
    kit.shape(new THREE.CylinderGeometry(0.007, 0.01, 0.04, 6), BRASS, [x, high + 0.028, from - 0.035], METAL);
  if (!fine) return;
  for (const x of [-0.5, 0.52]) {
    chunk(kit, fine, [0.3, 0.2, 0.014], STAINED, [x, 1.98, from + 0.006], { edge: 0.006 });
    const pull = new THREE.TorusGeometry(0.03, 0.006, 4, 9, Math.PI).rotateX(Math.PI);
    kit.shape(pull, BRASS, [x, 1.99, from - 0.008], METAL);
  }
}

function helm(kit: TubeKit, fine: boolean) {
  const [x, y, z] = HELM;
  const post: Spot = [0.15, y - BRIDGE - 0.06, 0.12];
  chunk(kit, fine, post, VARNISHED, [x, (y + BRIDGE) / 2 - 0.03, z + 0.09], { edge: 0.02 });
  kit.shape(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 14).rotateX(Math.PI / 2), BRASS, [x, y, z + 0.05], METAL);
  const round = fine ? 28 : 12;
  kit.shape(new THREE.TorusGeometry(0.27, 0.021, fine ? 6 : 4, round), VARNISH, [x, y, z], WOOD);
  kit.shape(new THREE.TorusGeometry(0.27, 0.007, 3, round), BRASS, [x, y, z - 0.019], METAL);
  kit.shape(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 12).rotateX(Math.PI / 2), VARNISH, [x, y, z - 0.01], WOOD);
  kit.shape(new THREE.SphereGeometry(0.024, 8, 5), BRASS, [x, y, z - 0.035], METAL);
  const grip = (fine ? GRIP : [GRIP[0], GRIP[2], GRIP[4]]).map(([r, up]) => new THREE.Vector2(r, up));
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2 + 0.2;
    const at = (r: number): Spot => [x + Math.sin(turn) * r, y + Math.cos(turn) * r, z];
    kit.pipe([at(0.05), at(0.26)], 0.013, VARNISH, WOOD, 6);
    const [colour, finish] = i ? [VARNISH, WOOD] : [BRASS, METAL];
    kit.shape(new THREE.LatheGeometry(grip, 7), colour, at(0.285), finish, [0, 0, -turn]);
  }
  const { body, head } = stillFigure(
    SKIPPER,
    {
      hips: 0.93,
      lean: 0.03,
      nod: 0.02,
      glance: 0.25,
      feet: [
        [0.15, 0.08, 0.05],
        [-0.13, 0.08, -0.05],
      ],
      hands: [
        [0.25, 1.05, 0.34],
        [-0.22, 1.1, 0.33],
      ],
      curl: 1.7,
    },
    'far'
  );
  const place = new THREE.Matrix4().setPosition(x, BRIDGE, z - 0.36);
  for (const part of [body, ...head]) kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.05 });
}

const GRIP = [
  [0.012, 0],
  [0.0165, 0.03],
  [0.0125, 0.055],
  [0.0175, 0.082],
  [0, 0.096],
];

function orders(kit: TubeKit, fine: boolean) {
  const [x, y, z] = TELEGRAPH;
  const column = [
    [0, 0],
    [0.095, 0],
    [0.095, 0.025],
    [0.045, 0.06],
    [0.036, 0.4],
    [0.05, 0.43],
    [0.036, 0.46],
    [0.034, y - BRIDGE - 0.14],
    [0.06, y - BRIDGE - 0.11],
  ].map(([r, up]) => new THREE.Vector2(r, up));
  kit.shape(new THREE.LatheGeometry(column, fine ? 12 : 7), BRASS, [x, BRIDGE, z], METAL);
  kit.shape(
    new THREE.CylinderGeometry(0.135, 0.135, 0.09, fine ? 24 : 12).rotateX(Math.PI / 2),
    BRASS,
    [x, y, z],
    METAL
  );
  const turn = 0.9;
  kit.pipe(
    [
      [x, y, z - 0.062],
      [x + Math.sin(turn) * 0.19, y + Math.cos(turn) * 0.19, z - 0.062],
    ],
    0.0075,
    BRASS,
    METAL
  );
  kit.shape(
    new THREE.SphereGeometry(0.02, 8, 5),
    0x15110f,
    [x + Math.sin(turn) * 0.2, y + Math.cos(turn) * 0.2, z - 0.062],
    { gloss: 0.7 }
  );
}

function cat(kit: TubeKit, [x, y, z]: Spot) {
  const [ginger, pale] = [0xc27a35, 0xe9d2ab];
  const fur = { ground: 'cloth', gloss: 0.08 } as const;
  const ball = (r: number, round = 10, up = 6) => new THREE.SphereGeometry(r, round, up);
  kit.shape(ball(0.1, 12, 7), ginger, [x, y + 0.055, z], fur, [0, 0.25, 0], [1.32, 0.66, 0.92]);
  kit.shape(ball(0.066), ginger, [x - 0.075, y + 0.062, z - 0.02], fur, HERE, [1, 0.8, 1]);
  const head: Spot = [x - 0.098, y + 0.058, z - 0.062];
  kit.shape(ball(0.047), ginger, head, fur, HERE, [1.08, 0.86, 1]);
  kit.shape(ball(0.021, 7, 4), pale, [head[0] - 0.008, head[1] - 0.012, head[2] - 0.036], fur, HERE, [1.2, 0.8, 0.8]);
  for (const side of [-1, 1]) {
    const ear: Spot = [head[0] + side * 0.027, head[1] + 0.045, head[2] - 0.004];
    kit.shape(new THREE.ConeGeometry(0.018, 0.034, 5), ginger, ear, fur, [-0.1, 0, side * -0.28]);
    const lid: Spot = [head[0] + side * 0.018, head[1] + 0.004, head[2] - 0.0455];
    kit.box([0.012, 0.002, 0.003], 0x2b1a10, lid, fur, [0, 0, side * 0.2]);
  }
  kit.pipe(
    [
      [x + 0.115, y + 0.03, z + 0.01],
      [x + 0.1, y + 0.022, z - 0.07],
      [x + 0.02, y + 0.02, z - 0.105],
      [x - 0.045, y + 0.022, z - 0.105],
    ],
    0.017,
    ginger,
    fur,
    6,
    3
  );
  for (const [along, turn] of [
    [0.03, 0.2],
    [-0.01, 0.1],
    [0.07, 0.3],
  ])
    kit.shape(
      new THREE.TorusGeometry(0.082, 0.007, 3, 9, 1.7),
      0x9a5722,
      [x + along, y + 0.0465, z],
      fur,
      [0, Math.PI / 2 + turn, 0.72],
      [1.05, 0.88, 1]
    );
}

function comforts(kit: TubeKit) {
  const { high } = SHELF;
  const [cx, cy, cz] = COMPASS;
  kit.shape(new THREE.CylinderGeometry(0.1, 0.115, 0.07, 18), VARNISH, [cx, cy + 0.03, cz], WOOD);
  kit.shape(new THREE.TorusGeometry(0.098, 0.012, 5, 20).rotateX(Math.PI / 2), BRASS, [cx, cy + 0.068, cz], METAL);

  const lamp: Spot = [-0.24, high + 0.02, 1.98];
  kit.pipe(
    [
      lamp,
      [lamp[0], lamp[1] + 0.13, lamp[2]],
      [lamp[0] - 0.03, lamp[1] + 0.19, lamp[2] - 0.02],
      [lamp[0] - 0.09, lamp[1] + 0.19, lamp[2] - 0.05],
    ],
    0.007,
    BRASS,
    METAL,
    5,
    3
  );
  const shade: Spot = [lamp[0] - 0.115, lamp[1] + 0.17, lamp[2] - 0.062];
  kit.shape(new THREE.ConeGeometry(0.052, 0.06, 14, 1, true), 0x1f5a3c, shade, { gloss: 0.6 }, [0.2, 0, -0.35]);
  kit.glow(new THREE.SphereGeometry(0.021, 7, 4), 0xffd79a, 1.6, [shade[0] - 0.006, shade[1] - 0.012, shade[2]]);
  cat(kit, [0.62, high + 0.017, 1.94]);

  const [wx, wy, wz] = BAROMETER;
  kit.shape(
    new THREE.CylinderGeometry(0.112, 0.122, 0.034, 20).rotateX(Math.PI / 2),
    VARNISH,
    [wx, wy, wz - 0.018],
    WOOD
  );

  const bell: Spot = [0, ROOF - 0.03, 1.72];
  const profile = [
    [0.012, 0],
    [0.03, -0.012],
    [0.042, -0.05],
    [0.05, -0.09],
    [0.068, -0.115],
    [0.071, -0.122],
  ].map(([r, up]) => new THREE.Vector2(r, up));
  kit.shape(new THREE.LatheGeometry(profile, 16), BRASS, bell, METAL);
  kit.pipe(
    [
      [bell[0], bell[1] - 0.06, bell[2]],
      [bell[0], bell[1] - 0.22, bell[2]],
    ],
    0.006,
    0xe6dcc0,
    { ground: 'cloth', gloss: 0.1 }
  );
  kit.shape(new THREE.SphereGeometry(0.014, 7, 4), 0xe6dcc0, [bell[0], bell[1] - 0.225, bell[2]], { ground: 'cloth' });

  oilskin(kit, [0.62, 3.02, BACK + 0.03]);
}

function oilskin(kit: TubeKit, [x, y, z]: Spot) {
  const wet = { gloss: 0.55 };
  const [yellow, dull] = [0xd9a514, 0xb3860f];
  kit.shape(new THREE.TorusGeometry(0.018, 0.005, 4, 7, Math.PI).rotateX(Math.PI), BRASS, [x, y + 0.03, z], METAL);
  const coat = [
    [0.02, 0],
    [0.075, -0.03],
    [0.15, -0.1],
    [0.165, -0.3],
    [0.18, -0.55],
    [0.205, -0.82],
  ].map(([r, up]) => new THREE.Vector2(r, up));
  const folds = new THREE.LatheGeometry(coat, 24);
  const { position } = folds.attributes;
  for (let i = 0; i < position.count; i++) {
    const [px, py, pz] = [position.getX(i), position.getY(i), position.getZ(i)];
    const turn = Math.atan2(pz, px);
    const crease = 1 + 0.09 * Math.sin(turn * 7) * Math.min(1, -py * 1.8);
    position.setXYZ(i, px * crease, py, pz * 0.38 * crease);
  }
  folds.computeVertexNormals();
  kit.shape(folds, yellow, [x, y, z + 0.055], wet);
  for (const side of [-1, 1])
    kit.pipe(
      [
        [x + side * 0.12, y - 0.09, z + 0.06],
        [x + side * 0.2, y - 0.28, z + 0.075],
        [x + side * 0.19, y - 0.56, z + 0.085],
      ],
      0.044,
      dull,
      wet,
      7,
      3
    );
  for (const lift of [-0.2, -0.34, -0.48, -0.62]) {
    const button: Spot = [x + 0.004, y + lift, z + 0.126 + lift * -0.02];
    kit.shape(new THREE.OctahedronGeometry(0.012), 0x3a2a12, button, { gloss: 0.5 });
  }
}

export function bridge(kit: TubeKit, fine: boolean) {
  walls(kit, fine);
  shelf(kit, fine);
  helm(kit, fine);
  orders(kit, fine);
  if (fine) comforts(kit);
}

export function bridgePrints(hang: Hang) {
  const aftwards: Spot = [0, Math.PI, 0];
  const up: Spot = [-Math.PI / 2, 0, Math.PI];
  hang('compass', [COMPASS[0], COMPASS[1] + 0.0705, COMPASS[2]], up, 0.9);
  hang('chart', [-0.49, SHELF.high + 0.0195, 1.9], [-Math.PI / 2, 0, Math.PI + 0.07], 0.72);
  hang('telegraph', [TELEGRAPH[0], TELEGRAPH[1], TELEGRAPH[2] - 0.0465], aftwards, 0.93);
  hang('weather', BAROMETER, HERE);
  hang('signals', [HALF - 0.012, 2.83, 0.92], [0, -Math.PI / 2, 0], 0.72);
}
