import * as THREE from 'three';
import { bushInStreet, treeInStreet } from '../foliage';
import { DISC } from '../front-shapes';
import { type Point, type StreetKit, tinted } from '../street-kit';
import { DARK } from './pieces';
import { rocco } from './rocco';

const PAINT = 0x22a79c;
const [CHROME, GLASS, TICKET] = [0xc8d0d4, 0x22343e, 0xffe14a];
const [LEAVES, SHOOTS] = [
  [0x6f9f3e, 0x86b44c, 0x5a8a36],
  [0x5f9a3a, 0x7fb548],
];
const FLOWERS = [0xff6f91, 0xffd23f, 0xff8c2e, 0xe9e0ff, 0xd94f8a];
const HALF = 0.82;
const WHEELS = [-1.36, 1.34];

function profile() {
  const side = new THREE.Shape();
  side.moveTo(-2.12, 0.34);
  side.quadraticCurveTo(-2.3, 0.82, -2, 0.96);
  side.quadraticCurveTo(-1.4, 1.08, -0.86, 1.06);
  side.quadraticCurveTo(-0.62, 1.56, -0.2, 1.6);
  side.quadraticCurveTo(0.5, 1.68, 0.86, 1.5);
  side.quadraticCurveTo(1.2, 1.24, 1.36, 1.08);
  side.quadraticCurveTo(2.1, 1.04, 2.2, 0.8);
  side.lineTo(2.16, 0.34);
  for (const x of [...WHEELS].reverse()) {
    side.lineTo(x + 0.44, 0.34);
    side.absarc(x, 0.34, 0.44, 0, Math.PI, false);
  }
  side.closePath();
  return side;
}

function daisy(kit: StreetKit, x: number, y: number, r: number, colour: number) {
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2;
    const at: Point = [x + Math.cos(turn) * r, y + Math.sin(turn) * r, HALF + 0.095];
    kit.shape(DISC, 'solid', colour, at, [r * 0.62, r * 0.62, 1]);
  }
  kit.shape(DISC, 'solid', 0xffb52e, [x, y, HALF + 0.1], [r * 0.6, r * 0.6, 1]);
}

function sunflower(kit: StreetKit, [x, y, z]: Point, height: number, lean: number) {
  const head: Point = [x + lean, y + height, z + 0.06];
  kit.rod('solid', 0x4f7f34, [x, y, z], head, 0.02);
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * Math.PI * 2;
    const petal: Point = [head[0] + Math.cos(turn) * 0.13, head[1] + Math.sin(turn) * 0.13, head[2] + 0.01];
    kit.shape(DISC, 'solid', i % 2 ? 0xffc928 : 0xf2a91c, petal, [0.08, 0.08, 1]);
  }
  kit.shape(DISC, 'solid', 0x4a2c18, [head[0], head[1], head[2] + 0.02], [0.1, 0.1, 1]);
}

/** Side on, with its nose towards -x. The tree came up through the seats and out of the roof. */
export function gardenCar(kit: StreetKit, rng: () => number, [x, y, z]: Point) {
  const shell = new THREE.ExtrudeGeometry(profile(), {
    depth: HALF * 2 - 0.16,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelOffset: -0.07,
    bevelSegments: kit.fine ? 3 : 1,
    curveSegments: kit.fine ? 8 : 4,
  }).translate(0, 0, 0.08 - HALF);
  kit.at(x, y, z, 0, () => {
    kit.shape(shell, 'solid', PAINT, [0, 0, 0], [1, 1, 1]);
    const front = HALF + 0.012;
    kit.at(0, 0, front, 0, () => {
      kit.outline('solid', GLASS, [
        [-0.66, 1.08],
        [0.12, 1.08],
        [0.12, 1.5],
        [-0.24, 1.48],
        [-0.42, 1.38],
      ]);
      kit.outline('solid', GLASS, [
        [0.22, 1.08],
        [1.1, 1.08],
        [0.84, 1.38],
        [0.62, 1.49],
        [0.22, 1.51],
      ]);
    });
    kit.box('solid', tinted(PAINT, 0.6), [0.17, 0.42, front - 0.01], [0.02, 0.66, 0.02]);
    kit.box('solid', CHROME, [0.4, 0.9, front], [0.2, 0.04, 0.04]);
    for (const [end, long] of [
      [-2.2, 0.16],
      [2.2, 0.14],
    ])
      kit.box('solid', CHROME, [end, 0.4, 0], [long, 0.14, HALF * 2 + 0.06]);
    kit.shape(DISC, 'solid', 0xfff2c8, [-2.18, 0.76, 0.5], [0.15, 0.15, 1], [0, -Math.PI / 2 + 0.5, 0]);
    for (const at of WHEELS) {
      kit.shape(DISC, 'solid', DARK, [at, 0.3, front - 0.05], [0.36, 0.34, 1]);
      kit.shape(DISC, 'solid', CHROME, [at, 0.3, front - 0.04], [0.19, 0.19, 1]);
    }
    for (const [dx, dy, r, i] of [
      [-0.7, 0.72, 0.13, 0],
      [-0.2, 0.56, 0.1, 1],
      [0.74, 0.64, 0.13, 3],
      [1.98, 0.7, 0.08, 4],
    ])
      daisy(kit, dx, dy, r, FLOWERS[i]);
    for (let i = 0; i < 6; i++)
      kit.slab(
        'solid',
        TICKET,
        [-0.62 + i * 0.14, 1.17 + (i % 3) * 0.07, front + 0.02 + i * 0.004],
        [0.13, 0.2, 0.006],
        [0, 0, (i % 3) * 0.3 - 0.3]
      );

    treeInStreet(
      kit,
      rng,
      { species: 'lime', height: 4, colours: LEAVES, bark: 0x8a745c, detail: kit.fine ? 1.1 : 0.4 },
      [0.32, 1.1, 0]
    );
    const cards = kit.fine ? 34 : 12;
    const hood: Point = [-1.45, 1.1, 0.1];
    bushInStreet(kit, rng, { size: [0.62, 0.22, 0.66], colours: SHOOTS, spray: 'broad', cards, leaf: 0.3 }, hood);
    bushInStreet(
      kit,
      rng,
      { size: [0.34, 0.2, 0.6], colours: SHOOTS, spray: 'broad', cards, leaf: 0.28 },
      [1.76, 1.12, 0.1]
    );
    for (let i = 0; i < 14; i++)
      kit.bud('solid', FLOWERS[i % 5], [-1.96 + i * 0.075, 1.22 + (i % 4) * 0.05, 0.62 - (i % 3) * 0.12], 0.07, i);
    for (let i = 0; i < 4; i++)
      sunflower(kit, [-1.95 + i * 0.26, 1.1, 0.1 - (i % 2) * 0.3], 0.62 + (i % 3) * 0.2, -0.08);
    rocco(kit, [1.62, 1.06, 0.42], { size: 0.9, yaw: 0.2 });
  });
  shell.dispose();
}
