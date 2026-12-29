import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { peg, WHOLE } from './court-kit';
import { CONE, DISC, DRUM, made, RING } from './front-shapes';
import { FLANK, HATCH, SKIRT, vanGalley } from './southbank-van-galley';
import type { VanPictures } from './southbank-van-paint';
import { farFlank, tail } from './southbank-van-tail';
import { bevelled, turned } from './street-furniture';
import { DOME, type Point, type StreetKit, tinted } from './street-kit';

const [CREAM, PINK, MINT] = [0xf3e6cb, 0xd4697d, 0x8fc4b3];
const [CHROME, RUBBER, WAFER, GLASS] = [0xc9cdcf, 0x17191b, 0xc58a44, 0x7c98a2];
const EDGE = 0.05;
const WHEEL = 0.36;
const AXLES = [-1.3, 1.5] as const;
const SCREEN = { x0: 1.2, y0: 2.3, x1: 1.66, y1: 1.5 } as const;
const SIDE_WINDOW = [
  [0.6, 1.46],
  [1.5, 1.46],
  [1.16, 2.08],
  [0.6, 2.08],
] as const;
function pressed(outline: THREE.Shape, half: number): THREE.BufferGeometry {
  const depth = (half - EDGE) * 2;
  const solid = new THREE.ExtrudeGeometry(outline, {
    depth,
    bevelThickness: EDGE,
    bevelSize: EDGE,
    bevelOffset: -EDGE,
    bevelSegments: 3,
    curveSegments: 10,
  }).translate(0, 0, -depth / 2);
  const smooth = toCreasedNormals(solid, 0.72);
  solid.dispose();
  return smooth;
}

type Face = readonly [THREE.Vector3, THREE.Vector3, THREE.Vector3];

/** The solid must have no index. */
function only(solid: THREE.BufferGeometry, wanted: (face: Face) => boolean): THREE.BufferGeometry {
  const { position } = solid.attributes;
  const corners: number[] = [];
  for (let i = 0; i < position.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(position, i + k));
    if (wanted([a, b, c])) corners.push(i, i + 1, i + 2);
  }
  const rest = new THREE.BufferGeometry();
  for (const [name, { array, itemSize }] of Object.entries(solid.attributes)) {
    const taken = corners.flatMap((corner) => [...array.slice(corner * itemSize, (corner + 1) * itemSize)]);
    rest.setAttribute(name, new THREE.Float32BufferAttribute(taken, itemSize));
  }
  return rest;
}

const HAIR = 0.002;
const levelAt = (y: number) => (face: Face) => face.every((corner) => Math.abs(corner.y - y) < HAIR);

function hull(outline: THREE.Shape, hatch: THREE.Path): THREE.BufferGeometry {
  const whole = pressed(outline, FLANK);
  outline.holes.push(hatch);
  const open = pressed(outline, FLANK);
  const { left, right, sill, head } = HATCH;
  const room = new THREE.Box2(new THREE.Vector2(left, sill), new THREE.Vector2(right, head)).expandByScalar(
    EDGE + HAIR
  );
  const atBack = (face: Face) => face.every((corner) => corner.z < HAIR - FLANK);
  const inHatch = (face: Face) =>
    face.every((corner) => room.containsPoint(new THREE.Vector2(corner.x, corner.y))) &&
    face.some((corner) => corner.z < FLANK - EDGE - HAIR);
  const under = levelAt(0.97);
  const parts = [
    only(open, (face) => !atBack(face) && !inHatch(face) && !under(face)),
    only(whole, (face) => atBack(face)),
  ];
  const joined = mergeGeometries(parts);
  for (const spent of [whole, open, ...parts]) spent.dispose();
  return joined;
}

function bodywork() {
  const skirt = new THREE.Shape();
  skirt.moveTo(2.22, 0.34);
  for (const axle of [...AXLES].reverse()) {
    skirt.lineTo(axle + 0.44, 0.34);
    skirt.absarc(axle, 0.36, 0.44, 0, Math.PI, false);
  }
  for (const [x, y] of [
    [-2.24, 0.34],
    [-2.24, 0.99],
    [2.3, 0.99],
    [2.3, 0.5],
  ])
    skirt.lineTo(x, y);

  const upper = new THREE.Shape();
  upper.moveTo(-2.2, 0.97);
  upper.lineTo(-2.2, 2.16);
  upper.quadraticCurveTo(-2.2, 2.34, -2.02, 2.34);
  upper.lineTo(SCREEN.x0 - 0.12, 2.34);
  upper.quadraticCurveTo(SCREEN.x0 - 0.02, 2.34, SCREEN.x0, SCREEN.y0);
  upper.lineTo(SCREEN.x1, SCREEN.y1);
  upper.quadraticCurveTo(1.7, 1.42, 1.8, 1.4);
  upper.lineTo(2.08, 1.32);
  upper.quadraticCurveTo(2.26, 1.26, 2.27, 1.1);
  upper.lineTo(2.27, 0.97);
  const { left, right, sill, head } = HATCH;
  const hatch = new THREE.Path();
  hatch.moveTo(left, sill);
  for (const [x, y] of [
    [right, sill],
    [right, head],
    [left, head],
  ])
    hatch.lineTo(x, y);
  const [a, b, c, d] = SIDE_WINDOW.map(([x, y]): Point => [x, y, 0]);
  const sideWindow = made([[a, b, c, d]], ([x, y]) => [(x - 0.6) / 0.9, (y - 1.46) / 0.62]);
  const closed = pressed(skirt, SKIRT);
  const lid = levelAt(0.99);
  return {
    skirt: only(closed, (face) => !lid(face)),
    upper: hull(upper, hatch),
    sideWindow,
    whip: whip(),
    cornet: cornet(),
  };
}

let kept: ReturnType<typeof bodywork> | undefined;
const parts = () => {
  kept ??= bodywork();
  return kept;
};

type Turning = (turn: number, up: number) => readonly [radius: number, y: number, tone: THREE.Color];

function moulded(sides: number, levels: number, at: Turning): THREE.BufferGeometry {
  const [position, colour, index]: [number[], number[], number[]] = [[], [], []];
  for (let k = 0; k <= levels; k++) {
    for (let i = 0; i <= sides; i++) {
      const turn = (i / sides) * Math.PI * 2;
      const [radius, y, tone] = at(turn, k / levels);
      position.push(Math.cos(turn) * radius, y, -Math.sin(turn) * radius);
      colour.push(tone.r, tone.g, tone.b);
      if (i === sides || k === levels) continue;
      const a = k * (sides + 1) + i;
      index.push(a, a + 1, a + sides + 2, a, a + sides + 2, a + sides + 1);
    }
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  body.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  body.setIndex(index);
  body.computeVertexNormals();
  return body;
}

function whip() {
  const [milk, sauce] = [tinted(0xfff6e4, 1), tinted(0xc23a52, 1)];
  return moulded(30, 22, (turn, up) => {
    const lobe = Math.cos(turn * 6 + up * 13);
    const coil = 0.5 + 0.5 * Math.cos(up * Math.PI * 2 * 3.4 + turn);
    const radius = Math.max(0.004, 0.44 * (1 - up) ** 0.75 * (0.82 + 0.1 * coil + 0.09 * lobe));
    const poured = up > 0.52 + 0.13 * Math.sin(turn * 3) + 0.08 * Math.sin(turn * 5 + 1);
    return [radius, up * 0.92, poured ? sauce : milk];
  });
}

function cornet() {
  const [light, dark] = [tinted(WAFER, 1.12), tinted(WAFER, 0.62)];
  return moulded(24, 12, (turn, up) => {
    const [i, k] = [Math.round((turn / (Math.PI * 2)) * 24), Math.round(up * 12)];
    const ridge = (i + k) % 2 === 0;
    return [(0.07 + 0.3 * up) * (ridge ? 1.035 : 1), up * 0.86, ridge ? light : dark];
  });
}

const HUB = [
  [0.2, 0.09],
  [0.176, 0.096],
  [0.16, 0.05],
  [0.1, 0.06],
  [0.07, 0.1],
  [0.001, 0.108],
] as const;
const TYRE = [
  [WHEEL, -0.12],
  [WHEEL, 0.05],
  [0.34, 0.09],
  [0.25, 0.105],
  [0.198, 0.085],
] as const;

/** Stands on the ground with its nose towards +x and its hatch open towards +z. */
export function iceCreamVan(kit: StreetKit, pictures: VanPictures): void {
  if (!kit.fine) {
    plainVan(kit);
    return;
  }
  const { skirt, upper } = parts();
  kit.shape(skirt, 'iron', PINK, [0, 0, 0], WHOLE);
  kit.shape(upper, 'iron', CREAM, [0, 0, 0], WHOLE);
  for (const side of [-1, 1]) {
    kit.box('iron', CHROME, [0.03, 0.965, side * 0.965], [4.56, 0.035, 0.05]);
    kit.box('iron', CHROME, [0.03 + side * 2.255, 0.965, 0], [0.05, 0.035, 1.88]);
  }
  for (const x of AXLES) {
    kit.box('solid', RUBBER, [x, 0.3, 0], [0.84, 0.46, 1.5]);
    peg(kit, 'solid', 0x2a2d30, [x, WHEEL, -0.8], [x, WHEEL, 0.8], 0.05);
    for (const side of [1, -1]) {
      const tilt: Point = [(side * Math.PI) / 2, 0, 0];
      kit.shape(turned('van tyre', TYRE, 22), 'ware', RUBBER, [x, WHEEL, side * 0.84], WHOLE, tilt);
      kit.shape(turned('van hub', HUB, 18), 'iron', CHROME, [x, WHEEL, side * 0.84], WHOLE, tilt);
    }
  }
  vanGalley(kit);
  counter(kit);
  canopy(kit);
  cabin(kit, pictures);
  nose(kit, pictures);
  lettered(kit, pictures);
  tail(kit, pictures);
  farFlank(kit, pictures);
  roofCone(kit);
}

function counter(kit: StreetKit) {
  const { left, right, sill } = HATCH;
  const middle = (left + right) / 2;
  const [wide, z] = [right - left + 0.16, FLANK + 0.13];
  kit.shape(bevelled(wide, 0.045, 0.32, 0.012), 'ware', CHROME, [middle, sill - 0.0225, z], WHOLE);
  for (const x of [left + 0.1, right - 0.1]) {
    peg(kit, 'iron', CHROME, [x, sill - 0.05, FLANK + 0.24], [x, sill - 0.28, FLANK + 0.01], 0.012);
    kit.box('iron', CHROME, [x, sill - 0.32, FLANK + 0.008], [0.05, 0.08, 0.016]);
  }
  const reader: Point = [right - 0.2, sill + 0.05, z + 0.01];
  kit.box('ware', 0x2a3338, [reader[0], sill, reader[2] - 0.03], [0.05, 0.05, 0.05]);
  kit.within(new THREE.Matrix4().makeRotationX(0.42).setPosition(...reader), () => {
    kit.shape(bevelled(0.09, 0.024, 0.17, 0.01), 'ware', 0x2a3338, [0, 0, 0], WHOLE);
    kit.slab('ware', 0x9fc4bd, [0, 0.012, -0.042], [0.066, 0.003, 0.05]);
    for (let i = 0; i < 9; i++) {
      const [across, down] = [(i % 3) - 1, Math.floor(i / 3)];
      kit.slab('ware', 0xe8e4d8, [across * 0.024, 0.0125, 0.01 + down * 0.024], [0.016, 0.006, 0.015]);
    }
  });
  const rack = left + 0.99;
  kit.shape(bevelled(0.46, 0.016, 0.13, 0.006), 'ware', 0xb9dfe0, [rack, sill + 0.115, z + 0.02], WHOLE);
  for (const x of [rack - 0.2, rack + 0.2]) kit.box('ware', 0x9fcfd1, [x, sill, z + 0.02], [0.014, 0.11, 0.11]);
  for (let i = 0; i < 3; i++) {
    const x = rack - 0.13 + i * 0.13;
    const scoop = [0xf4e6c8, 0xd98797, 0x8a5a42][i];
    kit.shape(CONE, 'ware', WAFER, [x, sill + 0.16, z + 0.02], [0.036, 0.15, 0.036], [Math.PI, 0, 0]);
    kit.shape(RING, 'ware', tinted(WAFER, 1.1), [x, sill + 0.158, z + 0.02], [0.035, 0.035, 0.06], [Math.PI / 2, 0, 0]);
    kit.ball('ware', scoop, [x, sill + 0.182, z + 0.02], [0.044, 0.046, 0.044]);
    kit.bud('ware', i === 1 ? 0xf6efe0 : 0xc23a52, [x, sill + 0.232, z + 0.02], 0.013, i);
  }
}

function canopy(kit: StreetKit) {
  const { left, right, head } = HATCH;
  const [stripes, wide] = [10, right - left + 0.3];
  const each = wide / stripes;
  const [reach, lift] = [0.66, 0.1];
  for (let i = 0; i < stripes; i++) {
    const colour = i % 2 ? CREAM : PINK;
    const x = left - 0.15 + i * each;
    const under = tinted(colour, 0.6);
    kit.sheet('solid', colour, [x, head + 0.02 + lift, FLANK + reach], [each, 0, 0], [0, 0.17 - lift, -reach]);
    kit.sheet('solid', under, [x, head + 0.17, FLANK], [each, 0, 0], [0, lift - 0.17, reach]);
    kit.sheet('solid', colour, [x, head + lift - 0.09, FLANK + reach + 0.01], [each, 0, 0], [0, 0.12, -0.01]);
    kit.shape(DISC, 'solid', colour, [x + each / 2, head + lift - 0.02, FLANK + reach + 0.012], [each / 2, 0.075, 1]);
  }
  for (const x of [left - 0.08, right + 0.08])
    kit.rod('iron', CHROME, [x, HATCH.sill + 0.34, FLANK], [x, head + lift, FLANK + reach - 0.05], 0.012);
}

function cabin(kit: StreetKit, { screen, window }: VanPictures) {
  const { x0, y0, x1, y1 } = SCREEN;
  const [nx, ny] = [0.0072, 0.0042];
  const at = (share: number) => [x1 + (x0 - x1) * share + nx, y1 + (y0 - y1) * share + ny] as const;
  const [[bx, by], [tx, ty]] = [at(0.05), at(0.93)];
  const wide = 1.62;
  kit.sheet(
    'iron',
    0x2b2f31,
    [bx - 0.004, by - 0.03, wide / 2 + 0.04],
    [0, 0, -wide - 0.08],
    [tx - bx, ty - by + 0.05, 0]
  );
  kit.sheet('pane', 0xffffff, [bx, by, wide / 2], [0, 0, -wide], [tx - bx, ty - by, 0], 0xffffff, screen);
  for (const z of [0.62, -0.14])
    kit.rod('solid', RUBBER, [bx + 0.012, by, z], [(bx + tx) / 2 + 0.02, (by + ty) / 2 - 0.06, z - 0.46], 0.011);
  kit.shape(parts().sideWindow, 'iron', 0x2b2f31, [0, 0, FLANK + 0.002], [1, 1, 1]);
  kit.shape(parts().sideWindow, 'pane', 0xffffff, [0.05, 0.075, FLANK + 0.005], [0.95, 0.95, 1], [0, 0, 0], window);
  const line = tinted(CREAM, 0.42);
  for (const [x, y, w, h] of [
    [0.52, 1.0, 0.012, 1.14],
    [1.62, 1.0, 0.012, 0.5],
    [0.52, 2.13, 0.64, 0.012],
  ])
    kit.sheet('iron', line, [x, y, FLANK + 0.003], [w, 0, 0], [0, h, 0]);
  kit.box('iron', CHROME, [0.68, 1.33, FLANK + 0.02], [0.15, 0.03, 0.04]);
  kit.rod('iron', CHROME, [1.5, 1.52, FLANK - 0.02], [1.6, 1.62, FLANK + 0.2], 0.014);
  kit.shape(bevelled(0.06, 0.26, 0.18, 0.02), 'iron', PINK, [1.61, 1.72, FLANK + 0.24], WHOLE);
}

function nose(kit: StreetKit, { plate }: VanPictures) {
  const front = 2.27;
  kit.box('solid', 0x202426, [front, 0.58, 0], [0.07, 0.24, 0.92]);
  for (const y of [0.63, 0.7, 0.77]) kit.box('iron', CHROME, [front + 0.03, y, 0], [0.06, 0.022, 0.96]);
  for (const side of [-1, 1]) {
    kit.shape(DRUM, 'iron', CHROME, [front, 1.12, side * 0.63], [0.155, 0.07, 0.155], [0, 0, -Math.PI / 2]);
    kit.shape(DOME, 'iron', 0xe6eeee, [front + 0.062, 1.12, side * 0.63], [0.135, 0.045, 0.135], [0, 0, -Math.PI / 2]);
    kit.shape(RING, 'iron', CHROME, [front + 0.07, 1.12, side * 0.63], [0.145, 0.145, 0.2], [0, Math.PI / 2, 0]);
    kit.shape(DISC, 'solid', 0xe88a2a, [front + 0.04, 0.88, side * 0.72], [0.06, 0.06, 1], [0, Math.PI / 2, 0]);
  }
  kit.shape(bevelled(0.15, 0.17, 1.96, 0.04), 'iron', CHROME, [2.36, 0.44, 0], WHOLE);
  kit.sheet('pane', 0xffffff, [2.442, 0.39, 0.27], [0, 0, -0.54], [0, 0.125, 0], 0xffffff, plate);
}

function lettered(kit: StreetKit, { name, menu, flank }: VanPictures) {
  kit.sheet('pane', 0xffffff, [-0.8, 0.44, SKIRT + 0.004], [1.8, 0, 0], [0, 0.48, 0], 0xffffff, flank);
  kit.sheet('pane', 0xffffff, [-2.1, 1.12, FLANK + 0.004], [0.5, 0, 0], [0, 0.9, 0], 0xffffff, menu);
  const [y, z] = [2.4, 0.66];
  kit.shape(bevelled(2.34, 0.44, 0.07, 0.015), 'iron', PINK, [0.03, y + 0.2, z], WHOLE);
  kit.sheet('pane', 0xffffff, [-1.09, y + 0.01, z + 0.038], [2.24, 0, 0], [0, 0.38, 0], 0xffffff, name);
  kit.sheet('pane', 0xffffff, [1.15, y + 0.01, z - 0.038], [-2.24, 0, 0], [0, 0.38, 0], 0xffffff, name);
  for (const x of [-0.9, 0.9]) kit.rod('iron', CHROME, [x, 2.32, z - 0.34], [x, y + 0.3, z - 0.03], 0.016);
  kit.box('iron', 0xe9dfc9, [-0.46, 2.335, 0], [3.2, 0.045, 1.5]);
  for (let i = 0; i < 9; i++)
    kit.bud('solid', [0xe0a83a, 0xd5566a, 0x6fb3a0][i % 3], [-1.07 + i * 0.275, y + 0.46, z], 0.042, i);
  kit.shape(CONE, 'iron', 0xaeb4b6, [1.02, 2.5, 0.1], [0.13, 0.34, 0.13], [0, 0, Math.PI / 2]);
  kit.rod('iron', 0x8d9396, [0.84, 2.34, 0.1], [0.84, 2.5, 0.1], 0.02);
}

function roofCone(kit: StreetKit) {
  const { whip, cornet } = parts();
  kit.at(-1.6, 2.36, 0.1, 0.5, () => {
    kit.post('iron', MINT, [0, 0, 0], 0.2, 0.09);
    kit.shape(cornet, 'iron', 0xffffff, [0, 0.06, 0], WHOLE);
    kit.shape(DRUM, 'iron', tinted(WAFER, 0.95), [0, 0.84, 0], [0.42, 0.13, 0.42]);
    kit.shape(RING, 'iron', tinted(WAFER, 1.1), [0, 0.97, 0], [0.42, 0.42, 0.42], [Math.PI / 2, 0, 0]);
    kit.shape(whip, 'iron', 0xffffff, [0, 0.93, 0], WHOLE);
    kit.rod('solid', 0x7b4a31, [0.12, 1.25, 0.12], [0.3, 1.82, 0.26], 0.065);
  });
}

function plainVan(kit: StreetKit) {
  kit.box('solid', CREAM, [0, 0.42, 0], [4.4, 0.95, 1.9]);
  kit.box('solid', PINK, [0, 0.36, 0], [4.46, 0.6, 1.94]);
  kit.box('solid', CREAM, [-0.5, 1.36, 0], [3.3, 0.98, 1.88]);
  kit.sheet('solid', 0x4b5c63, [-1.5, 1.3, 0.945], [1.85, 0, 0], [0, 0.72, 0]);
  kit.slab('solid', PINK, [-0.57, 2.14, 1.24], [2.1, 0.05, 0.62], [0.2, 0, 0]);
  const cheek = [
    [1.15, 1.37],
    [1.74, 1.37],
    [1.17, 2.34],
    [1.15, 2.34],
  ] as const;
  kit.at(0, 0, 0.94, 0, () => kit.outline('solid', CREAM, cheek));
  kit.at(0, 0, 0.955, 0, () => kit.outline('solid', GLASS, SIDE_WINDOW));
  const farCheek = cheek.map(([x, y]) => [-x, y] as const).reverse();
  kit.at(0, 0, -0.94, Math.PI, () => kit.outline('solid', CREAM, farCheek));
  kit.sheet('solid', GLASS, [1.5, 1.46, -0.955], [-0.9, 0, 0], [0, 0.6, 0]);
  kit.sheet('solid', CREAM, [1.74, 1.37, 0.94], [0, 0, -1.88], [-0.57, 0.97, 0]);
  kit.sheet('solid', GLASS, [1.7, 1.46, 0.81], [0, 0, -1.62], [-0.47, 0.8, 0]);
  for (const x of AXLES) {
    kit.shape(DISC, 'solid', RUBBER, [x, WHEEL, 0.98], [WHEEL, WHEEL, 1]);
    kit.shape(DISC, 'solid', CHROME, [x, WHEEL, 0.99], [0.2, 0.2, 1]);
    kit.shape(DISC, 'solid', RUBBER, [x, WHEEL, -0.98], [WHEEL, WHEEL, 1], [0, Math.PI, 0]);
  }
  kit.shape(CONE, 'solid', WAFER, [-1.5, 3.24, -0.12], [0.38, 0.86, 0.38], [Math.PI, 0, 0]);
  kit.ball('solid', 0xfff1da, [-1.5, 3.4, -0.12], [0.42, 0.36, 0.42]);
  kit.ball('solid', PINK, [-1.5, 3.74, -0.12], [0.27, 0.3, 0.27]);
}
