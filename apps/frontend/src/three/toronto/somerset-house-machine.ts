import * as THREE from 'three';
import { peg, WHOLE } from '../court-kit';
import { FINE_RING, HALF_DRUM, RING } from '../front-shapes';
import { BALL, PEA } from '../goods-shapes';
import { puppet } from '../stagecraft/camden-market-tools';
import { bevelled, turned } from '../street-furniture';
import { type Point, type Shade, type StreetKit, tinted } from '../street-kit';
import { solidly } from '../throng';
import { CAR_RED, CREAM, DARK, SNOW, STEEL } from './pieces';
import { rocco } from './rocco';

const BLUE = 0x2467ac;
const CHROME = 0xc9d0d5;
const LAMP = 0xfff2c4;
const SIDES = [-1, 1] as const;
const [AXLES, HUB, SEAT] = [[-1.15, 1.2], 0.42, 1.55] as const;

const TANK = new THREE.ExtrudeGeometry(
  new THREE.Shape(
    (
      [
        [-0.76, -0.4],
        [0.94, -0.4],
        [1.02, -0.12],
        [0.62, 0.46],
        [-0.76, 0.46],
      ] as const
    ).map(([x, y]) => new THREE.Vector2(x, y))
  ),
  { depth: 1.72, bevelSize: 0.07, bevelThickness: 0.08, bevelSegments: 2 }
)
  .translate(0, 0, -0.86)
  .rotateY(-Math.PI / 2);

function wheel(kit: StreetKit, side: number, z: number) {
  const sides = kit.fine ? 28 : 14;
  const tyre = turned(
    'ice tyre',
    [
      [0, -0.15],
      [0.34, -0.15],
      [0.42, -0.1],
      [0.42, 0.1],
      [0.37, 0.15],
      [0.27, 0.15],
      [0.25, 0.09],
    ],
    sides
  );
  const hub = turned(
    'ice hub',
    [
      [0.26, 0.08],
      [0.12, 0.08],
      [0.1, 0.17],
      [0.07, 0.19],
      [0, 0.19],
    ],
    sides
  );
  const tilt: Point = [0, 0, (-side * Math.PI) / 2];
  kit.shape(tyre, 'solid', DARK, [side * 0.99, HUB, z], WHOLE, tilt);
  kit.shape(hub, 'solid', CHROME, [side * 0.99, HUB, z], WHOLE, tilt);
  if (kit.fine)
    for (let i = 0; i < 6; i++) {
      const [up, along] = [Math.sin((i * Math.PI) / 3) * 0.18, Math.cos((i * Math.PI) / 3) * 0.18];
      kit.shape(PEA, 'solid', DARK, [side * 1.075, HUB + up, z + along], [0.018, 0.026, 0.026]);
    }
  kit.shape(
    HALF_DRUM,
    'solid',
    0x33393f,
    [side * 0.985 - 0.145, HUB + 0.03, z],
    [0.5, 0.29, 0.53],
    [-Math.PI / 2, 0, -Math.PI / 2]
  );
}

function cockpit(kit: StreetKit) {
  const block = (paint: Shade, [w, h, d]: Point, at: Point, tilt?: Point) =>
    kit.shape(bevelled(w, h, d, 0.03), 'solid', paint, at, WHOLE, tilt);
  block(DARK, [0.86, 0.24, 0.78], [0, SEAT - 0.14, -0.98]);
  block(tinted(CAR_RED, 0.8), [0.78, 0.12, 0.7], [0, SEAT, -0.98]);
  block(tinted(CAR_RED, 0.8), [0.78, 0.72, 0.15], [0, SEAT + 0.36, -1.42], [-0.14, 0, 0]);
  block(DARK, [1.2, 0.3, 0.26], [0, 1.38, 0.06]);
  peg(kit, 'solid', STEEL, [0, 1.4, 0.04], [0, 2.04, -0.3], 0.035);
  kit.shape(kit.fine ? FINE_RING : RING, 'solid', DARK, [0, 2.06, -0.32], [0.25, 0.25, 0.42], [-1.06, 0, 0]);
  for (const turn of [0, 2.1, 4.2]) {
    const rim: Point = [Math.cos(turn) * 0.24, 2.06 + Math.sin(turn) * 0.12, -0.32 + Math.sin(turn) * 0.21];
    peg(kit, 'solid', STEEL, [0, 2.04, -0.3], rim, 0.014);
  }
  for (const side of SIDES) {
    const bend: Point = [side * 0.82, 1.82, -0.5];
    peg(kit, 'solid', CHROME, [side * 0.82, 1.2, -0.5], bend, 0.024);
    peg(kit, 'solid', CHROME, bend, [side * 0.82, 1.82, -1.72], 0.024);
    peg(kit, 'solid', CHROME, [side * 0.82, 1.82, -1.72], [side * 0.82, 1.2, -1.72], 0.024);
  }
  for (const [i, tone] of [0x3c8c55, 0xe9b23c, CAR_RED].entries())
    kit.shape(PEA, 'solid', tone, [0.28 + i * 0.09, 1.56, 0.02], [0.025, 0.025, 0.025]);
  peg(kit, 'solid', STEEL, [0.66, 1.2, -1.62], [0.66, 2.7, -1.62], 0.022);
  kit.shape(BALL, 'solid', 0xffa51f, [0.66, 2.76, -1.62], [0.09, 0.1, 0.09]);
  rocco(kit, [0, SEAT + 0.05, -0.98], { size: 1.35 });
  const cap = SEAT + 0.97;
  kit.shape(BALL, 'solid', BLUE, [0, cap, -0.96], [0.24, 0.17, 0.23]);
  kit.shape(BALL, 'solid', BLUE, [0, cap - 0.03, -0.72], [0.18, 0.025, 0.16], [0.2, 0, 0]);
  kit.shape(PEA, 'solid', CREAM, [0, cap + 0.17, -0.96], [0.03, 0.02, 0.03]);
}

function conditioner(kit: StreetKit) {
  kit.shape(bevelled(2.3, 0.46, 0.8, 0.05), 'solid', STEEL, [0, 0.34, -2.5], WHOLE);
  kit.shape(bevelled(2.36, 0.1, 0.86, 0.03), 'solid', CAR_RED, [0, 0.6, -2.5], WHOLE);
  kit.shape(bevelled(2.2, 0.03, 0.55, 0.01), 'solid', 0x3f5160, [0, 0.03, -3.1], WHOLE);
  for (const side of SIDES) {
    kit.shape(bevelled(0.08, 0.34, 1.1, 0.02), 'solid', DARK, [side * 1.19, 0.21, -2.5], WHOLE);
    peg(kit, 'solid', CHROME, [side * 0.62, 1.02, -1.92], [side * 0.62, 0.62, -2.62], 0.05);
    peg(kit, 'solid', DARK, [side * 0.34, 0.86, -1.9], [side * 0.5, 0.62, -2.3], 0.035);
  }
}

function body(kit: StreetKit) {
  kit.shape(bevelled(1.6, 0.36, 3.6, 0.05), 'solid', DARK, [0, 0.4, 0], WHOLE);
  kit.shape(bevelled(1.88, 0.7, 3.84, 0.08), 'solid', CREAM, [0, 0.88, -0.05], WHOLE);
  kit.shape(bevelled(1.92, 0.1, 3.88, 0.03), 'solid', CAR_RED, [0, 1.12, -0.05], WHOLE);
  kit.shape(TANK, 'solid', BLUE, [0, 1.66, 0.94], WHOLE);
  for (const [x, z, wide, tall] of [
    [-0.2, 0.7, 0.62, 0.2],
    [0.36, 1.02, 0.44, 0.17],
    [-0.42, 1.2, 0.36, 0.13],
  ])
    kit.shape(BALL, 'solid', tinted(SNOW, 0.96), [x, 2.18, z], [wide, tall, wide * 0.7]);
  kit.shape(bevelled(1.98, 0.16, 0.16, 0.05), 'solid', DARK, [0, 0.62, 1.95], WHOLE);
  for (const side of SIDES) {
    kit.shape(BALL, 'solid', DARK, [side * 0.66, 0.92, 1.86], [0.17, 0.17, 0.07]);
    kit.shape(BALL, 'solid', LAMP, [side * 0.66, 0.92, 1.89], [0.13, 0.13, 0.07]);
    kit.shape(bevelled(0.16, 0.05, 0.5, 0.02), 'solid', STEEL, [side * 1.02, 0.5, 0.05], WHOLE);
    for (const z of AXLES) wheel(kit, side, z);
  }
  for (let i = 0; i < 5; i++)
    kit.shape(bevelled(0.72, 0.03, 0.04, 0.01), 'solid', DARK, [0, 0.76 + i * 0.07, 1.87], WHOLE);
  cockpit(kit);
  conditioner(kit);
}

const SIGNS: readonly { at: Point; turn: Point; size: number }[] = [
  { at: [0.955, 1.7, 0.92], turn: [0, Math.PI / 2, 0], size: 0.8 },
  { at: [-0.955, 1.7, 0.92], turn: [0, -Math.PI / 2, 0], size: 0.8 },
  { at: [0, 1.88, 1.862], turn: [-0.604, 0, 0], size: 0.82 },
  { at: [0, 0.34, -2.912], turn: [0, Math.PI, 0], size: 0.58 },
];

/** The ice resurfacer. Nose to +z. */
export function resurfacer(parent: THREE.Object3D, picture: THREE.Texture, fine: boolean) {
  const machine = puppet(parent, 'ice-machine', body, 'gloss', fine);
  const signs = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1.66, 0.62),
    new THREE.MeshBasicMaterial({ map: picture }),
    SIGNS.length
  );
  signs.name = 'ice-machine-sign';
  const place = new THREE.Object3D();
  for (const [i, { at, turn, size }] of SIGNS.entries()) {
    place.position.set(...at);
    place.rotation.set(...turn);
    place.scale.setScalar(size);
    place.updateMatrix();
    signs.setMatrixAt(i, place.matrix);
  }
  machine.add(signs);
  return machine;
}

const [WIDE, DEEP, SECONDS] = [2.2, 1.4, 22];

/** Round and round its own corner of the rink, and never late. */
export function onItsRounds(group: THREE.Object3D, machine: THREE.Object3D, [x, y, z]: Point) {
  const inTheWay = solidly(group, [
    { of: machine, at: [1, -0.8, -2.2].map((along) => [0, 0, along]), wide: 1.1, tall: 2.6 },
  ]);
  return (time: number) => {
    const turn = (time / SECONDS + 0.42) * Math.PI * 2;
    machine.position.set(x + Math.sin(turn) * WIDE, y, z + Math.cos(turn) * DEEP);
    machine.rotation.y = Math.atan2(Math.cos(turn) * WIDE, -Math.sin(turn) * DEEP);
    inTheWay();
  };
}
